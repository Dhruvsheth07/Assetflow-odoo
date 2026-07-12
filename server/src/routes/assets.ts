import { Router } from 'express';
import {
  getAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
  getDashboardStats,
  getMyDashboardStats,
} from '../controllers/assetController';
import { authenticate, allowRoles } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.get('/dashboard-stats', getDashboardStats);
router.get('/my-dashboard-stats', getMyDashboardStats);
router.get('/', getAssets);
router.get('/:id', getAssetById);
router.post(
  '/',
  allowRoles('Admin', 'AssetManager'),
  upload.fields([{ name: 'photos', maxCount: 5 }, { name: 'documents', maxCount: 5 }]),
  createAsset
);
router.put(
  '/:id',
  allowRoles('Admin', 'AssetManager'),
  upload.fields([{ name: 'photos', maxCount: 5 }, { name: 'documents', maxCount: 5 }]),
  updateAsset
);
router.delete('/:id', allowRoles('Admin'), deleteAsset);

export default router;
