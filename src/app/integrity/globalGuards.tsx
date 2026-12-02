import { useEffect } from 'react';
import { useEngine } from '@/app/engine';
import { onScreenCaptureAttempt } from '@/platform/native/integrity';
import { isExerciseActive } from './activeExercise';
import s from './integrity.module.css';

/** ¿El evento ocurrió dentro de un elemento donde se permite seleccionar y copiar (apuntes)? */
export function isAllowed(target: EventTarget | null): boolean {
  const el = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  return !!el?.closest('[data-allow-select]');
}

const BLOCKED = ['copy', 'cut', 'paste', 'dragstart', 'drop', 'contextmenu'] as const;

/** Bloquea copiar, cortar, pegar, arrastrar y menú contextual, salvo dentro de `[data-allow-select]`. */
export function installClipboardLocks(doc: Document = document): () => void {
  const handler = (e: Event) => {
    if (isAllowed(e.target)) return;
    e.preventDefault();
  };
  for (const t of BLOCKED) doc.addEventListener(t, handler, true);
  return () => {
    for (const t of BLOCKED) doc.removeEventListener(t, handler, true);
  };
}

/**
 * Se monta una vez en la raíz de la app: bloqueos de portapapeles/arrastre y registro de intentos de
 * captura de pantalla (solo cuentan como pérdida de foco si hay un ejercicio activo).
 */
export function GlobalGuards() {
  const engine = useEngine();
  useEffect(() => installClipboardLocks(), []);
  useEffect(
    () =>
      onScreenCaptureAttempt(() => {
        if (isExerciseActive()) engine.reportFocusLost();
      }),
    [engine],
  );
  useEffect(() => {
    document.documentElement.classList.add(s.noSelect);
    return () => document.documentElement.classList.remove(s.noSelect);
  }, []);
  return null;
}
