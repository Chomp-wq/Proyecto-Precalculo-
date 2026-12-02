import type { ReactNode } from 'react';
import { cx } from './cx';
import s from './display.module.css';

export type ChipTone = 'neutral' | 'primary' | 'success' | 'danger' | 'warning';

const TONE: Record<ChipTone, string | undefined> = {
  neutral: undefined,
  primary: s.tPrimary,
  success: s.tSuccess,
  danger: s.tDanger,
  warning: s.tWarning,
};

export interface ChipProps {
  tone?: ChipTone;
  icon?: ReactNode;
  /** Si se da, el chip es un botón conmutable. */
  onClick?: () => void;
  pressed?: boolean;
  className?: string;
  children?: ReactNode;
}

export function Chip({ tone = 'neutral', icon, onClick, pressed, className, children }: ChipProps) {
  const cls = cx(s.chip, TONE[tone], className);
  if (onClick) {
    return (
      <button type="button" className={cls} onClick={onClick} aria-pressed={pressed ?? false}>
        {icon}
        {children}
      </button>
    );
  }
  return (
    <span className={cls}>
      {icon}
      {children}
    </span>
  );
}

/** Insignia pequeña (contadores, estados). */
export function Badge({ tone = 'neutral', className, children }: Pick<ChipProps, 'tone' | 'className' | 'children'>) {
  return <span className={cx(s.chip, s.badge, TONE[tone], className)}>{children}</span>;
}
