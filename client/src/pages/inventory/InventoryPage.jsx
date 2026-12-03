import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  adjustRoll,
  getProduct,
  getProductFilters,
  listProducts,
  mapApiErrors,
  markDamaged,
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
  Modal,
  NumberField,
  PageHeader,
  Pagination,
  ProgressBar,
  SearchInput,
  SelectField,
  Skeleton,
  TextArea,
  useToast,
} from '../../components/ui';
import { PAGE_SIZE } from '../../utils/constants';
import {
  formatDate,
  formatMetres,
  formatRollId,
  formatThickness,
  round2,
} from '../../utils/format';

const STOCK_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'in', label: 'Has stock' },
  { value: 'low', label: 'Low stock' },
  { value: 'out', label: 'Out of stock' },
];

function getStockStatus(row) {
  if ((row.rollCount ?? 0) === 0 || (row.totalLength ?? 0) === 0) {
    return 'out of stock';
  }
  if (row.isLowStock) return 'low stock';
  return 'in stock';
}

function formatDimensions(row) {
  if (row.width && row.thickness) return `${row.width} mm × ${formatThickness(row.thickness)}`;
  if (row.width) return `${row.width} mm`;
  if (row.thickness) return formatThickness(row.thickness);
  return '—';
}

const PRODUCT_COLUMNS = [
  {
    key: 'sku',
    header: 'SKU',
    render: (row) => (
      <span className="tabular-nums" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
        {row.sku}
      </span>
    ),
  },
  {
    key: 'name',
    header: 'Product',
    render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span>,
  },
  {
    key: 'category',
    header: 'Category',
  },
  {
    key: 'brand',
    header: 'Brand',
  },
  {
    key: 'dimensions',
    header: 'Width × Thickness',
    render: (row) => <span className="tabular-nums">{formatDimensions(row)}</span>,
  },
  {
    key: 'rollCount',
    header: 'Available Rolls',
    align: 'right',
    render: (row) => <span className="tabular-nums">{row.rollCount ?? 0}</span>,
  },
  {
    key: 'totalLength',
    header: 'Total Length',
    align: 'right',
    render: (row) => <span className="tabular-nums">{formatMetres(row.totalLength)}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <Badge status={getStockStatus(row)} />,
  },
];

const ROLL_COLUMNS = [
  {
    key: 'rollId',
    header: 'Roll ID',
    render: (row) => (
      <span className="tabular-nums" style={{ fontWeight: 600 }}>
        {formatRollId(row.rollId)}
      </span>
    ),
  },
  {
    key: 'vendor',
    header: 'Vendor',
    render: (row) => row.vendor?.name || '—',
  },
  {
    key: 'purchaseDate',
    header: 'Purchase Date',
    render: (row) => formatDate(row.purchaseDate),
  },
  {
    key: 'originalLength',
    header: 'Original',
    align: 'right',
    render: (row) => <span className="tabular-nums">{formatMetres(row.originalLength)}</span>,
  },
  {
    key: 'remainingLength',
    header: 'Remaining',
    align: 'right',
    render: (row) => <span className="tabular-nums">{formatMetres(row.remainingLength)}</span>,
  },
  {
    key: 'progress',
    header: 'Remaining %',
    render: (row) => (
      <ProgressBar
        value={row.remainingLength}
        max={row.originalLength}
        label={`${formatRollId(row.rollId)} remaining length`}
      />
    ),
  },
];

