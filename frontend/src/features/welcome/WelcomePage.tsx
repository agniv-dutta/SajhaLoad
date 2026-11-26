import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { CommodityTag } from '../../components/ui/CommodityTag';
import { ArrowRight, User, Truck, ShieldAlert, Sparkles, MapPin, Compass } from 'lucide-react';

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Hero Atlas Banner */}
      <div
        style={{
          backgroundColor: '#271C30',
          color: '#FAF5EA',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid #433350',
          padding: '36px 32px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div style={{ maxWidth: '640px', position: 'relative', zIndex: 2 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'rgba(243, 190, 67, 0.15)',
              border: '1px solid var(--color-turmeric)',
              color: 'var(--color-turmeric)',
              padding: '2px 8px',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.75rem',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              marginBottom: '12px',
            }}
          >
            TECH4BHARAT PS 5.3 PROTOTYPE
          </div>
          <h1
            style={{
              color: '#FFFFFF',
              fontSize: '2.4rem',
              lineHeight: 1.15,
              fontWeight: 800,
              marginBottom: '12px',
            }}
          >
            More produce moving.
            <br />
            <span style={{ color: 'var(--color-turmeric)' }}>Fewer journeys wasted.</span>
          </h1>
          <p
            style={{
              fontSize: '1.05rem',
              lineHeight: 1.5,
              color: '#D4CADB',
              marginBottom: '24px',
              maxWidth: '560px',
            }}
          >
            Bring nearby loads together, find a feasible vehicle and share the journey more transparently.
            A practical field coordination engine for India's rural mandi corridors.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('/shipments?action=new')}
              leftIcon={<User size={18} />}
            >
              Explore as a Farmer
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/vehicles')}
              leftIcon={<Truck size={18} />}
            >
              Explore as a Transporter
            </Button>
            <Button
              variant="outline"
              size="lg"
              style={{ color: '#FFF', borderColor: 'rgba(255,255,255,0.3)' }}
              onClick={() => navigate('/overview')}
              leftIcon={<Compass size={18} />}
            >
              Open Coordination Desk
            </Button>
          </div>
        </div>

        {/* Illustrated Route Atlas Graphic Motif */}
        <div
          style={{
            position: 'absolute',
            right: '-10px',
            top: '20px',
            bottom: '20px',
            width: '320px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            opacity: 0.9,
          }}
          className="welcome-atlas-graphic"
        >
          <div
            style={{
              border: '2px dashed #6A567B',
              borderRadius: 'var(--radius-sm)',
              padding: '16px',
              backgroundColor: 'rgba(48, 36, 59, 0.7)',
            }}
          >
            <div style={{ fontSize: '0.72rem', color: 'var(--color-monsoon-blue)', fontFamily: 'var(--font-mono)', marginBottom: '8px' }}>
              CONVERGING MANDI ROUTE CORRIDOR
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="stop-marker-badge" style={{ backgroundColor: 'var(--color-turmeric)', color: '#000' }}>1</span>
                <span style={{ fontSize: '0.8rem', color: '#FFF' }}>Niphad Village (450 kg)</span>
                <CommodityTag commodity="ONIONS" />
              </div>
              <div style={{ borderLeft: '2px dotted var(--color-monsoon-blue)', height: '14px', marginLeft: '11px' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="stop-marker-badge" style={{ backgroundColor: 'var(--color-turmeric)', color: '#000' }}>2</span>
                <span style={{ fontSize: '0.8rem', color: '#FFF' }}>Ozhar Farm Pool (600 kg)</span>
                <CommodityTag commodity="TOMATOES" />
              </div>
              <div style={{ borderLeft: '2px dotted var(--color-monsoon-blue)', height: '14px', marginLeft: '11px' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="stop-marker-badge" style={{ backgroundColor: 'var(--color-leaf)', color: '#FFF' }}>3</span>
                <span style={{ fontSize: '0.8rem', color: '#FFF', fontWeight: 700 }}>Nashik APMC Mandi</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Step Process Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '12px',
        }}
      >
        <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-line)', padding: '16px', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-turmeric)', fontWeight: 700 }}>
            STEP 01
          </div>
          <h4 style={{ margin: '4px 0 6px' }}>Register</h4>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Farmers register produce ready to move with weight, handling requirements and time window.
          </p>
        </div>

        <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-line)', padding: '16px', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-turmeric)', fontWeight: 700 }}>
            STEP 02
          </div>
          <h4 style={{ margin: '4px 0 6px' }}>Combine</h4>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Compatible commodity loads along the same village corridor are clustered to prevent empty runs.
          </p>
        </div>

        <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-line)', padding: '16px', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-turmeric)', fontWeight: 700 }}>
            STEP 03
          </div>
          <h4 style={{ margin: '4px 0 6px' }}>Optimise</h4>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            OR-Tools Vehicle Routing solver schedules multi-stop pickups, matching vehicle capacity and deadlines.
          </p>
        </div>

        <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-line)', padding: '16px', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-turmeric)', fontWeight: 700 }}>
            STEP 04
          </div>
          <h4 style={{ margin: '4px 0 6px' }}>Share</h4>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Transparent weight-proportional freight cost allocation ensures every farmer saves compared to hiring solo.
          </p>
        </div>
      </div>

      {/* Perspective Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <Card title="For Farmers & FPOs" subtitle="Lower transport cost per quintal">
          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Never pay for a full truck when you only have 400 kg of produce. Combine with nearby growers and see your exact cost share before dispatch.
          </p>
          <Button variant="secondary" onClick={() => navigate('/shipments')}>
            View Load Board →
          </Button>
        </Card>

        <Card title="For Local Transporters" subtitle="Higher capacity utilisation & return loads">
          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Fill idle capacity with aggregated village pickups, review stop order upfront, and identify compatible backhauls from the mandi.
          </p>
          <Button variant="secondary" onClick={() => navigate('/vehicles')}>
            View Fleet Capacity →
          </Button>
        </Card>

        <Card title="For Logistics Coordinators" subtitle="Operational optimisation & audit">
          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Run VRP optimisation, benchmark against greedy & independent baselines, simulate disruption recovery, and verify fairness.
          </p>
          <Button variant="primary" onClick={() => navigate('/optimise')}>
            Launch Optimiser →
          </Button>
        </Card>
      </div>
    </div>
  );
};
