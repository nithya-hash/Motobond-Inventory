import React from 'react';
import { EmptyState, PageHeader } from '../components/ui';

export default function PortalPlaceholderPage({ title, subtitle, description }) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <EmptyState
        title={`${title} — Ready for Phase 5`}
        description={
          description ||
          'This operational view is wired into the portal layout and will be implemented in the next phase.'
        }
      />
    </>
  );
}
