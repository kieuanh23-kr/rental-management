import type {
  ButtonHTMLAttributes,
} from 'react';

type ButtonVariant =
  | 'primary'
  | 'confirm'
  | 'danger'
  | 'outline';

interface ButtonProps
  extends ButtonHTMLAttributes<
    HTMLButtonElement
  > {
  variant?: ButtonVariant;
  loading?: boolean;
}

const variants: Record<
  ButtonVariant,
  string
> = {
  primary: 'kk-button-primary',
  confirm: 'kk-button-confirm',
  danger: 'kk-button-danger',
  outline: 'kk-button-outline',
};

export default function Button({
  variant = 'primary',
  loading = false,
  disabled,
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${variants[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading
        ? 'Đang xử lý...'
        : children}
    </button>
  );
}