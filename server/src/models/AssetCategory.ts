import mongoose, { Document, Schema } from 'mongoose';

export interface IAssetCategory extends Document {
  name: string;
  customFields: Array<{ key: string; label: string; type: 'text' | 'number' | 'date' }>;
}

const AssetCategorySchema = new Schema<IAssetCategory>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    customFields: [
      {
        key: { type: String, required: true },
        label: { type: String, required: true },
        type: { type: String, enum: ['text', 'number', 'date'], default: 'text' },
      },
    ],
  },
  { timestamps: true }
);

export const AssetCategory = mongoose.model<IAssetCategory>('AssetCategory', AssetCategorySchema);
