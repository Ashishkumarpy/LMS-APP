import { describe, it, expect, vi, beforeEach } from "vitest";
import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";

// Set test secrets before importing modules
process.env.ACCESS_TOKEN = "test-access-secret-123456";
process.env.REFRESH_TOKEN = "test-refresh-secret-123456";

const mockRedisGet = vi.fn();
const mockRedisSet = vi.fn().mockResolvedValue("OK");

vi.mock("../utils/redis", () => ({
  redis: {
    get: (...args: any[]) => mockRedisGet(...args),
    set: (...args: any[]) => mockRedisSet(...args),
  },
}));

const mockSessionFindOne = vi.fn();
vi.mock("../models/session.model", () => ({
  default: {
    findOne: (...args: any[]) => ({
      select: () => mockSessionFindOne(...args),
    }),
    updateOne: vi.fn().mockResolvedValue({}),
  },
}));

const mockWorkspaceMemberFindOne = vi.fn();
vi.mock("../models/workspaceMember.model", () => ({
  default: {
    findOne: (...args: any[]) => ({
      select: () => mockWorkspaceMemberFindOne(...args),
    }),
  },
}));

const mockAuditCreate = vi.fn().mockResolvedValue({});
vi.mock("../models/auditLog.model", () => ({
  default: {
    create: (...args: any[]) => mockAuditCreate(...args),
  },
}));

vi.mock("../models/user.model", () => ({
  default: {
    findById: vi.fn(),
  },
}));

vi.mock("../models/tenant.model", () => ({
  default: {
    findById: vi.fn(),
  },
}));

import {
  isAuthenticated,
  authorizeRoles,
  requirePermission,
  getTenantFilter,
} from "../middleware/auth";
import { recordAuditLog } from "../utils/auditLogger";

function createMockReq(overrides: Partial<Request> = {}): Request {
  return {
    headers: {},
    cookies: {},
    originalUrl: "/api/v1/test",
    ip: "127.0.0.1",
    ...overrides,
  } as unknown as Request;
}

function createMockRes(): Response {
  return {} as Response;
}

async function runMiddleware(mw: any, req: Request, res: Response) {
  return new Promise<{ err?: any }>((resolve) => {
    const next: NextFunction = (err?: any) => resolve({ err });
    mw(req, res, next);
  });
}

