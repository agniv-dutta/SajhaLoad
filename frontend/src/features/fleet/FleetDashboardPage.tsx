import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { Trip } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { EmptyState } from '../../components/ui/EmptyState';
import { MetricCard } from '../../components/ui/MetricCard';
import { TripDetailModal } from '../trips/TripDetailModal';
import {
  formatDateTime,
  formatDistance,
  formatDuration,
  formatPaise,
  formatPercent,
  formatWeight,
} from '../../lib/formatters';
import {
  selectUpcomingTrips,
  tripDepartureEta,
  tripEndpoints,
  tripStatusLabel,
} from './fleetTrips';
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Gauge,
  Package,
  RefreshCw,
  Route,
  Truck,
} from 'lucide-react';
import './fleet-dashboard.css';

type FleetFilter = 'ALL' | 'NEEDS_REVIEW' | 'CONFIRMED';

const FILTERS: { label: string; value: FleetFilter }[] = [
  { label: 'All upcoming', value: 'ALL' },
  { label: 'Needs review', value: 'NEEDS_REVIEW' },
  { label: 'Confirmed', value: 'CONFIRMED' },
];

function matchesFilter(trip: Trip, filter: FleetFilter): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'CONFIRMED') return trip.status === 'CONFIRMED';
  return trip.status === 'PROPOSED' || trip.status === 'AWAITING_APPROVAL';
}

function statusBadgeVariant(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'CONFIRMED') return 'success';
  if (status === 'CANCELLED' || status === 'REQUIRES_REASSIGNMENT') return 'danger';
  if (status === 'PROPOSED' || status === 'AWAITING_APPROVAL') return 'warning';
  return 'neutral';
}

