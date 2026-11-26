import React from 'react';

export interface MetricCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  accent?: 'turmeric' | 'leaf' | 'guava' | 'jamun';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subValue,
  icon,
  accent = 'jamun',
}) => {
  const getBorderColor = () => {
    switch (accent) {
      case 'turmeric':
        return 'var(--color-turmeric)';
      case 'leaf':
        return 'var(--color-leaf)';
      case 'guava':
        return 'var(--color-guava)';
      default:
        return 'var(--border-line)';
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-line)',
        borderTop: `3px solid ${getBorderColor()}`,
        borderRadius: 'var(--radius-sm)',
        padding: '14px 16px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}
        >
          {label}
        </span>
        {icon && <span style={{ color: 'var(--color-ink-muted)' }}>{icon}</span>}
      </div>
      <div
        className="mono-metric"
        style={{
          fontSize: '1.6rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          lineHeight: 1.2,
          marginTop: '2px',
        }}
      >
        {value}
      </div>
      {subValue && (
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{subValue}</span>
      )}
    </div>
  );
};
