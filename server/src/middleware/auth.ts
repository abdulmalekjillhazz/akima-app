import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";

export interface AuthJwtPayload {
  sub: string;
  email?: string;
  role: string;
  ver?: number;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthJwtPayload;
    }
  }
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("JWT_SECRET is missing in api/.env");
  }
  return secret;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ ok: false, message: "Missing or invalid Authorization header" });
    return;
  }

  const token = header.slice("Bearer ".length).trim();
  let secret: string;
  try {
    secret = getJwtSecret();
  } catch (err) {
    console.error("[auth/config]", err);
    res.status(503).json({ ok: false, message: "Authentication service is unavailable." });
    return;
  }

  let payload: string | jwt.JwtPayload;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    res.status(401).json({ ok: false, message: "Session expired or invalid token" });
    return;
  }

  if (typeof payload === "string" || typeof payload.sub !== "string") {
    res.status(401).json({ ok: false, message: "Session expired or invalid token" });
    return;
  }

  try {
    const user = await User.findById(payload.sub).select(
      "email role isSuspended authVersion"
    );
    if (!user || user.isSuspended) {
      res.status(403).json({ ok: false, message: "Account unavailable or suspended." });
      return;
    }

    const tokenVersion = typeof payload.ver === "number" ? payload.ver : 0;
    if (tokenVersion !== user.authVersion) {
      res.status(401).json({ ok: false, message: "Session expired. Please sign in again." });
      return;
    }

    req.auth = {
      sub: user._id.toString(),
      email: user.email || "",
      role: user.role,
      ver: user.authVersion,
    };
    next();
  } catch (err) {
    console.error("[auth/session]", err);
    res.status(503).json({ ok: false, message: "Unable to verify account status." });
  }
}

/**
 * Verifies live admin privileges directly from MongoDB so demoted or suspended
 * accounts lose admin access immediately even if their JWT hasn't expired.
 */
export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.auth?.sub) {
    res.status(401).json({ ok: false, message: "Unauthorized" });
    return;
  }

  try {
    const user = await User.findById(req.auth.sub).select("role isSuspended");
    if (!user || user.isSuspended || user.role !== "admin") {
      res.status(403).json({ ok: false, message: "Administrator privileges required." });
      return;
    }
    next();
  } catch {
    res.status(500).json({ ok: false, message: "Failed to verify administrator access." });
  }
}
