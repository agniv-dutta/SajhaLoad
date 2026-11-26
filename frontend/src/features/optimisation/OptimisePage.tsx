import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { OptimisationRunResponse, Trip, Shipment } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { MetricCard } from '../../components/ui/MetricCard';
import { CommodityTag, RouteStopMarker } from '../../components/ui/CommodityTag';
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
import { Sparkles, Route, Truck, Package, Clock, Sliders, ChevronDown, ChevronUp, CheckCircle, ArrowRight } from 'lucide-react';

export const OptimisePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [isRunning, setIsRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [latestResult, setLatestResult] = useState<OptimisationRunResponse | null>(null);

  // Form controls
  const [scope, setScope] = useState<'AVAILABLE' | 'SELECTED'>('AVAILABLE');
  const [solverTimeLimit, setSolverTimeLimit] = useState(10);
  const [includeBaselines, setIncludeBaselines] = useState(true);
  const [weights, setWeights] = useState({
    distance_weight: 1.0,
    cost_weight: 1.0,
    empty_km_weight: 1.5,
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
      showToast({
        type: 'success',
        title: 'Optimisation Complete',
        message: `Solver status: ${response.solver_status}. Created ${response.total_trips_created} proposed trip(s).`,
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

  // Prepare chart comparison data if baselines exist
  const comparisonData = latestResult?.baselines
    ? [
        {
          name: 'Independent',
          'Cost (₹)': (latestResult.baselines.independent.total_cost_paise || 0) / 100,
          'Distance (km)': latestResult.baselines.independent.total_distance_km || 0,
          'Empty km': latestResult.baselines.independent.empty_distance_km || 0,
        },
        {
          name: 'Greedy Nearest',
          'Cost (₹)': (latestResult.baselines.greedy.total_cost_paise || 0) / 100,
          'Distance (km)': latestResult.baselines.greedy.total_distance_km || 0,
          'Empty km': latestResult.baselines.greedy.empty_distance_km || 0,
        },
        {
          name: 'SajhaLoad (Pooled)',
          'Cost (₹)': (latestResult.baselines.sajhaload.total_cost_paise || 0) / 100,
          'Distance (km)': latestResult.baselines.sajhaload.total_distance_km || 0,
          'Empty km': latestResult.baselines.sajhaload.empty_distance_km || 0,
        },
      ]
    : [];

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
                  <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Distance Weight</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weights.distance_weight}
                    onChange={(e) => setWeights({ ...weights, distance_weight: Number(e.target.value) })}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.82rem', marginTop: '2px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Freight Cost Weight</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weights.cost_weight}
                    onChange={(e) => setWeights({ ...weights, cost_weight: Number(e.target.value) })}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.82rem', marginTop: '2px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Empty Return Penalty</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weights.empty_km_weight}
                    onChange={(e) => setWeights({ ...weights, empty_km_weight: Number(e.target.value) })}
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
                {latestResult.run_id}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Duration: {latestResult.execution_duration_ms} ms • Status: {latestResult.solver_status}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <Badge variant="turmeric">{latestResult.total_trips_created} Trips Created</Badge>
              <Badge variant="success">{latestResult.total_shipments_assigned} Loads Assigned</Badge>
              {latestResult.total_shipments_unassigned > 0 && (
                <Badge variant="warning">{latestResult.total_shipments_unassigned} Unassigned</Badge>
              )}
            </div>
          </div>

          {/* 3-Way Baseline Comparison if included */}
          {latestResult.baselines && (
            <Card
              title="Methodology Benchmark: Independent vs Greedy vs SajhaLoad"
              subtitle="Audited on identical synthetic shipment pool and distance matrix"
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }} className="benchmark-split">
                {/* Recharts Bar Chart */}
                <div style={{ height: '240px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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

                {/* Comparison Table */}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-line)' }}>
                        <th style={{ padding: '6px', textAlign: 'left' }}>METRIC</th>
                        <th style={{ padding: '6px', textAlign: 'right' }}>INDEPENDENT</th>
                        <th style={{ padding: '6px', textAlign: 'right' }}>GREEDY</th>
                        <th style={{ padding: '6px', textAlign: 'right', color: 'var(--color-leaf)' }}>SAJHALOAD</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid var(--border-line)' }}>
                        <td style={{ padding: '6px' }}>Total Freight Cost</td>
                        <td style={{ padding: '6px', textAlign: 'right' }} className="mono-metric">
                          {formatPaise(latestResult.baselines.independent.total_cost_paise)}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right' }} className="mono-metric">
                          {formatPaise(latestResult.baselines.greedy.total_cost_paise)}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right', fontWeight: 700, color: 'var(--color-leaf)' }} className="mono-metric">
                          {formatPaise(latestResult.baselines.sajhaload.total_cost_paise)}
                        </td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid var(--border-line)' }}>
                        <td style={{ padding: '6px' }}>Total Distance</td>
                        <td style={{ padding: '6px', textAlign: 'right' }} className="mono-metric">
                          {formatDistance(latestResult.baselines.independent.total_distance_km)}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right' }} className="mono-metric">
                          {formatDistance(latestResult.baselines.greedy.total_distance_km)}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right', fontWeight: 700 }} className="mono-metric">
                          {formatDistance(latestResult.baselines.sajhaload.total_distance_km)}
                        </td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid var(--border-line)' }}>
                        <td style={{ padding: '6px' }}>Empty Approach km</td>
                        <td style={{ padding: '6px', textAlign: 'right' }} className="mono-metric">
                          {formatDistance(latestResult.baselines.independent.empty_distance_km)}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right' }} className="mono-metric">
                          {formatDistance(latestResult.baselines.greedy.empty_distance_km)}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right', fontWeight: 700 }} className="mono-metric">
                          {formatDistance(latestResult.baselines.sajhaload.empty_distance_km)}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ padding: '6px' }}>Fleet Utilisation</td>
                        <td style={{ padding: '6px', textAlign: 'right' }} className="mono-metric">
                          {formatPercent(latestResult.baselines.independent.average_capacity_utilization_pct)}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right' }} className="mono-metric">
                          {formatPercent(latestResult.baselines.greedy.average_capacity_utilization_pct)}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'right', fontWeight: 700, color: 'var(--color-leaf)' }} className="mono-metric">
                          {formatPercent(latestResult.baselines.sajhaload.average_capacity_utilization_pct)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          )}

          {/* Unassigned Shipments List */}
          {latestResult.unassigned_reasons && Object.keys(latestResult.unassigned_reasons).length > 0 && (
            <Banner
              variant="warning"
              title={`${Object.keys(latestResult.unassigned_reasons).length} Load(s) Left Unassigned with Reason Codes`}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                {Object.entries(latestResult.unassigned_reasons).map(([id, reason]) => (
                  <div key={id} style={{ fontSize: '0.78rem' }}>
                    <strong>{id}:</strong> {reason}
                  </div>
                ))}
              </div>
            </Banner>
          )}

          {/* Proposed Trips Result Cards */}
          <div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '12px' }}>
              Proposed Trips ({latestResult.proposed_trips?.length || 0})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {latestResult.proposed_trips?.map((trip) => (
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
                        {trip.reference}
                      </span>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Vehicle: <strong>{trip.vehicle_code || trip.vehicle_id}</strong> • Total Load:{' '}
                        <strong>{formatWeight(trip.total_weight_kg)}</strong>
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
                    {trip.stops?.map((st) => (
                      <span
                        key={st.sequence}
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
                        <RouteStopMarker sequence={st.sequence} type={st.stop_type} />
                        <span>{st.location_name || st.location_id}</span>
                      </span>
                    ))}
                  </div>

                  {/* Economics & Allocation */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div className="mono-metric" style={{ fontSize: '0.85rem' }}>
                      Est. Distance: <strong>{formatDistance(trip.total_distance_km)}</strong> • Cost:{' '}
                      <strong style={{ color: 'var(--color-leaf)' }}>{formatPaise(trip.total_cost_paise)}</strong>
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
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
