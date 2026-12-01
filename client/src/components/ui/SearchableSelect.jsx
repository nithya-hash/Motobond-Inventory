import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { FieldWrapper } from './FormFields';

/**
 * Accessible searchable combobox/select for large lists (e.g. 220+ products).
 * options: [{ value, label, sublabel?, searchText? }]
 */
export default function SearchableSelect({
  id,
  label,
  hint,
  error,
  required,
  options = [],
  value = '',
  onChange,
  placeholder = 'Search and select...',
  emptyText = 'No matching options',
  disabled = false,
  className = '',
}) {
  const listboxId = useId();
  const rootRef = useRef(null);
  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(selectedOption ? selectedOption.label : '');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) {
      setQuery(selectedOption ? selectedOption.label : '');
    }
  }, [selectedOption, open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
        setQuery(selectedOption ? selectedOption.label : '');
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [open, selectedOption]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || (selectedOption && query === selectedOption.label)) {
      return options;
    }
    return options.filter((opt) => {
      const haystack = `${opt.label} ${opt.sublabel || ''} ${opt.searchText || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [options, query, selectedOption]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filtered.length, open]);

  const commitOption = (opt) => {
    onChange?.(opt.value, opt);
    setQuery(opt.label);
    setOpen(false);
  };

  const clearSelection = () => {
    onChange?.('', null);
    setQuery('');
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (filtered.length > 0) {
        setActiveIndex((i) => (i + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open && filtered.length > 0) {
        setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter' && open) {
      if (filtered[activeIndex]) {
        e.preventDefault();
        commitOption(filtered[activeIndex]);
      }
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      setQuery(selectedOption ? selectedOption.label : '');
    }
  };

  return (
    <div ref={rootRef} className={`mb-combobox ${className}`.trim()}>
      <FieldWrapper id={id} label={label} hint={hint} error={error} required={required}>
        {({ fieldId, describedBy, invalid }) => (
          <div className="mb-combobox__control">
            <input
              id={fieldId}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-activedescendant={
                open && filtered[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined
              }
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className={`mb-input mb-combobox__input ${invalid ? 'mb-input--error' : ''}`.trim()}
              value={query}
              placeholder={placeholder}
              disabled={disabled}
              autoComplete="off"
              onFocus={() => {
                if (!disabled) {
                  setOpen(true);
                  if (selectedOption && query === selectedOption.label) {
                    setQuery('');
                  }
                }
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!open) setOpen(true);
              }}
              onKeyDown={handleKeyDown}
            />
            <div className="mb-combobox__actions">
              {(value || query) && !disabled && (
                <button
                  type="button"
                  className="mb-combobox__btn"
                  onClick={clearSelection}
                  aria-label={`Clear ${label || 'selection'}`}
                  tabIndex={-1}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="mb-combobox__btn"
                disabled={disabled}
                onClick={() => setOpen((o) => !o)}
                aria-label={`Toggle ${label || 'options'}`}
                tabIndex={-1}
              >
                <ChevronDown size={15} aria-hidden="true" />
              </button>
            </div>
            {open && !disabled && (
              <ul id={listboxId} role="listbox" className="mb-combobox__list">
                {filtered.length === 0 ? (
                  <li className="mb-combobox__empty">{emptyText}</li>
                ) : (
                  filtered.slice(0, 80).map((opt, idx) => {
                    const isSelected = opt.value === value;
                    const isActive = idx === activeIndex;
                    return (
                      <li
                        key={opt.value}
                        id={`${listboxId}-opt-${idx}`}
                        role="option"
                        aria-selected={isSelected}
                        className={`mb-combobox__option ${isActive ? 'mb-combobox__option--active' : ''} ${
                          isSelected ? 'mb-combobox__option--selected' : ''
                        }`.trim()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          commitOption(opt);
                        }}
                      >
                        <span className="mb-combobox__option-label">{opt.label}</span>
                        {opt.sublabel && (
                          <span className="mb-combobox__option-sub">{opt.sublabel}</span>
                        )}
                      </li>
                    );
                  })
                )}
              </ul>
            )}
          </div>
        )}
      </FieldWrapper>
    </div>
  );
}
