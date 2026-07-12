import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { TransferRequest } from '../models/TransferRequest';
import { Allocation } from '../models/Allocation';
import { Asset } from '../models/Asset';
import { logActivity } from '../utils/activityLogger';
import { createNotification } from '../utils/notifier';

export const getTransferRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, page = '1', limit = '20' } = req.query;
    const query: Record<string, any> = {};
    if (status) query.status = status;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [transfers, total] = await Promise.all([
      TransferRequest.find(query)
        .populate('asset', 'name assetTag')
        .populate('fromHolder', 'name email')
        .populate('toHolder', 'name email')
        .populate('requestedBy', 'name email')
        .populate('approvedBy', 'name email')
        .skip(skip)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
      TransferRequest.countDocuments(query),
    ]);

    res.json({ transfers, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createTransferRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assetId, toHolder, reason } = req.body;

    const asset = await Asset.findById(assetId);
    if (!asset) {
      res.status(404).json({ message: 'Asset not found' });
      return;
    }

    const activeAllocation = await Allocation.findOne({
      asset: assetId,
      status: { $in: ['Active', 'Overdue'] },
    });

    if (!activeAllocation) {
      res.status(400).json({ message: 'Asset has no active allocation. Allocate it directly instead.' });
      return;
    }

    const transfer = await TransferRequest.create({
      asset: assetId,
      fromHolder: activeAllocation.allocatedTo,
      toHolder,
      requestedBy: req.user!._id,
      reason,
    });

    await logActivity({
      userId: req.user!._id as any,
      action: 'REQUEST_TRANSFER',
      entityType: 'TransferRequest',
      entityId: transfer._id as any,
      details: `Transfer requested for asset ${asset.assetTag}`,
    });

    // Notify the current holder
    await createNotification({
      userId: activeAllocation.allocatedTo as any,
      type: 'TransferApproved',
      message: `A transfer request has been initiated for asset "${asset.name}" (${asset.assetTag}).`,
      link: `/transfers`,
    });

    res.status(201).json({ transfer });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const approveTransfer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const transfer = await TransferRequest.findById(req.params.id).populate('asset');
    if (!transfer) {
      res.status(404).json({ message: 'Transfer request not found' });
      return;
    }
    if (transfer.status !== 'Requested') {
      res.status(400).json({ message: `Transfer is already ${transfer.status}` });
      return;
    }

    transfer.status = 'Approved';
    transfer.approvedBy = req.user!._id as any;
    await transfer.save();

    const asset = transfer.asset as any;

    // Mark old allocation as returned
    await Allocation.findOneAndUpdate(
      { asset: asset._id || asset, status: { $in: ['Active', 'Overdue'] } },
      { status: 'Returned', actualReturnDate: new Date() }
    );

    // Create new allocation for the new holder
    await Allocation.create({
      asset: asset._id || asset,
      allocatedTo: transfer.toHolder,
      allocatedBy: req.user!._id,
      allocatedDate: new Date(),
      status: 'Active',
    });

    // Update asset's current holder
    await Asset.findByIdAndUpdate(asset._id || asset, {
      currentHolder: transfer.toHolder,
      status: 'Allocated',
    });

    await createNotification({
      userId: transfer.toHolder as any,
      type: 'AssetAssigned',
      message: `Asset "${asset.name || 'Asset'}" has been transferred to you.`,
      link: `/assets/${asset._id || asset}`,
    });

    await logActivity({
      userId: req.user!._id as any,
      action: 'APPROVE_TRANSFER',
      entityType: 'TransferRequest',
      entityId: transfer._id as any,
    });

    res.json({ transfer });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const rejectTransfer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { rejectionReason } = req.body;
    const transfer = await TransferRequest.findById(req.params.id);
    if (!transfer) {
      res.status(404).json({ message: 'Transfer request not found' });
      return;
    }
    if (transfer.status !== 'Requested') {
      res.status(400).json({ message: `Transfer is already ${transfer.status}` });
      return;
    }

    transfer.status = 'Rejected';
    transfer.approvedBy = req.user!._id as any;
    transfer.rejectionReason = rejectionReason;
    await transfer.save();

    await createNotification({
      userId: transfer.requestedBy as any,
      type: 'TransferRejected',
      message: `Your transfer request was rejected. Reason: ${rejectionReason || 'Not specified'}`,
    });

    res.json({ transfer });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
