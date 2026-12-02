import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';
import s from './display.module.css';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Sin sombra. */
  flat?: boolean;
  /** Fondo primario suave. */
  tone?: 'default' | 'soft';
  /** Sin relleno interior (para listas). */
  noPadding?: boolean;
  /** Si se da, la tarjeta es un botón. */
  onClick?: () => void;
  children?: ReactNode;
}

export function Card({ flat, tone = 'default', noPadding, onClick, className, children, ...rest }: CardProps) {
  const cls = cx(s.card, flat && s.flat, tone === 'soft' && s.soft, noPadding && s.noPad, onClick && s.cardBtn, className);
  if (onClick) {
    return (
      <button type="button" className={cls} onClick={onClick} {...(rest as HTMLAttributes<HTMLButtonElement>)}>
        {children}
      </button>
    );
  }
  return (
    <section className={cls} {...rest}>
      {children}
    </section>
  );
}
