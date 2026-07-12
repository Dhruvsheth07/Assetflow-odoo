import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { AuditCycle } from '../models/AuditCycle';
import { AuditItem } from '../models/AuditItem';
import { Asset } from '../models/Asset';
import { logActivity } from '../utils/activityLogger';
import { createNotificationForMany } from '../utils/notifier';

export const getAuditCycles = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const query: Record<string, any> = {};
    if (status) query.status = status;

    const cycles = await AuditCycle.find(query)
      .populate('auditors', 'name email')
      .populate('scopeRef', 'name')
      .populate('closedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ cycles });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getAuditCycleById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cycle = await AuditCycle.findById(req.params.id)
      .populate('auditors', 'name email')
      .populate('scopeRef', 'name')
      .populate('closedBy', 'name email');

    if (!cycle) {
      res.status(404).json({ message: 'Audit cycle not found' });
      return;
    }

    const items = await AuditItem.find({ auditCycle: cycle._id })
      .populate('asset', 'name assetTag category location condition')
      .populate('verifiedBy', 'name email');

    res.json({ cycle, items });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createAuditCycle = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { scope, scopeValue, scopeRef, startDate, endDate, auditorIds } = req.body;

    const cycle = await AuditCycle.create({
      scope,
      scopeValue,
      scopeRef,
      startDate,
      endDate,
      auditors: auditorIds || [],
    });

    // Auto-populate audit items based on scope
    let assetQuery: Record<string, any> = {};
    if (scope === 'Department') {
      // Find assets held by users in this department
      const { User } = await import('../models/User');
      const usersInDept = await User.find({ department: scopeRef }).select('_id');
      const userIds = usersInDept.map((u) => u._id);
      assetQuery = { currentHolder: { $in: userIds } };
    } else if (scope === 'Location') {
      assetQuery = { location: { $regex: scopeValue, $options: 'i' } };
    }

    const assets = await Asset.find(assetQuery).select('_id');
    if (assets.length > 0) {
      const auditItems = assets.map((a) => ({
        auditCycle: cycle._id,
        asset: a._id,
      }));
      await AuditItem.insertMany(auditItems);
    }

    await logActivity({
      userId: req.user!._id as any,
      action: 'CREATE_AUDIT_CYCLE',
      entityType: 'AuditCycle',
      entityId: cycle._id as any,
      details: `Audit cycle created for ${scope}: ${scopeValue}`,
    });

    // Notify auditors
    if (auditorIds?.length > 0) {
      await createNotificationForMany(
        auditorIds,
        'AuditDiscrepancy',
        `You have been assigned as an auditor for the ${scope} audit: ${scopeValue}`,
        `/audits/${cycle._id}`
      );
    }

    res.status(201).json({ cycle, assetCount: assets.length });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const markAuditItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { result, notes } = req.body;

    const item = await AuditItem.findById(req.params.itemId);
    if (!item) {
      res.status(404).json({ message: 'Audit item not found' });
      return;
    }

    // Verify cycle is still open
    const cycle = await AuditCycle.findById(item.auditCycle);
    if (cycle?.status === 'Closed') {
      res.status(400).json({ message: 'Audit cycle is closed' });
      return;
    }

    item.result = result;
    item.notes = notes;
    item.verifiedBy = req.user!._id as any;
    item.verifiedAt = new Date();
    await item.save();

    const populated = await AuditItem.findById(item._id)
      .populate('asset', 'name assetTag')
      .populate('verifiedBy', 'name email');

    res.json({ item: populated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const closeAuditCycle = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cycle = await AuditCycle.findById(req.params.id);
    if (!cycle) {
      res.status(404).json({ message: 'Audit cycle not found' });
      return;
    }
    if (cycle.status === 'Closed') {
      res.status(400).json({ message: 'Audit cycle is already closed' });
      return;
    }

    cycle.status = 'Closed';
    cycle.closedAt = new Date();
    cycle.closedBy = req.user!._id as any;
    await cycle.save();

    // Auto-update asset statuses based on audit results
    const missingItems = await AuditItem.find({ auditCycle: cycle._id, result: 'Missing' });
    const damagedItems = await AuditItem.find({ auditCycle: cycle._id, result: 'Damaged' });

    for (const item of missingItems) {
      await Asset.findByIdAndUpdate(item.asset, { status: 'Lost' });
    }
    for (const item of damagedItems) {
      await Asset.findByIdAndUpdate(item.asset, { condition: 'Poor' });
    }

    await logActivity({
      userId: req.user!._id as any,
      action: 'CLOSE_AUDIT_CYCLE',
      entityType: 'AuditCycle',
      entityId: cycle._id as any,
      details: `Closed audit. ${missingItems.length} missing, ${damagedItems.length} damaged`,
    });

    res.json({
      cycle,
      summary: {
        missingCount: missingItems.length,
        damagedCount: damagedItems.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getDiscrepancyReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const items = await AuditItem.find({
      auditCycle: req.params.id,
      result: { $in: ['Missing', 'Damaged'] },
    })
      .populate('asset', 'name assetTag category location condition')
      .populate('verifiedBy', 'name email');

    res.json({ discrepancies: items });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
