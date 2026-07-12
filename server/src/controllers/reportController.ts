import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Asset } from '../models/Asset';
import { Allocation } from '../models/Allocation';
import { Booking } from '../models/Booking';
import { MaintenanceRequest } from '../models/MaintenanceRequest';
import { Department } from '../models/Department';

export const getAssetUtilization = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Assets with most allocations (most used)
    const allocationCounts = await Allocation.aggregate([
      { $group: { _id: '$asset', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'assets',
          localField: '_id',
          foreignField: '_id',
          as: 'asset',
        },
      },
      { $unwind: '$asset' },
      { $project: { assetName: '$asset.name', assetTag: '$asset.assetTag', count: 1 } },
    ]);

    // Asset status breakdown
    const statusBreakdown = await Asset.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    res.json({ allocationCounts, statusBreakdown });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getMaintenanceFrequency = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const byAsset = await MaintenanceRequest.aggregate([
      { $group: { _id: '$asset', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'assets',
          localField: '_id',
          foreignField: '_id',
          as: 'asset',
        },
      },
      { $unwind: '$asset' },
      { $project: { assetName: '$asset.name', assetTag: '$asset.assetTag', count: 1 } },
    ]);

    const byStatus = await MaintenanceRequest.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const byPriority = await MaintenanceRequest.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    res.json({ byAsset, byStatus, byPriority });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getDepartmentAllocationSummary = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departments = await Department.find({ status: 'Active' }).lean();

    const { User } = await import('../models/User');

    const summary = await Promise.all(
      departments.map(async (dept) => {
        const users = await User.find({ department: dept._id }).select('_id');
        const userIds = users.map((u) => u._id);

        const activeAllocations = await Allocation.countDocuments({
          allocatedTo: { $in: userIds },
          status: { $in: ['Active', 'Overdue'] },
        });

        const overdueAllocations = await Allocation.countDocuments({
          allocatedTo: { $in: userIds },
          status: 'Overdue',
        });

        return {
          department: dept.name,
          activeAllocations,
          overdueAllocations,
          employeeCount: users.length,
        };
      })
    );

    res.json({ summary });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getBookingHeatmap = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Bookings grouped by hour-of-day and day-of-week for peak usage
    const heatmap = await Booking.aggregate([
      { $match: { status: { $in: ['Completed', 'Upcoming', 'Ongoing'] } } },
      {
        $project: {
          dayOfWeek: { $dayOfWeek: '$startTime' },
          hour: { $hour: '$startTime' },
        },
      },
      {
        $group: {
          _id: { dayOfWeek: '$dayOfWeek', hour: '$hour' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.dayOfWeek': 1, '_id.hour': 1 } },
    ]);

    // Bookings per asset
    const perAsset = await Booking.aggregate([
      { $group: { _id: '$asset', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'assets',
          localField: '_id',
          foreignField: '_id',
          as: 'asset',
        },
      },
      { $unwind: '$asset' },
      { $project: { assetName: '$asset.name', count: 1 } },
    ]);

    res.json({ heatmap, perAsset });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const exportCSV = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type } = req.query;

    let data: Record<string, unknown>[] = [];
    let filename = 'export.csv';

    if (type === 'assets') {
      const assets = await Asset.find().populate('category', 'name').lean();
      data = assets.map((a) => ({
        AssetTag: a.assetTag,
        Name: a.name,
        Category: (a.category as any)?.name || '',
        SerialNumber: a.serialNumber || '',
        Status: a.status,
        Condition: a.condition,
        Location: a.location || '',
        AcquisitionDate: a.acquisitionDate?.toISOString().split('T')[0] || '',
        AcquisitionCost: a.acquisitionCost || '',
      }));
      filename = 'assets.csv';
    } else if (type === 'allocations') {
      const allocations = await Allocation.find()
        .populate('asset', 'name assetTag')
        .populate('allocatedTo', 'name email')
        .lean();
      data = allocations.map((a) => ({
        AssetTag: (a.asset as any)?.assetTag || '',
        AssetName: (a.asset as any)?.name || '',
        AllocatedTo: (a.allocatedTo as any)?.name || '',
        Email: (a.allocatedTo as any)?.email || '',
        Status: a.status,
        AllocatedDate: a.allocatedDate?.toISOString().split('T')[0] || '',
        ExpectedReturn: a.expectedReturnDate?.toISOString().split('T')[0] || '',
        ActualReturn: a.actualReturnDate?.toISOString().split('T')[0] || '',
      }));
      filename = 'allocations.csv';
    }

    if (data.length === 0) {
      res.status(400).json({ message: 'No data to export or invalid type' });
      return;
    }

    // Build CSV manually
    const headers = Object.keys(data[0]);
    const csvLines = [
      headers.join(','),
      ...data.map((row) =>
        headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvLines.join('\n'));
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
