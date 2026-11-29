import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { Vehicle } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { VehicleDetailDrawer } from './VehicleDetailDrawer';
import { CreateVehicleModal } from './CreateVehicleModal';
import { formatWeight, formatPaise } from '../../lib/formatters';
import { DEFAULT_DEMO_LOCATIONS } from '../../lib/constants';
import { Truck, RotateCcw, Search } from 'lucide-react';

export const VehiclesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const isCreateOpen = searchParams.get('action') === 'new';

  const { data: vehicles = [], isLoading, refetch } = useQuery({
    queryKey: ['vehicles', typeFilter],
    queryFn: () =>
      api.getVehicles({
        vehicle_type: typeFilter === 'ALL' ? undefined : typeFilter,
      }),
  });

  const filteredVehicles = vehicles.filter((v) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      v.vehicle_code.toLowerCase().includes(term) ||
      v.operator_name.toLowerCase().includes(term) ||
      v.vehicle_type.toLowerCase().includes(term)
    );
  });

  const getLocationName = (lat: number, lon: number) => {
    const loc = DEFAULT_DEMO_LOCATIONS.find(
      (l) => Math.abs(l.latitude - lat) < 0.05 && Math.abs(l.longitude - lon) < 0.05
    );
    return loc ? loc.name : `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div className="crate-tag" style={{ marginBottom: '4px' }}>
            REGIONAL FLEET DESK
          </div>
          <h1 style={{ fontSize: '1.65rem' }}>Vehicles & Fleet Capacity</h1>
          <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Inspect available cargo carriers, payload limits, base stations and operating cost rules.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Button
            variant="secondary"
            onClick={() => refetch()}
            leftIcon={<RotateCcw size={14} />}
          >
            Refresh Fleet
          </Button>
          <Button
            variant="primary"
            onClick={() => setSearchParams({ action: 'new' })}
            leftIcon={<Truck size={14} />}
          >
            List a Vehicle
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--color-ink-muted)' }}
            />
            <input
              type="text"
              placeholder="Search vehicle code, driver or type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px 8px 32px',
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.85rem',
                backgroundColor: '#FFFFFF',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              VEHICLE TYPE:
            </span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              style={{
                padding: '6px 10px',
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.82rem',
                backgroundColor: '#FFF',
              }}
            >
              <option value="ALL">All Types</option>
              <option value="MINI_TRUCK">Tata Ace / Mini Truck</option>
              <option value="PICKUP">Pickup (Bolero)</option>
              <option value="TEMPO">Three-Wheeler Tempo</option>
              <option value="TRACTOR_TROLLEY">Tractor Trolley</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Vehicles Grid */}
      {filteredVehicles.length === 0 && !isLoading ? (
        <EmptyState
          icon={<Truck size={36} />}
          title="No vehicles found in this sector"
          description="Try resetting search filters or list a new vehicle via the fleet desk."
          action={
            <Button variant="primary" onClick={() => setSearchParams({ action: 'new' })}>
              List a Vehicle
            </Button>
          }
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '16px',
          }}
        >
          {filteredVehicles.map((v) => (
            <div
              key={v.id}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                padding: '16px',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                cursor: 'pointer',
                transition: 'border-color 0.15s ease',
              }}
              onClick={() => setSelectedVehicle(v)}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-turmeric)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-line)')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="mono-metric" style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                    {v.vehicle_code}
                  </span>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{v.vehicle_type}</div>
                </div>
                <Badge variant={v.status === 'AVAILABLE' ? 'success' : v.status === 'UNAVAILABLE' ? 'danger' : 'warning'}>
                  {v.status}
                </Badge>
              </div>

              {/* Payload Meter */}
              <div
                style={{
                  backgroundColor: '#FAF5EA',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-line)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Payload Limit:</span>
                  <strong className="mono-metric">{formatWeight(v.capacity_kg)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginTop: '4px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Assigned Status:</span>
                  <span>{v.active_trip_id ? 'Assigned to Trip' : 'Free / Available'}</span>
                </div>
              </div>

              {/* Base & Driver */}
              <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Base: </span>
                  <strong>{getLocationName(v.current_lat, v.current_lon)}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Driver: </span>
                  <span>{v.operator_name}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Rates: </span>
                  <span className="mono-metric">
                    {formatPaise(v.fixed_trip_cost_paise)} base + {formatPaise(v.cost_per_km_paise)}/km
                  </span>
                </div>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedVehicle(v);
                  }}
                  style={{ width: '100%' }}
                >
                  Inspect Capacity & Route →
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Vehicle Inspection Drawer */}
      <VehicleDetailDrawer
        vehicle={selectedVehicle}
        onClose={() => setSelectedVehicle(null)}
        onUpdated={() => {
          refetch();
          setSelectedVehicle(null);
        }}
      />

      {/* Create Modal */}
      <CreateVehicleModal
        isOpen={isCreateOpen}
        onClose={() => setSearchParams({})}
        onSuccess={() => {
          refetch();
          setSearchParams({});
        }}
      />
    </div>
  );
};
