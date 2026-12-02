/**
 * Adaptador del motor matemático para el arnés de contenido.
 * Toda dependencia de `@/core/math` pasa por aquí, de modo que (a) el arnés puede
 * probarse con un motor falso y (b) si falta alguna función se informa con claridad.
 */
import * as M from '@/core/math';
import * as N from '@/core/math/numeric';
import type { AnswerSpec, CheckResult, RichText, StudentAnswer } from '@/core/types';

export interface Engine {
  evaluate(expr: string, scope?: Record<string, number>): number;
  compile(expr: string, vars: string[]): (...values: number[]) => number;
  variables(expr: string): string[];
  equivalent(a: string, b: string, opts?: { vars?: string[]; domain?: Record<string, [number, number]> }): boolean;
  nDeriv(f: (x: number) => number, x: number, order?: 1 | 2 | 3): number;
  nIntegrate(f: (x: number) => number, a: number, b: number): number;
  nLimit(f: (x: number) => number, at: number, side?: 'left' | 'right' | 'both'): number;
  checkAnswer(spec: AnswerSpec, answer: StudentAnswer): CheckResult;
  canonicalAnswer(spec: AnswerSpec): StudentAnswer;
  describeAnswer(spec: AnswerSpec): RichText;
}

/** Funciones que hacen falta para las comprobaciones de respuestas y oráculos. */
export const ANSWER_ENGINE_FNS = [
  'checkAnswer',
  'canonicalAnswer',
  'describeAnswer',
  'equivalent',
  'nDeriv',
  'nIntegrate',
  'nLimit',
] as const;

/** El motor real (`@/core/math`); las funciones ausentes quedan `undefined`. */
export function realEngine(): Engine {
  const m = M as unknown as Partial<Engine>;
  return {
    evaluate: m.evaluate,
    compile: m.compile,
    variables: m.variables,
    equivalent: m.equivalent,
    nDeriv: m.nDeriv ?? N.nDeriv,
    nIntegrate: m.nIntegrate ?? N.nIntegrate,
    nLimit: m.nLimit ?? N.nLimit,
    checkAnswer: m.checkAnswer,
    canonicalAnswer: m.canonicalAnswer,
    describeAnswer: m.describeAnswer,
  } as Engine;
}

/** Nombres de funciones que el motor no ofrece (aún). */
export function engineMissing(e: Partial<Engine>, names: readonly string[] = ANSWER_ENGINE_FNS): string[] {
  return names.filter((n) => typeof (e as Record<string, unknown>)[n] !== 'function');
}

export function engineReady(e: Partial<Engine> = realEngine()): boolean {
  return engineMissing(e).length === 0;
}

/** Extrae un mensaje legible de una excepción. */
export function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
