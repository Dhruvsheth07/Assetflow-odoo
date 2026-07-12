import { Router } from 'express';
import {
  getAllocations,
  allocateAsset,
  returnAsset,
  getMyAllocations,
} from '../controllers/allocationController';
import { authenticate, allowRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', allowRoles('Admin', 'AssetManager', 'DepartmentHead'), getAllocations);
router.get('/my', getMyAllocations);
router.post('/', allowRoles('Admin', 'AssetManager', 'DepartmentHead'), allocateAsset);
router.patch('/:id/return', returnAsset);

export default router;
