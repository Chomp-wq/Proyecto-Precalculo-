/**
 * Ganchos SOLO para compilaciones E2E (`vite build --mode e2e`): la pantalla de ejercicio activa se
 * registra en `window.__dominio` para que las pruebas rellenen cualquier tipo de respuesta.
 * (También en `test`, para las pruebas de Vitest.) En producción `import.meta.env.MODE` es una constante y todo
 * esto se elimina de `dist/`.
 */
import { useEffect, useRef } from 'react';
import type { Problem, StudentAnswer } from '@/core/types';

export function useE2EExercise(problem: Problem | null | undefined, fill: (answer: StudentAnswer) => void): void {
  const fillRef = useRef(fill);
  fillRef.current = fill;
  const problemRef = useRef(problem);
  problemRef.current = problem;
  useEffect(() => {
    const mode = import.meta.env.MODE;
    if (mode !== 'e2e' && mode !== 'test') return;
    const w = window as unknown as { __dominio?: Record<string, unknown> };
    if (!w.__dominio && mode === 'test') w.__dominio = {};
    const d = w.__dominio;
    if (!d) return;
    const f = (a: StudentAnswer) => fillRef.current(a);
    const p = () => problemRef.current ?? null;
    d['fillAnswer'] = f;
    d['currentProblem'] = p;
    return () => {
      if (d['fillAnswer'] === f) {
        delete d['fillAnswer'];
        delete d['currentProblem'];
      }
    };
  }, []);
}
