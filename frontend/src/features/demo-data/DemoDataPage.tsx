import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api/client';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../components/feedback/ToastContext';
import { Database, RotateCcw, ShieldAlert, CheckCircle, RefreshCw } from 'lucide-react';

export const DemoDataPage: React.FC = () => {
  const { showToast } = useToast();
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedConfig, setSeedConfig] = useState({
    seed: 42,
    shipment_count: 30,
    vehicle_count: 8,
    location_count: 8,
  });

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.getHealth(),
  });

  const { data: summary, refetch } = useQuery({
    queryKey: ['demoSummary'],
    queryFn: () => api.getDemoSummary(),
  });

  const handleSeed = async (reset = false) => {
    setIsSeeding(true);
    try {
      await api.seedDemoData({
        seed: Number(seedConfig.seed),
        shipment_count: Number(seedConfig.shipment_count),
        vehicle_count: Number(seedConfig.vehicle_count),
        location_count: Number(seedConfig.location_count),
        reset,
      });

      showToast({
        type: 'success',
        title: reset ? 'Database Reset & Re-Seeded' : 'Demo Dataset Seeded',
        message: `Generated ${seedConfig.shipment_count} shipments and ${seedConfig.vehicle_count} vehicles (Seed: ${seedConfig.seed}).`,
      });

      setResetModalOpen(false);
      refetch();
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Seeding Operation Failed',
        message: err.message || 'Unable to seed demo data. Verify backend state.',
      });
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
      {/* Header */}
      <div>
        <div className="crate-tag" style={{ marginBottom: '4px' }}>
          JURY TRUST & REPRODUCIBILITY
        </div>
        <h1 style={{ fontSize: '1.75rem' }}>Demo Dataset & Operational Environment</h1>
        <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Manage synthetic agricultural scenarios, inspect solver reproducibility parameters, and reset system state.
        </p>
      </div>

      <Banner variant="warning" title="Synthetic Data Disclosure">
        Demo records and benchmark outputs are synthetic and are not actual farmer or transporter transactions.
        Distances and durations are computed via an offline synthetic road-factor matrix for the Nashik agricultural corridor.
      </Banner>

      {/* Backend Environment Status */}
      <Card title="Operational Environment Audit">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', fontSize: '0.85rem' }}>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Backend Service:</span>
            <div style={{ fontWeight: 700 }}>{health?.app_name || 'SajhaLoad Backend'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-leaf)' }}>Status: {health?.status || 'Active'}</div>
          </div>

          <div>
            <span style={{ color: 'var(--text-muted)' }}>Database Provider:</span>
            <div style={{ fontWeight: 700 }}>{health?.database || 'SQLite (Local)'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Schema: SQLAlchemy Core</div>
          </div>

          <div>
            <span style={{ color: 'var(--text-muted)' }}>Distance Matrix Source:</span>
            <div style={{ fontWeight: 700 }}>{summary?.distance_source || 'Synthetic Orthogonal Matrix'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Road Factor: 1.25x</div>
          </div>

          <div>
            <span style={{ color: 'var(--text-muted)' }}>LLM Provider:</span>
            <div style={{ fontWeight: 700 }}>{summary?.llm_provider || 'Mock / Deterministic Rules'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Fallback: Safe offline mode</div>
          </div>
        </div>
      </Card>

      {/* Current Dataset Statistics */}
      <Card title="Current Database Records">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          <div style={{ backgroundColor: '#FAF5EA', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-line)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>TOTAL LOADS</div>
            <div className="mono-metric" style={{ fontSize: '1.4rem', fontWeight: 800 }}>
              {summary?.shipment_count || 0}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {summary?.available_shipment_count || 0} available
            </div>
          </div>

          <div style={{ backgroundColor: '#FAF5EA', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-line)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>TOTAL FLEET</div>
            <div className="mono-metric" style={{ fontSize: '1.4rem', fontWeight: 800 }}>
              {summary?.vehicle_count || 0}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {summary?.available_vehicle_count || 0} available
            </div>
          </div>

          <div style={{ backgroundColor: '#FAF5EA', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-line)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>CREATED TRIPS</div>
            <div className="mono-metric" style={{ fontSize: '1.4rem', fontWeight: 800 }}>
              {summary?.trip_count || 0}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Aggregated journeys</div>
          </div>

          <div style={{ backgroundColor: '#FAF5EA', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-line)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>LAST SOLVER SEED</div>
            <div className="mono-metric" style={{ fontSize: '1.4rem', fontWeight: 800 }}>
              {summary?.last_run_seed || 42}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Reproducible</div>
          </div>
        </div>
      </Card>

      {/* Dataset Seeding Form */}
      <Card title="Seed Reproducible Hackathon Scenario">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            <Input
              label="Random Seed"
              type="number"
              value={seedConfig.seed}
              onChange={(e) => setSeedConfig({ ...seedConfig, seed: Number(e.target.value) })}
              hint="Use 42 for standard demo"
            />
            <Input
              label="Shipments to Generate"
              type="number"
              value={seedConfig.shipment_count}
              onChange={(e) => setSeedConfig({ ...seedConfig, shipment_count: Number(e.target.value) })}
            />
            <Input
              label="Vehicles to Generate"
              type="number"
              value={seedConfig.vehicle_count}
              onChange={(e) => setSeedConfig({ ...seedConfig, vehicle_count: Number(e.target.value) })}
            />
            <Input
              label="APMC Locations"
              type="number"
              value={seedConfig.location_count}
              onChange={(e) => setSeedConfig({ ...seedConfig, location_count: Number(e.target.value) })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
            <Button
              variant="outline"
              style={{ color: 'var(--color-guava)', borderColor: 'var(--color-guava)' }}
              onClick={() => setResetModalOpen(true)}
            >
              Reset & Wipe All Records...
            </Button>

            <Button
              variant="primary"
              isLoading={isSeeding}
              onClick={() => handleSeed(false)}
              leftIcon={<Database size={16} />}
            >
              Seed Synthetic Dataset
            </Button>
          </div>
        </div>
      </Card>

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Confirm Destructive Database Reset"
        subtitle="Clears all shipments, vehicles, and generated trips"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setResetModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isSeeding}
              onClick={() => handleSeed(true)}
            >
              Wipe Database & Re-seed
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: '0.85rem' }}>
          This will purge all existing database tables and generate a fresh set of {seedConfig.shipment_count}{' '}
          synthetic shipments and {seedConfig.vehicle_count} vehicles using seed <strong>{seedConfig.seed}</strong>.
          This operation cannot be undone.
        </p>
      </Modal>
    </div>
  );
};
