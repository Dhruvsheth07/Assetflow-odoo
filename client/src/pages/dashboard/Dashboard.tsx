import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Package, CheckCircle, Wrench, Calendar, ArrowRightLeft,
  AlertTriangle, Plus, RefreshCw, CornerDownLeft,
  Briefcase, Send, Bell, Clock, ChevronRight,
  Package2, Wrench as WrenchIcon,
} from 'lucide-react';
import { assetsApi, notificationsApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import KpiCard from '../../components/ui/KpiCard';
import SmartKpiCard from '../../components/ui/SmartKpiCard';
import showToast from '../../lib/toast';
import { format, isToday, isTomorrow, formatDistanceToNow, isThisWeek } from 'date-fns';
import ReturnAssetModal from '../../components/modals/ReturnAssetModal';
import TransferRequestModal from '../../components/modals/TransferRequestModal';

// ─── Icon map for notification types — all use product theme tokens ──────────
const notifIcon = (type: string) => {
  const map: Record<string, React.ReactNode> = {
    AssetAssigned:       <Package2 size={14} style={{ color: 'var(--accent)' }} />,
    MaintenanceApproved: <CheckCircle size={14} style={{ color: 'var(--green)' }} />,
    MaintenanceRejected: <WrenchIcon size={14} style={{ color: 'var(--red)' }} />,
    BookingConfirmed:    <Calendar size={14} style={{ color: 'var(--purple)' }} />,
    BookingCancelled:    <Calendar size={14} style={{ color: 'var(--red)' }} />,
    BookingReminder:     <Clock size={14} style={{ color: 'var(--amber)' }} />,
    TransferApproved:    <ArrowRightLeft size={14} style={{ color: 'var(--green)' }} />,
    TransferRejected:    <ArrowRightLeft size={14} style={{ color: 'var(--red)' }} />,
    OverdueReturn:       <AlertTriangle size={14} style={{ color: 'var(--red)' }} />,
    AuditDiscrepancy:    <AlertTriangle size={14} style={{ color: 'var(--amber)' }} />,
  };
  return map[type] ?? <Bell size={14} style={{ color: 'var(--text-muted)' }} />;
};

// ─── Date label helper ────────────────────────────────────────────────────────
const dateLabel = (date: Date) => {
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  if (isThisWeek(date, { weekStartsOn: 1 })) return format(date, 'EEEE'); // "Wednesday"
  return format(date, 'MMM d');
};

// ─── Group items by date key ──────────────────────────────────────────────────
function groupByDate<T>(items: T[], getDate: (item: T) => string) {
  const groups: Record<string, T[]> = {};
  for (const item of items) {
    const key = getDate(item);
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  }
  return groups;
}

// ─── Section label ────────────────────────────────────────────────────────────
const SectionTitle: React.FC<{ title: string; sub?: string }> = ({ title, sub }) => (
  <div style={{ marginBottom: 16 }}>
    <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>{title}</h2>
    {sub && <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>{sub}</p>}
  </div>
);

// ─── Card wrapper ─────────────────────────────────────────────────────────────
const Panel: React.FC<{
  title: string;
  sub?: string;
  icon?: React.ReactNode;
  rightEl?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ title, sub, icon, rightEl, children, style }) => (
  <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', ...style }}>
    <div style={{
      padding: '14px 18px',
      borderBottom: '1px solid var(--border-light)',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {icon && <span style={{ color: 'var(--text-muted)' }}>{icon}</span>}
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 600 }}>{title}</div>
          {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>{sub}</div>}
        </div>
      </div>
      {rightEl}
    </div>
    {children}
  </div>
);

