import React, { useState } from 'react';
import { Drawer } from '../../components/ui/Drawer';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Vehicle } from '../../types';
import { formatWeight, formatPaise, formatPercent } from '../../lib/formatters';
import { DEFAULT_DEMO_LOCATIONS } from '../../lib/constants';
import { api } from '../../lib/api/client';
import { useToast } from '../../components/feedback/ToastContext';
import { Truck, CheckCircle, AlertTriangle, ShieldCheck } from 'lucide-react';

export interface VehicleDetailDrawerProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onUpdated: () => void;
}

export const VehicleDetailDrawer: React.FC<VehicleDetailDrawerProps> = ({
  vehicle,
  onClose,
  onUpdated,
}) => {
  const { showToast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);

  if (!vehicle) return null;

  const location =
    vehicle.current_location ||
    DEFAULT_DEMO_LOCATIONS.find((l) => l.id === vehicle.current_location_id);

  const toggleAvailability = async () => {
    setIsUpdating(true);
    try {
      const newStatus = vehicle.is_available ? false : true;
      await api.updateVehicle(vehicle.id, {
        is_available: newStatus,
        status: newStatus ? 'AVAILABLE' : 'UNAVAILABLE',
      });
      showToast({
        type: 'success',
        title: 'Availability Updated',
        message: `${vehicle.code} is now marked ${newStatus ? 'AVAILABLE' : 'UNAVAILABLE'}.`,
      });
      onUpdated();
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: err.message || 'Could not update vehicle availability.',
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
              {vehicle.code}
            </span>
            <Badge variant={vehicle.is_available ? 'success' : 'danger'}>
              {vehicle.status}
            </Badge>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            {vehicle.operator_name} • {vehicle.operator_contact}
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
              {formatWeight(vehicle.payload_capacity_kg)}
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
                width: vehicle.assigned_trip_id ? '80%' : '0%',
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
              <span className="mono-metric">{formatPaise(vehicle.fixed_cost_paise)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Per Kilometre Rate:</span>
              <span className="mono-metric">{formatPaise(vehicle.per_km_cost_paise)} / km</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Surcharge:</span>
              <span className="mono-metric">{vehicle.surcharge_percentage}%</span>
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
              <div style={{ fontWeight: 700 }}>{location?.name || vehicle.current_location_id}</div>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Availability Window: {vehicle.available_from?.slice(0, 10)} to {vehicle.available_until?.slice(0, 10)}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-line)' }}>
          <Button
            variant={vehicle.is_available ? 'danger' : 'primary'}
            isLoading={isUpdating}
            onClick={toggleAvailability}
            style={{ width: '100%' }}
          >
            {vehicle.is_available ? 'Mark Unavailable (Off-Duty/Repair)' : 'Mark Available for Coordination'}
          </Button>
        </div>
      </div>
    </Drawer>
  );
};
