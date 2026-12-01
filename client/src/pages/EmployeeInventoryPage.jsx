import React, { useState } from 'react';
import { listProducts, useFetch } from '../api';
import {
  Badge,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  Skeleton,
} from '../components/ui';
import { formatMetres } from '../utils/format';

function getStockStatus(row) {
  if (row.totalLength === 0) return 'out of stock';
  if (row.isLowStock) return 'low stock';
  return 'in stock';
}

const COLUMNS = [
  {
    key: 'sku',
    header: 'SKU',
    render: (row) => <span className="tabular-nums" style={{ fontWeight: 600 }}>{row.sku}</span>,
  },
  {
    key: 'name',
    header: 'Product',
  },
  {
    key: 'category',
    header: 'Category',
  },
  {
    key: 'rollCount',
    header: 'Available Rolls',
    align: 'right',
    render: (row) => <span className="tabular-nums">{row.rollCount}</span>,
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

export default function EmployeeInventoryPage() {
  const [search, setSearch] = useState('');

  const { data, meta, loading, error, refetch } = useFetch(
    ({ signal }) => listProducts({ page: 1, limit: 10, search }, { signal }),
    [search]
  );

  const products = Array.isArray(data) ? data : [];

  return (
    <>
      <PageHeader
        title="Inventory"
        subtitle="Live tape product availability across all active rolls."
      />

      <Card
        title={meta?.total != null ? `Products (showing ${products.length} of ${meta.total})` : 'Products'}
        actions={
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by product name or SKU..."
            label="Search products"
          />
        }
        flush
      >
        {loading ? (
          <div style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <Skeleton height={36} />
            <Skeleton height={36} />
            <Skeleton height={36} />
            <Skeleton height={36} />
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
                search
                  ? `No products matched "${search}". Try a different name or SKU.`
                  : 'No active products found in the database.'
              }
            />
          </div>
        ) : (
          <DataTable
            columns={COLUMNS}
            data={products}
            caption="Motobond Industries tape inventory"
          />
        )}
      </Card>
    </>
  );
}
