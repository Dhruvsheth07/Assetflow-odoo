import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Shield } from 'lucide-react';
import showToast from '../../lib/toast';
import { usersApi, departmentsApi } from '../../api/services';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';

const ROLES = ['Employee', 'DepartmentHead', 'AssetManager', 'Admin'] as const;

const EmployeeDirectoryTab: React.FC = () => {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [roleModal, setRoleModal] = useState<any>(null);
  const [newRole, setNewRole] = useState('');

  const { data } = useQuery({
    queryKey: ['users', 'directory', search, roleFilter, deptFilter],
    queryFn: () => usersApi.getAll({ search: search || undefined, role: roleFilter || undefined, department: deptFilter || undefined, limit: 50 }),
  });

  const { data: deptData } = useQuery({ queryKey: ['departments'], queryFn: () => departmentsApi.getAll() });

  const users = data?.users || [];
  const departments = deptData?.departments || [];

  const roleUpdateMutation = useMutation({
    mutationFn: () => usersApi.updateRole(roleModal._id, newRole),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      showToast.success(`Role updated to ${newRole}`);
      setRoleModal(null);
    },
    onError: (err: any) => showToast.error(err.response?.data?.message || 'Failed to update role'),
  });

  return (
    <div>
      {/* Filters */}
      <div className="filters-bar" style={{ marginBottom: 16 }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="form-input"
            style={{ paddingLeft: 32 }}
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="form-input" style={{ width: 160 }}>
          <option value="">All Roles</option>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="form-input" style={{ width: 180 }}>
          <option value="">All Departments</option>
          {departments.map((d: any) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Role</th>
              <th>Status</th>
              <th>Change Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u: any) => (
              <tr key={u._id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
                      {u.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <span style={{ fontWeight: 500 }}>{u.name}</span>
                  </div>
                </td>
                <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{u.email}</td>
                <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{u.department?.name || '—'}</td>
                <td><StatusBadge status={u.role} /></td>
                <td><StatusBadge status={u.status} /></td>
                <td>
                  <button
                    onClick={() => { setRoleModal(u); setNewRole(u.role); }}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <Shield size={11} /> Promote
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <div className="empty-state"><p>No employees found</p></div>}
      </div>

      {/* Role change modal */}
      <Modal
        isOpen={!!roleModal}
        onClose={() => setRoleModal(null)}
        title="Update Employee Role"
        footer={
          <>
            <button onClick={() => setRoleModal(null)} className="btn btn-secondary">Cancel</button>
            <button
              onClick={() => roleUpdateMutation.mutate()}
              className="btn btn-primary"
              disabled={roleUpdateMutation.isPending || newRole === roleModal?.role}
            >
              {roleUpdateMutation.isPending ? 'Saving...' : 'Update Role'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px', background: 'var(--bg-primary)', borderRadius: 8 }}>
            <div className="avatar">{roleModal?.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}</div>
            <div>
              <div style={{ fontWeight: 600 }}>{roleModal?.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{roleModal?.email}</div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">New Role</label>
            <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="form-input">
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '8px 12px', background: 'rgba(245,158,11,0.08)', borderRadius: 8, border: '1px solid rgba(245,158,11,0.2)' }}>
            ⚠️ This action will take effect immediately. The user will be notified of their new role.
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EmployeeDirectoryTab;
