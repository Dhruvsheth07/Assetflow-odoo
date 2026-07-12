import mongoose, { Document, Schema } from 'mongoose';

export type AssetStatus =
  | 'Available'
  | 'Allocated'
  | 'Reserved'
  | 'UnderMaintenance'
  | 'Lost'
  | 'Retired'
  | 'Disposed';

export type AssetCondition = 'New' | 'Good' | 'Fair' | 'Poor';

export interface IAsset extends Document {
  name: string;
  category: mongoose.Types.ObjectId;
  assetTag: string;
  serialNumber?: string;
  acquisitionDate?: Date;
  acquisitionCost?: number;
  condition: AssetCondition;
  location?: string;
  photos: string[];
  documents: string[];
  isBookable: boolean;
  status: AssetStatus;
  customFieldValues: Record<string, string | number>;
  currentHolder?: mongoose.Types.ObjectId; // User or Department ref
}

const AssetSchema = new Schema<IAsset>(
  {
    name: { type: String, required: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: 'AssetCategory', required: true },
    assetTag: { type: String, unique: true },
    serialNumber: { type: String, trim: true },
    acquisitionDate: { type: Date },
    acquisitionCost: { type: Number },
    condition: { type: String, enum: ['New', 'Good', 'Fair', 'Poor'], default: 'Good' },
    location: { type: String },
    photos: [{ type: String }],
    documents: [{ type: String }],
    isBookable: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['Available', 'Allocated', 'Reserved', 'UnderMaintenance', 'Lost', 'Retired', 'Disposed'],
      default: 'Available',
    },
    customFieldValues: { type: Schema.Types.Mixed, default: {} },
    currentHolder: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Text index for search
AssetSchema.index({ name: 'text', assetTag: 'text', serialNumber: 'text', location: 'text' });

export const Asset = mongoose.model<IAsset>('Asset', AssetSchema);
