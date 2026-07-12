import mongoose, { Document, Schema } from 'mongoose';

export type NotificationType =
  | 'AssetAssigned'
  | 'MaintenanceApproved'
  | 'MaintenanceRejected'
  | 'BookingConfirmed'
  | 'BookingCancelled'
  | 'BookingReminder'
  | 'TransferApproved'
  | 'TransferRejected'
  | 'OverdueReturn'
  | 'AuditDiscrepancy';

export interface INotification extends Document {
  user: mongoose.Types.ObjectId;
  type: NotificationType;
  message: string;
  link?: string;
  isRead: boolean;
}

const NotificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: [
        'AssetAssigned',
        'MaintenanceApproved',
        'MaintenanceRejected',
        'BookingConfirmed',
        'BookingCancelled',
        'BookingReminder',
        'TransferApproved',
        'TransferRejected',
        'OverdueReturn',
        'AuditDiscrepancy',
      ],
      required: true,
    },
    message: { type: String, required: true },
    link: { type: String },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

NotificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
