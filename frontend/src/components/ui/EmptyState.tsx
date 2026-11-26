import React from 'react';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
}) => {
  return (
    <div
      style={{
        padding: '48px 24px',
        textAlign: 'center',
        backgroundColor: '#FAF6EE',
        border: '1.5px dashed var(--border-line)',
        borderRadius: 'var(--radius-sm)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        margin: '16px 0',
      }}
    >
      {icon && (
        <div
          style={{
            fontSize: '2rem',
            color: 'var(--color-ink-muted)',
            marginBottom: '4px',
          }}
        >
          {icon}
        </div>
      )}
      <h4 style={{ margin: 0, color: 'var(--color-jamun-ink)', fontSize: '1.15rem' }}>
        {title}
      </h4>
      <p
        style={{
          margin: 0,
          color: 'var(--text-muted)',
          maxWidth: '440px',
          fontSize: '0.88rem',
        }}
      >
        {description}
      </p>
      {action && <div style={{ marginTop: '8px' }}>{action}</div>}
    </div>
  );
};
