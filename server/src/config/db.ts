import mongoose from "mongoose";
import { User } from "../models/User";

export type DbStatus = "connected" | "connecting" | "disconnected" | "not_configured";

let lastDbError: string | null = null;

async function ensureUserIndexes(): Promise<void> {
  const collection = mongoose.connection.collection("users");
  let indexes: Awaited<ReturnType<typeof collection.indexes>>;

  try {
    indexes = await collection.indexes();
  } catch (err) {
    if (typeof err !== "object" || err === null || !("code" in err) || err.code !== 26) {
      throw err;
    }
    indexes = [];
  }

  const emailIndexes = indexes.filter((index) => index.key.email === 1);
  const sparseUniqueEmailIndex = emailIndexes.find(
    (index) => index.unique === true && index.sparse === true
  );

  for (const index of emailIndexes) {
    if (index.name !== sparseUniqueEmailIndex?.name) {
      if (!index.name) {
        throw new Error("Cannot migrate an unnamed user email index.");
      }
      await collection.dropIndex(index.name);
    }
  }

  if (!sparseUniqueEmailIndex) {
    await collection.createIndex(
      { email: 1 },
      { unique: true, sparse: true, name: "email_1" }
    );
  }

  await User.createIndexes();
}

/**
 * Connect to MongoDB if MONGODB_URI is provided.
 * Keeps the API server running even if MongoDB is not configured yet so health checks work.
 */
export async function connectDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    lastDbError = "MONGODB_URI is not set in api/.env";
    console.warn("[db] MONGODB_URI not set — running API without database connection.");
    return;
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    lastDbError = err instanceof Error ? err.message : String(err);
    console.error("[db] MongoDB connection failed:", lastDbError);
    return;
  }

  try {
    await ensureUserIndexes();
    lastDbError = null;
    console.log("[db] Connected to MongoDB");
  } catch (err) {
    lastDbError = err instanceof Error ? err.message : String(err);
    console.error("[db] Failed to configure user indexes:", lastDbError);
    await mongoose.disconnect();
    throw err;
  }
}

export function getDatabaseStatus(): { status: DbStatus; error: string | null } {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    return { status: "not_configured", error: lastDbError };
  }

  const readyState = mongoose.connection.readyState;
  if (readyState === 1) return { status: "connected", error: null };
  if (readyState === 2) return { status: "connecting", error: lastDbError };
  return { status: "disconnected", error: lastDbError };
}
