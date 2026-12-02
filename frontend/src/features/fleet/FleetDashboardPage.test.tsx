import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { Trip } from '../../types';
import { FleetDashboardPage } from './FleetDashboardPage';

vi.mock('../../lib/api/client', () => ({
  api: {
    getTrips: vi.fn(),
  },
}));

vi.mock('../trips/TripDetailModal', () => ({
  TripDetailModal: () => null,
}));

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

const renderPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <FleetDashboardPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('Fleet Owner Dashboard', () => {
  beforeEach(() => {
    vi.mocked(api.getTrips).mockReset();
  });

  it('shows upcoming trips sorted by departure and excludes inactive trips', async () => {
    vi.mocked(api.getTrips).mockResolvedValue([
      makeTrip({
        id: 'later',
        trip_code: 'TRP-0002',
        status: 'CONFIRMED',
        vehicle_code: 'VH-002',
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
        id: 'completed',
        trip_code: 'TRP-0003',
        status: 'COMPLETED',
        stops: [],
      }),
      makeTrip({
        id: 'earlier',
        trip_code: 'TRP-0001',
        status: 'AWAITING_APPROVAL',
        vehicle_code: 'VH-001',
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
    ]);

    const { container } = renderPage();

    expect(
      await screen.findByRole('heading', { name: /fleet owner dashboard/i })
    ).toBeInTheDocument();

    expect(await screen.findByText('TRP-0001')).toBeInTheDocument();
    expect(screen.getByText('TRP-0002')).toBeInTheDocument();
    expect(screen.queryByText('TRP-0003')).not.toBeInTheDocument();
    expect(screen.getByText('Awaiting approval')).toBeInTheDocument();

    const renderedCodes = Array.from(container.querySelectorAll('.fleet-trip-code')).map(
      (node) => node.textContent
    );
    expect(renderedCodes).toEqual(['TRP-0001', 'TRP-0002']);
  });

  it('explains when there are no upcoming trips', async () => {
    vi.mocked(api.getTrips).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('No upcoming trips')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /run optimisation/i })).toBeInTheDocument();
  });
});
