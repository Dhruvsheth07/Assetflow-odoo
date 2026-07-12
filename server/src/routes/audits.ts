import { Router } from 'express';
import {
  getAuditCycles,
  getAuditCycleById,
  createAuditCycle,
  markAuditItem,
  closeAuditCycle,
  getDiscrepancyReport,
} from '../controllers/auditController';
import { authenticate, allowRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getAuditCycles);
router.get('/:id', getAuditCycleById);
router.get('/:id/discrepancies', getDiscrepancyReport);
router.post('/', allowRoles('Admin', 'AssetManager'), createAuditCycle);
router.patch('/items/:itemId/mark', markAuditItem);
router.patch('/:id/close', allowRoles('Admin', 'AssetManager'), closeAuditCycle);

export default router;
