import { Router } from 'express';
import {
  getTransferRequests,
  createTransferRequest,
  approveTransfer,
  rejectTransfer,
} from '../controllers/transferController';
import { authenticate, allowRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getTransferRequests);
router.post('/', createTransferRequest);
router.patch('/:id/approve', allowRoles('Admin', 'AssetManager', 'DepartmentHead'), approveTransfer);
router.patch('/:id/reject', allowRoles('Admin', 'AssetManager', 'DepartmentHead'), rejectTransfer);

export default router;
