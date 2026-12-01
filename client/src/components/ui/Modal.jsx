import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import Button from './Button';

export default function Modal({ open, onClose, title, size = 'md', footer, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass = size === 'lg' ? 'mb-modal--lg' : '';

  return (
    <div
      className="mb-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`mb-modal ${sizeClass}`.trim()}>
        <header className="mb-modal__header">
          <h2 className="mb-modal__title">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close modal">
            <X size={18} aria-hidden="true" />
          </Button>
        </header>
        <div className="mb-modal__body">{children}</div>
        {footer && <footer className="mb-modal__footer">{footer}</footer>}
      </div>
    </div>
  );
}
