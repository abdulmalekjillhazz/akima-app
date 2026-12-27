import bcrypt from "bcryptjs";
import { getDatabaseStatus } from "../config/db";
import { User } from "../models/User";

/**
 * Ensures at least one verified administrator exists when public signup is disabled.
 * Credentials are read from api/.env (ADMIN_EMAIL / ADMIN_PASSWORD).
 */
export async function seedDefaultAdminIfMissing(): Promise<void> {
  if (getDatabaseStatus().status !== "connected") return;

  const existingAdmin = await User.findOne({ role: "admin" }).select("_id email userId");
  if (existingAdmin) {
    if (!existingAdmin.userId) {
      await User.updateOne({ _id: existingAdmin._id }, { $set: { userId: "admin001" } });
    }
    return;
  }

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@portal.sa").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();

  if (!adminPassword || adminPassword.length < 8) {
    console.warn("[seedAdmin] ADMIN_PASSWORD is not configured; skipping initial admin creation.");
    return;
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $setOnInsert: {
        fullName: "System Administrator",
        userId: "admin001",
        email: adminEmail,
        passwordHash,
        passCode: "AD-2026-ADMIN1",
      },
      $set: {
        role: "admin",
        isVerified: true,
        isSuspended: false,
      },
    },
    { upsert: true, new: true }
  );

  console.log(`[seedAdmin] Default administrator ensured (${adminEmail}).`);
}
