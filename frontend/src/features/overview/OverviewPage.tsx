import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { MetricCard } from '../../components/ui/MetricCard';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { RouteMap } from '../../components/maps/RouteMap';
import { CommodityTag } from '../../components/ui/CommodityTag';
import { formatPaise, formatPercent, formatDateTime } from '../../lib/formatters';
import { DEFAULT_DEMO_LOCATIONS } from '../../lib/constants';
import { Sparkles, Package, Truck, AlertTriangle, ArrowRight, Route, RotateCcw } from 'lucide-react';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();

  const { data: summary, isLoading, isError, refetch } = useQuery({
    queryKey: ['demoSummary'],
    queryFn: () => api.getDemoSummary(),
    refetchInterval: 15000,
  });

  const { data: shipments = [] } = useQuery({
    queryKey: ['shipments'],
    queryFn: () => api.getShipments({ limit: 10 }),
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => api.getVehicles({ limit: 10 }),
  });

  const { data: trips = [] } = useQuery({
    queryKey: ['trips'],
    queryFn: () => api.getTrips({ limit: 5 }),
  });

  const mapMarkers = DEFAULT_DEMO_LOCATIONS.map((loc) => ({
    id: loc.id,
    lat: loc.latitude,
    lng: loc.longitude,
    title: loc.name,
    type: (loc.type === 'MANDI' ? 'MANDI' : loc.type === 'VILLAGE' ? 'PICKUP' : 'ORIGIN') as any,
    subtitle: `${loc.type} (${loc.region})`,
  }));

  const unassignedShipments = shipments.filter((s) => s.status === 'AVAILABLE');
  const pendingTrips = trips.filter((t) => t.status === 'AWAITING_APPROVAL' || t.status === 'PROPOSED');
  const unavailableVehicles = vehicles.filter((v) => !v.is_available || v.status === 'UNAVAILABLE');

  const isEmptyState = !summary || summary.shipment_count === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div className="crate-tag" style={{ marginBottom: '4px' }}>
            COORDINATION DESK
          </div>
          <h1 style={{ fontSize: '1.65rem' }}>Field Overview</h1>
          <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Real-time consolidation status for agricultural produce across the Nashik mandi network.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Button
            variant="secondary"
            onClick={() => refetch()}
            leftIcon={<RotateCcw size={14} />}
          >
            Refresh Data
          </Button>
          <Button
            variant="primary"
            onClick={() => navigate('/optimise')}
            leftIcon={<Sparkles size={16} />}
          >
            Run Optimisation
          </Button>
        </div>
      </div>

      {/* Metrics Row (Populated strictly from backend APIs) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <MetricCard
          label="Available Loads"
          value={isLoading ? '-' : summary?.available_shipment_count ?? unassignedShipments.length}
          subValue={`${summary?.shipment_count ?? shipments.length} total registered`}
          accent="turmeric"
          icon={<Package size={16} />}
        />
        <MetricCard
          label="Available Vehicles"
          value={isLoading ? '-' : summary?.available_vehicle_count ?? (vehicles.length - unavailableVehicles.length)}
          subValue={`${summary?.vehicle_count ?? vehicles.length} active fleet`}
          accent="leaf"
          icon={<Truck size={16} />}
        />
        <MetricCard
          label="Proposed Trips"
          value={isLoading ? '-' : summary?.trip_count ?? trips.length}
          subValue={`${pendingTrips.length} awaiting approval`}
          accent="jamun"
          icon={<Route size={16} />}
        />
        <MetricCard
          label="Unassigned Loads"
          value={isLoading ? '-' : summary?.unassigned_count ?? unassignedShipments.length}
          subValue="Feasibility check required"
          accent="guava"
          icon={<AlertTriangle size={16} />}
        />
        <MetricCard
          label="Capacity Utilisation"
          value={isLoading ? '-' : formatPercent(summary?.average_capacity_utilization_pct ?? 0)}
          subValue="Weighted average"
          accent="leaf"
        />
        <MetricCard
          label="Planned Freight"
          value={isLoading ? '-' : formatPaise(summary?.planned_freight_cost_paise ?? 0)}
          subValue="Consolidated estimate"
          accent="jamun"
        />
      </div>

      {isEmptyState && !isLoading && (
        <EmptyState
          icon={<Package size={36} />}
          title="No loads or vehicles in the field yet"
          description="The local operational database is currently unseeded. Seed the synthetic Nashik dataset to view consolidation opportunities."
          action={
            <Button variant="primary" onClick={() => navigate('/demo-data')}>
              Seed Demo Dataset →
            </Button>
          }
        />
      )}

      {/* Main Operational Split */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '16px' }} className="overview-split">
        {/* Map & Corridor Canvas */}
        <Card
          title="Regional Produce Corridor Atlas"
          subtitle="Nashik APMC Mandi Hub & Village Collection Centers"
          action={
            <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              Source: {summary?.distance_source || 'Synthetic Matrix'}
            </span>
          }
        >
          <RouteMap markers={mapMarkers} height="360px" />
        </Card>

        {/* Needs Attention Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card
            title="Needs Attention"
            subtitle="Shipments, trips & vehicles requiring operator action"
            action={
              <Badge variant={unassignedShipments.length > 0 ? 'warning' : 'success'}>
                {unassignedShipments.length} Action Items
              </Badge>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {pendingTrips.length > 0 && (
                <div
                  style={{
                    backgroundColor: '#FFF8E6',
                    border: '1px solid #E8CA7A',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#6E4902' }}>
                      {pendingTrips.length} Proposed Trip(s) Awaiting Approval
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#875806' }}>
                      Solver has scheduled consolidated journeys. Transporter confirmation required.
                    </div>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/trips')}>
                    Review
                  </Button>
                </div>
              )}

              {unassignedShipments.length > 0 && (
                <div
                  style={{
                    backgroundColor: '#FAF5EA',
                    border: '1px solid var(--border-line)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                      {unassignedShipments.length} Unassigned Shipment(s)
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Loads waiting for feasible vehicle capacity or next optimization window.
                    </div>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/shipments')}>
                    View
                  </Button>
                </div>
              )}

              {unavailableVehicles.length > 0 && (
                <div
                  style={{
                    backgroundColor: '#FDECE9',
                    border: '1px solid #F2BFB6',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#A83B26' }}>
                      {unavailableVehicles.length} Vehicle(s) Unavailable
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#A83B26' }}>
                      Vehicles marked for maintenance or off-duty.
                    </div>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/vehicles')}>
                    Inspect
                  </Button>
                </div>
              )}

              {pendingTrips.length === 0 && unassignedShipments.length === 0 && unavailableVehicles.length === 0 && (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  ✓ All active shipments and vehicles are coordinated.
                </div>
              )}
            </div>
          </Card>

          {/* Quick Actions Card */}
          <Card title="Quick Actions">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/shipments?action=new')}
                leftIcon={<Package size={14} />}
              >
                Create Load
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/assistant')}
                leftIcon={<Sparkles size={14} />}
              >
                Ask Assistant
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/trips')}
                leftIcon={<Route size={14} />}
              >
                Dispatches
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/demo-data')}
                leftIcon={<RotateCcw size={14} />}
              >
                Reset / Seed
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
