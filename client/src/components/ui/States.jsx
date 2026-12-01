import React from 'react';
import { Inbox, AlertCircle } from 'lucide-react';
import Button from './Button';

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description,
  action,
}) {
  return (
    <div className="mb-state">
      <div className="mb-state__icon" aria-hidden="true">
        <Icon size={20} />
      </div>
      <h3 className="mb-state__title">{title}</h3>
      {description && <p className="mb-state__desc">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  description = 'Something went wrong while contacting the server.',
  onRetry,
}) {
  return (
    <div className="mb-state mb-state--error" role="alert">
      <div className="mb-state__icon" aria-hidden="true">
        <AlertCircle size={20} />
      </div>
      <h3 className="mb-state__title">{title}</h3>
      {description && <p className="mb-state__desc">{description}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
