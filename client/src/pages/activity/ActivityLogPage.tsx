import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, ActivitySquare } from 'lucide-react';
import { activityLogsApi } from '../../api/services';
import Pagination from '../../components/ui/Pagination';
import { format } from 'date-fns';

const ActivityLogPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');

  const { data } = useQuery({
    queryKey: ['activity-logs', page, action, entityType],
    queryFn: () => activityLogsApi.getAll({ page, limit: 30, action: action || undefined, entityType: entityType || undefined }),
    placeholderData: (prev) => prev,
  });

  const logs = data?.logs || [];
  const pages = data?.pages || 1;

  const ENTITY_TYPES = ['', 'Asset', 'Allocation', 'TransferRequest', 'Booking', 'MaintenanceRequest', 'AuditCycle', 'User', 'Department', 'AssetCategory'];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Logs</h1>
          <p className="page-subtitle">Full audit trail — who did what, when</p>
        </div>
      </div>

      <div className="filters-bar">
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} placeholder="Filter by action..." className="form-input" style={{ paddingLeft: 32 }} />
        </div>
        <select value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }} className="form-input" style={{ width: 180 }}>
          {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t || 'All Types'}</option>)}
        </select>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Action</th>
              <th>Entity Type</th>
              <th>Details</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log: any) => (
              <tr key={log._id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
                      {log.user?.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{log.user?.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{log.user?.role}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--accent)', background: 'rgba(59,130,246,0.1)', padding: '2px 6px', borderRadius: 4 }}>
                    {log.action}
                  </span>
                </td>
                <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{log.entityType}</td>
                <td style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {log.details || '—'}
                </td>
                <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {format(new Date(log.createdAt), 'MMM d, yyyy HH:mm')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 && (
          <div className="empty-state">
            <ActivitySquare size={32} className="empty-state-icon" />
            <p>No activity logs found</p>
          </div>
        )}
      </div>
      <Pagination page={page} pages={pages} onPageChange={setPage} />
    </div>
  );
};

export default ActivityLogPage;
