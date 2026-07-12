import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, PlusCircle, X } from 'lucide-react';
import showToast from '../../lib/toast';
import { categoriesApi } from '../../api/services';
import Modal from '../../components/ui/Modal';

interface CustomField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date';
}

const CategoryTab: React.FC = () => {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [name, setName] = useState('');
  const [fields, setFields] = useState<CustomField[]>([]);

  const { data } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.getAll });
  const categories = data?.categories || [];

  const addField = () => setFields([...fields, { key: '', label: '', type: 'text' }]);
  const removeField = (i: number) => setFields(fields.filter((_, idx) => idx !== i));
  const updateField = (i: number, k: keyof CustomField, v: string) => {
    const updated = [...fields];
    (updated[i] as any)[k] = v;
    setFields(updated);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = { name, customFields: fields };
      return editing ? categoriesApi.update(editing._id, payload) : categoriesApi.create(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      showToast.success(editing ? 'Category updated' : 'Category created');
      setShowModal(false);
    },
    onError: (err: any) => showToast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => categoriesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); showToast.success('Category deleted'); },
  });

  const openCreate = () => {
    setEditing(null); setName(''); setFields([]); setShowModal(true);
  };
  const openEdit = (cat: any) => {
    setEditing(cat); setName(cat.name); setFields(cat.customFields || []); setShowModal(true);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{categories.length} categories</span>
        <button onClick={openCreate} className="btn btn-primary btn-sm"><Plus size={13} /> Add Category</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
        {categories.map((cat: any) => (
          <div key={cat._id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{cat.name}</div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button onClick={() => openEdit(cat)} className="btn btn-secondary btn-sm btn-icon"><Pencil size={11} /></button>
                <button onClick={() => { if (confirm(`Delete "${cat.name}"?`)) deleteMutation.mutate(cat._id); }} className="btn btn-danger btn-sm btn-icon"><Trash2 size={11} /></button>
              </div>
            </div>
            {cat.customFields?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {cat.customFields.map((f: CustomField) => (
                  <div key={f.key} style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{f.label}</span>
                    <span style={{ color: 'var(--accent)', fontSize: 10 }}>{f.type}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No custom fields</div>
            )}
          </div>
        ))}
      </div>

      {categories.length === 0 && <div className="empty-state"><p>No categories yet</p></div>}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
        size="lg"
        footer={
          <>
            <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={() => saveMutation.mutate()} className="btn btn-primary" disabled={saveMutation.isPending || !name}>
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Category name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="form-input" placeholder="e.g. Electronics" />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <label className="form-label" style={{ margin: 0 }}>Custom Fields (optional)</label>
              <button onClick={addField} className="btn btn-secondary btn-sm">
                <PlusCircle size={12} /> Add Field
              </button>
            </div>
            {fields.map((f, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                <input
                  placeholder="Field key (no spaces)"
                  value={f.key}
                  onChange={(e) => updateField(i, 'key', e.target.value.replace(/\s/g, '_').toLowerCase())}
                  className="form-input"
                />
                <input
                  placeholder="Label"
                  value={f.label}
                  onChange={(e) => updateField(i, 'label', e.target.value)}
                  className="form-input"
                />
                <select value={f.type} onChange={(e) => updateField(i, 'type', e.target.value)} className="form-input" style={{ width: 90 }}>
                  <option value="text">Text</option>
                  <option value="number">Number</option>
                  <option value="date">Date</option>
                </select>
                <button onClick={() => removeField(i)} className="btn btn-danger btn-sm btn-icon"><X size={12} /></button>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CategoryTab;
