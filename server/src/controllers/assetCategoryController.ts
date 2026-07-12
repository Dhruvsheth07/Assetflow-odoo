import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { AssetCategory } from '../models/AssetCategory';
import { logActivity } from '../utils/activityLogger';

export const getCategories = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const categories = await AssetCategory.find().sort({ name: 1 });
    res.json({ categories });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getCategoryById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const category = await AssetCategory.findById(req.params.id);
    if (!category) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }
    res.json({ category });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, customFields } = req.body;
    const category = await AssetCategory.create({ name, customFields: customFields || [] });

    await logActivity({
      userId: req.user!._id as any,
      action: 'CREATE_CATEGORY',
      entityType: 'AssetCategory',
      entityId: category._id as any,
      details: `Created category: ${name}`,
    });

    res.status(201).json({ category });
  } catch (error: any) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Category name already exists' });
      return;
    }
    res.status(500).json({ message: error.message });
  }
};

export const updateCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, customFields } = req.body;
    const category = await AssetCategory.findByIdAndUpdate(
      req.params.id,
      { name, customFields },
      { new: true, runValidators: true }
    );

    if (!category) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }

    await logActivity({
      userId: req.user!._id as any,
      action: 'UPDATE_CATEGORY',
      entityType: 'AssetCategory',
      entityId: category._id as any,
    });

    res.json({ category });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const category = await AssetCategory.findByIdAndDelete(req.params.id);
    if (!category) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }
    res.json({ message: 'Category deleted' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
