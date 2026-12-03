import React, { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { listVendors, setVendorStatus, useFetch } from '../../api';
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
  SearchInput,
  Skeleton,
  useToast,
} from '../../components/ui';
import { PAGE_SIZE } from '../../utils/constants';
import VendorFormModal from './VendorFormModal';

const STATUS_TABS = [
  { key: 'true', label: 'Active' },
  { key: 'false', label: 'Inactive' },
  { key: 'all', label: 'All' },
];

export default function AdminVendorsPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const statusParam = searchParams.get('isActive') || 'true';
  const isActiveFilter = ['true', 'false', 'all'].includes(statusParam) ? statusParam : 'true';
  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [formOpen, setFormOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const updateParams = useCallback(
    (patch, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([key, val]) => {
            if (
              val === undefined ||
              val === null ||
              val === '' ||
              (key === 'isActive' && val === 'true')
            ) {
              next.delete(key);
            } else {
              next.set(key, String(val));
            }
          });
          if (resetPage) next.delete('page');
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const handleSearchChange = useCallback(
    (nextSearch) => {
      if (nextSearch === search) return;
      updateParams({ search: nextSearch }, true);
    },
    [search, updateParams]
  );

  const { data, meta, loading, error, refetch } = useFetch(
    ({ signal }) =>
      listVendors(
        {
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
          isActive: isActiveFilter,
        },
        { signal }
      ),
    [page, search, isActiveFilter]
  );

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    const nextActive = !statusTarget.isActive;
    setStatusSubmitting(true);
    try {
      await setVendorStatus(statusTarget._id, nextActive);
      addToast({
        title: nextActive ? 'Vendor reactivated' : 'Vendor deactivated',
        message: `${statusTarget.name} is now ${nextActive ? 'active' : 'inactive'}.`,
        variant: nextActive ? 'success' : 'info',
      });
      setStatusTarget(null);
      refetch();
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

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Vendor',
        render: (row) => (
          <Link
            to={`/admin/vendors/${row._id}`}
            style={{ fontWeight: 600 }}
            onClick={(e) => e.stopPropagation()}
          >
            {row.name}
          </Link>
        ),
      },
      {
        key: 'contactPerson',
        header: 'Contact Person',
        render: (row) => row.contactPerson || '—',
      },
      {
        key: 'phone',
        header: 'Phone',
        render: (row) => (
          <span className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
            {row.phone || '—'}
          </span>
        ),
      },
      {
        key: 'email',
        header: 'Email',
        render: (row) => row.email || '—',
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => <Badge status={row.isActive ? 'active' : 'inactive'} />,
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (row) => (
          <div
            className="mb-action-group"
            style={{ justifyContent: 'flex-end' }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <Link
              to={`/admin/vendors/${row._id}`}
              className="mb-btn mb-btn--ghost mb-btn--sm"
            >
              View
            </Link>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setEditingVendor(row);
                setFormOpen(true);
              }}
            >
              Edit
            </Button>
            <Button
              variant={row.isActive ? 'ghost' : 'secondary'}
              size="sm"
              onClick={() => setStatusTarget(row)}
            >
              {row.isActive ? 'Deactivate' : 'Reactivate'}
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  const vendors = Array.isArray(data) ? data : [];
  const hasFilters = Boolean(search || isActiveFilter !== 'true');

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <>
      <Seo title="Vendors — Admin Portal" noindex />

      <PageHeader
        title="Vendors"
        subtitle="Manage adhesive tape suppliers, contact details, and vendor purchase history."
        actions={
          <Button
            onClick={() => {
              setEditingVendor(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            Add vendor
          </Button>
        }
      />

      <Card style={{ marginBottom: 'var(--space-4)' }}>
        <div className="mb-admin-filter-row">
          <div className="mb-admin-filter-row__controls">
            <div role="tablist" aria-label="Vendor active status filter" className="mb-tabs">
              {STATUS_TABS.map((tab) => {
                const active = isActiveFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`mb-tab ${active ? 'mb-tab--active' : ''}`.trim()}
                    onClick={() => updateParams({ isActive: tab.key }, true)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mb-field" style={{ flex: '1 1 240px', maxWidth: 360 }}>
              <label className="mb-field__label" htmlFor="vendor-search">
                Search vendor
              </label>
              <SearchInput
                id="vendor-search"
                value={search}
                onChange={handleSearchChange}
                placeholder="Search name, contact, or email..."
                label="Search vendors by name, contact person, or email"
              />
            </div>
          </div>

          <Button variant="secondary" onClick={clearFilters} disabled={!hasFilters}>
            Reset
          </Button>
        </div>
      </Card>

      <Card
        title={
          meta?.total != null
            ? `Suppliers (${vendors.length} shown • ${meta.total} matching)`
            : 'Suppliers'
        }
        flush
      >
        {loading ? (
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
            <Skeleton height={40} />
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--space-6)' }}>
            <ErrorState
              description={error.message || 'Could not load vendors from /api/vendors.'}
              onRetry={refetch}
            />
          </div>
        ) : vendors.length === 0 ? (
          <div style={{ padding: 'var(--space-6)' }}>
            <EmptyState
              title="No matching vendors"
              description={
                hasFilters
                  ? 'No vendors matched your current search or status filter.'
                  : 'No vendors registered yet.'
              }
              action={
                hasFilters ? (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingVendor(null);
                      setFormOpen(true);
                    }}
                  >
                    Add vendor
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={vendors}
              onRowClick={(row) => navigate(`/admin/vendors/${row._id}`)}
              caption="Motobond Industries tape suppliers"
            />
            <div style={{ padding: '0 var(--space-6) var(--space-4)' }}>
              <Pagination
                page={meta?.page || page}
                pages={meta?.pages || 1}
                total={meta?.total}
                onPageChange={(nextPage) => updateParams({ page: nextPage }, false)}
              />
            </div>
          </>
        )}
      </Card>

      <VendorFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        vendor={editingVendor}
        onSaved={refetch}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => !statusSubmitting && setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        title={
          statusTarget
            ? `${statusTarget.isActive ? 'Deactivate' : 'Reactivate'} ${statusTarget.name}?`
            : 'Update Vendor Status'
        }
        message={
          statusTarget?.isActive
            ? `Deactivating ${statusTarget.name} prevents receiving new stock from this vendor. All existing purchase invoices, rolls, and stock history are kept intact.`
            : `Reactivating ${statusTarget?.name} allows receiving new stock purchases from this vendor again.`
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate Vendor' : 'Reactivate Vendor'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusSubmitting}
      />
    </>
  );
}