export const FleetDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FleetFilter>('ALL');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const { data: trips = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['trips', 'fleet-upcoming'],
    queryFn: () => api.getTrips({ limit: 100 }),
  });

  const upcomingTrips = useMemo(() => selectUpcomingTrips(trips), [trips]);
  const visibleTrips = useMemo(
    () => upcomingTrips.filter((trip) => matchesFilter(trip, filter)),
    [filter, upcomingTrips]
  );

  const needsReview = upcomingTrips.filter(
    (trip) => trip.status === 'PROPOSED' || trip.status === 'AWAITING_APPROVAL'
  ).length;
  const committedVehicles = new Set(upcomingTrips.map((trip) => trip.vehicle_id)).size;
  const plannedCargoKg = upcomingTrips.reduce((total, trip) => total + trip.total_load_kg, 0);
  const nextDeparture = upcomingTrips[0] ? tripDepartureEta(upcomingTrips[0]) : null;

  const errorMessage =
    error instanceof Error ? error.message : 'Could not load trips from the backend.';

  return (
    <div className="fleet-page">
      <div className="fleet-header">
        <div>
          <div className="crate-tag" style={{ marginBottom: '4px' }}>
            FLEET OWNER DESK
          </div>
          <h1 style={{ fontSize: '1.65rem' }}>Fleet Owner Dashboard</h1>
          <p className="fleet-subtitle">
            Upcoming journeys across the demo fleet, ordered by planned departure. Review
            loads, route lengths and estimated trip costs before dispatch.
          </p>
        </div>

        <div className="fleet-header-actions">
          <Button
            variant="secondary"
            onClick={() => refetch()}
            leftIcon={<RefreshCw size={14} />}
          >
            Refresh Trips
          </Button>
          <Button
            variant="primary"
            onClick={() => navigate('/vehicles?action=new')}
            leftIcon={<Truck size={14} />}
          >
            List a Vehicle
          </Button>
        </div>
      </div>

      <Banner
        variant="info"
        title="Synthetic fleet view"
      >
        Trips and costs are simulated from the demo dataset. Cost figures are estimates
        based on configured vehicle rates, not transporter quotes or confirmed bookings.
      </Banner>

      {isError && (
        <Banner
          variant="danger"
          title="Fleet trips unavailable"
          action={
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          }
        >
          {errorMessage}
        </Banner>
      )}

      <div className="fleet-metrics">
        <MetricCard
          label="Upcoming Trips"
          value={isLoading ? '-' : upcomingTrips.length}
          subValue={
            isLoading
              ? 'Loading trips…'
              : nextDeparture
              ? `Next departure ${formatDateTime(nextDeparture)}`
              : 'No scheduled departure yet'
          }
          accent="turmeric"
          icon={<Route size={16} />}
        />
        <MetricCard
          label="Awaiting Review"
          value={isLoading ? '-' : needsReview}
          subValue="Proposed or awaiting approval"
          accent="guava"
          icon={<CalendarClock size={16} />}
        />
        <MetricCard
          label="Vehicles Committed"
          value={isLoading ? '-' : committedVehicles}
          subValue="Unique vehicles in upcoming trips"
          accent="leaf"
          icon={<Truck size={16} />}
        />
        <MetricCard
          label="Cargo Planned"
          value={isLoading ? '-' : formatWeight(plannedCargoKg)}
          subValue="Total load across upcoming trips"
          accent="jamun"
          icon={<Package size={16} />}
        />
      </div>

      <Card
        title="Upcoming Trips"
        subtitle="Active proposed and confirmed journeys only"
        action={
          <Badge variant={needsReview > 0 ? 'warning' : 'success'}>
            {upcomingTrips.length} trip{upcomingTrips.length === 1 ? '' : 's'}
          </Badge>
        }
      >
        <div className="fleet-toolbar">
          <div className="fleet-filters" role="group" aria-label="Filter upcoming trips">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`fleet-filter ${filter === option.value ? 'is-active' : ''}`}
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <span className="fleet-count">
            Showing {visibleTrips.length} of {upcomingTrips.length}
          </span>
        </div>

        {isLoading ? (
          <p className="fleet-loading" role="status">
            Loading upcoming trips…
          </p>
        ) : upcomingTrips.length === 0 ? (
          <EmptyState
            icon={<Route size={36} />}
            title="No upcoming trips"
            description="Run the optimiser to create proposed journeys for the synthetic fleet, or inspect the full dispatch board."
            action={
              <div className="fleet-empty-actions">
                <Button variant="primary" onClick={() => navigate('/optimise')}>
                  Run Optimisation →
                </Button>
                <Button variant="secondary" onClick={() => navigate('/trips')}>
                  Open Trips Board
                </Button>
              </div>
            }
          />
        ) : visibleTrips.length === 0 ? (
          <div className="fleet-empty-filter">
            <p>No upcoming trips match this filter.</p>
            <Button size="sm" variant="secondary" onClick={() => setFilter('ALL')}>
              Show all upcoming trips
            </Button>
          </div>
        ) : (
          <div className="fleet-trip-list">
            {visibleTrips.map((trip) => {
              const endpoints = tripEndpoints(trip);
              const departure = tripDepartureEta(trip);

              return (
                <article className="fleet-trip-card" key={trip.id}>
                  <div className="fleet-trip-main">
                    <div className="fleet-trip-heading">
                      <span className="mono-metric fleet-trip-code">{trip.trip_code}</span>
                      <Badge variant={statusBadgeVariant(trip.status)}>
                        {tripStatusLabel(trip.status)}
                      </Badge>
                    </div>

                    <div className="fleet-trip-route">
                      <span>{endpoints.origin}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                      <span>{endpoints.destination}</span>
                    </div>

                    <div className="fleet-trip-meta">
                      <span>
                        <Truck size={14} aria-hidden="true" />
                        {trip.vehicle_code || trip.vehicle_id}
                      </span>
                      <span>
                        <CalendarClock size={14} aria-hidden="true" />
                        {departure ? formatDateTime(departure) : 'Departure TBC'}
                      </span>
                      <span>
                        <Package size={14} aria-hidden="true" />
                        {trip.shipment_ids.length} shipment
                        {trip.shipment_ids.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  <div className="fleet-trip-figures">
                    <div className="fleet-figure">
                      <span>Load / capacity</span>
                      <strong className="mono-metric">
                        {formatWeight(trip.total_load_kg)} ·{' '}
                        {formatPercent(trip.capacity_utilisation_pct)}
                      </strong>
                    </div>
                    <div className="fleet-figure">
                      <span>Route</span>
                      <strong className="mono-metric">
                        {formatDistance(trip.total_distance_km)} ·{' '}
                        {formatDuration(trip.estimated_duration_minutes)}
                      </strong>
                    </div>
                    <div className="fleet-figure">
                      <span>Stops</span>
                      <strong className="mono-metric">
                        {endpoints.pickupCount} pickup{endpoints.pickupCount === 1 ? '' : 's'} /{' '}
                        {endpoints.deliveryCount}{' '}
                        {endpoints.deliveryCount === 1 ? 'delivery' : 'deliveries'}
                      </strong>
                    </div>
                    <div className="fleet-figure">
                      <span>Estimated cost</span>
                      <strong className="mono-metric fleet-cost">
                        {formatPaise(trip.estimated_total_cost_paise)}
                      </strong>
                    </div>
                  </div>

                  <div className="fleet-trip-action">
                    <Button
                      size="sm"
                      variant={
                        trip.status === 'CONFIRMED' ? 'secondary' : 'primary'
                      }
                      onClick={() => setSelectedTrip(trip)}
                      rightIcon={<ChevronRight size={14} />}
                    >
                      {trip.status === 'CONFIRMED' ? 'Inspect Trip' : 'Review Trip'}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>

      <div className="fleet-footer-note">
        <Gauge size={15} aria-hidden="true" />
        <span>
          Trip costs and ETAs are estimates from the synthetic routing model. A person must
          review and confirm a proposed trip before it becomes a dispatched journey.
        </span>
      </div>

      <TripDetailModal
        trip={selectedTrip}
        onClose={() => setSelectedTrip(null)}
        onActionComplete={() => refetch()}
      />
    </div>
  );
};
