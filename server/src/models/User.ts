import mongoose, { Document, Schema } from "mongoose";

export interface IUserProfileDetails {
  birthCity?: string;
  birthCountry?: string;
  dateOfBirth?: string;
  maritalStatus?: string;
  religion?: string;
  sponsorshipTransfers?: string;
  workPermit?: string;
  sponsorName?: string;
  sponsorId?: string;
  bloodType?: string;
  healthIssueDate?: string;
  healthExpiryDate?: string;
  hajjStatus?: string;
  lastHajjYear?: string;
  passportNumber?: string;
  passportIssueDate?: string;
  passportExpiry?: string;
  passportStatus?: string;
  idIssueDate?: string;
  idExpiry?: string;
  licenseType?: string;
  licenseIssueDate?: string;
  licenseExpiry?: string;
  travelStatus?: string;
  borderNumber?: string;
}

export interface IUser extends Document {
  userId?: string;
  fullName: string;
  email?: string;
  passwordHash: string;
  role: "traveler" | "crew" | "admin";
  passCode: string;
  isVerified: boolean;
  isSuspended: boolean;
  biometricEnabled: boolean;
  authVersion: number;
  details?: IUserProfileDetails;
  createdAt: Date;
  updatedAt: Date;
}

const UserProfileDetailsSchema = new Schema<IUserProfileDetails>(
  {
    birthCity: { type: String, trim: true, maxlength: 80, default: "" },
    birthCountry: { type: String, trim: true, maxlength: 80, default: "" },
    dateOfBirth: { type: String, trim: true, maxlength: 32, default: "" },
    maritalStatus: { type: String, trim: true, maxlength: 32, default: "" },
    religion: { type: String, trim: true, maxlength: 40, default: "" },
    sponsorshipTransfers: { type: String, trim: true, maxlength: 16, default: "" },
    workPermit: { type: String, trim: true, maxlength: 60, default: "" },
    sponsorName: { type: String, trim: true, maxlength: 120, default: "" },
    sponsorId: { type: String, trim: true, maxlength: 40, default: "" },
    bloodType: { type: String, trim: true, maxlength: 12, default: "" },
    healthIssueDate: { type: String, trim: true, maxlength: 32, default: "" },
    healthExpiryDate: { type: String, trim: true, maxlength: 32, default: "" },
    hajjStatus: { type: String, trim: true, maxlength: 60, default: "" },
    lastHajjYear: { type: String, trim: true, maxlength: 16, default: "" },
    passportNumber: { type: String, trim: true, maxlength: 40, default: "" },
    passportIssueDate: { type: String, trim: true, maxlength: 32, default: "" },
    passportExpiry: { type: String, trim: true, maxlength: 32, default: "" },
    passportStatus: { type: String, trim: true, maxlength: 32, default: "" },
    idIssueDate: { type: String, trim: true, maxlength: 32, default: "" },
    idExpiry: { type: String, trim: true, maxlength: 32, default: "" },
    licenseType: { type: String, trim: true, maxlength: 60, default: "" },
    licenseIssueDate: { type: String, trim: true, maxlength: 32, default: "" },
    licenseExpiry: { type: String, trim: true, maxlength: 32, default: "" },
    travelStatus: { type: String, trim: true, maxlength: 32, default: "" },
    borderNumber: { type: String, trim: true, maxlength: 40, default: "" },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    userId: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 32,
      match: /^[a-z0-9._-]+$/,
    },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["traveler", "crew", "admin"], default: "traveler" },
    passCode: { type: String, required: true, unique: true, trim: true },
    isVerified: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    biometricEnabled: { type: Boolean, default: false },
    authVersion: { type: Number, default: 0, min: 0 },
    details: { type: UserProfileDetailsSchema, default: () => ({}) },
  },
  { timestamps: true, autoIndex: false }
);

export const User = mongoose.model<IUser>("User", UserSchema);
