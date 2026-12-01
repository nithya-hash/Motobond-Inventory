import React from 'react';

/**
 * Accessible horizontal progress bar for roll remaining/original length.
 */
export default function ProgressBar({ value = 0, max = 100, label }) {
  const safeMax = Number(max) > 0 ? Number(max) : 100;
  const safeVal = Math.max(0, Math.min(safeMax, Number(value) || 0));
  const pct = Math.round((safeVal / safeMax) * 100);

  let toneClass = '';
  if (pct <= 20) toneClass = 'mb-progress__fill--danger';
  else if (pct <= 50) toneClass = 'mb-progress__fill--warning';

  return (
    <div className="mb-progress">
      <div
        className="mb-progress__track"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || `${pct}% remaining`}
      >
        <div
          className={`mb-progress__fill ${toneClass}`.trim()}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="mb-progress__pct tabular-nums">{pct}%</span>
    </div>
  );
}
