import React, { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

export interface SmartKpiCardProps {
  label: string;
  icon: ReactNode;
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
  dataArray,
  renderItem,
  totalCount,
  emptyStateCTA,
  onEmptyAction,
  onViewAll,
  criticalAlert = false,
  pulse = false,
}) => {
  const count = totalCount ?? dataArray.length;
  const hasData = count > 0;
  const extraCount = count > dataArray.length ? count - dataArray.length : 0;

  // Critical alert uses --red, everything else uses --accent (product theme)
  const accentColor = criticalAlert && hasData ? 'var(--red)' : 'var(--accent)';
  const accentBg    = criticalAlert && hasData
    ? 'rgba(239,68,68,0.12)'
    : 'var(--accent-glow)';

  return (
    <div
      className={pulse ? 'kpi-pulse' : undefined}
      style={{
        background: criticalAlert && hasData
          ? 'rgba(239,68,68,0.07)'
          : 'var(--bg-card)',
        border: criticalAlert && hasData
          ? '1px solid rgba(239,68,68,0.30)'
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
          {/* Icon bubble — always product accent */}
          <div style={{
            width: 36, height: 36, borderRadius: 9, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: accentBg,
            color: accentColor,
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
            fontSize: 12, fontWeight: 800,
            color: accentColor,
            background: accentBg,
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
              border: `1px dashed rgba(255,107,74,0.35)`,
              borderRadius: 8,
              padding: '8px 12px',
              color: 'var(--accent)',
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
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-glow)')}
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
          {dataArray.slice(0, 4).map((item, i) => (
            <div key={item._id ?? i} style={{
              fontSize: 12.5,
              color: 'var(--text-secondary)',
              padding: '4px 0',
              borderBottom: i < Math.min(dataArray.length, 4) - 1
                ? '1px solid var(--border-light)'
                : 'none',
            }}>
              {renderItem(item, i)}
            </div>
          ))}

          {/* "View all →" link */}
          {(extraCount > 0 || onViewAll) && (
            <button
              onClick={onViewAll}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: accentColor,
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
