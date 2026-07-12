import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { ActivityLog } from '../models/ActivityLog';

export const getActivityLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { user, entityType, action, startDate, endDate, page = '1', limit = '50' } = req.query;
    const query: Record<string, any> = {};

    if (user) query.user = user;
    if (entityType) query.entityType = entityType;
    if (action) query.action = { $regex: action, $options: 'i' };
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate as string);
      if (endDate) query.createdAt.$lte = new Date(endDate as string);
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .populate('user', 'name email role')
        .skip(skip)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
      ActivityLog.countDocuments(query),
    ]);

    res.json({ logs, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
