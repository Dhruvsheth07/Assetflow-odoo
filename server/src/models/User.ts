import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole = 'Employee' | 'DepartmentHead' | 'AssetManager' | 'Admin';
export type UserStatus = 'Active' | 'Inactive';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  department?: mongoose.Types.ObjectId;
  role: UserRole;
  status: UserStatus;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    department: { type: Schema.Types.ObjectId, ref: 'Department' },
    role: {
      type: String,
      enum: ['Employee', 'DepartmentHead', 'AssetManager', 'Admin'],
      default: 'Employee',
    },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
  },
  { timestamps: true }
);

// Hash password before save
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Don't expose password in JSON responses
UserSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete (ret as any).password;
    delete (ret as any).resetPasswordToken;
    delete (ret as any).resetPasswordExpires;
    return ret;
  },
});

export const User = mongoose.model<IUser>('User', UserSchema);
