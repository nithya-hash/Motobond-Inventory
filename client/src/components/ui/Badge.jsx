import React from 'react';

const STATUS_MAP = {
  available:   { tone: 'success', label: 'Available' },
  'in stock':  { tone: 'success', label: 'In Stock' },
  active:      { tone: 'success', label: 'Active' },
  receipt:     { tone: 'success', label: 'Receipt' },
  'low stock': { tone: 'warning', label: 'Low Stock' },
  'low-stock': { tone: 'warning', label: 'Low Stock' },
  adjustment:  { tone: 'info',    label: 'Adjustment' },
  cut:         { tone: 'info',    label: 'Cut' },
  damaged:     { tone: 'danger',  label: 'Damaged' },
  damage:      { tone: 'danger',  label: 'Damage' },
  'out of stock': { tone: 'danger', label: 'Out of Stock' },
  depleted:    { tone: 'neutral', label: 'Depleted' },
  inactive:    { tone: 'neutral', label: 'Inactive' },
  new:         { tone: 'info',    label: 'New' },
  contacted:   { tone: 'warning', label: 'Contacted' },
  closed:      { tone: 'neutral', label: 'Closed' },
};

/**
 * Semantic status badge with light background and WCAG AA text contrast.
 */
export default function Badge({ status, tone, children, className = '' }) {
  const key = typeof status === 'string' ? status.toLowerCase() : '';
  const mapped = STATUS_MAP[key];
  const resolvedTone = tone || mapped?.tone || 'neutral';
  const content = children ?? mapped?.label ?? status;

  return (
    <span className={`mb-badge mb-badge--${resolvedTone} ${className}`.trim()}>
      {content}
    </span>
  );
}
