import type { ReactNode } from 'react';
import s from './practice.module.css';

/**
 * Pantalla completa sobre el armazón: las pantallas de ejercicios traen su propia barra superior,
 * zona desplazable, acciones y teclado, así que cubren la barra del armazón.
 */
export function FullScreen({ children }: { children: ReactNode }) {
  return <div className={s.full}>{children}</div>;
}
