import mongoose, { Document, Schema } from 'mongoose';

export type AuditResult = 'Verified' | 'Missing' | 'Damaged';

export interface IAuditItem extends Document {
  auditCycle: mongoose.Types.ObjectId;
  asset: mongoose.Types.ObjectId;
  result?: AuditResult;
  notes?: string;
  verifiedBy?: mongoose.Types.ObjectId;
  verifiedAt?: Date;
}

const AuditItemSchema = new Schema<IAuditItem>(
  {
    auditCycle: { type: Schema.Types.ObjectId, ref: 'AuditCycle', required: true },
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    result: { type: String, enum: ['Verified', 'Missing', 'Damaged'] },
    notes: { type: String },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
  },
  { timestamps: true }
);

export const AuditItem = mongoose.model<IAuditItem>('AuditItem', AuditItemSchema);
