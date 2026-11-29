import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api/client';
import { BackhaulCandidate, BackhaulResponse, Trip } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CommodityTag } from '../../components/ui/CommodityTag';
import { Banner } from '../../components/ui/Banner';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDistance, formatDuration, formatPaise, formatWeight } from '../../lib/formatters';
import { RotateCcw, Truck, CheckCircle2 } from 'lucide-react';

export const BackhaulPage: React.FC = () => {
  const [selectedTripId, setSelectedTripId] = useState<string>('');

  const { data: trips = [] } = useQuery({
    queryKey: ['trips'],
    queryFn: () => api.getTrips(),
  });

  React.useEffect(() => {
    if (!selectedTripId && trips.length > 0) {
      setSelectedTripId(trips[0].id);
    }
  }, [trips, selectedTripId]);

  const {
    data: backhaul,
    isLoading,
    refetch,
  } = useQuery<BackhaulResponse | null>({
    queryKey: ['backhaulCandidates', selectedTripId],
    queryFn: () => (selectedTripId ? api.getBackhaulCandidates(selectedTripId) : Promise.resolve(null)),
    enabled: Boolean(selectedTripId),
  });

  const candidates: BackhaulCandidate[] = backhaul?.candidates || [];
  const selectedTrip = trips.find((t) => t.id === selectedTripId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1080px' }}>
      <div>
        <div className="crate-tag" style={{ marginBottom: '4px' }}>
          EMPTY RUN ELIMINATION
        </div>
        <h1 style={{ fontSize: '1.75rem' }}>Find a compatible load for the return journey.</h1>
        <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Identify farm consignments moving back along the vehicle's return route to eliminate deadhead kilometres.
        </p>
      </div>

      <Banner variant="info" title="Non-Binding Recommendation Engine">
        {backhaul?.disclaimer ||
          'Backhaul matches are advisory suggestions ranked by added detour distance and timing compatibility. They are not automatically booked or attached to the confirmed trip manifest.'}
      </Banner>

      <Card title="Select Primary Dispatch Journey to Match">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: '260px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              COMPLETED OR CONFIRMED TRIP
            </label>
            <select
              value={selectedTripId}
              onChange={(e) => setSelectedTripId(e.target.value)}
              style={{
                width: '100%',
                marginTop: '4px',
                padding: '8px 10px',
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: '#FFF',
                fontSize: '0.85rem',
              }}
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.trip_code} • Vehicle: {t.vehicle_code || t.vehicle_id} ({t.status})
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="secondary"
            onClick={() => refetch()}
            leftIcon={<RotateCcw size={14} />}
            style={{ marginTop: '18px' }}
          >
            Find Candidates
          </Button>
        </div>

        {selectedTrip && (
          <div
            style={{
              marginTop: '12px',
              padding: '10px 14px',
              backgroundColor: '#FAF5EA',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-line)',
              fontSize: '0.82rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Current Vehicle: </span>
              <strong>{selectedTrip.vehicle_code || selectedTrip.vehicle_id}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Original Route Distance: </span>
              <strong className="mono-metric">{formatDistance(selectedTrip.total_distance_km)}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Trip Status: </span>
              <Badge variant="neutral">{selectedTrip.status}</Badge>
            </div>
            {backhaul && (
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Remaining Capacity: </span>
                <strong className="mono-metric">{formatWeight(backhaul.remaining_capacity_kg)}</strong>
              </div>
            )}
          </div>
        )}
      </Card>

      <div>
        <h3 style={{ fontSize: '1.15rem', marginBottom: '12px' }}>
          Return Load Candidates ({candidates.length})
        </h3>

        {candidates.length === 0 && !isLoading ? (
          <EmptyState
            icon={<Truck size={36} />}
            title="No compatible return loads found"
            description="All available village loads currently require substantial detour or exceed vehicle return timing constraints."
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
            {candidates.map((cand) => (
              <div
                key={cand.shipment_id}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-line)',
                  borderTop: `3px solid ${cand.is_compatible ? 'var(--color-leaf)' : 'var(--color-turmeric)'}`,
                  borderRadius: 'var(--radius-sm)',
                  padding: '16px',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono-metric" style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                    {cand.shipment_reference}
                  </span>
                  <Badge variant={cand.is_compatible ? 'success' : 'warning'}>
                    {cand.is_compatible ? 'COMPATIBLE' : 'NEAR MATCH'}
                  </Badge>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <CommodityTag commodity={cand.commodity} />
                  <span className="mono-metric" style={{ fontWeight: 700 }}>
                    {formatWeight(cand.weight_kg)}
                  </span>
                </div>

                <div
                  style={{
                    backgroundColor: '#FAF5EA',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Pickup: </span>
                    {cand.pickup_name}
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Drop: </span>
                    {cand.delivery_name}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.8rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Added Detour:</span>
                    <div className="mono-metric" style={{ fontWeight: 700 }}>
                      +{formatDistance(cand.added_distance_km)}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      +{formatDuration(cand.estimated_added_minutes)}
                    </div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Incremental Cost:</span>
                    <div className="mono-metric" style={{ fontWeight: 700, color: 'var(--color-leaf)' }}>
                      +{formatPaise(cand.estimated_incremental_cost_paise)}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Cap. after: {formatWeight(cand.capacity_after_kg)} ({cand.capacity_utilisation_after_pct.toFixed(0)}%)
                    </div>
                  </div>
                </div>

                {cand.failed_constraints && cand.failed_constraints.length > 0 && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-guava)', borderTop: '1px solid var(--border-line)', paddingTop: '6px' }}>
                    {cand.failed_constraints.map((r, i) => (
                      <div key={i}>• {r}</div>
                    ))}
                  </div>
                )}

                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-line)', paddingTop: '6px' }}>
                  {cand.reason}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  <CheckCircle2 size={12} />
                  Suggestion only — requires explicit approval and a fresh feasibility check.
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
