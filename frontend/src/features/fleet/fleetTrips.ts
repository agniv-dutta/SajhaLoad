import { Trip } from '../../types';

/**
 * A trip is considered "upcoming" while it is still part of the active
 * planning/dispatch lifecycle. Completed, cancelled and disrupted trips are
 * intentionally excluded so the fleet dashboard stays action-oriented.
 */
export const UPCOMING_TRIP_STATUSES = ['PROPOSED', 'AWAITING_APPROVAL', 'CONFIRMED'] as const;

const UPCOMING_TRIP_STATUS_SET = new Set<string>(UPCOMING_TRIP_STATUSES);

export function isUpcomingTrip(trip: Trip): boolean {
  return UPCOMING_TRIP_STATUS_SET.has(trip.status);
}

/**
 * Earliest planned ETA across a trip's stops. The solver emits a START stop
 * before pickups, so this doubles as the planned departure time.
 */
export function tripDepartureEta(trip: Trip): string | null {
  const etas = (trip.stops ?? [])
    .map((stop) => stop.eta)
    .filter((eta): eta is string => Boolean(eta))
    .filter((eta) => Number.isFinite(new Date(eta).getTime()))
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  return etas[0] ?? null;
}

/**
 * Numeric departure timestamp used for ordering. Returns null when the trip
 * has no usable ETA so those trips sort after scheduled departures.
 */
export function tripDepartureTimestamp(trip: Trip): number | null {
  const eta = tripDepartureEta(trip);
  return eta === null ? null : new Date(eta).getTime();
}

/**
 * Return only active trips, sorted by the soonest planned departure. Trips
 * without a usable departure timestamp sort last, with trip code as a stable
 * tie-breaker so the UI does not jump between renders.
 */
export function selectUpcomingTrips(trips: Trip[]): Trip[] {
  return trips
    .filter(isUpcomingTrip)
    .sort((a, b) => {
      const aDeparture = tripDepartureTimestamp(a);
      const bDeparture = tripDepartureTimestamp(b);

      if (aDeparture === null && bDeparture === null) {
        return a.trip_code.localeCompare(b.trip_code);
      }
      if (aDeparture === null) return 1;
      if (bDeparture === null) return -1;
      return aDeparture - bDeparture || a.trip_code.localeCompare(b.trip_code);
    });
}

export interface TripEndpoints {
  origin: string;
  destination: string;
  pickupCount: number;
  deliveryCount: number;
}

/**
 * Derive a human-readable route from the ordered stops without inventing
 * location data. Uses the first pickup and final delivery when available,
 * falling back to the route's start/end stops.
 */
export function tripEndpoints(trip: Trip): TripEndpoints {
  const stops = trip.stops ?? [];
  const pickups = stops.filter((stop) => stop.kind === 'PICKUP');
  const deliveries = stops.filter((stop) => stop.kind === 'DELIVERY');

  const origin =
    pickups[0]?.location ??
    stops.find((stop) => stop.kind === 'START')?.location ??
    stops[0]?.location ??
    'Route pending';

  const destination =
    deliveries[deliveries.length - 1]?.location ??
    stops.find((stop) => stop.kind === 'END')?.location ??
    stops[stops.length - 1]?.location ??
    'Route pending';

  return {
    origin,
    destination,
    pickupCount: pickups.length,
    deliveryCount: deliveries.length,
  };
}

export const TRIP_STATUS_LABELS: Record<string, string> = {
  PROPOSED: 'Proposed',
  AWAITING_APPROVAL: 'Awaiting approval',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
  REQUIRES_REASSIGNMENT: 'Requires reassignment',
};

export function tripStatusLabel(status: string): string {
  return TRIP_STATUS_LABELS[status] ?? status.replaceAll('_', ' ');
}
