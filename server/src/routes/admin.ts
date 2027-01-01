import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { getDatabaseStatus } from "../config/db";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { User, type IUser } from "../models/User";
import { ServiceRequest, type ServiceStatus } from "../models/ServiceRequest";
import { DirectoryRecord, type DirectoryStatus } from "../models/DirectoryRecord";
import { Location } from "../models/Location";
import { OtpChallenge } from "../models/OtpChallenge";
import { UserAsset, type IUserAsset, type UserAssetKind } from "../models/UserAsset";
import { assetUploadMiddleware } from "../middleware/assetUpload";
import {
  CloudinaryConfigurationError,
  CloudinaryOperationError,
  detectImageMime,
  removeAssetById,
  removeGlobalAsset,
  removeUserAsset,
  sanitizeGlobalAsset,
  sanitizeUserAsset,
  storeGlobalAsset,
  storeUserAsset,
} from "../services/cloudinaryAssets";

const router = Router();
const VALID_ROLES = ["traveler", "crew", "admin"] as const;
const VALID_SERVICE_STATUSES: ServiceStatus[] = ["pending", "approved", "completed", "cancelled"];
const VALID_DIRECTORY_STATUSES: DirectoryStatus[] = ["active", "pending", "suspended"];

function isDbReady(res: Response): boolean {
  const db = getDatabaseStatus();
  if (db.status !== "connected") {
    res.status(503).json({ ok: false, message: `Database unavailable (${db.status}).` });
    return false;
  }
  return true;
}

const VALID_ASSET_KINDS: UserAssetKind[] = [
  "profile-photo",
  "id-card",
  "driving-license",
  "passport",
  "visa",
];

function hashOtpCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function sanitizeUser(
  user: IUser,
  activeChallenge?: { plainCode?: string; referenceId: string; expiresAt: Date } | null
) {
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
    biometricEnabled: Boolean(user.biometricEnabled),
    adminOtpCode: user.adminOtpCode || "",
    activeOtp:
      activeChallenge && activeChallenge.plainCode
        ? {
            code: activeChallenge.plainCode,
            referenceId: activeChallenge.referenceId,
            expiresAt: activeChallenge.expiresAt.toISOString(),
          }
        : null,
    details: user.details || {},
    createdAt: user.createdAt,
  };
}

