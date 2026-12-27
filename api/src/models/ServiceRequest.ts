import mongoose, { Document, Schema, Types } from "mongoose";

export type ServiceType =
  | "flight_checkin"
  | "gate_assistance"
  | "travel_permit"
  | "lounge_access"
  | "id_renewal"
  | "address_update"
  | "certificate_issue"
  | "support_ticket";

export type ServiceStatus = "pending" | "approved" | "completed" | "cancelled";

export interface IServiceRequest extends Document {
  userId: Types.ObjectId;
  serviceType: ServiceType;
  title: string;
  flightNumber: string;
  scheduledDate: string;
  notes: string;
  status: ServiceStatus;
  referenceCode: string;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceRequestSchema = new Schema<IServiceRequest>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    serviceType: {
      type: String,
      enum: [
        "flight_checkin",
        "gate_assistance",
        "travel_permit",
        "lounge_access",
        "id_renewal",
        "address_update",
        "certificate_issue",
        "support_ticket",
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    flightNumber: { type: String, default: "", trim: true, uppercase: true, maxlength: 20 },
    scheduledDate: { type: String, default: "", trim: true, maxlength: 30 },
    notes: { type: String, default: "", trim: true, maxlength: 400 },
    status: {
      type: String,
      enum: ["pending", "approved", "completed", "cancelled"],
      default: "pending",
    },
    referenceCode: { type: String, required: true, unique: true, trim: true },
  },
  { timestamps: true }
);

export const ServiceRequest = mongoose.model<IServiceRequest>(
  "ServiceRequest",
  ServiceRequestSchema
);
