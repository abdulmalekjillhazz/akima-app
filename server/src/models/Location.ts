import mongoose, { Document, Schema } from "mongoose";

export interface ILocation extends Document {
  code: string;
  nameEn: string;
  nameAr: string;
  cityEn: string;
  cityAr: string;
  terminal: string;
  hours: string;
  services: string[];
  active: boolean;
}

const LocationSchema = new Schema<ILocation>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    nameEn: { type: String, required: true, trim: true },
    nameAr: { type: String, required: true, trim: true },
    cityEn: { type: String, required: true, trim: true },
    cityAr: { type: String, required: true, trim: true },
    terminal: { type: String, required: true, trim: true },
    hours: { type: String, required: true, trim: true },
    services: [{ type: String }],
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Location = mongoose.model<ILocation>("Location", LocationSchema);
