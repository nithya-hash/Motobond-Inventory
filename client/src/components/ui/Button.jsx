import React from 'react';

/**
 * Reusable button with variants, sizes, and loading spinner.
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  const sizeClass = size === 'sm' ? 'mb-btn--sm' : size === 'lg' ? 'mb-btn--lg' : '';
  const classes = ['mb-btn', `mb-btn--${variant}`, sizeClass, className]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <span className="mb-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