// ─── Tab toggle ───────────────────────────────────────────────────────────────
const TabToggle: React.FC<{
  tabs: string[];
  active: string;
  onChange: (t: string) => void;
}> = ({ tabs, active, onChange }) => (
  <div style={{
    display: 'flex',
    background: 'rgba(255,255,255,0.04)',
    borderRadius: 7,
    padding: 2,
  }}>
    {tabs.map(t => (
      <button
        key={t}
        onClick={() => onChange(t)}
        style={{
          background: active === t ? 'rgba(255,255,255,0.08)' : 'transparent',
          border: 'none', cursor: 'pointer', padding: '4px 12px',
          borderRadius: 5, fontSize: 12, fontWeight: 500,
          color: active === t ? 'var(--text-primary)' : 'var(--text-muted)',
          transition: 'all 0.15s',
        }}
      >
        {t}
      </button>
    ))}
  </div>
);

// ─── Empty state ──────────────────────────────────────────────────────────────
const EmptyState: React.FC<{ message: string; cta?: string; onCta?: () => void }> = ({ message, cta, onCta }) => (
  <div style={{ padding: '28px 20px', textAlign: 'center' }}>
    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 10px' }}>{message}</p>
    {cta && (
      <button className="btn btn-secondary" onClick={onCta} style={{ fontSize: 12 }}>
        {cta} <ChevronRight size={12} />
      </button>
    )}
  </div>
);

