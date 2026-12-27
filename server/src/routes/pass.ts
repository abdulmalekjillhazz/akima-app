import { Router, type Request, type Response } from "express";
import { getDatabaseStatus } from "../config/db";
import { requireAuth } from "../middleware/auth";
import { User } from "../models/User";
import { ServiceRequest } from "../models/ServiceRequest";

const router = Router();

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

/**
 * Public pass verification endpoint (used by QR scan / gate check screen).
 * Exposes ONLY minimal verification fields (no email or sensitive account data).
 */
router.get("/verify", async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const rawCode = String(req.query.code || "").trim().toUpperCase();
    if (!rawCode || rawCode.length < 5) {
      res.status(400).json({ ok: false, valid: false, message: "Pass code is required." });
      return;
    }

    const user = await User.findOne({ passCode: rawCode });
    if (!user) {
      res.status(404).json({
        ok: false,
        valid: false,
        message: `No active pass found for code "${rawCode}".`,
      });
      return;
    }

    const activeServicesCount = await ServiceRequest.countDocuments({
      userId: user._id,
      status: { $in: ["pending", "approved"] },
    });

    res.json({
      ok: true,
      valid: user.isVerified && !user.isSuspended,
      pass: {
        passCode: user.passCode,
        holderName: user.fullName,
        role: user.role,
        isVerified: user.isVerified && !user.isSuspended,
        activeServicesCount,
        issuedAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("[pass/verify]", err);
    res.status(500).json({ ok: false, valid: false, message: "Pass verification failed." });
  }
});

router.get("/me", requireAuth, async (req: Request, res: Response) => {
  if (!isDbReady(res)) return;

  try {
    const user = await User.findById(req.auth?.sub);
    if (!user) {
      res.status(404).json({ ok: false, message: "User not found." });
      return;
    }

    const activeServicesCount = await ServiceRequest.countDocuments({
      userId: user._id,
      status: { $in: ["pending", "approved"] },
    });

    res.json({
      ok: true,
      pass: {
        passCode: user.passCode,
        holderName: user.fullName,
        role: user.role,
        isVerified: user.isVerified,
        activeServicesCount,
        issuedAt: user.createdAt,
        qrPayload: `ABSHER:PASS:${user.passCode}`,
      },
    });
  } catch (err) {
    console.error("[pass/me]", err);
    res.status(500).json({ ok: false, message: "Failed to load pass details." });
  }
});

export default router;
