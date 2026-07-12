import { Router } from 'express';
import {
  getAssetUtilization,
  getMaintenanceFrequency,
  getDepartmentAllocationSummary,
  getBookingHeatmap,
  exportCSV,
} from '../controllers/reportController';
import { authenticate, allowRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(allowRoles('Admin', 'AssetManager', 'DepartmentHead'));

router.get('/utilization', getAssetUtilization);
router.get('/maintenance-frequency', getMaintenanceFrequency);
router.get('/department-summary', getDepartmentAllocationSummary);
router.get('/booking-heatmap', getBookingHeatmap);
router.get('/export', exportCSV);

export default router;
