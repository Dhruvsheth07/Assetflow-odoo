import { Router } from 'express';
import {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../controllers/departmentController';
import { authenticate, allowRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getDepartments);
router.get('/:id', getDepartmentById);
router.post('/', allowRoles('Admin'), createDepartment);
router.put('/:id', allowRoles('Admin'), updateDepartment);
router.delete('/:id', allowRoles('Admin'), deleteDepartment);

export default router;
