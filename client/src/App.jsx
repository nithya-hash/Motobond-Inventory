import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Skeleton from './components/ui/Skeleton';
import { ToastProvider } from './components/ui/Toast';
import PublicLayout from './layouts/PublicLayout';
import LandingPage from './pages/LandingPage';

const PortalLayout = lazy(() => import('./layouts/PortalLayout'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const IndustriesPage = lazy(() => import('./pages/IndustriesPage'));
const CapabilitiesPage = lazy(() => import('./pages/CapabilitiesPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const InventoryPage = lazy(() => import('./pages/inventory/InventoryPage'));
const AddStockPage = lazy(() => import('./pages/inventory/AddStockPage'));
const CutTapePage = lazy(() => import('./pages/inventory/CutTapePage'));
const StockHistoryPage = lazy(() => import('./pages/inventory/StockHistoryPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminVendorsPage = lazy(() => import('./pages/admin/AdminVendorsPage'));
const AdminVendorDetailPage = lazy(() => import('./pages/admin/AdminVendorDetailPage'));
const AdminEnquiriesPage = lazy(() => import('./pages/admin/AdminEnquiriesPage'));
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
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/industries" element={<IndustriesPage />} />
                <Route path="/capabilities" element={<CapabilitiesPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="/employee" element={<PortalLayout portal="employee" />}>
                <Route index element={<Navigate to="inventory" replace />} />
                <Route path="inventory" element={<InventoryPage portal="employee" />} />
                <Route path="add-stock" element={<AddStockPage portal="employee" />} />
                <Route path="cut-tape" element={<CutTapePage portal="employee" />} />
                <Route path="history" element={<StockHistoryPage portal="employee" />} />
              </Route>

              <Route path="/admin" element={<PortalLayout portal="admin" />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="inventory" element={<InventoryPage portal="admin" />} />
                <Route path="add-stock" element={<AddStockPage portal="admin" />} />
                <Route path="cut-tape" element={<CutTapePage portal="admin" />} />
                <Route path="history" element={<StockHistoryPage portal="admin" />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="vendors" element={<AdminVendorsPage />} />
                <Route path="vendors/:id" element={<AdminVendorDetailPage />} />
                <Route path="enquiries" element={<AdminEnquiriesPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </HelmetProvider>
  );
}
