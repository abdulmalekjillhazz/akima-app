import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Router, type Request, type Response } from "express";
import { User, type IUser } from "../models/User";
import { OtpChallenge } from "../models/OtpChallenge";
import { getDatabaseStatus } from "../config/db";
import { seedDefaultAdminIfMissing } from "../config/seedAdmin";
import { getJwtSecret, requireAuth } from "../middleware/auth";
import { sendOtpEmail } from "../config/mailer";

const router = Router();
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_TTL_SECONDS = 300;
const MAX_OTP_ATTEMPTS = 5;

function generateReferenceId(): string {
  return `VRF-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

function formatMaskedPhone(rawPhone: string): string {
  const cleaned = rawPhone.replace(/\s+/g, "").trim();
  const digits = cleaned.replace(/[^\d+]/g, "");
  if (digits.length < 6) return rawPhone.trim();
  const tail = digits.slice(-3);
  if (digits.startsWith("+") && digits.length >= 9) {
    // e.g. +966541234892 -> +966 54 *** *892
    const cc = digits.slice(0, 4);
    const prefix = digits.slice(4, 6);
    return `${cc} ${prefix} *** *${tail}`;
  }
  const head = digits.slice(0, 3);
  return `${head} *** *${tail}`;
}

function getMaskedPhoneForUser(user: IUser): string {
  if (user.phoneNumber && user.phoneNumber.trim()) {
    return formatMaskedPhone(user.phoneNumber);
  }
  const seed = crypto
    .createHash("sha256")
    .update(String(user._id || user.userId || user.email || "0"))
    .digest();
  const d1 = seed[0] % 10;
  const tail = String(((seed[1] << 8) | seed[2]) % 1000).padStart(3, "0");
  return `+966 5${d1} *** *${tail}`;
}

function isDbReady(res: Response): boolean {
  const db = getDatabaseStatus();
  if (db.status !== "connected") {
    res.status(503).json({
      ok: false,
      message: `Database unavailable (${db.status}). ${db.error || "Check MongoDB Atlas connection."}`,
    });
    return false;
  }
  return true;
}

function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtpCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function safeCompareHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeUser(user: IUser) {
  return {
    id: user._id.toString(),
    userId: user.userId || user.passCode,
    fullName: user.fullName,
    email: user.email || "",
    role: user.role,
    passCode: user.passCode,
    phoneNumber: user.phoneNumber || "",
    isVerified: user.isVerified,
    isSuspended: Boolean(user.isSuspended),
    biometricEnabled: user.biometricEnabled,
    details: user.details || {},
    createdAt: user.createdAt,
  };
}

function signAuthToken(user: IUser): string {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email || "",
      role: user.role,
      ver: user.authVersion,
    },
    getJwtSecret(),
    { expiresIn: "1d" }
  );
}

async function createOtpForUser(user: IUser, purpose: "register" | "login") {
  await OtpChallenge.deleteMany({ userId: user._id });
  const fixedAdminOtp =
    user.adminOtpCode && /^\d{6}$/.test(user.adminOtpCode) ? user.adminOtpCode : "";
  const otp = fixedAdminOtp || generateOtpCode();
  const referenceId = generateReferenceId();
  const { channel } = user.email
    ? await sendOtpEmail({
        to: user.email,
        fullName: user.fullName,
        otp,
        referenceId,
        expiresMinutes: 5,
      })
    : { channel: "notification" as const };

  const challenge = await OtpChallenge.create({
    userId: user._id,
    email: user.email || "",
    purpose,
    referenceId,
    channel,
    codeHash: hashOtpCode(otp),
    plainCode: otp,
    attempts: 0,
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  const maskedEmail = user.email ? maskEmail(user.email) : "";
  const maskedPhone = getMaskedPhoneForUser(user);
  // Valid non-suspended users receive OTP via in-app + local notification prompt
  // matched to the phone number configured in the Admin Panel.
  const exposeDevCode =
    channel !== "email" && process.env.INAPP_OTP_ENABLED !== "false";

  console.log(
    `[otp] Code issued (${channel}) for ${maskedEmail || user.userId || maskedPhone} • Ref=${referenceId}${
      exposeDevCode ? ` • Code=${otp}` : ""
    }`
  );

  return {
    challengeId: challenge._id.toString(),
    referenceId,
    maskedEmail,
    maskedPhone,
    deliveryChannel: channel,
    expiresInSeconds: OTP_TTL_SECONDS,
    ...(exposeDevCode ? { devOtp: otp } : {}),
  };
}

/**
 * Public self-registration is disabled: accounts are provisioned strictly by Administrators.
 */
router.post("/register", (_req: Request, res: Response) => {
  res.status(403).json({
    ok: false,
    message: "Public registration is disabled. Contact the administrator to create an account.",
  });
});

router.post("/login", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const rawIdentifier = String(req.body?.identifier || req.body?.email || "").trim();
    const password = String(req.body?.password || "");

    if (!rawIdentifier || !password) {
      res.status(400).json({ ok: false, message: "Account ID/email and password are required." });
      return;
    }

    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount === 0) {
      await seedDefaultAdminIfMissing();
    }

    const user = await User.findOne({
      $or: [
        { userId: rawIdentifier.toLowerCase() },
        { email: rawIdentifier.toLowerCase() },
        { passCode: rawIdentifier.toUpperCase() },
      ],
    });
    if (!user) {
      console.warn(`[auth/login] rejected: user_not_found for identifier="${rawIdentifier.toLowerCase()}"`);
      res.status(401).json({ ok: false, message: "Invalid credentials." });
      return;
    }

    if (user.isSuspended) {
      res.status(403).json({ ok: false, message: "This account has been suspended by the administrator." });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      console.warn(`[auth/login] rejected: password_mismatch for email="${user.email || user.userId}" pwdLen=${password.length}`);
      res.status(401).json({ ok: false, message: "Invalid credentials." });
      return;
    }

    const challenge = await createOtpForUser(user, "login");

    res.json({
      ok: true,
      requiresOtp: true,
      purpose: "login",
      email: user.email || "",
      message:
        challenge.deliveryChannel === "email"
          ? `Verification code sent to ${challenge.maskedEmail}.`
          : `Verification code sent to ${challenge.maskedPhone}.`,
      ...challenge,
    });
  } catch (err) {
    console.error("[auth/login]", err);
    res.status(500).json({ ok: false, message: "Login failed." });
  }
});

router.post("/verify-otp", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const challengeId = String(req.body?.challengeId || "").trim();
    const otp = String(req.body?.otp || "").trim();

    if (!challengeId || !/^\d{6}$/.test(otp)) {
      res.status(400).json({ ok: false, message: "Valid challengeId and 6-digit OTP are required." });
      return;
    }

    const challenge = await OtpChallenge.findById(challengeId);
    if (!challenge || challenge.expiresAt.getTime() < Date.now()) {
      if (challenge) await OtpChallenge.deleteOne({ _id: challenge._id });
      res.status(400).json({ ok: false, message: "OTP expired or invalid. Please request a new code." });
      return;
    }

    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      await OtpChallenge.deleteOne({ _id: challenge._id });
      res.status(429).json({ ok: false, message: "Too many wrong attempts. Please sign in again." });
      return;
    }

    const incomingHash = hashOtpCode(otp);
    if (!safeCompareHex(incomingHash, challenge.codeHash)) {
      challenge.attempts += 1;
      await challenge.save();
      res.status(401).json({
        ok: false,
        message: `Incorrect OTP. ${MAX_OTP_ATTEMPTS - challenge.attempts} attempts remaining.`,
      });
      return;
    }

    const user = await User.findById(challenge.userId);
    if (!user) {
      res.status(404).json({ ok: false, message: "User record not found." });
      return;
    }
    if (user.isSuspended) {
      res.status(403).json({ ok: false, message: "Account suspended by administrator." });
      return;
    }

    if (!user.isVerified) {
      user.isVerified = true;
      await user.save();
    }

    await OtpChallenge.deleteOne({ _id: challenge._id });
    const token = signAuthToken(user);

    res.json({
      ok: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error("[auth/verify-otp]", err);
    res.status(500).json({ ok: false, message: "OTP verification failed." });
  }
});

router.post("/resend-otp", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const challengeId = String(req.body?.challengeId || "").trim();
    if (!challengeId) {
      res.status(400).json({ ok: false, message: "challengeId is required." });
      return;
    }

    const existing = await OtpChallenge.findById(challengeId);
    if (!existing) {
      res.status(404).json({ ok: false, message: "Challenge not found. Please submit login/register again." });
      return;
    }

    const user = await User.findById(existing.userId);
    if (!user) {
      res.status(404).json({ ok: false, message: "User not found." });
      return;
    }

    const challenge = await createOtpForUser(user, existing.purpose);

    res.json({
      ok: true,
      message:
        challenge.deliveryChannel === "email"
          ? `A fresh verification code was sent to ${challenge.maskedEmail}.`
          : `A fresh verification code was sent to ${challenge.maskedPhone}.`,
      ...challenge,
    });
  } catch (err) {
    console.error("[auth/resend-otp]", err);
    res.status(500).json({ ok: false, message: "Failed to resend OTP." });
  }
});

router.get("/me", requireAuth, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const user = await User.findById(req.auth?.sub);
    if (!user || user.isSuspended) {
      res.status(403).json({ ok: false, message: "Account unavailable or suspended." });
      return;
    }
    res.json({ ok: true, user: sanitizeUser(user) });
  } catch (err) {
    console.error("[auth/me]", err);
    res.status(500).json({ ok: false, message: "Failed to load profile." });
  }
});

router.patch("/me", requireAuth, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  if (req.auth?.role !== "admin") {
    res.status(403).json({
      ok: false,
      message: "Account profile details are managed strictly by the administrator.",
    });
    return;
  }

  if (
    !req.body ||
    Object.keys(req.body).some((key) => key !== "fullName") ||
    typeof req.body.fullName !== "string"
  ) {
    res.status(400).json({ ok: false, message: "Only the profile name can be updated here." });
    return;
  }

  const fullName = req.body.fullName.trim();
  if (fullName.length < 2 || fullName.length > 80) {
    res.status(400).json({ ok: false, message: "Name must be between 2 and 80 characters." });
    return;
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.auth?.sub,
      { $set: { fullName } },
      { new: true, runValidators: true }
    );
    if (!user) {
      res.status(404).json({ ok: false, message: "User not found." });
      return;
    }
    res.json({ ok: true, user: sanitizeUser(user) });
  } catch (err) {
    console.error("[auth/profile-update]", err);
    res.status(500).json({ ok: false, message: "Failed to update profile." });
  }
});

router.patch("/biometric", requireAuth, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const enabled = Boolean(req.body?.enabled);
    const user = await User.findByIdAndUpdate(
      req.auth?.sub,
      { biometricEnabled: enabled },
      { new: true }
    );
    if (!user) {
      res.status(404).json({ ok: false, message: "User not found." });
      return;
    }
    res.json({ ok: true, user: sanitizeUser(user) });
  } catch (err) {
    console.error("[auth/biometric]", err);
    res.status(500).json({ ok: false, message: "Failed to update biometric preference." });
  }
});

export default router;
