import mongoose, { Document, Schema } from 'mongoose';

export type BookingStatus = 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';

export interface IBooking extends Document {
  asset: mongoose.Types.ObjectId;
  bookedBy: mongoose.Types.ObjectId;
  startTime: Date;
  endTime: Date;
  purpose?: string;
  status: BookingStatus;
}

const BookingSchema = new Schema<IBooking>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    bookedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    purpose: { type: String },
    status: {
      type: String,
      enum: ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'],
      default: 'Upcoming',
    },
  },
  { timestamps: true }
);

// Index for fast overlap queries
BookingSchema.index({ asset: 1, startTime: 1, endTime: 1 });

export const Booking = mongoose.model<IBooking>('Booking', BookingSchema);
