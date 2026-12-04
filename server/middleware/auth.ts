import { Request, Response, NextFunction } from "express";
import { CatchAsyncError } from "./catchAsyncErrors";
import ErrorHandler from "../utils/ErrorHandler";
import jwt, { JwtPayload } from "jsonwebtoken";
import { redis } from "../utils/redis";
import userModel, { UserRole } from "../models/user.model";
import SessionModel from "../models/session.model";
import TenantModel from "../models/tenant.model";
import WorkspaceMemberModel from "../models/workspaceMember.model";
import { recordAuditLog } from "../utils/auditLogger";

function extractAccessToken(req: Request): string | undefined {
  const headerToken = req.headers["access-token"] as string | undefined;
  if (headerToken) return headerToken;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  if (req.cookies?.access_token) {
    return req.cookies.access_token;
  }

  return undefined;
}

// RBAC Permission Matrix
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  super_admin: ["*"],
  tenant_admin: [
    "tenant:read",
    "tenant:settings",
    "users:read",
    "users:manage",
    "courses:read",
    "courses:manage",
    "orders:read",
    "analytics:read",
    "notifications:manage",
    "layout:manage",
    "sessions:read",
    "sessions:revoke",
    "audit:read",
  ],
  admin: [
    "tenant:read",
    "users:read",
    "users:manage",
    "courses:read",
    "courses:manage",
    "orders:read",
    "analytics:read",
    "notifications:manage",
    "layout:manage",
    "sessions:read",
    "sessions:revoke",
    "audit:read",
  ],
  instructor: [
    "courses:read",
    "courses:create",
    "courses:update_own",
    "analytics:read_own",
  ],
  user: ["courses:read", "courses:enroll", "profile:manage"],
};

export const isAuthenticated = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    const access_token = extractAccessToken(req);
    if (!access_token) {
      return next(
        new ErrorHandler("Please login to access this resource", 401)
      );
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(
        access_token,
        process.env.ACCESS_TOKEN as string
      ) as JwtPayload;
    } catch (err: any) {
      if (err?.name === "TokenExpiredError") {
        return next(
          new ErrorHandler("Access token expired. Please refresh.", 401)
        );
      }
      return next(new ErrorHandler("Invalid access token", 401));
    }

    if (!decoded || !decoded.id) {
      return next(new ErrorHandler("Access token is not valid", 401));
    }

    // Check if session was explicitly revoked
    if (decoded.sessionId) {
      const cachedSession = await redis.get(`session:${decoded.sessionId}`);
      if (cachedSession) {
        const parsedSession = JSON.parse(cachedSession);
        if (parsedSession.revoked) {
          return next(
            new ErrorHandler("Session has been revoked. Please login again.", 401)
          );
        }
      } else {
        const dbSession = await SessionModel.findOne({
          sessionId: decoded.sessionId,
        }).select("isRevoked expiresAt");
        if (dbSession && (dbSession.isRevoked || dbSession.expiresAt < new Date())) {
          return next(
            new ErrorHandler("Session expired or revoked. Please login again.", 401)
          );
        }
      }
      req.sessionId = decoded.sessionId;
    }

    let userJson = await redis.get(String(decoded.id));
    let userObj: any = null;

    if (userJson) {
      userObj = JSON.parse(userJson);
    } else {
      const dbUser = await userModel.findById(decoded.id);
      if (!dbUser) {
        return next(
          new ErrorHandler("Please login to access this resource", 401)
        );
      }
      userObj = dbUser.toJSON();
      await redis.set(String(dbUser._id), JSON.stringify(userObj), "EX", 604800);
    }

    if (userObj.status === "suspended") {
      return next(
        new ErrorHandler("Your account has been suspended. Contact support.", 403)
      );
    }

    req.user = userObj;

    // Multi-tenant isolation context:
    // - super_admin can scope to any tenant via x-tenant-id header.
    // - Other users requesting x-tenant-id must have an active WorkspaceMember
    //   record (or matching primary user.tenantId); otherwise fail closed (403).
    const requestedTenantId = req.headers["x-tenant-id"] as string | undefined;
    if (userObj.role === "super_admin" && requestedTenantId) {
      req.tenantId = requestedTenantId;
      req.workspaceRole = "owner";
    } else if (requestedTenantId && requestedTenantId !== "all") {
      if (userObj.tenantId && String(userObj.tenantId) === requestedTenantId) {
        req.tenantId = requestedTenantId;
      } else {
        const membership = await WorkspaceMemberModel.findOne({
          userId: userObj._id,
          tenantId: requestedTenantId,
          status: "active",
        }).select("role");

        if (!membership) {
          await recordAuditLog({
            req,
            tenantId: requestedTenantId,
            actorId: String(userObj._id),
            actorEmail: userObj.email,
            actorRole: userObj.role,
            action: "security.tenant_boundary_denied",
            resource: "tenant",
            resourceId: requestedTenantId,
            status: "denied",
          });
          return next(
            new ErrorHandler("Access denied for requested workspace", 403)
          );
        }

        req.tenantId = requestedTenantId;
        req.workspaceRole = membership.role;
      }
    } else {
      req.tenantId = userObj.tenantId ? String(userObj.tenantId) : null;
    }

    // Touch session activity asynchronously (throttled via Redis)
    if (req.sessionId) {
      const touchKey = `session:touch:${req.sessionId}`;
      redis.get(touchKey).then((touched) => {
        if (!touched) {
          redis.set(touchKey, "1", "EX", 120).catch(() => {});
          SessionModel.updateOne(
            { sessionId: req.sessionId },
            { $set: { lastActiveAt: new Date() } }
          ).catch(() => {});
        }
      }).catch(() => {});
    }

    next();
  }
);

