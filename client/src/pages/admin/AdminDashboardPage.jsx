import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  IndianRupee,
  Layers,
  Ruler,
} from 'lucide-react';
import { getDashboard, mapApiErrors, updateProduct, useFetch } from '../../api';
import Seo from '../../components/Seo';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Modal,
  NumberField,
  PageHeader,
  ProgressBar,
  Skeleton,
  StatCard,
  useToast,
} from '../../components/ui';
import {
  formatCurrency,
  formatDateTime,
  formatMetres,
  formatRollId,
  formatSignedQuantity,
  round2,
  TRANSACTION_TYPE_LABELS,
} from '../../utils/format';

const integerFmt = new Intl.NumberFormat('en-IN');

const MOVEMENT_COLUMNS = [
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
        {TRANSACTION_TYPE_LABELS[row.type] || row.type}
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
];

export default function AdminDashboardPage() {
  const { addToast } = useToast();
  const { data, loading, error, refetch } = useFetch(({ signal }) => getDashboard({ signal }), []);

  const [editTarget, setEditTarget] = useState(null);
  const [minStockInput, setMinStockInput] = useState('');
  const [minError, setMinError] = useState('');
  const [serverError, setServerError] = useState('');
  const [savingMin, setSavingMin] = useState(false);

  const openEditMinimum = (product) => {
    setEditTarget(product);
    setMinStockInput(product.minStockLevel != null ? String(product.minStockLevel) : '0');
    setMinError('');
    setServerError('');
  };

  const closeEditMinimum = () => {
    if (savingMin) return;
    setEditTarget(null);
  };

  const handleSaveMinimum = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const trimmed = minStockInput.trim();
    const parsed = Number(trimmed);
    if (trimmed === '' || !Number.isFinite(parsed) || parsed < 0) {
      setMinError('Minimum stock level must be 0 or greater.');
      return;
    }

    setSavingMin(true);
    setMinError('');
    setServerError('');

    try {
      const nextMin = round2(parsed);
      await updateProduct(editTarget._id, { minStockLevel: nextMin });
      addToast({
        title: 'Minimum stock updated',
        message: `${editTarget.sku} minimum set to ${formatMetres(nextMin)}.`,
        variant: 'success',
      });
      setEditTarget(null);
      refetch();
    } catch (err) {
      const mapped = mapApiErrors(err);
      if (mapped.minStockLevel) setMinError(mapped.minStockLevel);
      setServerError(err.message || 'Could not update minimum stock level.');
    } finally {
      setSavingMin(false);
    }
  };

  const lowStockColumns = useMemo(
    () => [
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
        key: 'levels',
        header: 'Available / Minimum',
        align: 'right',
        render: (row) => (
          <span className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
            <strong>{formatMetres(row.totalLength)}</strong> / {formatMetres(row.minStockLevel)}
          </span>
        ),
      },
      {
        key: 'progress',
        header: 'Threshold %',
        render: (row) => (
          <ProgressBar
            value={row.totalLength}
            max={row.minStockLevel}
            label={`${row.name} available vs minimum stock`}
          />
        ),
      },
      {
        key: 'actions',
        header: 'Action',
        align: 'right',
        render: (row) => (
          <Button variant="secondary" size="sm" onClick={() => openEditMinimum(row)}>
            Edit minimum
          </Button>
        ),
      },
    ],
    []
  );

  const lowStockProducts = Array.isArray(data?.lowStockProducts) ? data.lowStockProducts : [];
  const recentMovements = Array.isArray(data?.recentMovements) ? data.recentMovements : [];

  return (
    <>
      <Seo title="Dashboard — Admin Portal" noindex />

      <PageHeader
        title="Dashboard"
        subtitle="Real-time overview of active tape SKUs, roll stock, valuation, and low-stock alerts."
      />

      {loading ? (
        <div className="mb-stack">
          <div className="mb-stats-grid">
            <Skeleton height={108} />
            <Skeleton height={108} />
            <Skeleton height={108} />
            <Skeleton height={108} />
          </div>
          <Skeleton height={240} />
          <Skeleton height={260} />
        </div>
      ) : error ? (
        <ErrorState
          description={error.message || 'Could not load dashboard metrics from /api/dashboard.'}
          onRetry={refetch}
        />
      ) : (
        <>
          <div className="mb-stats-grid">
            <StatCard
              label="Active Products"
              value={integerFmt.format(data?.totalProducts ?? 0)}
              meta="Catalog SKUs currently active"
              icon={Boxes}
            />
            <StatCard
              label="Available Rolls"
              value={integerFmt.format(data?.totalAvailableRolls ?? 0)}
              meta="Rolls in shelf stock"
              icon={Layers}
            />
            <StatCard
              label="Available Inventory"
              value={formatMetres(data?.totalAvailableMetres ?? 0)}
              meta="Total remaining tape length"
              icon={Ruler}
            />
            <StatCard
              label="Inventory Value"
              value={formatCurrency(data?.totalInventoryValue ?? 0)}
              meta="Valued at roll purchase rate"
              icon={IndianRupee}
            />
          </div>

          <div className="mb-stack">
            {lowStockProducts.length > 0 && (
              <div className="mb-alert mb-alert--warning" role="status">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span>
                    <strong>{lowStockProducts.length}</strong>{' '}
                    {lowStockProducts.length === 1 ? 'product is' : 'products are'} currently below
                    minimum stock level.
                  </span>
                </div>
                <Link
                  to="/admin/inventory?stock=low"
                  className="mb-btn mb-btn--secondary mb-btn--sm"
                >
                  View all
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            )}

            <Card
              title={`Low-Stock Products (${lowStockProducts.length})`}
              actions={
                <Link
                  to="/admin/inventory?stock=low"
                  className="mb-btn mb-btn--ghost mb-btn--sm"
                >
                  View all
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              }
              flush={lowStockProducts.length > 0}
            >
              {lowStockProducts.length === 0 ? (
                <EmptyState
                  title="All active products are above minimum"
                  description="No active tape products are currently below their configured minimum stock threshold."
                />
              ) : (
                <DataTable
                  columns={lowStockColumns}
                  data={lowStockProducts}
                  caption="Low-stock active products"
                />
              )}
            </Card>

            <Card
              title="Recent Stock Movements"
              actions={
                <Link to="/admin/history" className="mb-btn mb-btn--ghost mb-btn--sm">
                  Stock History
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              }
              flush={recentMovements.length > 0}
            >
              {recentMovements.length === 0 ? (
                <EmptyState
                  title="No stock movements yet"
                  description="Receipts, cuts, adjustments, and damage entries will appear here."
                />
              ) : (
                <DataTable
                  columns={MOVEMENT_COLUMNS}
                  data={recentMovements}
                  caption="Latest 10 stock movements"
                />
              )}
            </Card>
          </div>
        </>
      )}

      <Modal
        open={Boolean(editTarget)}
        onClose={closeEditMinimum}
        title={editTarget ? `Edit Minimum — ${editTarget.sku}` : 'Edit Minimum Stock Level'}
        footer={
          <>
            <Button variant="secondary" onClick={closeEditMinimum} disabled={savingMin}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-min-stock-form"
              loading={savingMin}
              disabled={savingMin}
            >
              Save Minimum
            </Button>
          </>
        }
      >
        {editTarget && (
          <form id="edit-min-stock-form" onSubmit={handleSaveMinimum} noValidate className="mb-stack">
            <div className="mb-summary-grid">
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Product</div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{editTarget.name}</div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Current Available</div>
                <div className="mb-summary-item__value tabular-nums">
                  {formatMetres(editTarget.totalLength)}
                </div>
              </div>
            </div>

            {serverError && (
              <div className="mb-alert mb-alert--danger" role="alert">
                <span>{serverError}</span>
              </div>
            )}

            <NumberField
              id="dash-min-stock"
              label="Minimum Stock Level (metres)"
              required
              min={0}
              step="0.01"
              value={minStockInput}
              onChange={(e) => {
                setMinStockInput(e.target.value);
                setMinError('');
                setServerError('');
              }}
              error={minError}
              hint="Alert threshold in total available metres across all available rolls."
            />
          </form>
        )}
      </Modal>
    </>
  );
}
