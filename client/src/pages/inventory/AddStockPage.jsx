import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import {
  listAllProducts,
  listVendors,
  mapApiErrors,
  receiveStock,
  useFetch,
} from '../../api';
import Seo from '../../components/Seo';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  NumberField,
  PageHeader,
  SearchableSelect,
  SelectField,
  Skeleton,
  TextArea,
  TextField,
  useToast,
} from '../../components/ui';
import {
  formatCurrency,
  formatMetres,
  formatRollId,
  getTodayDateInput,
  round2,
} from '../../utils/format';

function createEmptyLine() {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: '',
    rollCount: '1',
    lengthPerRoll: '',
    pricePerRoll: '',
    priceOverridden: false,
    batchNo: '',
  };
}

function createInitialForm() {
  return {
    vendorId: '',
    invoiceNumber: '',
    purchaseDate: getTodayDateInput(),
    notes: '',
    items: [createEmptyLine()],
  };
}

export default function AddStockPage({ portal = 'employee' }) {
  const { addToast } = useToast();
  const portalLabel = portal === 'admin' ? 'Admin Portal' : 'Employee Portal';

  const [form, setForm] = useState(createInitialForm);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receiptResult, setReceiptResult] = useState(null);

  const {
    data: vendorsData,
    loading: vendorsLoading,
    error: vendorsError,
    refetch: refetchVendors,
  } = useFetch(({ signal }) => listVendors({ isActive: 'true', limit: 100 }, { signal }), []);

  const {
    data: productsData,
    loading: productsLoading,
    error: productsError,
    refetch: refetchProducts,
  } = useFetch(({ signal }) => listAllProducts({ isActive: 'true' }, { signal }), []);

  const vendors = useMemo(() => (Array.isArray(vendorsData) ? vendorsData : []), [vendorsData]);
  const products = useMemo(() => (Array.isArray(productsData) ? productsData : []), [productsData]);

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(p._id, p));
    return map;
  }, [products]);

  const vendorOptions = useMemo(
    () => vendors.map((v) => ({ value: v._id, label: v.name })),
    [vendors]
  );

  const productOptions = useMemo(
    () =>
      products.map((p) => ({
        value: p._id,
        label: `${p.sku} — ${p.name}`,
        sublabel: `${p.brand} • ${p.category} • Std ${formatMetres(p.standardRollLength)}`,
        searchText: `${p.sku} ${p.name} ${p.brand} ${p.category}`,
      })),
    [products]
  );

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const updateLine = (index, updater) => {
    setForm((prev) => {
      const nextItems = prev.items.map((item, i) => (i === index ? updater(item) : item));
      return { ...prev, items: nextItems };
    });
  };

  const handleProductSelect = (index, productId) => {
    const product = productMap.get(productId);
    updateLine(index, (line) => {
      if (!product) {
        return { ...line, productId: '' };
      }
      const defaultLen = product.standardRollLength ? String(product.standardRollLength) : line.lengthPerRoll;
      const numericLen = Number(defaultLen);
      const defaultPrice =
        Number.isFinite(numericLen) && numericLen > 0 && product.purchasePrice != null
          ? String(round2(product.purchasePrice * numericLen))
          : '';
      return {
        ...line,
        productId,
        lengthPerRoll: defaultLen,
        pricePerRoll: line.priceOverridden ? line.pricePerRoll : defaultPrice,
      };
    });
    clearFieldError(`items.${index}.productId`);
    clearFieldError(`items.${index}.lengthPerRoll`);
    clearFieldError(`items.${index}.pricePerRoll`);
  };

  const handleLengthChange = (index, nextLength) => {
    updateLine(index, (line) => {
      const product = productMap.get(line.productId);
      const numLen = Number(nextLength);
      let nextPrice = line.pricePerRoll;
      if (!line.priceOverridden && product && product.purchasePrice != null) {
        nextPrice =
          nextLength !== '' && Number.isFinite(numLen) && numLen > 0
            ? String(round2(product.purchasePrice * numLen))
            : '';
      }
      return { ...line, lengthPerRoll: nextLength, pricePerRoll: nextPrice };
    });
    clearFieldError(`items.${index}.lengthPerRoll`);
  };

  const addLine = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyLine()],
    }));
  };

  const removeLine = (index) => {
    if (form.items.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
    setErrors({});
  };

  const summary = useMemo(() => {
    let totalRolls = 0;
    let totalMetres = 0;
    let totalAmount = 0;

    for (const line of form.items) {
      const rolls = Number(line.rollCount);
      const len = Number(line.lengthPerRoll);
      const validRolls = Number.isInteger(rolls) && rolls > 0 ? rolls : 0;
      const validLen = Number.isFinite(len) && len > 0 ? len : 0;

      totalRolls += validRolls;
      totalMetres = round2(totalMetres + validRolls * validLen);

      let unitPrice = 0;
      if (line.pricePerRoll !== '') {
        const parsedPrice = Number(line.pricePerRoll);
        if (Number.isFinite(parsedPrice) && parsedPrice >= 0) {
          unitPrice = round2(parsedPrice);
        }
      } else if (line.productId && validLen > 0) {
        const prod = productMap.get(line.productId);
        unitPrice = round2((prod?.purchasePrice || 0) * validLen);
      }
      totalAmount = round2(totalAmount + validRolls * unitPrice);
    }

    return { totalRolls, totalMetres, totalAmount };
  }, [form.items, productMap]);

  const validate = () => {
    const nextErrors = {};
    const today = getTodayDateInput();

    if (!form.vendorId) {
      nextErrors.vendorId = 'Vendor is required';
    }
    if (!form.invoiceNumber.trim()) {
      nextErrors.invoiceNumber = 'Invoice number is required';
    }
    if (!form.purchaseDate) {
      nextErrors.purchaseDate = 'Purchase date is required';
    } else if (form.purchaseDate > today) {
      nextErrors.purchaseDate = 'Purchase date cannot be in the future';
    }

    if (!form.items.length) {
      nextErrors.items = 'At least one item is required';
    }

    form.items.forEach((line, idx) => {
      if (!line.productId) {
        nextErrors[`items.${idx}.productId`] = 'Select a product';
      }
      const rollCount = Number(line.rollCount);
      if (line.rollCount === '' || !Number.isInteger(rollCount) || rollCount < 1 || rollCount > 500) {
        nextErrors[`items.${idx}.rollCount`] = 'Enter a whole number between 1 and 500';
      }
      const len = Number(line.lengthPerRoll);
      if (line.lengthPerRoll === '' || !Number.isFinite(len) || len <= 0) {
        nextErrors[`items.${idx}.lengthPerRoll`] = 'Length per roll must be greater than 0';
      }
      if (line.pricePerRoll !== '') {
        const price = Number(line.pricePerRoll);
        if (!Number.isFinite(price) || price < 0) {
          nextErrors[`items.${idx}.pricePerRoll`] = 'Price per roll cannot be negative';
        }
      }
    });

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    const today = getTodayDateInput();
    const purchaseDateIso =
      form.purchaseDate === today
        ? new Date().toISOString()
        : new Date(`${form.purchaseDate}T00:00:00`).toISOString();

    const payload = {
      vendorId: form.vendorId,
      invoiceNumber: form.invoiceNumber.trim(),
      purchaseDate: purchaseDateIso,
      notes: form.notes.trim() || undefined,
      items: form.items.map((line) => {
        const item = {
          productId: line.productId,
          rollCount: Number.parseInt(line.rollCount, 10),
          lengthPerRoll: round2(Number(line.lengthPerRoll)),
        };
        if (line.pricePerRoll !== '') {
          item.pricePerRoll = round2(Number(line.pricePerRoll));
        }
        if (line.batchNo.trim()) {
          item.batchNo = line.batchNo.trim();
        }
        return item;
      }),
    };

    setSubmitting(true);
    try {
      const res = await receiveStock(payload);
      const created = res?.data;
      const rollCount = created?.rolls?.length || 0;

      addToast({
        title: 'Stock received',
        message: `${rollCount} roll${rollCount === 1 ? '' : 's'} added for invoice ${payload.invoiceNumber}.`,
        variant: 'success',
      });

      setReceiptResult({
        invoiceNumber: created?.purchase?.invoiceNumber || payload.invoiceNumber,
        totalAmount: created?.purchase?.totalAmount ?? summary.totalAmount,
        rolls: created?.rolls || [],
      });
      setForm(createInitialForm());
      setErrors({});
    } catch (err) {
      const mapped = mapApiErrors(err);
      if (Object.keys(mapped).length > 0) {
        setErrors(mapped);
      }
      setSubmitError(err.message || 'Failed to receive stock.');
    } finally {
      setSubmitting(false);
    }
  };

  const initialLoading = vendorsLoading || productsLoading;
  const initialError = vendorsError || productsError;

  return (
    <>
      <Seo title={`Add Stock — ${portalLabel}`} noindex />

      <PageHeader
        title="Add Stock"
        subtitle="Receive incoming tape rolls from active vendors and generate unique Roll IDs."
      />

      {initialLoading ? (
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <Skeleton height={40} />
            <Skeleton height={40} />
            <Skeleton height={140} />
          </div>
        </Card>
      ) : initialError ? (
        <ErrorState
          description={initialError.message || 'Unable to load vendors or products.'}
          onRetry={() => {
            refetchVendors();
            refetchProducts();
          }}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {receiptResult && (
            <Card
              title="Stock Receipt Confirmed"
              actions={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setReceiptResult(null)}
                >
                  Add More Stock
                </Button>
              }
            >
              <div className="mb-alert mb-alert--success" role="status">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>
                    Received <strong>{receiptResult.rolls.length}</strong> roll
                    {receiptResult.rolls.length === 1 ? '' : 's'} under invoice{' '}
                    <strong>{receiptResult.invoiceNumber}</strong> (Total:{' '}
                    <strong className="tabular-nums">
                      {formatCurrency(receiptResult.totalAmount)}
                    </strong>
                    ).
                  </span>
                </div>
              </div>

              <div style={{ marginTop: 'var(--space-4)' }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    marginBottom: 'var(--space-2)',
                  }}
                >
                  Created Roll IDs
                </div>
                <div className="mb-roll-id-chips">
                  {receiptResult.rolls.map((r) => (
                    <Badge key={r._id || r.rollId} tone="info" className="tabular-nums">
                      {formatRollId(r.rollId)} ({formatMetres(r.originalLength)})
                    </Badge>
                  ))}
                </div>
              </div>
            </Card>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <Card title="Purchase & Invoice Details" style={{ marginBottom: 'var(--space-4)' }}>
              {submitError && (
                <div
                  className="mb-alert mb-alert--danger"
                  role="alert"
                  style={{ marginBottom: 'var(--space-4)' }}
                >
                  <span>{submitError}</span>
                </div>
              )}

              <div className="mb-form-grid">
                <SelectField
                  id="add-vendor"
                  label="Vendor"
                  required
                  value={form.vendorId}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, vendorId: e.target.value }));
                    clearFieldError('vendorId');
                  }}
                  placeholder="Select active vendor..."
                  options={vendorOptions}
                  error={errors.vendorId}
                />

                <TextField
                  id="add-invoice"
                  label="Invoice Number"
                  required
                  value={form.invoiceNumber}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, invoiceNumber: e.target.value }));
                    clearFieldError('invoiceNumber');
                  }}
                  placeholder="e.g. INV-2026-0142"
                  error={errors.invoiceNumber}
                />

                <TextField
                  id="add-date"
                  type="date"
                  label="Purchase Date"
                  required
                  max={getTodayDateInput()}
                  value={form.purchaseDate}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, purchaseDate: e.target.value }));
                    clearFieldError('purchaseDate');
                  }}
                  error={errors.purchaseDate}
                />
              </div>

              <div style={{ marginTop: 'var(--space-4)' }}>
                <TextArea
                  id="add-notes"
                  label="Notes"
                  value={form.notes}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, notes: e.target.value }));
                    clearFieldError('notes');
                  }}
                  placeholder="Optional delivery or inspection remarks..."
                  error={errors.notes}
                />
              </div>
            </Card>

            <Card
              title={`Item Lines (${form.items.length})`}
              actions={
                <Button variant="secondary" size="sm" onClick={addLine}>
                  <Plus size={16} aria-hidden="true" />
                  Add Line
                </Button>
              }
              style={{ marginBottom: 'var(--space-4)' }}
            >
              {errors.items && (
                <div
                  className="mb-alert mb-alert--danger"
                  role="alert"
                  style={{ marginBottom: 'var(--space-4)' }}
                >
                  <span>{errors.items}</span>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {form.items.map((line, idx) => (
                  <div key={line.key} className="mb-line-item">
                    <div className="mb-line-item__header">
                      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                        Line #{idx + 1}
                      </span>
                      {form.items.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLine(idx)}
                          aria-label={`Remove line ${idx + 1}`}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          Remove
                        </Button>
                      )}
                    </div>

                    <div className="mb-line-item__grid">
                      <SearchableSelect
                        id={`line-${idx}-product`}
                        label="Product"
                        required
                        options={productOptions}
                        value={line.productId}
                        onChange={(val) => handleProductSelect(idx, val)}
                        placeholder="Search by SKU or product name..."
                        error={errors[`items.${idx}.productId`]}
                      />

                      <NumberField
                        id={`line-${idx}-rolls`}
                        label="Rolls"
                        required
                        min={1}
                        max={500}
                        step={1}
                        value={line.rollCount}
                        onChange={(e) => {
                          updateLine(idx, (l) => ({ ...l, rollCount: e.target.value }));
                          clearFieldError(`items.${idx}.rollCount`);
                        }}
                        error={errors[`items.${idx}.rollCount`]}
                      />

                      <NumberField
                        id={`line-${idx}-length`}
                        label="Length / Roll (m)"
                        required
                        min={0.01}
                        step="any"
                        value={line.lengthPerRoll}
                        onChange={(e) => handleLengthChange(idx, e.target.value)}
                        error={errors[`items.${idx}.lengthPerRoll`]}
                      />

                      <NumberField
                        id={`line-${idx}-price`}
                        label="Price / Roll (₹)"
                        min={0}
                        step="any"
                        placeholder="Auto"
                        value={line.pricePerRoll}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateLine(idx, (l) => ({
                            ...l,
                            pricePerRoll: val,
                            priceOverridden: val !== '',
                          }));
                          clearFieldError(`items.${idx}.pricePerRoll`);
                        }}
                        hint="Optional; defaults to purchase price × length"
                        error={errors[`items.${idx}.pricePerRoll`]}
                      />

                      <TextField
                        id={`line-${idx}-batch`}
                        label="Batch No."
                        placeholder="Optional"
                        value={line.batchNo}
                        onChange={(e) => {
                          updateLine(idx, (l) => ({ ...l, batchNo: e.target.value }));
                          clearFieldError(`items.${idx}.batchNo`);
                        }}
                        error={errors[`items.${idx}.batchNo`]}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Receipt Summary">
              <div className="mb-summary-grid" style={{ marginBottom: 'var(--space-6)' }}>
                <div className="mb-summary-item">
                  <div className="mb-summary-item__label">Total Rolls</div>
                  <div className="mb-summary-item__value tabular-nums">{summary.totalRolls}</div>
                </div>
                <div className="mb-summary-item">
                  <div className="mb-summary-item__label">Total Metres</div>
                  <div className="mb-summary-item__value tabular-nums">
                    {formatMetres(summary.totalMetres)}
                  </div>
                </div>
                <div className="mb-summary-item">
                  <div className="mb-summary-item__label">Total Amount</div>
                  <div className="mb-summary-item__value tabular-nums">
                    {formatCurrency(summary.totalAmount)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
                <Button
                  variant="secondary"
                  disabled={submitting}
                  onClick={() => {
                    setForm(createInitialForm());
                    setErrors({});
                    setSubmitError('');
                  }}
                >
                  Clear Form
                </Button>
                <Button type="submit" variant="primary" loading={submitting} disabled={submitting}>
                  Receive Stock
                </Button>
              </div>
            </Card>
          </form>
        </div>
      )}
    </>
  );
}
