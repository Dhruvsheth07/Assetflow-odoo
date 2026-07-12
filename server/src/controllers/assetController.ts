import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Asset } from '../models/Asset';
import { Allocation } from '../models/Allocation';
import { MaintenanceRequest } from '../models/MaintenanceRequest';
import { generateAssetTag } from '../utils/assetTag';
import { logActivity } from '../utils/activityLogger';

export const getAssets = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      search,
      category,
      status,
      location,
      isBookable,
      page = '1',
      limit = '20',
    } = req.query;

    const query: Record<string, any> = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { assetTag: { $regex: search, $options: 'i' } },
        { serialNumber: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }
    if (category) query.category = category;
    if (status) query.status = status;
    if (location) query.location = { $regex: location, $options: 'i' };
    if (isBookable !== undefined) query.isBookable = isBookable === 'true';

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [assets, total] = await Promise.all([
      Asset.find(query)
        .populate('category', 'name')
        .populate('currentHolder', 'name email')
        .skip(skip)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
      Asset.countDocuments(query),
    ]);

    res.json({ assets, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getAssetById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const asset = await Asset.findById(req.params.id)
      .populate('category')
      .populate('currentHolder', 'name email department');

    if (!asset) {
      res.status(404).json({ message: 'Asset not found' });
      return;
    }

    // Fetch allocation history
    const allocationHistory = await Allocation.find({ asset: asset._id })
      .populate('allocatedTo', 'name email')
      .populate('allocatedBy', 'name email')
      .sort({ createdAt: -1 });

    // Fetch maintenance history
    const maintenanceHistory = await MaintenanceRequest.find({ asset: asset._id })
      .populate('raisedBy', 'name email')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ asset, allocationHistory, maintenanceHistory });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createAsset = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name,
      category,
      serialNumber,
      acquisitionDate,
      acquisitionCost,
      condition,
      location,
      isBookable,
      customFieldValues,
    } = req.body;

    const assetTag = await generateAssetTag();

    const photos: string[] = [];
    const documents: string[] = [];

    if (req.files) {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      if (files.photos) photos.push(...files.photos.map((f) => `/uploads/${f.filename}`));
      if (files.documents) documents.push(...files.documents.map((f) => `/uploads/${f.filename}`));
    }

    const asset = await Asset.create({
      name,
      category,
      assetTag,
      serialNumber,
      acquisitionDate,
      acquisitionCost: acquisitionCost ? parseFloat(acquisitionCost) : undefined,
      condition: condition || 'Good',
      location,
      photos,
      documents,
      isBookable: isBookable === 'true' || isBookable === true,
      customFieldValues: customFieldValues ? JSON.parse(customFieldValues) : {},
    });

    await logActivity({
      userId: req.user!._id as any,
      action: 'CREATE_ASSET',
      entityType: 'Asset',
      entityId: asset._id as any,
      details: `Registered asset: ${name} (${assetTag})`,
    });

    const populated = await Asset.findById(asset._id).populate('category', 'name');
    res.status(201).json({ asset: populated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateAsset = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name,
      category,
      serialNumber,
      acquisitionDate,
      acquisitionCost,
      condition,
      location,
      isBookable,
      status,
      customFieldValues,
    } = req.body;

    const updates: Record<string, any> = {
      name, category, serialNumber, acquisitionDate, condition, location, status,
    };
    if (acquisitionCost !== undefined) updates.acquisitionCost = parseFloat(acquisitionCost);
    if (isBookable !== undefined) updates.isBookable = isBookable === 'true' || isBookable === true;
    if (customFieldValues) updates.customFieldValues = JSON.parse(customFieldValues);

    const asset = await Asset.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('category', 'name');

    if (!asset) {
      res.status(404).json({ message: 'Asset not found' });
      return;
    }

    await logActivity({
      userId: req.user!._id as any,
      action: 'UPDATE_ASSET',
      entityType: 'Asset',
      entityId: asset._id as any,
      details: `Updated asset: ${asset.name}`,
    });

    res.json({ asset });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteAsset = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const asset = await Asset.findByIdAndDelete(req.params.id);
    if (!asset) {
      res.status(404).json({ message: 'Asset not found' });
      return;
    }
    res.json({ message: 'Asset deleted' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getDashboardStats = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const now = new Date();

    const [
      totalAssets,
      available,
      allocated,
      underMaintenance,
      activeBookings,
      pendingTransfers,
      overdueAllocations,
      upcomingReturns,
      maintenanceToday,
    ] = await Promise.all([
      Asset.countDocuments(),
      Asset.countDocuments({ status: 'Available' }),
      Asset.countDocuments({ status: 'Allocated' }),
      Asset.countDocuments({ status: 'UnderMaintenance' }),
      (await import('../models/Booking')).Booking.countDocuments({ status: { $in: ['Upcoming', 'Ongoing'] } }),
      (await import('../models/TransferRequest')).TransferRequest.countDocuments({ status: 'Requested' }),
      Allocation.countDocuments({ status: 'Overdue' }),
      Allocation.find({
        status: 'Active',
        expectedReturnDate: {
          $gte: now,
          $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        },
      }).populate('asset', 'name assetTag').populate('allocatedTo', 'name').limit(10),
      (await import('../models/MaintenanceRequest')).MaintenanceRequest.countDocuments({
        status: { $in: ['Approved', 'TechnicianAssigned', 'InProgress'] },
        createdAt: {
          $gte: new Date(now.setHours(0, 0, 0, 0)),
          $lte: new Date(now.setHours(23, 59, 59, 999)),
        },
      }),
    ]);

    res.json({
      stats: {
        totalAssets,
        available,
        allocated,
        underMaintenance,
        activeBookings,
        pendingTransfers,
        overdueAllocations,
        maintenanceToday,
      },
      upcomingReturns,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyDashboardStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id;
    const now = new Date();

    const BookingModel = (await import('../models/Booking')).Booking;
    const TransferRequestModel = (await import('../models/TransferRequest')).TransferRequest;

    const [
      myAssignedAssets,
      myActiveBookings,
      myPendingRequests,
      myOverdueReturns,
      myItemsInRepair,
      myActiveAllocations,
      myUpcomingReturns,
      myUpcomingBookings,
    ] = await Promise.all([
      Asset.countDocuments({ currentHolder: userId }),
      BookingModel.countDocuments({
        bookedBy: userId,
        status: { $in: ['Upcoming', 'Ongoing'] },
      }),
      TransferRequestModel.countDocuments({
        requestedBy: userId,
        status: 'Requested',
      }),
      Allocation.countDocuments({ allocatedTo: userId, status: 'Overdue' }),
      MaintenanceRequest.countDocuments({
        raisedBy: userId,
        status: { $in: ['Pending', 'Approved', 'TechnicianAssigned', 'InProgress'] },
      }),
      Allocation.find({ allocatedTo: userId, status: 'Active' })
        .populate('asset', 'name assetTag')
        .lean(),
      Allocation.find({
        allocatedTo: userId,
        status: { $in: ['Active', 'Overdue'] },
        expectedReturnDate: {
          $gte: now,
          $lte: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
        },
      })
        .populate('asset', 'name assetTag')
        .sort({ expectedReturnDate: 1 })
        .limit(15)
        .lean(),
      BookingModel.find({
        bookedBy: userId,
        status: { $in: ['Upcoming', 'Ongoing'] },
        startTime: { $gte: now },
      })
        .populate('asset', 'name assetTag isBookable')
        .sort({ startTime: 1 })
        .limit(15)
        .lean(),
    ]);

    // Mini-lists for SmartKpiCards (max 3 items each)
    const [myOverdueAllocationsList, myRepairsList, myPendingRequestsList, myAssignedAssetsList] =
      await Promise.all([
        Allocation.find({ allocatedTo: userId, status: 'Overdue' })
          .populate('asset', 'name assetTag')
          .sort({ expectedReturnDate: 1 })
          .limit(3)
          .lean(),
        MaintenanceRequest.find({
          raisedBy: userId,
          status: { $in: ['Pending', 'Approved', 'TechnicianAssigned', 'InProgress'] },
        })
          .populate('asset', 'name assetTag')
          .sort({ createdAt: -1 })
          .limit(3)
          .lean(),
        TransferRequestModel.find({ requestedBy: userId, status: 'Requested' })
          .populate('asset', 'name assetTag')
          .populate('toUser', 'name')
          .sort({ createdAt: -1 })
          .limit(3)
          .lean(),
        Allocation.find({ allocatedTo: userId, status: 'Active' })
          .populate('asset', 'name assetTag category')
          .sort({ allocationDate: -1 })
          .limit(3)
          .lean(),
      ]);

    res.json({
      stats: {
        myAssignedAssets,
        myActiveBookings,
        myPendingRequests,
        myOverdueReturns,
        myItemsInRepair,
      },
      myActiveAllocations,
      myUpcomingReturns,
      myUpcomingBookings,
      // Mini-lists
      myOverdueAllocationsList,
      myRepairsList,
      myPendingRequestsList,
      myAssignedAssetsList,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
