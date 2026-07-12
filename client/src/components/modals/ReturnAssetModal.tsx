import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, CornerDownLeft } from 'lucide-react';
import { allocationsApi } from '../../api/services';
import showToast from '../../lib/toast';

interface Allocation {
  _id: string;
  asset: { _id: string; name: string; assetTag: string };
  expectedReturnDate?: string;
}

interface Props {
  allocations: Allocation[];
  onClose: () => void;
}

const ReturnAssetModal: React.FC<Props> = ({ allocations, onClose }) => {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState('');
  const [condition, setCondition] = useState('Good');
  const [notes, setNotes] = useState('');

  const mutation = useMutation({
    mutationFn: (id: string) => allocationsApi.returnAsset(id, { condition, returnNotes: notes }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['allocations'] });
      qc.invalidateQueries({ queryKey: ['assets'] });
      showToast.success('Asset returned successfully!');
      onClose();
    },
    onError: (err: any) => {
      showToast.error(err.response?.data?.message || 'Return failed');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) {
      showToast.error('Please select an asset to return.');
      return;
    }
    mutation.mutate(selectedId);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            <CornerDownLeft size={16} style={{ marginRight: 8, verticalAlign: 'middle', color: 'var(--accent)' }} />
            Initiate Return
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
              <label className="form-label">Select Asset to Return</label>
              {allocations.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
                  You have no assets currently allocated to you.
                </p>
              ) : (
                <select
                  className="form-input"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  <option value="">— Choose an asset —</option>
                  {allocations.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.asset.assetTag} — {a.asset.name}
                      {a.expectedReturnDate
                        ? ` (due ${new Date(a.expectedReturnDate).toLocaleDateString()})`
                        : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Condition */}
            <div className="form-group">
              <label className="form-label">Condition on Return</label>
              <select
                className="form-input"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                <option value="Good">Good</option>
                <option value="Damaged">Damaged</option>
                <option value="NeedsRepair">Needs Repair</option>
              </select>
            </div>

            {/* Notes */}
            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Any remarks about the asset condition..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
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
              disabled={mutation.isPending || !selectedId}
            >
              {mutation.isPending ? 'Returning...' : 'Confirm Return'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReturnAssetModal;
