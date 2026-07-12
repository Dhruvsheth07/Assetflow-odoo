import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, ArrowRightLeft } from 'lucide-react';
import { transfersApi, usersApi } from '../../api/services';
import showToast from '../../lib/toast';

interface Allocation {
  _id: string;
  asset: { _id: string; name: string; assetTag: string };
}

interface Props {
  allocations: Allocation[];
  onClose: () => void;
}

const TransferRequestModal: React.FC<Props> = ({ allocations, onClose }) => {
  const qc = useQueryClient();
  const [selectedAllocId, setSelectedAllocId] = useState('');
  const [toUserId, setToUserId] = useState('');
  const [reason, setReason] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Fetch employees for "transfer to" list
  const { data: usersData } = useQuery({
    queryKey: ['users-list'],
    queryFn: () => usersApi.getAll({ limit: 200 }),
  });

  const users: any[] = usersData?.users || usersData || [];

  const filteredUsers = users.filter(
    (u: any) =>
      u.name?.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  // Find the selected allocation to get its asset id
  const selectedAlloc = allocations.find((a) => a._id === selectedAllocId);

  const mutation = useMutation({
    mutationFn: () =>
      transfersApi.create({
        allocationId: selectedAllocId,
        assetId: selectedAlloc?.asset?._id,
        toUserId,
        reason,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['transfers'] });
      showToast.success('Transfer request submitted!');
      onClose();
    },
    onError: (err: any) => {
      showToast.error(err.response?.data?.message || 'Transfer request failed');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAllocId) {
      showToast.error('Please select an asset to transfer.');
      return;
    }
    if (!toUserId) {
      showToast.error('Please select a recipient.');
      return;
    }
    mutation.mutate();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            <ArrowRightLeft size={16} style={{ marginRight: 8, verticalAlign: 'middle', color: '#8b5cf6' }} />
            Request Asset Transfer
          </h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Asset selection */}
            <div className="form-group">
              <label className="form-label">Asset to Transfer</label>
              {allocations.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
                  You have no assets currently allocated to you.
                </p>
              ) : (
                <select
                  className="form-input"
                  value={selectedAllocId}
                  onChange={(e) => setSelectedAllocId(e.target.value)}
                >
                  <option value="">— Choose an asset —</option>
                  {allocations.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.asset.assetTag} — {a.asset.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Transfer to — searchable user list */}
            <div className="form-group">
              <label className="form-label">Transfer To</label>
              <input
                className="form-input"
                placeholder="Search by name or email..."
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setToUserId('');
                }}
                style={{ marginBottom: 6 }}
              />
              {userSearch && filteredUsers.length > 0 && !toUserId && (
                <div
                  style={{
                    maxHeight: 150,
                    overflowY: 'auto',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 8,
                  }}
                >
                  {filteredUsers.slice(0, 8).map((u: any) => (
                    <div
                      key={u._id}
                      onClick={() => {
                        setToUserId(u._id);
                        setUserSearch(u.name);
                      }}
                      style={{
                        padding: '8px 12px',
                        cursor: 'pointer',
                        fontSize: 13,
                        borderBottom: '1px solid var(--border-light)',
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLDivElement).style.background = 'rgba(59,130,246,0.08)';
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLDivElement).style.background = 'transparent';
                      }}
                    >
                      <span style={{ fontWeight: 500 }}>{u.name}</span>
                      <span style={{ color: 'var(--text-muted)', marginLeft: 8, fontSize: 11 }}>
                        {u.email}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {toUserId && (
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    marginTop: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  ✓ Selected: <strong>{userSearch}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      setToUserId('');
                      setUserSearch('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      fontSize: 11,
                      textDecoration: 'underline',
                    }}
                  >
                    change
                  </button>
                </div>
              )}
            </div>

            {/* Reason */}
            <div className="form-group">
              <label className="form-label">Reason for Transfer</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Why is this transfer needed?"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={mutation.isPending || !selectedAllocId || !toUserId}
            >
              {mutation.isPending ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransferRequestModal;
