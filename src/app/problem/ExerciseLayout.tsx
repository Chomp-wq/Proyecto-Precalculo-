import { useEffect, useRef, type ReactNode } from 'react';
import { MathInputProvider, MathKeyboardDock } from '@/content-ui/input';
import { useMathInputState } from '@/content-ui/input/context';
import { ProgressBar, TopBar } from '@/ui';
import { useTapGuard } from './tapGuard';
import s from './problem.module.css';

export interface ExerciseLayoutProps {
  /** Título de la barra superior. */
  title: string;
  /** Botón atrás de la barra superior (si falta, no se muestra). */
  onBack?: () => void;
  /** Acciones a la derecha de la barra superior (normalmente `IconButton`). */
  topActions?: ReactNode;
  /** Avance opcional bajo la barra superior (0 a 1) con su texto («3 de 25»). */
  progress?: { value: number; label: string; text?: string };
  /** Aviso sobre el ejercicio (p. ej. `<FeedbackPanel verdict="voided" />`). */
  banner?: ReactNode;
  /** Barra de acciones fija (botones «Enviar», «Siguiente»…); queda sobre el teclado. */
  actions?: ReactNode;
  /** Cambia cuando las acciones pasan a ser otras (otra fase): se ignoran un instante para evitar el doble toque. */
  step?: unknown;
  /** Contenido desplazable (normalmente `ProblemCard`, retroalimentación y solución). */
  children?: ReactNode;
}

/**
 * Contenedor de pantallas de ejercicios: barra superior, zona con desplazamiento, barra de acciones
 * y teclado matemático acoplado, todo dentro de un `MathInputProvider`. Al enfocar un campo, este se
 * desplaza para quedar visible por encima del teclado.
 */
export function ExerciseLayout(props: ExerciseLayoutProps) {
  return (
    <MathInputProvider>
      <Inner {...props} />
    </MathInputProvider>
  );
}

function Inner({ title, onBack, topActions, progress, banner, actions, step, children }: ExerciseLayoutProps) {
  const guard = useTapGuard(step);
  const { active } = useMathInputState();
  const scroller = useRef<HTMLDivElement>(null);
  const activeId = active?.id ?? null;

  // Cuando aparece el teclado (o cambia el campo activo) la zona se encoge: se mantiene visible el campo.
  useEffect(() => {
    if (!activeId) return;
    const reveal = () => {
      const box = scroller.current;
      const el = document.activeElement as HTMLElement | null;
      if (!box || !el || !box.contains(el) || typeof el.getBoundingClientRect !== 'function') return;
      const b = box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const pad = 16;
      if (r.bottom > b.bottom - pad) box.scrollTop += r.bottom - b.bottom + pad;
      else if (r.top < b.top + pad) box.scrollTop -= b.top - r.top + pad;
    };
    const t1 = setTimeout(reveal, 30);
    const t2 = setTimeout(reveal, 260); // tras la animación del teclado
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [activeId]);

  return (
    <div className={s.layout} onKeyDownCapture={guard.onKeyDownCapture}>
      <TopBar title={title} onBack={onBack} actions={topActions} />
      {progress && (
        <div className={s.progressWrap}>
          <div className={s.progressInner}>
            {progress.text && <span className={s.progressText}>{progress.text}</span>}
            <ProgressBar value={progress.value} label={progress.label} />
          </div>
        </div>
      )}
      <div ref={scroller} className={s.scroll}>
        <div className={s.content}>
          {banner}
          {children}
        </div>
      </div>
      {actions && (
        <div className={`${s.actions} ${active ? s.actionsKbd : s.actionsPlain}`}>
          <div className={s.actionsInner} aria-disabled={guard.blocked || undefined} onClickCapture={guard.onClickCapture}>
            {actions}
          </div>
        </div>
      )}
      <MathKeyboardDock />
    </div>
  );
}
