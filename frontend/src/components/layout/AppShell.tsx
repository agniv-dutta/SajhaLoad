import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Truck,
  Sparkles,
  Route,
  RotateCcw,
  Bot,
  Database,
  Palette,
  Menu,
  X,
  Compass,
  Gauge,
} from 'lucide-react';
import { ContextBar } from './ContextBar';
import { DemoRole } from '../../types';

export const AppShell: React.FC = () => {
  const [role, setRole] = useState<DemoRole>('coordinator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { to: '/overview', label: 'Field Overview', icon: <LayoutDashboard size={18} /> },
    { to: '/fleet', label: 'Fleet Dashboard', icon: <Gauge size={18} /> },
    { to: '/shipments', label: 'Shipments', icon: <Package size={18} /> },
    { to: '/vehicles', label: 'Vehicles', icon: <Truck size={18} /> },
    { to: '/optimise', label: 'Optimise Loads', icon: <Sparkles size={18} /> },
    { to: '/trips', label: 'Trips & Dispatch', icon: <Route size={18} /> },
    { to: '/return-loads', label: 'Return Loads', icon: <RotateCcw size={18} /> },
    { to: '/assistant', label: 'Sajha Assistant', icon: <Bot size={18} /> },
    { to: '/demo-data', label: 'Demo & Data', icon: <Database size={18} /> },
    { to: '/design-system', label: 'Design System', icon: <Palette size={18} /> },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-canvas)' }}>
      {/* Desktop Sidebar Navigation */}
      <aside
        style={{
          width: '230px',
          backgroundColor: 'var(--bg-sidebar)',
          color: 'var(--text-on-dark)',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}
        className="desktop-sidebar"
      >
        {/* Brand Wordmark */}
        <div
          style={{
            padding: '20px 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              backgroundColor: 'var(--color-turmeric)',
              borderRadius: 'var(--radius-xs)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              color: 'var(--color-jamun-ink)',
              fontSize: '1.2rem',
              fontFamily: 'var(--font-heading)',
            }}
          >
            सा
          </div>
          <div>
            <div
              style={{
                fontFamily: 'var(--font-heading)',
                fontWeight: 800,
                fontSize: '1.2rem',
                letterSpacing: '-0.02em',
                lineHeight: 1,
                color: '#FFFFFF',
              }}
            >
              SajhaLoad
            </div>
            <div
              style={{
                fontSize: '0.68rem',
                color: 'var(--color-monsoon-blue)',
                fontFamily: 'var(--font-mono)',
                letterSpacing: '0.04em',
                marginTop: '3px',
              }}
            >
              RURAL FREIGHT POOL
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav style={{ padding: '12px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  color: isActive ? 'var(--color-jamun-ink)' : '#D1CAD8',
                  backgroundColor: isActive ? 'var(--color-turmeric)' : 'transparent',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: '0.86rem',
                  textDecoration: 'none',
                  transition: 'background 0.15s ease',
                }}
              >
                <span style={{ color: isActive ? 'var(--color-jamun-ink)' : 'var(--color-monsoon-blue)' }}>
                  {item.icon}
                </span>
                <span style={{ color: 'inherit' }}>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Welcome link & Theme info */}
        <div
          style={{
            padding: '14px 16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            fontSize: '0.75rem',
            color: 'var(--color-monsoon-blue)',
          }}
        >
          <NavLink
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: '#FFFFFF',
              textDecoration: 'none',
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            <Compass size={14} color="var(--color-turmeric)" />
            <span>Public Landing Page</span>
          </NavLink>
          <NavLink
            to="/welcome"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: '#FFFFFF',
              textDecoration: 'none',
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            <Compass size={14} color="var(--color-turmeric)" />
            <span>Product Welcome Screen</span>
          </NavLink>
          <div style={{ opacity: 0.7, fontSize: '0.7rem' }}>SajhaLoad Prototype</div>
        </div>
      </aside>

      {/* Main Canvas Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Simulated Demo Banner */}
        <div className="simulated-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ backgroundColor: 'var(--color-turmeric)', color: '#000', padding: '1px 6px', borderRadius: '2px', fontWeight: 700, fontSize: '0.68rem' }}>
              SIMULATED DEMO DATA
            </span>
            <span>Nashik APMC Operational Pilot -- All distances, loads & vehicles are synthetic scenarios</span>
          </div>
          <NavLink to="/demo-data" style={{ color: 'var(--color-turmeric)', textDecoration: 'underline', fontSize: '0.72rem' }}>
            Data & Seed Settings →
          </NavLink>
        </div>

        {/* Context Bar */}
        <ContextBar currentRole={role} onRoleChange={setRole} />

        {/* Content Outlet */}
        <main style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
          <Outlet context={{ currentRole: role }} />
        </main>
      </div>
    </div>
  );
};
