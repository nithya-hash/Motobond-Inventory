import React from 'react';

export default function StatCard({ label, value, meta, icon: Icon, className = '' }) {
  return (
    <div className={`mb-stat ${className}`.trim()}>
      <div className="mb-stat__top">
        <span className="mb-stat__label">{label}</span>
        {Icon && <Icon size={18} className="mb-stat__icon" aria-hidden="true" />}
      </div>
      <div className="mb-stat__value">{value}</div>
      {meta && <div className="mb-stat__meta">{meta}</div>}
    </div>
  );
}
