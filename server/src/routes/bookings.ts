import { Router } from 'express';
import {
  getBookings,
  createBooking,
  cancelBooking,
  getAssetBookingCalendar,
  getMyBookings,
} from '../controllers/bookingController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getBookings);
router.get('/my', getMyBookings);
router.get('/calendar/:assetId', getAssetBookingCalendar);
router.post('/', createBooking);
router.patch('/:id/cancel', cancelBooking);

export default router;
