import mongoose, { Document, Schema } from 'mongoose';

export type TransferStatus = 'Requested' | 'Approved' | 'Rejected';

export interface ITransferRequest extends Document {
  asset: mongoose.Types.ObjectId;
  fromHolder: mongoose.Types.ObjectId;
  toHolder: mongoose.Types.ObjectId;
  requestedBy: mongoose.Types.ObjectId;
  reason?: string;
  status: TransferStatus;
  approvedBy?: mongoose.Types.ObjectId;
  rejectionReason?: string;
}

const TransferRequestSchema = new Schema<ITransferRequest>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    fromHolder: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    toHolder: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String },
    status: { type: String, enum: ['Requested', 'Approved', 'Rejected'], default: 'Requested' },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String },
  },
  { timestamps: true }
);

export const TransferRequest = mongoose.model<ITransferRequest>('TransferRequest', TransferRequestSchema);
