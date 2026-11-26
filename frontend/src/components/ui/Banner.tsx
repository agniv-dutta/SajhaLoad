import React from 'react';
import { AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

export interface BannerProps {
  variant?: 'info' | 'warning' | 'success' | 'danger';
  title?: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const Banner: React.FC<BannerProps> = ({
  variant = 'info',
  title,
  children,
  icon,
  action,
}) => {
  const getStyles = () => {
    switch (variant) {
      case 'warning':
        return {
          bg: '#FFF8E6',
          border: '#E8CA7A',
          color: '#6E4902',
          iconColor: '#C48816',
          defaultIcon: <AlertTriangle size={16} />,
        };
      case 'danger':
        return {
          bg: '#FDF0ED',
          border: '#F1BCB2',
          color: '#8A2D19',
          iconColor: '#CC4C33',
          defaultIcon: <AlertCircle size={16} />,
        };
      case 'success':
        return {
          bg: '#EEF6F1',
          border: '#BFDCC9',
          color: '#1E4D34',
          iconColor: '#2D6B49',
          defaultIcon: <CheckCircle size={16} />,
        };
      default:
        return {
          bg: '#F2ECF7',
          border: '#D2C2DF',
          color: '#433452',
          iconColor: '#655274',
          defaultIcon: <Info size={16} />,
        };
    }
  };

  const { bg, border, color, iconColor, defaultIcon } = getStyles();

  return (
    <div
      style={{
        backgroundColor: bg,
        border: `1px solid ${border}`,
        borderRadius: 'var(--radius-sm)',
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '12px',
        margin: '8px 0',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
        <div style={{ color: iconColor, marginTop: '2px', flexShrink: 0 }}>
          {icon || defaultIcon}
        </div>
        <div>
          {title && (
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color, marginBottom: '2px' }}>
              {title}
            </div>
          )}
          <div style={{ fontSize: '0.8125rem', color, lineHeight: 1.45 }}>{children}</div>
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
};