export default function InventoryPage({ portal = 'employee' }) {
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(null);

  const [adjustRollTarget, setAdjustRollTarget] = useState(null);
  const [adjustLength, setAdjustLength] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustErrors, setAdjustErrors] = useState({});
  const [adjustServerError, setAdjustServerError] = useState('');
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);

  const [damageRollTarget, setDamageRollTarget] = useState(null);
  const [damageReason, setDamageReason] = useState('');
  const [damageErrors, setDamageErrors] = useState({});
  const [damageServerError, setDamageServerError] = useState('');
  const [damageSubmitting, setDamageSubmitting] = useState(false);

  const isAdmin = portal === 'admin';

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const stock = searchParams.get('stock') || 'all';
  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const portalLabel = portal === 'admin' ? 'Admin Portal' : 'Employee Portal';

  const updateParams = useCallback(
    (patch, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([key, val]) => {
            if (val === undefined || val === null || val === '' || (key === 'stock' && val === 'all')) {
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

  const { data: filtersData } = useFetch(({ signal }) => getProductFilters({ signal }), []);

  const { data, meta, loading, error, refetch } = useFetch(
    ({ signal }) =>
      listProducts(
        {
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
          category: category || undefined,
          brand: brand || undefined,
          stock: stock !== 'all' ? stock : undefined,
        },
        { signal }
      ),
    [page, search, category, brand, stock]
  );

  const {
    data: detail,
    loading: detailLoading,
    error: detailError,
    refetch: refetchDetail,
  } = useFetch(
    ({ signal }) => {
      if (!selectedId) return Promise.resolve({ data: null });
      return getProduct(selectedId, { signal });
    },
    [selectedId]
  );

  const categoryOptions = useMemo(
    () => (filtersData?.categories || []).map((c) => ({ value: c, label: c })),
    [filtersData]
  );

  const brandOptions = useMemo(
    () => (filtersData?.brands || []).map((b) => ({ value: b, label: b })),
    [filtersData]
  );

  const products = Array.isArray(data) ? data : [];
  const hasFilters = Boolean(search || category || brand || stock !== 'all');

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const openAdjustModal = useCallback((roll) => {
    setAdjustRollTarget(roll);
    setAdjustLength(roll.remainingLength != null ? String(roll.remainingLength) : '');
    setAdjustReason('');
    setAdjustErrors({});
    setAdjustServerError('');
  }, []);

  const closeAdjustModal = useCallback(() => {
    if (adjustSubmitting) return;
    setAdjustRollTarget(null);
  }, [adjustSubmitting]);

  const openDamageModal = useCallback((roll) => {
    setDamageRollTarget(roll);
    setDamageReason('');
    setDamageErrors({});
    setDamageServerError('');
  }, []);

  const closeDamageModal = useCallback(() => {
    if (damageSubmitting) return;
    setDamageRollTarget(null);
  }, [damageSubmitting]);

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustRollTarget) return;

    const nextErrors = {};
    const parsedLen = Number(adjustLength);
    const maxLen = round2(adjustRollTarget.originalLength);
    const currentLen = round2(adjustRollTarget.remainingLength);

    if (adjustLength.trim() === '' || !Number.isFinite(parsedLen)) {
      nextErrors.newLength = 'New length is required.';
    } else if (parsedLen < 0 || parsedLen > maxLen) {
      nextErrors.newLength = `New length must be between 0 and ${formatMetres(maxLen)}.`;
    } else if (round2(parsedLen) === currentLen) {
      nextErrors.newLength = `Enter a length different from the current ${formatMetres(currentLen)}.`;
    }

    if (!adjustReason.trim()) {
      nextErrors.reason = 'Reason is required.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setAdjustErrors(nextErrors);
      return;
    }

    setAdjustSubmitting(true);
    setAdjustErrors({});
    setAdjustServerError('');

    try {
      const nextRounded = round2(parsedLen);
      await adjustRoll(adjustRollTarget.rollId, {
        newLength: nextRounded,
        reason: adjustReason.trim(),
      });
      addToast({
        title: 'Roll length adjusted',
        message: `${formatRollId(adjustRollTarget.rollId)} updated to ${formatMetres(nextRounded)}.`,
        variant: 'success',
      });
      setAdjustRollTarget(null);
      refetchDetail();
      refetch();
    } catch (err) {
      const mapped = mapApiErrors(err);
      if (Object.keys(mapped).length > 0) setAdjustErrors(mapped);
      setAdjustServerError(err.message || 'Could not adjust roll length.');
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const handleDamageConfirm = async () => {
    if (!damageRollTarget) return;

    if (!damageReason.trim()) {
      setDamageErrors({ reason: 'Reason is required.' });
      return;
    }

    setDamageSubmitting(true);
    setDamageErrors({});
    setDamageServerError('');

    try {
      await markDamaged(damageRollTarget.rollId, { reason: damageReason.trim() });
      addToast({
        title: 'Roll marked damaged',
        message: `${formatRollId(damageRollTarget.rollId)} has been excluded from available inventory.`,
        variant: 'warning',
      });
      setDamageRollTarget(null);
      refetchDetail();
      refetch();
    } catch (err) {
      const mapped = mapApiErrors(err);
      if (Object.keys(mapped).length > 0) setDamageErrors(mapped);
      setDamageServerError(err.message || 'Could not mark roll as damaged.');
    } finally {
      setDamageSubmitting(false);
    }
  };

  const rollColumns = useMemo(() => {
    if (!isAdmin) return ROLL_COLUMNS;
    return [
      ...ROLL_COLUMNS,
      {
        key: 'actions',
        header: 'Admin Actions',
        render: (row) => (
          <div className="mb-action-group">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openAdjustModal(row)}
            >
              Adjust length
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => openDamageModal(row)}
            >
              Mark damaged
            </Button>
          </div>
        ),
      },
    ];
  }, [isAdmin, openAdjustModal, openDamageModal]);

  return (
    <>
      <Seo title={`Inventory — ${portalLabel}`} noindex />

      <PageHeader
        title="Inventory"
        subtitle="Browse active tape products, stock levels, and individual roll lengths."
      />

      <Card style={{ marginBottom: 'var(--space-4)' }}>
        <div className="mb-filter-bar">
          <div className="mb-field">
            <label className="mb-field__label" htmlFor="inv-search">
              Search product
            </label>
            <SearchInput
              id="inv-search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by name or SKU..."
              label="Search products by name or SKU"
            />
          </div>

          <SelectField
            id="inv-category"
            label="Category"
            value={category}
            onChange={(e) => updateParams({ category: e.target.value }, true)}
            placeholder="All categories"
            options={categoryOptions}
          />

          <SelectField
            id="inv-brand"
            label="Brand"
            value={brand}
            onChange={(e) => updateParams({ brand: e.target.value }, true)}
            placeholder="All brands"
            options={brandOptions}
          />

          <SelectField
            id="inv-stock"
            label="Stock Status"
            value={stock}
            onChange={(e) => updateParams({ stock: e.target.value }, true)}
            options={STOCK_OPTIONS}
          />

          <div>
            <Button
              variant="secondary"
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Reset
            </Button>
          </div>
        </div>
      </Card>

      <Card
        title={
          meta?.total != null
            ? `Products (${products.length} shown • ${meta.total} matching)`
            : 'Products'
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
            <Skeleton height={40} />
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--space-6)' }}>
            <ErrorState
              description={error.message || 'Could not load products from /api/products.'}
              onRetry={refetch}
            />
          </div>
        ) : products.length === 0 ? (
          <div style={{ padding: 'var(--space-6)' }}>
            <EmptyState
              title="No matching tape products"
              description={
                hasFilters
                  ? 'No products matched your current search or filter criteria.'
                  : 'No active products found in inventory.'
              }
              action={
                hasFilters ? (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <>
            <DataTable
              columns={PRODUCT_COLUMNS}
              data={products}
              onRowClick={(row) => setSelectedId(row._id)}
              caption="Motobond Industries tape inventory"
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

      <Modal
        open={Boolean(selectedId)}
        onClose={() => {
          if (!adjustRollTarget && !damageRollTarget) setSelectedId(null);
        }}
        title={detail?.name || 'Product Details'}
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setSelectedId(null)}>
            Close
          </Button>
        }
      >
        {detailLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <Skeleton height={72} />
            <Skeleton height={140} />
          </div>
        ) : detailError ? (
          <ErrorState
            description={detailError.message || 'Could not load product details.'}
            onRetry={refetchDetail}
          />
        ) : detail ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
            <div className="mb-summary-grid">
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">SKU</div>
                <div className="mb-summary-item__value tabular-nums">{detail.sku}</div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Available Rolls</div>
                <div className="mb-summary-item__value tabular-nums">{detail.rollCount ?? 0}</div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Total Length</div>
                <div className="mb-summary-item__value tabular-nums">
                  {formatMetres(detail.totalLength)}
                </div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Status</div>
                <div style={{ marginTop: 6 }}>
                  <Badge status={getStockStatus(detail)} />
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: 'var(--space-3)',
                fontSize: 13,
                color: 'var(--text-secondary)',
              }}
            >
              <div>
                <strong>Category:</strong> {detail.category}
              </div>
              <div>
                <strong>Brand:</strong> {detail.brand}
              </div>
              <div>
                <strong>Dimensions:</strong>{' '}
                <span className="tabular-nums">{formatDimensions(detail)}</span>
              </div>
              <div>
                <strong>Standard Roll:</strong>{' '}
                <span className="tabular-nums">{formatMetres(detail.standardRollLength)}</span>
              </div>
              <div>
                <strong>Min Stock Level:</strong>{' '}
                <span className="tabular-nums">{formatMetres(detail.minStockLevel)}</span>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: 15, marginBottom: 'var(--space-3)' }}>
                Available Rolls ({detail.availableRolls?.length || 0})
              </h3>
              {!detail.availableRolls || detail.availableRolls.length === 0 ? (
                <EmptyState
                  title="No rolls in stock"
                  description="There are currently no available rolls for this product."
                />
              ) : (
                <DataTable
                  columns={rollColumns}
                  data={detail.availableRolls}
                  rowKey="rollId"
                  caption={`Available rolls for ${detail.name}`}
                />
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(adjustRollTarget)}
        onClose={closeAdjustModal}
        title={
          adjustRollTarget
            ? `Adjust Length — ${formatRollId(adjustRollTarget.rollId)}`
            : 'Adjust Roll Length'
        }
        footer={
          <>
            <Button variant="secondary" onClick={closeAdjustModal} disabled={adjustSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="adjust-roll-form"
              loading={adjustSubmitting}
              disabled={adjustSubmitting}
            >
              Save Adjustment
            </Button>
          </>
        }
      >
        {adjustRollTarget && (
          <form id="adjust-roll-form" onSubmit={handleAdjustSubmit} noValidate className="mb-stack">
            <div className="mb-summary-grid">
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Original Length</div>
                <div className="mb-summary-item__value tabular-nums">
                  {formatMetres(adjustRollTarget.originalLength)}
                </div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Current Remaining</div>
                <div className="mb-summary-item__value tabular-nums">
                  {formatMetres(adjustRollTarget.remainingLength)}
                </div>
              </div>
            </div>

            {adjustServerError && (
              <div className="mb-alert mb-alert--danger" role="alert">
                <span>{adjustServerError}</span>
              </div>
            )}

            <NumberField
              id="adjust-new-length"
              label="New Remaining Length (m)"
              required
              min={0}
              max={adjustRollTarget.originalLength}
              step="0.01"
              value={adjustLength}
              onChange={(e) => {
                setAdjustLength(e.target.value);
                setAdjustErrors((prev) => ({ ...prev, newLength: '' }));
                setAdjustServerError('');
              }}
              error={adjustErrors.newLength}
              hint={`Enter a value between 0 m and ${formatMetres(adjustRollTarget.originalLength)}. Setting 0 m marks the roll depleted.`}
            />

            <TextArea
              id="adjust-reason"
              label="Reason for Adjustment"
              required
              value={adjustReason}
              onChange={(e) => {
                setAdjustReason(e.target.value);
                setAdjustErrors((prev) => ({ ...prev, reason: '' }));
                setAdjustServerError('');
              }}
              error={adjustErrors.reason}
              placeholder="e.g., Physical recount, damaged edge trim, or audit correction..."
            />
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(damageRollTarget)}
        onClose={closeDamageModal}
        onConfirm={handleDamageConfirm}
        title={
          damageRollTarget
            ? `Mark ${formatRollId(damageRollTarget.rollId)} as Damaged?`
            : 'Mark Roll as Damaged'
        }
        message="Damaged or unusable stock is permanently excluded from available inventory and cannot be cut or adjusted again. Existing stock history is preserved."
        confirmLabel="Mark Damaged"
        variant="danger"
        loading={damageSubmitting}
      >
        {damageRollTarget && (
          <>
            <div className="mb-summary-item">
              <div className="mb-summary-item__label">Remaining Length Being Written Off</div>
              <div className="mb-summary-item__value tabular-nums">
                {formatMetres(damageRollTarget.remainingLength)}
              </div>
            </div>

            {damageServerError && (
              <div className="mb-alert mb-alert--danger" role="alert">
                <span>{damageServerError}</span>
              </div>
            )}

            <TextArea
              id="damage-reason"
              label="Reason for Damage"
              required
              value={damageReason}
              onChange={(e) => {
                setDamageReason(e.target.value);
                setDamageErrors((prev) => ({ ...prev, reason: '' }));
                setDamageServerError('');
              }}
              error={damageErrors.reason}
              placeholder="e.g., Moisture exposure, crushed core, adhesive contamination..."
            />
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
