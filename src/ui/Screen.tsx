import type { ReactNode } from 'react';
import { cx } from './cx';
import s from './layout.module.css';

export interface ScreenProps {
  /** Barra superior (normalmente `TopBar`). */
  top?: ReactNode;
  /** Barra inferior fija (normalmente `BottomNav` o botones de acción). */
  bottom?: ReactNode;
  /** Centra verticalmente el contenido (bienvenida, resultados). */
  centered?: boolean;
  /** Sin márgenes laterales. */
  flush?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Contenedor de pantalla: barra superior fija, zona desplazable centrada (≤ 640 px) y barra inferior. */
export function Screen({ top, bottom, centered, flush, className, children }: ScreenProps) {
  return (
    <div className={s.screen}>
      {top}
      <main className={s.scroll}>
        <div className={cx(s.content, centered && s.centered, flush && s.flush, className)}>{children}</div>
      </main>
      {bottom}
    </div>
  );
}
