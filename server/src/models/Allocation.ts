import mongoose, { Document, Schema } from 'mongoose';

export type AllocationStatus = 'Active' | 'Returned' | 'Overdue';

export interface IAllocation extends Document {
  asset: mongoose.Types.ObjectId;
  allocatedTo: mongoose.Types.ObjectId;
  allocatedToType: 'User' | 'Department';
  allocatedBy: mongoose.Types.ObjectId;
  allocatedDate: Date;
  expectedReturnDate?: Date;
  actualReturnDate?: Date;
  conditionOnReturn?: string;
  conditionNotes?: string;
  status: AllocationStatus;
}

const AllocationSchema = new Schema<IAllocation>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    allocatedTo: { type: Schema.Types.ObjectId, required: true, refPath: 'allocatedToType' },
    allocatedToType: { type: String, enum: ['User', 'Department'], default: 'User' },
    allocatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    allocatedDate: { type: Date, default: Date.now },
    expectedReturnDate: { type: Date },
    actualReturnDate: { type: Date },
    conditionOnReturn: { type: String },
    conditionNotes: { type: String },
    status: { type: String, enum: ['Active', 'Returned', 'Overdue'], default: 'Active' },
  },
  { timestamps: true }
);

export const Allocation = mongoose.model<IAllocation>('Allocation', AllocationSchema);
