import express from "express";
import {
  addTenantMember,
  adminRevokeSession,
  createTenant,
  getAllSessions,
  getAllTenants,
  getAuditLogs,
  getMyWorkspaces,
  getSuperAdminOverview,
  getTenantMembers,
  removeTenantMember,
  updateTenant,
} from "../controllers/superAdmin.controller";
import { authorizeRoles, isAuthenticated } from "../middleware/auth";

const superAdminRouter = express.Router();

superAdminRouter.get(
  "/super-admin/overview",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  getSuperAdminOverview
);

superAdminRouter.get(
  "/super-admin/tenants",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  getAllTenants
);

superAdminRouter.post(
  "/super-admin/tenants",
  isAuthenticated,
  authorizeRoles("super_admin"),
  createTenant
);

superAdminRouter.patch(
  "/super-admin/tenants/:id",
  isAuthenticated,
  authorizeRoles("super_admin"),
  updateTenant
);

superAdminRouter.get(
  "/super-admin/audit-logs",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  getAuditLogs
);

superAdminRouter.get(
  "/super-admin/sessions",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  getAllSessions
);

superAdminRouter.delete(
  "/super-admin/sessions/:sessionId",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  adminRevokeSession
);

superAdminRouter.get("/auth/workspaces", isAuthenticated, getMyWorkspaces);

superAdminRouter.get(
  "/super-admin/tenants/:id/members",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  getTenantMembers
);

superAdminRouter.post(
  "/super-admin/tenants/:id/members",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  addTenantMember
);

superAdminRouter.delete(
  "/super-admin/tenants/:id/members/:userId",
  isAuthenticated,
  authorizeRoles("admin", "tenant_admin", "super_admin"),
  removeTenantMember
);

export default superAdminRouter;
