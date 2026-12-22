/**
 * Adaptador del motor matemático para el arnés de contenido.
 * Toda dependencia de `@/core/math` pasa por aquí, de modo que (a) el arnés puede
 * probarse con un motor falso y (b) si falta alguna función se informa con claridad.
 */
import * as M from '@/core/math';
import * as N from '@/core/math/numeric';
import type { AnswerSpec, CheckResult, RichText, StudentAnswer } from '@/core/types';
import type { IntegralInfo, IntervalSet, OdeReport } from '@/core/math';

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
  /** Derivada parcial en un punto (expresión simbólica con respaldo numérico). */
  nPartial(f: string, vars: string[], point: number[], wrt: string[]): number;
  /** Integral iterada; `limits[0]` es la de la variable interior. */
  nMultiIntegral(f: (...v: number[]) => number, limits: [number | ((...o: number[]) => number), number | ((...o: number[]) => number)][]): number;
  nSum(term: (n: number) => number, from: number, to: number): number;
  nIntegrateInfo(f: (x: number) => number, a: number, b: number): IntegralInfo;
  /** ¿La expresión satisface la EDO y cuántas constantes independientes lleva? */
  analyzeOde(expr: string, spec: { residual: string; order: 1 | 2; indep?: string; domain?: [number, number] }): OdeReport;
  /** Derivada simbólica (sintaxis del motor). */
  diff(expr: string, variable: string): string;
  parseIntervals(s: string): IntervalSet;
  scanRoots(g: (t: number) => number, lo: number, hi: number, grid: number): { roots: number[]; poles: number[] };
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
    nPartial: (f, vars, point, wrt) => M.nPartial(f, vars, point, wrt),
    nMultiIntegral: M.nMultiIntegral,
    nSum: M.nSum,
    nIntegrateInfo: M.nIntegrateInfo,
    analyzeOde: (expr, spec) => M.analyzeOde(M.parse(expr), spec),
    diff: (expr, v) => M.toExpr(M.diff(expr, v)),
    parseIntervals: M.parseIntervals,
    scanRoots: M.scanRoots,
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
