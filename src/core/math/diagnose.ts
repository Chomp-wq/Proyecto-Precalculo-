/**
 * Diagnóstico de errores: cuando una respuesta es 'incorrect', busca una relación NUMÉRICAMENTE
 * segura con la correcta (signo contrario, factor constante, recíproco, grados por radianes,
 * coordenadas intercambiadas…) y devuelve una pista que no revela el valor correcto.
 */
import type { AnswerSpec, CheckResult, EquationAnswer, ErrorKind, ExprAnswer, IntervalAnswer, Problem, RichText, SetAnswer, SimpleAnswer, StudentAnswer, TupleAnswer } from '../types';
import { type Node, walk } from './ast';
import { MSG_NOT_EQUIVALENT, checkAnswer, parseSetText, sharedKind } from './check';
import { withCommonFactor } from './form';
import { INTEGER_VARS, closeEnough, samplePoints } from './equiv';
import { compile, evalReal, evaluateComplex, variables } from './evaluate';
import { type IntervalSet, intervalsEqual, normalizeIntervals, parseIntervals } from './intervals';
import { formatNumber } from './numeric';
import { toNode, tryParse } from './parser';
import { toExpr, toLatex } from './print';
import { diff } from './simplify';

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];
const isStr = (a: unknown): a is string => typeof a === 'string';

/* ------------------------------------------------------------------ */
/*  Relaciones entre dos funciones                                      */
/* ------------------------------------------------------------------ */

type Relation = 'neg' | 'factor' | 'const' | 'recip' | 'deg2rad' | 'rad2deg';

/** Una pista con su tipo de descuido. */
interface Diagnosis {
  kind: ErrorKind;
  message: string;
}

const hint = (kind: ErrorKind, message: string): Diagnosis => ({ kind, message });

const ANGLE_HINT = hint('angle-unit', 'Parece que mezclaste grados y radianes: revisa en qué unidad trabajas.');

const HINTS: Record<Relation, Diagnosis> = {
  neg: hint('sign', 'Tu respuesta tiene el signo contrario al correcto: revisa los signos paso a paso.'),
  factor: hint('factor', 'Tu respuesta difiere de la correcta solo por un factor numérico constante: revisa los coeficientes.'),
  const: hint('constant', 'Tu respuesta difiere de la correcta solo en una constante sumada: revisa el término independiente.'),
  recip: hint('reciprocal', 'Tu respuesta parece ser el recíproco de la correcta: revisa qué va en el numerador y qué en el denominador.'),
  deg2rad: ANGLE_HINT,
  rad2deg: ANGLE_HINT,
};

/** Pares (estudiante, correcta) finitos en puntos de muestreo. */
function pairs(s: Node, e: Node, spec: { vars?: string[]; domain?: Record<string, [number, number]> }, count = 60): { names: string[]; pts: number[][]; sv: number[]; ev: number[] } | null {
  const names = uniq([...variables(e), ...(spec.vars ?? [])]).sort();
  const sVars = variables(s);
  if (sVars.some((v) => !names.includes(v))) return null;
  const S = compile(s, names);
  const F = compile(e, names);
  const pts = names.length === 0 ? [[]] : samplePoints(names, { domain: spec.domain }, count);
  const keep: number[][] = [];
  const sv: number[] = [];
  const ev: number[] = [];
  for (const p of pts) {
    const a = S(...p);
    const b = F(...p);
    if (Number.isFinite(a) && Number.isFinite(b)) { keep.push(p); sv.push(a); ev.push(b); }
  }
  if (keep.length < (names.length === 0 ? 1 : 8)) return null;
  return { names, pts: keep, sv, ev };
}

const allClose = (a: number[], b: number[]): boolean => a.every((x, i) => closeEnough(x, b[i]!));

