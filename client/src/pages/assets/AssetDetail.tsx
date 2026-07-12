import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Package, Tag, MapPin, Calendar, DollarSign } from 'lucide-react';
import { assetsApi } from '../../api/services';
import StatusBadge from '../../components/ui/StatusBadge';
import { format } from 'date-fns';

const AssetDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['asset', id],
    queryFn: () => assetsApi.getById(id!),
    enabled: !!id,
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;
  if (!data) return <div style={{ padding: 40, textAlign: 'center' }}>Asset not found</div>;

  const { asset, allocationHistory, maintenanceHistory } = data;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/assets')} className="btn btn-secondary btn-sm btn-icon">
            <ArrowLeft size={14} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 className="page-title">{asset.name}</h1>
              <StatusBadge status={asset.status} />
            </div>
            <p className="page-subtitle">{asset.assetTag} · {asset.category?.name}</p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Asset Info */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16, marginTop: 0 }}>Asset Details</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'Asset Tag', value: asset.assetTag, icon: <Tag size={13} /> },
              { label: 'Serial Number', value: asset.serialNumber || '—', icon: <Package size={13} /> },
              { label: 'Location', value: asset.location || '—', icon: <MapPin size={13} /> },
              { label: 'Condition', value: asset.condition, icon: <Package size={13} /> },
              { label: 'Acquisition Date', value: asset.acquisitionDate ? format(new Date(asset.acquisitionDate), 'MMM d, yyyy') : '—', icon: <Calendar size={13} /> },
              { label: 'Acquisition Cost', value: asset.acquisitionCost ? `₹${asset.acquisitionCost.toLocaleString()}` : '—', icon: <DollarSign size={13} /> },
              { label: 'Bookable', value: asset.isBookable ? 'Yes' : 'No', icon: <Calendar size={13} /> },
              { label: 'Current Holder', value: asset.currentHolder?.name || '—', icon: <Package size={13} /> },
            ].map(({ label, value, icon }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 13 }}>
                  {icon}{label}
                </div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{value}</div>
              </div>
            ))}
          </div>

          {/* Photos */}
          {asset.photos?.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Photos</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {asset.photos.map((photo: string, i: number) => (
                  <img key={i} src={photo} alt={`Asset photo ${i + 1}`} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Allocation History */}
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, marginTop: 0 }}>
              Allocation History ({allocationHistory?.length || 0})
            </h3>
            {allocationHistory?.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Never allocated</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
                {allocationHistory?.map((a: any) => (
                  <div key={a._id} style={{ padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{a.allocatedTo?.name || 'Unknown'}</span>
                      <StatusBadge status={a.status} />
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {format(new Date(a.allocatedDate), 'MMM d, yyyy')}
                      {a.actualReturnDate && ` → ${format(new Date(a.actualReturnDate), 'MMM d, yyyy')}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Maintenance History */}
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, marginTop: 0 }}>
              Maintenance History ({maintenanceHistory?.length || 0})
            </h3>
            {maintenanceHistory?.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>No maintenance requests</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
                {maintenanceHistory?.map((m: any) => (
                  <div key={m._id} style={{ padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{m.issueDescription.slice(0, 40)}...</span>
                      <StatusBadge status={m.status} />
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {m.priority} · by {m.raisedBy?.name} · {format(new Date(m.createdAt), 'MMM d, yyyy')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssetDetail;
