import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '../../api/services';
import { formatDistanceToNow } from 'date-fns';
import {
  LayoutDashboard,
  Building2,
  Package,
  ArrowRightLeft,
  Calendar,
  Wrench,
  ClipboardList,
  BarChart3,
  ActivitySquare,
  LogOut,
  ChevronRight,
  ChevronLeft,
  Bell,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
  { to: '/org', label: 'Organization', icon: <Building2 size={17} />, roles: ['Admin'] },
  { to: '/assets', label: 'Assets', icon: <Package size={17} /> },
  {
    to: '/allocations',
    label: 'Allocations',
    icon: <ArrowRightLeft size={17} />,
    roles: ['Admin', 'AssetManager', 'DepartmentHead'],
  },
  { to: '/bookings', label: 'Bookings', icon: <Calendar size={17} /> },
  { to: '/maintenance', label: 'Maintenance', icon: <Wrench size={17} /> },
  {
    to: '/audits',
    label: 'Audits',
    icon: <ClipboardList size={17} />,
    roles: ['Admin', 'AssetManager'],
  },
  {
    to: '/reports',
    label: 'Reports',
    icon: <BarChart3 size={17} />,
    roles: ['Admin', 'AssetManager', 'DepartmentHead'],
  },
  {
    to: '/activity',
    label: 'Activity Logs',
    icon: <ActivitySquare size={17} />,
    roles: ['Admin', 'AssetManager'],
  },
];

// Collapsed width (icons only) and expanded width
export const SIDEBAR_COLLAPSED_W = 64;
export const SIDEBAR_EXPANDED_W = 240;

