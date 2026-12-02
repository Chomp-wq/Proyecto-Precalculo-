import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import s from './display.module.css';

export interface ListItemProps {
  title: ReactNode;
  subtitle?: ReactNode;
  leading?: ReactNode;
  /** Contenido a la derecha; si hay `onClick` y no se da, muestra una flecha. */
  trailing?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}

export function ListItem({ title, subtitle, leading, trailing, onClick, disabled }: ListItemProps) {
  const body = (
    <>
      {leading && <span className={s.itemLead}>{leading}</span>}
      <span className={s.itemBody}>
        <span className={s.itemTitle}>{title}</span>
        {subtitle && <span className={s.itemSub}>{subtitle}</span>}
      </span>
      {(trailing || onClick) && <span className={s.itemTrail}>{trailing ?? <ChevronRight size={20} aria-hidden={true} />}</span>}
    </>
  );
  if (onClick) {
    return (
      <button type="button" className={s.item} onClick={onClick} disabled={disabled}>
        {body}
      </button>
    );
  }
  return <div className={s.item}>{body}</div>;
}
