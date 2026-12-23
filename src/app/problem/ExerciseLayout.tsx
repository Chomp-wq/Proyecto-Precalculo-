import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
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

  // Cuando aparece el teclado, cambia el campo activo o se gira el teléfono, se mantiene visible el campo
  // (con su vista previa, si cabe).
  useEffect(() => {
    if (!activeId) return;
    const reveal = () => {
      const box = scroller.current;
      const el = document.activeElement as HTMLElement | null;
      if (!box || !el || !box.contains(el) || typeof el.getBoundingClientRect !== 'function') return;
      const b = box.getBoundingClientRect();
      const pad = 8;
      // El campo completo (con su vista previa) si cabe; si no, solo la casilla donde se escribe.
      let r = (el.closest('[data-math-wrap]') ?? el).getBoundingClientRect();
      if (r.height > b.height - 2 * pad) r = (el.parentElement ?? el).getBoundingClientRect();
      // Con la letra ampliada (`zoom`), las medidas en pantalla y `scrollTop` no usan la misma escala.
      const scale = box.offsetHeight ? b.height / box.offsetHeight : 1;
      if (r.bottom > b.bottom - pad) box.scrollTop += (r.bottom - b.bottom + pad) / scale;
      else if (r.top < b.top + pad) box.scrollTop -= (b.top - r.top + pad) / scale;
    };
    const t1 = setTimeout(reveal, 30);
    const t2 = setTimeout(reveal, 260); // tras la animación del teclado
    let t3: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(t3);
      t3 = setTimeout(reveal, 150);
    };
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      window.removeEventListener('resize', onResize);
    };
  }, [activeId]);

  // Con un campo activo, pulsar un botón no le quita el foco: así, si la respuesta no se pudo leer,
  // el teclado sigue ahí. Al calificarse, el campo se bloquea y se cierra solo.
  const keepFocus = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element;
    // `contains` deja fuera las hojas y diálogos (portales), que manejan su propio foco.
    if (active && e.currentTarget.contains(target) && target.closest('button')) e.preventDefault();
  };

  return (
    <div className={`${s.layout} ${active ? s.kbdOpen : ''}`} onKeyDownCapture={guard.onKeyDownCapture} onMouseDown={keepFocus}>
      <div className={s.main}>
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
      </div>
      <MathKeyboardDock />
    </div>
  );
}
