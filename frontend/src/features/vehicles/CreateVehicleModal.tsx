import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { VEHICLE_TYPES, HANDLING_TYPES, DEFAULT_DEMO_LOCATIONS } from '../../lib/constants';
import { api } from '../../lib/api/client';
import { VehicleType } from '../../types';
import { useToast } from '../../components/feedback/ToastContext';
import { CheckCircle2, ArrowRight, ArrowLeft, Truck } from 'lucide-react';

export interface CreateVehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateVehicleModal: React.FC<CreateVehicleModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    operator_name: '',
    vehicle_type: 'MINI_TRUCK',
    capacity_kg: 1000,
    fixed_cost_rupees: 250,
    per_km_rupees: 22,
    base_location_id: DEFAULT_DEMO_LOCATIONS[0].id,
    available_from: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
    available_until: new Date(Date.now() + 3600000 * 12).toISOString().slice(0, 16),
    max_route_km: 120,
    supported_handling: ['STANDARD'] as string[],
  });

  const resetForm = () => {
    setStep(1);
    setCreatedCode(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const toggleHandling = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      supported_handling: prev.supported_handling.includes(value)
        ? prev.supported_handling.filter((v) => v !== value)
        : [...prev.supported_handling, value],
    }));
  };

  const handleSubmit = async () => {
    if (formData.supported_handling.length === 0) {
      showToast({
        type: 'error',
        title: 'Missing handling type',
        message: 'A vehicle must support at least one handling type.',
      });
      return;
    }
    const base = DEFAULT_DEMO_LOCATIONS.find((l) => l.id === formData.base_location_id);
    if (!base) {
      showToast({ type: 'error', title: 'Invalid base', message: 'Select a valid base location.' });
      return;
    }
    setIsLoading(true);
    try {
      const payload = {
        operator_name: formData.operator_name.trim() || 'Demo Transporter',
        vehicle_type: formData.vehicle_type as VehicleType,
        capacity_kg: Number(formData.capacity_kg),
        cost_per_km_inr: Number(formData.per_km_rupees).toFixed(2),
        fixed_trip_cost_inr: Number(formData.fixed_cost_rupees).toFixed(2),
        current_lat: base.latitude,
        current_lon: base.longitude,
        available_from: new Date(formData.available_from).toISOString(),
        available_until: new Date(formData.available_until).toISOString(),
        max_route_km: Number(formData.max_route_km),
        supported_handling_types: formData.supported_handling as any,
        status: 'AVAILABLE' as const,
      };
      const result = await api.createVehicle(payload);
      setCreatedCode(result.vehicle_code);
      showToast({
        type: 'success',
        title: 'Vehicle Registered',
        message: `Reference ${result.vehicle_code} added to the fleet pool.`,
      });
      onSuccess();
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Registration Failed',
        message: err?.message || 'Unable to register vehicle. Please check parameters.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const baseLoc = DEFAULT_DEMO_LOCATIONS.find((l) => l.id === formData.base_location_id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={createdCode ? 'Vehicle Confirmed' : 'Register New Vehicle'}
      subtitle={createdCode ? 'Ready for dispatch pool' : `Step ${step} of 3 -- Assisted Field Entry`}
      maxWidth="560px"
      footer={
        createdCode ? (
          <Button variant="primary" onClick={handleClose}>
            Done & View Fleet
          </Button>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            {step > 1 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep(step - 1)}
                leftIcon={<ArrowLeft size={14} />}
              >
                Back
              </Button>
            ) : <div />}

            {step < 3 ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setStep(step + 1)}
                rightIcon={<ArrowRight size={14} />}
              >
                Next Step
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                isLoading={isLoading}
                onClick={handleSubmit}
              >
                Save & Register Vehicle
              </Button>
            )}
          </div>
        )
      }
    >
      {createdCode ? (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div style={{ color: 'var(--color-leaf)', marginBottom: '12px' }}>
            <CheckCircle2 size={44} style={{ margin: '0 auto' }} />
          </div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '6px' }}>Vehicle Registered!</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '16px' }}>
            Your vehicle has been assigned reference ID:
          </p>
          <div
            className="mono-metric"
            style={{
              fontSize: '1.35rem',
              fontWeight: 800,
              padding: '10px 16px',
              backgroundColor: '#FAF5EA',
              border: '1.5px dashed var(--border-line)',
              borderRadius: 'var(--radius-sm)',
              display: 'inline-block',
              color: 'var(--color-jamun-ink)',
            }}
          >
            {createdCode}
          </div>
        </div>
      ) : (
        <div>
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ margin: 0, fontSize: '0.95rem' }}>1. Vehicle & Operator</h4>
              <Input
                label="Operator Name / Driver"
                placeholder="e.g. Demo Transporter 01"
                value={formData.operator_name}
                onChange={(e) => setFormData({ ...formData, operator_name: e.target.value })}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Select
                  label="Vehicle Type"
                  value={formData.vehicle_type}
                  onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                  options={VEHICLE_TYPES.map((v) => ({
                    label: `${v.label} (default ${v.defaultPayload} kg)`,
                    value: v.value,
                  }))}
                />
                <Input
                  label="Payload Capacity"
                  type="number"
                  unit="kg"
                  value={formData.capacity_kg}
                  onChange={(e) => setFormData({ ...formData, capacity_kg: Number(e.target.value) })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Input
                  label="Fixed Trip Cost"
                  type="number"
                  unit="₹"
                  value={formData.fixed_cost_rupees}
                  onChange={(e) => setFormData({ ...formData, fixed_cost_rupees: Number(e.target.value) })}
                />
                <Input
                  label="Cost per km"
                  type="number"
                  unit="₹"
                  value={formData.per_km_rupees}
                  onChange={(e) => setFormData({ ...formData, per_km_rupees: Number(e.target.value) })}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ margin: 0, fontSize: '0.95rem' }}>2. Base Station & Availability</h4>
              <Select
                label="Base Station (Current Location)"
                value={formData.base_location_id}
                onChange={(e) => setFormData({ ...formData, base_location_id: e.target.value })}
                options={DEFAULT_DEMO_LOCATIONS.map((l) => ({
                  label: `${l.name} (${l.type} • ${l.latitude.toFixed(2)}, ${l.longitude.toFixed(2)})`,
                  value: l.id,
                }))}
              />
              {baseLoc && (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  Coordinates sent to backend: {baseLoc.latitude.toFixed(4)}, {baseLoc.longitude.toFixed(4)}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Input
                  label="Available From"
                  type="datetime-local"
                  value={formData.available_from}
                  onChange={(e) => setFormData({ ...formData, available_from: e.target.value })}
                />
                <Input
                  label="Available Until"
                  type="datetime-local"
                  value={formData.available_until}
                  onChange={(e) => setFormData({ ...formData, available_until: e.target.value })}
                />
              </div>
              <Input
                label="Max Route Length"
                type="number"
                unit="km"
                value={formData.max_route_km}
                onChange={(e) => setFormData({ ...formData, max_route_km: Number(e.target.value) })}
              />
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ margin: 0, fontSize: '0.95rem' }}>3. Handling & Review</h4>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                  SUPPORTED HANDLING TYPES
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {HANDLING_TYPES.map((h) => {
                    const active = formData.supported_handling.includes(h.value);
                    return (
                      <button
                        key={h.value}
                        type="button"
                        onClick={() => toggleHandling(h.value)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 'var(--radius-sm)',
                          border: `1px solid ${active ? 'var(--color-leaf)' : 'var(--border-line)'}`,
                          backgroundColor: active ? 'rgba(53,107,77,0.12)' : '#FFF',
                          color: active ? 'var(--color-leaf)' : 'var(--text-primary)',
                          fontSize: '0.8rem',
                          fontWeight: active ? 700 : 500,
                          cursor: 'pointer',
                        }}
                      >
                        {h.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#FAF5EA',
                  border: '1px solid var(--border-line)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  fontSize: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Operator:</span>
                  <strong>{formData.operator_name || 'Demo Transporter'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Type / Capacity:</span>
                  <span>{formData.vehicle_type} • {formData.capacity_kg} kg</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Rates:</span>
                  <span className="mono-metric">
                    ₹{Number(formData.fixed_cost_rupees).toFixed(2)} base + ₹{Number(formData.per_km_rupees).toFixed(2)}/km
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Base:</span>
                  <span>{baseLoc?.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Handling:</span>
                  <span>{formData.supported_handling.join(', ')}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
