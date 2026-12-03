import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Plus } from 'lucide-react';
import {
  createProduct,
  getProductFilters,
  listProducts,
  mapApiErrors,
  setProductStatus,
  updateProduct,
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
  SearchInput,
  SelectField,
  Skeleton,
  TextField,
  useToast,
} from '../../components/ui';
import { PAGE_SIZE } from '../../utils/constants';
import { formatCurrency, formatMetres, formatThickness, round2 } from '../../utils/format';

const NEW_CATEGORY_VALUE = '__new__';
const SKU_REGEX = /^[A-Z0-9\-_]+$/;

const STATUS_TABS = [
  { key: 'true', label: 'Active' },
  { key: 'false', label: 'Inactive' },
  { key: 'all', label: 'All' },
];

function createEmptyForm() {
  return {
    name: '',
    sku: '',
    categorySelect: '',
    newCategory: '',
    brand: '',
    width: '',
    thickness: '',
    standardRollLength: '',
    purchasePrice: '',
    sellingPrice: '',
    minStockLevel: '0',
  };
}

function productToForm(product, knownCategories) {
  const cat = product.category || '';
  const hasKnownCategory = cat && knownCategories.includes(cat);
  return {
    name: product.name || '',
    sku: product.sku || '',
    categorySelect: hasKnownCategory ? cat : NEW_CATEGORY_VALUE,
    newCategory: hasKnownCategory ? '' : cat,
    brand: product.brand || '',
    width: product.width != null ? String(product.width) : '',
    thickness: product.thickness != null ? String(product.thickness) : '',
    standardRollLength:
      product.standardRollLength != null ? String(product.standardRollLength) : '',
    purchasePrice: product.purchasePrice != null ? String(product.purchasePrice) : '',
    sellingPrice: product.sellingPrice != null ? String(product.sellingPrice) : '',
    minStockLevel: product.minStockLevel != null ? String(product.minStockLevel) : '0',
  };
}

function formatThicknessHint(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return 'Enter thickness in microns (µm). Example: 1000 µm = 1 mm.';
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) {
    return 'Enter a positive thickness in microns (µm).';
  }
  const mm = Number((num / 1000).toFixed(4));
  return `Equivalent to ${mm} mm (${num} µm).`;
}

