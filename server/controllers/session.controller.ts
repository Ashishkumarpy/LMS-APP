import { NextFunction, Request, Response } from "express";
import { CatchAsyncError } from "../middleware/catchAsyncErrors";
import ErrorHandler from "../utils/ErrorHandler";
import SessionModel from "../models/session.model";
import userModel from "../models/user.model";
import AuditLogModel from "../models/auditLog.model";
import { redis } from "../utils/redis";
import { recordAuditLog } from "../utils/auditLogger";
import {
  verifyGithubOAuthToken,
  verifyGoogleOAuthToken,
} from "../utils/oauth";

// Get current user's active devices & session history
export const getMySessions = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?._id;
      const sessions = await SessionModel.find({
        userId,
      })
        .sort({ lastActiveAt: -1 })
        .limit(50);

      const formatted = sessions.map((s) => ({
        ...s.toJSON(),
        isCurrent: s.sessionId === req.sessionId,
      }));

      res.status(200).json({
        success: true,
        sessions: formatted,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Revoke a specific active device session
export const revokeMySession = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sessionId = String(req.params.sessionId);
      const userId = String(req.user?._id);

      const session = await SessionModel.findOne({ sessionId, userId });
      if (!session) {
        return next(new ErrorHandler("Session not found", 404));
      }

      session.isRevoked = true;
      session.revokedAt = new Date();
      session.revokedBy = userId;
      await session.save();

      await redis.set(
        `session:${sessionId}`,
        JSON.stringify({ userId, revoked: true }),
        "EX",
        604800
      );

      await recordAuditLog({
        req,
        action: "session.revoke",
        resource: "session",
        resourceId: sessionId,
        status: "success",
        metadata: { deviceName: session.deviceName, ip: session.ip },
      });

      res.status(200).json({
        success: true,
        message: "Device session revoked",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Revoke all other active devices except current
export const revokeOtherSessions = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = String(req.user?._id);
      const currentSessionId = req.sessionId;

      const query: any = { userId, isRevoked: false };
      if (currentSessionId) {
        query.sessionId = { $ne: currentSessionId };
      }

      const sessionsToRevoke = await SessionModel.find(query).select("sessionId");
      await SessionModel.updateMany(query, {
        $set: {
          isRevoked: true,
          revokedAt: new Date(),
          revokedBy: userId,
        },
      });

      await Promise.all(
        sessionsToRevoke.map((s) =>
          redis.set(
            `session:${s.sessionId}`,
            JSON.stringify({ userId, revoked: true }),
            "EX",
            604800
          )
        )
      );

      await recordAuditLog({
        req,
        action: "session.revoke_all_other",
        resource: "session",
        status: "success",
        metadata: { revokedCount: sessionsToRevoke.length },
      });

      res.status(200).json({
        success: true,
        message: `Revoked ${sessionsToRevoke.length} other device(s)`,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Get connected accounts (Google, GitHub, Credentials)
export const getConnectedAccounts = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await userModel.findById(req.user?._id);
      if (!user) {
        return next(new ErrorHandler("User not found", 404));
      }

      res.status(200).json({
        success: true,
        connectedAccounts: user.connectedAccounts || [],
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Link a new OAuth provider (Google or GitHub) to current account
export const linkConnectedAccount = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { provider, idToken, accessToken } = req.body as {
        provider: "google" | "github";
        idToken?: string;
        accessToken?: string;
      };

      if (!provider || !["google", "github"].includes(provider)) {
        return next(new ErrorHandler("Invalid provider", 400));
      }

      const profile =
        provider === "google"
          ? await verifyGoogleOAuthToken({ idToken, accessToken })
          : await verifyGithubOAuthToken(accessToken || "");

      // Ensure this OAuth account isn't already linked to a different user
      const conflict = await userModel.findOne({
        _id: { $ne: req.user?._id },
        connectedAccounts: {
          $elemMatch: {
            provider: profile.provider,
            providerAccountId: profile.providerAccountId,
          },
        },
      });
      if (conflict) {
        return next(
          new ErrorHandler(
            `This ${provider} account is already linked to another user`,
            409
          )
        );
      }

      const user = await userModel.findById(req.user?._id);
      if (!user) {
        return next(new ErrorHandler("User not found", 404));
      }

      const existing = user.connectedAccounts.find(
        (a) => a.provider === profile.provider
      );
      if (existing) {
        existing.providerAccountId = profile.providerAccountId;
        existing.email = profile.email;
        existing.displayName = profile.name;
        existing.avatarUrl = profile.avatarUrl;
        existing.lastUsedAt = new Date();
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

      await user.save();
      await redis.set(String(user._id), JSON.stringify(user.toJSON()), "EX", 604800);

      await recordAuditLog({
        req,
        action: "account.link",
        resource: "connected_account",
        resourceId: provider,
        status: "success",
        metadata: { providerEmail: profile.email },
      });

      res.status(200).json({
        success: true,
        connectedAccounts: user.connectedAccounts,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// Unlink an OAuth provider
export const unlinkConnectedAccount = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const provider = String(req.params.provider);
      const user = await userModel
        .findById(req.user?._id)
        .select("+password");

      if (!user) {
        return next(new ErrorHandler("User not found", 404));
      }

      const remaining = user.connectedAccounts.filter(
        (a) => a.provider !== provider
      );
      const hasPassword = Boolean(user.password);

      if (remaining.length === 0 && !hasPassword) {
        return next(
          new ErrorHandler(
            "Cannot unlink your only sign-in method without a password set",
            400
          )
        );
      }

      user.connectedAccounts = remaining;
      await user.save();
      await redis.set(String(user._id), JSON.stringify(user.toJSON()), "EX", 604800);

      await recordAuditLog({
        req,
        action: "account.unlink",
        resource: "connected_account",
        resourceId: provider,
        status: "success",
      });

      res.status(200).json({
        success: true,
        connectedAccounts: user.connectedAccounts,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  }
);

// Get current user's personal activity / login history
export const getMyHistory = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const logs = await AuditLogModel.find({
        actorId: req.user?._id,
      })
        .sort({ createdAt: -1 })
        .limit(50);

      res.status(200).json({
        success: true,
        history: logs,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);
