import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { OptimisationRun, BaselineComparison } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { RouteStopMarker } from '../../components/ui/CommodityTag';
import { useToast } from '../../components/feedback/ToastContext';
import { formatPaise, formatWeight, formatDistance, formatPercent } from '../../lib/formatters';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Sparkles, Sliders, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';

export const OptimisePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [isRunning, setIsRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [latestResult, setLatestResult] = useState<OptimisationRun | null>(null);
  const [latestComparison, setLatestComparison] = useState<BaselineComparison | null>(null);

  // Form controls
  const [scope, setScope] = useState<'AVAILABLE' | 'SELECTED'>('AVAILABLE');
  const [solverTimeLimit, setSolverTimeLimit] = useState(10);
  const [includeBaselines, setIncludeBaselines] = useState(true);
  const [weights, setWeights] = useState({
    transport_cost: 1.0,
    empty_km: 0.5,
    delivery_delay: 0.8,
    unserved_shipments: 10.0,
  });

  const { data: availableShipments = [] } = useQuery({
    queryKey: ['shipments', 'AVAILABLE'],
    queryFn: () => api.getShipments({ status: 'AVAILABLE' }),
  });

  const runSolver = async () => {
    setIsRunning(true);
    setElapsedMs(0);
    const startTime = Date.now();
    const interval = setInterval(() => {
      setElapsedMs(Date.now() - startTime);
    }, 100);

    try {
      const response = await api.runOptimisation({
        shipment_scope: scope,
        solver_time_limit_seconds: solverTimeLimit,
        include_baselines: includeBaselines,
        objective_weights: weights,
      });

      setLatestResult(response);
      if (includeBaselines) {
        try {
          const cmp = await api.getOptimisationComparison(response.id);
          setLatestComparison(cmp);
        } catch {
          setLatestComparison(null);
        }
      } else {
        setLatestComparison(null);
      }
      const assignedCount = response.assignments.reduce(
        (sum, a) => sum + (a.trip.shipment_count || 0),
        0
      );
      showToast({
        type: 'success',
        title: 'Optimisation Complete',
        message: `Solver status: ${response.solver_status}. Created ${response.assignments.length} proposed trip(s), ${assignedCount} loads assigned.`,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Solver Run Failed',
        message: err.message || 'Error occurred while executing OR-Tools optimization.',
      });
    } finally {
      clearInterval(interval);
      setIsRunning(false);
    }
  };

  // (comparison chart data is now built inline from latestComparison)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1100px' }}>
      {/* Header */}
      <div>
        <div className="crate-tag" style={{ marginBottom: '4px' }}>
          OR-TOOLS VEHICLE ROUTING ENGINE
        </div>
        <h1 style={{ fontSize: '1.8rem' }}>Turn scattered loads into a coordinated journey.</h1>
        <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Consolidate fragmented village pickups into capacity-feasible vehicle routes with hard deadlines and transparent cost allocation.
        </p>
      </div>

      {/* Control Panel Card */}
      <Card title="Solver Controls & Problem Configuration">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                SHIPMENT SCOPE
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as any)}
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
                <option value="AVAILABLE">All Available Loads ({availableShipments.length} in pool)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                SOLVER TIME LIMIT
              </label>
              <select
                value={solverTimeLimit}
                onChange={(e) => setSolverTimeLimit(Number(e.target.value))}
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
                <option value={5}>5 seconds (Fast demo)</option>
                <option value={10}>10 seconds (Standard)</option>
                <option value={20}>20 seconds (Deep branch & bound)</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '20px' }}>
              <input
                type="checkbox"
                id="includeBaselines"
                checked={includeBaselines}
                onChange={(e) => setIncludeBaselines(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <label htmlFor="includeBaselines" style={{ fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}>
                Include Baselines (Greedy & Independent)
              </label>
            </div>
          </div>

          {/* Collapsible Advanced Objective Weights */}
          <div>
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.8rem',
                color: 'var(--color-ink-muted)',
                fontWeight: 600,
                padding: '4px 0',
              }}
            >
              <Sliders size={14} />
              <span>Advanced Objective Penalties</span>
              {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {showAdvanced && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '12px',
                  backgroundColor: '#FAF5EA',
                  border: '1px solid var(--border-line)',
                  borderRadius: 'var(--radius-sm)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '12px',
                }}
              >
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Transport Cost Weight</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weights.transport_cost}
                    onChange={(e) => setWeights({ ...weights, transport_cost: Number(e.target.value) })}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.82rem', marginTop: '2px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Empty km Weight</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weights.empty_km}
                    onChange={(e) => setWeights({ ...weights, empty_km: Number(e.target.value) })}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.82rem', marginTop: '2px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Delivery Delay Weight</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weights.delivery_delay}
                    onChange={(e) => setWeights({ ...weights, delivery_delay: Number(e.target.value) })}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.82rem', marginTop: '2px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Unserved Shipments Weight</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weights.unserved_shipments}
                    onChange={(e) => setWeights({ ...weights, unserved_shipments: Number(e.target.value) })}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.82rem', marginTop: '2px' }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Trigger button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', paddingTop: '8px' }}>
            <Button
              variant="primary"
              size="lg"
              isLoading={isRunning}
              onClick={runSolver}
              leftIcon={<Sparkles size={18} />}
            >
              {isRunning ? 'Solving OR-Tools Routing Model...' : 'Run Optimisation Now'}
            </Button>
            {isRunning && (
              <span className="mono-metric" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Elapsed: {(elapsedMs / 1000).toFixed(1)}s (timeout: {solverTimeLimit}s)
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Solver Execution Results */}
      {latestResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Header metrics */}
          <div
            style={{
              backgroundColor: '#FAF5EA',
              border: '1.5px solid var(--border-line)',
              borderRadius: 'var(--radius-sm)',
              padding: '16px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '16px',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                RUN IDENTIFIER
              </div>
              <div className="mono-metric" style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                {latestResult.run_code}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Duration: {latestResult.execution_time_ms} ms • Status: {latestResult.solver_status} • Distance source: {latestResult.distance_source}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <Badge variant="turmeric">{latestResult.assignments.length} Trips Created</Badge>
              <Badge variant="success">
                {latestResult.assignments.reduce((s, a) => s + (a.trip.shipment_count || 0), 0)} Loads Assigned
              </Badge>
              {latestResult.unassigned.length > 0 && (
                <Badge variant="warning">{latestResult.unassigned.length} Unassigned</Badge>
              )}
            </div>
          </div>

          {/* Baseline comparison (only when the comparison endpoint succeeded) */}
          {latestComparison && (
            <Card
              title="Methodology Benchmark: independent vs greedy vs SajhaLoad"
              subtitle={latestComparison.disclaimer}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Comparison table driven entirely by backend output */}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-line)' }}>
                        <th style={{ padding: '6px', textAlign: 'left' }}>METRIC</th>
                        {latestComparison.methods.map((m) => (
                          <th
                            key={m.method}
                            style={{
                              padding: '6px',
                              textAlign: 'right',
                              color: m.method === latestComparison.methods[latestComparison.methods.length - 1].method
                                ? 'var(--color-leaf)'
                                : undefined,
                            }}
                          >
                            {m.label.toUpperCase()}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(latestComparison.metric_definitions).map((metricKey) => (
                        <tr key={metricKey} style={{ borderBottom: '1px solid var(--border-line)' }}>
                          <td style={{ padding: '6px' }}>
                            {latestComparison.metric_definitions[metricKey]}
                          </td>
                          {latestComparison.methods.map((m) => {
                            const value = (m.metrics as unknown as Record<string, unknown>)[metricKey];
                            const isLast =
                              m.method === latestComparison.methods[latestComparison.methods.length - 1].method;
                            const formatted =
                              typeof value === 'number'
                                ? metricKey.includes('paise')
                                  ? formatPaise(value)
                                  : metricKey.includes('km')
                                  ? formatDistance(value)
                                  : metricKey.includes('pct')
                                  ? formatPercent(value)
                                  : String(value)
                                : String(value ?? '-');
                            return (
                              <td
                                key={m.method}
                                style={{
                                  padding: '6px',
                                  textAlign: 'right',
                                  fontFamily: 'var(--font-mono)',
                                  fontWeight: isLast ? 700 : 500,
                                  color: isLast ? 'var(--color-leaf)' : undefined,
                                }}
                              >
                                {formatted}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Simple bar chart on total cost */}
                <div style={{ height: '220px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={latestComparison.methods.map((m) => ({
                        name: m.label,
                        'Cost (₹)': (m.metrics.total_cost_paise || 0) / 100,
                        'Distance (km)': m.metrics.total_route_km || 0,
                      }))}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-line)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="Cost (₹)" fill="var(--color-turmeric)" />
                      <Bar dataKey="Distance (km)" fill="var(--color-monsoon-blue)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Card>
          )}

          {/* Unassigned shipments */}
          {latestResult.unassigned && latestResult.unassigned.length > 0 && (
            <Banner
              variant="warning"
              title={`${latestResult.unassigned.length} Load(s) Left Unassigned`}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                {latestResult.unassigned.map((u) => (
                  <div key={u.shipment_id} style={{ fontSize: '0.78rem' }}>
                    <strong>{u.shipment_reference || u.shipment_id}:</strong>{' '}
                    {(u.reasons || []).join(', ') || 'No reason provided'}
                  </div>
                ))}
              </div>
            </Banner>
          )}

          {/* Proposed Trips Result Cards */}
          <div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '12px' }}>
              Proposed Trips ({latestResult.assignments?.length || 0})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {latestResult.assignments?.map((assignment) => {
                const trip = assignment.trip;
                const stops = assignment.stops || [];
                return (
                <div
                  key={trip.id}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-line)',
                    borderLeft: '4px solid var(--color-turmeric)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '16px',
                    boxShadow: 'var(--shadow-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <span className="mono-metric" style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                        {trip.trip_code}
                      </span>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Vehicle: <strong>{trip.vehicle_code || trip.vehicle_id}</strong> • Total Load:{' '}
                        <strong>{formatWeight(trip.total_load_kg)}</strong>
                      </div>
                    </div>
                    <Badge variant="warning">{trip.status}</Badge>
                  </div>

                  {/* Stops Manifest */}
                  <div
                    style={{
                      backgroundColor: '#FAF5EA',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-line)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-jamun-ink)' }}>
                      Stop Sequence:
                    </span>
                    {stops.map((st) => (
                      <span
                        key={st.seq}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          backgroundColor: '#FFF',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-xs)',
                          border: '1px solid var(--border-line)',
                          fontSize: '0.75rem',
                        }}
                      >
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
                        <span>{st.location}</span>
                      </span>
                    ))}
                  </div>

                  {/* Economics & Allocation */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div className="mono-metric" style={{ fontSize: '0.85rem' }}>
                      Est. Distance: <strong>{formatDistance(trip.total_distance_km)}</strong> • Cost:{' '}
                      <strong style={{ color: 'var(--color-leaf)' }}>{formatPaise(trip.estimated_total_cost_paise)}</strong>
                    </div>

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate(`/trips?trip_id=${trip.id}`)}
                      rightIcon={<ArrowRight size={14} />}
                    >
                      Inspect Manifest & Approve Dispatch
                    </Button>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
