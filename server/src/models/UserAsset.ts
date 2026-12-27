import mongoose, { Document, Schema } from "mongoose";

export type UserAssetKind =
  | "profile-photo"
  | "id-card"
  | "driving-license"
  | "passport"
  | "visa";
export type UserAssetMimeType = "image/jpeg" | "image/png" | "image/webp";

export interface IUserAsset extends Document {
  ownerId: mongoose.Types.ObjectId;
  kind: UserAssetKind;
  publicId: string;
  version: number;
  format: string;
  mimeType: UserAssetMimeType;
  bytes: number;
  originalName: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserAssetSchema = new Schema<IUserAsset>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: {
      type: String,
      enum: ["profile-photo", "id-card", "driving-license", "passport", "visa"],
      required: true,
    },
    publicId: { type: String, required: true, unique: true },
    version: { type: Number, required: true },
    format: { type: String, required: true },
    mimeType: { type: String, enum: ["image/jpeg", "image/png", "image/webp"], required: true },
    bytes: { type: Number, required: true, min: 1 },
    originalName: { type: String, required: true, maxlength: 160 },
  },
  { timestamps: true }
);

UserAssetSchema.index({ ownerId: 1, kind: 1 }, { unique: true });

export const UserAsset = mongoose.model<IUserAsset>("UserAsset", UserAssetSchema);
