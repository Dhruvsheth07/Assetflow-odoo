import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster, toast as hotToast } from 'react-hot-toast';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';

// Layout
import AppShell from './components/layout/AppShell';
import ProtectedRoute from './components/layout/ProtectedRoute';

// Landing Page
import Landing from './pages/Landing';

// Auth pages
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ForgotPassword from './pages/auth/ForgotPassword';

// App pages
import Dashboard from './pages/dashboard/Dashboard';
import OrgSetup from './pages/org/OrgSetup';
import AssetDirectory from './pages/assets/AssetDirectory';
import AssetRegister from './pages/assets/AssetRegister';
import AssetDetail from './pages/assets/AssetDetail';
import AllocationPanel from './pages/allocation/AllocationPanel';
import ResourceBooking from './pages/booking/ResourceBooking';
import MaintenancePage from './pages/maintenance/MaintenancePage';
import AuditPage from './pages/audit/AuditPage';
import ReportsPage from './pages/reports/ReportsPage';
import ActivityLogPage from './pages/activity/ActivityLogPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Protected routes with AppShell */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/assets" element={<AssetDirectory />} />
                <Route path="/assets/new" element={<AssetRegister />} />
                <Route path="/assets/:id" element={<AssetDetail />} />
                <Route path="/allocations" element={<AllocationPanel />} />
                <Route path="/bookings" element={<ResourceBooking />} />
                <Route path="/bookings/new" element={<ResourceBooking />} />
                <Route path="/maintenance" element={<MaintenancePage />} />
                <Route path="/maintenance/new" element={<MaintenancePage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/activity" element={<ActivityLogPage />} />

                {/* Admin-only routes */}
                <Route element={<ProtectedRoute roles={['Admin']} />}>
                  <Route path="/org" element={<OrgSetup />} />
                </Route>

                {/* Admin + AssetManager routes */}
                <Route element={<ProtectedRoute roles={['Admin', 'AssetManager']} />}>
                  <Route path="/audits" element={<AuditPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>

        <Toaster
          position="bottom-right"
          gutter={8}
          containerStyle={{ bottom: 24, right: 24 }}
          toastOptions={{ duration: 3500, style: { padding: 0, background: 'transparent', boxShadow: 'none' } }}
        >
          {(t) => {
            const isSuccess = t.type === 'success';
            const isError   = t.type === 'error';
            const isCustom  = t.type === 'custom';
            const msg = typeof t.message === 'string' ? t.message : '';

            let variant = 'info';
            let Icon = Info;
            let duration = t.duration ?? 3500;
            if (isSuccess) { variant = 'success'; Icon = CheckCircle2; duration = 3500; }
            if (isError)   { variant = 'error';   Icon = XCircle;       duration = 5000; }
            if (!isSuccess && !isError && !isCustom && msg.startsWith('⚠️')) {
              variant = 'warn'; Icon = AlertTriangle; duration = 4500;
            }

            return (
              <div
                className={`toast-base toast-${variant}`}
                style={{
                  '--toast-duration': `${duration}ms`,
                  opacity: t.visible ? 1 : 0,
                  transition: 'opacity 0.2s ease',
                } as React.CSSProperties}
              >
                <div className="toast-icon">
                  <Icon size={16} strokeWidth={2.5} />
                </div>
                <div className="toast-content">
                  <p className="toast-title">{String(t.message).replace(/^[⚠️ℹ️]\s*/, '')}</p>
                </div>
                <button
                  className="toast-close"
                  onClick={() => hotToast.dismiss(t.id)}
                  aria-label="Dismiss"
                >
                  <X size={13} strokeWidth={2.5} />
                </button>
              </div>
            );
          }}
        </Toaster>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
