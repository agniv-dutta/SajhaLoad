import React from 'react';
import { Drawer } from '../../components/ui/Drawer';
import { Badge } from '../../components/ui/Badge';
import { CommodityTag } from '../../components/ui/CommodityTag';
import { Shipment } from '../../types';
import { formatWeight, formatDateTime, formatPaise } from '../../lib/formatters';
import { DEFAULT_DEMO_LOCATIONS } from '../../lib/constants';

export interface ShipmentDetailDrawerProps {
  shipment: Shipment | null;
  onClose: () => void;
}

export const ShipmentDetailDrawer: React.FC<ShipmentDetailDrawerProps> = ({
  shipment,
  onClose,
}) => {
  if (!shipment) return null;

  const pickupLoc =
    shipment.pickup_location ||
    DEFAULT_DEMO_LOCATIONS.find((l) => l.id === shipment.pickup_location_id);
  const deliveryLoc =
    shipment.delivery_location ||
    DEFAULT_DEMO_LOCATIONS.find((l) => l.id === shipment.delivery_location_id);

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
              {shipment.reference}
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
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{shipment.handling_requirement}</span>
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
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{pickupLoc?.name || shipment.pickup_location_id}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Ready from: {formatDateTime(shipment.earliest_pickup)}
              </div>
            </div>

            <div style={{ borderLeft: '2px dotted var(--color-line)', height: '14px', marginLeft: '6px' }} />

            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Delivery Destination
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{deliveryLoc?.name || shipment.delivery_location_id}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Deadline: {formatDateTime(shipment.latest_delivery)}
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
                {shipment.assigned_trip_id ? (
                  <Badge variant="turmeric">{shipment.assigned_trip_id}</Badge>
                ) : (
                  'Not assigned yet'
                )}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Max Budget Cap:</span>
              <span className="mono-metric">{formatPaise(shipment.max_freight_cost_paise)}</span>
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
