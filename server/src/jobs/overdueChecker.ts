import cron from 'node-cron';
import { Allocation } from '../models/Allocation';
import { Booking } from '../models/Booking';
import { Asset } from '../models/Asset';
import { createNotification } from '../utils/notifier';

// Run every 5 minutes
cron.schedule('*/5 * * * *', async () => {
  const now = new Date();
  console.log(`[Cron] Running overdue checker at ${now.toISOString()}`);

  try {
    // 1. Flag overdue allocations
    const overdueAllocations = await Allocation.find({
      status: 'Active',
      expectedReturnDate: { $lt: now },
    }).populate('asset allocatedTo');

    for (const alloc of overdueAllocations) {
      await Allocation.findByIdAndUpdate(alloc._id, { status: 'Overdue' });

      // Notify the holder
      const userId = (alloc.allocatedTo as any)?._id || alloc.allocatedTo;
      if (userId) {
        await createNotification({
          userId,
          type: 'OverdueReturn',
          message: `Your allocation for asset "${(alloc.asset as any)?.name || alloc.asset}" is overdue. Please return it immediately.`,
          link: `/allocations`,
        });
      }
    }

    if (overdueAllocations.length > 0) {
      console.log(`[Cron] Flagged ${overdueAllocations.length} overdue allocation(s)`);
    }

    // 2. Auto-transition booking statuses
    // Upcoming → Ongoing
    await Booking.updateMany(
      { status: 'Upcoming', startTime: { $lte: now }, endTime: { $gt: now } },
      { status: 'Ongoing' }
    );

    // Ongoing → Completed
    await Booking.updateMany(
      { status: 'Ongoing', endTime: { $lte: now } },
      { status: 'Completed' }
    );

    // Upcoming → Completed (short bookings missed by cron)
    await Booking.updateMany(
      { status: 'Upcoming', endTime: { $lte: now } },
      { status: 'Completed' }
    );

    // 3. Booking reminders — send 30 minutes before start
    const reminderWindow = new Date(now.getTime() + 30 * 60 * 1000); // +30 min
    const upcomingBookings = await Booking.find({
      status: 'Upcoming',
      startTime: { $gt: now, $lte: reminderWindow },
    }).populate('asset bookedBy');

    for (const booking of upcomingBookings) {
      const userId = (booking.bookedBy as any)?._id || booking.bookedBy;
      if (userId) {
        await createNotification({
          userId,
          type: 'BookingReminder',
          message: `Reminder: Your booking for "${(booking.asset as any)?.name || booking.asset}" starts in 30 minutes.`,
          link: `/bookings`,
        });
      }
    }

    if (upcomingBookings.length > 0) {
      console.log(`[Cron] Sent ${upcomingBookings.length} booking reminder(s)`);
    }

  } catch (error) {
    console.error('[Cron] Error in overdue checker:', error);
  }
});

console.log('[Cron] Overdue checker scheduled (every 5 minutes)');
