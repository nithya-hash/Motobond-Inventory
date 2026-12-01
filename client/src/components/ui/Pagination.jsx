import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button';

export default function Pagination({ page = 1, pages = 1, total, onPageChange }) {
  if (pages <= 1 && !total) return null;

  return (
    <nav className="mb-pagination" aria-label="Pagination">
      <span className="tabular-nums">
        Page {page} of {Math.max(pages, 1)}
        {typeof total === 'number' ? ` (${total} total)` : ''}
      </span>
      <div className="mb-pagination__controls">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRight size={16} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
