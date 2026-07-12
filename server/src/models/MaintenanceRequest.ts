import mongoose, { Document, Schema } from 'mongoose';

export type MaintenanceStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'TechnicianAssigned'
  | 'InProgress'
  | 'Resolved';

export type MaintenancePriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface IMaintenanceRequest extends Document {
  asset: mongoose.Types.ObjectId;
  raisedBy: mongoose.Types.ObjectId;
  issueDescription: string;
  priority: MaintenancePriority;
  photo?: string;
  status: MaintenanceStatus;
  technicianAssigned?: string;
  approvedBy?: mongoose.Types.ObjectId;
  rejectionReason?: string;
  resolutionNotes?: string;
  resolvedAt?: Date;
}

const MaintenanceRequestSchema = new Schema<IMaintenanceRequest>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    raisedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    issueDescription: { type: String, required: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    photo: { type: String },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'TechnicianAssigned', 'InProgress', 'Resolved'],
      default: 'Pending',
    },
    technicianAssigned: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String },
    resolutionNotes: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export const MaintenanceRequest = mongoose.model<IMaintenanceRequest>(
  'MaintenanceRequest',
  MaintenanceRequestSchema
);
