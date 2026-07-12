import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { User, UserRole } from '../models/User';
import { logActivity } from '../utils/activityLogger';
import { createNotification } from '../utils/notifier';

export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role, department, status, search, page = '1', limit = '20' } = req.query;
    const query: Record<string, any> = {};

    if (role) query.role = role;
    if (department) query.department = department;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(query).populate('department').skip(skip).limit(limitNum).sort({ createdAt: -1 }),
      User.countDocuments(query),
    ]);

    res.json({ users, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.id).populate('department');
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, department, status } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, department, status },
      { new: true, runValidators: true }
    ).populate('department');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    await logActivity({
      userId: req.user!._id as any,
      action: 'UPDATE_USER',
      entityType: 'User',
      entityId: user._id as any,
      details: `Updated user: ${user.email}`,
    });

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Admin-only: promote or demote a user's role
export const updateUserRole = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role } = req.body;
    const validRoles: UserRole[] = ['Employee', 'DepartmentHead', 'AssetManager', 'Admin'];

    if (!validRoles.includes(role)) {
      res.status(400).json({ message: 'Invalid role' });
      return;
    }

    // Prevent self-demotion of last admin
    if (req.params.id === String(req.user!._id) && role !== 'Admin') {
      const adminCount = await User.countDocuments({ role: 'Admin' });
      if (adminCount <= 1) {
        res.status(400).json({ message: 'Cannot demote the only Admin' });
        return;
      }
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).populate('department');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    await logActivity({
      userId: req.user!._id as any,
      action: 'UPDATE_USER_ROLE',
      entityType: 'User',
      entityId: user._id as any,
      details: `Role changed to ${role} for user: ${user.email}`,
    });

    await createNotification({
      userId: user._id as any,
      type: 'AssetAssigned',
      message: `Your role has been updated to ${role} by an administrator.`,
    });

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
