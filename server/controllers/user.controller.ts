require("dotenv").config();
import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import userModel, { IUser, UserRole } from "../models/user.model";
import TenantModel from "../models/tenant.model";
import SessionModel from "../models/session.model";
import ErrorHandler from "../utils/ErrorHandler";
import { CatchAsyncError } from "../middleware/catchAsyncErrors";
import jwt, { JwtPayload, Secret } from "jsonwebtoken";
import path from "path";
import ejs from "ejs";
import sendMail from "../utils/sendMail";
import {
  accessTokenOptions,
  hashToken,
  refreshTokenOptions,
  sendToken,
} from "../utils/jwt";
import { redis } from "../utils/redis";
import { getUserById } from "../services/user.service";
import { getTenantFilter } from "../middleware/auth";
import { getClientIp, recordAuditLog } from "../utils/auditLogger";
import {
  verifyGithubOAuthToken,
  verifyGoogleOAuthToken,
} from "../utils/oauth";
import cloudinary from "cloudinary";

// register user
interface IRegistrationBody {
  name: string;
  email: string;
  password: string;
  avatar?: string;
  tenantSlug?: string;
}

export const registrationUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, email, password, tenantSlug } =
        req.body as IRegistrationBody;

      if (!name || !email || !password) {
        return next(
          new ErrorHandler("Name, email, and password are required", 400)
        );
      }
      if (password.length < 6) {
        return next(
          new ErrorHandler("Password must be at least 6 characters", 400)
        );
      }

      const normalizedEmail = email.toLowerCase().trim();
      const isEmailExist = await userModel.findOne({ email: normalizedEmail });
      if (isEmailExist) {
        return next(new ErrorHandler("Email already exist", 400));
      }

      let tenantId: string | null = null;
      if (tenantSlug) {
        const tenant = await TenantModel.findOne({
          slug: tenantSlug.toLowerCase().trim(),
          status: "active",
        });
        if (!tenant) {
          return next(
            new ErrorHandler("Workspace / tenant not found or suspended", 404)
          );
        }
        if (!tenant.settings.allowSelfSignup) {
          return next(
            new ErrorHandler(
              "Self-signup is disabled for this organization",
              403
            )
          );
        }
        tenantId = String(tenant._id);
      }

      const user: IRegistrationBody & { tenantId?: string | null } = {
        name: name.trim(),
        email: normalizedEmail,
        password,
        tenantId,
      };

      const activationToken = createActivationToken(user);
      const activationCode = activationToken.activationCode;

      const data = { user: { name: user.name }, activationCode };
      await ejs.renderFile(
        path.join(__dirname, "../mails/activation-mail.ejs"),
        data
      );

      await sendMail({
        email: user.email,
        subject: "Activate your account",
        template: "activation-mail.ejs",
        data,
      });

      await recordAuditLog({
        req,
        tenantId,
        actorEmail: user.email,
        action: "auth.register_initiated",
        resource: "user",
        status: "success",
      });

      res.status(201).json({
        success: true,
        message: `Please check your email: ${user.email} to activate your account!`,
        activationToken: activationToken.token,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

interface IActivationToken {
  token: string;
  activationCode: string;
}

export const createActivationToken = (user: any): IActivationToken => {
  const activationCode = crypto.randomInt(100000, 999999).toString();

  const token = jwt.sign(
    {
      user,
      activationCode,
    },
    process.env.ACTIVATION_SECRET as Secret,
    {
      expiresIn: "10m",
    }
  );

  return { token, activationCode };
};

// activate user
interface IActivationRequest {
  activation_token: string;
  activation_code: string;
}

export const activateUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { activation_token, activation_code } =
        req.body as IActivationRequest;

      const newUser = jwt.verify(
        activation_token,
        process.env.ACTIVATION_SECRET as string
      ) as {
        user: { name: string; email: string; password: string; tenantId?: string | null };
        activationCode: string;
      };

      if (newUser.activationCode !== activation_code) {
        return next(new ErrorHandler("Invalid activation code", 400));
      }

      const { name, email, password, tenantId } = newUser.user;
      const existUser = await userModel.findOne({ email });

      if (existUser) {
        return next(new ErrorHandler("Email already exist", 400));
      }

      const user = await userModel.create({
        name,
        email,
        password,
        tenantId: tenantId || null,
        isVerified: true,
        connectedAccounts: [
          {
            provider: "credentials",
            providerAccountId: email,
            email,
            displayName: name,
            linkedAt: new Date(),
            lastUsedAt: new Date(),
          },
        ],
      });

      await recordAuditLog({
        req,
        tenantId: tenantId || null,
        actorId: String(user._id),
        actorEmail: user.email,
        actorRole: user.role,
        action: "auth.account_activated",
        resource: "user",
        resourceId: String(user._id),
        status: "success",
      });

      res.status(201).json({
        success: true,
        message: "Account activated successfully",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// Login user
interface ILoginRequest {
  email: string;
  password: string;
}

export const loginUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body as ILoginRequest;
      if (!email || !password) {
        return next(new ErrorHandler("Please enter email and password", 400));
      }

      const normalizedEmail = email.toLowerCase().trim();
      const user = await userModel
        .findOne({ email: normalizedEmail })
        .select("+password");

      if (!user) {
        await recordAuditLog({
          req,
          actorEmail: normalizedEmail,
          action: "auth.login",
          resource: "auth",
          status: "failure",
          metadata: { reason: "user_not_found" },
        });
        return next(new ErrorHandler("Invalid email or password", 400));
      }

      if (user.status === "suspended") {
        await recordAuditLog({
          req,
          tenantId: user.tenantId ? String(user.tenantId) : null,
          actorId: String(user._id),
          actorEmail: user.email,
          actorRole: user.role,
          action: "auth.login",
          resource: "auth",
          status: "denied",
          metadata: { reason: "account_suspended" },
        });
        return next(
          new ErrorHandler("Account suspended. Contact your administrator.", 403)
        );
      }

      const isPasswordMatch = await user.comparePassword(password);
      if (!isPasswordMatch) {
        await recordAuditLog({
          req,
          tenantId: user.tenantId ? String(user.tenantId) : null,
          actorId: String(user._id),
          actorEmail: user.email,
          actorRole: user.role,
          action: "auth.login",
          resource: "auth",
          status: "failure",
          metadata: { reason: "invalid_password" },
        });
        return next(new ErrorHandler("Invalid email or password", 400));
      }

      user.lastLoginAt = new Date();
      user.lastLoginIp = getClientIp(req);
      const credAccount = user.connectedAccounts.find(
        (a) => a.provider === "credentials"
      );
      if (credAccount) {
        credAccount.lastUsedAt = new Date();
      } else {
        user.connectedAccounts.push({
          provider: "credentials",
          providerAccountId: user.email,
          email: user.email,
          displayName: user.name,
          linkedAt: user.createdAt || new Date(),
          lastUsedAt: new Date(),
        });
      }
      await user.save();

      await recordAuditLog({
        req,
        tenantId: user.tenantId ? String(user.tenantId) : null,
        actorId: String(user._id),
        actorEmail: user.email,
        actorRole: user.role,
        action: "auth.login",
        resource: "auth",
        resourceId: String(user._id),
        status: "success",
        metadata: { provider: "credentials" },
      });

      await sendToken(user, 200, res, req, "credentials");
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// logout user
export const logoutUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.cookie("access_token", "", { maxAge: 1 });
      res.cookie("refresh_token", "", { maxAge: 1 });

      const userId = req.user?._id ? String(req.user._id) : "";
      if (req.sessionId) {
        await SessionModel.updateOne(
          { sessionId: req.sessionId },
          {
            $set: {
              isRevoked: true,
              revokedAt: new Date(),
              revokedBy: userId || "user",
            },
          }
        );
        await redis.set(
          `session:${req.sessionId}`,
          JSON.stringify({ userId, revoked: true }),
          "EX",
          604800
        );
      }

      await recordAuditLog({
        req,
        action: "auth.logout",
        resource: "session",
        resourceId: req.sessionId || undefined,
        status: "success",
      });

      res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// refresh access token (with session verification & token rotation)
export const updateAccessToken = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const refresh_token =
        (req.headers["refresh-token"] as string) ||
        req.cookies?.refresh_token ||
        req.body?.refreshToken;

      if (!refresh_token) {
        return next(new ErrorHandler("Refresh token is required", 401));
      }

      const decoded = jwt.verify(
        refresh_token,
        process.env.REFRESH_TOKEN as string
      ) as JwtPayload;

      if (!decoded || !decoded.id) {
        return next(new ErrorHandler("Could not refresh token", 401));
      }

      // Verify session is active and refresh token hash matches
      if (decoded.sessionId) {
        const session = await SessionModel.findOne({
          sessionId: decoded.sessionId,
        }).select("+refreshTokenHash");

        if (!session || session.isRevoked || session.expiresAt < new Date()) {
          return next(
            new ErrorHandler("Session expired or revoked. Please login again.", 401)
          );
        }

        if (session.refreshTokenHash !== hashToken(refresh_token)) {
          // Possible token reuse attack — revoke session
          session.isRevoked = true;
          session.revokedAt = new Date();
          session.revokedBy = "security_reuse_detected";
          await session.save();
          await redis.set(
            `session:${session.sessionId}`,
            JSON.stringify({ userId: String(session.userId), revoked: true }),
            "EX",
            604800
          );
          await recordAuditLog({
            req,
            actorId: String(decoded.id),
            action: "auth.refresh_reuse_detected",
            resource: "session",
            resourceId: session.sessionId,
            status: "denied",
          });
          return next(
            new ErrorHandler("Refresh token reuse detected. Session revoked.", 401)
          );
        }
      }

      const user = await userModel.findById(decoded.id);
      if (!user || user.status === "suspended") {
        return next(
          new ErrorHandler("Please login to access this resource", 401)
        );
      }

      const sanitized = user.toJSON();
      await redis.set(String(user._id), JSON.stringify(sanitized), "EX", 604800);

      const newAccessToken = user.SignAccessToken(decoded.sessionId);
      const newRefreshToken = user.SignRefreshToken(decoded.sessionId);

      if (decoded.sessionId) {
        await SessionModel.updateOne(
          { sessionId: decoded.sessionId },
          {
            $set: {
              refreshTokenHash: hashToken(newRefreshToken),
              lastActiveAt: new Date(),
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
          }
        );
      }

      res.cookie("access_token", newAccessToken, accessTokenOptions);
      res.cookie("refresh_token", newRefreshToken, refreshTokenOptions);

      res.status(200).json({
        success: true,
        user: sanitized,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message || "Could not refresh token", 401));
    }
  }
);

// get user info
export const getUserInfo = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = String(req.user?._id);
      await getUserById(userId, res);
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

interface ISocialAuthBody {
  provider: "google" | "github";
  idToken?: string;
  accessToken?: string;
  tenantSlug?: string;
}

// Verified OAuth social auth (Google & GitHub)
export const socialAuth = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { provider, idToken, accessToken, tenantSlug } =
        req.body as ISocialAuthBody;

      if (!provider || !["google", "github"].includes(provider)) {
        return next(
          new ErrorHandler("Provider must be 'google' or 'github'", 400)
        );
      }

      const profile =
        provider === "google"
          ? await verifyGoogleOAuthToken({ idToken, accessToken })
          : await verifyGithubOAuthToken(accessToken || "");

      let tenantId: string | null = null;
      if (tenantSlug) {
        const tenant = await TenantModel.findOne({
          slug: tenantSlug.toLowerCase().trim(),
          status: "active",
        });
        if (!tenant) {
          return next(new ErrorHandler("Tenant not found or suspended", 404));
        }
        if (!tenant.settings.allowedProviders.includes(provider)) {
          return next(
            new ErrorHandler(
              `${provider} sign-in is disabled for this organization`,
              403
            )
          );
        }
        tenantId = String(tenant._id);
      }

      let user = await userModel.findOne({
        $or: [
          { email: profile.email },
          {
            connectedAccounts: {
              $elemMatch: {
                provider: profile.provider,
                providerAccountId: profile.providerAccountId,
              },
            },
          },
        ],
      });

      if (!user) {
        user = await userModel.create({
          email: profile.email,
          name: profile.name,
          avatar: { public_id: "", url: profile.avatarUrl },
          tenantId,
          isVerified: true,
          lastLoginAt: new Date(),
          lastLoginIp: getClientIp(req),
          connectedAccounts: [
            {
              provider: profile.provider,
              providerAccountId: profile.providerAccountId,
              email: profile.email,
              displayName: profile.name,
              avatarUrl: profile.avatarUrl,
              linkedAt: new Date(),
              lastUsedAt: new Date(),
            },
          ],
        });
      } else {
        if (user.status === "suspended") {
          return next(new ErrorHandler("Account suspended", 403));
        }
        const existingAccount = user.connectedAccounts.find(
          (a) => a.provider === profile.provider
        );
        if (existingAccount) {
          existingAccount.lastUsedAt = new Date();
          existingAccount.avatarUrl = profile.avatarUrl || existingAccount.avatarUrl;
          existingAccount.displayName = profile.name || existingAccount.displayName;
        } else {
          user.connectedAccounts.push({
            provider: profile.provider,
            providerAccountId: profile.providerAccountId,
            email: profile.email,
            displayName: profile.name,
            avatarUrl: profile.avatarUrl,
            linkedAt: new Date(),
            lastUsedAt: new Date(),
          });
        }
        if (!user.avatar?.url && profile.avatarUrl) {
          user.avatar = { public_id: "", url: profile.avatarUrl };
        }
        user.isVerified = true;
        user.lastLoginAt = new Date();
        user.lastLoginIp = getClientIp(req);
        await user.save();
      }

      await recordAuditLog({
        req,
        tenantId: user.tenantId ? String(user.tenantId) : tenantId,
        actorId: String(user._id),
        actorEmail: user.email,
        actorRole: user.role,
        action: `auth.oauth.${provider}`,
        resource: "auth",
        resourceId: String(user._id),
        status: "success",
        metadata: { providerAccountId: profile.providerAccountId },
      });

      await sendToken(user, 200, res, req, provider);
    } catch (error: any) {
      await recordAuditLog({
        req,
        action: `auth.oauth.${req.body?.provider || "unknown"}`,
        resource: "auth",
        status: "failure",
        metadata: { error: error.message },
      });
      return next(new ErrorHandler(error.message || "OAuth verification failed", 401));
    }
  }
);

