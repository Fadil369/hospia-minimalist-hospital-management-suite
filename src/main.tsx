import '@/lib/errorReporter';
import { enableMapSet } from "immer";
enableMapSet();
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import '@/index.css'
import { HomePage } from '@/pages/HomePage'
import { PatientsPage } from '@/pages/PatientsPage';
import { AppointmentsPage } from '@/pages/AppointmentsPage';
import { MainLayout } from '@/components/layout/MainLayout';
import { Toaster } from '@/components/ui/sonner';
const queryClient = new QueryClient();
const AppRoot = () => (
  <MainLayout>
    <Outlet />
    <Toaster richColors closeButton />
  </MainLayout>
);
const router = createBrowserRouter([
  {
    element: <AppRoot />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/patients", element: <PatientsPage /> },
      { path: "/appointments", element: <AppointmentsPage /> },
      // Mock pages for Phase 2+
      { path: "/staff", element: <div className="p-8">Staff Page (coming soon)</div> },
      { path: "/inventory", element: <div className="p-8">Inventory Page (coming soon)</div> },
      { path: "/billing", element: <div className="p-8">Billing Page (coming soon)</div> },
    ]
  },
]);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
    </QueryClientProvider>
  </StrictMode>,
)