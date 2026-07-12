import mongoose, { Document, Schema } from 'mongoose';

export interface IDepartment extends Document {
  name: string;
  head?: mongoose.Types.ObjectId;
  parentDepartment?: mongoose.Types.ObjectId;
  status: 'Active' | 'Inactive';
}

const DepartmentSchema = new Schema<IDepartment>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    head: { type: Schema.Types.ObjectId, ref: 'User' },
    parentDepartment: { type: Schema.Types.ObjectId, ref: 'Department' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

export const Department = mongoose.model<IDepartment>('Department', DepartmentSchema);
