import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Package, Filter } from 'lucide-react';
import { assetsApi, categoriesApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/ui/StatusBadge';
import Pagination from '../../components/ui/Pagination';
import { format } from 'date-fns';

const STATUSES = ['Available', 'Allocated', 'Reserved', 'UnderMaintenance', 'Lost', 'Retired', 'Disposed'];

const AssetDirectory: React.FC = () => {
  const { canManageAssets } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['assets', search, status, category, page],
    queryFn: () => assetsApi.getAll({ search: search || undefined, status: status || undefined, category: category || undefined, page, limit: 20 }),
    placeholderData: (prev) => prev,
  });

  const { data: catData } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.getAll });

  const assets = data?.assets || [];
  const pages = data?.pages || 1;
  const total = data?.total || 0;
  const categories = catData?.categories || [];

  const handleSearch = (v: string) => { setSearch(v); setPage(1); };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Asset Directory</h1>
          <p className="page-subtitle">{total} assets total</p>
        </div>
        {canManageAssets && (
          <button onClick={() => navigate('/assets/new')} className="btn btn-primary">
            <Plus size={14} /> Register Asset
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name, tag, serial, location..."
            className="form-input"
            style={{ paddingLeft: 32 }}
          />
        </div>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="form-input" style={{ width: 180 }}>
          <option value="">All Categories</option>
          {categories.map((c: any) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="form-input" style={{ width: 180 }}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        {(search || status || category) && (
          <button onClick={() => { setSearch(''); setStatus(''); setCategory(''); setPage(1); }} className="btn btn-secondary btn-sm">
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>
      ) : (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Asset Tag</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Condition</th>
                  <th>Location</th>
                  <th>Current Holder</th>
                  <th>Registered</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((asset: any) => (
                  <tr
                    key={asset._id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/assets/${asset._id}`)}
                  >
                    <td>
                      <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>
                        {asset.assetTag}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{asset.name}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{asset.category?.name}</td>
                    <td><StatusBadge status={asset.status} /></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{asset.condition}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{asset.location || '—'}</td>
                    <td style={{ fontSize: 13 }}>
                      {asset.currentHolder?.name || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {format(new Date(asset.createdAt), 'MMM d, yyyy')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {assets.length === 0 && (
              <div className="empty-state">
                <Package size={40} className="empty-state-icon" />
                <p>No assets found</p>
              </div>
            )}
          </div>
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default AssetDirectory;
