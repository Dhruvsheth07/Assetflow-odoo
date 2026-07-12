import { Router } from 'express';
import { getUsers, getUserById, updateUser, updateUserRole } from '../controllers/userController';
import { authenticate, allowRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', allowRoles('Admin', 'AssetManager', 'DepartmentHead'), getUsers);
router.get('/:id', getUserById);
router.put('/:id', allowRoles('Admin'), updateUser);
router.patch('/:id/role', allowRoles('Admin'), updateUserRole);

export default router;
