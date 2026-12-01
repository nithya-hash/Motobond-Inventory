import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Skeleton, ToastProvider } from './components/ui';

const PublicLayout = lazy(() => import('./layouts/PublicLayout'));
const PortalLayout = lazy(() => import('./layouts/PortalLayout'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const EmployeeInventoryPage = lazy(() => import('./pages/EmployeeInventoryPage'));
const PortalPlaceholderPage = lazy(() => import('./pages/PortalPlaceholderPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageFallback() {
  return (
    <div style={{ padding: 'var(--space-8)', maxWidth: 960, margin: '0 auto' }}>
      <Skeleton height={28} width="40%" style={{ marginBottom: 16 }} />
      <Skeleton height={160} />
    </div>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <ToastProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
              </Route>

              <Route path="/employee" element={<PortalLayout portal="employee" />}>
                <Route index element={<Navigate to="inventory" replace />} />
                <Route path="inventory" element={<EmployeeInventoryPage />} />
                <Route
                  path="add-stock"
                  element={
                    <PortalPlaceholderPage
                      title="Add Stock"
                      subtitle="Receive bulk adhesive tape rolls into inventory."
                    />
                  }
                />
                <Route
                  path="cut-tape"
                  element={
                    <PortalPlaceholderPage
                      title="Cut Tape"
                      subtitle="Deduct cut length from an available roll and update remaining metres."
                    />
                  }
                />
                <Route
                  path="history"
                  element={
                    <PortalPlaceholderPage
                      title="Stock History"
                      subtitle="Audit stock receipts, tape cuts, adjustments, and damaged rolls."
                    />
                  }
                />
              </Route>

              <Route path="/admin" element={<PortalLayout portal="admin" />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route
                  path="dashboard"
                  element={
                    <PortalPlaceholderPage
                      title="Dashboard"
                      subtitle="Inventory KPIs, valuation, low-stock panel, and recent stock movements."
                    />
                  }
                />
                <Route
                  path="inventory"
                  element={
                    <PortalPlaceholderPage
                      title="Inventory"
                      subtitle="View all tape products, roll counts, and low-stock filters."
                    />
                  }
                />
                <Route
                  path="add-stock"
                  element={
                    <PortalPlaceholderPage
                      title="Add Stock"
                      subtitle="Record vendor purchases and receive new tape rolls."
                    />
                  }
                />
                <Route
                  path="cut-tape"
                  element={
                    <PortalPlaceholderPage
                      title="Cut Tape"
                      subtitle="Deduct cut length from an available roll."
                    />
                  }
                />
                <Route
                  path="history"
                  element={
                    <PortalPlaceholderPage
                      title="Stock History"
                      subtitle="Full transaction ledger across receipts, cuts, adjustments, and damage."
                    />
                  }
                />
                <Route
                  path="products"
                  element={
                    <PortalPlaceholderPage
                      title="Products"
                      subtitle="Manage automotive tape SKUs, specs, pricing, and minimum stock levels."
                    />
                  }
                />
                <Route
                  path="vendors"
                  element={
                    <PortalPlaceholderPage
                      title="Vendors"
                      subtitle="Manage tape suppliers and view vendor-wise purchase history."
                    />
                  }
                />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </HelmetProvider>
  );
}
