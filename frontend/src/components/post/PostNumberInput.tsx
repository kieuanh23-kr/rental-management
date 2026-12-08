import type {
  InputHTMLAttributes,
} from 'react';

interface PostNumberInputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  unit: string;
}

export default function PostNumberInput({
  label,
  unit,
  required,
  className = '',
  ...props
}: PostNumberInputProps) {
  return (
    <label className="block">
      <span className="kk-label">
        {label}

        {required && (
          <span className="ml-1 text-danger">
            *
          </span>
        )}
      </span>

      <div className="relative">
        <input
          {...props}
          type="number"
          required={required}
          className={`kk-input pr-32 ${className}`}
        />

        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-neutral">
          {unit}
        </span>
      </div>
    </label>
  );
}