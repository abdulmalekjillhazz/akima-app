import crypto from "crypto";
import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { getDatabaseStatus } from "../config/db";
import { requireAdmin, requireAuth } from "../middleware/auth";
import {
  DirectoryRecord,
  type DirectoryCategory,
  type DirectoryStatus,
  type IDirectoryRecord,
} from "../models/DirectoryRecord";

const router = Router();
const VALID_CATEGORIES: DirectoryCategory[] = ["family", "worker"];
const VALID_STATUSES: DirectoryStatus[] = ["active", "pending", "suspended"];

function isDbReady(res: Response): boolean {
  const db = getDatabaseStatus();
  if (db.status !== "connected") {
    res.status(503).json({
      ok: false,
      message: `Database unavailable (${db.status}).`,
    });
    return false;
  }
  return true;
}

function generatePermitCode(category: DirectoryCategory): string {
  const prefix = category === "family" ? "FAM" : "WRK";
  return `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

function formatRecord(doc: IDirectoryRecord) {
  return {
    id: doc._id.toString(),
    category: doc.category,
    fullName: doc.fullName,
    relationOrRole: doc.relationOrRole,
    documentRef: doc.documentRef,
    nationality: doc.nationality,
    permitCode: doc.permitCode,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

router.use(requireAuth);

router.get("/", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const category = String(req.query.category || "").trim() as DirectoryCategory;
    const filter: { userId?: string; category?: DirectoryCategory } = {
      userId: req.auth?.sub,
    };
    if (category) {
      if (!VALID_CATEGORIES.includes(category)) {
        res.status(400).json({ ok: false, message: "Invalid category filter." });
        return;
      }
      filter.category = category;
    }

    const items = await DirectoryRecord.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({
      ok: true,
      items: items.map(formatRecord),
    });
  } catch (err) {
    console.error("[directory/list]", err);
    res.status(500).json({ ok: false, message: "Failed to fetch records." });
  }
});

router.post("/", requireAdmin, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const category = String(req.body?.category || "") as DirectoryCategory;
    const fullName = String(req.body?.fullName || "").trim();
    const relationOrRole = String(req.body?.relationOrRole || "").trim();
    const documentRef = String(req.body?.documentRef || "").trim().toUpperCase();
    const nationality = String(req.body?.nationality || "").trim();

    if (!VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ ok: false, message: "Invalid category." });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ ok: false, message: "Full name must be at least 2 characters." });
      return;
    }
    if (!relationOrRole) {
      res.status(400).json({ ok: false, message: "Relation or role is required." });
      return;
    }

    const created = await DirectoryRecord.create({
      userId: req.auth?.sub,
      category,
      fullName,
      relationOrRole,
      documentRef,
      nationality,
      permitCode: generatePermitCode(category),
      status: "pending",
    });

    res.status(201).json({
      ok: true,
      item: formatRecord(created),
    });
  } catch (err) {
    console.error("[directory/create]", err);
    res.status(500).json({ ok: false, message: "Failed to add record." });
  }
});

router.patch("/:id", requireAdmin, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid record ID." });
      return;
    }

    const nextStatus = String(req.body?.status || "") as DirectoryStatus;
    if (!VALID_STATUSES.includes(nextStatus)) {
      res.status(400).json({ ok: false, message: "Invalid status value." });
      return;
    }

    const updated = await DirectoryRecord.findByIdAndUpdate(
      id,
      { $set: { status: nextStatus } },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ ok: false, message: "Record not found." });
      return;
    }

    res.json({
      ok: true,
      item: formatRecord(updated),
    });
  } catch (err) {
    console.error("[directory/update]", err);
    res.status(500).json({ ok: false, message: "Failed to update record." });
  }
});

router.delete("/:id", requireAdmin, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid record ID." });
      return;
    }

    const deleted = await DirectoryRecord.findOneAndDelete({
      _id: id,
      userId: req.auth?.sub,
    });

    if (!deleted) {
      res.status(404).json({ ok: false, message: "Record not found." });
      return;
    }

    res.json({
      ok: true,
      deletedId: id,
    });
  } catch (err) {
    console.error("[directory/delete]", err);
    res.status(500).json({ ok: false, message: "Failed to delete record." });
  }
});

export default router;
