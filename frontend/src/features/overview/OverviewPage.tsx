import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { MetricCard } from '../../components/ui/MetricCard';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { EmptyState } from '../../components/ui/EmptyState';
import { RouteMap, MapMarkerItem } from '../../components/maps/RouteMap';
import { DEFAULT_DEMO_LOCATIONS } from '../../lib/constants';
import { Sparkles, Package, Truck, Route, RotateCcw } from 'lucide-react';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();

  const { data: summary, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['demo-summary'],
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

  const mapMarkers: MapMarkerItem[] = DEFAULT_DEMO_LOCATIONS.map((loc) => ({
    id: loc.id,
    lat: loc.latitude,
    lng: loc.longitude,
    title: loc.name,
    type: loc.type === 'MANDI' ? 'MANDI' : loc.type === 'VILLAGE' ? 'PICKUP' : 'ORIGIN',
    subtitle: `${loc.type} (${loc.region})`,
  }));

  const unassignedShipments = shipments.filter((s) => s.status === 'AVAILABLE');
  const pendingTrips = trips.filter((t) => t.status === 'AWAITING_APPROVAL' || t.status === 'PROPOSED');
  const unavailableVehicles = vehicles.filter((v) => v.status === 'UNAVAILABLE');
  const actionItems = pendingTrips.length + unassignedShipments.length + unavailableVehicles.length;

  const isEmptyState = !isLoading && summary !== undefined && summary.shipments === 0;
  const summaryUnavailable = isError && !summary;

  /**
   * DemoSummary numbers are non-optional once loaded. Render '-' while the
   * summary is loading or the backend is unreachable, and only fall back to
   * list-derived counts when neither has happened.
   */
  const statValue = (summaryValue: number | undefined, fallback: number): string | number => {
    if (isLoading) return '-';
    if (summaryValue !== undefined) return summaryValue;
    return isError ? '-' : fallback;
  };

  /** Sub-labels explain loading / backend-unavailable instead of showing zeros. */
  const statNote = (note: string): string => {
    if (isLoading) return 'Loading…';
    if (summaryUnavailable) return 'Backend unavailable';
    return note;
  };

  const seedDisplay = isLoading || summaryUnavailable ? '-' : summary?.seed ?? '—';

  const errorMessage =
    error instanceof Error ? error.message : 'Could not load the coordination summary from the backend.';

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

      {/* Backend unreachable / refresh failure */}
      {isError && (
        <Banner
          variant="danger"
          title={summary ? 'Summary refresh failed' : 'Backend unavailable'}
          action={
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          }
        >
          {errorMessage}
        </Banner>
      )}

      {/* Metrics Row (Populated strictly from backend APIs) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <MetricCard
          label="Available Loads"
          value={statValue(summary?.available_shipments, unassignedShipments.length)}
          subValue={statNote(`${summary?.shipments ?? shipments.length} total registered`)}
          accent="turmeric"
          icon={<Package size={16} />}
        />
        <MetricCard
          label="Available Vehicles"
          value={statValue(summary?.available_vehicles, vehicles.length - unavailableVehicles.length)}
          subValue={statNote(`${summary?.vehicles ?? vehicles.length} active fleet`)}
          accent="leaf"
          icon={<Truck size={16} />}
        />
        <MetricCard
          label="Trips Planned"
          value={statValue(summary?.trips, trips.length)}
          subValue={statNote(`${pendingTrips.length} awaiting approval`)}
          accent="jamun"
          icon={<Route size={16} />}
        />
        <MetricCard
          label="Optimisation Runs"
          value={statValue(summary?.optimisation_runs, 0)}
          subValue={statNote('Recorded solver runs')}
          accent="guava"
          icon={<Sparkles size={16} />}
        />
        <MetricCard
          label="Dataset Seed"
          value={seedDisplay}
          subValue={statNote(summary?.region_label ? `Region: ${summary.region_label}` : 'Reproducible dataset')}
          accent="leaf"
          icon={<RotateCcw size={16} />}
        />
      </div>

      {isEmptyState && (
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
              Region: {summary?.region_label ?? '—'}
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
              <Badge variant={actionItems > 0 ? 'warning' : 'success'}>
                {actionItems} Action Items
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

              {actionItems === 0 && (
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
