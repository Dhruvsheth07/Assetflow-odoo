import mongoose, { Document, Schema } from 'mongoose';

export type AuditScope = 'Department' | 'Location';
export type AuditCycleStatus = 'Open' | 'Closed';

export interface IAuditCycle extends Document {
  scope: AuditScope;
  scopeValue: string; // department name or location string
  scopeRef?: mongoose.Types.ObjectId; // dept ObjectId if scope=Department
  startDate: Date;
  endDate: Date;
  auditors: mongoose.Types.ObjectId[];
  status: AuditCycleStatus;
  closedAt?: Date;
  closedBy?: mongoose.Types.ObjectId;
}

const AuditCycleSchema = new Schema<IAuditCycle>(
  {
    scope: { type: String, enum: ['Department', 'Location'], required: true },
    scopeValue: { type: String, required: true },
    scopeRef: { type: Schema.Types.ObjectId, ref: 'Department' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    auditors: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
    closedAt: { type: Date },
    closedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const AuditCycle = mongoose.model<IAuditCycle>('AuditCycle', AuditCycleSchema);