function generatePassCode(): string {
  return `AD-2026-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === 11000;
}

router.use(requireAuth, requireAdmin);

router.get("/overview", async (_req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const [
      usersCount,
      suspendedUsersCount,
      servicesCount,
      pendingServicesCount,
      familyCount,
      workersCount,
      locationsCount,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isSuspended: true }),
      ServiceRequest.countDocuments(),
      ServiceRequest.countDocuments({ status: "pending" }),
      DirectoryRecord.countDocuments({ category: "family" }),
      DirectoryRecord.countDocuments({ category: "worker" }),
      Location.countDocuments(),
    ]);

    res.json({
      ok: true,
      stats: {
        usersCount,
        activeUsersCount: usersCount - suspendedUsersCount,
        suspendedUsersCount,
        servicesCount,
        pendingServicesCount,
        familyCount,
        workersCount,
        locationsCount,
      },
    });
  } catch (err) {
    console.error("[admin/overview]", err);
    res.status(500).json({ ok: false, message: "Failed to load admin overview." });
  }
});

router.get("/users", async (_req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const [users, activeChallenges] = await Promise.all([
      User.find().select("-passwordHash").sort({ createdAt: -1 }).limit(200),
      OtpChallenge.find({ expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }),
    ]);
    const challengeByUser = new Map<
      string,
      { plainCode?: string; referenceId: string; expiresAt: Date }
    >();
    for (const ch of activeChallenges) {
      const uid = ch.userId.toString();
      if (!challengeByUser.has(uid)) {
        challengeByUser.set(uid, ch);
      }
    }
    res.json({
      ok: true,
      users: users.map((u) => sanitizeUser(u, challengeByUser.get(u._id.toString()) || null)),
    });
  } catch (err) {
    console.error("[admin/users/list]", err);
    res.status(500).json({ ok: false, message: "Failed to load users." });
  }
});

router.get("/assets", async (_req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const assets = await UserAsset.find()
      .populate("ownerId", "fullName email userId passCode")
      .sort({ updatedAt: -1 });
    res.json({
      ok: true,
      items: assets.map((asset) => {
        const owner = asset.ownerId as unknown as {
          _id: mongoose.Types.ObjectId;
          fullName: string;
          email: string;
          userId?: string;
          passCode: string;
        } | null;
        return {
          ...sanitizeUserAsset(asset as IUserAsset),
          owner: owner?._id
            ? {
                id: owner._id.toString(),
                fullName: owner.fullName,
                email: owner.email,
                userId: owner.userId || owner.passCode,
              }
            : null,
        };
      }),
    });
  } catch (err) {
    console.error("[admin/assets/list]", err);
    res.status(500).json({ ok: false, message: "Failed to load user images." });
  }
});

router.put(
  "/users/:userId/assets/:kind",
  assetUploadMiddleware,
  async (req: Request, res: Response) => {
    if (!isDbReady(res)) return;

    const userId = String(req.params.userId || "");
    const kind = String(req.params.kind || "");
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ ok: false, message: "Invalid user ID." });
      return;
    }
    if (!VALID_ASSET_KINDS.includes(kind as UserAssetKind)) {
      res.status(400).json({ ok: false, message: "Invalid image category." });
      return;
    }
    if (!req.file) {
      res.status(400).json({ ok: false, message: "Choose an image to upload." });
      return;
    }

    const mimeType = detectImageMime(req.file.buffer);
    if (!mimeType || mimeType !== req.file.mimetype) {
      res.status(415).json({
        ok: false,
        message: "Upload a valid JPEG, PNG, or WebP image.",
      });
      return;
    }

    try {
      const user = await User.findById(userId).select("_id");
      if (!user) {
        res.status(404).json({ ok: false, message: "User not found." });
        return;
      }
      const asset = await storeUserAsset(
        userId,
        kind as UserAssetKind,
        req.file.buffer,
        mimeType,
        req.file.originalname
      );
      res.json({ ok: true, asset: sanitizeUserAsset(asset) });
    } catch (err) {
      if (err instanceof CloudinaryConfigurationError) {
        res.status(503).json({ ok: false, message: "Cloudinary is not configured on the server." });
        return;
      }
      if (err instanceof CloudinaryOperationError) {
        res.status(502).json({ ok: false, message: err.message });
        return;
      }
      console.error("[admin/assets/upload]", err);
      res.status(500).json({ ok: false, message: "Unable to upload the user image." });
    }
  }
);

router.put(
  "/global/default-qr",
  assetUploadMiddleware,
  async (req: Request, res: Response) => {
    if (!isDbReady(res)) return;

    if (!req.file) {
      res.status(400).json({ ok: false, message: "Choose a QR code image to upload." });
      return;
    }

    const mimeType = detectImageMime(req.file.buffer);
    if (!mimeType || mimeType !== req.file.mimetype) {
      res.status(415).json({
        ok: false,
        message: "Upload a valid JPEG, PNG, or WebP image.",
      });
      return;
    }

    try {
      const asset = await storeGlobalAsset(
        "default-qr",
        req.file.buffer,
        mimeType,
        req.file.originalname
      );
      res.json({ ok: true, asset: sanitizeGlobalAsset(asset) });
    } catch (err) {
      if (err instanceof CloudinaryConfigurationError) {
        res.status(503).json({ ok: false, message: "Cloudinary is not configured on the server." });
        return;
      }
      if (err instanceof CloudinaryOperationError) {
        res.status(502).json({ ok: false, message: err.message });
        return;
      }
      console.error("[admin/global/default-qr/upload]", err);
      res.status(500).json({ ok: false, message: "Unable to upload the default QR image." });
    }
  }
);

router.delete("/global/default-qr", async (_req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const removed = await removeGlobalAsset("default-qr");
    if (!removed) {
      res.status(404).json({ ok: false, message: "Default QR image not found." });
      return;
    }
    res.json({ ok: true, deletedKey: "default-qr" });
  } catch (err) {
    if (err instanceof CloudinaryConfigurationError) {
      res.status(503).json({ ok: false, message: "Cloudinary is not configured on the server." });
      return;
    }
    if (err instanceof CloudinaryOperationError) {
      res.status(502).json({ ok: false, message: err.message });
      return;
    }
    console.error("[admin/global/default-qr/delete]", err);
    res.status(500).json({ ok: false, message: "Unable to delete the default QR image." });
  }
});

router.delete("/assets/:assetId", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  const assetId = String(req.params.assetId || "");
  if (!mongoose.Types.ObjectId.isValid(assetId)) {
    res.status(400).json({ ok: false, message: "Invalid image ID." });
    return;
  }

  try {
    const removed = await removeAssetById(assetId);
    if (!removed) {
      res.status(404).json({ ok: false, message: "Image not found." });
      return;
    }
    res.json({ ok: true, deletedId: assetId });
  } catch (err) {
    if (err instanceof CloudinaryConfigurationError) {
      res.status(503).json({ ok: false, message: "Cloudinary is not configured on the server." });
      return;
    }
    if (err instanceof CloudinaryOperationError) {
      res.status(502).json({ ok: false, message: err.message });
      return;
    }
    console.error("[admin/assets/delete]", err);
    res.status(500).json({ ok: false, message: "Unable to delete the user image." });
  }
});

router.post("/users", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const userId = String(req.body?.userId || "").trim().toLowerCase();
    const fullName = String(req.body?.fullName || userId).trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const role = String(req.body?.role || "traveler") as (typeof VALID_ROLES)[number];
    const phoneNumber = String(req.body?.phoneNumber || "").trim();
    const adminOtpCode = String(req.body?.adminOtpCode || "").trim();

    if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(userId)) {
      res.status(400).json({
        ok: false,
        message: "User ID must be 3-32 characters and use letters, numbers, dots, underscores, or hyphens.",
      });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ ok: false, message: "Full name must be at least 2 characters." });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, message: "Valid email address is required when provided." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ ok: false, message: "Password must be at least 8 characters." });
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ ok: false, message: "Invalid role specified." });
      return;
    }
    if (phoneNumber && !/^[+\d\s()-]{6,24}$/.test(phoneNumber)) {
      res.status(400).json({ ok: false, message: "Phone number must be 6-24 valid digits/characters." });
      return;
    }
    if (adminOtpCode && !/^\d{6}$/.test(adminOtpCode)) {
      res.status(400).json({ ok: false, message: "Admin OTP code must be exactly 6 digits." });
      return;
    }

    const exists = await User.findOne({
      $or: [
        { userId },
        { passCode: userId.toUpperCase() },
        ...(email ? [{ email }] : []),
      ],
    }).select("_id");
    if (exists) {
      res.status(409).json({ ok: false, message: "That User ID or email is already in use." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await User.create({
      userId,
      fullName,
      ...(email ? { email } : {}),
      passwordHash,
      role,
      passCode: generatePassCode(),
      isVerified: true,
      isSuspended: false,
      biometricEnabled: false,
      ...(phoneNumber ? { phoneNumber } : {}),
      ...(adminOtpCode ? { adminOtpCode } : {}),
    });

    res.status(201).json({
      ok: true,
      user: sanitizeUser(created),
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      res.status(409).json({ ok: false, message: "That User ID or email is already in use." });
      return;
    }
    console.error("[admin/users/create]", err);
    res.status(500).json({ ok: false, message: "Failed to create user account." });
  }
});

router.patch("/users/:id", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid user ID." });
      return;
    }

    const updates: Record<string, unknown> = {};
    const isSelf = id === req.auth?.sub;
    const currentUser = await User.findById(id).select("userId email role isSuspended authVersion");
    if (!currentUser) {
      res.status(404).json({ ok: false, message: "User not found." });
      return;
    }

    if (req.body?.userId !== undefined) {
      const userId = String(req.body.userId).trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(userId)) {
        res.status(400).json({
          ok: false,
          message: "User ID must be 3-32 characters and use letters, numbers, dots, underscores, or hyphens.",
        });
        return;
      }
      const existingUserId = await User.findOne({
        $or: [{ userId }, { passCode: userId.toUpperCase() }],
        _id: { $ne: id },
      }).select("_id");
      if (existingUserId) {
        res.status(409).json({ ok: false, message: "That User ID is already in use." });
        return;
      }
      updates.userId = userId;
    }

    if (req.body?.email !== undefined) {
      const email = String(req.body.email).trim().toLowerCase();
      if (!email) {
        res.status(400).json({ ok: false, message: "Email cannot be empty; omit it for password-only accounts." });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ ok: false, message: "Valid email address is required." });
        return;
      }
      const existingEmail = await User.findOne({ email, _id: { $ne: id } }).select("_id");
      if (existingEmail) {
        res.status(409).json({ ok: false, message: "That email address is already in use." });
        return;
      }
      updates.email = email;
    }

    if (req.body?.fullName !== undefined) {
      const fullName = String(req.body.fullName).trim();
      if (fullName.length < 2) {
        res.status(400).json({ ok: false, message: "Full name too short." });
        return;
      }
      updates.fullName = fullName;
    }

    if (req.body?.role !== undefined) {
      const nextRole = String(req.body.role) as (typeof VALID_ROLES)[number];
      if (!VALID_ROLES.includes(nextRole)) {
        res.status(400).json({ ok: false, message: "Invalid role." });
        return;
      }
      if (isSelf && nextRole !== "admin") {
        res.status(400).json({ ok: false, message: "You cannot demote your own admin account." });
        return;
      }
      updates.role = nextRole;
    }

    if (req.body?.isSuspended !== undefined) {
      const suspend = Boolean(req.body.isSuspended);
      if (isSelf && suspend) {
        res.status(400).json({ ok: false, message: "You cannot suspend your own account." });
        return;
      }
      updates.isSuspended = suspend;
    }

    if (req.body?.isVerified !== undefined) {
      updates.isVerified = Boolean(req.body.isVerified);
    }

    if (req.body?.phoneNumber !== undefined) {
      const phone = String(req.body.phoneNumber || "").trim();
      if (phone && !/^[+\d\s()-]{6,24}$/.test(phone)) {
        res.status(400).json({ ok: false, message: "Phone number must be 6-24 valid digits/characters." });
        return;
      }
      updates.phoneNumber = phone;
    }

    if (req.body?.adminOtpCode !== undefined) {
      const code = String(req.body.adminOtpCode || "").trim();
      if (code && !/^\d{6}$/.test(code)) {
        res.status(400).json({ ok: false, message: "Admin OTP code must be exactly 6 digits." });
        return;
      }
      updates.adminOtpCode = code;
    }

    if (req.body?.details && typeof req.body.details === "object") {
      const raw = req.body.details as Record<string, unknown>;
      const fields = [
        "birthCity",
        "birthCountry",
        "dateOfBirth",
        "maritalStatus",
        "religion",
        "sponsorshipTransfers",
        "workPermit",
        "sponsorName",
        "sponsorId",
        "bloodType",
        "healthIssueDate",
        "healthExpiryDate",
        "hajjStatus",
        "lastHajjYear",
        "passportNumber",
        "passportType",
        "passportIssueDate",
        "passportExpiry",
        "passportIssueCity",
        "passportDeposit",
        "passportStatus",
        "idIssueDate",
        "idExpiry",
        "idVersion",
        "fullNameAr",
        "nationality",
        "nationalityAr",
        "birthPlaceAr",
        "religionAr",
        "occupation",
        "occupationAr",
        "idIssuePlaceAr",
        "workRegionAr",
        "sponsorNameAr",
        "licenseType",
        "licenseIssueDate",
        "licenseExpiry",
        "travelStatus",
        "borderNumber",
      ] as const;
      for (const field of fields) {
        if (raw[field] !== undefined) {
          updates[`details.${field}`] = String(raw[field] || "").trim().slice(0, 120);
        }
      }
    }

    if (req.body?.newPassword !== undefined && String(req.body.newPassword).length > 0) {
      const rawPwd = String(req.body.newPassword);
      if (rawPwd.trim().length === 0 || rawPwd.length < 8) {
        res.status(400).json({ ok: false, message: "New password must be at least 8 characters." });
        return;
      }
      updates.passwordHash = await bcrypt.hash(rawPwd, 10);
    }

    const accessChanged =
      (updates.role !== undefined && updates.role !== currentUser.role) ||
      (updates.isSuspended !== undefined && updates.isSuspended !== currentUser.isSuspended) ||
      (updates.email !== undefined && updates.email !== currentUser.email) ||
      updates.passwordHash !== undefined;
    if (accessChanged) {
      updates.authVersion = currentUser.authVersion + 1;
    }

    const updated = await User.findByIdAndUpdate(id, { $set: updates }, { new: true });
    if (!updated) {
      res.status(404).json({ ok: false, message: "User not found." });
      return;
    }

    if (typeof updates.adminOtpCode === "string" && /^\d{6}$/.test(updates.adminOtpCode)) {
      await OtpChallenge.updateMany(
        { userId: updated._id, expiresAt: { $gt: new Date() } },
        {
          $set: {
            codeHash: hashOtpCode(updates.adminOtpCode),
            plainCode: updates.adminOtpCode,
            attempts: 0,
          },
        }
      );
    }

    const activeChallenge = await OtpChallenge.findOne({
      userId: updated._id,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    res.json({ ok: true, user: sanitizeUser(updated, activeChallenge) });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      res.status(409).json({ ok: false, message: "That User ID or email is already in use." });
      return;
    }
    console.error("[admin/users/update]", err);
    res.status(500).json({ ok: false, message: "Failed to update user." });
  }
});

router.post("/users/:id/otp", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid user ID." });
      return;
    }

    const clear = Boolean(req.body?.clear);
    const generate = Boolean(req.body?.generate);
    let nextCode = String(req.body?.otpCode || "").trim();

    if (clear) {
      nextCode = "";
    } else if (generate) {
      nextCode = crypto.randomInt(100000, 1000000).toString();
    } else if (!/^\d{6}$/.test(nextCode)) {
      res.status(400).json({ ok: false, message: "OTP code must be exactly 6 digits." });
      return;
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: { adminOtpCode: nextCode } },
      { new: true }
    );
    if (!updated) {
      res.status(404).json({ ok: false, message: "User not found." });
      return;
    }

    if (nextCode) {
      await OtpChallenge.updateMany(
        { userId: updated._id, expiresAt: { $gt: new Date() } },
        {
          $set: {
            codeHash: hashOtpCode(nextCode),
            plainCode: nextCode,
            attempts: 0,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        }
      );
    }

    const activeChallenge = await OtpChallenge.findOne({
      userId: updated._id,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    res.json({
      ok: true,
      user: sanitizeUser(updated, activeChallenge),
    });
  } catch (err) {
    console.error("[admin/users/otp]", err);
    res.status(500).json({ ok: false, message: "Failed to update OTP code." });
  }
});

router.delete("/users/:id", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid user ID." });
      return;
    }
    if (id === req.auth?.sub) {
      res.status(400).json({ ok: false, message: "You cannot delete your own admin account." });
      return;
    }

    await Promise.all([
      removeUserAsset(id, "profile-photo"),
      removeUserAsset(id, "id-card"),
      removeUserAsset(id, "driving-license"),
      removeUserAsset(id, "passport"),
      removeUserAsset(id, "visa"),
    ]);

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ ok: false, message: "User not found." });
      return;
    }

    await Promise.all([
      ServiceRequest.deleteMany({ userId: id }),
      DirectoryRecord.deleteMany({ userId: id }),
      OtpChallenge.deleteMany({ userId: id }),
    ]);

    res.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("[admin/users/delete]", err);
    res.status(500).json({ ok: false, message: "Failed to delete user." });
  }
});

router.get("/services", async (_req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const items = await ServiceRequest.find()
      .populate("userId", "fullName email passCode")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      ok: true,
      items: items.map((doc) => {
        const owner = doc.userId as unknown as {
          _id?: mongoose.Types.ObjectId;
          fullName?: string;
          email?: string;
          passCode?: string;
        };
        return {
          id: doc._id.toString(),
          serviceType: doc.serviceType,
          title: doc.title,
          flightNumber: doc.flightNumber,
          scheduledDate: doc.scheduledDate,
          notes: doc.notes,
          status: doc.status,
          referenceCode: doc.referenceCode,
          ownerName: owner?.fullName || "Unknown",
          ownerEmail: owner?.email || "",
          createdAt: doc.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error("[admin/services]", err);
    res.status(500).json({ ok: false, message: "Failed to load service requests." });
  }
});

router.patch("/services/:id", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid service request ID." });
      return;
    }

    const status = String(req.body?.status || "") as ServiceStatus;
    if (!VALID_SERVICE_STATUSES.includes(status)) {
      res.status(400).json({ ok: false, message: "Invalid status value." });
      return;
    }

    const updated = await ServiceRequest.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true }
    );
    if (!updated) {
      res.status(404).json({ ok: false, message: "Service request not found." });
      return;
    }

    res.json({
      ok: true,
      item: {
        id: updated._id.toString(),
        status: updated.status,
      },
    });
  } catch (err) {
    console.error("[admin/services/update]", err);
    res.status(500).json({ ok: false, message: "Failed to update service status." });
  }
});

router.get("/directory", async (_req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const items = await DirectoryRecord.find()
      .populate("userId", "fullName email")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      ok: true,
      items: items.map((doc) => {
        const owner = doc.userId as unknown as { fullName?: string; email?: string };
        return {
          id: doc._id.toString(),
          category: doc.category,
          fullName: doc.fullName,
          relationOrRole: doc.relationOrRole,
          documentRef: doc.documentRef,
          nationality: doc.nationality,
          permitCode: doc.permitCode,
          status: doc.status,
          ownerName: owner?.fullName || "Unknown",
          ownerEmail: owner?.email || "",
          createdAt: doc.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error("[admin/directory]", err);
    res.status(500).json({ ok: false, message: "Failed to load directory records." });
  }
});

router.patch("/directory/:id", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid record ID." });
      return;
    }

    const status = String(req.body?.status || "") as DirectoryStatus;
    if (!VALID_DIRECTORY_STATUSES.includes(status)) {
      res.status(400).json({ ok: false, message: "Invalid status value." });
      return;
    }

    const updated = await DirectoryRecord.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true }
    );
    if (!updated) {
      res.status(404).json({ ok: false, message: "Record not found." });
      return;
    }

    res.json({
      ok: true,
      item: {
        id: updated._id.toString(),
        status: updated.status,
      },
    });
  } catch (err) {
    console.error("[admin/directory/update]", err);
    res.status(500).json({ ok: false, message: "Failed to update record status." });
  }
});

router.post("/locations", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const code = String(req.body?.code || "").trim().toUpperCase();
    const nameEn = String(req.body?.nameEn || "").trim();
    const nameAr = String(req.body?.nameAr || nameEn).trim();
    const cityEn = String(req.body?.cityEn || "").trim();
    const cityAr = String(req.body?.cityAr || cityEn).trim();
    const terminal = String(req.body?.terminal || "").trim();
    const hours = String(req.body?.hours || "24/7").trim();

    if (!code || !nameEn || !cityEn || !terminal) {
      res.status(400).json({ ok: false, message: "Code, name, city, and branch area are required." });
      return;
    }

    const created = await Location.create({
      code,
      nameEn,
      nameAr,
      cityEn,
      cityAr,
      terminal,
      hours,
      services: ["Account Activation", "Pass Verification", "Member Support"],
      active: true,
    });

    res.status(201).json({
      ok: true,
      item: {
        id: created._id.toString(),
        code: created.code,
        nameEn: created.nameEn,
        nameAr: created.nameAr,
        cityEn: created.cityEn,
        cityAr: created.cityAr,
        terminal: created.terminal,
        hours: created.hours,
        services: created.services,
      },
    });
  } catch (err) {
    console.error("[admin/locations/create]", err);
    res.status(500).json({ ok: false, message: "Failed to create service desk." });
  }
});

router.delete("/locations/:id", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid location ID." });
      return;
    }

    const deleted = await Location.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ ok: false, message: "Location not found." });
      return;
    }

    res.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("[admin/locations/delete]", err);
    res.status(500).json({ ok: false, message: "Failed to delete service desk." });
  }
});

export default router;
