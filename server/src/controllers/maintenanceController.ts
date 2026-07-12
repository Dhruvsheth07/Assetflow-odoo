import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { MaintenanceRequest } from '../models/MaintenanceRequest';
import { Asset } from '../models/Asset';
import { logActivity } from '../utils/activityLogger';
import { createNotification } from '../utils/notifier';

export const getMaintenanceRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, asset, priority, page = '1', limit = '20' } = req.query;
    const query: Record<string, any> = {};
    if (status) query.status = status;
    if (asset) query.asset = asset;
    if (priority) query.priority = priority;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [requests, total] = await Promise.all([
      MaintenanceRequest.find(query)
        .populate('asset', 'name assetTag category')
        .populate('raisedBy', 'name email department')
        .populate('approvedBy', 'name email')
        .skip(skip)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
      MaintenanceRequest.countDocuments(query),
    ]);

    res.json({ requests, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getMaintenanceById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id)
      .populate('asset', 'name assetTag category photos')
      .populate('raisedBy', 'name email')
      .populate('approvedBy', 'name email');

    if (!request) {
      res.status(404).json({ message: 'Maintenance request not found' });
      return;
    }
    res.json({ request });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const raiseMaintenanceRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assetId, issueDescription, priority } = req.body;

    const asset = await Asset.findById(assetId);
    if (!asset) {
      res.status(404).json({ message: 'Asset not found' });
      return;
    }

    let photo: string | undefined;
    if (req.file) {
      photo = `/uploads/${req.file.filename}`;
    }

    const request = await MaintenanceRequest.create({
      asset: assetId,
      raisedBy: req.user!._id,
      issueDescription,
      priority: priority || 'Medium',
      photo,
    });

    await logActivity({
      userId: req.user!._id as any,
      action: 'RAISE_MAINTENANCE',
      entityType: 'MaintenanceRequest',
      entityId: request._id as any,
      details: `Maintenance raised for ${asset.assetTag}: ${issueDescription}`,
    });

    const populated = await MaintenanceRequest.findById(request._id)
      .populate('asset', 'name assetTag')
      .populate('raisedBy', 'name email');

    res.status(201).json({ request: populated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const approveMaintenanceRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id).populate('asset raisedBy');
    if (!request) {
      res.status(404).json({ message: 'Maintenance request not found' });
      return;
    }
    if (request.status !== 'Pending') {
      res.status(400).json({ message: `Cannot approve a ${request.status} request` });
      return;
    }

    request.status = 'Approved';
    request.approvedBy = req.user!._id as any;
    await request.save();

    // Asset status → UnderMaintenance (ONLY on approval)
    const asset = request.asset as any;
    await Asset.findByIdAndUpdate(asset._id || asset, { status: 'UnderMaintenance' });

    await createNotification({
      userId: (request.raisedBy as any)?._id || request.raisedBy,
      type: 'MaintenanceApproved',
      message: `Your maintenance request for "${asset.name}" has been approved.`,
      link: `/maintenance/${request._id}`,
    });

    await logActivity({
      userId: req.user!._id as any,
      action: 'APPROVE_MAINTENANCE',
      entityType: 'MaintenanceRequest',
      entityId: request._id as any,
    });

    res.json({ request });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const rejectMaintenanceRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { rejectionReason } = req.body;
    const request = await MaintenanceRequest.findById(req.params.id).populate('raisedBy');
    if (!request) {
      res.status(404).json({ message: 'Maintenance request not found' });
      return;
    }
    if (request.status !== 'Pending') {
      res.status(400).json({ message: `Cannot reject a ${request.status} request` });
      return;
    }

    request.status = 'Rejected';
    request.approvedBy = req.user!._id as any;
    request.rejectionReason = rejectionReason;
    await request.save();

    await createNotification({
      userId: (request.raisedBy as any)?._id || request.raisedBy,
      type: 'MaintenanceRejected',
      message: `Your maintenance request was rejected. Reason: ${rejectionReason || 'Not specified'}`,
      link: `/maintenance/${request._id}`,
    });

    res.json({ request });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const assignTechnician = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { technicianName } = req.body;
    const request = await MaintenanceRequest.findById(req.params.id);
    if (!request) {
      res.status(404).json({ message: 'Maintenance request not found' });
      return;
    }
    if (request.status !== 'Approved') {
      res.status(400).json({ message: 'Can only assign technician to Approved requests' });
      return;
    }

    request.status = 'TechnicianAssigned';
    request.technicianAssigned = technicianName;
    await request.save();

    res.json({ request });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateMaintenanceStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, resolutionNotes } = req.body;
    const request = await MaintenanceRequest.findById(req.params.id).populate('asset raisedBy');
    if (!request) {
      res.status(404).json({ message: 'Maintenance request not found' });
      return;
    }

    const validTransitions: Record<string, string[]> = {
      TechnicianAssigned: ['InProgress'],
      InProgress: ['Resolved'],
    };

    if (!validTransitions[request.status]?.includes(status)) {
      res.status(400).json({ message: `Invalid status transition from ${request.status} to ${status}` });
      return;
    }

    request.status = status;
    if (status === 'Resolved') {
      request.resolvedAt = new Date();
      request.resolutionNotes = resolutionNotes;

      // Asset status back to Available on resolution
      const asset = request.asset as any;
      await Asset.findByIdAndUpdate(asset._id || asset, { status: 'Available' });
    }
    await request.save();

    res.json({ request });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
