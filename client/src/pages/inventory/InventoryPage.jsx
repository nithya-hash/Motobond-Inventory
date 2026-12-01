import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProduct, getProductFilters, listProducts, useFetch } from '../../api';
import Seo from '../../components/Seo';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  Pagination,
  ProgressBar,
  SearchInput,
  SelectField,
  Skeleton,
} from '../../components/ui';
import { formatDate, formatMetres, formatRollId } from '../../utils/format';

const PAGE_SIZE = 20;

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

function formatThickness(thickness) {
  if (thickness >= 1000) {
    const mm = Number((thickness / 1000).toFixed(3));
    return `${mm} mm`;
  }
  return `${thickness} µm`;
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
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(null);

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
        onClose={() => setSelectedId(null)}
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
                  columns={ROLL_COLUMNS}
                  data={detail.availableRolls}
                  rowKey="rollId"
                  caption={`Available rolls for ${detail.name}`}
                />
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
