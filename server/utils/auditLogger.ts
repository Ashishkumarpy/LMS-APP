import { Request } from "express";
import AuditLogModel from "../models/auditLog.model";

export interface ParsedDevice {
  deviceName: string;
  browser: string;
  os: string;
  deviceType: "desktop" | "mobile" | "tablet" | "unknown";
}

export const getClientIp = (req: Request): string => {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
};

export const parseDeviceFromUserAgent = (ua: string = ""): ParsedDevice => {
  const lower = ua.toLowerCase();

  let browser = "Unknown Browser";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("opr/") || lower.includes("opera")) browser = "Opera";
  else if (lower.includes("chrome/") && !lower.includes("edg/")) browser = "Chrome";
  else if (lower.includes("firefox/")) browser = "Firefox";
  else if (lower.includes("safari/") && !lower.includes("chrome/")) browser = "Safari";
  else if (lower.includes("expo") || lower.includes("okhttp") || lower.includes("cfnetwork"))
    browser = "Mobile App";

  let os = "Unknown OS";
  if (lower.includes("windows")) os = "Windows";
  else if (lower.includes("mac os") || lower.includes("macintosh")) os = "macOS";
  else if (lower.includes("android")) os = "Android";
  else if (lower.includes("iphone") || lower.includes("ipad") || lower.includes("ios"))
    os = "iOS";
  else if (lower.includes("linux")) os = "Linux";

  let deviceType: ParsedDevice["deviceType"] = "desktop";
  if (lower.includes("ipad") || lower.includes("tablet")) {
    deviceType = "tablet";
  } else if (
    lower.includes("mobile") ||
    lower.includes("android") ||
    lower.includes("iphone") ||
    lower.includes("expo")
  ) {
    deviceType = "mobile";
  } else if (!ua) {
    deviceType = "unknown";
  }

  return {
    deviceName: `${browser} on ${os}`,
    browser,
    os,
    deviceType,
  };
};

export interface AuditLogInput {
  req?: Request;
  tenantId?: string | null;
  actorId?: string | null;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  resource: string;
  resourceId?: string;
  status?: "success" | "failure" | "denied";
  metadata?: Record<string, any>;
}

const SENSITIVE_KEYS = new Set([
  "password",
  "oldPassword",
  "newPassword",
  "accessToken",
  "refreshToken",
  "access_token",
  "refresh_token",
  "idToken",
  "secret",
]);

function sanitizeMetadata(meta?: Record<string, any>): Record<string, any> {
  if (!meta || typeof meta !== "object") return {};
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (SENSITIVE_KEYS.has(k)) {
      clean[k] = "[REDACTED]";
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export const recordAuditLog = async (input: AuditLogInput): Promise<void> => {
  try {
    const req = input.req;
    const ip = req ? getClientIp(req) : "system";
    const userAgent = req ? String(req.headers["user-agent"] || "") : "system";
    const actor = req?.user;

    await AuditLogModel.create({
      tenantId:
        input.tenantId !== undefined
          ? input.tenantId
          : (req?.tenantId ?? (actor?.tenantId ? String(actor.tenantId) : null)),
      actorId:
        input.actorId !== undefined
          ? input.actorId
          : actor?._id
          ? String(actor._id)
          : null,
      actorEmail: input.actorEmail ?? actor?.email,
      actorRole: input.actorRole ?? actor?.role,
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId,
      status: input.status || "success",
      ip,
      userAgent,
      correlationId:
        req?.correlationId ||
        (req?.headers["x-request-id"] as string | undefined),
      metadata: sanitizeMetadata(input.metadata),
    });
  } catch (err) {
    // Never break request flow if audit logging fails, but log it
    console.error("AuditLog write failed:", err);
  }
};
