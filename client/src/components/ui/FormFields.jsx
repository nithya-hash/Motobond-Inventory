import React, { useId } from 'react';

/**
 * Shared accessible field wrapper providing label, hint, and error state.
 */
export function FieldWrapper({ id, label, hint, error, required, children }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="mb-field">
      {label && (
        <label className="mb-field__label" htmlFor={fieldId}>
          {label}
          {required && <span className="mb-field__required" aria-hidden="true">*</span>}
        </label>
      )}
      {children({ fieldId, describedBy, invalid: Boolean(error) })}
      {error && (
        <span id={errorId} className="mb-field__error" role="alert">
          {error}
        </span>
      )}
      {hint && !error && (
        <span id={hintId} className="mb-field__hint">
          {hint}
        </span>
      )}
    </div>
  );
}

export function TextField({ id, label, hint, error, required, className = '', ...props }) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error} required={required}>
      {({ fieldId, describedBy, invalid }) => (
        <input
          id={fieldId}
          type="text"
          className={`mb-input ${invalid ? 'mb-input--error' : ''} ${className}`.trim()}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={required}
          {...props}
        />
      )}
    </FieldWrapper>
  );
}

export function NumberField({ id, label, hint, error, required, className = '', ...props }) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error} required={required}>
      {({ fieldId, describedBy, invalid }) => (
        <input
          id={fieldId}
          type="number"
          className={`mb-input tabular-nums ${invalid ? 'mb-input--error' : ''} ${className}`.trim()}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={required}
          {...props}
        />
      )}
    </FieldWrapper>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  required,
  options = [],
  placeholder,
  className = '',
  ...props
}) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error} required={required}>
      {({ fieldId, describedBy, invalid }) => (
        <select
          id={fieldId}
          className={`mb-select ${invalid ? 'mb-select--error' : ''} ${className}`.trim()}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={required}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const value = typeof opt === 'object' ? opt.value : opt;
            const text = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>
      )}
    </FieldWrapper>
  );
}

export function TextArea({ id, label, hint, error, required, className = '', ...props }) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error} required={required}>
      {({ fieldId, describedBy, invalid }) => (
        <textarea
          id={fieldId}
          className={`mb-textarea ${invalid ? 'mb-textarea--error' : ''} ${className}`.trim()}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={required}
          {...props}
        />
      )}
    </FieldWrapper>
  );
}
