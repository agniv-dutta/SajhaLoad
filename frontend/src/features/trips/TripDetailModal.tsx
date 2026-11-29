import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { RouteMap } from '../../components/maps/RouteMap';
import { CommodityTag, RouteStopMarker } from '../../components/ui/CommodityTag';
import { Trip } from '../../types';
import { formatPaise, formatWeight, formatDistance, formatPercent, formatDateTime, formatDuration } from '../../lib/formatters';
import { api } from '../../lib/api/client';
import { useToast } from '../../components/feedback/ToastContext';
import { DEFAULT_DEMO_LOCATIONS } from '../../lib/constants';
import { CheckCircle, XCircle, AlertTriangle, Route, Truck } from 'lucide-react';

export interface TripDetailModalProps {
  trip: Trip | null;
  onClose: () => void;
  onActionComplete: () => void;
}

export const TripDetailModal: React.FC<TripDetailModalProps> = ({
  trip,
  onClose,
  onActionComplete,
}) => {
  const { showToast } = useToast();
  const [isActing, setIsActing] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [confirmSimulateOpen, setConfirmSimulateOpen] = useState(false);

  if (!trip) return null;

  const handleApprove = async () => {
    setIsActing(true);
    try {
      await api.approveTrip(trip.id);
      showToast({
        type: 'success',
        title: 'Trip Confirmed',
        message: `${trip.trip_code} has been approved and moved to CONFIRMED state.`,
      });
      onActionComplete();
      onClose();
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Approval Failed',
        message: err.message || 'Unable to approve trip.',
      });
    } finally {
      setIsActing(false);
    }
  };

  const handleCancel = async () => {
    setIsActing(true);
    try {
      await api.cancelTrip(trip.id, 'Coordinator cancelled via dispatch board');
      showToast({
        type: 'info',
        title: 'Trip Cancelled',
        message: `${trip.trip_code} marked CANCELLED. Associated shipments released.`,
      });
      setConfirmCancelOpen(false);
      onActionComplete();
      onClose();
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Cancellation Failed',
        message: err.message || 'Unable to cancel trip.',
      });
    } finally {
      setIsActing(false);
    }
  };

  const handleSimulateBreakdown = async () => {
    setIsActing(true);
    try {
      const res = await api.simulateTripCancellation(trip.id, 'Demo breakdown disruption');
      showToast({
        type: 'warning',
        title: 'Breakdown Simulated',
        message: `Vehicle marked unavailable. Created ${res.alternative_proposals?.length || 0} replacement trip(s).`,
      });
      setConfirmSimulateOpen(false);
      onActionComplete();
      onClose();
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Simulation Failed',
        message: err.message || 'Unable to simulate vehicle cancellation.',
      });
    } finally {
      setIsActing(false);
    }
  };

  // Convert stops to map markers
  const mapStops = trip.stops || [];

  return (
    <Modal
      isOpen={Boolean(trip)}
      onClose={onClose}
      title={`Trip Dispatch: ${trip.trip_code}`}
      subtitle={`Vehicle: ${trip.vehicle_code || trip.vehicle_id} • Status: ${trip.status}`}
      maxWidth="720px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            {trip.status !== 'CANCELLED' && trip.status !== 'COMPLETED' && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmCancelOpen(true)}
                  style={{ color: 'var(--color-guava)', borderColor: 'var(--color-guava)' }}
                >
                  Cancel Trip
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmSimulateOpen(true)}
                >
                  Simulate Breakdown
                </Button>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            {(trip.status === 'PROPOSED' || trip.status === 'AWAITING_APPROVAL') && (
              <Button
                variant="primary"
                size="sm"
                isLoading={isActing}
                onClick={handleApprove}
                leftIcon={<CheckCircle size={15} />}
              >
                Approve & Confirm Trip
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Route Map */}
        <RouteMap stops={mapStops} height="260px" />

        {/* Operational Overview */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: '8px',
            backgroundColor: '#FAF5EA',
            padding: '12px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-line)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>TOTAL DISTANCE</div>
            <strong className="mono-metric" style={{ fontSize: '0.95rem' }}>
              {formatDistance(trip.total_distance_km)}
            </strong>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>EST. DURATION</div>
            <strong className="mono-metric" style={{ fontSize: '0.95rem' }}>
              {formatDuration(trip.estimated_duration_minutes)}
            </strong>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>TOTAL CARGO</div>
            <strong className="mono-metric" style={{ fontSize: '0.95rem' }}>
              {formatWeight(trip.total_load_kg)}
            </strong>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>TOTAL TRIP COST</div>
            <strong className="mono-metric" style={{ fontSize: '0.95rem', color: 'var(--color-leaf)' }}>
              {formatPaise(trip.estimated_total_cost_paise)}
            </strong>
          </div>
        </div>

        {/* Ordered Stop Sequence */}
        <div>
          <h4 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Ordered Stops & Load Evolution</h4>
          <div
            style={{
              border: '1px solid var(--border-line)',
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
              fontSize: '0.82rem',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAF5EA', borderBottom: '1px solid var(--border-line)' }}>
                  <th style={{ padding: '8px 10px' }}>#</th>
                  <th style={{ padding: '8px 10px' }}>TYPE</th>
                  <th style={{ padding: '8px 10px' }}>LOCATION</th>
                  <th style={{ padding: '8px 10px' }}>SHIPMENT</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right' }}>ETA</th>
                </tr>
              </thead>
              <tbody>
                {trip.stops?.map((st) => (
                  <tr key={st.seq} style={{ borderBottom: '1px solid var(--border-line)' }}>
                    <td style={{ padding: '8px 10px' }}>
                      <RouteStopMarker
                        sequence={st.seq}
                        type={
                          st.kind === 'DELIVERY'
                            ? 'DELIVERY'
                            : st.kind === 'START' || st.kind === 'END'
                            ? 'ORIGIN'
                            : 'PICKUP'
                        }
                      />
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: 600 }}>{st.kind}</td>
                    <td style={{ padding: '8px 10px' }}>
                      <div>{st.location}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {st.lat?.toFixed(4)}, {st.lon?.toFixed(4)}
                      </div>
                    </td>
                    <td style={{ padding: '8px 10px', fontFamily: 'var(--font-mono)' }}>
                      {st.shipment_reference || st.shipment_id || '-'}
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                      {st.eta ? formatDateTime(st.eta) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Transparent Cost Allocation per Shipment */}
        {trip.allocations && trip.allocations.length > 0 && (
          <div>
            <h4 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Weight-Proportional Cost Allocation</h4>
            <div
              style={{
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden',
                fontSize: '0.82rem',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#FAF5EA', borderBottom: '1px solid var(--border-line)' }}>
                    <th style={{ padding: '8px 10px' }}>SHIPMENT REF</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>WEIGHT</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>WEIGHT SHARE</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>ALLOCATED FARE</th>
                  </tr>
                </thead>
                <tbody>
                  {trip.allocations.map((alloc) => (
                    <tr key={alloc.shipment_id} style={{ borderBottom: '1px solid var(--border-line)' }}>
                      <td style={{ padding: '8px 10px', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                        {alloc.shipment_reference || alloc.shipment_id}
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                        {formatWeight(alloc.shipment_weight_kg)}
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                        {(alloc.allocation_share * 100).toFixed(1)}%
                      </td>
                      <td
                        style={{
                          padding: '8px 10px',
                          textAlign: 'right',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          color: 'var(--color-leaf)',
                        }}
                      >
                        {formatPaise(alloc.allocated_cost_paise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Cancel Confirmation Sub-Dialog */}
      <Modal
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        title="Confirm Trip Cancellation"
        subtitle="This action releases assigned shipments back to the available pool."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setConfirmCancelOpen(false)}>
              Keep Trip
            </Button>
            <Button variant="danger" size="sm" isLoading={isActing} onClick={handleCancel}>
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: '0.85rem' }}>
          Are you sure you want to cancel trip <strong>{trip.trip_code}</strong>?
          All associated produce shipments will return to AVAILABLE state for future consolidation.
        </p>
      </Modal>

      {/* Simulate Breakdown Sub-Dialog */}
      <Modal
        isOpen={confirmSimulateOpen}
        onClose={() => setConfirmSimulateOpen(false)}
        title="Simulate Vehicle Breakdown"
        subtitle="Demo test: evaluate solver disruption recovery"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setConfirmSimulateOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" isLoading={isActing} onClick={handleSimulateBreakdown}>
              Trigger Simulation
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: '0.85rem' }}>
          This will mark vehicle <strong>{trip.vehicle_code || trip.vehicle_id}</strong> as UNAVAILABLE, cancel the
          trip, and trigger automatic dynamic re-planning for all stranded cargo.
        </p>
      </Modal>
    </Modal>
  );
};
