import React from 'react';
import { Drawer } from '../../components/ui/Drawer';
import { Badge } from '../../components/ui/Badge';
import { CommodityTag } from '../../components/ui/CommodityTag';
import { Shipment } from '../../types';
import { formatWeight, formatDateTime, formatPaise } from '../../lib/formatters';

export interface ShipmentDetailDrawerProps {
  shipment: Shipment | null;
  onClose: () => void;
}

export const ShipmentDetailDrawer: React.FC<ShipmentDetailDrawerProps> = ({
  shipment,
  onClose,
}) => {
  if (!shipment) return null;

  const formatBudget = () => {
    if (shipment.max_cost_paise != null) return formatPaise(shipment.max_cost_paise);
    if (shipment.max_cost_inr) {
      return `₹${Number(shipment.max_cost_inr).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
      })}`;
    }
    return 'No budget cap';
  };

  const getStatusBadge = () => {
    switch (shipment.status) {
      case 'AVAILABLE':
        return <Badge variant="warning">AVAILABLE (NEEDS VEHICLE)</Badge>;
      case 'ASSIGNED':
        return <Badge variant="success">ASSIGNED TO TRIP</Badge>;
      case 'IN_TRANSIT':
        return <Badge variant="info">IN TRANSIT</Badge>;
      case 'DELIVERED':
        return <Badge variant="success">DELIVERED</Badge>;
      default:
        return <Badge variant="neutral">{shipment.status}</Badge>;
    }
  };

  return (
    <Drawer isOpen={Boolean(shipment)} onClose={onClose} title="Shipment Details" width="460px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Header reference */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="mono-metric" style={{ fontSize: '1.25rem', fontWeight: 800 }}>
              {shipment.reference_code}
            </span>
            {getStatusBadge()}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Created: {formatDateTime(shipment.created_at)} {shipment.is_synthetic && '• Synthetic Record'}
          </div>
        </div>

        {/* Commodity and load specs */}
        <div
          style={{
            backgroundColor: '#FAF5EA',
            border: '1px solid var(--border-line)',
            borderRadius: 'var(--radius-sm)',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Commodity:</span>
            <CommodityTag commodity={shipment.commodity} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Weight:</span>
            <strong className="mono-metric" style={{ fontSize: '1rem' }}>
              {formatWeight(shipment.weight_kg)}
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Handling Requirement:</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{shipment.handling_type}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Requester:</span>
            <span style={{ fontSize: '0.85rem' }}>
              {shipment.requester_name} ({shipment.requester_type})
            </span>
          </div>
        </div>

        {/* Route Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ fontSize: '0.95rem', margin: 0 }}>Corridor Routing</h4>
          <div
            style={{
              border: '1px solid var(--border-line)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px',
              backgroundColor: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Pickup Location
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{shipment.pickup_name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {shipment.pickup_lat.toFixed(4)}, {shipment.pickup_lon.toFixed(4)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Ready from: {formatDateTime(shipment.earliest_pickup_at)}
              </div>
            </div>

            <div style={{ borderLeft: '2px dotted var(--color-line)', height: '14px', marginLeft: '6px' }} />

            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Delivery Destination
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{shipment.delivery_name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {shipment.delivery_lat.toFixed(4)}, {shipment.delivery_lon.toFixed(4)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Deadline: {formatDateTime(shipment.latest_delivery_at)}
              </div>
            </div>
          </div>
        </div>

        {/* Constraints & Allocation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ fontSize: '0.95rem', margin: 0 }}>Allocation & Economics</h4>
          <div
            style={{
              border: '1px solid var(--border-line)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px',
              backgroundColor: '#FFFFFF',
              fontSize: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Assigned Trip:</span>
              <span className="mono-metric">
                {shipment.active_trip_id ? (
                  <Badge variant="turmeric">{shipment.active_trip_id}</Badge>
                ) : (
                  'Not assigned yet'
                )}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Max Budget Cap:</span>
              <span className="mono-metric">{formatBudget()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Permitted Detour:</span>
              <span>{shipment.max_detour_km ? `${shipment.max_detour_km} km` : 'No limit'}</span>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
};
