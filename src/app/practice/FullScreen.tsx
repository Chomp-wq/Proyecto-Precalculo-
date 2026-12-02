import { useEffect, useRef, type ReactNode } from 'react';
import s from './practice.module.css';

/**
 * Pantalla completa sobre el armazón: las pantallas de ejercicios traen su propia barra superior,
 * zona desplazable, acciones y teclado, así que cubren la barra del armazón (que además se oculta
 * a los lectores de pantalla mientras tanto, para no duplicar «Atrás» ni el título).
 */
export function FullScreen({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const main = ref.current?.closest('main');
    const hidden: Element[] = [];
    for (const el of [main?.previousElementSibling, main?.nextElementSibling]) {
      if (el && !el.hasAttribute('aria-hidden')) {
        el.setAttribute('aria-hidden', 'true');
        hidden.push(el);
      }
    }
    return () => hidden.forEach((el) => el.removeAttribute('aria-hidden'));
  }, []);
  return (
    <div ref={ref} className={s.full}>
      {children}
    </div>
  );
}
