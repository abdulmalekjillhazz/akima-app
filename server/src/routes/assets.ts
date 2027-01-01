import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { getDatabaseStatus } from "../config/db";
import { assetUploadMiddleware } from "../middleware/assetUpload";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { UserAsset, type UserAssetKind } from "../models/UserAsset";
import { GlobalAsset } from "../models/GlobalAsset";
import {
  CloudinaryConfigurationError,
  CloudinaryOperationError,
  detectImageMime,
  removeUserAsset,
  sanitizeGlobalAsset,
  sanitizeUserAsset,
  sendUserAssetContent,
  storeUserAsset,
} from "../services/cloudinaryAssets";

const router = Router();
const VALID_KINDS: UserAssetKind[] = [
  "profile-photo",
  "id-card",
  "driving-license",
  "passport",
  "visa",
];

function isDbReady(res: Response): boolean {
  const db = getDatabaseStatus();
  if (db.status !== "connected") {
    res.status(503).json({ ok: false, message: `Database unavailable (${db.status}).` });
    return false;
  }
  return true;
}

function parseKind(value: string): UserAssetKind | null {
  return VALID_KINDS.includes(value as UserAssetKind) ? (value as UserAssetKind) : null;
}

function handleAssetError(res: Response, err: unknown, action: string): void {
  if (err instanceof CloudinaryConfigurationError) {
    res.status(503).json({ ok: false, message: "Cloudinary is not configured on the server." });
    return;
  }
  if (err instanceof CloudinaryOperationError) {
    res.status(502).json({ ok: false, message: err.message });
    return;
  }
  console.error(`[assets/${action}]`, err);
  res.status(500).json({ ok: false, message: "Unable to process the user image." });
}

router.use(requireAuth);

router.get("/me", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const assets = await UserAsset.find({ ownerId: req.auth?.sub }).sort({ kind: 1 });
    res.json({ ok: true, items: assets.map(sanitizeUserAsset) });
  } catch (err) {
    console.error("[assets/me/list]", err);
    res.status(500).json({ ok: false, message: "Failed to load your images." });
  }
});

router.put("/me/:kind", requireAdmin, assetUploadMiddleware, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  const kind = parseKind(String(req.params.kind || ""));
  if (!kind) {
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
    const asset = await storeUserAsset(
      req.auth!.sub,
      kind,
      req.file.buffer,
      mimeType,
      req.file.originalname
    );
    res.json({ ok: true, asset: sanitizeUserAsset(asset) });
  } catch (err) {
    handleAssetError(res, err, "upload");
  }
});

router.delete("/me/:kind", requireAdmin, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  const kind = parseKind(String(req.params.kind || ""));
  if (!kind) {
    res.status(400).json({ ok: false, message: "Invalid image category." });
    return;
  }

  try {
    const removed = await removeUserAsset(req.auth!.sub, kind);
    if (!removed) {
      res.status(404).json({ ok: false, message: "Image not found." });
      return;
    }
    res.json({ ok: true, deletedKind: kind });
  } catch (err) {
    handleAssetError(res, err, "delete");
  }
});

router.get("/global/default-qr", async (_req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const asset = await GlobalAsset.findOne({ key: "default-qr" });
    res.json({ ok: true, asset: asset ? sanitizeGlobalAsset(asset) : null });
  } catch (err) {
    console.error("[assets/global/default-qr]", err);
    res.status(500).json({ ok: false, message: "Failed to load default QR image." });
  }
});

router.get("/global/default-qr/content", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const asset = await GlobalAsset.findOne({ key: "default-qr" });
    if (!asset) {
      res.status(404).json({ ok: false, message: "Default QR image not uploaded yet." });
      return;
    }
    await sendUserAssetContent(asset, res, req.query.download === "1");
  } catch (err) {
    handleAssetError(res, err, "global-content");
  }
});

router.get("/:id/content", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  const id = String(req.params.id || "");
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ ok: false, message: "Invalid image ID." });
    return;
  }

  try {
    const asset = await UserAsset.findById(id);
    if (!asset) {
      res.status(404).json({ ok: false, message: "Image not found." });
      return;
    }
    if (asset.ownerId.toString() !== req.auth?.sub && req.auth?.role !== "admin") {
      res.status(403).json({ ok: false, message: "You cannot access this image." });
      return;
    }
    await sendUserAssetContent(asset, res, req.query.download === "1");
  } catch (err) {
    handleAssetError(res, err, "content");
  }
});

export default router;