describe("Authentication, RBAC & Multi-Tenant Guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects forged JWTs (invalid signature or alg: none)", async () => {
    const forged = jwt.sign(
      { id: "admin-1", role: "super_admin" },
      "wrong-secret"
    );
    const req = createMockReq({ headers: { "access-token": forged } });
    const { err } = await runMiddleware(isAuthenticated, req, createMockRes());
    expect(err).toBeDefined();
    expect(err.statusCode).toBe(401);
  });

  it("rejects expired JWTs with 401", async () => {
    const expired = jwt.sign(
      { id: "user-1", role: "user" },
      process.env.ACCESS_TOKEN!,
      { expiresIn: -10 }
    );
    const req = createMockReq({ headers: { "access-token": expired } });
    const { err } = await runMiddleware(isAuthenticated, req, createMockRes());
    expect(err).toBeDefined();
    expect(err.statusCode).toBe(401);
  });

  it("rejects revoked sessions immediately", async () => {
    const token = jwt.sign(
      { id: "user-1", role: "user", sessionId: "sess-revoked" },
      process.env.ACCESS_TOKEN!,
      { expiresIn: "15m" }
    );

    mockRedisGet.mockImplementation((key: string) => {
      if (key === "session:sess-revoked") {
        return Promise.resolve(JSON.stringify({ userId: "user-1", revoked: true }));
      }
      return Promise.resolve(null);
    });

    const req = createMockReq({ headers: { "access-token": token } });
    const { err } = await runMiddleware(isAuthenticated, req, createMockRes());
    expect(err).toBeDefined();
    expect(err.statusCode).toBe(401);
  });

  it("denies non-super_admin requesting x-tenant-id without WorkspaceMember (fail-closed)", async () => {
    const token = jwt.sign(
      { id: "user-1", role: "admin", sessionId: "sess-1" },
      process.env.ACCESS_TOKEN!,
      { expiresIn: "15m" }
    );

    mockRedisGet.mockImplementation((key: string) => {
      if (key === "session:sess-1") {
        return Promise.resolve(JSON.stringify({ userId: "user-1", revoked: false }));
      }
      if (key === "user-1") {
        return Promise.resolve(
          JSON.stringify({
            _id: "user-1",
            email: "admin@acme.com",
            role: "admin",
            tenantId: "tenant-a",
            status: "active",
          })
        );
      }
      return Promise.resolve(null);
    });
    mockWorkspaceMemberFindOne.mockResolvedValue(null);

    const req = createMockReq({
      headers: {
        "access-token": token,
        "x-tenant-id": "tenant-b",
      },
    });
    const { err } = await runMiddleware(isAuthenticated, req, createMockRes());
    expect(err).toBeDefined();
    expect(err.statusCode).toBe(403);
  });

  it("allows multi-org user when active WorkspaceMember exists", async () => {
    const token = jwt.sign(
      { id: "user-1", role: "admin", sessionId: "sess-1" },
      process.env.ACCESS_TOKEN!,
      { expiresIn: "15m" }
    );

    mockRedisGet.mockImplementation((key: string) => {
      if (key === "session:sess-1") {
        return Promise.resolve(JSON.stringify({ userId: "user-1", revoked: false }));
      }
      if (key === "user-1") {
        return Promise.resolve(
          JSON.stringify({
            _id: "user-1",
            email: "admin@acme.com",
            role: "admin",
            tenantId: "tenant-a",
            status: "active",
          })
        );
      }
      return Promise.resolve(null);
    });
    mockWorkspaceMemberFindOne.mockResolvedValue({ role: "instructor" });

    const req = createMockReq({
      headers: {
        "access-token": token,
        "x-tenant-id": "tenant-b",
      },
    });
    const { err } = await runMiddleware(isAuthenticated, req, createMockRes());
    expect(err).toBeUndefined();
    expect(req.tenantId).toBe("tenant-b");
    expect(req.workspaceRole).toBe("instructor");
  });

  it("enforces RBAC authorizeRoles and requirePermission", async () => {
    const req = createMockReq({
      user: { _id: "u1", role: "user", email: "u@x.com" } as any,
    });

    const roleRes = await runMiddleware(
      authorizeRoles("admin", "tenant_admin"),
      req,
      createMockRes()
    );
    expect(roleRes.err?.statusCode).toBe(403);

    const permRes = await runMiddleware(
      requirePermission("courses:manage"),
      req,
      createMockRes()
    );
    expect(permRes.err?.statusCode).toBe(403);

    const superReq = createMockReq({
      user: { _id: "sa1", role: "super_admin", email: "sa@x.com" } as any,
    });
    const superRes = await runMiddleware(
      requirePermission("courses:manage"),
      superReq,
      createMockRes()
    );
    expect(superRes.err).toBeUndefined();
  });

  it("computes tenant query filters accurately", () => {
    const tenantAdminReq = createMockReq({
      user: { role: "tenant_admin" } as any,
      tenantId: "tenant-1",
    });
    expect(getTenantFilter(tenantAdminReq)).toEqual({ tenantId: "tenant-1" });

    const superGlobalReq = createMockReq({
      user: { role: "super_admin" } as any,
      headers: {},
    });
    expect(getTenantFilter(superGlobalReq)).toEqual({});

    const superScopedReq = createMockReq({
      user: { role: "super_admin" } as any,
      headers: { "x-tenant-id": "tenant-2" },
    });
    expect(getTenantFilter(superScopedReq)).toEqual({ tenantId: "tenant-2" });
  });

  it("redacts sensitive metadata fields in audit logs", async () => {
    await recordAuditLog({
      action: "auth.login",
      resource: "auth",
      metadata: {
        password: "super-secret-password",
        accessToken: "jwt-token",
        provider: "credentials",
      },
    });

    expect(mockAuditCreate).toHaveBeenCalledTimes(1);
    const payload = mockAuditCreate.mock.calls[0][0];
    expect(payload.metadata.password).toBe("[REDACTED]");
    expect(payload.metadata.accessToken).toBe("[REDACTED]");
    expect(payload.metadata.provider).toBe("credentials");
  });
});
