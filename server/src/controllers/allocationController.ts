import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Allocation } from '../models/Allocation';
import { Asset } from '../models/Asset';
import { logActivity } from '../utils/activityLogger';
import { createNotification } from '../utils/notifier';

export const getAllocations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, asset, user, page = '1', limit = '20' } = req.query;
    const query: Record<string, any> = {};
    if (status) query.status = status;
    if (asset) query.asset = asset;
    if (user) query.allocatedTo = user;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [allocations, total] = await Promise.all([
      Allocation.find(query)
        .populate('asset', 'name assetTag category')
        .populate('allocatedTo', 'name email department')
        .populate('allocatedBy', 'name email')
        .skip(skip)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
      Allocation.countDocuments(query),
    ]);

    res.json({ allocations, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const allocateAsset = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assetId, allocateTo, allocatedToType = 'User', expectedReturnDate, conditionNotes } = req.body;

    // ============================================================
    // BUSINESS RULE: No double-allocation — enforced server-side
    // ============================================================
    const existingAllocation = await Allocation.findOne({
      asset: assetId,
      status: { $in: ['Active', 'Overdue'] },
    }).populate('allocatedTo', 'name email');

    if (existingAllocation) {
      const holder = existingAllocation.allocatedTo as any;
      res.status(409).json({
        message: `Asset is currently allocated to ${holder?.name || 'another user'}. Free the asset first or request a transfer.`,
        currentHolder: holder,
        canRequestTransfer: true,
      });
      return;
    }

    // Check asset status
    const asset = await Asset.findById(assetId);
    if (!asset) {
      res.status(404).json({ message: 'Asset not found' });
      return;
    }
    if (asset.status === 'UnderMaintenance') {
      res.status(409).json({ message: 'Asset is under maintenance and cannot be allocated' });
      return;
    }
    if (asset.status === 'Lost' || asset.status === 'Retired' || asset.status === 'Disposed') {
      res.status(409).json({ message: `Asset is ${asset.status} and cannot be allocated` });
      return;
    }

    // Create allocation
    const allocation = await Allocation.create({
      asset: assetId,
      allocatedTo: allocateTo,
      allocatedToType,
      allocatedBy: req.user!._id,
      expectedReturnDate,
      conditionNotes,
      status: 'Active',
    });

    // Update asset status and current holder
    await Asset.findByIdAndUpdate(assetId, {
      status: 'Allocated',
      currentHolder: allocateTo,
    });

    await logActivity({
      userId: req.user!._id as any,
      action: 'ALLOCATE_ASSET',
      entityType: 'Allocation',
      entityId: allocation._id as any,
      details: `Allocated asset ${asset.assetTag} to user ${allocateTo}`,
    });

    await createNotification({
      userId: allocateTo,
      type: 'AssetAssigned',
      message: `Asset "${asset.name}" (${asset.assetTag}) has been allocated to you.`,
      link: `/assets/${assetId}`,
    });

    const populated = await Allocation.findById(allocation._id)
      .populate('asset', 'name assetTag')
      .populate('allocatedTo', 'name email')
      .populate('allocatedBy', 'name email');

    res.status(201).json({ allocation: populated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const returnAsset = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conditionOnReturn, conditionNotes } = req.body;
    const allocation = await Allocation.findById(req.params.id).populate('asset');

    if (!allocation) {
      res.status(404).json({ message: 'Allocation not found' });
      return;
    }
    if (allocation.status === 'Returned') {
      res.status(400).json({ message: 'Asset already returned' });
      return;
    }

    allocation.status = 'Returned';
    allocation.actualReturnDate = new Date();
    allocation.conditionOnReturn = conditionOnReturn;
    allocation.conditionNotes = conditionNotes;
    await allocation.save();

    const asset = allocation.asset as any;

    // Update asset back to Available
    await Asset.findByIdAndUpdate(asset._id || asset, {
      status: 'Available',
      currentHolder: undefined,
      condition: conditionOnReturn || asset.condition,
    });

    await logActivity({
      userId: req.user!._id as any,
      action: 'RETURN_ASSET',
      entityType: 'Allocation',
      entityId: allocation._id as any,
      details: `Asset returned. Condition on return: ${conditionOnReturn}`,
    });

    res.json({ allocation });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyAllocations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const allocations = await Allocation.find({
      allocatedTo: req.user!._id,
      status: { $in: ['Active', 'Overdue'] },
    })
      .populate('asset', 'name assetTag category condition photos')
      .sort({ createdAt: -1 });

    res.json({ allocations });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
