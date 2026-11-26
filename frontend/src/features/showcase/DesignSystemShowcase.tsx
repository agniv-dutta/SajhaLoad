import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CommodityTag, RouteStopMarker } from '../../components/ui/CommodityTag';
import { MetricCard } from '../../components/ui/MetricCard';
import { Banner } from '../../components/ui/Banner';
import { Modal } from '../../components/ui/Modal';
import { Drawer } from '../../components/ui/Drawer';
import { Input, Select } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../components/feedback/ToastContext';
import { Sparkles, Package, Truck, ArrowRight } from 'lucide-react';

export const DesignSystemShowcase: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { showToast } = useToast();

  const colors = [
    { name: 'Jamun Ink', hex: '#30243B', role: 'Main text, dark nav, strong contrast' },
    { name: 'Turmeric', hex: '#F3BE43', role: 'Primary action, active selection, highlights' },
    { name: 'Guava', hex: '#E66B55', role: 'Alerts, attention, high-priority states' },
    { name: 'Leaf', hex: '#356B4D', role: 'Success, available vehicles, confirmed states' },
    { name: 'Rice Paper', hex: '#F7F1E5', role: 'Main canvas background' },
    { name: 'Chalk', hex: '#FFFCF5', role: 'Cards and form surfaces' },
    { name: 'Monsoon Blue', hex: '#A9C9D2', role: 'Map/water/secondary information' },
    { name: 'Brinjal', hex: '#655274', role: 'Secondary accent and data series' },
    { name: 'Ink Muted', hex: '#746B78', role: 'Secondary text' },
    { name: 'Line', hex: '#DDD4C6', role: 'Borders and separators' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1080px' }}>
      <div>
        <div className="crate-tag" style={{ marginBottom: '6px' }}>
          INTERNAL DESIGN SHOWCASE
        </div>
        <h1>Mandi Fieldbook Design System</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
          A grounded, practical field coordination tool inspired by produce-crate markings, mandi ledgers,
          painted rural road signs and route atlases.
        </p>
      </div>

      {/* Colour Palette */}
      <Card title="1. Mandi Monsoon Palette">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
          {colors.map((c) => (
            <div
              key={c.name}
              style={{
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div style={{ height: '54px', backgroundColor: c.hex }} />
              <div style={{ padding: '8px 10px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{c.name}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {c.hex}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--color-ink-muted)', marginTop: '4px' }}>
                  {c.role}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Typography & Motifs */}
      <Card title="2. Typography & Produce Motifs">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              HEADINGS: Bricolage Grotesque
            </span>
            <h2 style={{ margin: 0 }}>More produce moving. Fewer journeys wasted.</h2>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginTop: '8px' }}>
              BODY: Instrument Sans
            </span>
            <p style={{ margin: 0 }}>
              Bring nearby loads together, find a feasible vehicle and share the journey more transparently.
            </p>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginTop: '8px' }}>
              METRICS / IDS: IBM Plex Mono
            </span>
            <div className="mono-metric" style={{ fontSize: '1.2rem', fontWeight: 700 }}>
              TRIP-2026-NPH-04 • 1,240 kg • ₹3,850 • 42.6 km
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              COMMODITY CRATE TAGS:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <CommodityTag commodity="ONIONS" />
              <CommodityTag commodity="TOMATOES" />
              <CommodityTag commodity="POTATOES" />
              <CommodityTag commodity="GRAINS" />
              <CommodityTag commodity="FERTILISER" />
            </div>

            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginTop: '6px' }}>
              ROAD-SIGN STOP MARKERS:
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <RouteStopMarker sequence={1} type="ORIGIN" />
              <RouteStopMarker sequence={2} type="PICKUP" />
              <RouteStopMarker sequence={3} type="PICKUP" />
              <RouteStopMarker sequence={4} type="DELIVERY" />
            </div>

            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginTop: '6px' }}>
              STATUS BADGES:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <Badge variant="success">AVAILABLE</Badge>
              <Badge variant="warning">AWAITING APPROVAL</Badge>
              <Badge variant="danger">CANCELLED</Badge>
              <Badge variant="info">IN TRANSIT</Badge>
              <Badge variant="turmeric">PROPOSED TRIP</Badge>
              <Badge variant="neutral">SYNTHETIC DATA</Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* Buttons & Interactive Controls */}
      <Card title="3. Buttons & Interaction Triggers">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <Button variant="primary" leftIcon={<Sparkles size={16} />}>
            Run Optimisation
          </Button>
          <Button variant="secondary" leftIcon={<Package size={16} />}>
            Add Shipment
          </Button>
          <Button variant="outline">Secondary Action</Button>
          <Button variant="danger">Cancel Trip</Button>
          <Button variant="primary" isLoading>
            Solving VRP...
          </Button>
          <Button
            variant="secondary"
            onClick={() => showToast({ type: 'success', title: 'Toast Notification', message: 'Operational state synchronized.' })}
          >
            Trigger Toast
          </Button>
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            Open Dialog
          </Button>
          <Button variant="outline" onClick={() => setDrawerOpen(true)}>
            Open Drawer
          </Button>
        </div>
      </Card>

      {/* Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <MetricCard label="Available Loads" value="18" subValue="Total 7,420 kg" accent="turmeric" />
        <MetricCard label="Active Fleet" value="6" subValue="850 kg avg payload" accent="leaf" />
        <MetricCard label="Est. Freight Cost" value="₹14,200" subValue="Sajha pooled rate" accent="jamun" />
        <MetricCard label="Capacity Utilisation" value="78%" subValue="+22% vs independent" accent="leaf" />
      </div>

      {/* Informational Banners */}
      <Card title="4. Operational Banners">
        <Banner variant="info" title="Optimization Strategy">
          Proposals are calculated using OR-Tools VRP model with hard delivery deadlines and capacity limits.
        </Banner>
        <Banner variant="warning" title="Awaiting Transporter Confirmation">
          Trip #TRIP-802 requires acceptance by driver before load dispatch can begin.
        </Banner>
        <Banner variant="danger" title="Disruption Alert">
          Vehicle VEH-004 reported mechanical delay. 2 shipments require alternative backhaul allocation.
        </Banner>
      </Card>

      {/* Empty State */}
      <EmptyState
        icon={<Package size={36} />}
        title="No unassigned loads in this sector"
        description="All registered farm shipments have either been aggregated into active trips or cleared for transport."
        action={<Button variant="primary">Add New Shipment Request</Button>}
      />

      {/* Modal Demo */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Trip Confirmation Dialog"
        subtitle="Review economics before notifying driver"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              Confirm Trip
            </Button>
          </>
        }
      >
        <p>
          This is an accessible modal dialog styled in the Mandi Fieldbook design system.
          It traps keyboard events and handles Escape cleanly.
        </p>
      </Modal>

      {/* Drawer Demo */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Shipment Inspection"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <strong>Shipment Reference:</strong>
            <div className="mono-metric">SHP-2026-ONION-01</div>
          </div>
          <div>
            <strong>Commodity:</strong>
            <div style={{ marginTop: '4px' }}>
              <CommodityTag commodity="ONIONS" />
            </div>
          </div>
        </div>
      </Drawer>
    </div>
  );
};
