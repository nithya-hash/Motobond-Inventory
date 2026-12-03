import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Phone, User } from 'lucide-react';
import {
  getVendor,
  getVendorProducts,
  getVendorPurchases,
  setVendorStatus,
  useFetch,
} from '../../api';
import Seo from '../../components/Seo';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Skeleton,
  useToast,
} from '../../components/ui';
import { PAGE_SIZE } from '../../utils/constants';
import { formatCurrency, formatDate, formatMetres } from '../../utils/format';
import VendorFormModal from './VendorFormModal';

const PURCHASE_COLUMNS = [
  {
    key: 'purchaseDate',
    header: 'Date',
    render: (row) => (
      <span className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
        {formatDate(row.purchaseDate)}
      </span>
    ),
  },
  {
    key: 'invoiceNumber',
    header: 'Invoice',
    render: (row) => (
      <span className="tabular-nums" style={{ fontWeight: 600 }}>
        {row.invoiceNumber || '—'}
      </span>
    ),
  },
  {
    key: 'items',
    header: 'Lines',
    render: (row) => {
      const items = Array.isArray(row.items) ? row.items : [];
      const totalRolls = items.reduce((sum, item) => sum + (item.rollCount || 0), 0);
      const preview = items
        .slice(0, 3)
        .map((item) => `${item.product?.sku || item.product?.name || 'Item'} × ${item.rollCount}`)
        .join(', ');
      const suffix = items.length > 3 ? ` +${items.length - 3} more` : '';

      return (
        <div>
          <div className="tabular-nums" style={{ fontWeight: 600 }}>
            {items.length} {items.length === 1 ? 'line' : 'lines'} ({totalRolls}{' '}
            {totalRolls === 1 ? 'roll' : 'rolls'})
          </div>
          {preview && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {preview}
              {suffix}
            </div>
          )}
        </div>
      );
    },
  },
  {
    key: 'totalAmount',
    header: 'Total Amount',
    align: 'right',
    render: (row) => (
      <span className="tabular-nums" style={{ fontWeight: 600 }}>
        {formatCurrency(row.totalAmount)}
      </span>
    ),
  },
];

const PRODUCT_COLUMNS = [
  {
    key: 'name',
    header: 'Product',
    render: (row) => (
      <div>
        <div style={{ fontWeight: 600 }}>{row.name}</div>
        <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {row.sku}
          {row.category ? ` • ${row.category}` : ''}
        </div>
      </div>
    ),
  },
  {
    key: 'totalRolls',
    header: 'Total Rolls',
    align: 'right',
    render: (row) => <span className="tabular-nums">{row.totalRolls ?? 0}</span>,
  },
  {
    key: 'totalMetres',
    header: 'Total Metres',
    align: 'right',
    render: (row) => (
      <span className="tabular-nums" style={{ fontWeight: 600 }}>
        {formatMetres(row.totalMetres)}
      </span>
    ),
  },
  {
    key: 'lastPurchaseDate',
    header: 'Last Purchase Date',
    render: (row) => (
      <span className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
        {formatDate(row.lastPurchaseDate)}
      </span>
    ),
  },
];

