import mongoose, { Document, Schema } from "mongoose";
import type { UserAssetMimeType } from "./UserAsset";

export type GlobalAssetKey = "default-qr";

export interface IGlobalAsset extends Document {
  key: GlobalAssetKey;
  publicId: string;
  version: number;
  format: string;
  mimeType: UserAssetMimeType;
  bytes: number;
  originalName: string;
  createdAt: Date;
  updatedAt: Date;
}

const GlobalAssetSchema = new Schema<IGlobalAsset>(
  {
    key: {
      type: String,
      enum: ["default-qr"],
      required: true,
      unique: true,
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

export const GlobalAsset = mongoose.model<IGlobalAsset>("GlobalAsset", GlobalAssetSchema);
