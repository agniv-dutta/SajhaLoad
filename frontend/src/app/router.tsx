import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { WelcomePage } from '../features/welcome/WelcomePage';
import { OverviewPage } from '../features/overview/OverviewPage';
import { ShipmentsPage } from '../features/shipments/ShipmentsPage';
import { VehiclesPage } from '../features/vehicles/VehiclesPage';
import { OptimisePage } from '../features/optimisation/OptimisePage';
import { TripsPage } from '../features/trips/TripsPage';
import { BackhaulPage } from '../features/backhaul/BackhaulPage';
import { AssistantPage } from '../features/assistant/AssistantPage';
import { DemoDataPage } from '../features/demo-data/DemoDataPage';
import { DesignSystemShowcase } from '../features/showcase/DesignSystemShowcase';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <OverviewPage />,
      },
      {
        path: 'overview',
        element: <OverviewPage />,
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
      {
        path: '*',
        element: <Navigate to="/overview" replace />,
      },
    ],
  },
]);
