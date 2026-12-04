import { NextFunction, Request, Response } from "express";
import { CatchAsyncError } from "../middleware/catchAsyncErrors";
import ErrorHandler from "../utils/ErrorHandler";
import TenantModel from "../models/tenant.model";
import WorkspaceMemberModel from "../models/workspaceMember.model";
import userModel from "../models/user.model";
import CourseModel from "../models/course.model";
import OrderModel from "../models/order.Model";
import SessionModel from "../models/session.model";
import AuditLogModel from "../models/auditLog.model";
import { getTenantFilter } from "../middleware/auth";
import { redis } from "../utils/redis";
import { recordAuditLog } from "../utils/auditLogger";

// Super Admin Overview KPIs
export const getSuperAdminOverview = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenantFilter = getTenantFilter(req);
      const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

      const [
        totalTenants,
        activeTenants,
        totalUsers,
        totalCourses,
        totalOrders,
        activeSessions,
        recentAuditCount,
        failedAuth24h,
        recentAudits,
      ] = await Promise.all([
        TenantModel.countDocuments(),
        TenantModel.countDocuments({ status: "active" }),
        userModel.countDocuments(tenantFilter),
        CourseModel.countDocuments(tenantFilter),
        OrderModel.countDocuments(tenantFilter),
        SessionModel.countDocuments({
          ...tenantFilter,
          isRevoked: false,
          expiresAt: { $gt: new Date() },
        }),
        AuditLogModel.countDocuments({
          ...tenantFilter,
          createdAt: { $gte: last24h },
        }),
        AuditLogModel.countDocuments({
          ...tenantFilter,
          status: { $in: ["failure", "denied"] },
          createdAt: { $gte: last24h },
        }),
        AuditLogModel.find(tenantFilter).sort({ createdAt: -1 }).limit(12),
      ]);

      res.status(200).json({
        success: true,
        overview: {
          totalTenants,
          activeTenants,
          totalUsers,
          totalCourses,
          totalOrders,
          activeSessions,
          recentAuditCount,
          failedAuth24h,
        },
        recentAudits,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// List all tenants (super_admin sees all; tenant_admin sees their own)
export const getAllTenants = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query =
        req.user?.role === "super_admin"
          ? {}
          : req.tenantId
          ? { _id: req.tenantId }
          : { _id: null };

      const tenants = await TenantModel.find(query).sort({ createdAt: -1 });

      // Enrich with user/course counts
      const enriched = await Promise.all(
        tenants.map(async (tenant) => {
          const [userCount, courseCount, activeSessionCount] =
            await Promise.all([
              userModel.countDocuments({ tenantId: tenant._id }),
              CourseModel.countDocuments({ tenantId: tenant._id }),
              SessionModel.countDocuments({
                tenantId: tenant._id,
                isRevoked: false,
                expiresAt: { $gt: new Date() },
              }),
            ]);

          return {
            ...tenant.toJSON(),
            stats: { userCount, courseCount, activeSessionCount },
          };
        })
      );

      res.status(200).json({
        success: true,
        tenants: enriched,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Create a new tenant (super_admin only)
export const createTenant = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, slug, domain, plan, settings } = req.body;
      if (!name || !slug) {
        return next(
          new ErrorHandler("Tenant name and slug are required", 400)
        );
      }

      const normalizedSlug = String(slug)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]/g, "-");

      const existing = await TenantModel.findOne({ slug: normalizedSlug });
      if (existing) {
        return next(new ErrorHandler("Tenant slug already exists", 409));
      }

      const tenant = await TenantModel.create({
        name: String(name).trim(),
        slug: normalizedSlug,
        domain: domain ? String(domain).toLowerCase().trim() : undefined,
        plan: plan || "pro",
        ownerId: req.user?._id,
        settings: settings || {},
      });

      if (req.user?._id) {
        await WorkspaceMemberModel.create({
          userId: req.user._id,
          tenantId: tenant._id,
          role: "owner",
          status: "active",
        });
      }

      await recordAuditLog({
        req,
        tenantId: String(tenant._id),
        action: "tenant.created",
        resource: "tenant",
        resourceId: String(tenant._id),
        status: "success",
        metadata: { name: tenant.name, slug: tenant.slug, plan: tenant.plan },
      });

      res.status(201).json({
        success: true,
        tenant,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Update tenant status / plan / settings
export const updateTenant = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const { name, status, plan, domain, settings } = req.body;

      const tenant = await TenantModel.findById(id);
      if (!tenant) {
        return next(new ErrorHandler("Tenant not found", 404));
      }

      if (name) tenant.name = name;
      if (status) tenant.status = status;
      if (plan) tenant.plan = plan;
      if (domain !== undefined) tenant.domain = domain || undefined;
      if (settings) {
        tenant.settings = { ...tenant.settings, ...settings };
      }

      await tenant.save();

      await recordAuditLog({
        req,
        tenantId: String(tenant._id),
        action: "tenant.updated",
        resource: "tenant",
        resourceId: String(tenant._id),
        status: "success",
        metadata: { status: tenant.status, plan: tenant.plan },
      });

      res.status(200).json({
        success: true,
        tenant,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Get Audit Logs with filtering & pagination
export const getAuditLogs = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenantFilter = getTenantFilter(req);
      const {
        action,
        status,
        resource,
        actorEmail,
        page = "1",
        limit = "30",
      } = req.query as Record<string, string>;

      const query: Record<string, any> = { ...tenantFilter };
      if (action) query.action = { $regex: action, $options: "i" };
      if (status) query.status = status;
      if (resource) query.resource = resource;
      if (actorEmail) query.actorEmail = { $regex: actorEmail, $options: "i" };

      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));
      const skip = (pageNum - 1) * limitNum;

      const [logs, total] = await Promise.all([
        AuditLogModel.find(query)
          .populate("tenantId", "name slug")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum),
        AuditLogModel.countDocuments(query),
      ]);

      res.status(200).json({
        success: true,
        logs,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Get all active devices / sessions (tenant-scoped or global for super_admin)
export const getAllSessions = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenantFilter = getTenantFilter(req);
      const includeRevoked = req.query.includeRevoked === "true";

      const query: Record<string, any> = { ...tenantFilter };
      if (!includeRevoked) {
        query.isRevoked = false;
        query.expiresAt = { $gt: new Date() };
      }

      const sessions = await SessionModel.find(query)
        .populate("userId", "name email role avatar")
        .populate("tenantId", "name slug")
        .sort({ lastActiveAt: -1 })
        .limit(100);

      res.status(200).json({
        success: true,
        sessions,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Admin revoke any session (tenant-scoped or global for super_admin)
export const adminRevokeSession = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sessionId = String(req.params.sessionId);
      const session = await SessionModel.findOne({ sessionId });

      if (!session) {
        return next(new ErrorHandler("Session not found", 404));
      }

      if (
        req.user?.role !== "super_admin" &&
        String(session.tenantId || "") !== String(req.tenantId || "")
      ) {
        return next(
          new ErrorHandler("Cannot revoke sessions outside your tenant", 403)
        );
      }

      session.isRevoked = true;
      session.revokedAt = new Date();
      session.revokedBy = String(req.user?._id || "admin");
      await session.save();

      await redis.set(
        `session:${sessionId}`,
        JSON.stringify({ userId: String(session.userId), revoked: true }),
        "EX",
        604800
      );

      await recordAuditLog({
        req,
        tenantId: session.tenantId ? String(session.tenantId) : null,
        action: "admin.session_revoked",
        resource: "session",
        resourceId: sessionId,
        status: "success",
        metadata: {
          targetUserId: String(session.userId),
          deviceName: session.deviceName,
        },
      });

      res.status(200).json({
        success: true,
        message: "Session revoked by administrator",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Get current user's workspace memberships (many-to-many)
export const getMyWorkspaces = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const memberships = await WorkspaceMemberModel.find({
        userId: req.user?._id,
        status: "active",
      }).populate("tenantId", "name slug domain status plan");

      res.status(200).json({
        success: true,
        workspaces: memberships,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// List members of a tenant
export const getTenantMembers = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenantId = String(req.params.id);
      if (
        req.user?.role !== "super_admin" &&
        String(req.tenantId || "") !== tenantId
      ) {
        return next(new ErrorHandler("Forbidden", 403));
      }

      const members = await WorkspaceMemberModel.find({ tenantId })
        .populate("userId", "name email role avatar status")
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        members,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Add or update a user's membership in a tenant
export const addTenantMember = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenantId = String(req.params.id);
      const { email, role = "viewer" } = req.body;

      if (
        req.user?.role !== "super_admin" &&
        String(req.tenantId || "") !== tenantId
      ) {
        return next(new ErrorHandler("Forbidden", 403));
      }

      const targetUser = await userModel.findOne({
        email: String(email).toLowerCase().trim(),
      });
      if (!targetUser) {
        return next(new ErrorHandler("User not found", 404));
      }

      const member = await WorkspaceMemberModel.findOneAndUpdate(
        { userId: targetUser._id, tenantId },
        { $set: { role, status: "active" } },
        { upsert: true, new: true }
      );

      await recordAuditLog({
        req,
        tenantId,
        action: "tenant.member_upserted",
        resource: "workspace_member",
        resourceId: String(member._id),
        status: "success",
        metadata: { targetEmail: targetUser.email, role },
      });

      res.status(200).json({
        success: true,
        member,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// Remove a user from a tenant
export const removeTenantMember = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenantId = String(req.params.id);
      const userId = String(req.params.userId);

      if (
        req.user?.role !== "super_admin" &&
        String(req.tenantId || "") !== tenantId
      ) {
        return next(new ErrorHandler("Forbidden", 403));
      }

      await WorkspaceMemberModel.deleteOne({ tenantId, userId });

      await recordAuditLog({
        req,
        tenantId,
        action: "tenant.member_removed",
        resource: "workspace_member",
        resourceId: userId,
        status: "success",
      });

      res.status(200).json({
        success: true,
        message: "Member removed from workspace",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);
