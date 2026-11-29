import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { CommodityTag } from '../../components/ui/CommodityTag';
import { COMMODITIES, HANDLING_TYPES, REQUESTER_TYPES, DEFAULT_DEMO_LOCATIONS } from '../../lib/constants';
import { api, ApiError } from '../../lib/api/client';
import { Commodity, HandlingType, RequesterType, ShipmentCreate } from '../../types';
import { useToast } from '../../components/feedback/ToastContext';
import { CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';

export interface CreateShipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateShipmentModal: React.FC<CreateShipmentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [createdRef, setCreatedRef] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    requester_name: '',
    requester_type: 'FARMER',
    commodity: 'ONIONS',
    weight_kg: 500,
    handling_type: 'STANDARD',
    pickup_location_id: DEFAULT_DEMO_LOCATIONS[2].id, // Niphad
    delivery_location_id: DEFAULT_DEMO_LOCATIONS[0].id, // Nashik Mandi
    earliest_pickup: new Date(Date.now() + 3600000 * 2).toISOString().slice(0, 16),
    latest_delivery: new Date(Date.now() + 3600000 * 10).toISOString().slice(0, 16),
    max_detour_km: 15,
    max_cost_inr: 2500, // ₹2,500 budget cap (rupees, sent as decimal INR string)
  });

  const resetForm = () => {
    setStep(1);
    setCreatedRef(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    const pickup = DEFAULT_DEMO_LOCATIONS.find((l) => l.id === formData.pickup_location_id);
    const delivery = DEFAULT_DEMO_LOCATIONS.find((l) => l.id === formData.delivery_location_id);
    const earliest = new Date(formData.earliest_pickup);
    const latest = new Date(formData.latest_delivery);

    if (!pickup || !delivery) {
      showToast({
        type: 'error',
        title: 'Location Required',
        message: 'Select a pickup and delivery point from the corridor atlas.',
      });
      return;
    }
    if (isNaN(earliest.getTime()) || isNaN(latest.getTime())) {
      showToast({
        type: 'error',
        title: 'Invalid Timing',
        message: 'Enter a valid earliest pickup and latest delivery time.',
      });
      return;
    }
    if (latest <= earliest) {
      showToast({
        type: 'error',
        title: 'Invalid Time Window',
        message: 'Latest delivery must be after the earliest pickup time.',
      });
      return;
    }
    if (!(Number(formData.weight_kg) > 0)) {
      showToast({
        type: 'error',
        title: 'Invalid Weight',
        message: 'Shipment weight must be greater than zero kilograms.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const payload: ShipmentCreate = {
        requester_name: formData.requester_name.trim() || 'Ramesh Patil (Kisan)',
        requester_type: formData.requester_type as RequesterType,
        commodity: formData.commodity as Commodity,
        weight_kg: Number(formData.weight_kg),
        pickup_name: pickup.name,
        pickup_lat: pickup.latitude,
        pickup_lon: pickup.longitude,
        delivery_name: delivery.name,
        delivery_lat: delivery.latitude,
        delivery_lon: delivery.longitude,
        earliest_pickup_at: earliest.toISOString(),
        latest_delivery_at: latest.toISOString(),
        handling_type: formData.handling_type as HandlingType,
        max_detour_km: formData.max_detour_km ? Number(formData.max_detour_km) : null,
        max_cost_inr: formData.max_cost_inr ? Number(formData.max_cost_inr).toFixed(2) : null,
        status: 'AVAILABLE',
      };

      const result = await api.createShipment(payload);
      setCreatedRef(result.reference_code);
      showToast({
        type: 'success',
        title: 'Shipment Registered',
        message: `Reference ${result.reference_code} saved to operational pool.`,
      });
      onSuccess();
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: 'Registration Failed',
        message:
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Unable to register shipment. Please check parameters.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const pickupLoc = DEFAULT_DEMO_LOCATIONS.find((l) => l.id === formData.pickup_location_id);
  const deliveryLoc = DEFAULT_DEMO_LOCATIONS.find((l) => l.id === formData.delivery_location_id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={createdRef ? 'Shipment Confirmed' : 'Register New Produce Shipment'}
      subtitle={createdRef ? 'Ready for consolidation pool' : `Step ${step} of 4 -- Assisted Field Entry`}
      maxWidth="560px"
      footer={
        createdRef ? (
          <Button variant="primary" onClick={handleClose}>
            Done & View Load Board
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

            {step < 4 ? (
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
                Save & Register Shipment
              </Button>
            )}
          </div>
        )
      }
    >
      {createdRef ? (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div style={{ color: 'var(--color-leaf)', marginBottom: '12px' }}>
            <CheckCircle2 size={44} style={{ margin: '0 auto' }} />
          </div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '6px' }}>Produce Shipment Registered!</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '16px' }}>
            Your shipment has been assigned reference ID:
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
            {createdRef}
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '14px' }}>
            This load is now AVAILABLE in the shared corridor pool and can be consolidated in the next optimization run.
          </p>
        </div>
      ) : (
        <div>
          {/* Step 1: What is moving? */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ margin: 0, fontSize: '0.95rem' }}>1. What produce is moving?</h4>
              <Input
                label="Requester Name / Contact"
                placeholder="e.g. Ramesh Patil (Nashik FPO)"
                value={formData.requester_name}
                onChange={(e) => setFormData({ ...formData, requester_name: e.target.value })}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Select
                  label="Requester Category"
                  value={formData.requester_type}
                  onChange={(e) => setFormData({ ...formData, requester_type: e.target.value })}
                  options={REQUESTER_TYPES}
                />
                <Select
                  label="Produce Commodity"
                  value={formData.commodity}
                  onChange={(e) => setFormData({ ...formData, commodity: e.target.value })}
                  options={COMMODITIES.map((c) => ({ label: `${c.icon} ${c.label}`, value: c.value }))}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Input
                  label="Weight (kg)"
                  type="number"
                  unit="kg"
                  value={formData.weight_kg}
                  onChange={(e) => setFormData({ ...formData, weight_kg: Number(e.target.value) })}
                />
                <Select
                  label="Handling Requirement"
                  value={formData.handling_type}
                  onChange={(e) => setFormData({ ...formData, handling_type: e.target.value })}
                  options={HANDLING_TYPES}
                />
              </div>
            </div>
          )}

          {/* Step 2: Where is it moving? */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ margin: 0, fontSize: '0.95rem' }}>2. Pickup and Delivery Locations</h4>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Select verified village collection points or mandis. Coordinates are matched automatically from the regional corridor atlas.
              </p>

              <Select
                label="Pickup Location (Farm / Village Center)"
                value={formData.pickup_location_id}
                onChange={(e) => setFormData({ ...formData, pickup_location_id: e.target.value })}
                options={DEFAULT_DEMO_LOCATIONS.map((l) => ({
                  label: `${l.name} (${l.type} • ${l.latitude.toFixed(2)}, ${l.longitude.toFixed(2)})`,
                  value: l.id,
                }))}
              />

              <Select
                label="Delivery Destination (Mandi / Sub-yard)"
                value={formData.delivery_location_id}
                onChange={(e) => setFormData({ ...formData, delivery_location_id: e.target.value })}
                options={DEFAULT_DEMO_LOCATIONS.map((l) => ({
                  label: `${l.name} (${l.type} • ${l.latitude.toFixed(2)}, ${l.longitude.toFixed(2)})`,
                  value: l.id,
                }))}
              />
            </div>
          )}

          {/* Step 3: When should it move? */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ margin: 0, fontSize: '0.95rem' }}>3. Timing & Detour Constraints</h4>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Input
                  label="Earliest Pickup Time"
                  type="datetime-local"
                  value={formData.earliest_pickup}
                  onChange={(e) => setFormData({ ...formData, earliest_pickup: e.target.value })}
                />
                <Input
                  label="Latest Delivery Deadline"
                  type="datetime-local"
                  value={formData.latest_delivery}
                  onChange={(e) => setFormData({ ...formData, latest_delivery: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Input
                  label="Max Permitted Detour"
                  type="number"
                  unit="km"
                  value={formData.max_detour_km}
                  onChange={(e) => setFormData({ ...formData, max_detour_km: Number(e.target.value) })}
                  hint="Allowance for pooled vehicle detour"
                />
                <Input
                  label="Max Cost Willing to Pay (₹)"
                  type="number"
                  unit="₹"
                  value={formData.max_cost_inr}
                  onChange={(e) => setFormData({ ...formData, max_cost_inr: Number(e.target.value) })}
                  hint="Upper budget cap in Rupees"
                />
              </div>
            </div>
          )}

          {/* Step 4: Review */}
          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 style={{ margin: 0, fontSize: '0.95rem' }}>4. Review Shipment Request</h4>
              <div
                style={{
                  backgroundColor: '#FAF5EA',
                  border: '1px solid var(--border-line)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Requester:</span>
                  <strong>{formData.requester_name || 'Ramesh Patil (Kisan)'} ({formData.requester_type})</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Produce & Weight:</span>
                  <span>
                    <CommodityTag commodity={formData.commodity} /> <strong>{formData.weight_kg} kg</strong>
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Handling:</span>
                  <span>{formData.handling_type}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Budget Cap:</span>
                  <span className="mono-metric">
                    {formData.max_cost_inr ? `₹${Number(formData.max_cost_inr).toLocaleString('en-IN')}` : 'No cap'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Pickup Point:</span>
                  <span>{pickupLoc?.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Delivery Point:</span>
                  <span>{deliveryLoc?.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Ready Window:</span>
                  <span className="mono-metric">{formData.earliest_pickup.replace('T', ' ')} to {formData.latest_delivery.replace('T', ' ')}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
