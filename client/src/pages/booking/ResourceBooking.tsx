import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Calendar, Clock, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import showToast from '../../lib/toast';
import { bookingsApi, assetsApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns';

const ResourceBooking: React.FC = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [conflictInfo, setConflictInfo] = useState<any>(null);
  const [form, setForm] = useState({ assetId: '', startDate: '', startTime: '09:00', endDate: '', endTime: '10:00', purpose: '' });

  const { data: bookingsData } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: bookingsApi.getMy,
  });

  const { data: assetsData } = useQuery({
    queryKey: ['bookable-assets'],
    queryFn: () => assetsApi.getAll({ isBookable: 'true', limit: 100 }),
  });

  const { data: calendarData } = useQuery({
    queryKey: ['calendar', selectedAsset, calendarMonth.getMonth(), calendarMonth.getFullYear()],
    queryFn: () => bookingsApi.getCalendar(selectedAsset, calendarMonth.getMonth() + 1, calendarMonth.getFullYear()),
    enabled: !!selectedAsset,
  });

  const bookableAssets = assetsData?.assets || [];
  const myBookings: any[] = bookingsData?.bookings || [];
  const calendarBookings: any[] = calendarData?.bookings || [];

  const createMutation = useMutation({
    mutationFn: () => {
      const startTime = new Date(`${form.startDate}T${form.startTime}`);
      const endTime = new Date(`${form.endDate || form.startDate}T${form.endTime}`);
      return bookingsApi.create({ assetId: form.assetId, startTime: startTime.toISOString(), endTime: endTime.toISOString(), purpose: form.purpose });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['calendar'] });
      showToast.success('Booking confirmed!');
      setShowModal(false);
      setConflictInfo(null);
    },
    onError: (err: any) => {
      if (err.response?.status === 409) {
        setConflictInfo(err.response.data);
      } else {
        showToast.error(err.response?.data?.message || 'Booking failed');
      }
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => bookingsApi.cancel(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-bookings'] }); showToast.success('Booking cancelled'); },
  });

  // Calendar grid
  const days = eachDayOfInterval({ start: startOfMonth(calendarMonth), end: endOfMonth(calendarMonth) });
  const firstDayOffset = startOfMonth(calendarMonth).getDay();

  const getBookingsForDay = (day: Date) =>
    calendarBookings.filter((b: any) => isSameDay(new Date(b.startTime), day));

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Resource Bookings</h1>
          <p className="page-subtitle">Book meeting rooms, vehicles, and shared equipment</p>
        </div>
        <button onClick={() => { setShowModal(true); setConflictInfo(null); setForm({ assetId: '', startDate: '', startTime: '09:00', endDate: '', endTime: '10:00', purpose: '' }); }} className="btn btn-primary">
          <Plus size={14} /> Book Resource
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Calendar view */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
              Availability Calendar
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <select value={selectedAsset} onChange={(e) => setSelectedAsset(e.target.value)} className="form-input" style={{ fontSize: 12, padding: '4px 8px', width: 180 }}>
                <option value="">Select resource...</option>
                {bookableAssets.map((a: any) => <option key={a._id} value={a._id}>{a.name}</option>)}
              </select>
              <button onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))} className="btn btn-secondary btn-sm btn-icon"><ChevronLeft size={12} /></button>
              <span style={{ fontSize: 13, fontWeight: 600, minWidth: 100, textAlign: 'center' }}>
                {format(calendarMonth, 'MMM yyyy')}
              </span>
              <button onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))} className="btn btn-secondary btn-sm btn-icon"><ChevronRight size={12} /></button>
            </div>
          </div>

          {/* Calendar grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 4 }}>
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} style={{ textAlign: 'center', fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', padding: '4px 0', textTransform: 'uppercase' }}>{d}</div>
            ))}
            {Array.from({ length: firstDayOffset }).map((_, i) => <div key={`empty-${i}`} />)}
            {days.map((day) => {
              const dayBookings = getBookingsForDay(day);
              const hasBookings = dayBookings.length > 0;
              return (
                <div
                  key={day.toISOString()}
                  style={{
                    padding: '6px 2px',
                    borderRadius: 6,
                    textAlign: 'center',
                    fontSize: 12,
                    background: isToday(day) ? 'rgba(59,130,246,0.15)' : 'transparent',
                    border: isToday(day) ? '1px solid rgba(59,130,246,0.4)' : '1px solid transparent',
                    position: 'relative',
                  }}
                >
                  <div style={{ fontWeight: isToday(day) ? 700 : 400, color: isToday(day) ? 'var(--accent)' : 'var(--text-primary)' }}>
                    {day.getDate()}
                  </div>
                  {hasBookings && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 2, marginTop: 2 }}>
                      {dayBookings.slice(0, 3).map((_, i) => (
                        <div key={i} style={{ width: 4, height: 4, borderRadius: '50%', background: '#3b82f6' }} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {selectedAsset && calendarBookings.length > 0 && (
            <div style={{ marginTop: 12, borderTop: '1px solid var(--border-light)', paddingTop: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>This Month's Bookings</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                {calendarBookings.map((b: any) => (
                  <div key={b._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, padding: '4px 8px', background: 'var(--bg-primary)', borderRadius: 6 }}>
                    <div>
                      <span style={{ fontWeight: 500 }}>{b.bookedBy?.name}</span>
                      <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>{format(new Date(b.startTime), 'MMM d, HH:mm')} – {format(new Date(b.endTime), 'HH:mm')}</span>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* My bookings */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 600 }}>My Bookings</h3>
          {myBookings.length === 0 ? (
            <div className="empty-state" style={{ padding: 32 }}><Calendar size={32} className="empty-state-icon" /><p>No bookings yet</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 480, overflowY: 'auto' }}>
              {myBookings.map((b: any) => (
                <div key={b._id} style={{ padding: '12px', background: 'var(--bg-primary)', borderRadius: 8, border: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{b.asset?.name}</div>
                    <StatusBadge status={b.status} />
                  </div>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    <Clock size={11} />
                    {format(new Date(b.startTime), 'MMM d, HH:mm')} – {format(new Date(b.endTime), 'HH:mm')}
                  </div>
                  {b.purpose && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{b.purpose}</div>}
                  {['Upcoming', 'Ongoing'].includes(b.status) && (
                    <button
                      onClick={() => { if (confirm('Cancel this booking?')) cancelMutation.mutate(b._id); }}
                      className="btn btn-danger btn-sm"
                      style={{ marginTop: 8 }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Book Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setConflictInfo(null); }}
        title="Book a Resource"
        footer={
          !conflictInfo ? (
            <>
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="btn btn-primary" disabled={createMutation.isPending || !form.assetId || !form.startDate || !form.startTime}>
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
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" value={form.endDate || form.startDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="form-input" min={form.startDate} />
              </div>
              <div className="form-group">
                <label className="form-label">End Time *</label>
                <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="form-input" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Purpose</label>
              <input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="form-input" placeholder="e.g. Sprint Planning, Client Meeting" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ResourceBooking;
