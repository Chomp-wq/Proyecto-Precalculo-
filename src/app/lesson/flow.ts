import { useCallback, useState } from 'react';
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
export function useLessonFlow(items: LessonItem[], steps: boolean): LessonFlow {
  const [revealed, setRevealed] = useState(steps ? 1 : items.length);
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
