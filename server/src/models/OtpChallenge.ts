import mongoose, { Document, Schema, Types } from "mongoose";

export interface IOtpChallenge extends Document {
  userId: Types.ObjectId;
  email?: string;
  purpose: "register" | "login";
  referenceId: string;
  channel: "email" | "notification";
  codeHash: string;
  plainCode?: string;
  attempts: number;
  expiresAt: Date;
  createdAt: Date;
}

const OtpChallengeSchema = new Schema<IOtpChallenge>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    email: { type: String, required: false, lowercase: true, trim: true, default: "" },
    purpose: { type: String, enum: ["register", "login"], required: true },
    referenceId: { type: String, required: true, trim: true },
    channel: { type: String, enum: ["email", "notification"], default: "notification" },
    codeHash: { type: String, required: true },
    plainCode: { type: String, default: "" },
    attempts: { type: Number, default: 0 },
    // MongoDB TTL index: document auto-deletes when expiresAt is reached
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

export const OtpChallenge = mongoose.model<IOtpChallenge>("OtpChallenge", OtpChallengeSchema);