// validate user role (super_admin always has platform access)
export const authorizeRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = req.user?.role || "";
    if (userRole === "super_admin") {
      return next();
    }
    if (!roles.includes(userRole)) {
      recordAuditLog({
        req,
        action: "security.unauthorized_role",
        resource: "route",
        resourceId: req.originalUrl,
        status: "denied",
        metadata: { requiredRoles: roles, actualRole: userRole },
      });
      return next(
        new ErrorHandler(
          `Role: ${userRole} is not allowed to access this resource`,
          403
        )
      );
    }
    next();
  };
};

// Granular RBAC permission guard
export const requirePermission = (permission: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = (req.user?.role || "user") as UserRole;
    const perms = ROLE_PERMISSIONS[role] || [];
    if (perms.includes("*") || perms.includes(permission)) {
      return next();
    }
    recordAuditLog({
      req,
      action: "security.permission_denied",
      resource: "permission",
      resourceId: permission,
      status: "denied",
      metadata: { role },
    });
    return next(
      new ErrorHandler(`Missing required permission: ${permission}`, 403)
    );
  };
};

// Fail-closed tenant guard: ensures an active tenant exists for tenant-bound routes
export const requireTenant = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    if (req.user?.role === "super_admin" && !req.tenantId) {
      return next();
    }
    if (!req.tenantId) {
      return next(new ErrorHandler("Active workspace / tenant is required", 403));
    }
    const tenant = await TenantModel.findById(req.tenantId).select("status");
    if (!tenant || tenant.status !== "active") {
      return next(
        new ErrorHandler("Workspace is suspended or does not exist", 403)
      );
    }
    next();
  }
);

// Multi-tenant query filter helper
export const getTenantFilter = (req: Request): Record<string, any> => {
  if (req.user?.role === "super_admin") {
    const headerTenant = req.headers["x-tenant-id"] as string | undefined;
    if (headerTenant && headerTenant !== "all") {
      return { tenantId: headerTenant };
    }
    return {};
  }
  if (req.tenantId) {
    return { tenantId: req.tenantId };
  }
  return {};
};
