import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Booking } from '../models/Booking';
import { Asset } from '../models/Asset';
import { logActivity } from '../utils/activityLogger';
import { createNotification } from '../utils/notifier';

export const getBookings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assetId, status, startDate, endDate, page = '1', limit = '50' } = req.query;
    const query: Record<string, any> = {};
    if (assetId) query.asset = assetId;
    if (status) query.status = status;
    if (startDate || endDate) {
      query.startTime = {};
      if (startDate) query.startTime.$gte = new Date(startDate as string);
      if (endDate) query.startTime.$lte = new Date(endDate as string);
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('asset', 'name assetTag location')
        .populate('bookedBy', 'name email department')
        .skip(skip)
        .limit(limitNum)
        .sort({ startTime: 1 }),
      Booking.countDocuments(query),
    ]);

    res.json({ bookings, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createBooking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assetId, startTime, endTime, purpose } = req.body;

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start >= end) {
      res.status(400).json({ message: 'Start time must be before end time' });
      return;
    }
    if (start < new Date()) {
      res.status(400).json({ message: 'Cannot book in the past' });
      return;
    }

    const asset = await Asset.findById(assetId);
    if (!asset) {
      res.status(404).json({ message: 'Asset not found' });
      return;
    }
    if (!asset.isBookable) {
      res.status(400).json({ message: 'This asset is not bookable' });
      return;
    }

    // ================================================================
    // BUSINESS RULE: No overlapping bookings — enforced server-side
    // Back-to-back (ending exactly when another starts) IS allowed.
    // Overlap = existing.start < new.end AND existing.end > new.start
    // ================================================================
    const overlap = await Booking.findOne({
      asset: assetId,
      status: { $in: ['Upcoming', 'Ongoing'] },
      startTime: { $lt: end },
      endTime: { $gt: start },
    });

    if (overlap) {
      res.status(409).json({
        message: `This resource is already booked from ${overlap.startTime.toISOString()} to ${overlap.endTime.toISOString()}. Choose a different time slot.`,
        conflictingBooking: {
          startTime: overlap.startTime,
          endTime: overlap.endTime,
          bookedBy: overlap.bookedBy,
        },
      });
      return;
    }

    const booking = await Booking.create({
      asset: assetId,
      bookedBy: req.user!._id,
      startTime: start,
      endTime: end,
      purpose,
      status: 'Upcoming',
    });

    await logActivity({
      userId: req.user!._id as any,
      action: 'CREATE_BOOKING',
      entityType: 'Booking',
      entityId: booking._id as any,
      details: `Booked ${asset.name} from ${start.toISOString()} to ${end.toISOString()}`,
    });

    await createNotification({
      userId: req.user!._id as any,
      type: 'BookingConfirmed',
      message: `Your booking for "${asset.name}" on ${start.toLocaleDateString()} has been confirmed.`,
      link: `/bookings`,
    });

    const populated = await Booking.findById(booking._id)
      .populate('asset', 'name assetTag location')
      .populate('bookedBy', 'name email');

    res.status(201).json({ booking: populated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const cancelBooking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      res.status(404).json({ message: 'Booking not found' });
      return;
    }

    // Only the booker or admin/asset manager can cancel
    const isOwner = String(booking.bookedBy) === String(req.user!._id);
    const isPrivileged = ['Admin', 'AssetManager'].includes(req.user!.role);
    if (!isOwner && !isPrivileged) {
      res.status(403).json({ message: 'Not authorized to cancel this booking' });
      return;
    }

    if (booking.status === 'Completed' || booking.status === 'Cancelled') {
      res.status(400).json({ message: `Cannot cancel a ${booking.status} booking` });
      return;
    }

    booking.status = 'Cancelled';
    await booking.save();

    await createNotification({
      userId: booking.bookedBy as any,
      type: 'BookingCancelled',
      message: `Your booking has been cancelled.`,
      link: `/bookings`,
    });

    res.json({ booking });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getAssetBookingCalendar = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assetId } = req.params;
    const { month, year } = req.query;

    const now = new Date();
    const y = parseInt(year as string) || now.getFullYear();
    const m = parseInt(month as string) || now.getMonth() + 1;

    const startOfMonth = new Date(y, m - 1, 1);
    const endOfMonth = new Date(y, m, 0, 23, 59, 59);

    const bookings = await Booking.find({
      asset: assetId,
      status: { $in: ['Upcoming', 'Ongoing', 'Completed'] },
      startTime: { $lte: endOfMonth },
      endTime: { $gte: startOfMonth },
    })
      .populate('bookedBy', 'name email')
      .sort({ startTime: 1 });

    res.json({ bookings });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyBookings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookings = await Booking.find({ bookedBy: req.user!._id })
      .populate('asset', 'name assetTag location')
      .sort({ startTime: -1 });
    res.json({ bookings });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
