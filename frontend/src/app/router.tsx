import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { LandingPage } from '../features/landing/LandingPage';
import { WelcomePage } from '../features/welcome/WelcomePage';
import { OverviewPage } from '../features/overview/OverviewPage';
import { FleetDashboardPage } from '../features/fleet/FleetDashboardPage';
import { ShipmentsPage } from '../features/shipments/ShipmentsPage';
import { VehiclesPage } from '../features/vehicles/VehiclesPage';
import { OptimisePage } from '../features/optimisation/OptimisePage';
import { TripsPage } from '../features/trips/TripsPage';
import { BackhaulPage } from '../features/backhaul/BackhaulPage';
import { AssistantPage } from '../features/assistant/AssistantPage';
import { DemoDataPage } from '../features/demo-data/DemoDataPage';
import { DesignSystemShowcase } from '../features/showcase/DesignSystemShowcase';

/**
 * Route map:
 * - `/` is the public landing page (no app shell, readable offline).
 * - Product journeys live under the AppShell with refresh-safe paths.
 * - Unknown paths fall back to the landing page (no dead links).
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        path: 'overview',
        element: <OverviewPage />,
      },
      {
        path: 'fleet',
        element: <FleetDashboardPage />,
      },
      {
        path: 'welcome',
        element: <WelcomePage />,
      },
      {
        path: 'shipments',
        element: <ShipmentsPage />,
      },
      {
        path: 'vehicles',
        element: <VehiclesPage />,
      },
      {
        path: 'optimise',
        element: <OptimisePage />,
      },
      {
        path: 'trips',
        element: <TripsPage />,
      },
      {
        path: 'return-loads',
        element: <BackhaulPage />,
      },
      {
        path: 'assistant',
        element: <AssistantPage />,
      },
      {
        path: 'demo-data',
        element: <DemoDataPage />,
      },
      {
        path: 'design-system',
        element: <DesignSystemShowcase />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
