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
  passportType?: string;
  passportIssueDate?: string;
  passportExpiry?: string;
  passportIssueCity?: string;
  passportDeposit?: string;
  passportStatus?: string;
  idIssueDate?: string;
  idExpiry?: string;
  idVersion?: string;
  fullNameAr?: string;
  nationality?: string;
  nationalityAr?: string;
  birthPlaceAr?: string;
  religionAr?: string;
  occupation?: string;
  occupationAr?: string;
  idIssuePlaceAr?: string;
  workRegionAr?: string;
  sponsorNameAr?: string;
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
  phoneNumber?: string;
  isVerified: boolean;
  isSuspended: boolean;
  biometricEnabled: boolean;
  adminOtpCode?: string;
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
    passportType: { type: String, trim: true, maxlength: 40, default: "" },
    passportIssueDate: { type: String, trim: true, maxlength: 32, default: "" },
    passportExpiry: { type: String, trim: true, maxlength: 32, default: "" },
    passportIssueCity: { type: String, trim: true, maxlength: 80, default: "" },
    passportDeposit: { type: String, trim: true, maxlength: 40, default: "" },
    passportStatus: { type: String, trim: true, maxlength: 32, default: "" },
    idIssueDate: { type: String, trim: true, maxlength: 32, default: "" },
    idExpiry: { type: String, trim: true, maxlength: 32, default: "" },
    idVersion: { type: String, trim: true, maxlength: 8, default: "1" },
    fullNameAr: { type: String, trim: true, maxlength: 120, default: "" },
    nationality: { type: String, trim: true, maxlength: 80, default: "" },
    nationalityAr: { type: String, trim: true, maxlength: 80, default: "" },
    birthPlaceAr: { type: String, trim: true, maxlength: 80, default: "" },
    religionAr: { type: String, trim: true, maxlength: 40, default: "" },
    occupation: { type: String, trim: true, maxlength: 120, default: "" },
    occupationAr: { type: String, trim: true, maxlength: 120, default: "" },
    idIssuePlaceAr: { type: String, trim: true, maxlength: 120, default: "" },
    workRegionAr: { type: String, trim: true, maxlength: 80, default: "" },
    sponsorNameAr: { type: String, trim: true, maxlength: 120, default: "" },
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
    phoneNumber: { type: String, trim: true, maxlength: 24, default: "" },
    isVerified: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    biometricEnabled: { type: Boolean, default: false },
    adminOtpCode: { type: String, trim: true, maxlength: 6, default: "" },
    authVersion: { type: Number, default: 0, min: 0 },
    details: { type: UserProfileDetailsSchema, default: () => ({}) },
  },
  { timestamps: true, autoIndex: false }
);

export const User = mongoose.model<IUser>("User", UserSchema);
