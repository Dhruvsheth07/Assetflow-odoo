import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import Modal from '../ui/Modal';
import showToast from '../../lib/toast';
import { bookingsApi, assetsApi } from '../../api/services';

interface Props {
  onClose: () => void;
  defaultAssetId?: string;
}

const BookResourceModal: React.FC<Props> = ({ onClose, defaultAssetId = '' }) => {
  const qc = useQueryClient();
  const [conflictInfo, setConflictInfo] = useState<any>(null);
  const [form, setForm] = useState({
    assetId: defaultAssetId,
    startDate: '',
    startTime: '09:00',
    endDate: '',
    endTime: '10:00',
    purpose: ''
  });

  const { data: assetsData } = useQuery({
    queryKey: ['bookable-assets'],
    queryFn: () => assetsApi.getAll({ isBookable: 'true', limit: 100 }),
  });

  const bookableAssets = assetsData?.assets || [];

  const createMutation = useMutation({
    mutationFn: () => {
      const startTime = new Date(`${form.startDate}T${form.startTime}`);
      const endTime = new Date(`${form.endDate || form.startDate}T${form.endTime}`);
      return bookingsApi.create({
        assetId: form.assetId,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        purpose: form.purpose
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['calendar'] });
      showToast.success('Booking confirmed!');
      onClose();
    },
    onError: (err: any) => {
      if (err.response?.status === 409) {
        setConflictInfo(err.response.data);
      } else {
        showToast.error(err.response?.data?.message || 'Booking failed');
      }
    },
  });

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Book a Resource"
      footer={
        !conflictInfo ? (
          <>
            <button onClick={onClose} className="btn btn-secondary">Cancel</button>
            <button
              onClick={() => createMutation.mutate()}
              className="btn btn-primary"
              disabled={createMutation.isPending || !form.assetId || !form.startDate || !form.startTime}
            >
              {createMutation.isPending ? 'Booking...' : 'Confirm Booking'}
            </button>
          </>
        ) : (
          <>
            <button onClick={() => setConflictInfo(null)} className="btn btn-secondary">Choose Another Slot</button>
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
                <div style={{ fontWeight: 600, fontSize: 14, color: '#ef4444', marginBottom: 4 }}>Booking Overlap Detected</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{conflictInfo.message}</div>
              </div>
            </div>
          </div>
          {conflictInfo.conflictingBooking && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 8 }}>
              <strong>Conflicting slot:</strong><br />
              {format(new Date(conflictInfo.conflictingBooking.startTime), 'MMM d, HH:mm')} – {format(new Date(conflictInfo.conflictingBooking.endTime), 'HH:mm')}
            </div>
          )}
          <div style={{ marginTop: 12, fontSize: 13, color: 'var(--text-secondary)' }}>
            Back-to-back bookings are allowed. Try a time slot that starts at or after the conflict ends.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Resource *</label>
            <select value={form.assetId} onChange={(e) => setForm({ ...form, assetId: e.target.value })} className="form-input">
              <option value="">— Select Resource —</option>
              {bookableAssets.map((a: any) => <option key={a._id} value={a._id}>{a.name} ({a.location})</option>)}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value, endDate: e.target.value })} className="form-input" min={new Date().toISOString().split('T')[0]} />
            </div>
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="form-input" />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="form-input" min={form.startDate || new Date().toISOString().split('T')[0]} />
            </div>
            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="form-input" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Purpose</label>
            <input type="text" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="form-input" placeholder="e.g. Sprint Planning, Client Meeting" />
          </div>
        </div>
      )}
    </Modal>
  );
};

export default BookResourceModal;
