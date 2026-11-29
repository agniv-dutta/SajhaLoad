import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { Trip, TripStatus } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { TripDetailModal } from './TripDetailModal';
import { formatDistance, formatPaise, formatWeight, formatDateTime } from '../../lib/formatters';
import { Route, RotateCcw, ArrowRight } from 'lucide-react';

export const TripsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const queryTripId = searchParams.get('trip_id');

  const { data: trips = [], isLoading, refetch } = useQuery({
    queryKey: ['trips', activeTab],
    queryFn: () =>
      api.getTrips({
        status: activeTab === 'ALL' ? undefined : activeTab,
      }),
  });

  // Automatically select trip if query parameter exists
  React.useEffect(() => {
    if (queryTripId && trips.length > 0) {
      const match = trips.find((t) => t.id === queryTripId);
      if (match) setSelectedTrip(match);
    }
  }, [queryTripId, trips]);

  // Tab values must match the backend TripStatus enum exactly.
  const tabs: { label: string; value: TripStatus | 'ALL' }[] = [
    { label: 'All Trips', value: 'ALL' },
    { label: 'Proposed', value: 'PROPOSED' },
    { label: 'Awaiting Approval', value: 'AWAITING_APPROVAL' },
    { label: 'Confirmed', value: 'CONFIRMED' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Cancelled', value: 'CANCELLED' },
    { label: 'Requires Reassignment', value: 'REQUIRES_REASSIGNMENT' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div className="crate-tag" style={{ marginBottom: '4px' }}>
            CORRIDOR DISPATCH BOARD
          </div>
          <h1 style={{ fontSize: '1.65rem' }}>Trips & Consolidated Dispatches</h1>
          <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Review proposed multi-stop journeys, confirm driver assignments, and inspect cost allocations.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={() => refetch()}
          leftIcon={<RotateCcw size={14} />}
        >
          Refresh Trips
        </Button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid var(--border-line)', overflowX: 'auto' }}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              style={{
                padding: '8px 16px',
                fontSize: '0.85rem',
                fontWeight: isActive ? 700 : 500,
                color: isActive ? 'var(--color-jamun-ink)' : 'var(--text-muted)',
                borderBottom: isActive ? '3px solid var(--color-turmeric)' : '3px solid transparent',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Trips Cards Grid */}
      {trips.length === 0 && !isLoading ? (
        <EmptyState
          icon={<Route size={36} />}
          title="No trips in this status"
          description="Run the solver on the Optimise Loads page to generate consolidated multi-stop trip proposals."
          action={
            <Button variant="primary" onClick={() => (window.location.href = '/optimise')}>
              Run Load Optimisation →
            </Button>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {trips.map((trip) => {
            const isPending = trip.status === 'PROPOSED' || trip.status === 'AWAITING_APPROVAL';
            return (
              <div
                key={trip.id}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-line)',
                  borderLeft: `4px solid ${
                    trip.status === 'CONFIRMED' || trip.status === 'COMPLETED'
                      ? 'var(--color-leaf)'
                      : trip.status === 'CANCELLED' || trip.status === 'REQUIRES_REASSIGNMENT'
                      ? 'var(--color-guava)'
                      : 'var(--color-turmeric)'
                  }`,
                  borderRadius: 'var(--radius-sm)',
                  padding: '16px 20px',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  cursor: 'pointer',
                }}
                onClick={() => setSelectedTrip(trip)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <span className="mono-metric" style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                      {trip.trip_code}
                    </span>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Vehicle: <strong>{trip.vehicle_code || trip.vehicle_id}</strong> • Created:{' '}
                      {formatDateTime(trip.created_at)}
                    </div>
                  </div>
                  <Badge
                    variant={
                      trip.status === 'CONFIRMED' || trip.status === 'COMPLETED'
                        ? 'success'
                        : trip.status === 'CANCELLED' || trip.status === 'REQUIRES_REASSIGNMENT'
                        ? 'danger'
                        : 'warning'
                    }
                  >
                    {trip.status}
                  </Badge>
                </div>

                {/* Stops preview */}
                <div
                  style={{
                    backgroundColor: '#FAF5EA',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-line)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.78rem',
                  }}
                >
                  <span style={{ fontWeight: 700, color: 'var(--color-jamun-ink)' }}>Stops ({trip.stops?.length || 0}):</span>
                  {trip.stops?.map((st) => (
                    <span key={st.seq} style={{ color: 'var(--text-primary)' }}>
                      #{st.seq} {st.location}
                    </span>
                  ))}
                </div>

                {/* Economics row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div className="mono-metric" style={{ fontSize: '0.88rem' }}>
                    Distance: <strong>{formatDistance(trip.total_distance_km)}</strong> • Load:{' '}
                    <strong>{formatWeight(trip.total_load_kg)}</strong> • Est. Cost:{' '}
                    <strong style={{ color: 'var(--color-leaf)' }}>{formatPaise(trip.estimated_total_cost_paise)}</strong>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button
                      size="sm"
                      variant={isPending ? 'primary' : 'secondary'}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTrip(trip);
                      }}
                      rightIcon={<ArrowRight size={14} />}
                    >
                      {isPending ? 'Review & Approve' : 'Inspect Dispatch'}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail / Action Modal */}
      <TripDetailModal
        trip={selectedTrip}
        onClose={() => {
          setSelectedTrip(null);
          setSearchParams({});
        }}
        onActionComplete={() => refetch()}
      />
    </div>
  );
};
