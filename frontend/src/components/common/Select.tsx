import type {
  SelectHTMLAttributes,
} from 'react';

interface SelectProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;

  placeholder?: string;

  options: {
    value: string;
    label: string;
  }[];
}

export default function Select({
  label,
  placeholder = 'Chọn',
  options,
  required,
  className = '',
  ...props
}: SelectProps) {
  return (
    <label className="block">
      {label && (
        <span className="kk-label">
          {label}

          {required && (
            <span className="ml-1 text-danger">
              *
            </span>
          )}
        </span>
      )}

      <select
        {...props}
        required={required}
        className={`kk-input ${className}`}
      >
        <option value="">
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}