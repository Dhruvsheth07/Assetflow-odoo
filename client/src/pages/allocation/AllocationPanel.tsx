import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, AlertTriangle, ArrowRightLeft } from 'lucide-react';
import showToast from '../../lib/toast';
import { allocationsApi, assetsApi, usersApi, transfersApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { format } from 'date-fns';

const AllocationPanel: React.FC = () => {
  const { canManageAssets } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'allocations' | 'transfers'>('allocations');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  // Allocate modal state
  const [showAllocModal, setShowAllocModal] = useState(false);
  const [allocForm, setAllocForm] = useState({ assetId: '', userId: '', expectedReturnDate: '', notes: '' });
  const [conflictInfo, setConflictInfo] = useState<any>(null);

  // Return modal
  const [returnModal, setReturnModal] = useState<any>(null);
  const [returnForm, setReturnForm] = useState({ condition: 'Good', notes: '' });

  // Transfer modal
  const [transferModal, setTransferModal] = useState<any>(null);
  const [transferForm, setTransferForm] = useState({ toHolder: '', reason: '' });

  const { data: allocData } = useQuery({
    queryKey: ['allocations', page, statusFilter],
    queryFn: () => allocationsApi.getAll({ page, limit: 20, status: statusFilter || undefined }),
    placeholderData: (prev) => prev,
  });

  const { data: transferData } = useQuery({
    queryKey: ['transfers'],
    queryFn: () => transfersApi.getAll(),
  });

  const { data: assetsData } = useQuery({
    queryKey: ['assets-available'],
    queryFn: () => assetsApi.getAll({ limit: 100 }),
    enabled: showAllocModal,
  });

  const { data: usersData } = useQuery({
    queryKey: ['users-active'],
    queryFn: () => usersApi.getAll({ status: 'Active', limit: 100 }),
    enabled: showAllocModal || !!transferModal,
  });

  const allocations = allocData?.allocations || [];
  const pages = allocData?.pages || 1;
  const transfers = transferData?.transfers || [];
  const availableAssets = assetsData?.assets?.filter((a: any) => !['Lost', 'Retired', 'Disposed'].includes(a.status)) || [];
  const users = usersData?.users || [];

  const allocateMutation = useMutation({
    mutationFn: () => allocationsApi.allocate({
      assetId: allocForm.assetId,
      allocateTo: allocForm.userId,
      expectedReturnDate: allocForm.expectedReturnDate || undefined,
      conditionNotes: allocForm.notes,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['allocations'] });
      qc.invalidateQueries({ queryKey: ['assets'] });
      showToast.success('Asset allocated successfully!');
      setShowAllocModal(false);
      setConflictInfo(null);
    },
    onError: (err: any) => {
      const resp = err.response?.data;
      if (err.response?.status === 409 && resp?.canRequestTransfer) {
        // CONFLICT — show the block message
        setConflictInfo(resp);
      } else {
        showToast.error(resp?.message || 'Allocation failed');
      }
    },
  });

  const returnMutation = useMutation({
    mutationFn: () => allocationsApi.returnAsset(returnModal._id, {
      conditionOnReturn: returnForm.condition,
      conditionNotes: returnForm.notes,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['allocations'] });
      qc.invalidateQueries({ queryKey: ['assets'] });
      showToast.success('Asset returned successfully');
      setReturnModal(null);
    },
    onError: (err: any) => showToast.error(err.response?.data?.message || 'Return failed'),
  });

  const transferMutation = useMutation({
    mutationFn: () => transfersApi.create({
      assetId: conflictInfo ? conflictInfo.currentHolder ? allocForm.assetId : undefined : transferModal?.asset?._id,
      toHolder: conflictInfo ? allocForm.userId : transferForm.toHolder,
      reason: transferForm.reason,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transfers'] });
      showToast.success('Transfer request submitted');
      setConflictInfo(null);
      setTransferModal(null);
      setShowAllocModal(false);
    },
    onError: (err: any) => showToast.error(err.response?.data?.message || 'Transfer request failed'),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => transfersApi.approve(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['transfers'] }); qc.invalidateQueries({ queryKey: ['allocations'] }); showToast.success('Transfer approved'); },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => transfersApi.reject(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['transfers'] }); showToast.success('Transfer rejected'); },
  });

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Allocations & Transfers</h1>
          <p className="page-subtitle">Manage asset assignments and transfer requests</p>
        </div>
        {canManageAssets && (
          <button onClick={() => { setShowAllocModal(true); setConflictInfo(null); setAllocForm({ assetId: '', userId: '', expectedReturnDate: '', notes: '' }); }} className="btn btn-primary">
            <Plus size={14} /> Allocate Asset
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs">
        {['allocations', 'transfers'].map((t) => (
          <button key={t} className="tab" style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textTransform: 'capitalize', borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent', color: tab === t ? 'var(--accent)' : 'var(--text-muted)', padding: '10px 20px' }} onClick={() => setTab(t as any)}>
            {t} {t === 'transfers' && transfers.filter((tr: any) => tr.status === 'Requested').length > 0 && `(${transfers.filter((tr: any) => tr.status === 'Requested').length} pending)`}
          </button>
        ))}
      </div>

      {tab === 'allocations' && (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {['', 'Active', 'Overdue', 'Returned'].map((s) => (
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
                  <th>Allocated To</th>
                  <th>Allocated By</th>
                  <th>Date</th>
                  <th>Expected Return</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {allocations.map((a: any) => (
                  <tr key={a._id} style={{ background: a.status === 'Overdue' ? 'rgba(239,68,68,0.04)' : undefined }}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.asset?.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'monospace' }}>{a.asset?.assetTag}</div>
                    </td>
                    <td>{a.allocatedTo?.name}<br /><span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.allocatedTo?.email}</span></td>
                    <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{a.allocatedBy?.name}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{format(new Date(a.allocatedDate), 'MMM d, yyyy')}</td>
                    <td style={{ fontSize: 12, color: a.status === 'Overdue' ? '#ef4444' : 'var(--text-secondary)', fontWeight: a.status === 'Overdue' ? 600 : 400 }}>
                      {a.expectedReturnDate ? format(new Date(a.expectedReturnDate), 'MMM d, yyyy') : '—'}
                    </td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      {a.status !== 'Returned' && (
                        <button onClick={() => { setReturnModal(a); setReturnForm({ condition: 'Good', notes: '' }); }} className="btn btn-secondary btn-sm">
                          Return
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {allocations.length === 0 && <div className="empty-state"><p>No allocations found</p></div>}
          </div>
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        </>
      )}

      {tab === 'transfers' && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Asset</th>
                <th>From</th>
                <th>To</th>
                <th>Requested By</th>
                <th>Reason</th>
                <th>Status</th>
                {canManageAssets && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {transfers.map((t: any) => (
                <tr key={t._id}>
                  <td style={{ fontWeight: 500 }}>{t.asset?.name}<br /><span style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'monospace' }}>{t.asset?.assetTag}</span></td>
                  <td style={{ fontSize: 13 }}>{t.fromHolder?.name}</td>
                  <td style={{ fontSize: 13 }}>{t.toHolder?.name}</td>
                  <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{t.requestedBy?.name}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.reason || '—'}</td>
                  <td><StatusBadge status={t.status} /></td>
                  {canManageAssets && (
                    <td>
                      {t.status === 'Requested' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => approveMutation.mutate(t._id)} className="btn btn-success btn-sm">Approve</button>
                          <button onClick={() => { const reason = prompt('Rejection reason:'); if (reason !== null) rejectMutation.mutate({ id: t._id, reason }); }} className="btn btn-danger btn-sm">Reject</button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {transfers.length === 0 && <div className="empty-state"><p>No transfer requests</p></div>}
        </div>
      )}

      {/* Allocate Modal */}
      <Modal
        isOpen={showAllocModal}
        onClose={() => { setShowAllocModal(false); setConflictInfo(null); }}
        title="Allocate Asset"
        size="md"
        footer={
          !conflictInfo ? (
            <>
              <button onClick={() => setShowAllocModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={() => allocateMutation.mutate()} className="btn btn-primary" disabled={allocateMutation.isPending || !allocForm.assetId || !allocForm.userId}>
                {allocateMutation.isPending ? 'Allocating...' : 'Allocate'}
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setConflictInfo(null)} className="btn btn-secondary">Back</button>
              <button onClick={() => transferMutation.mutate()} className="btn btn-amber" disabled={transferMutation.isPending}>
                <ArrowRightLeft size={14} />
                {transferMutation.isPending ? 'Requesting...' : 'Request Transfer'}
              </button>
            </>
          )
        }
      >
        {conflictInfo ? (
          <div>
            <div className="conflict-box" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <AlertTriangle size={16} style={{ color: '#ef4444', flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: '#ef4444', marginBottom: 4 }}>Allocation Blocked</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{conflictInfo.message}</div>
                </div>
              </div>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              You can request a transfer to move this asset to the intended user.
            </div>
            <div className="form-group">
              <label className="form-label">Transfer Reason (optional)</label>
              <textarea value={transferForm.reason} onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })} className="form-input" placeholder="Why is this transfer needed?" />
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Asset *</label>
              <select value={allocForm.assetId} onChange={(e) => setAllocForm({ ...allocForm, assetId: e.target.value })} className="form-input">
                <option value="">— Select Asset —</option>
                {availableAssets.map((a: any) => (
                  <option key={a._id} value={a._id}>{a.assetTag} — {a.name} ({a.status})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Allocate To (Employee) *</label>
              <select value={allocForm.userId} onChange={(e) => setAllocForm({ ...allocForm, userId: e.target.value })} className="form-input">
                <option value="">— Select Employee —</option>
                {users.map((u: any) => (
                  <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Expected Return Date</label>
              <input type="date" value={allocForm.expectedReturnDate} onChange={(e) => setAllocForm({ ...allocForm, expectedReturnDate: e.target.value })} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Condition Notes</label>
              <textarea value={allocForm.notes} onChange={(e) => setAllocForm({ ...allocForm, notes: e.target.value })} className="form-input" placeholder="e.g. Allocated in new condition" />
            </div>
          </div>
        )}
      </Modal>

      {/* Return Modal */}
      <Modal
        isOpen={!!returnModal}
        onClose={() => setReturnModal(null)}
        title="Return Asset"
        footer={
          <>
            <button onClick={() => setReturnModal(null)} className="btn btn-secondary">Cancel</button>
            <button onClick={() => returnMutation.mutate()} className="btn btn-success" disabled={returnMutation.isPending}>
              {returnMutation.isPending ? 'Processing...' : 'Confirm Return'}
            </button>
          </>
        }
      >
        <div style={{ marginBottom: 14, padding: '10px 14px', background: 'var(--bg-primary)', borderRadius: 8, fontSize: 13 }}>
          <strong>{returnModal?.asset?.name}</strong> — {returnModal?.allocatedTo?.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Condition on Return</label>
            <select value={returnForm.condition} onChange={(e) => setReturnForm({ ...returnForm, condition: e.target.value })} className="form-input">
              {['New', 'Good', 'Fair', 'Poor'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea value={returnForm.notes} onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })} className="form-input" placeholder="Any damage, missing items, etc." />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AllocationPanel;
