import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, ClipboardList, CheckCircle, AlertTriangle } from 'lucide-react';
import showToast from '../../lib/toast';
import { auditsApi, departmentsApi, usersApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { format } from 'date-fns';

const AuditPage: React.FC = () => {
  const { canManageAssets } = useAuth();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedCycle, setSelectedCycle] = useState<string | null>(null);
  const [showDiscrepancy, setShowDiscrepancy] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({ scope: 'Department', scopeValue: '', scopeRef: '', startDate: '', endDate: '', auditorIds: [] as string[] });

  const { data } = useQuery({ queryKey: ['audits'], queryFn: () => auditsApi.getAll() });
  const { data: cycleData } = useQuery({ queryKey: ['audit-cycle', selectedCycle], queryFn: () => auditsApi.getById(selectedCycle!), enabled: !!selectedCycle });
  const { data: discrepancyData } = useQuery({ queryKey: ['discrepancies', showDiscrepancy], queryFn: () => auditsApi.getDiscrepancies(showDiscrepancy!), enabled: !!showDiscrepancy });
  const { data: deptData } = useQuery({ queryKey: ['departments'], queryFn: () => departmentsApi.getAll(), enabled: showCreate });
  const { data: usersData } = useQuery({ queryKey: ['users-for-audit'], queryFn: () => usersApi.getAll({ limit: 100 }), enabled: showCreate });

  const cycles = data?.cycles || [];
  const cycle = cycleData?.cycle;
  const items = cycleData?.items || [];
  const discrepancies = discrepancyData?.discrepancies || [];
  const departments = deptData?.departments || [];
  const users = usersData?.users || [];

  const createMutation = useMutation({
    mutationFn: () => auditsApi.create({ ...createForm, scopeRef: createForm.scope === 'Department' ? createForm.scopeRef : undefined }),
    onSuccess: (data) => { qc.invalidateQueries({ queryKey: ['audits'] }); showToast.success(`Audit cycle created with ${data.assetCount} assets`); setShowCreate(false); },
    onError: (err: any) => showToast.error(err.response?.data?.message || 'Failed'),
  });

  const markItemMutation = useMutation({
    mutationFn: ({ itemId, result, notes }: { itemId: string; result: string; notes: string }) =>
      auditsApi.markItem(itemId, { result, notes }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['audit-cycle'] }); showToast.success('Item marked'); },
  });

  const closeMutation = useMutation({
    mutationFn: (id: string) => auditsApi.close(id),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['audits'] });
      qc.invalidateQueries({ queryKey: ['audit-cycle'] });
      showToast.success(`Audit closed. ${data.summary.missingCount} missing, ${data.summary.damagedCount} damaged.`);
    },
  });

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Asset Audits</h1>
          <p className="page-subtitle">Create and manage asset audit cycles</p>
        </div>
        {canManageAssets && (
          <button onClick={() => setShowCreate(true)} className="btn btn-primary">
            <Plus size={14} /> New Audit Cycle
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedCycle ? '1fr 2fr' : '1fr', gap: 16 }}>
        {/* Cycle list */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-light)', fontWeight: 600, fontSize: 13 }}>
            Audit Cycles ({cycles.length})
          </div>
          <div style={{ maxHeight: 600, overflowY: 'auto' }}>
            {cycles.length === 0 ? (
              <div className="empty-state" style={{ padding: 32 }}><ClipboardList size={28} className="empty-state-icon" /><p>No audit cycles yet</p></div>
            ) : (
              cycles.map((c: any) => (
                <div
                  key={c._id}
                  onClick={() => setSelectedCycle(c._id)}
                  style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-light)', cursor: 'pointer', background: selectedCycle === c._id ? 'rgba(59,130,246,0.08)' : 'transparent', transition: 'background 0.15s' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{c.scope}: {c.scopeValue}</div>
                    <StatusBadge status={c.status} />
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {format(new Date(c.startDate), 'MMM d')} – {format(new Date(c.endDate), 'MMM d, yyyy')}
                    · {c.auditors?.length || 0} auditor(s)
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    {c.status === 'Open' && canManageAssets && (
                      <button onClick={(e) => { e.stopPropagation(); if (confirm('Close this audit cycle? Asset statuses will be updated.')) closeMutation.mutate(c._id); }}
                        className="btn btn-danger btn-sm">Close Cycle</button>
                    )}
                    <button onClick={(e) => { e.stopPropagation(); setShowDiscrepancy(c._id); }} className="btn btn-secondary btn-sm">
                      <AlertTriangle size={11} /> Discrepancies
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Audit session - items */}
        {selectedCycle && cycle && (
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{cycle.scope}: {cycle.scopeValue}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{items.length} assets to audit</div>
              </div>
              <StatusBadge status={cycle.status} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 500, overflowY: 'auto' }}>
              {items.map((item: any) => (
                <div key={item._id} style={{ padding: '10px 14px', background: 'var(--bg-primary)', borderRadius: 8, border: `1px solid ${item.result === 'Missing' ? 'rgba(239,68,68,0.3)' : item.result === 'Damaged' ? 'rgba(245,158,11,0.3)' : item.result === 'Verified' ? 'rgba(16,185,129,0.3)' : 'var(--border-light)'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 13 }}>{item.asset?.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'monospace' }}>{item.asset?.assetTag} · {item.asset?.location}</div>
                    </div>
                    {item.result ? <StatusBadge status={item.result} /> : (
                      cycle.status === 'Open' && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          {['Verified', 'Missing', 'Damaged'].map((r) => (
                            <button key={r} onClick={() => markItemMutation.mutate({ itemId: item._id, result: r, notes: '' })}
                              className={`btn btn-sm ${r === 'Verified' ? 'btn-success' : r === 'Missing' ? 'btn-danger' : 'btn-amber'}`}>
                              {r}
                            </button>
                          ))}
                        </div>
                      )
                    )}
                  </div>
                  {item.verifiedBy && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                      Marked by {item.verifiedBy?.name} · {format(new Date(item.verifiedAt), 'MMM d, HH:mm')}
                    </div>
                  )}
                </div>
              ))}
              {items.length === 0 && <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, padding: 24 }}>No assets in this audit scope</div>}
            </div>
          </div>
        )}
      </div>

      {/* Discrepancy Modal */}
      <Modal isOpen={!!showDiscrepancy} onClose={() => setShowDiscrepancy(null)} title="Discrepancy Report" size="lg">
        {discrepancies.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
            <CheckCircle size={32} style={{ color: '#10b981', marginBottom: 8 }} />
            <p>No discrepancies found — all assets verified!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {discrepancies.map((d: any) => (
              <div key={d._id} style={{ padding: '10px 14px', background: 'var(--bg-primary)', borderRadius: 8, display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{d.asset?.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.asset?.assetTag} · {d.asset?.location}</div>
                  {d.notes && <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{d.notes}</div>}
                </div>
                <StatusBadge status={d.result} />
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Create Audit Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Audit Cycle" size="lg"
        footer={
          <>
            <button onClick={() => setShowCreate(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={() => createMutation.mutate()} className="btn btn-primary" disabled={createMutation.isPending || !createForm.scopeValue || !createForm.startDate || !createForm.endDate}>
              {createMutation.isPending ? 'Creating...' : 'Create Audit'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Scope Type</label>
              <select value={createForm.scope} onChange={(e) => setCreateForm({ ...createForm, scope: e.target.value, scopeValue: '', scopeRef: '' })} className="form-input">
                <option value="Department">Department</option>
                <option value="Location">Location</option>
              </select>
            </div>
            {createForm.scope === 'Department' ? (
              <div className="form-group">
                <label className="form-label">Department *</label>
                <select value={createForm.scopeRef} onChange={(e) => { const d = departments.find((d: any) => d._id === e.target.value); setCreateForm({ ...createForm, scopeRef: e.target.value, scopeValue: d?.name || '' }); }} className="form-input">
                  <option value="">— Select —</option>
                  {departments.map((d: any) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Location *</label>
                <input value={createForm.scopeValue} onChange={(e) => setCreateForm({ ...createForm, scopeValue: e.target.value })} className="form-input" placeholder="e.g. 3rd Floor" />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input type="date" value={createForm.startDate} onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">End Date *</label>
              <input type="date" value={createForm.endDate} onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })} className="form-input" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Assign Auditors</label>
            <select multiple value={createForm.auditorIds} onChange={(e) => setCreateForm({ ...createForm, auditorIds: Array.from(e.target.selectedOptions, (o) => o.value) })} className="form-input" style={{ height: 100 }}>
              {users.map((u: any) => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
            </select>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Hold Ctrl/Cmd to select multiple</span>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AuditPage;