export default function AdminVendorDetailPage() {
  const { id } = useParams();
  const { addToast } = useToast();
  const [purchasesPage, setPurchasesPage] = useState(1);
  const [productsPage, setProductsPage] = useState(1);
  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  useEffect(() => {
    setPurchasesPage(1);
    setProductsPage(1);
  }, [id]);

  const {
    data: vendor,
    loading: vendorLoading,
    error: vendorError,
    refetch: refetchVendor,
  } = useFetch(({ signal }) => getVendor(id, { signal }), [id]);

  const {
    data: purchasesData,
    meta: purchasesMeta,
    loading: purchasesLoading,
    error: purchasesError,
    refetch: refetchPurchases,
  } = useFetch(
    ({ signal }) =>
      getVendorPurchases(id, { page: purchasesPage, limit: PAGE_SIZE }, { signal }),
    [id, purchasesPage]
  );

  const {
    data: productsData,
    loading: productsLoading,
    error: productsError,
    refetch: refetchProducts,
  } = useFetch(({ signal }) => getVendorProducts(id, { signal }), [id]);

  const handleToggleStatus = async () => {
    if (!vendor) return;
    const nextActive = !vendor.isActive;
    setStatusSubmitting(true);
    try {
      await setVendorStatus(vendor._id, nextActive);
      addToast({
        title: nextActive ? 'Vendor reactivated' : 'Vendor deactivated',
        message: `${vendor.name} is now ${nextActive ? 'active' : 'inactive'}.`,
        variant: nextActive ? 'success' : 'info',
      });
      setStatusOpen(false);
      refetchVendor();
    } catch (err) {
      addToast({
        title: 'Status update failed',
        message: err.message || 'Could not update vendor status.',
        variant: 'danger',
      });
    } finally {
      setStatusSubmitting(false);
    }
  };

  const purchases = Array.isArray(purchasesData) ? purchasesData : [];
  const products = Array.isArray(productsData) ? productsData : [];
  const productsTotal = products.length;
  const productsPages = Math.max(1, Math.ceil(productsTotal / PAGE_SIZE));
  const safeProductsPage = Math.min(productsPage, productsPages);
  const paginatedProducts = products.slice(
    (safeProductsPage - 1) * PAGE_SIZE,
    safeProductsPage * PAGE_SIZE
  );

  return (
    <>
      <Seo
        title={`${vendor?.name || 'Vendor Details'} — Admin Portal`}
        noindex
      />

      <div style={{ marginBottom: 'var(--space-4)' }}>
        <Link to="/admin/vendors" className="mb-btn mb-btn--ghost mb-btn--sm">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to Vendors
        </Link>
      </div>

      {vendorLoading ? (
        <div className="mb-stack">
          <Skeleton height={44} width="45%" />
          <Skeleton height={160} />
        </div>
      ) : vendorError ? (
        <ErrorState
          title="Could not load vendor"
          description={vendorError.message || 'Vendor details could not be retrieved.'}
          onRetry={refetchVendor}
        />
      ) : vendor ? (
        <div className="mb-stack">
          <PageHeader
            title={vendor.name}
            subtitle="Supplier contact profile, purchase invoices, and tape product totals."
            actions={
              <div className="mb-action-group">
                <Badge status={vendor.isActive ? 'active' : 'inactive'} />
                <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                  Edit Vendor
                </Button>
                <Button
                  variant={vendor.isActive ? 'ghost' : 'secondary'}
                  size="sm"
                  onClick={() => setStatusOpen(true)}
                >
                  {vendor.isActive ? 'Deactivate' : 'Reactivate'}
                </Button>
              </div>
            }
          />

          <Card title="Contact Information">
            <div className="mb-summary-grid">
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">
                  <User size={12} aria-hidden="true" style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Contact Person
                </div>
                <div style={{ fontWeight: 600, marginTop: 6 }}>
                  {vendor.contactPerson || '—'}
                </div>
              </div>

              <div className="mb-summary-item">
                <div className="mb-summary-item__label">
                  <Phone size={12} aria-hidden="true" style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Phone
                </div>
                <div className="tabular-nums" style={{ fontWeight: 600, marginTop: 6 }}>
                  {vendor.phone || '—'}
                </div>
              </div>

              <div className="mb-summary-item">
                <div className="mb-summary-item__label">
                  <Mail size={12} aria-hidden="true" style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Email
                </div>
                <div style={{ fontWeight: 600, marginTop: 6, overflowWrap: 'anywhere' }}>
                  {vendor.email || '—'}
                </div>
              </div>

              <div className="mb-summary-item">
                <div className="mb-summary-item__label">
                  <MapPin size={12} aria-hidden="true" style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Address
                </div>
                <div style={{ marginTop: 6, color: 'var(--text-secondary)', fontSize: 14 }}>
                  {vendor.address || '—'}
                </div>
              </div>
            </div>
          </Card>

          <Card
            title={
              purchasesMeta?.total != null
                ? `Purchase History (${purchasesMeta.total})`
                : 'Purchase History'
            }
            flush={purchases.length > 0}
          >
            {purchasesLoading ? (
              <div
                style={{
                  padding: 'var(--space-6)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-3)',
                }}
              >
                <Skeleton height={40} />
                <Skeleton height={40} />
                <Skeleton height={40} />
              </div>
            ) : purchasesError ? (
              <div style={{ padding: 'var(--space-6)' }}>
                <ErrorState
                  description={
                    purchasesError.message || 'Could not load vendor purchase history.'
                  }
                  onRetry={refetchPurchases}
                />
              </div>
            ) : purchases.length === 0 ? (
              <EmptyState
                title="No purchases recorded"
                description="No stock receipts have been recorded for this vendor yet."
              />
            ) : (
              <>
                <DataTable
                  columns={PURCHASE_COLUMNS}
                  data={purchases}
                  caption={`Purchase history for ${vendor.name}`}
                />
                <div style={{ padding: '0 var(--space-6) var(--space-4)' }}>
                  <Pagination
                    page={purchasesMeta?.page || purchasesPage}
                    pages={purchasesMeta?.pages || 1}
                    total={purchasesMeta?.total}
                    onPageChange={setPurchasesPage}
                  />
                </div>
              </>
            )}
          </Card>

          <Card
            title={`Products Purchased (${products.length})`}
            flush={products.length > 0}
          >
            {productsLoading ? (
              <div
                style={{
                  padding: 'var(--space-6)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-3)',
                }}
              >
                <Skeleton height={40} />
                <Skeleton height={40} />
                <Skeleton height={40} />
              </div>
            ) : productsError ? (
              <div style={{ padding: 'var(--space-6)' }}>
                <ErrorState
                  description={
                    productsError.message || 'Could not load products purchased from this vendor.'
                  }
                  onRetry={refetchProducts}
                />
              </div>
            ) : products.length === 0 ? (
              <EmptyState
                title="No products purchased yet"
                description="Products received from this vendor will appear here with roll and metre totals."
              />
            ) : (
              <>
                <DataTable
                  columns={PRODUCT_COLUMNS}
                  data={paginatedProducts}
                  caption={`Products purchased from ${vendor.name}`}
                />
                <div style={{ padding: '0 var(--space-6) var(--space-4)' }}>
                  <Pagination
                    page={safeProductsPage}
                    pages={productsPages}
                    total={productsTotal}
                    onPageChange={setProductsPage}
                  />
                </div>
              </>
            )}
          </Card>
        </div>
      ) : null}

      <VendorFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        vendor={vendor}
        onSaved={refetchVendor}
      />

      <ConfirmDialog
        open={statusOpen}
        onClose={() => !statusSubmitting && setStatusOpen(false)}
        onConfirm={handleToggleStatus}
        title={
          vendor
            ? `${vendor.isActive ? 'Deactivate' : 'Reactivate'} ${vendor.name}?`
            : 'Update Vendor Status'
        }
        message={
          vendor?.isActive
            ? `Deactivating ${vendor.name} prevents receiving new stock from this vendor. All existing purchase invoices, rolls, and stock history are kept intact.`
            : `Reactivating ${vendor?.name} allows receiving new stock purchases from this vendor again.`
        }
        confirmLabel={vendor?.isActive ? 'Deactivate Vendor' : 'Reactivate Vendor'}
        variant={vendor?.isActive ? 'danger' : 'primary'}
        loading={statusSubmitting}
      />
    </>
  );
}
