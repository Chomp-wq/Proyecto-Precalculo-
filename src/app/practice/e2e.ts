/**
 * Ganchos SOLO para compilaciones E2E (`vite build --mode e2e`): la pantalla de ejercicio activa se
 * registra en `window.__dominio` para que las pruebas rellenen cualquier tipo de respuesta.
 * En producción `import.meta.env.MODE` es una constante y todo esto se elimina de `dist/`.
 */
import { useEffect, useRef } from 'react';
import type { Problem, StudentAnswer } from '@/core/types';

export function useE2EExercise(problem: Problem | null | undefined, fill: (answer: StudentAnswer) => void): void {
  const fillRef = useRef(fill);
  fillRef.current = fill;
  const problemRef = useRef(problem);
  problemRef.current = problem;
  useEffect(() => {
    if (import.meta.env.MODE !== 'e2e') return;
    const d = (window as unknown as { __dominio?: Record<string, unknown> }).__dominio;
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
