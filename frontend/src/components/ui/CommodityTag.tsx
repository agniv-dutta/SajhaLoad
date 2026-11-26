import React from 'react';
import { Commodity } from '../../types';
import { COMMODITIES } from '../../lib/constants';

export const CommodityTag: React.FC<{ commodity: Commodity | string }> = ({ commodity }) => {
  const found = COMMODITIES.find((c) => c.value === commodity);
  const icon = found?.icon || '📦';
  const label = found?.label.split(' ')[0] || commodity;

  return (
    <span className="crate-tag" title={commodity}>
      <span>{icon}</span>
      <span>{label}</span>
    </span>
  );
};

export const RouteStopMarker: React.FC<{
  sequence: number | string;
  type?: 'ORIGIN' | 'PICKUP' | 'DELIVERY';
}> = ({ sequence, type = 'PICKUP' }) => {
  const getBg = () => {
    if (type === 'ORIGIN') return 'var(--color-jamun-ink)';
    if (type === 'DELIVERY') return 'var(--color-leaf)';
    return 'var(--color-turmeric)';
  };

  const getColor = () => {
    if (type === 'PICKUP') return 'var(--color-jamun-ink)';
    return '#FFF';
  };

  return (
    <span
      className="stop-marker-badge"
      style={{
        backgroundColor: getBg(),
        color: getColor(),
        border: '1px solid rgba(0,0,0,0.1)',
      }}
      title={`Stop ${sequence} (${type})`}
    >
      {sequence}
    </span>
  );
};
