import { Router } from 'express';
import {
  getMaintenanceRequests,
  getMaintenanceById,
  raiseMaintenanceRequest,
  approveMaintenanceRequest,
  rejectMaintenanceRequest,
  assignTechnician,
  updateMaintenanceStatus,
} from '../controllers/maintenanceController';
import { authenticate, allowRoles } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.get('/', getMaintenanceRequests);
router.get('/:id', getMaintenanceById);
router.post('/', upload.single('photo'), raiseMaintenanceRequest);
router.patch('/:id/approve', allowRoles('Admin', 'AssetManager'), approveMaintenanceRequest);
router.patch('/:id/reject', allowRoles('Admin', 'AssetManager'), rejectMaintenanceRequest);
router.patch('/:id/assign-technician', allowRoles('Admin', 'AssetManager'), assignTechnician);
router.patch('/:id/status', allowRoles('Admin', 'AssetManager'), updateMaintenanceStatus);

export default router;
