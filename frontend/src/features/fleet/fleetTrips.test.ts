import { describe, expect, it } from 'vitest';
import { Trip } from '../../types';
import {
  selectUpcomingTrips,
  tripDepartureEta,
  tripEndpoints,
  tripStatusLabel,
} from './fleetTrips';

const makeTrip = (overrides: Partial<Trip> = {}): Trip => ({
  id: 'trip-1',
  trip_code: 'TRP-0001',
  vehicle_id: 'vehicle-1',
  vehicle_code: 'VH-001',
  optimisation_run_id: null,
  status: 'PROPOSED',
  requires_human_approval: true,
  total_load_kg: 500,
  capacity_utilisation_pct: 50,
  total_distance_km: 40,
  estimated_duration_minutes: 90,
  estimated_total_cost_paise: 250000,
  estimated_total_cost_inr: '2500.00',
  shipment_ids: ['shipment-1'],
  ordered_stops: [],
  is_synthetic: true,
  created_at: '2026-01-01T08:00:00Z',
  updated_at: '2026-01-01T08:00:00Z',
  stops: [],
  allocations: [],
  ...overrides,
});

describe('fleet upcoming trip helpers', () => {
  it('keeps only active proposed, awaiting-approval and confirmed trips', () => {
    const trips = [
      makeTrip({ id: 'proposed', status: 'PROPOSED' }),
      makeTrip({ id: 'awaiting', status: 'AWAITING_APPROVAL' }),
      makeTrip({ id: 'confirmed', status: 'CONFIRMED' }),
      makeTrip({ id: 'completed', status: 'COMPLETED' }),
      makeTrip({ id: 'cancelled', status: 'CANCELLED' }),
      makeTrip({ id: 'disrupted', status: 'REQUIRES_REASSIGNMENT' }),
    ];

    expect(selectUpcomingTrips(trips).map((trip) => trip.id)).toEqual([
      'proposed',
      'awaiting',
      'confirmed',
    ]);
  });

  it('orders upcoming trips by soonest planned departure and puts missing ETAs last', () => {
    const trips = [
      makeTrip({
        id: 'later',
        trip_code: 'TRP-0003',
        stops: [
          {
            seq: 1,
            kind: 'START',
            location: 'Depot',
            lat: 20,
            lon: 74,
            shipment_id: null,
            shipment_reference: null,
            eta: '2026-01-02T12:00:00Z',
          },
        ],
      }),
      makeTrip({
        id: 'earlier',
        trip_code: 'TRP-0002',
        stops: [
          {
            seq: 1,
            kind: 'START',
            location: 'Depot',
            lat: 20,
            lon: 74,
            shipment_id: null,
            shipment_reference: null,
            eta: '2026-01-02T07:00:00Z',
          },
        ],
      }),
      makeTrip({
        id: 'no-eta',
        trip_code: 'TRP-0001',
        created_at: '2026-01-01T08:00:00Z',
      }),
    ];

    expect(selectUpcomingTrips(trips).map((trip) => trip.id)).toEqual([
      'earlier',
      'later',
      'no-eta',
    ]);
  });

  it('derives departure from the earliest stop ETA', () => {
    const trip = makeTrip({
      stops: [
        {
          seq: 1,
          kind: 'START',
          location: 'Depot',
          lat: 20,
          lon: 74,
          shipment_id: null,
          shipment_reference: null,
          eta: '2026-01-02T08:00:00Z',
        },
        {
          seq: 2,
          kind: 'PICKUP',
          location: 'Farm',
          lat: 20.1,
          lon: 74.1,
          shipment_id: 'shipment-1',
          shipment_reference: 'SH-0001',
          eta: '2026-01-02T09:00:00Z',
        },
      ],
    });

    expect(tripDepartureEta(trip)).toBe('2026-01-02T08:00:00Z');
  });

  it('derives route endpoints and load counts from ordered stops', () => {
    const trip = makeTrip({
      stops: [
        {
          seq: 1,
          kind: 'START',
          location: 'Depot',
          lat: 20,
          lon: 74,
          shipment_id: null,
          shipment_reference: null,
          eta: null,
        },
        {
          seq: 2,
          kind: 'PICKUP',
          location: 'Farm A',
          lat: 20.1,
          lon: 74.1,
          shipment_id: 'shipment-1',
          shipment_reference: 'SH-0001',
          eta: null,
        },
        {
          seq: 3,
          kind: 'PICKUP',
          location: 'Farm B',
          lat: 20.2,
          lon: 74.2,
          shipment_id: 'shipment-2',
          shipment_reference: 'SH-0002',
          eta: null,
        },
        {
          seq: 4,
          kind: 'DELIVERY',
          location: 'Mandi A',
          lat: 20.3,
          lon: 74.3,
          shipment_id: 'shipment-1',
          shipment_reference: 'SH-0001',
          eta: null,
        },
        {
          seq: 5,
          kind: 'DELIVERY',
          location: 'Mandi B',
          lat: 20.4,
          lon: 74.4,
          shipment_id: 'shipment-2',
          shipment_reference: 'SH-0002',
          eta: null,
        },
      ],
    });

    expect(tripEndpoints(trip)).toEqual({
      origin: 'Farm A',
      destination: 'Mandi B',
      pickupCount: 2,
      deliveryCount: 2,
    });
  });

  it('formats trip statuses without leaking enum underscores', () => {
    expect(tripStatusLabel('AWAITING_APPROVAL')).toBe('Awaiting approval');
    expect(tripStatusLabel('REQUIRES_REASSIGNMENT')).toBe('Requires reassignment');
  });
});
