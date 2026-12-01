const numberFmt = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

const currencyFmt = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const dateFmt = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFmt = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatMetres(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0 m';
  return `${numberFmt.format(num)} m`;
}

export function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return currencyFmt.format(num);
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return dateFmt.format(d);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return dateTimeFmt.format(d);
}

export function formatRollId(rollId) {
  if (!rollId) return '—';
  return String(rollId).trim().toUpperCase();
}

export function round2(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

export function getTodayDateInput() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const TRANSACTION_TYPE_LABELS = {
  receipt: 'Received',
  cut: 'Cut',
  adjustment: 'Adjustment',
  damage: 'Damage',
};

export function formatSignedQuantity(row) {
  const qty = formatMetres(row?.quantityMetres);
  if (row?.type === 'receipt') return `+${qty}`;
  if (row?.type === 'cut' || row?.type === 'damage') return `-${qty}`;
  if (row?.type === 'adjustment') {
    if (row.lengthAfter > row.lengthBefore) return `+${qty}`;
    if (row.lengthAfter < row.lengthBefore) return `-${qty}`;
  }
  return qty;
}

export function formatThickness(thickness) {
  const num = Number(thickness);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 1000) {
    const mm = Number((num / 1000).toFixed(3));
    return `${mm} mm`;
  }
  return `${num} µm`;
}