/** Relación entre dos expresiones (con variables). `null` si no hay una segura. */
function relateExprs(s: Node, e: Node, spec: { vars?: string[]; domain?: Record<string, [number, number]> }, upToConst: boolean): Relation | null {
  const P = pairs(s, e, spec);
  if (!P) return null;
  const { sv, ev, names, pts } = P;
  const nonzero = ev.some((x) => Math.abs(x) > 1e-6);
  if (!upToConst && nonzero && allClose(sv, ev.map((x) => -x))) return 'neg';
  // factor constante
  if (ev.every((x) => Math.abs(x) > 1e-6)) {
    const k = sv[0]! / ev[0]!;
    if (Math.abs(k) > 1e-9 && Math.abs(k - 1) > 1e-6 && sv.every((x, i) => closeEnough(x, k * ev[i]!))) return 'factor';
    if (sv.every((x, i) => Math.abs(x) > 1e-6 && closeEnough(x * ev[i]!, 1))) return 'recip';
  }
  if (!upToConst) {
    const d = sv[0]! - ev[0]!;
    if (Math.abs(d) > 1e-6 && sv.every((x, i) => closeEnough(x - ev[i]!, d))) return 'const';
  }
  // grados / radianes (una sola variable)
  if (names.length === 1 && !upToConst) {
    const S = compile(s, names);
    const F = compile(e, names);
    const test = (k: number): boolean => {
      let ok = 0;
      for (let i = 0; i < pts.length; i++) {
        const f = F(pts[i]![0]! * k);
        if (!Number.isFinite(f)) continue;
        if (!closeEnough(S(pts[i]![0]!), f)) return false;
        ok++;
      }
      return ok >= 6;
    };
    // El estudiante evalúa en x lo que la correcta evalúa en k·x. Solo se avisa si difieren de verdad.
    if (test(Math.PI / 180)) return 'deg2rad';
    if (test(180 / Math.PI)) return 'rad2deg';
  }
  return null;
}

/** Derivada simbólica compilada de una expresión respecto de `v`. */
function derivCompiled(n: Node, v: string, names: string[]): ((...a: number[]) => number) | null {
  try {
    return compile(diff(n, v), names);
  } catch {
    return null;
  }
}

/** ¿Derivó en lugar de integrar (o integró en lugar de derivar)? Solo una variable. */
function calculusSwap(spec: ExprAnswer, s: Node, e: Node, ctx: DiagnoseContext): Diagnosis | null {
  const names = uniq([...variables(e), ...(spec.vars ?? [])]).sort();
  if (names.length !== 1 || variables(s).some((v) => v !== names[0])) return null;
  const v = names[0]!;
  const pts = samplePoints(names, { domain: spec.domain }, 40);
  const cmp = (a: (...x: number[]) => number, b: (...x: number[]) => number): boolean => {
    let n = 0;
    for (const p of pts) {
      const x = a(...p);
      const y = b(...p);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (!closeEnough(x, y)) return false;
      n++;
    }
    return n >= 8;
  };
  const S = compile(s, names);
  const F = compile(e, names);
  if (spec.plusC) {
    // la correcta es una antiderivada: ¿el estudiante escribió su derivada (el integrando o más)?
    const dF = derivCompiled(e, v, names);
    if (dF && cmp(S, dF) && !cmp(dF, F)) return hint('derive-integrate', 'Tu respuesta parece la derivada de la correcta: aquí hay que integrar, no derivar.');
    return null;
  }
  if (!ctx.derivative) return null;
  // la correcta es una derivada: ¿la derivada del estudiante es la correcta (o sea, integró)?
  const dS = derivCompiled(s, v, names);
  if (dS && cmp(dS, F) && !cmp(S, F)) return hint('derive-integrate', 'Tu respuesta parece una antiderivada de la correcta: aquí hay que derivar, no integrar.');
  return null;
}

/* ------------------------------------------------------------------ */
/*  Escalares                                                           */
/* ------------------------------------------------------------------ */