const Sidebar: React.FC<{
  collapsed: boolean;
  onToggle: () => void;
}> = ({ collapsed, onToggle }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // hover-expand when collapsed
  const [hovered, setHovered] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const { data, refetch } = useQuery({
    queryKey: ['notifications', 'recent'],
    queryFn: () => notificationsApi.getAll({ limit: 8 }),
    refetchInterval: 30000,
  });

  const unreadCount = data?.unreadCount || 0;
  const notifications = data?.notifications || [];

  const handleMarkAllRead = async () => {
    await notificationsApi.markAllRead();
    refetch();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filtered = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const initials = user?.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  // "open" = either not collapsed, or collapsed but hovered
  const open = !collapsed || hovered;
  const width = open ? SIDEBAR_EXPANDED_W : SIDEBAR_COLLAPSED_W;

  return (
    <>
      {/* Detached floating sidebar */}
      <aside
        onMouseLeave={() => setHovered(false)}
        style={{
          position: 'fixed',
          top: 12,
          left: 12,
          bottom: 12,
          width,
          background: 'rgba(14, 16, 23, 0.88)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: open
            ? '0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)'
            : '0 4px 20px rgba(0,0,0,0.4)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 40,
          overflow: 'hidden',
          transition: 'width 0.25s cubic-bezier(0.4,0,0.2,1), box-shadow 0.2s',
        }}
      >
        <div 
          onMouseEnter={() => collapsed && setHovered(true)}
          style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}
        >
        {/* ── Header / Logo ── */}
        <div
          style={{
            padding: '16px 14px 12px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            minHeight: 64,
            flexShrink: 0,
          }}
        >
          {/* AF badge */}
          <div
            style={{
              width: 34,
              height: 34,
              background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              borderRadius: 9,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              fontWeight: 800,
              color: 'white',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(59,130,246,0.35)',
            }}
          >
            AF
          </div>

          {/* Brand text — fades in when open */}
          <div
            style={{
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              opacity: open ? 1 : 0,
              transform: open ? 'translateX(0)' : 'translateX(-6px)',
              transition: 'opacity 0.2s, transform 0.2s',
              flex: 1,
              minWidth: 0,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
              AssetFlow
            </div>
            <div
              style={{
                fontSize: 9.5,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.09em',
              }}
            >
              Enterprise ERM
            </div>
          </div>

          {/* Collapse toggle — only visible when expanded */}
          {open && (
            <button
              onClick={onToggle}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 7,
                cursor: 'pointer',
                color: 'var(--text-muted)',
                width: 26,
                height: 26,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'background 0.15s, color 0.15s',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.12)';
                (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.06)';
                (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
              }}
            >
              {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
            </button>
          )}
        </div>

        {/* ── Nav Items ── */}
        <nav
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '10px 8px',
            scrollbarWidth: 'none',
          }}
        >
          {/* Section label */}
          {open && (
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--text-muted)',
                padding: '4px 8px',
                marginBottom: 4,
                opacity: open ? 1 : 0,
                transition: 'opacity 0.15s',
              }}
            >
              Navigation
            </div>
          )}

          {filtered.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={!open ? item.label : undefined}
              className={({ isActive }) =>
                `sidebar-nav-item${isActive ? ' active' : ''}`
              }
              style={{
                justifyContent: open ? 'flex-start' : 'center',
                padding: open ? '9px 10px' : '10px',
                borderRadius: 9,
                marginBottom: 2,
                position: 'relative',
              }}
            >
              <span style={{ flexShrink: 0 }}>{item.icon}</span>
              <span
                style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  opacity: open ? 1 : 0,
                  maxWidth: open ? 160 : 0,
                  transition: 'opacity 0.2s, max-width 0.2s',
                  fontSize: 13.5,
                }}
              >
                {item.label}
              </span>
            </NavLink>
          ))}
        </nav>
        </div>

        {/* ── User Footer ── */}
        <div
          style={{
            padding: '10px 8px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            flexShrink: 0,
            position: 'relative',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: open ? 'row' : 'column',
              alignItems: 'center',
              gap: open ? 10 : 12,
              padding: open ? '8px 10px' : '8px 4px',
              borderRadius: 9,
              justifyContent: open ? 'space-between' : 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {/* Avatar */}
              <div
                className="avatar"
                title={!open ? user?.name : undefined}
                style={{ width: 30, height: 30, fontSize: 11, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <User size={16} />
              </div>

              {/* Name / role */}
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  overflow: 'hidden',
                  opacity: open ? 1 : 0,
                  maxWidth: open ? 140 : 0,
                  transition: 'opacity 0.2s, max-width 0.2s',
                  whiteSpace: 'nowrap',
                  display: open ? 'block' : 'none',
                }}
              >
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user?.name}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{user?.role}</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: open ? 'row' : 'column', gap: 6 }}>
              {/* Notifications */}
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications"
                style={{
                  position: 'relative',
                  background: showNotifications ? 'rgba(255,255,255,0.1)' : 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: showNotifications ? 'var(--text-primary)' : 'var(--text-muted)',
                  padding: 4,
                  borderRadius: 6,
                  transition: 'background 0.15s, color 0.15s, transform 0.15s',
                  display: 'flex',
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)';
                  if (!open) (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.1)';
                }}
                onMouseLeave={(e) => {
                  if (!showNotifications) (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
                  if (!open) (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
                }}
              >
                <Bell size={open ? 14 : 16} />
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: -2, right: -2,
                    background: '#ef4444', color: 'white',
                    fontSize: 9, fontWeight: 700,
                    borderRadius: 9999, minWidth: 14, height: 14,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '0 2px',
                  }}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Logout */}
              <button
                onClick={handleLogout}
                title="Logout"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  padding: 4,
                  borderRadius: 6,
                  transition: 'color 0.15s, transform 0.15s',
                  display: 'flex',
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => { 
                  (e.currentTarget as HTMLButtonElement).style.color = '#ef4444';
                  if (!open) (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.1)';
                }}
                onMouseLeave={(e) => { 
                  (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
                  if (!open) (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
                }}
              >
                <LogOut size={open ? 14 : 16} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Notifications Section Out Panel */}
      {showNotifications && (
        <div style={{
          position: 'fixed',
          left: 12 + width + 12, // 12px sidebar left + sidebar width + 12px gap
          bottom: 12,
          height: '40vh',
          width: 380,
          background: 'rgba(14, 16, 23, 0.92)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)',
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          animation: 'fadeIn 0.2s ease-out',
        }}>
          {/* Header */}
          <div style={{ padding: '20px 24px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(59,130,246,0.15)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bell size={16} />
              </div>
              <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>Notifications</span>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                style={{ fontSize: 12, color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}
              >
                Mark all read
              </button>
            )}
          </div>
          
          {/* List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: '32px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                <Bell size={32} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
                You have no recent notifications.
              </div>
            ) : (
              notifications.map((n: any) => (
                <div
                  key={n._id}
                  style={{
                    padding: '16px 24px',
                    borderBottom: '1px solid rgba(255,255,255,0.03)',
                    background: n.isRead ? 'transparent' : 'rgba(59,130,246,0.04)',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.04)'}
                  onMouseLeave={(e) => (e.currentTarget as HTMLDivElement).style.background = n.isRead ? 'transparent' : 'rgba(59,130,246,0.04)'}
                  onClick={() => {
                    notificationsApi.markRead(n._id).then(() => refetch());
                    if (n.link) navigate(n.link);
                    setShowNotifications(false);
                  }}
                >
                  <div style={{ fontSize: 14, color: 'var(--text-primary)', marginBottom: 6, lineHeight: 1.4 }}>
                    {!n.isRead && (
                      <span style={{ display: 'inline-block', width: 6, height: 6, background: 'var(--accent)', borderRadius: '50%', marginRight: 8, verticalAlign: 'middle', marginTop: -2 }} />
                    )}
                    {n.message}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                  </div>
                </div>
              ))
            )}
          </div>
          
          {/* Footer */}
          <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <button
              onClick={() => { navigate('/notifications'); setShowNotifications(false); }}
              className="btn btn-secondary"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              View All Activity
            </button>
          </div>
        </div>
      )}

      {/* Click outside to close notifications */}
      {showNotifications && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 39 }}
          onClick={() => setShowNotifications(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
