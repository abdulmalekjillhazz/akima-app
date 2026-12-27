import mongoose, { Document, Schema, Types } from "mongoose";

export type DirectoryCategory = "family" | "worker";
export type DirectoryStatus = "active" | "pending" | "suspended";

export interface IDirectoryRecord extends Document {
  userId: Types.ObjectId;
  category: DirectoryCategory;
  fullName: string;
  relationOrRole: string;
  documentRef: string;
  nationality: string;
  permitCode: string;
  status: DirectoryStatus;
  createdAt: Date;
  updatedAt: Date;
}

const DirectoryRecordSchema = new Schema<IDirectoryRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: {
      type: String,
      enum: ["family", "worker"],
      required: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    relationOrRole: { type: String, required: true, trim: true, maxlength: 80 },
    documentRef: { type: String, default: "", trim: true, uppercase: true, maxlength: 40 },
    nationality: { type: String, default: "", trim: true, maxlength: 60 },
    permitCode: { type: String, required: true, unique: true, trim: true },
    status: {
      type: String,
      enum: ["active", "pending", "suspended"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export const DirectoryRecord = mongoose.model<IDirectoryRecord>(
  "DirectoryRecord",
  DirectoryRecordSchema
);
