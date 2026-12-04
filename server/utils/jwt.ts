require("dotenv").config();
import crypto from "crypto";
import { Request, Response } from "express";
import { IUser } from "../models/user.model";
import SessionModel from "../models/session.model";
import { redis } from "./redis";
import { getClientIp, parseDeviceFromUserAgent } from "./auditLogger";

interface ITokenOptions {
  expires: Date;
  maxAge: number;
  httpOnly: boolean;
  sameSite: "lax" | "strict" | "none";
  secure: boolean;
}

const isProduction = process.env.NODE_ENV === "production";

export const accessTokenOptions: ITokenOptions = {
  expires: new Date(Date.now() + 15 * 60 * 1000),
  maxAge: 15 * 60 * 1000,
  httpOnly: true,
  sameSite: isProduction ? "none" : "lax",
  secure: isProduction,
};

export const refreshTokenOptions: ITokenOptions = {
  expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  maxAge: 7 * 24 * 60 * 60 * 1000,
  httpOnly: true,
  sameSite: isProduction ? "none" : "lax",
  secure: isProduction,
};

export const hashToken = (token: string): string => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const sendToken = async (
  user: IUser,
  statusCode: number,
  res: Response,
  req?: Request,
  provider: "credentials" | "google" | "github" = "credentials"
) => {
  const sessionId = crypto.randomUUID();
  const accessToken = user.SignAccessToken(sessionId);
  const refreshToken = user.SignRefreshToken(sessionId);

  const sanitizedUser =
    typeof user.toJSON === "function" ? user.toJSON() : { ...user };
  delete (sanitizedUser as any).password;

  // Cache sanitized user in Redis for 7 days
  await redis.set(
    String(user._id),
    JSON.stringify(sanitizedUser),
    "EX",
    604800
  );

  // Persist active device session
  try {
    const userAgent = req ? String(req.headers["user-agent"] || "") : "";
    const ip = req ? getClientIp(req) : "unknown";
    const parsed = parseDeviceFromUserAgent(userAgent);

    await SessionModel.create({
      userId: user._id,
      tenantId: user.tenantId || undefined,
      sessionId,
      refreshTokenHash: hashToken(refreshToken),
      deviceName: parsed.deviceName,
      browser: parsed.browser,
      os: parsed.os,
      deviceType: parsed.deviceType,
      ip,
      userAgent,
      provider,
      lastActiveAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    await redis.set(
      `session:${sessionId}`,
      JSON.stringify({ userId: String(user._id), revoked: false }),
      "EX",
      604800
    );
  } catch (err) {
    console.error("Failed to create session record:", err);
  }

  res.cookie("access_token", accessToken, accessTokenOptions);
  res.cookie("refresh_token", refreshToken, refreshTokenOptions);

  res.status(statusCode).json({
    success: true,
    user: sanitizedUser,
    accessToken,
    refreshToken,
    sessionId,
  });
};
