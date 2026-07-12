import express from 'express';
import cors from 'cors';
import path from 'path';
import { connectDB } from './config/db';
import { env } from './config/env';

// Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import departmentRoutes from './routes/departments';
import categoryRoutes from './routes/assetCategories';
import assetRoutes from './routes/assets';
import allocationRoutes from './routes/allocations';
import transferRoutes from './routes/transfers';
import bookingRoutes from './routes/bookings';
import maintenanceRoutes from './routes/maintenance';
import auditRoutes from './routes/audits';
import reportRoutes from './routes/reports';
import notificationRoutes from './routes/notifications';
import activityLogRoutes from './routes/activityLogs';

// Cron jobs
import './jobs/overdueChecker';

const app = express();

// Middleware
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '..', env.UPLOAD_DIR)));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/allocations', allocationRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/audits', auditRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/activity-logs', activityLogRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Start server
const start = async () => {
  await connectDB();
  app.listen(env.PORT, () => {
    console.log(`🚀 AssetFlow server running on http://localhost:${env.PORT}`);
  });
};

start();

export default app;
