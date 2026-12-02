import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';
import s from './controls.module.css';
import { Spinner } from './Spinner';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  /** Muestra un indicador y bloquea el botón. */
  loading?: boolean;
  /** Icono (nodo React) antes del texto. */
  icon?: ReactNode;
  /** Ocupa todo el ancho. */
  block?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  block,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(s.btn, s[variant], size !== 'md' && s[size], block && s.block, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={18} label="Cargando" inline /> : icon}
      {children}
    </button>
  );
}
