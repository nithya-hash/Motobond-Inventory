import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { EmptyState } from '../components/ui';

export default function NotFoundPage() {
  return (
    <div className="container" style={{ padding: 'var(--space-16) var(--space-4)' }}>
      <Seo title="Page Not Found" noindex />
      <EmptyState
        title="404 — Page not found"
        description="The page you requested does not exist or has been moved."
        action={
          <Link to="/" className="mb-btn mb-btn--primary">
            Back to website
          </Link>
        }
      />
    </div>
  );
}
