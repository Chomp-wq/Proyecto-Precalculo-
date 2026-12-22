import { useCallback, useEffect, useState } from 'react';
import type { LessonItem } from './items';

export interface LessonFlow {
  items: LessonItem[];
  /** true: las secciones se revelan una a una con «Continuar». */
  steps: boolean;
  /** Cuántas secciones están visibles. */
  revealed: number;
  allRevealed: boolean;
  advance(): void;
  /** Revela hasta incluir la sección con esta clave. */
  revealKey(key: string): void;
}

/** Avance de la lección: por pasos (`steps`) o todo visible. */
const resumeKey = (id: string) => `dominio.lesson.${id}`;

/** Último paso visto de una lección por pasos (para retomarla donde se dejó). */
export function readResume(id: string, total: number): number {
  try {
    const n = Number(localStorage.getItem(resumeKey(id)));
    return Number.isInteger(n) && n >= 1 ? Math.min(n, total) : 1;
  } catch {
    return 1;
  }
}

export function saveResume(id: string, n: number, total: number): void {
  try {
    if (n >= total) localStorage.removeItem(resumeKey(id));
    else localStorage.setItem(resumeKey(id), String(n));
  } catch {
    /* sin almacenamiento: no se retoma */
  }
}

/** Avance de la lección: por pasos (`steps`) o todo visible. Con `resumeId` retoma donde se quedó. */
export function useLessonFlow(items: LessonItem[], steps: boolean, resumeId?: string): LessonFlow {
  const [revealed, setRevealed] = useState(() => (steps ? (resumeId ? readResume(resumeId, items.length) : 1) : items.length));
  useEffect(() => {
    if (steps && resumeId) saveResume(resumeId, revealed, items.length);
  }, [steps, resumeId, revealed, items.length]);
  const total = items.length;
  const advance = useCallback(() => setRevealed((n) => Math.min(total, n + 1)), [total]);
  const revealKey = useCallback(
    (key: string) => {
      const i = items.findIndex((it) => it.key === key);
      if (i >= 0) setRevealed((n) => Math.max(n, i + 1));
    },
    [items],
  );
  const shown = steps ? Math.min(revealed, total) : total;
  return { items, steps, revealed: shown, allRevealed: shown >= total, advance, revealKey };
}
