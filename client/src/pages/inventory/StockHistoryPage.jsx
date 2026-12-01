import React, { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listTransactions, useFetch } from '../../api';
import Seo from '../../components/Seo';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  SearchInput,
  Skeleton,
  TextField,
} from '../../components/ui';
import { formatDateTime, formatMetres, formatRollId } from '../../utils/format';

const PAGE_SIZE = 20;

const TABS = [
  { key: '', label: 'All' },
  { key: 'receipt', label: 'Received' },
  { key: 'cut', label: 'Consumed' },
];

const TYPE_LABELS = {
  receipt: 'Received',
  cut: 'Cut',
  adjustment: 'Adjustment',
  damage: 'Damage',
};

function formatSignedQuantity(row) {
  const qty = formatMetres(row.quantityMetres);
  if (row.type === 'receipt') return `+${qty}`;
  if (row.type === 'cut' || row.type === 'damage') return `-${qty}`;
  if (row.type === 'adjustment') {
    if (row.lengthAfter > row.lengthBefore) return `+${qty}`;
    if (row.lengthAfter < row.lengthBefore) return `-${qty}`;
  }
  return qty;
}

const COLUMNS = [
  {
    key: 'createdAt',
    header: 'Date & Time',
    render: (row) => (
      <span className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
        {formatDateTime(row.createdAt)}
      </span>
    ),
  },
  {
    key: 'type',
    header: 'Type',
    render: (row) => (
      <Badge status={row.type}>
        {TYPE_LABELS[row.type] || row.type}
      </Badge>
    ),
  },
  {
    key: 'product',
    header: 'Product',
    render: (row) => (
      <div>
        <div style={{ fontWeight: 600 }}>{row.product?.name || '—'}</div>
        {row.product?.sku && (
          <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {row.product.sku}
          </div>
        )}
      </div>
    ),
  },
  {
    key: 'roll',
    header: 'Roll ID',
    render: (row) => (
      <span className="tabular-nums" style={{ fontWeight: 600 }}>
        {formatRollId(row.roll?.rollId)}
      </span>
    ),
  },
  {
    key: 'vendor',
    header: 'Vendor',
    render: (row) => row.vendor?.name || '—',
  },
  {
    key: 'quantityMetres',
    header: 'Quantity',
    align: 'right',
    render: (row) => {
      const text = formatSignedQuantity(row);
      const isPositive = text.startsWith('+');
      const isNegative = text.startsWith('-');
      return (
        <span
          className="tabular-nums"
          style={{
            fontWeight: 600,
            color: isPositive
              ? 'var(--status-success)'
              : isNegative
              ? 'var(--status-danger)'
              : 'var(--text-primary)',
          }}
        >
          {text}
        </span>
      );
    },
  },
  {
    key: 'lengths',
    header: 'Before → After',
    align: 'right',
    render: (row) => (
      <span className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
        {formatMetres(row.lengthBefore)} → {formatMetres(row.lengthAfter)}
      </span>
    ),
  },
  {
    key: 'notes',
    header: 'Notes',
    render: (row) => (
      <span style={{ color: row.notes ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
        {row.notes || '—'}
      </span>
    ),
  },
];

export default function StockHistoryPage({ portal = 'employee' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const portalLabel = portal === 'admin' ? 'Admin Portal' : 'Employee Portal';

  const type = searchParams.get('type') || '';
  const search = searchParams.get('search') || '';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const dateRangeError = Boolean(from && to && from > to)
    ? '"To" date must be on or after "From" date.'
    : '';

  const updateParams = useCallback(
    (patch, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([key, val]) => {
            if (val === undefined || val === null || val === '') {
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

  const queryParams = useMemo(() => {
    const params = {
      page,
      limit: PAGE_SIZE,
    };
    if (type) params.type = type;
    if (search) params.search = search;
    if (from && !dateRangeError) params.from = new Date(`${from}T00:00:00`).toISOString();
    if (to && !dateRangeError) params.to = new Date(`${to}T23:59:59.999`).toISOString();
    return params;
  }, [page, type, search, from, to, dateRangeError]);

  const { data, meta, loading, error, refetch } = useFetch(
    ({ signal }) => {
      if (dateRangeError) {
        return Promise.resolve({ data: [], meta: { total: 0, page: 1, pages: 1 } });
      }
      return listTransactions(queryParams, { signal });
    },
    [queryParams, dateRangeError]
  );

  const transactions = Array.isArray(data) ? data : [];
  const hasFilters = Boolean(type || search || from || to);

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <>
      <Seo title={`Stock History — ${portalLabel}`} noindex />

      <PageHeader
        title="Stock History"
        subtitle="Audit trail of all stock receipts, tape cuts, adjustments, and damaged rolls."
      />

      <Card style={{ marginBottom: 'var(--space-4)' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
          }}
        >
          <div role="tablist" aria-label="Transaction type filter" className="mb-tabs">
            {TABS.map((tab) => {
              const active = type === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`mb-tab ${active ? 'mb-tab--active' : ''}`.trim()}
                  onClick={() => updateParams({ type: tab.key }, true)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 'var(--space-3)',
              alignItems: 'end',
            }}
          >
            <div className="mb-field">
              <label className="mb-field__label" htmlFor="history-search">
                Search product or Roll ID
              </label>
              <SearchInput
                id="history-search"
                value={search}
                onChange={handleSearchChange}
                placeholder="Product name, SKU, or Roll ID..."
                label="Search transactions by product name, SKU, or Roll ID"
              />
            </div>

            <TextField
              id="history-from"
              type="date"
              label="From Date"
              value={from}
              onChange={(e) => updateParams({ from: e.target.value }, true)}
            />

            <TextField
              id="history-to"
              type="date"
              label="To Date"
              value={to}
              onChange={(e) => updateParams({ to: e.target.value }, true)}
              error={dateRangeError}
            />

            <div>
              <Button variant="secondary" onClick={clearFilters} disabled={!hasFilters}>
                Reset
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card
        title={
          meta?.total != null
            ? `Transactions (${transactions.length} shown • ${meta.total} total)`
            : 'Transactions'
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
              description={error.message || 'Could not load transactions from /api/transactions.'}
              onRetry={refetch}
            />
          </div>
        ) : transactions.length === 0 ? (
          <div style={{ padding: 'var(--space-6)' }}>
            <EmptyState
              title="No matching transactions"
              description={
                dateRangeError
                  ? dateRangeError
                  : hasFilters
                  ? 'No stock movements matched your selected tab, search, or date range.'
                  : 'No stock transactions recorded yet.'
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
              columns={COLUMNS}
              data={transactions}
              caption="Motobond Industries stock movement history"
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
    </>
  );
}
