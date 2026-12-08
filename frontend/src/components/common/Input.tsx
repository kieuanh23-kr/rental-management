'use client';

import {
  useId,
  useState,
  type InputHTMLAttributes,
} from 'react';

import {
  Eye,
  EyeOff,
} from 'lucide-react';

interface InputProps
  extends InputHTMLAttributes<
    HTMLInputElement
  > {
  label?: string;
  error?: string;
}

export default function Input({
  label,
  error,
  required,
  type = 'text',
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId();

  const inputId =
    id ?? generatedId;

  const [showPassword, setShowPassword] =
    useState(false);

  const isPassword =
    type === 'password';

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="kk-label"
        >
          {label}

          {required && (
            <span className="kk-required">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        <input
          id={inputId}
          required={required}
          type={
            isPassword && showPassword
              ? 'text'
              : type
          }
          className={[
            'kk-input',
            isPassword ? 'pr-11' : '',
            error ? 'border-danger' : '',
            className,
          ].join(' ')}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            aria-label={
              showPassword
                ? 'Ẩn mật khẩu'
                : 'Hiện mật khẩu'
            }
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral"
            onClick={() =>
              setShowPassword(
                !showPassword,
              )
            }
          >
            {showPassword ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}
          </button>
        )}
      </div>

      {error && (
        <p className="mt-1 text-supporting text-danger">
          {error}
        </p>
      )}
    </div>
  );
}