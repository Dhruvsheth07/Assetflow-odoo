import { ActivityLog } from '../models/ActivityLog';
import mongoose from 'mongoose';

interface LogActivityOptions {
  userId: mongoose.Types.ObjectId | string;
  action: string;
  entityType: string;
  entityId?: mongoose.Types.ObjectId | string;
  details?: string;
  ipAddress?: string;
}

export const logActivity = async (options: LogActivityOptions): Promise<void> => {
  try {
    await ActivityLog.create({
      user: options.userId,
      action: options.action,
      entityType: options.entityType,
      entityId: options.entityId,
      details: options.details,
      ipAddress: options.ipAddress,
    });
  } catch (error) {
    // Don't throw - activity logging should never break core functionality
    console.error('Failed to log activity:', error);
  }
};