// ─── Main Dashboard component ─────────────────────────────────────────────────
const Dashboard: React.FC = () => {
  const { user, canManageAssets, isAdmin } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isEmployee = !canManageAssets && !isAdmin;
  const overdueToastFired = useRef(false);

  const [scheduleTab, setScheduleTab] = useState<'Bookings' | 'Returns'>('Bookings');
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Global stats (Admin / Manager / DeptHead only)
  const { data: globalData, isLoading: globalLoading, refetch: refetchGlobal } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: assetsApi.getDashboardStats,
    refetchInterval: 60000,
    enabled: !isEmployee,
  });

  // Personal stats (all roles)
  const { data: myData, isLoading: myLoading, refetch: refetchMy } = useQuery({
    queryKey: ['my-dashboard-stats'],
    queryFn: assetsApi.getMyDashboardStats,
    refetchInterval: 60000,
  });

  // Activity feed — user-scoped notifications
  const { data: notifData, refetch: refetchNotif } = useQuery({
    queryKey: ['notifications', 'dashboard'],
    queryFn: () => notificationsApi.getAll({ limit: 10 }),
    refetchInterval: 30000,
  });

  const globalStats = globalData?.stats || {};
  const globalUpcomingReturns: any[] = globalData?.upcomingReturns || [];
  const myStats = myData?.stats || {};
  const myActiveAllocations: any[] = myData?.myActiveAllocations || [];
  const myUpcomingReturns: any[] = myData?.myUpcomingReturns || [];
  const myUpcomingBookings: any[] = myData?.myUpcomingBookings || [];
  const notifications: any[] = notifData?.notifications || [];
  // SmartKpiCard mini-lists
  const myAssignedAssetsList: any[] = myData?.myAssignedAssetsList || [];
  const myOverdueAllocationsList: any[] = myData?.myOverdueAllocationsList || [];
  const myRepairsList: any[] = myData?.myRepairsList || [];
  const myPendingRequestsList: any[] = myData?.myPendingRequestsList || [];

  const isLoading = isEmployee ? myLoading : (globalLoading || myLoading);

  // Overdue toast (once per session)
  useEffect(() => {
    if (myStats.myOverdueReturns > 0 && !overdueToastFired.current) {
      const key = `overdue-toast-${user?._id}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        showToast.error(
          `You have ${myStats.myOverdueReturns} overdue return${myStats.myOverdueReturns > 1 ? 's' : ''}. Please return them ASAP.`
        );
      }
      overdueToastFired.current = true;
    }
  }, [myStats.myOverdueReturns, user?._id]);

  const handleRefresh = () => {
    refetchMy();
    refetchNotif();
    if (!isEmployee) refetchGlobal();
  };

  // ─── Bookings grouped by date ───────────────────────────────────────────────
  const bookingGroups = groupByDate(myUpcomingBookings, (b: any) =>
    dateLabel(new Date(b.startTime))
  );

  // ─── Returns grouped by date ────────────────────────────────────────────────
  const returnsToShow = isEmployee ? myUpcomingReturns : globalUpcomingReturns;
  const returnGroups = groupByDate(returnsToShow, (r: any) =>
    r.expectedReturnDate ? dateLabel(new Date(r.expectedReturnDate)) : 'No date'
  );

  return (
    <div className="animate-fade-in">
      {/* ═══ Header ═══════════════════════════════════════════════════════════ */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleRefresh} className="btn btn-secondary">
            <RefreshCw size={14} /> Refresh
          </button>
          {canManageAssets && (
            <button onClick={() => navigate('/assets/new')} className="btn btn-primary">
              <Plus size={14} /> Register Asset
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div className="spinner" />
        </div>
      ) : (
        <>
          {/* ═══ Org Overview (Admin / Manager / DeptHead) ════════════════════ */}
          {!isEmployee && (
            <div style={{ marginBottom: 28 }}>
              <SectionTitle title="Organization Overview" sub="Global asset metrics" />
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                gap: 14,
              }}>
                <KpiCard label="Total Assets" value={globalStats.totalAssets ?? 0}
                  icon={<Package size={20} />} color="blue"
                  onClick={() => navigate('/assets')} />
                <KpiCard label="Available" value={globalStats.available ?? 0}
                  icon={<CheckCircle size={20} />} color="green"
                  onClick={() => navigate('/assets?status=Available')} />
                <KpiCard label="Allocated" value={globalStats.allocated ?? 0}
                  icon={<ArrowRightLeft size={20} />} color="purple"
                  onClick={() => navigate('/allocations')} />
                <KpiCard label="Pending Transfers" value={globalStats.pendingTransfers ?? 0}
                  icon={<ArrowRightLeft size={20} />} color="amber"
                  onClick={() => navigate('/allocations?tab=transfers')} />
                <KpiCard label="Under Maintenance" value={globalStats.underMaintenance ?? 0}
                  icon={<Wrench size={20} />} color="amber"
                  onClick={() => navigate('/maintenance')} />
                <KpiCard label="Active Bookings" value={globalStats.activeBookings ?? 0}
                  icon={<Calendar size={20} />} color="cyan"
                  onClick={() => navigate('/bookings')} />
                <KpiCard label="Overdue Returns" value={globalStats.overdueAllocations ?? 0}
                  icon={<AlertTriangle size={20} />} color="red"
                  pulse={(globalStats.overdueAllocations ?? 0) > 0}
                  sub={(globalStats.overdueAllocations ?? 0) > 0 ? 'Action required!' : undefined}
                  onClick={() => navigate('/allocations?status=Overdue')} />
                <KpiCard label="Maintenance Today" value={globalStats.maintenanceToday ?? 0}
                  icon={<Wrench size={20} />} color="amber"
                  onClick={() => navigate('/maintenance')} />
              </div>
            </div>
          )}

          {/* ═══ Main Content Layout ══════════════════════════════════════════ */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 340px',
            gap: 24,
            alignItems: 'start',
          }}>
            {/* LEFT COLUMN: Workspace + Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div>
                <SectionTitle title="My Workspace" sub="Your personal metrics" />
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 14,
                }}>
                  <SmartKpiCard
                    label="My Assigned Assets" icon={<Briefcase size={18} />}
                    dataArray={myAssignedAssetsList} totalCount={myStats.myAssignedAssets ?? 0}
                    renderItem={(item) => (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.asset?.name || '—'}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.asset?.assetTag}</span>
                      </div>
                    )}
                    emptyStateCTA="Browse Assets"
                    onEmptyAction={() => navigate('/assets')}
                    onViewAll={() => navigate('/assets')}
                  />
                  <SmartKpiCard
                    label="My Active Bookings" icon={<Calendar size={18} />}
                    dataArray={myUpcomingBookings.slice(0, 4)} totalCount={myStats.myActiveBookings ?? 0}
                    renderItem={(item) => (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.asset?.name || '—'}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>{format(new Date(item.startTime), 'h:mm a')}</span>
                      </div>
                    )}
                    emptyStateCTA="+ Book a Resource"
                    onEmptyAction={() => navigate('/bookings/new')}
                    onViewAll={() => navigate('/bookings')}
                  />
                  <SmartKpiCard
                    label="My Pending Requests" icon={<Send size={18} />}
                    dataArray={myPendingRequestsList} totalCount={myStats.myPendingRequests ?? 0}
                    renderItem={(item) => (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.asset?.name || '—'}</span>
                        <span style={{ fontSize: 11, color: 'var(--accent)', flexShrink: 0 }}>Pending</span>
                      </div>
                    )}
                    emptyStateCTA="+ Raise Request"
                    onEmptyAction={() => setShowTransferModal(true)}
                    onViewAll={() => navigate('/allocations?tab=transfers')}
                  />
                  <SmartKpiCard
                    label="My Items in Repair" icon={<Wrench size={18} />}
                    dataArray={myRepairsList} totalCount={myStats.myItemsInRepair ?? 0}
                    renderItem={(item) => (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.asset?.name || '—'}</span>
                        <span style={{ fontSize: 11, color: 'var(--amber)', flexShrink: 0 }}>
                          {item.status === 'InProgress' ? 'In Progress' : item.status}
                        </span>
                      </div>
                    )}
                    onViewAll={() => navigate('/maintenance')}
                  />
                  <SmartKpiCard
                    label="Overdue Returns" icon={<AlertTriangle size={18} />}
                    criticalAlert pulse={(myStats.myOverdueReturns ?? 0) > 0}
                    dataArray={myOverdueAllocationsList} totalCount={myStats.myOverdueReturns ?? 0}
                    renderItem={(item) => {
                      const daysLate = item.expectedReturnDate
                        ? Math.floor((Date.now() - new Date(item.expectedReturnDate).getTime()) / 86400000)
                        : null;
                      return (
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.asset?.assetTag || item.asset?.name || '—'}</span>
                          <span style={{ fontSize: 11, color: 'var(--red)', flexShrink: 0, fontWeight: 600 }}>
                            {daysLate !== null ? `${daysLate}d late` : 'Overdue'}
                          </span>
                        </div>
                      );
                    }}
                    onViewAll={() => navigate('/allocations?status=Overdue')}
                  />
                </div>
              </div>

              <Panel title="Quick Actions" icon={<CheckCircle size={15} />}>
                <div style={{ padding: '12px 14px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button onClick={() => navigate('/bookings/new')} className="btn btn-secondary" style={{ fontSize: 13 }}>Book Resource</button>
                  <button onClick={() => setShowReturnModal(true)} className="btn btn-secondary" style={{ fontSize: 13 }}>Initiate Return</button>
                  <button onClick={() => setShowTransferModal(true)} className="btn btn-secondary" style={{ fontSize: 13 }}>Request Transfer</button>
                </div>
              </Panel>
            </div>

            {/* RIGHT COLUMN: Schedule + Notifications */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Panel
                title="Upcoming Schedule"
                sub={scheduleTab === 'Bookings' ? 'Your resource bookings' : 'Asset return deadlines'}
                icon={<Calendar size={15} />}
                rightEl={<TabToggle tabs={['Bookings', 'Returns']} active={scheduleTab} onChange={(t) => setScheduleTab(t as 'Bookings' | 'Returns')} />}
              >
                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {scheduleTab === 'Bookings' ? (
                    myUpcomingBookings.length === 0
                      ? <EmptyState message="No upcoming bookings." cta="Book a Resource" onCta={() => navigate('/bookings/new')} />
                      : Object.entries(bookingGroups).map(([dateKey, items]) => (
                          <div key={dateKey}>
                            <div style={{ padding: '6px 14px 3px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-light)' }}>{dateKey}</div>
                            {items.map((b: any) => (
                              <div key={b._id} onClick={() => navigate('/bookings')}
                                style={{ padding: '9px 14px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                                onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)'}
                                onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = 'transparent'}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div style={{ width: 3, height: 28, borderRadius: 99, background: 'var(--accent)', flexShrink: 0 }} />
                                  <div>
                                    <div style={{ fontSize: 12.5, fontWeight: 500 }}>{b.asset?.name}</div>
                                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{b.purpose || 'Booked'}</div>
                                  </div>
                                </div>
                                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 500 }}>{format(new Date(b.startTime), 'h:mm a')}</div>
                              </div>
                            ))}
                          </div>
                        ))
                  ) : (
                    returnsToShow.length === 0
                      ? <EmptyState message="All clear! No returns due in the next 2 weeks." />
                      : Object.entries(returnGroups).map(([dateKey, items]) => (
                          <div key={dateKey}>
                            <div style={{ padding: '6px 14px 3px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-light)' }}>{dateKey}</div>
                            {items.map((r: any) => {
                              const isOverdue = r.status === 'Overdue';
                              return (
                                <div key={r._id} onClick={() => navigate(`/assets/${r.asset?._id}`)}
                                  style={{ padding: '9px 14px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', background: isOverdue ? 'rgba(239,68,68,0.04)' : 'transparent' }}
                                  onMouseEnter={e => !isOverdue && ((e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)')}
                                  onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = isOverdue ? 'rgba(239,68,68,0.04)' : 'transparent'}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ width: 3, height: 28, borderRadius: 99, background: isOverdue ? 'var(--red)' : 'var(--green)', flexShrink: 0 }} />
                                    <div style={{ fontSize: 12.5, fontWeight: 500 }}>{r.asset?.name}</div>
                                  </div>
                                  <div style={{ fontSize: 11.5, fontWeight: 600, color: isOverdue ? 'var(--red)' : 'var(--text-secondary)' }}>
                                    {r.expectedReturnDate ? format(new Date(r.expectedReturnDate), 'MMM d') : '—'}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))
                  )}
                </div>
              </Panel>

              {/* Activity & Alerts Feed */}
              <Panel
                title="Activity & Alerts"
                sub="Recent events on your account"
                icon={<Bell size={15} />}
                rightEl={
                  <button onClick={() => navigate('/notifications')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)', fontSize: 12, padding: 0 }}>
                    View all
                  </button>
                }
              >
                <div style={{ maxHeight: 260, overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <EmptyState message="No recent activity on your account." />
                  ) : (
                    notifications.map((n: any) => (
                      <div
                        key={n._id}
                        onClick={() => {
                          notificationsApi.markRead(n._id);
                          if (n.link) navigate(n.link);
                          qc.invalidateQueries({ queryKey: ['notifications', 'dashboard'] });
                          qc.invalidateQueries({ queryKey: ['notifications', 'recent'] });
                        }}
                        style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-light)', background: n.isRead ? 'transparent' : 'var(--accent-glow)', cursor: n.link ? 'pointer' : 'default', display: 'flex', alignItems: 'flex-start', gap: 8 }}
                        onMouseEnter={e => { if (n.link) (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = n.isRead ? 'transparent' : 'var(--accent-glow)'; }}
                      >
                        <div style={{ width: 26, height: 26, borderRadius: 6, flexShrink: 0, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                          {notifIcon(n.type)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, color: n.isRead ? 'var(--text-secondary)' : 'var(--text-primary)', lineHeight: 1.4 }}>
                            {!n.isRead && <span style={{ display: 'inline-block', width: 5, height: 5, background: 'var(--accent)', borderRadius: '50%', marginRight: 5, verticalAlign: 'middle' }} />}
                            {n.message}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Panel>
            </div>
          </div>
        </>
      )}

      {/* ═══ Modals ═══════════════════════════════════════════════════════════ */}
      {showReturnModal && (
        <ReturnAssetModal
          allocations={myActiveAllocations}
          onClose={() => setShowReturnModal(false)}
        />
      )}
      {showTransferModal && (
        <TransferRequestModal
          allocations={myActiveAllocations}
          onClose={() => setShowTransferModal(false)}
        />
      )}
    </div>
  );
};

export default Dashboard;
