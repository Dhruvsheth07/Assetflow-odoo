import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Department } from '../models/Department';
import { logActivity } from '../utils/activityLogger';

export const getDepartments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const query: Record<string, any> = {};
    if (status) query.status = status;

    const departments = await Department.find(query)
      .populate('head', 'name email')
      .populate('parentDepartment', 'name')
      .sort({ name: 1 });

    res.json({ departments });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getDepartmentById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const dept = await Department.findById(req.params.id)
      .populate('head', 'name email role')
      .populate('parentDepartment', 'name');

    if (!dept) {
      res.status(404).json({ message: 'Department not found' });
      return;
    }
    res.json({ department: dept });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createDepartment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, head, parentDepartment } = req.body;
    const dept = await Department.create({ name, head, parentDepartment });

    await logActivity({
      userId: req.user!._id as any,
      action: 'CREATE_DEPARTMENT',
      entityType: 'Department',
      entityId: dept._id as any,
      details: `Created department: ${name}`,
    });

    res.status(201).json({ department: dept });
  } catch (error: any) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Department name already exists' });
      return;
    }
    res.status(500).json({ message: error.message });
  }
};

export const updateDepartment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, head, parentDepartment, status } = req.body;
    const dept = await Department.findByIdAndUpdate(
      req.params.id,
      { name, head, parentDepartment, status },
      { new: true, runValidators: true }
    )
      .populate('head', 'name email')
      .populate('parentDepartment', 'name');

    if (!dept) {
      res.status(404).json({ message: 'Department not found' });
      return;
    }

    await logActivity({
      userId: req.user!._id as any,
      action: 'UPDATE_DEPARTMENT',
      entityType: 'Department',
      entityId: dept._id as any,
      details: `Updated department: ${dept.name}`,
    });

    res.json({ department: dept });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteDepartment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const dept = await Department.findByIdAndDelete(req.params.id);
    if (!dept) {
      res.status(404).json({ message: 'Department not found' });
      return;
    }
    res.json({ message: 'Department deleted' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