export default function AdminProductsPage() {
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const statusParam = searchParams.get('isActive') || 'true';
  const isActiveFilter = ['true', 'false', 'all'].includes(statusParam) ? statusParam : 'true';
  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const { data: filtersData, refetch: refetchFilters } = useFetch(
    ({ signal }) => getProductFilters({ signal }),
    []
  );

  const { data, meta, loading, error, refetch } = useFetch(
    ({ signal }) =>
      listProducts(
        {
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
          category: category || undefined,
          brand: brand || undefined,
          isActive: isActiveFilter,
        },
        { signal }
      ),
    [page, search, category, brand, isActiveFilter]
  );

  const categories = useMemo(
    () => (Array.isArray(filtersData?.categories) ? filtersData.categories : []),
    [filtersData]
  );
  const brands = useMemo(
    () => (Array.isArray(filtersData?.brands) ? filtersData.brands : []),
    [filtersData]
  );

  const categoryFilterOptions = useMemo(
    () => categories.map((c) => ({ value: c, label: c })),
    [categories]
  );
  const brandFilterOptions = useMemo(
    () => brands.map((b) => ({ value: b, label: b })),
    [brands]
  );

  const formCategoryOptions = useMemo(
    () => [
      ...categories.map((c) => ({ value: c, label: c })),
      { value: NEW_CATEGORY_VALUE, label: '+ Create new category' },
    ],
    [categories]
  );

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(createEmptyForm());
    setErrors({});
    setServerError('');
    setFormOpen(true);
  };

  const openEditModal = useCallback(
    (product) => {
      setEditingProduct(product);
      setForm(productToForm(product, categories));
      setErrors({});
      setServerError('');
      setFormOpen(true);
    },
    [categories]
  );

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
  };

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setServerError('');
  };

  const resolvedCategory =
    form.categorySelect === NEW_CATEGORY_VALUE ? form.newCategory.trim() : form.categorySelect.trim();

  const sellingBelowPurchase = useMemo(() => {
    if (form.purchasePrice.trim() === '' || form.sellingPrice.trim() === '') return false;
    const p = Number(form.purchasePrice);
    const s = Number(form.sellingPrice);
    return Number.isFinite(p) && Number.isFinite(s) && s < p;
  }, [form.purchasePrice, form.sellingPrice]);

  const validateAndBuildPayload = () => {
    const nextErrors = {};
    const name = form.name.trim();
    const sku = form.sku.trim().toUpperCase();
    const brandVal = form.brand.trim();

    if (!name) nextErrors.name = 'Product name is required.';
    if (!sku) {
      nextErrors.sku = 'SKU is required.';
    } else if (!SKU_REGEX.test(sku)) {
      nextErrors.sku = 'SKU may only contain uppercase letters, digits, hyphens, and underscores.';
    }

    if (form.categorySelect === NEW_CATEGORY_VALUE) {
      if (!form.newCategory.trim()) {
        nextErrors.newCategory = 'Enter a new category name.';
      }
    } else if (!form.categorySelect.trim()) {
      nextErrors.categorySelect = 'Category is required.';
    }

    if (!brandVal) nextErrors.brand = 'Brand / manufacturer is required.';

    const parseOptionalNum = (key, raw, { min, minLabel }) => {
      const trimmed = String(raw).trim();
      if (trimmed === '') return undefined;
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < min) {
        nextErrors[key] = minLabel;
        return undefined;
      }
      return round2(num);
    };

    const width = parseOptionalNum('width', form.width, {
      min: 0.1,
      minLabel: 'Width must be at least 0.1 mm.',
    });
    const thickness = parseOptionalNum('thickness', form.thickness, {
      min: 0.1,
      minLabel: 'Thickness must be at least 0.1 microns.',
    });
    const standardRollLength = parseOptionalNum('standardRollLength', form.standardRollLength, {
      min: 1,
      minLabel: 'Standard roll length must be at least 1 m.',
    });
    const purchasePrice = parseOptionalNum('purchasePrice', form.purchasePrice, {
      min: 0,
      minLabel: 'Purchase price cannot be negative.',
    });
    const sellingPrice = parseOptionalNum('sellingPrice', form.sellingPrice, {
      min: 0,
      minLabel: 'Selling price cannot be negative.',
    });

    let minStockLevel;
    const minTrimmed = form.minStockLevel.trim();
    if (minTrimmed === '') {
      minStockLevel = 0;
    } else {
      const num = Number(minTrimmed);
      if (!Number.isFinite(num) || num < 0) {
        nextErrors.minStockLevel = 'Minimum stock level cannot be negative.';
      } else {
        minStockLevel = round2(num);
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return null;
    }

    const payload = {
      name,
      sku,
      category: resolvedCategory,
      brand: brandVal,
      minStockLevel,
    };
    if (width !== undefined) payload.width = width;
    if (thickness !== undefined) payload.thickness = thickness;
    if (standardRollLength !== undefined) payload.standardRollLength = standardRollLength;
    if (purchasePrice !== undefined) payload.purchasePrice = purchasePrice;
    if (sellingPrice !== undefined) payload.sellingPrice = sellingPrice;

    return payload;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const payload = validateAndBuildPayload();
    if (!payload) return;

    setSubmitting(true);
    setErrors({});
    setServerError('');

    try {
      if (editingProduct) {
        await updateProduct(editingProduct._id, payload);
        addToast({
          title: 'Product updated',
          message: `${payload.sku} — ${payload.name} saved.`,
          variant: 'success',
        });
      } else {
        await createProduct(payload);
        addToast({
          title: 'Product created',
          message: `${payload.sku} — ${payload.name} added to catalog.`,
          variant: 'success',
        });
      }
      setFormOpen(false);
      refetch();
      refetchFilters();
    } catch (err) {
      const mapped = mapApiErrors(err);
      if (mapped.category) {
        if (form.categorySelect === NEW_CATEGORY_VALUE) {
          mapped.newCategory = mapped.category;
        } else {
          mapped.categorySelect = mapped.category;
        }
        delete mapped.category;
      }
      if (err.status === 409) {
        mapped.sku = err.message || 'This SKU already exists.';
      }
      if (Object.keys(mapped).length > 0) {
        setErrors(mapped);
      }
      if (err.status !== 409) {
        setServerError(err.message || 'Could not save product.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    const nextActive = !statusTarget.isActive;
    setStatusSubmitting(true);
    try {
      await setProductStatus(statusTarget._id, nextActive);
      addToast({
        title: nextActive ? 'Product reactivated' : 'Product deactivated',
        message: `${statusTarget.sku} — ${statusTarget.name} is now ${nextActive ? 'active' : 'inactive'}.`,
        variant: nextActive ? 'success' : 'info',
      });
      setStatusTarget(null);
      refetch();
      refetchFilters();
    } catch (err) {
      addToast({
        title: 'Status update failed',
        message: err.message || 'Could not update product status.',
        variant: 'danger',
      });
    } finally {
      setStatusSubmitting(false);
    }
  };

  const columns = useMemo(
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
        render: (row) => (
          <div>
            <div style={{ fontWeight: 600 }}>{row.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {row.width ? `${row.width} mm` : '—'}
              {row.thickness ? ` × ${formatThickness(row.thickness)}` : ''}
              {row.standardRollLength ? ` • Std ${formatMetres(row.standardRollLength)}` : ''}
            </div>
          </div>
        ),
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
        key: 'pricing',
        header: 'Buy / Sell (per m)',
        align: 'right',
        render: (row) => (
          <span className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
            {row.purchasePrice != null ? formatCurrency(row.purchasePrice) : '—'} /{' '}
            {row.sellingPrice != null ? formatCurrency(row.sellingPrice) : '—'}
          </span>
        ),
      },
      {
        key: 'totalLength',
        header: 'Available',
        align: 'right',
        render: (row) => (
          <div className="tabular-nums">
            <div style={{ fontWeight: 600 }}>{formatMetres(row.totalLength)}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Min {formatMetres(row.minStockLevel)}
            </div>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => (
          <div className="mb-action-group">
            <Badge status={row.isActive ? 'active' : 'inactive'} />
            {row.isActive && row.isLowStock && <Badge status="low stock" />}
          </div>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (row) => (
          <div className="mb-action-group" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" size="sm" onClick={() => openEditModal(row)}>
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
    [openEditModal]
  );

  const products = Array.isArray(data) ? data : [];
  const hasFilters = Boolean(search || category || brand || isActiveFilter !== 'true');

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <>
      <Seo title="Products — Admin Portal" noindex />

      <PageHeader
        title="Products"
        subtitle="Manage adhesive tape SKUs, dimensions, per-metre pricing, and minimum stock levels."
        actions={
          <Button onClick={openCreateModal}>
            <Plus size={16} aria-hidden="true" />
            Add Product
          </Button>
        }
      />

      <Card style={{ marginBottom: 'var(--space-4)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="mb-admin-filter-row">
            <div role="tablist" aria-label="Product active status filter" className="mb-tabs">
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
          </div>

          <div className="mb-filter-bar">
            <div className="mb-field">
              <label className="mb-field__label" htmlFor="prod-search">
                Search product
              </label>
              <SearchInput
                id="prod-search"
                value={search}
                onChange={handleSearchChange}
                placeholder="Search by name or SKU..."
                label="Search products by name or SKU"
              />
            </div>

            <SelectField
              id="prod-category"
              label="Category"
              value={category}
              onChange={(e) => updateParams({ category: e.target.value }, true)}
              placeholder="All categories"
              options={categoryFilterOptions}
            />

            <SelectField
              id="prod-brand"
              label="Brand"
              value={brand}
              onChange={(e) => updateParams({ brand: e.target.value }, true)}
              placeholder="All brands"
              options={brandFilterOptions}
            />

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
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
            ? `Catalog (${products.length} shown • ${meta.total} matching)`
            : 'Catalog'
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
              title="No matching products"
              description={
                hasFilters
                  ? 'No products matched your current search or filter criteria.'
                  : 'No tape products found in the catalog.'
              }
              action={
                hasFilters ? (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button size="sm" onClick={openCreateModal}>
                    Add Product
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={products}
              caption="Motobond Industries tape products catalog"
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
        open={formOpen}
        onClose={closeFormModal}
        title={editingProduct ? `Edit Product — ${editingProduct.sku}` : 'Add New Product'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeFormModal} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="admin-product-form"
              loading={submitting}
              disabled={submitting}
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </Button>
          </>
        }
      >
        <form id="admin-product-form" onSubmit={handleFormSubmit} noValidate className="mb-stack">
          {serverError && (
            <div className="mb-alert mb-alert--danger" role="alert">
              <span>{serverError}</span>
            </div>
          )}

          <div className="mb-form-grid--2">
            <TextField
              id="pf-name"
              label="Product Name"
              required
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              error={errors.name}
              placeholder="e.g., Double-Sided Foam Tape 19mm x 1.0mm"
            />

            <TextField
              id="pf-sku"
              label="SKU"
              required
              value={form.sku}
              onChange={(e) => setField('sku', e.target.value.toUpperCase())}
              error={errors.sku}
              placeholder="e.g., MB-FOAM-0001"
              hint="Unique uppercase code (letters, digits, - and _ only)."
              className="tabular-nums"
            />

            <SelectField
              id="pf-category"
              label="Category"
              required
              value={form.categorySelect}
              onChange={(e) => setField('categorySelect', e.target.value)}
              placeholder="Select a category..."
              options={formCategoryOptions}
              error={errors.categorySelect}
            />

            {form.categorySelect === NEW_CATEGORY_VALUE ? (
              <TextField
                id="pf-new-category"
                label="New Category Name"
                required
                value={form.newCategory}
                onChange={(e) => setField('newCategory', e.target.value)}
                error={errors.newCategory}
                placeholder="e.g., Thermal Conductive Tape"
              />
            ) : (
              <div />
            )}

            <TextField
              id="pf-brand"
              label="Brand / Manufacturer"
              required
              list="mb-brand-datalist"
              value={form.brand}
              onChange={(e) => setField('brand', e.target.value)}
              error={errors.brand}
              placeholder="e.g., 3M, Tesa, Nitto"
            />
            <datalist id="mb-brand-datalist">
              {brands.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>

            <NumberField
              id="pf-standard-length"
              label="Standard Roll Length (metres)"
              min={1}
              step="0.01"
              value={form.standardRollLength}
              onChange={(e) => setField('standardRollLength', e.target.value)}
              error={errors.standardRollLength}
              placeholder="e.g., 50"
              hint="Default length per roll when receiving stock (>= 1 m)."
            />

            <NumberField
              id="pf-width"
              label="Width (mm)"
              min={0.1}
              step="0.1"
              value={form.width}
              onChange={(e) => setField('width', e.target.value)}
              error={errors.width}
              placeholder="e.g., 19"
            />

            <NumberField
              id="pf-thickness"
              label="Thickness (microns)"
              min={0.1}
              step="0.1"
              value={form.thickness}
              onChange={(e) => setField('thickness', e.target.value)}
              error={errors.thickness}
              placeholder="e.g., 1000"
              hint={formatThicknessHint(form.thickness)}
            />

            <NumberField
              id="pf-purchase-price"
              label="Purchase Price per Metre (₹/m)"
              min={0}
              step="0.01"
              value={form.purchasePrice}
              onChange={(e) => setField('purchasePrice', e.target.value)}
              error={errors.purchasePrice}
              placeholder="e.g., 12.50"
              hint="Cost per metre (not per roll)."
            />

            <NumberField
              id="pf-selling-price"
              label="Selling Price per Metre (₹/m)"
              min={0}
              step="0.01"
              value={form.sellingPrice}
              onChange={(e) => setField('sellingPrice', e.target.value)}
              error={errors.sellingPrice}
              placeholder="e.g., 18.00"
              hint="Selling price per metre (not per roll)."
            />
          </div>

          {sellingBelowPurchase && (
            <div className="mb-alert mb-alert--warning" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>
                  Selling price ({formatCurrency(form.sellingPrice)}/m) is below purchase price (
                  {formatCurrency(form.purchasePrice)}/m). You can still save if intentional.
                </span>
              </div>
            </div>
          )}

          <NumberField
            id="pf-min-stock"
            label="Minimum Stock Level (metres)"
            min={0}
            step="0.01"
            value={form.minStockLevel}
            onChange={(e) => setField('minStockLevel', e.target.value)}
            error={errors.minStockLevel}
            hint="Low-stock alert threshold in total available METRES across all shelf rolls."
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => !statusSubmitting && setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        title={
          statusTarget
            ? `${statusTarget.isActive ? 'Deactivate' : 'Reactivate'} ${statusTarget.name}?`
            : 'Update Product Status'
        }
        message={
          statusTarget?.isActive
            ? `Deactivating ${statusTarget.sku} removes it from active inventory views and blocks new stock receipts. Existing rolls and all stock history are kept intact and never deleted.`
            : `Reactivating ${statusTarget?.sku} restores it to active inventory and stock operations. All existing stock history remains intact.`
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate Product' : 'Reactivate Product'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusSubmitting}
      />
    </>
  );
}
