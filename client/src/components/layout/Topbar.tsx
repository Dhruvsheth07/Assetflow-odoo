import React, { useState } from 'react';
import { Bell, Search, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../ui/StatusBadge';
import { formatDistanceToNow } from 'date-fns';

const Topbar: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);

  const { data, refetch } = useQuery({
    queryKey: ['notifications', 'recent'],
    queryFn: () => notificationsApi.getAll({ limit: 8 }),
    refetchInterval: 30000, // poll every 30s
  });

  const unreadCount = data?.unreadCount || 0;
  const notifications = data?.notifications || [];

  const handleMarkAllRead = async () => {
    await notificationsApi.markAllRead();
    refetch();
  };

  const initials = user?.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="topbar">
      {/* Left: Breadcrumb area */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Welcome back,</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{user?.name}</span>
      </div>

      {/* Right: actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Notification bell */}
        <div style={{ position: 'relative' }}>
          <button
            className="btn btn-secondary btn-icon"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                background: '#ef4444', color: 'white',
                fontSize: 10, fontWeight: 700,
                borderRadius: 9999, minWidth: 18, height: 18,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 4px',
              }}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown */}
          {showNotifications && (
            <div style={{
              position: 'absolute', right: 0, top: '100%', marginTop: 8,
              width: 360, background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 12, boxShadow: '0 16px 48px rgba(0,0,0,0.4)',
              zIndex: 100, overflow: 'hidden',
            }}>
              <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)' }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>Notifications</span>
                <button
                  onClick={handleMarkAllRead}
                  style={{ fontSize: 12, color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Mark all read
                </button>
              </div>
              <div style={{ maxHeight: 360, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No notifications
                  </div>
                ) : (
                  notifications.map((n: any) => (
                    <div
                      key={n._id}
                      style={{
                        padding: '10px 16px',
                        borderBottom: '1px solid var(--border-light)',
                        background: n.isRead ? 'transparent' : 'rgba(59,130,246,0.04)',
                        cursor: 'pointer',
                      }}
                      onClick={() => {
                        notificationsApi.markRead(n._id).then(() => refetch());
                        if (n.link) navigate(n.link);
                        setShowNotifications(false);
                      }}
                    >
                      <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 2 }}>
                        {!n.isRead && (
                          <span style={{ display: 'inline-block', width: 6, height: 6, background: 'var(--accent)', borderRadius: '50%', marginRight: 6, verticalAlign: 'middle' }} />
                        )}
                        {n.message}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border-light)' }}>
                <button
                  onClick={() => { navigate('/notifications'); setShowNotifications(false); }}
                  style={{ fontSize: 12, color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'center' }}
                >
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Role badge */}
        <StatusBadge status={user?.role || 'Employee'} />

        {/* Avatar */}
        <div className="avatar">{initials}</div>
      </div>

      {/* Click outside to close */}
      {showNotifications && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 99 }}
          onClick={() => setShowNotifications(false)}
        />
      )}
    </div>
  );
};

export default Topbar;
