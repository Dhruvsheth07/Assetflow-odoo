import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { reportsApi } from '../../api/services';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

const downloadCSV = async (type: string) => {
  const blob = await reportsApi.exportCSV(type);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${type}.csv`; a.click();
  URL.revokeObjectURL(url);
};

const ReportsPage: React.FC = () => {
  const { data: utilData } = useQuery({ queryKey: ['report-utilization'], queryFn: reportsApi.getUtilization });
  const { data: maintData } = useQuery({ queryKey: ['report-maintenance'], queryFn: reportsApi.getMaintenanceFrequency });
  const { data: deptData } = useQuery({ queryKey: ['report-dept'], queryFn: reportsApi.getDepartmentSummary });
  const { data: heatData } = useQuery({ queryKey: ['report-heatmap'], queryFn: reportsApi.getBookingHeatmap });

  const statusBreakdown = (utilData as any)?.statusBreakdown?.map((s: any) => ({ name: s._id, value: s.count })) || [];
  const allocationCounts = (utilData as any)?.allocationCounts?.slice(0, 8) || [];
  const maintByAsset = (maintData as any)?.byAsset?.slice(0, 8) || [];
  const deptSummary = (deptData as any)?.summary || [];
  const bookingPerAsset = (heatData as any)?.perAsset?.slice(0, 8) || [];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">Asset utilization, maintenance trends, and booking insights</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => downloadCSV('assets')} className="btn btn-secondary">
            <Download size={14} /> Export Assets CSV
          </button>
          <button onClick={() => downloadCSV('allocations')} className="btn btn-secondary">
            <Download size={14} /> Export Allocations CSV
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Asset Status Breakdown */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16 }}>Asset Status Breakdown</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={statusBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                {statusBreakdown.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Most Allocated Assets */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16 }}>Most Allocated Assets</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={allocationCounts} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis type="category" dataKey="assetTag" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} width={55} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Maintenance Frequency */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16 }}>Maintenance Frequency by Asset</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={maintByAsset} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis type="category" dataKey="assetTag" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} width={55} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
              <Bar dataKey="count" fill="#f59e0b" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Department Allocation Summary */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16 }}>Department Allocation Summary</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={deptSummary}>
              <XAxis dataKey="department" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
              <Bar dataKey="activeAllocations" fill="#10b981" name="Active" radius={[4, 4, 0, 0]} />
              <Bar dataKey="overdueAllocations" fill="#ef4444" name="Overdue" radius={[4, 4, 0, 0]} />
              <Legend />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Booking per Resource */}
        <div className="card" style={{ padding: 20, gridColumn: '1 / -1' }}>
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16 }}>Most Booked Resources</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={bookingPerAsset}>
              <XAxis dataKey="assetName" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
              <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Bookings" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
