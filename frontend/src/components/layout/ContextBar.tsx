import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api/client';
import { DemoRole } from '../../types';
import { MapPin, Server, User, AlertTriangle } from 'lucide-react';
import { DEMO_REGION } from '../../lib/constants';

interface ContextBarProps {
  currentRole: DemoRole;
  onRoleChange: (role: DemoRole) => void;
}

export const ContextBar: React.FC<ContextBarProps> = ({ currentRole, onRoleChange }) => {
  const { data: health, isError } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.getHealth(),
    refetchInterval: 30000,
    retry: 1,
  });

  return (
    <header
      style={{
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid var(--border-line)',
        padding: '8px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        fontSize: '0.82rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-jamun-ink)', fontWeight: 600 }}>
          <MapPin size={15} color="var(--color-leaf)" />
          <span>{DEMO_REGION}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Server size={14} color={isError ? 'var(--color-guava)' : 'var(--color-leaf)'} />
          <span style={{ color: isError ? 'var(--color-guava)' : 'var(--text-muted)' }}>
            {isError ? 'Backend Offline (Mock fallback)' : health ? `Backend: ${health.app_name} v${health.version}` : 'Connecting...'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#FAF5EA',
            border: '1px solid var(--border-line)',
            borderRadius: 'var(--radius-sm)',
            padding: '2px 8px',
          }}
        >
          <User size={13} color="var(--color-brinjal)" />
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-ink-muted)' }}>
            DEMO PERSPECTIVE:
          </span>
          <select
            value={currentRole}
            onChange={(e) => onRoleChange(e.target.value as DemoRole)}
            style={{
              background: 'transparent',
              border: 'none',
              fontWeight: 700,
              color: 'var(--color-jamun-ink)',
              fontSize: '0.78rem',
              cursor: 'pointer',
              outline: 'none',
              padding: '2px 4px',
            }}
          >
            <option value="farmer">Farmer / Shipper (किसान)</option>
            <option value="transporter">Transporter (ट्रांसपोर्टर)</option>
            <option value="coordinator">Coordinator / Hackathon Jury Desk</option>
          </select>
        </div>
      </div>
    </header>
  );
};
