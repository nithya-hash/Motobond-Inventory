import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

/**
 * Debounced search input (default 300ms).
 */
export default function SearchInput({
  id,
  value = '',
  onChange,
  placeholder = 'Search...',
  delay = 300,
  label = 'Search',
  className = '',
}) {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localValue !== value) {
        onChange?.(localValue);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [localValue, delay, onChange, value]);

  return (
    <div className={`mb-search ${className}`.trim()}>
      <Search size={16} className="mb-search__icon" aria-hidden="true" />
      <input
        id={id}
        type="search"
        className="mb-search__input"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
      {localValue && (
        <button
          type="button"
          className="mb-search__clear"
          onClick={() => {
            setLocalValue('');
            onChange?.('');
          }}
          aria-label="Clear search"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
