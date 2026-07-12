import { Router } from 'express';
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/assetCategoryController';
import { authenticate, allowRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.post('/', allowRoles('Admin', 'AssetManager'), createCategory);
router.put('/:id', allowRoles('Admin', 'AssetManager'), updateCategory);
router.delete('/:id', allowRoles('Admin'), deleteCategory);

export default router;