function diagnoseScalar(sv: number, ev: number): Diagnosis | null {
  if (!Number.isFinite(sv) || !Number.isFinite(ev)) return null;
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  if (ev !== 0 && near(sv, -ev)) return HINTS.neg;
  if (Math.abs(ev) > 1e-9 && Math.abs(sv) > 1e-9) {
    if (Math.abs(Math.abs(ev) - 1) > 1e-9 && near(sv, 1 / ev)) return HINTS.recip;
    if (near(sv, (ev * 180) / Math.PI) || near(sv, (ev * Math.PI) / 180)) return ANGLE_HINT;
    if (near(sv, ev * Math.PI) || near(sv, ev / Math.PI)) return hint('factor', 'Revisa si te falta o te sobra un factor π.');
    for (const k of [2, 3, 4, 10]) {
      if (near(sv, ev * k) || near(sv, ev / k)) return hint('factor', 'Tu valor y el correcto difieren por un factor entero sencillo: revisa si te sobra o te falta un coeficiente.');
    }
    if (near(sv, ev * ev) && Math.abs(ev - 1) > 1e-9) return null;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Intervalos                                                          */
/* ------------------------------------------------------------------ */

function complement(a: IntervalSet): IntervalSet {
  const out: IntervalSet['pieces'] = [];
  let lo = -Infinity;
  let loClosed = false;
  for (const p of a.pieces) {
    if (p.lo > lo || (p.lo === lo && !loClosed && !p.loClosed) || (p.lo === lo && loClosed !== !p.loClosed)) {
      if (!(p.lo === -Infinity)) out.push({ lo, hi: p.lo, loClosed, hiClosed: !p.loClosed });
    }
    lo = p.hi;
    loClosed = !p.hiClosed;
  }
  if (lo !== Infinity) out.push({ lo, hi: Infinity, loClosed, hiClosed: false });
  return normalizeIntervals(out.filter((q) => q.lo < q.hi || (q.lo === q.hi && q.loClosed && q.hiClosed)));
}

function reflect(a: IntervalSet): IntervalSet {
  return normalizeIntervals(a.pieces.map((p) => ({ lo: -p.hi, hi: -p.lo, loClosed: p.hiClosed, hiClosed: p.loClosed })));
}

function diagnoseInterval(spec: IntervalAnswer, text: string): Diagnosis | null {
  let s: IntervalSet;
  let c: IntervalSet;
  try {
    s = parseIntervals(text);
    c = parseIntervals(spec.value);
  } catch {
    return null;
  }
  if (intervalsEqual(s, complement(c)) && c.pieces.length > 0) {
    return hint('complement', 'Escribiste justo el complemento: revisa si se pide donde la condición se cumple o donde no se cumple.');
  }
  const r = reflect(c);
  if (!intervalsEqual(r, c) && intervalsEqual(s, r)) return hint('complement', 'Parece que cambiaste el signo de los extremos: revisa la dirección de la desigualdad al despejar.');
  return null;
}

/* ------------------------------------------------------------------ */
/*  Conjuntos, tuplas, matrices                                         */
/* ------------------------------------------------------------------ */

const numOf = (t: unknown): number => {
  if (!isStr(t)) return NaN;
  const r = tryParse(t);
  if (!r.ok || variables(r.node).length) return NaN;
  return evalReal(r.node, {});
};

function diagnoseSet(spec: SetAnswer, answer: StudentAnswer): Diagnosis | null {
  if (spec.vars && spec.vars.length) return null;
  if (!isStr(answer)) return null;
  const parsed = parseSetText(answer);
  if ('none' in parsed) return null;
  const sv = parsed.items.map(numOf);
  const ev = spec.values.map((v) => numOf(v));
  if (sv.some(Number.isNaN) || ev.some(Number.isNaN) || ev.length === 0) return null;
  const same = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)) + (spec.tol ?? 0);
  const has = (arr: number[], x: number): boolean => arr.some((y) => same(x, y));
  if (spec.ordered) {
    if (sv.length === ev.length && sv.every((x, i) => has([ev[ev.length - 1 - i]!], x)) && !sv.every((x, i) => same(x, ev[i]!))) return hint('order', 'Tienes los valores en orden inverso.');
    return null;
  }
  if (sv.every((x) => has(ev, -x)) && ev.every((x) => has(sv.map((y) => -y), x)) && !ev.every((x) => has(sv, x))) {
    return hint('sign', 'Tus valores tienen el signo contrario a los correctos: revisa los signos.');
  }
  const missing = ev.filter((x) => !has(sv, x));
  const extra = sv.filter((x) => !has(ev, x));
  if (missing.length && !extra.length) return hint('missing-solutions', 'Vas bien, pero faltan soluciones: revisa si perdiste alguna al resolver (por ejemplo, el caso negativo o una raíz).');
  if (extra.length && !missing.length) return hint('extra-solutions', 'Todas las soluciones correctas están en tu lista, pero sobra alguna: compruébalas en la ecuación original.');
  return null;
}

