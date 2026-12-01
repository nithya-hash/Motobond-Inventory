import React from 'react';

export default function Card({ title, actions, flush = false, className = '', children, ...props }) {
  return (
    <section className={`mb-card ${className}`.trim()} {...props}>
      {(title || actions) && (
        <header className="mb-card__header">
          {title && <h2 className="mb-card__title">{title}</h2>}
          {actions && <div>{actions}</div>}
        </header>
      )}
      <div className={`mb-card__body ${flush ? 'mb-card__body--flush' : ''}`.trim()}>
        {children}
      </div>
    </section>
  );
}
