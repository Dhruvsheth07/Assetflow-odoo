import api from './axios';

export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data).then((r) => r.data),
  signup: (data: { name: string; email: string; password: string }) =>
    api.post('/auth/signup', data).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (token: string, password: string) =>
    api.post(`/auth/reset-password/${token}`, { password }).then((r) => r.data),
};

export const usersApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/users', { params }).then((r) => r.data),
  getById: (id: string) => api.get(`/users/${id}`).then((r) => r.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/users/${id}`, data).then((r) => r.data),
  updateRole: (id: string, role: string) =>
    api.patch(`/users/${id}/role`, { role }).then((r) => r.data),
};

export const departmentsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/departments', { params }).then((r) => r.data),
  getById: (id: string) => api.get(`/departments/${id}`).then((r) => r.data),
  create: (data: Record<string, unknown>) =>
    api.post('/departments', data).then((r) => r.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/departments/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/departments/${id}`).then((r) => r.data),
};

export const categoriesApi = {
  getAll: () => api.get('/categories').then((r) => r.data),
  getById: (id: string) => api.get(`/categories/${id}`).then((r) => r.data),
  create: (data: Record<string, unknown>) =>
    api.post('/categories', data).then((r) => r.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/categories/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/categories/${id}`).then((r) => r.data),
};

export const assetsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/assets', { params }).then((r) => r.data),
  getById: (id: string) => api.get(`/assets/${id}`).then((r) => r.data),
  getDashboardStats: () => api.get('/assets/dashboard-stats').then((r) => r.data),
  getMyDashboardStats: () => api.get('/assets/my-dashboard-stats').then((r) => r.data),
  create: (data: FormData) =>
    api.post('/assets', data, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
  update: (id: string, data: FormData | Record<string, unknown>) =>
    api.put(`/assets/${id}`, data, {
      headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {},
    }).then((r) => r.data),
  delete: (id: string) => api.delete(`/assets/${id}`).then((r) => r.data),
};

export const allocationsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/allocations', { params }).then((r) => r.data),
  getMy: () => api.get('/allocations/my').then((r) => r.data),
  allocate: (data: Record<string, unknown>) =>
    api.post('/allocations', data).then((r) => r.data),
  returnAsset: (id: string, data: Record<string, unknown>) =>
    api.patch(`/allocations/${id}/return`, data).then((r) => r.data),
};

export const transfersApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/transfers', { params }).then((r) => r.data),
  create: (data: Record<string, unknown>) =>
    api.post('/transfers', data).then((r) => r.data),
  approve: (id: string) => api.patch(`/transfers/${id}/approve`).then((r) => r.data),
  reject: (id: string, reason: string) =>
    api.patch(`/transfers/${id}/reject`, { rejectionReason: reason }).then((r) => r.data),
};

export const bookingsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/bookings', { params }).then((r) => r.data),
  getMy: () => api.get('/bookings/my').then((r) => r.data),
  getCalendar: (assetId: string, month: number, year: number) =>
    api.get(`/bookings/calendar/${assetId}`, { params: { month, year } }).then((r) => r.data),
  create: (data: Record<string, unknown>) =>
    api.post('/bookings', data).then((r) => r.data),
  cancel: (id: string) => api.patch(`/bookings/${id}/cancel`).then((r) => r.data),
};

export const maintenanceApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/maintenance', { params }).then((r) => r.data),
  getById: (id: string) => api.get(`/maintenance/${id}`).then((r) => r.data),
  raise: (data: FormData) =>
    api.post('/maintenance', data, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
  approve: (id: string) => api.patch(`/maintenance/${id}/approve`).then((r) => r.data),
  reject: (id: string, reason: string) =>
    api.patch(`/maintenance/${id}/reject`, { rejectionReason: reason }).then((r) => r.data),
  assignTechnician: (id: string, technicianName: string) =>
    api.patch(`/maintenance/${id}/assign-technician`, { technicianName }).then((r) => r.data),
  updateStatus: (id: string, status: string, resolutionNotes?: string) =>
    api.patch(`/maintenance/${id}/status`, { status, resolutionNotes }).then((r) => r.data),
};

export const auditsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/audits', { params }).then((r) => r.data),
  getById: (id: string) => api.get(`/audits/${id}`).then((r) => r.data),
  getDiscrepancies: (id: string) =>
    api.get(`/audits/${id}/discrepancies`).then((r) => r.data),
  create: (data: Record<string, unknown>) =>
    api.post('/audits', data).then((r) => r.data),
  markItem: (itemId: string, data: Record<string, unknown>) =>
    api.patch(`/audits/items/${itemId}/mark`, data).then((r) => r.data),
  close: (id: string) => api.patch(`/audits/${id}/close`).then((r) => r.data),
};

export const reportsApi = {
  getUtilization: () => api.get('/reports/utilization').then((r) => r.data),
  getMaintenanceFrequency: () =>
    api.get('/reports/maintenance-frequency').then((r) => r.data),
  getDepartmentSummary: () =>
    api.get('/reports/department-summary').then((r) => r.data),
  getBookingHeatmap: () => api.get('/reports/booking-heatmap').then((r) => r.data),
  exportCSV: (type: string) =>
    api.get('/reports/export', { params: { type }, responseType: 'blob' }).then((r) => r.data),
};

export const notificationsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/notifications', { params }).then((r) => r.data),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};

export const activityLogsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/activity-logs', { params }).then((r) => r.data),
};
