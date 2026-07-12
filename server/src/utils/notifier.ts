import { Notification, NotificationType } from '../models/Notification';
import mongoose from 'mongoose';

interface CreateNotificationOptions {
  userId: mongoose.Types.ObjectId | string;
  type: NotificationType;
  message: string;
  link?: string;
}

export const createNotification = async (options: CreateNotificationOptions): Promise<void> => {
  try {
    await Notification.create({
      user: options.userId,
      type: options.type,
      message: options.message,
      link: options.link,
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

export const createNotificationForMany = async (
  userIds: (mongoose.Types.ObjectId | string)[],
  type: NotificationType,
  message: string,
  link?: string
): Promise<void> => {
  try {
    const docs = userIds.map((userId) => ({ user: userId, type, message, link, isRead: false }));
    await Notification.insertMany(docs);
  } catch (error) {
    console.error('Failed to create notifications:', error);
  }
};
