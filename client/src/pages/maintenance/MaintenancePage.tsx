import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Wrench, CheckCircle, XCircle, User } from 'lucide-react';
import showToast from '../../lib/toast';
import { maintenanceApi, assetsApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { format } from 'date-fns';

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const MaintenancePage: React.FC = () => {
  const { canManageAssets } = useAuth();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [showRaiseModal, setShowRaiseModal] = useState(false);
  const [raiseForm, setRaiseForm] = useState({ assetId: '', issueDescription: '', priority: 'Medium' });
  const [photo, setPhoto] = useState<File | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [techName, setTechName] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const { data } = useQuery({
    queryKey: ['maintenance', page, statusFilter],
    queryFn: () => maintenanceApi.getAll({ page, limit: 20, status: statusFilter || undefined }),
    placeholderData: (prev) => prev,
  });

  const { data: detailData } = useQuery({
    queryKey: ['maintenance-detail', detailId],
    queryFn: () => maintenanceApi.getById(detailId!),
    enabled: !!detailId,
  });

  const { data: assetsData } = useQuery({
    queryKey: ['assets-for-maintenance'],
    queryFn: () => assetsApi.getAll({ limit: 100 }),
    enabled: showRaiseModal,
  });

  const requests = data?.requests || [];
  const pages = data?.pages || 1;
  const assets = assetsData?.assets || [];
  const detail = detailData?.request;

  const raiseMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('assetId', raiseForm.assetId);
      fd.append('issueDescription', raiseForm.issueDescription);
      fd.append('priority', raiseForm.priority);
      if (photo) fd.append('photo', photo);
      return maintenanceApi.raise(fd);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['maintenance'] }); showToast.success('Maintenance request raised'); setShowRaiseModal(false); },
    onError: (err: any) => showToast.error(err.response?.data?.message || 'Failed'),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => maintenanceApi.approve(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['maintenance'] }); qc.invalidateQueries({ queryKey: ['maintenance-detail'] }); qc.invalidateQueries({ queryKey: ['assets'] }); showToast.success('Request approved — asset set to Under Maintenance'); },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => maintenanceApi.reject(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['maintenance'] }); showToast.success('Request rejected'); },
  });

  const assignMutation = useMutation({
    mutationFn: (id: string) => maintenanceApi.assignTechnician(id, techName),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['maintenance'] }); qc.invalidateQueries({ queryKey: ['maintenance-detail'] }); showToast.success('Technician assigned'); setTechName(''); },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => maintenanceApi.updateStatus(id, status, status === 'Resolved' ? resolutionNotes : undefined),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['maintenance'] }); qc.invalidateQueries({ queryKey: ['maintenance-detail'] }); qc.invalidateQueries({ queryKey: ['assets'] }); showToast.success('Status updated'); setResolutionNotes(''); },
  });

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Maintenance Management</h1>
          <p className="page-subtitle">Track and manage asset maintenance requests</p>
        </div>
        <button onClick={() => { setShowRaiseModal(true); setRaiseForm({ assetId: '', issueDescription: '', priority: 'Medium' }); setPhoto(null); }} className="btn btn-primary">
          <Plus size={14} /> Raise Request
        </button>
      </div>

      {/* Status filters */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {['', 'Pending', 'Approved', 'TechnicianAssigned', 'InProgress', 'Resolved', 'Rejected'].map((s) => (
          <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Asset</th>
              <th>Issue</th>
              <th>Priority</th>
              <th>Raised By</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r: any) => (
              <tr key={r._id} style={{ cursor: 'pointer' }} onClick={() => setDetailId(r._id)}>
                <td>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{r.asset?.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'monospace' }}>{r.asset?.assetTag}</div>
                </td>
                <td style={{ fontSize: 13, maxWidth: 200 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.issueDescription}</div>
                </td>
                <td><StatusBadge status={r.priority} /></td>
                <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{r.raisedBy?.name}</td>
                <td><StatusBadge status={r.status} /></td>
                <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{format(new Date(r.createdAt), 'MMM d, yyyy')}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  {canManageAssets && r.status === 'Pending' && (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button onClick={() => approveMutation.mutate(r._id)} className="btn btn-success btn-sm" disabled={approveMutation.isPending}>
                        <CheckCircle size={12} /> Approve
                      </button>
                      <button onClick={() => { const reason = prompt('Rejection reason:'); if (reason !== null) rejectMutation.mutate({ id: r._id, reason }); }} className="btn btn-danger btn-sm">
                        <XCircle size={12} /> Reject
                      </button>
                    </div>
                  )}
                  {canManageAssets && r.status === 'Approved' && (
                    <button onClick={() => { const name = prompt('Technician name:'); if (name) { setTechName(name); assignMutation.mutate(r._id); } }} className="btn btn-amber btn-sm">
                      <User size={12} /> Assign Tech
                    </button>
                  )}
                  {canManageAssets && r.status === 'TechnicianAssigned' && (
                    <button onClick={() => statusMutation.mutate({ id: r._id, status: 'InProgress' })} className="btn btn-secondary btn-sm">
                      Mark In Progress
                    </button>
                  )}
                  {canManageAssets && r.status === 'InProgress' && (
                    <button onClick={() => { const notes = prompt('Resolution notes:'); if (notes !== null) { setResolutionNotes(notes); statusMutation.mutate({ id: r._id, status: 'Resolved' }); } }} className="btn btn-success btn-sm">
                      <CheckCircle size={12} /> Resolve
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {requests.length === 0 && <div className="empty-state"><Wrench size={32} className="empty-state-icon" /><p>No maintenance requests</p></div>}
      </div>
      <Pagination page={page} pages={pages} onPageChange={setPage} />

      {/* Raise Request Modal */}
      <Modal
        isOpen={showRaiseModal}
        onClose={() => setShowRaiseModal(false)}
        title="Raise Maintenance Request"
        footer={
          <>
            <button onClick={() => setShowRaiseModal(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={() => raiseMutation.mutate()} className="btn btn-primary" disabled={raiseMutation.isPending || !raiseForm.assetId || !raiseForm.issueDescription}>
              {raiseMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Asset *</label>
            <select value={raiseForm.assetId} onChange={(e) => setRaiseForm({ ...raiseForm, assetId: e.target.value })} className="form-input">
              <option value="">— Select Asset —</option>
              {assets.map((a: any) => <option key={a._id} value={a._id}>{a.assetTag} — {a.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Issue Description *</label>
            <textarea value={raiseForm.issueDescription} onChange={(e) => setRaiseForm({ ...raiseForm, issueDescription: e.target.value })} className="form-input" placeholder="Describe the issue in detail..." rows={4} />
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select value={raiseForm.priority} onChange={(e) => setRaiseForm({ ...raiseForm, priority: e.target.value })} className="form-input">
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Photo (optional)</label>
            <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} className="form-input" style={{ padding: '6px 10px' }} />
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={!!detailId}
        onClose={() => setDetailId(null)}
        title="Maintenance Request Detail"
        size="lg"
      >
        {detail ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <StatusBadge status={detail.status} />
              <StatusBadge status={detail.priority} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
              <div><span style={{ color: 'var(--text-muted)' }}>Asset:</span> <strong>{detail.asset?.name}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Tag:</span> <span style={{ fontFamily: 'monospace', color: 'var(--accent)' }}>{detail.asset?.assetTag}</span></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Raised by:</span> {detail.raisedBy?.name}</div>
              <div><span style={{ color: 'var(--text-muted)' }}>Date:</span> {format(new Date(detail.createdAt), 'MMM d, yyyy')}</div>
              {detail.technicianAssigned && <div style={{ gridColumn: '1 / -1' }}><span style={{ color: 'var(--text-muted)' }}>Technician:</span> {detail.technicianAssigned}</div>}
              {detail.rejectionReason && <div style={{ gridColumn: '1 / -1', color: '#ef4444' }}><span style={{ color: 'var(--text-muted)' }}>Rejection reason:</span> {detail.rejectionReason}</div>}
              {detail.resolutionNotes && <div style={{ gridColumn: '1 / -1', color: '#10b981' }}><span style={{ color: 'var(--text-muted)' }}>Resolution:</span> {detail.resolutionNotes}</div>}
            </div>
            <div style={{ padding: 12, background: 'var(--bg-primary)', borderRadius: 8, fontSize: 13 }}>
              <div style={{ color: 'var(--text-muted)', marginBottom: 4, fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>Issue Description</div>
              {detail.issueDescription}
            </div>
            {detail.photo && <img src={detail.photo} alt="Issue photo" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 8 }} />}
          </div>
        ) : <div className="spinner" style={{ margin: '0 auto' }} />}
      </Modal>
    </div>
  );
};

export default MaintenancePage;
