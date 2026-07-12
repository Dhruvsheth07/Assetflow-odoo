import { Router } from 'express';
import { getActivityLogs } from '../controllers/activityLogController';
import { authenticate, allowRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(allowRoles('Admin', 'AssetManager'));

router.get('/', getActivityLogs);

export default router;
