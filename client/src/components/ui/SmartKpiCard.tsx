import React, { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

// ─── Color token map ──────────────────────────────────────────────────────────
const colorMap = {
  blue:   { bg: 'rgba(59,130,246,0.15)',  fg: '#3b82f6' },
  green:  { bg: 'rgba(16,185,129,0.15)', fg: '#10b981' },
  amber:  { bg: 'rgba(245,158,11,0.15)', fg: '#f59e0b' },
  red:    { bg: 'rgba(239,68,68,0.15)',  fg: '#ef4444' },
  purple: { bg: 'rgba(139,92,246,0.15)', fg: '#8b5cf6' },
  cyan:   { bg: 'rgba(6,182,212,0.15)',  fg: '#06b6d4' },
};

export interface SmartKpiCardProps {
  label: string;
  icon: ReactNode;
  color: keyof typeof colorMap;
  /** Full data array — count badge = array.length */
  dataArray: any[];
  /** How to render each mini-list row — receives item, returns ReactNode */
  renderItem: (item: any, index: number) => ReactNode;
  /** Total count (may differ from dataArray length if server truncated) */
  totalCount?: number;
  /** CTA button label shown in the zero state */
  emptyStateCTA?: string;
  /** CTA button click handler */
  onEmptyAction?: () => void;
  /** "View all N →" link click */
  onViewAll?: () => void;
  /** Activates full red-wash critical alert mode */
  criticalAlert?: boolean;
  /** Pulsing border animation */
  pulse?: boolean;
}

const SmartKpiCard: React.FC<SmartKpiCardProps> = ({
  label,
  icon,
  color,
  dataArray,
  renderItem,
  totalCount,
  emptyStateCTA,
  onEmptyAction,
  onViewAll,
  criticalAlert = false,
  pulse = false,
}) => {
  const { bg, fg } = colorMap[color];
  const count = totalCount ?? dataArray.length;
  const hasData = count > 0;
  const extraCount = count > dataArray.length ? count - dataArray.length : 0;

  return (
    <div
      className={pulse ? 'kpi-pulse' : undefined}
      style={{
        background: criticalAlert && hasData
          ? 'rgba(239,68,68,0.10)'
          : 'var(--bg-card)',
        border: criticalAlert && hasData
          ? '1px solid rgba(239,68,68,0.35)'
          : '1px solid var(--border)',
        borderRadius: 14,
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        transition: 'border 0.2s, background 0.2s',
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* ── Header row: icon + label + count badge ─────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Icon bubble */}
          <div style={{
            width: 36, height: 36, borderRadius: 9, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: criticalAlert && hasData ? 'rgba(239,68,68,0.18)' : bg,
            color: criticalAlert && hasData ? '#ef4444' : fg,
          }}>
            {icon}
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
            {label}
          </span>
        </div>

        {/* Count badge — only show when there is data */}
        {hasData && (
          <span style={{
            fontSize: 13, fontWeight: 800,
            color: criticalAlert ? '#ef4444' : fg,
            background: criticalAlert ? 'rgba(239,68,68,0.15)' : bg,
            borderRadius: 99, padding: '2px 9px',
            lineHeight: 1.6,
          }}>
            {count}
          </span>
        )}
      </div>

      {/* ── Body ───────────────────────────────────────────────────────── */}
      {!hasData ? (
        /* Zero state */
        emptyStateCTA ? (
          <button
            onClick={onEmptyAction}
            style={{
              background: 'none',
              border: `1px dashed ${fg}55`,
              borderRadius: 8,
              padding: '8px 12px',
              color: fg,
              fontSize: 12.5,
              fontWeight: 500,
              cursor: 'pointer',
              textAlign: 'center',
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = `${fg}12`)}
            onMouseLeave={e => (e.currentTarget.style.background = 'none')}
          >
            {emptyStateCTA}
          </button>
        ) : (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', padding: '6px 0' }}>
            All clear ✓
          </div>
        )
      ) : (
        /* Action state: mini-list */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {dataArray.slice(0, 3).map((item, i) => (
            <div key={item._id ?? i} style={{
              fontSize: 12.5,
              color: 'var(--text-secondary)',
              padding: '4px 0',
              borderBottom: i < Math.min(dataArray.length, 3) - 1
                ? '1px solid var(--border-light)'
                : 'none',
            }}>
              {renderItem(item, i)}
            </div>
          ))}

          {/* "View all N more →" link */}
          {(extraCount > 0 || onViewAll) && (
            <button
              onClick={onViewAll}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: criticalAlert ? '#ef4444' : fg,
                fontSize: 11.5, fontWeight: 500,
                padding: '4px 0 0',
                display: 'flex', alignItems: 'center', gap: 3,
                width: 'fit-content',
              }}
            >
              {extraCount > 0 ? `+${extraCount} more` : 'View all'}
              <ChevronRight size={11} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default SmartKpiCard;
