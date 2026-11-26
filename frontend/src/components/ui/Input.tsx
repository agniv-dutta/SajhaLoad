import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  unit?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, unit, style, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
        {label && (
          <label
            htmlFor={inputId}
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}
          >
            {label}
          </label>
        )}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <input
            id={inputId}
            ref={ref}
            style={{
              width: '100%',
              padding: '8px 12px',
              paddingRight: unit ? '42px' : '12px',
              backgroundColor: '#FFFFFF',
              border: `1px solid ${error ? 'var(--color-guava)' : 'var(--border-strong)'}`,
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.9rem',
              color: 'var(--text-primary)',
              outline: 'none',
              transition: 'border-color 0.15s ease',
              ...style,
            }}
            className={`form-input ${className}`}
            {...props}
          />
          {unit && (
            <span
              style={{
                position: 'absolute',
                right: '10px',
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-mono)',
                pointerEvents: 'none',
              }}
            >
              {unit}
            </span>
          )}
        </div>
        {error ? (
          <span style={{ fontSize: '0.75rem', color: 'var(--color-guava)', fontWeight: 500 }}>
            {error}
          </span>
        ) : hint ? (
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{hint}</span>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { label: string; value: string | number }[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, style, className = '', id, ...props }, ref) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
        {label && (
          <label
            htmlFor={selectId}
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}
          >
            {label}
          </label>
        )}
        <select
          id={selectId}
          ref={ref}
          style={{
            width: '100%',
            padding: '8px 12px',
            backgroundColor: '#FFFFFF',
            border: `1px solid ${error ? 'var(--color-guava)' : 'var(--border-strong)'}`,
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.9rem',
            color: 'var(--text-primary)',
            outline: 'none',
            ...style,
          }}
          className={`form-select ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && (
          <span style={{ fontSize: '0.75rem', color: 'var(--color-guava)', fontWeight: 500 }}>
            {error}
          </span>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
