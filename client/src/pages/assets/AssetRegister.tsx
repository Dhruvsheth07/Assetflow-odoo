import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ArrowLeft, Upload } from 'lucide-react';
import showToast from '../../lib/toast';
import { assetsApi, categoriesApi } from '../../api/services';

const CONDITIONS = ['New', 'Good', 'Fair', 'Poor'];

const AssetRegister: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', category: '', serialNumber: '', acquisitionDate: '',
    acquisitionCost: '', condition: 'Good', location: '', isBookable: false,
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [documents, setDocuments] = useState<File[]>([]);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  const { data: catData } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.getAll });
  const { data: catDetail } = useQuery({
    queryKey: ['category-detail', form.category],
    queryFn: () => categoriesApi.getById(form.category),
    enabled: !!form.category,
  });

  const categories = catData?.categories || [];
  const customFields = catDetail?.category?.customFields || [];

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (Object.keys(customValues).length > 0) {
        fd.append('customFieldValues', JSON.stringify(customValues));
      }
      photos.forEach((f) => fd.append('photos', f));
      documents.forEach((f) => fd.append('documents', f));
      return assetsApi.create(fd);
    },
    onSuccess: (data) => {
      showToast.success(`Asset ${data.asset.assetTag} registered!`);
      navigate(`/assets/${data.asset._id}`);
    },
    onError: (err: any) => showToast.error(err.response?.data?.message || 'Failed to register asset'),
  });

  const set = (k: string, v: any) => setForm((prev) => ({ ...prev, [k]: v }));

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/assets')} className="btn btn-secondary btn-sm btn-icon">
            <ArrowLeft size={14} />
          </button>
          <div>
            <h1 className="page-title">Register New Asset</h1>
            <p className="page-subtitle">An asset tag will be auto-generated</p>
          </div>
        </div>
        <button
          onClick={() => mutation.mutate()}
          className="btn btn-primary"
          disabled={mutation.isPending || !form.name || !form.category}
        >
          {mutation.isPending ? 'Registering...' : 'Register Asset'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Main fields */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 20, marginTop: 0 }}>Asset Information</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Asset Name *</label>
              <input value={form.name} onChange={(e) => set('name', e.target.value)} className="form-input" placeholder="e.g. MacBook Pro 16&quot;" />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select value={form.category} onChange={(e) => { set('category', e.target.value); setCustomValues({}); }} className="form-input">
                <option value="">— Select Category —</option>
                {categories.map((c: any) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Serial Number</label>
              <input value={form.serialNumber} onChange={(e) => set('serialNumber', e.target.value)} className="form-input" placeholder="SN-12345" />
            </div>
            <div className="form-group">
              <label className="form-label">Acquisition Date</label>
              <input type="date" value={form.acquisitionDate} onChange={(e) => set('acquisitionDate', e.target.value)} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Acquisition Cost (₹)</label>
              <input type="number" value={form.acquisitionCost} onChange={(e) => set('acquisitionCost', e.target.value)} className="form-input" placeholder="0.00" />
            </div>
            <div className="form-group">
              <label className="form-label">Condition</label>
              <select value={form.condition} onChange={(e) => set('condition', e.target.value)} className="form-input">
                {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Location</label>
              <input value={form.location} onChange={(e) => set('location', e.target.value)} className="form-input" placeholder="e.g. Engineering Floor, 3rd Floor" />
            </div>

            {/* Dynamic custom fields */}
            {customFields.map((f: any) => (
              <div key={f.key} className="form-group">
                <label className="form-label">{f.label}</label>
                <input
                  type={f.type}
                  value={customValues[f.key] || ''}
                  onChange={(e) => setCustomValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  className="form-input"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: uploads + bookable */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, marginTop: 0 }}>Options</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="checkbox"
                id="bookable"
                checked={form.isBookable}
                onChange={(e) => set('isBookable', e.target.checked)}
                style={{ width: 16, height: 16, accentColor: 'var(--accent)', cursor: 'pointer' }}
              />
              <label htmlFor="bookable" style={{ fontSize: 14, cursor: 'pointer' }}>
                This asset is bookable (e.g. meeting room, vehicle)
              </label>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14, marginTop: 0 }}>Photos</h3>
            <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '20px', border: '2px dashed var(--border)', borderRadius: 8, cursor: 'pointer', transition: 'border-color 0.15s' }}
              onDragOver={(e) => e.preventDefault()}
            >
              <Upload size={20} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Click or drag photos here</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>PNG, JPG, WebP up to 10MB each</span>
              <input
                type="file"
                multiple
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => setPhotos(Array.from(e.target.files || []))}
              />
            </label>
            {photos.length > 0 && (
              <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                {photos.length} photo(s) selected
              </div>
            )}
          </div>

          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14, marginTop: 0 }}>Documents</h3>
            <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px', border: '2px dashed var(--border)', borderRadius: 8, cursor: 'pointer' }}>
              <Upload size={18} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Warranty, invoice, manuals (PDF, DOC)</span>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx"
                style={{ display: 'none' }}
                onChange={(e) => setDocuments(Array.from(e.target.files || []))}
              />
            </label>
            {documents.length > 0 && (
              <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                {documents.length} document(s) selected
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssetRegister;