// Forgot Password
export const forgotPassword = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;
      if (!email) {
        return next(new ErrorHandler("Email is required", 400));
      }
      const user = await userModel.findOne({
        email: String(email).toLowerCase().trim(),
      });
      // Always return success message to prevent email enumeration
      if (!user) {
        return res.status(200).json({
          success: true,
          message: "If an account exists for this email, a reset link has been sent.",
        });
      }

      const rawToken = crypto.randomBytes(32).toString("hex");
      user.resetPasswordToken = hashToken(rawToken);
      user.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/reset-password?token=${rawToken}`;
      await sendMail({
        email: user.email,
        subject: "Password Reset Request",
        template: "activation-mail.ejs",
        data: {
          user: { name: user.name },
          activationCode: `Reset link (valid 15 min): ${resetUrl}`,
        },
      });

      await recordAuditLog({
        req,
        tenantId: user.tenantId ? String(user.tenantId) : null,
        actorId: String(user._id),
        actorEmail: user.email,
        action: "auth.forgot_password",
        resource: "user",
        resourceId: String(user._id),
        status: "success",
      });

      res.status(200).json({
        success: true,
        message: "If an account exists for this email, a reset link has been sent.",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Reset Password
export const resetPassword = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword || newPassword.length < 6) {
        return next(
          new ErrorHandler("Valid token and password (min 6 chars) required", 400)
        );
      }

      const user = await userModel
        .findOne({
          resetPasswordToken: hashToken(token),
          resetPasswordExpire: { $gt: new Date() },
        })
        .select("+resetPasswordToken +resetPasswordExpire");

      if (!user) {
        return next(new ErrorHandler("Reset token is invalid or expired", 400));
      }

      user.password = newPassword;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();

      // Revoke all existing sessions on password reset
      await SessionModel.updateMany(
        { userId: user._id, isRevoked: false },
        {
          $set: {
            isRevoked: true,
            revokedAt: new Date(),
            revokedBy: "password_reset",
          },
        }
      );

      await recordAuditLog({
        req,
        tenantId: user.tenantId ? String(user.tenantId) : null,
        actorId: String(user._id),
        actorEmail: user.email,
        action: "auth.password_reset",
        resource: "user",
        resourceId: String(user._id),
        status: "success",
      });

      res.status(200).json({
        success: true,
        message: "Password reset successfully. Please login again.",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// update user info
interface IUpdateUserInfo {
  name?: string;
}

export const updateUserInfo = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name } = req.body as IUpdateUserInfo;
      const userId = req.user?._id;
      const user = await userModel.findById(userId);

      if (name && user) {
        user.name = name.trim();
      }

      await user?.save();
      if (user) {
        await redis.set(String(userId), JSON.stringify(user.toJSON()), "EX", 604800);
      }

      await recordAuditLog({
        req,
        action: "user.profile_updated",
        resource: "user",
        resourceId: String(userId),
        status: "success",
      });

      res.status(200).json({
        success: true,
        user,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// update user password
interface IUpdatePassword {
  oldPassword: string;
  newPassword: string;
}

export const updatePassword = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { oldPassword, newPassword } = req.body as IUpdatePassword;

      if (!oldPassword || !newPassword) {
        return next(new ErrorHandler("Please enter old and new password", 400));
      }

      const user = await userModel.findById(req.user?._id).select("+password");

      if (!user || user.password === undefined) {
        return next(new ErrorHandler("Invalid user", 400));
      }

      const isPasswordMatch = await user.comparePassword(oldPassword);

      if (!isPasswordMatch) {
        return next(new ErrorHandler("Invalid old password", 400));
      }

      user.password = newPassword;
      await user.save();

      const sanitized = user.toJSON();
      if (req.user?._id) {
        await redis.set(String(req.user._id), JSON.stringify(sanitized), "EX", 604800);
      }

      await recordAuditLog({
        req,
        action: "user.password_changed",
        resource: "user",
        resourceId: String(user._id),
        status: "success",
      });

      res.status(200).json({
        success: true,
        user: sanitized,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

interface IUpdateProfilePicture {
  avatar: string;
}

// update profile picture
export const updateProfilePicture = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { avatar } = req.body as IUpdateProfilePicture;
      const userId = req.user?._id;
      const user = await userModel.findById(userId);

      if (avatar && user) {
        if (user?.avatar?.public_id) {
          await cloudinary.v2.uploader.destroy(user.avatar.public_id);
        }
        const myCloud = await cloudinary.v2.uploader.upload(avatar, {
          folder: "avatars",
          width: 150,
        });
        user.avatar = {
          public_id: myCloud.public_id,
          url: myCloud.secure_url,
        };
      }

      await user?.save();
      if (user) {
        await redis.set(String(userId), JSON.stringify(user.toJSON()), "EX", 604800);
      }

      res.status(200).json({
        success: true,
        user,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// get all users --- tenant-scoped for admin, global for super_admin
export const getAllUsers = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filter = getTenantFilter(req);
      const users = await userModel
        .find(filter)
        .populate("tenantId", "name slug status")
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        users,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// update user role --- RBAC & tenant-isolated
export const updateUserRole = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, role, status } = req.body as {
        email: string;
        role?: UserRole;
        status?: "active" | "suspended";
      };

      const targetUser = await userModel.findOne({
        email: String(email).toLowerCase().trim(),
      });
      if (!targetUser) {
        return next(new ErrorHandler("User not found", 404));
      }

      // Tenant isolation check for non-super_admin
      if (req.user?.role !== "super_admin") {
        if (
          String(targetUser.tenantId || "") !== String(req.tenantId || "")
        ) {
          return next(
            new ErrorHandler("Cannot modify users outside your tenant", 403)
          );
        }
        if (role === "super_admin") {
          return next(
            new ErrorHandler("Only super_admin can assign super_admin role", 403)
          );
        }
      }

      const previousRole = targetUser.role;
      if (role) targetUser.role = role;
      if (status) targetUser.status = status;

      await targetUser.save();
      await redis.set(
        String(targetUser._id),
        JSON.stringify(targetUser.toJSON()),
        "EX",
        604800
      );

      await recordAuditLog({
        req,
        tenantId: targetUser.tenantId ? String(targetUser.tenantId) : null,
        action: "user.role_or_status_updated",
        resource: "user",
        resourceId: String(targetUser._id),
        status: "success",
        metadata: { previousRole, newRole: targetUser.role, status: targetUser.status },
      });

      res.status(200).json({
        success: true,
        user: targetUser,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// Delete user --- RBAC & tenant-isolated
export const deleteUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const user = await userModel.findById(id);

      if (!user) {
        return next(new ErrorHandler("User not found", 404));
      }

      if (
        req.user?.role !== "super_admin" &&
        String(user.tenantId || "") !== String(req.tenantId || "")
      ) {
        return next(
          new ErrorHandler("Cannot delete users outside your tenant", 403)
        );
      }

      if (String(user._id) === String(req.user?._id)) {
        return next(new ErrorHandler("You cannot delete your own account", 400));
      }

      await userModel.deleteOne({ _id: id });
      await SessionModel.deleteMany({ userId: id });
      await redis.del(id);

      await recordAuditLog({
        req,
        tenantId: user.tenantId ? String(user.tenantId) : null,
        action: "user.deleted",
        resource: "user",
        resourceId: id,
        status: "success",
        metadata: { deletedEmail: user.email },
      });

      res.status(200).json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);
