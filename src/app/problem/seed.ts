import type { Problem } from '@/core/types';

/** Semilla estable (hash del enunciado) para barajar opciones: la misma para un mismo ejercicio. */
export function problemSeed(problem: Pick<Problem, 'statement' | 'variant'>): number {
  const text = `${problem.variant}|${problem.statement}`;
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
