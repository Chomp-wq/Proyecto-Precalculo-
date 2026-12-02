import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';
import s from './controls.module.css';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Obligatorio: nombre accesible. */
  label: string;
  icon: ReactNode;
  filled?: boolean;
}

export function IconButton({ label, icon, filled, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} title={label} className={cx(s.iconBtn, filled && s.filled, className)} {...rest}>
      {icon}
    </button>
  );
}
