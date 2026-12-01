import React from 'react';

export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-page-header">
      <div>
        <h1 className="mb-page-header__title">{title}</h1>
        {subtitle && <p className="mb-page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="mb-page-header__actions">{actions}</div>}
    </div>
  );
}
