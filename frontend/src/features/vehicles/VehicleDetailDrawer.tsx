import React, { useState } from 'react';
import { Drawer } from '../../components/ui/Drawer';
import { Badge, BadgeVariant } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Vehicle, VehicleStatus } from '../../types';
import { formatWeight, formatPaise, formatDateTime } from '../../lib/formatters';
import { api, ApiError } from '../../lib/api/client';
import { useToast } from '../../components/feedback/ToastContext';

export interface VehicleDetailDrawerProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onUpdated: () => void;
}

const getVehicleBadgeVariant = (status: VehicleStatus): BadgeVariant => {
  switch (status) {
    case 'AVAILABLE':
      return 'success';
    case 'UNAVAILABLE':
      return 'danger';
    case 'ASSIGNED':
      return 'warning';
    default:
      return 'info';
  }
};

export const VehicleDetailDrawer: React.FC<VehicleDetailDrawerProps> = ({
  vehicle,
  onClose,
  onUpdated,
}) => {
  const { showToast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);

  if (!vehicle) return null;

  const isAvailable = vehicle.status === 'AVAILABLE';

  const toggleAvailability = async () => {
    const nextStatus: VehicleStatus = isAvailable ? 'UNAVAILABLE' : 'AVAILABLE';
    setIsUpdating(true);
    try {
      await api.updateVehicle(vehicle.id, { status: nextStatus });
      showToast({
        type: 'success',
        title: 'Availability Updated',
        message: `${vehicle.vehicle_code} is now marked ${nextStatus}.`,
      });
      onUpdated();
    } catch (err: unknown) {
      const errorTitle =
        err instanceof ApiError
          ? err.status === 404
            ? 'Vehicle Not Found'
            : err.status === 409
              ? 'Vehicle State Conflict'
              : err.status === 422
                ? 'Invalid Update'
                : 'Update Failed'
          : 'Update Failed';
      showToast({
        type: 'error',
        title: errorTitle,
        message:
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Could not update vehicle availability.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Drawer isOpen={Boolean(vehicle)} onClose={onClose} title="Vehicle Inspection" width="450px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Header */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="mono-metric" style={{ fontSize: '1.25rem', fontWeight: 800 }}>
              {vehicle.vehicle_code}
            </span>
            <Badge variant={getVehicleBadgeVariant(vehicle.status)}>
              {vehicle.status}
            </Badge>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            {vehicle.operator_name} • {vehicle.vehicle_type}
          </div>
        </div>

        {/* Capacity Meter */}
        <div
          style={{
            backgroundColor: '#FAF5EA',
            border: '1px solid var(--border-line)',
            borderRadius: 'var(--radius-sm)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              PAYLOAD CAPACITY
            </span>
            <span className="mono-metric" style={{ fontWeight: 800 }}>
              {formatWeight(vehicle.capacity_kg)}
            </span>
          </div>
          <div
            style={{
              height: '10px',
              backgroundColor: 'var(--border-line)',
              borderRadius: 'var(--radius-xs)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: vehicle.active_trip_id || vehicle.status === 'IN_TRANSIT' ? '80%' : '0%',
                height: '100%',
                backgroundColor: 'var(--color-leaf)',
                borderRadius: 'var(--radius-xs)',
              }}
            />
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Vehicle Type: <strong>{vehicle.vehicle_type}</strong>
          </div>
        </div>

        {/* Economics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ fontSize: '0.95rem', margin: 0 }}>Operating Economics</h4>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--border-line)',
              borderRadius: 'var(--radius-sm)',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              fontSize: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Base Fixed Callout:</span>
              <span className="mono-metric">{formatPaise(vehicle.fixed_trip_cost_paise)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Per Kilometre Rate:</span>
              <span className="mono-metric">{formatPaise(vehicle.cost_per_km_paise)} / km</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Max Route Length:</span>
              <span className="mono-metric">{vehicle.max_route_km} km</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Handling Supported:</span>
              <span style={{ textAlign: 'right' }}>
                {vehicle.supported_handling_types.join(', ')}
              </span>
            </div>
          </div>
        </div>

        {/* Location & Availability */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ fontSize: '0.95rem', margin: 0 }}>Station & Schedule</h4>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--border-line)',
              borderRadius: 'var(--radius-sm)',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              fontSize: '0.85rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>CURRENT BASE STATION</div>
              <div style={{ fontWeight: 700 }} className="mono-metric">
                {vehicle.current_lat.toFixed(4)}, {vehicle.current_lon.toFixed(4)}
              </div>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Availability Window: {formatDateTime(vehicle.available_from)} →{' '}
              {formatDateTime(vehicle.available_until)}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-line)' }}>
          <Button
            variant={isAvailable ? 'danger' : 'primary'}
            isLoading={isUpdating}
            onClick={toggleAvailability}
            style={{ width: '100%' }}
          >
            {isAvailable ? 'Mark Unavailable (Off-Duty/Repair)' : 'Mark Available for Coordination'}
          </Button>
        </div>
      </div>
    </Drawer>
  );
};
