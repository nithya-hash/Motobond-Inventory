import React, { useMemo, useState } from 'react';
import { CheckCircle2, Scissors } from 'lucide-react';
import {
  cutRoll,
  getRoll,
  listAllProducts,
  listRolls,
  useFetch,
} from '../../api';
import Seo from '../../components/Seo';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  NumberField,
  PageHeader,
  ProgressBar,
  SearchableSelect,
  Skeleton,
  TextArea,
  TextField,
  useToast,
} from '../../components/ui';
import { formatDate, formatMetres, formatRollId, round2 } from '../../utils/format';

export default function CutTapePage({ portal = 'employee' }) {
  const { addToast } = useToast();
  const portalLabel = portal === 'admin' ? 'Admin Portal' : 'Employee Portal';

  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedRoll, setSelectedRoll] = useState(null);

  const [directRollInput, setDirectRollInput] = useState('');
  const [directLookupLoading, setDirectLookupLoading] = useState(false);
  const [directLookupError, setDirectLookupError] = useState('');

  const [cutLength, setCutLength] = useState('');
  const [cutTouched, setCutTouched] = useState(false);
  const [notes, setNotes] = useState('');
  const [serverError, setServerError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cutResult, setCutResult] = useState(null);

  const {
    data: productsData,
    loading: productsLoading,
    error: productsError,
    refetch: refetchProducts,
  } = useFetch(() => listAllProducts({ stock: 'in', isActive: 'true' }), []);

  const products = useMemo(() => (Array.isArray(productsData) ? productsData : []), [productsData]);

  const productOptions = useMemo(
    () =>
      products.map((p) => ({
        value: p._id,
        label: `${p.sku} — ${p.name}`,
        sublabel: `${p.rollCount} roll${p.rollCount === 1 ? '' : 's'} • ${formatMetres(p.totalLength)} available`,
        searchText: `${p.sku} ${p.name} ${p.brand} ${p.category}`,
      })),
    [products]
  );

  const {
    data: rollsData,
    loading: rollsLoading,
    error: rollsError,
    refetch: refetchRolls,
  } = useFetch(
    ({ signal }) => {
      if (!selectedProductId) return Promise.resolve({ data: [] });
      return listRolls(
        { product: selectedProductId, status: 'available', limit: 100 },
        { signal }
      );
    },
    [selectedProductId]
  );

  const availableRolls = useMemo(() => (Array.isArray(rollsData) ? rollsData : []), [rollsData]);

  const handleProductChange = (productId) => {
    setSelectedProductId(productId);
    setSelectedRoll(null);
    setDirectLookupError('');
    setCutLength('');
    setCutTouched(false);
    setServerError('');
    setCutResult(null);
  };

  const handleSelectRoll = (roll) => {
    setSelectedRoll(roll);
    setDirectLookupError('');
    setCutLength('');
    setCutTouched(false);
    setServerError('');
    setCutResult(null);
  };

  const handleDirectLookup = async (e) => {
    e.preventDefault();
    const cleaned = formatRollId(directRollInput);
    if (!directRollInput.trim()) {
      setDirectLookupError('Enter a Roll ID to look up (e.g. R-000001).');
      return;
    }

    setDirectLookupLoading(true);
    setDirectLookupError('');
    setServerError('');
    setCutResult(null);

    try {
      const res = await getRoll(cleaned);
      const roll = res?.data;
      if (!roll) {
        setDirectLookupError(`Roll ${cleaned} not found.`);
        return;
      }
      if (roll.status !== 'available') {
        setDirectLookupError(`Roll ${formatRollId(roll.rollId)} is ${roll.status} and cannot be cut.`);
        return;
      }
      if (roll.product?._id) {
        setSelectedProductId(roll.product._id);
      }
      setSelectedRoll(roll);
      setCutLength('');
      setCutTouched(false);
    } catch (err) {
      setDirectLookupError(err.message || `Roll ${cleaned} could not be loaded.`);
    } finally {
      setDirectLookupLoading(false);
    }
  };

  const cutValidation = useMemo(() => {
    if (!selectedRoll) {
      return { valid: false, error: '', cutRounded: null, remainingAfter: null };
    }
    const raw = cutLength.trim();
    if (!raw) {
      return {
        valid: false,
        error: 'Enter the cut length in metres.',
        cutRounded: null,
        remainingAfter: null,
      };
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return {
        valid: false,
        error: 'Cut length must be greater than 0.',
        cutRounded: null,
        remainingAfter: null,
      };
    }
    const cutRounded = round2(parsed);
    if (cutRounded <= 0) {
      return {
        valid: false,
        error: 'Cut length must be at least 0.01 m.',
        cutRounded: null,
        remainingAfter: null,
      };
    }
    const currentRemaining = round2(selectedRoll.remainingLength);
    if (cutRounded > currentRemaining) {
      return {
        valid: false,
        error: `Cannot cut ${formatMetres(cutRounded)}: only ${formatMetres(currentRemaining)} remaining on ${formatRollId(selectedRoll.rollId)}.`,
        cutRounded,
        remainingAfter: round2(currentRemaining - cutRounded),
      };
    }
    const remainingAfter = round2(currentRemaining - cutRounded);
    return { valid: true, error: '', cutRounded, remainingAfter };
  }, [cutLength, selectedRoll]);

  const inlineCutError = cutTouched ? cutValidation.error : '';

  const handleOpenConfirm = (e) => {
    e.preventDefault();
    setCutTouched(true);
    setServerError('');
    if (!selectedRoll || !cutValidation.valid) return;
    setConfirmOpen(true);
  };

  const handleConfirmCut = async () => {
    if (!selectedRoll || !cutValidation.valid) return;
    setSubmitting(true);
    setServerError('');

    try {
      const res = await cutRoll(selectedRoll.rollId, {
        lengthMetres: cutValidation.cutRounded,
        notes: notes.trim() || undefined,
      });
      const updatedRoll = res?.data?.roll;
      const isDepleted =
        updatedRoll?.status === 'depleted' || round2(updatedRoll?.remainingLength) === 0;

      addToast({
        title: 'Tape cut recorded',
        message: isDepleted
          ? `${formatRollId(selectedRoll.rollId)} is now fully used (0 m remaining).`
          : `${formatRollId(selectedRoll.rollId)} now has ${formatMetres(updatedRoll?.remainingLength)} remaining.`,
        variant: 'success',
      });

      setCutResult({
        rollId: updatedRoll?.rollId || selectedRoll.rollId,
        cutMetres: cutValidation.cutRounded,
        remainingLength: updatedRoll?.remainingLength ?? 0,
        depleted: isDepleted,
      });

      setConfirmOpen(false);
      setCutLength('');
      setCutTouched(false);
      setNotes('');

      refetchRolls();
      refetchProducts();

      if (isDepleted) {
        setSelectedRoll(null);
      } else if (updatedRoll) {
        setSelectedRoll((prev) =>
          prev
            ? {
                ...prev,
                remainingLength: updatedRoll.remainingLength,
                status: updatedRoll.status,
              }
            : null
        );
      }
    } catch (err) {
      setConfirmOpen(false);
      const message = err.message || 'Could not record tape cut.';
      setServerError(message);

      if (err.status === 409 || err.status === 404) {
        addToast({
          title: 'Roll inventory updated',
          message,
          variant: 'warning',
        });
        refetchRolls();
        refetchProducts();
        if (err.status === 404) {
          setSelectedRoll(null);
        } else if (selectedRoll?.rollId) {
          getRoll(selectedRoll.rollId)
            .then((fresh) => {
              if (fresh?.data?.status === 'available') {
                setSelectedRoll(fresh.data);
              } else {
                setSelectedRoll(null);
              }
            })
            .catch(() => setSelectedRoll(null));
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo title={`Cut Tape — ${portalLabel}`} noindex />

      <PageHeader
        title="Cut Tape"
        subtitle="Select an available roll, enter the cut length, and update remaining metres immediately."
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        {cutResult && (
          <Card title="Last Cut Recorded">
            <div className="mb-alert mb-alert--success" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>
                  Cut <strong className="tabular-nums">{formatMetres(cutResult.cutMetres)}</strong>{' '}
                  from <strong className="tabular-nums">{formatRollId(cutResult.rollId)}</strong>.{' '}
                  New remaining length:{' '}
                  <strong className="tabular-nums">{formatMetres(cutResult.remainingLength)}</strong>
                  {cutResult.depleted ? ' — Roll fully used.' : '.'}
                </span>
              </div>
              {cutResult.depleted && <Badge status="depleted">Roll fully used</Badge>}
            </div>
          </Card>
        )}

        <Card title="Step 1: Find a Roll">
          {productsLoading ? (
            <Skeleton height={44} />
          ) : productsError ? (
            <ErrorState
              description={productsError.message || 'Could not load in-stock products.'}
              onRetry={refetchProducts}
            />
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 'var(--space-6)',
                alignItems: 'start',
              }}
            >
              <SearchableSelect
                id="cut-product"
                label="Pick an In-Stock Product"
                options={productOptions}
                value={selectedProductId}
                onChange={handleProductChange}
                placeholder="Search in-stock product by name or SKU..."
                emptyText="No in-stock products match your search"
              />

              <form onSubmit={handleDirectLookup} noValidate>
                <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'end' }}>
                  <div style={{ flex: 1 }}>
                    <TextField
                      id="cut-direct-roll"
                      label="Or Enter Roll ID Directly"
                      value={directRollInput}
                      onChange={(e) => {
                        setDirectRollInput(e.target.value);
                        if (directLookupError) setDirectLookupError('');
                      }}
                      placeholder="e.g. R-000001"
                      error={directLookupError}
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="secondary"
                    loading={directLookupLoading}
                    disabled={directLookupLoading}
                  >
                    Find Roll
                  </Button>
                </div>
              </form>
            </div>
          )}
        </Card>

        {selectedProductId && (
          <Card
            title={`Step 2: Select Available Roll${
              availableRolls.length ? ` (${availableRolls.length})` : ''
            }`}
          >
            {rollsLoading ? (
              <div className="mb-roll-grid">
                <Skeleton height={120} />
                <Skeleton height={120} />
                <Skeleton height={120} />
              </div>
            ) : rollsError ? (
              <ErrorState
                description={rollsError.message || 'Could not load available rolls.'}
                onRetry={refetchRolls}
              />
            ) : availableRolls.length === 0 ? (
              <EmptyState
                title="No available rolls"
                description="All rolls for this product have been depleted or marked damaged."
              />
            ) : (
              <div className="mb-roll-grid" role="group" aria-label="Available rolls">
                {availableRolls.map((roll) => {
                  const isSelected = selectedRoll?.rollId === roll.rollId;
                  return (
                    <button
                      key={roll._id || roll.rollId}
                      type="button"
                      className={`mb-roll-card ${isSelected ? 'mb-roll-card--selected' : ''}`.trim()}
                      onClick={() => handleSelectRoll(roll)}
                      aria-pressed={isSelected}
                    >
                      <div className="mb-roll-card__top">
                        <span className="mb-roll-card__id tabular-nums">
                          {formatRollId(roll.rollId)}
                        </span>
                        <Badge status="available" />
                      </div>

                      <div className="mb-roll-card__meta tabular-nums">
                        <strong>{formatMetres(roll.remainingLength)}</strong> of{' '}
                        {formatMetres(roll.originalLength)}
                      </div>

                      <ProgressBar
                        value={roll.remainingLength}
                        max={roll.originalLength}
                        label={`${formatRollId(roll.rollId)} remaining`}
                      />

                      <div className="mb-roll-card__meta">
                        {roll.vendor?.name || 'Unknown vendor'} • {formatDate(roll.purchaseDate)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {selectedRoll && (
          <Card title={`Step 3: Cut from ${formatRollId(selectedRoll.rollId)}`}>
            {serverError && (
              <div
                className="mb-alert mb-alert--danger"
                role="alert"
                style={{ marginBottom: 'var(--space-4)' }}
              >
                <span>{serverError}</span>
              </div>
            )}

            <div className="mb-summary-grid" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Selected Roll</div>
                <div className="mb-summary-item__value tabular-nums">
                  {formatRollId(selectedRoll.rollId)}
                </div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Current Remaining</div>
                <div className="mb-summary-item__value tabular-nums">
                  {formatMetres(selectedRoll.remainingLength)}
                </div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Remaining After Cut</div>
                <div
                  className="mb-summary-item__value tabular-nums"
                  style={{
                    color:
                      cutValidation.remainingAfter != null && cutValidation.remainingAfter < 0
                        ? 'var(--status-danger)'
                        : 'var(--text-primary)',
                  }}
                >
                  {cutValidation.remainingAfter != null && cutValidation.remainingAfter >= 0
                    ? `${formatMetres(cutValidation.remainingAfter)}${
                        cutValidation.remainingAfter === 0 ? ' (Roll fully used)' : ''
                      }`
                    : '—'}
                </div>
              </div>
            </div>

            <form onSubmit={handleOpenConfirm} noValidate>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: 'var(--space-4)',
                  alignItems: 'start',
                }}
              >
                <NumberField
                  id="cut-length"
                  label="Cut Length (metres)"
                  required
                  min={0.01}
                  max={round2(selectedRoll.remainingLength)}
                  step="0.01"
                  placeholder={`Max ${round2(selectedRoll.remainingLength)}`}
                  value={cutLength}
                  onChange={(e) => {
                    setCutLength(e.target.value);
                    if (!cutTouched) setCutTouched(true);
                    if (serverError) setServerError('');
                  }}
                  onBlur={() => setCutTouched(true)}
                  error={inlineCutError}
                  hint={`Available on roll: ${formatMetres(selectedRoll.remainingLength)}`}
                />

                <TextArea
                  id="cut-notes"
                  label="Notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional job order or slitting notes..."
                />
              </div>

              <div
                style={{
                  marginTop: 'var(--space-6)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 'var(--space-3)',
                }}
              >
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!cutValidation.valid || submitting}
                  loading={submitting}
                >
                  <Scissors size={16} aria-hidden="true" />
                  Confirm Cut
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmCut}
        title="Confirm Tape Cut"
        variant="primary"
        confirmLabel="Record Cut"
        loading={submitting}
        message={
          selectedRoll && cutValidation.valid
            ? `Cut ${formatMetres(cutValidation.cutRounded)} from roll ${formatRollId(
                selectedRoll.rollId
              )}? Remaining length will update from ${formatMetres(
                selectedRoll.remainingLength
              )} to ${formatMetres(cutValidation.remainingAfter)}${
                cutValidation.remainingAfter === 0 ? ' (Roll fully used)' : ''
              }.`
            : ''
        }
      />
    </>
  );
}
