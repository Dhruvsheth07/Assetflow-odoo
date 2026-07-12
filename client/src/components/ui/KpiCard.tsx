import React, { ReactNode } from 'react';

interface KpiCardProps {
  label: string;
  value: number | string;
  icon: ReactNode;
  color: 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'cyan';
  sub?: string;
  pulse?: boolean;
  onClick?: () => void;
}

const KpiCard: React.FC<KpiCardProps> = ({ label, value, icon, color, sub, pulse, onClick }) => {
  return (
    <div
      className={`kpi-card ${color}${pulse ? ' kpi-pulse' : ''}`}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
      onClick={onClick}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{
          width: 40, height: 40,
          borderRadius: 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: color === 'blue' ? 'rgba(59,130,246,0.15)' :
            color === 'green' ? 'rgba(16,185,129,0.15)' :
            color === 'amber' ? 'rgba(245,158,11,0.15)' :
            color === 'red' ? 'rgba(239,68,68,0.15)' :
            color === 'purple' ? 'rgba(139,92,246,0.15)' :
            'rgba(6,182,212,0.15)',
          color: color === 'blue' ? '#3b82f6' :
            color === 'green' ? '#10b981' :
            color === 'amber' ? '#f59e0b' :
            color === 'red' ? '#ef4444' :
            color === 'purple' ? '#8b5cf6' :
            '#06b6d4',
        }}>
          {icon}
        </div>
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  );
};

export default KpiCard;