function diagnoseTuple(spec: TupleAnswer, answer: StudentAnswer): Diagnosis | null {
  if (!Array.isArray(answer) || (spec.match && spec.match !== 'exact')) return null;
  const sv = (answer as unknown[]).map(numOf);
  const ev = spec.values.map((v) => numOf(v));
  if (sv.some(Number.isNaN) || ev.some(Number.isNaN)) return null;
  const same = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)) + (spec.tol ?? 0);
  if (ev.length >= 2 && sv.length === ev.length) {
    const sw = ev.slice();
    [sw[0], sw[1]] = [ev[1]!, ev[0]!];
    if (sw.every((x, i) => same(sv[i]!, x)) && !ev.every((x, i) => same(sv[i]!, x))) {
      return hint('order', spec.brackets === 'angle'
        ? 'Parece que intercambiaste las componentes: revisa cuál va en cada posición.'
        : 'Parece que intercambiaste las coordenadas: revisa cuál va primero y cuál después.');
    }
    if (ev.some((x) => Math.abs(x) > 1e-9) && sv.every((x, i) => same(x, -ev[i]!))) return hint('sign', 'Todas tus componentes tienen el signo contrario: revisa el sentido.');
  }
  return null;
}

function diagnoseMatrix(rows: string[][], answer: StudentAnswer): Diagnosis | null {
  if (!Array.isArray(answer) || rows.length === 0) return null;
  const R = rows.length;
  const C = rows[0]!.length;
  const sa = answer as unknown[][];
  if (!sa.every((r) => Array.isArray(r))) return null;
  const sv = sa.map((r) => r.map(numOf));
  const ev = rows.map((r) => r.map(numOf));
  if (sv.flat().some(Number.isNaN) || ev.flat().some(Number.isNaN)) return null;
  const same = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  if (R === C && sv.length === R && sv.every((r, i) => r.every((x, j) => same(x, ev[j]![i]!))) && !sv.every((r, i) => r.every((x, j) => same(x, ev[i]![j]!)))) {
    return hint('order', 'Parece que escribiste la transpuesta: revisa qué es fila y qué es columna.');
  }
  if (sv.every((r, i) => r.every((x, j) => same(x, -ev[i]![j]!))) && ev.flat().some((x) => Math.abs(x) > 1e-9)) return hint('sign', 'Todas tus entradas tienen el signo contrario: revisa los signos.');
  return null;
}

function diagnoseComplex(spec: { re: string; im: string }, answer: StudentAnswer): Diagnosis | null {
  if (!isStr(answer)) return null;
  const sa = tryParse(answer, { complex: true });
  if (!sa.ok) return null;
  const zs = evalComplexSafe(sa.node);
  if (!zs) return null;
  const re = numOf(spec.re);
  const im = numOf(spec.im);
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  if (near(zs.re, re) && near(zs.im, -im) && im !== 0) return hint('sign', 'Escribiste el conjugado: revisa el signo de la parte imaginaria.');
  if (near(zs.re, im) && near(zs.im, re) && re !== im) return hint('order', 'Parece que intercambiaste la parte real y la imaginaria.');
  if (near(zs.re, -re) && near(zs.im, -im)) return hint('sign', 'Tu número es el opuesto del correcto: revisa los signos.');
  return null;
}

