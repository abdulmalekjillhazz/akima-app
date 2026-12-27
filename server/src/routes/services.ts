import crypto from "crypto";
import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { getDatabaseStatus } from "../config/db";
import { requireAuth } from "../middleware/auth";
import { User } from "../models/User";
import {
  ServiceRequest,
  type IServiceRequest,
  type ServiceStatus,
  type ServiceType,
} from "../models/ServiceRequest";

const router = Router();
const VALID_TYPES: ServiceType[] = [
  "flight_checkin",
  "gate_assistance",
  "travel_permit",
  "lounge_access",
  "id_renewal",
  "address_update",
  "certificate_issue",
  "support_ticket",
];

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

function generateReferenceCode(): string {
  return `SR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

function formatService(doc: IServiceRequest) {
  return {
    id: doc._id.toString(),
    serviceType: doc.serviceType,
    title: doc.title,
    flightNumber: doc.flightNumber,
    scheduledDate: doc.scheduledDate,
    notes: doc.notes,
    status: doc.status,
    referenceCode: doc.referenceCode,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

router.use(requireAuth);

router.get("/", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const items = await ServiceRequest.find({ userId: req.auth?.sub })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      ok: true,
      items: items.map(formatService),
    });
  } catch (err) {
    console.error("[services/list]", err);
    res.status(500).json({ ok: false, message: "Failed to fetch service requests." });
  }
});

router.post("/", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const serviceType = String(req.body?.serviceType || "") as ServiceType;
    const title = String(req.body?.title || "").trim();
    const flightNumber = String(req.body?.flightNumber || "").trim().toUpperCase();
    const scheduledDate = String(req.body?.scheduledDate || "").trim();
    const notes = String(req.body?.notes || "").trim();

    if (!VALID_TYPES.includes(serviceType)) {
      res.status(400).json({ ok: false, message: "Invalid serviceType." });
      return;
    }
    if (title.length < 3) {
      res.status(400).json({ ok: false, message: "Title must be at least 3 characters." });
      return;
    }

    const created = await ServiceRequest.create({
      userId: req.auth?.sub,
      serviceType,
      title,
      flightNumber,
      scheduledDate,
      notes,
      status: "pending",
      referenceCode: generateReferenceCode(),
    });

    res.status(201).json({
      ok: true,
      item: formatService(created),
    });
  } catch (err) {
    console.error("[services/create]", err);
    res.status(500).json({ ok: false, message: "Failed to create service request." });
  }
});

router.patch("/:id", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid service request ID." });
      return;
    }

    const updates: Partial<Pick<IServiceRequest, "status" | "notes" | "flightNumber">> = {};
    if (req.body?.status !== undefined) {
      const nextStatus = String(req.body.status) as ServiceStatus;
      const actor = await User.findById(req.auth?.sub).select("role isSuspended");
      const isAdmin = Boolean(actor && !actor.isSuspended && actor.role === "admin");
      if (!isAdmin && nextStatus !== "cancelled") {
        res.status(403).json({
          ok: false,
          message: "Only the administrator can approve or complete requests.",
        });
        return;
      }
      if (!["pending", "approved", "completed", "cancelled"].includes(nextStatus)) {
        res.status(400).json({ ok: false, message: "Invalid status value." });
        return;
      }
      updates.status = nextStatus;
    }
    if (req.body?.notes !== undefined) {
      updates.notes = String(req.body.notes).trim();
    }
    if (req.body?.flightNumber !== undefined) {
      updates.flightNumber = String(req.body.flightNumber).trim().toUpperCase();
    }

    // Scope query by BOTH _id and userId to prevent unauthorized cross-user modification (IDOR)
    const updated = await ServiceRequest.findOneAndUpdate(
      { _id: id, userId: req.auth?.sub },
      { $set: updates },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ ok: false, message: "Service request not found." });
      return;
    }

    res.json({ ok: true, item: formatService(updated) });
  } catch (err) {
    console.error("[services/update]", err);
    res.status(500).json({ ok: false, message: "Failed to update service request." });
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ ok: false, message: "Invalid service request ID." });
      return;
    }

    const deleted = await ServiceRequest.findOneAndDelete({
      _id: id,
      userId: req.auth?.sub,
    });

    if (!deleted) {
      res.status(404).json({ ok: false, message: "Service request not found." });
      return;
    }

    res.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("[services/delete]", err);
    res.status(500).json({ ok: false, message: "Failed to delete service request." });
  }
});

export default router;
