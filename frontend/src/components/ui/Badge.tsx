import React from 'react';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'turmeric';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  icon?: React.ReactNode;
  isDot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  icon,
  isDot = false,
}) => {
  const getStyles = () => {
    switch (variant) {
      case 'success':
        return { bg: '#E4EFE8', color: '#26543C', border: '#B8D5C2' };
      case 'warning':
        return { bg: '#FFF4DC', color: '#875806', border: '#E7CCA0' };
      case 'danger':
        return { bg: '#FDECE9', color: '#A83B26', border: '#F2BFB6' };
      case 'info':
        return { bg: '#F0EBF5', color: '#4B3B5B', border: '#D0C3DC' };
      case 'turmeric':
        return { bg: '#FDF3D5', color: '#684E07', border: '#EBD07B' };
      default:
        return { bg: '#ECE7DD', color: '#4E4652', border: '#D2C9BB' };
    }
  };

  const { bg, color, border } = getStyles();

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '2px 8px',
        borderRadius: 'var(--radius-xs)',
        backgroundColor: bg,
        color,
        border: `1px solid ${border}`,
        fontSize: '0.75rem',
        fontWeight: 600,
        fontFamily: 'var(--font-mono)',
        letterSpacing: '0.02em',
      }}
    >
      {isDot && (
        <span
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: color,
          }}
        />
      )}
      {icon}
      {children}
    </span>
  );
};