function evalComplexSafe(n: Node): { re: number; im: number } | null {
  try {
    const z = evaluateComplex(n);
    return Number.isFinite(z.re) && Number.isFinite(z.im) ? z : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Despachador                                                         */
/* ------------------------------------------------------------------ */

function diagnoseExpr(spec: ExprAnswer, answer: StudentAnswer, ctx: DiagnoseContext): Diagnosis | null {
  if (!isStr(answer)) return null;
  const r = tryParse(answer);
  if (!r.ok) return null;
  const e = toNode(spec.expr);
  if (spec.ode) return null;
  const swap = calculusSwap(spec, r.node, e, ctx);
  if (swap) return swap;
  if (spec.plusC || spec.upToConstant) {
    // Se compara salvo constante: signo y factor a través de las derivadas respecto de una variable.
    const names = uniq([...variables(e), ...(spec.vars ?? [])]).sort();
    if (names.length !== 1) return null;
    const sd = derivCompiled(r.node, names[0]!, names);
    const ed = derivCompiled(e, names[0]!, names);
    if (!sd || !ed) return null;
    const rel = relateExprs(toNode(toExpr(diff(r.node, names[0]!))), toNode(toExpr(diff(e, names[0]!))), { vars: spec.vars, domain: spec.domain }, false);
    return rel === 'neg' || rel === 'factor' ? HINTS[rel] : null;
  }
  const rel = relateExprs(r.node, e, { vars: spec.vars, domain: spec.domain }, false);
  return rel ? HINTS[rel] : null;
}

function diagnoseEquation(spec: EquationAnswer, answer: StudentAnswer): Diagnosis | null {
  if (!isStr(answer) || (spec.form ?? 'implicit') !== 'explicit') return null;
  const parts = answer.split('=');
  if (parts.length !== 2) return null;
  const key = toExpr(toNode(spec.lhs));
  const l = tryParse(parts[0]!);
  const rr = tryParse(parts[1]!);
  if (!l.ok || !rr.ok) return null;
  const other = toExpr(l.node) === key ? rr.node : toExpr(rr.node) === key ? l.node : null;
  if (!other) return null;
  const rel = relateExprs(other, toNode(spec.rhs), { vars: spec.vars }, false);
  return rel ? HINTS[rel] : null;
}

function diagnoseSimple(spec: SimpleAnswer, answer: StudentAnswer, ctx: DiagnoseContext): Diagnosis | null {
  switch (spec.kind) {
    case 'number': {
      if (spec.special || !isStr(answer)) return null;
      return diagnoseScalar(numOf(answer), spec.value);
    }
    case 'expr': return diagnoseExpr(spec, answer, ctx);
    case 'equation': return diagnoseEquation(spec, answer);
    case 'interval': return isStr(answer) ? diagnoseInterval(spec, answer) : null;
    case 'set': return diagnoseSet(spec, answer);
    case 'tuple': return diagnoseTuple(spec, answer);
    case 'matrix': return diagnoseMatrix(spec.rows, answer);
    case 'complex': return diagnoseComplex(spec, answer);
    case 'order': {
      if (!Array.isArray(answer) || answer.length !== spec.items.length) return null;
      const a = answer as number[];
      const n = a.length;
      if (a.every((x, i) => x === n - 1 - i)) return hint('order', 'Tienes los elementos en el orden inverso: revisa cuál va primero.');
      const diffs = a.map((x, i) => (x === i ? -1 : i)).filter((i) => i >= 0);
      if (diffs.length === 2 && diffs[1]! === diffs[0]! + 1) return hint('order', 'Hay dos elementos consecutivos intercambiados: casi lo tienes.');
      return null;
    }
    default: return null;
  }
}

/** Contexto del ejercicio que permite diagnósticos más específicos. */
export interface DiagnoseContext {
  /** La tarea es derivar (hay un oráculo `derivative`): permite avisar «integraste en lugar de derivar». */
  derivative?: boolean;
}

/** Pista (y tipo) para una respuesta incorrecta. En 'multi' el tipo solo va si lo comparten las partes falladas. */
function diagnose(spec: AnswerSpec, answer: StudentAnswer, ctx: DiagnoseContext): { kind?: ErrorKind; message: string } | null {
  try {
    if (spec.kind !== 'multi') return diagnoseSimple(spec, answer, ctx);
    if (!Array.isArray(answer)) return null;
    let message: string | null = null;
    const kinds: (ErrorKind | undefined)[] = [];
    for (let i = 0; i < spec.parts.length; i++) {
      const part = spec.parts[i]!;
      const a = (answer as StudentAnswer[])[i] as StudentAnswer;
      const res = checkAnswer(part.answer, a);
      if (res.verdict === 'correct') continue;
      const d = res.verdict === 'incorrect' ? diagnoseSimple(part.answer, a, ctx) : null;
      kinds.push(d?.kind ?? res.kind);
      if (d) message ??= `Parte ${i + 1}: ${d.message}`;
    }
    return message === null ? null : { kind: sharedKind(kinds), message };
  } catch {
    return null;
  }
}

/** Pista específica para una respuesta incorrecta, o `null` si no hay una de la que se esté seguro. */
export function diagnoseWrong(spec: AnswerSpec, answer: StudentAnswer, ctx: DiagnoseContext = {}): RichText | null {
  return diagnose(spec, answer, ctx)?.message ?? null;
}

/* ------------------------------------------------------------------ */
/*  Trampas del autor                                                   */
/* ------------------------------------------------------------------ */

const stripPlusC = (t: string): string => t.replace(/\s*\+\s*C\s*$/, '');

/** Especificación que acepta como correcta justo lo que describe la respuesta `a` (de una trampa). */
function specFromAnswer(spec: SimpleAnswer, a: StudentAnswer): SimpleAnswer | null {
  switch (spec.kind) {
    case 'number': {
      if (spec.special) return isStr(a) && ['inf', '-inf', 'dne'].includes(a) ? { kind: 'number', value: 0, special: a as 'inf' | '-inf' | 'dne' } : null;
      const v = numOf(a);
      return Number.isNaN(v) ? null : { kind: 'number', value: v, tol: spec.tol ?? 1e-9 * Math.max(1, Math.abs(v)) };
    }
    case 'expr': return isStr(a) ? { ...spec, expr: stripPlusC(a), form: undefined, ode: undefined, vars: uniq([...(spec.vars ?? []), ...variables(toNode(spec.expr)), ...(spec.ode ? ['C', 'C_1', 'C_2'] : [])]) } : null;
    case 'equation': {
      if (!isStr(a)) return null;
      const p = a.split('=');
      return p.length === 2 ? { ...spec, lhs: p[0]!, rhs: p[1]!, form: 'implicit' } : null;
    }
    case 'interval': return isStr(a) ? { kind: 'interval', value: a } : null;
    case 'set': {
      if (typeof a === 'object' && a !== null && !Array.isArray(a) && 'none' in a) return { ...spec, values: [] };
      if (!isStr(a)) return null;
      const p = parseSetText(a);
      return 'none' in p ? { ...spec, values: [] } : { ...spec, values: p.items };
    }
    case 'tuple': return Array.isArray(a) && a.every(isStr) ? { ...spec, values: a as string[], match: 'exact' } : null;
    case 'matrix': return Array.isArray(a) && a.every(Array.isArray) ? { ...spec, rows: a as string[][] } : null;
    case 'complex': {
      if (!isStr(a)) return null;
      const r = tryParse(a, { complex: true });
      if (!r.ok) return null;
      const z = evalComplexSafe(r.node);
      return z ? { ...spec, re: String(z.re), im: String(z.im), tol: 1e-9 } : null;
    }
    case 'choice': return typeof a === 'number' ? { ...spec, correct: a } : null;
    case 'multichoice': return Array.isArray(a) && a.every((x) => typeof x === 'number') ? { ...spec, correct: a as number[] } : null;
    case 'order': return Array.isArray(a) ? spec : null;
    default: return null;
  }
}

/** ¿La respuesta del estudiante equivale a la de la trampa? */
export function sameAsTrap(spec: AnswerSpec, trap: StudentAnswer, answer: StudentAnswer): boolean {
  try {
    if (spec.kind === 'multi') {
      if (!Array.isArray(trap) || !Array.isArray(answer) || trap.length !== spec.parts.length || answer.length !== spec.parts.length) return false;
      return spec.parts.every((p, i) => sameAsTrap(p.answer, (trap as StudentAnswer[])[i] as StudentAnswer, (answer as StudentAnswer[])[i] as StudentAnswer));
    }
    if (spec.kind === 'order' || spec.kind === 'plot') return JSON.stringify(trap) === JSON.stringify(answer);
    if (spec.kind === 'multichoice') {
      return Array.isArray(trap) && Array.isArray(answer) && [...(trap as number[])].sort().join() === [...(answer as number[])].sort().join();
    }
    const derived = specFromAnswer(spec, trap);
    if (!derived) return false;
    const v = checkAnswer(derived, answer).verdict;
    return v === 'correct' || v === 'almost';
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/*  Un punto donde no coincide                                          */
/* ------------------------------------------------------------------ */

/** Valores amables para probar, del más cómodo al menos. */
const FRIENDLY = [2, 3, 1, -1, -2, 4, 5, 0, 10];

/**
 * «Con x = 2 tu expresión vale 7, y debería dar otro valor.» Dice dónde falla sin revelar el valor esperado.
 * Solo para expresiones que se comparan valor a valor (sin + C, ecuación diferencial ni curva).
 */
function pointHint(spec: AnswerSpec, answer: StudentAnswer): string | null {
  if (spec.kind !== 'expr' || spec.plusC || spec.upToConstant || spec.ode || spec.on || !isStr(answer)) return null;
  if (checkAnswer(spec, answer).message !== MSG_NOT_EQUIVALENT) return null;
  const r = tryParse(answer);
  if (!r.ok) return null;
  const e = toNode(spec.expr);
  const vars = uniq([...variables(e), ...variables(r.node)]).sort();
  if (vars.length === 0) return null;
  const S = compile(r.node, vars);
  const E = compile(e, vars);
  let approximate: string | null = null;
  let tiny = false;
  for (let i = 0; i < FRIENDLY.length; i++) {
    const point = vars.map((_, j) => FRIENDLY[(i + j) % FRIENDLY.length]!);
    const inDomain = vars.every((v, j) => {
      const d = spec.domain?.[v];
      return (!d || (point[j]! >= d[0] && point[j]! <= d[1])) && (!INTEGER_VARS.includes(v) || point[j]! > 0);
    });
    if (!inDomain) continue;
    const s = S(...point);
    const value = E(...point);
    if (!Number.isFinite(s) || !Number.isFinite(value) || Math.abs(s) > 1e4) continue;
    const gap = Math.abs(s - value);
    if (gap <= 1e-6 * Math.max(1, Math.abs(value))) continue;
    const whole = Math.abs(s - Math.round(s)) < 1e-9;
    // Con tres cifras, una diferencia diminuta se vería como «vale 1.333, y debería dar otro valor».
    if (gap <= 5e-3 * Math.max(1, Math.abs(value)) && !(whole && gap >= 0.5)) {
      tiny = true;
      continue;
    }
    const where = vars.map((v, j) => `${toLatex({ k: 'var', name: v })} = ${point[j]}`).join(',\\ ');
    const shown = whole ? String(Math.round(s)) : formatNumber(s, 3);
    const text = `Con $${where}$ tu expresión vale ${whole ? '' : 'aproximadamente '}$${shown}$, y debería dar otro valor.`;
    if (whole) return text;
    approximate ??= text;
  }
  if (approximate || !tiny) return approximate;
  let decimals = false;
  walk(r.node, (n) => { if (n.k === 'num' && !Number.isInteger(n.v)) decimals = true; });
  return decimals ? 'Hay decimales redondeados y el resultado cambia un poco: usa fracciones o raíces exactas.' : null;
}

/** Un radical junto a un paréntesis en LaTeX, en cualquier orden. */
const RADICAL_TIMES_GROUP = /\\sqrt(?:\[[^\]]*\])?\{[^{}]*\}\s*(?:\\cdot\s*|\\times\s*)?(?:\\left\s*)?\(|\)\s*(?:\\cdot\s*|\\times\s*)?\\sqrt/;

/** `pointHint` de la respuesta, o de la primera parte incorrecta que lo admita. */
function whereItFails(spec: AnswerSpec, answer: StudentAnswer): string | null {
  if (spec.kind !== 'multi') return pointHint(spec, answer);
  if (!Array.isArray(answer)) return null;
  for (let i = 0; i < spec.parts.length; i++) {
    const m = pointHint(spec.parts[i]!.answer, (answer as StudentAnswer[])[i]!);
    if (m) return `Parte ${i + 1}: ${m}`;
  }
  return null;
}

/**
 * Califica un problema: `checkAnswer` más, si la respuesta es 'incorrect', el mensaje de la primera
 * trampa del autor que coincida con lo que escribió el estudiante, el diagnóstico genérico o un punto donde falla.
 * El tipo de descuido (`kind`) sale siempre del diagnóstico genérico.
 */
export function checkProblem(problem: Pick<Problem, 'answer' | 'traps' | 'oracle'> & { statement?: RichText }, answer: StudentAnswer): CheckResult {
  const res = checkAnswer(problem.answer, answer);
  // √2(√3 − 1) es la forma de libro de √6 − √2, salvo que el enunciado pida justo multiplicar un radical por un paréntesis.
  if (res.verdict === 'almost' && problem.statement !== undefined && !RADICAL_TIMES_GROUP.test(problem.statement)) {
    const again = withCommonFactor(() => checkAnswer(problem.answer, answer));
    if (again.verdict === 'correct') return again;
  }
  if (res.verdict !== 'incorrect') return res;
  const oracles = problem.oracle === undefined ? [] : Array.isArray(problem.oracle) ? problem.oracle : [problem.oracle];
  const d = diagnose(problem.answer, answer, { derivative: oracles.some((o) => o.kind === 'derivative') });
  const trap = (problem.traps ?? []).find((t) => sameAsTrap(problem.answer, t.answer, answer));
  const message = trap?.message ?? d?.message ?? whereItFails(problem.answer, answer) ?? undefined;
  const kind = d?.kind ?? res.kind;
  return { ...res, ...(message === undefined ? {} : { message }), ...(kind ? { kind } : {}) };
}
