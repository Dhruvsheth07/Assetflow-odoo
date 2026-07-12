import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Building2 } from 'lucide-react';
import showToast from '../../lib/toast';
import { departmentsApi, usersApi } from '../../api/services';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';

const DepartmentTab: React.FC = () => {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: '', headId: '', parentId: '', status: 'Active' });

  const { data } = useQuery({ queryKey: ['departments'], queryFn: () => departmentsApi.getAll() });
  const { data: usersData } = useQuery({
    queryKey: ['users', 'eligible-heads'],
    queryFn: () => usersApi.getAll({ role: 'DepartmentHead' }),
  });

  const departments = data?.departments || [];
  const eligibleHeads = usersData?.users || [];

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: any = { name: form.name, status: form.status };
      if (form.headId) payload.head = form.headId;
      if (form.parentId) payload.parentDepartment = form.parentId;
      if (editing) return departmentsApi.update(editing._id, payload);
      return departmentsApi.create(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] });
      showToast.success(editing ? 'Department updated' : 'Department created');
      setShowModal(false);
    },
    onError: (err: any) => showToast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => departmentsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] });
      showToast.success('Department deleted');
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', headId: '', parentId: '', status: 'Active' });
    setShowModal(true);
  };

  const openEdit = (dept: any) => {
    setEditing(dept);
    setForm({
      name: dept.name,
      headId: dept.head?._id || '',
      parentId: dept.parentDepartment?._id || '',
      status: dept.status,
    });
    setShowModal(true);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{departments.length} departments</span>
        <button onClick={openCreate} className="btn btn-primary btn-sm">
          <Plus size={13} /> Add Department
        </button>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Department Head</th>
              <th>Parent</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((dept: any) => (
              <tr key={dept._id}>
                <td style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building2 size={14} style={{ color: 'var(--text-muted)' }} />
                  <span style={{ fontWeight: 500 }}>{dept.name}</span>
                </td>
                <td>{dept.head?.name || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                <td>{dept.parentDepartment?.name || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                <td><StatusBadge status={dept.status} /></td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => openEdit(dept)} className="btn btn-secondary btn-sm btn-icon">
                      <Pencil size={12} />
                    </button>
                    <button
                      onClick={() => { if (confirm(`Delete "${dept.name}"?`)) deleteMutation.mutate(dept._id); }}
                      className="btn btn-danger btn-sm btn-icon"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {departments.length === 0 && (
          <div className="empty-state"><p>No departments yet</p></div>
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Edit Department' : 'Add Department'}
        footer={
          <>
            <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={() => saveMutation.mutate()} className="btn btn-primary" disabled={saveMutation.isPending || !form.name}>
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Department name *</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="form-input" placeholder="e.g. Engineering" />
          </div>
          <div className="form-group">
            <label className="form-label">Department Head</label>
            <select value={form.headId} onChange={(e) => setForm({ ...form, headId: e.target.value })} className="form-input">
              <option value="">— None —</option>
              {eligibleHeads.map((u: any) => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Parent Department</label>
            <select value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })} className="form-input">
              <option value="">— None (Top Level) —</option>
              {departments.filter((d: any) => d._id !== editing?._id).map((d: any) => (
                <option key={d._id} value={d._id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="form-input">
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DepartmentTab;
