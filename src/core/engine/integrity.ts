/**
 * Integridad (anti-trampas) — reglas puras. El motor nunca acusa: solo pide
 * verificaciones y comprobaciones adicionales cuando la confianza baja.
 */
import type { Problem } from '@/core/types';
import type { TrustLevel } from './types';

export const TRUST_DELTA = {
  focusLost: -3,
  suspendedSession: -5,
  fastCorrect: -6,
  verifyFailed: -10,
  verifyPassed: +9,
  solutionViewed: -0.5,
  cleanCorrect: +0.6,
  checkClean: +3,
  clockBack: -10,
  tamper: -25,
} as const;

export const clampTrust = (t: number): number => Math.min(100, Math.max(0, Math.round(t * 10) / 10));

export function trustLevel(trust: number): TrustLevel {
  return trust < 30 ? 'strict' : trust < 60 ? 'watch' : 'normal';
}

/** Probabilidad de pedir verificación de proceso tras un acierto. */
export function verifyProbability(level: TrustLevel): number {
  return level === 'watch' ? 0.35 : 0;
}

/** Tiempo esperado de resolución (ms): `seconds` del problema o 20 s + 15 s por paso. */
export function expectedMs(problem: Problem): number {
  const s = problem.seconds ?? 20 + 15 * Math.max(1, problem.solution.length);
  return s * 1000;
}

/**
 * Un acierto es "sospechosamente rápido" si tarda menos del 20 % del tiempo esperado
 * (12 % si el ejercicio es de un solo paso) y menos de 6 s. Hay un piso de 1.5 s para no
 * marcar a quien responde de verdad rápido ejercicios cortos. El ritmo personal (`pace`) solo puede
 * bajar el umbral (hasta ×0.6), nunca subirlo.
 */
export function isSuspiciouslyFast(problem: Problem, elapsedMs: number, pace = 1): boolean {
  const exp = expectedMs(problem);
  const ratio = problem.solution.length <= 2 ? 0.12 : 0.2;
  const limit = Math.min(6000, Math.max(1500, ratio * exp));
  return elapsedMs < limit * Math.min(1, Math.max(0.6, pace));
}

/** Umbrales de la comprobación de conocimiento según la confianza. */
export function checkThresholds(level: TrustLevel): { learned: number; days: number; minForDays: number } {
  if (level === 'strict') return { learned: 5, days: 3, minForDays: 3 };
  if (level === 'watch') return { learned: 8, days: 5, minForDays: 4 };
  return { learned: 12, days: 7, minForDays: 5 };
}
