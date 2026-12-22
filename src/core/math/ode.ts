/* Ecuaciones diferenciales: ¿una expresión satisface y cuántas constantes independientes lleva? */
import type { Node } from './ast';
import { compile, variables } from './evaluate';
import { makeRng } from './equiv';
import { toNode } from './parser';
import { diff } from './simplify';

/** Nombres admitidos para las constantes arbitrarias. */
export const ODE_CONSTANTS = ['C', 'c', 'K', 'k', 'A', 'B', 'C_1', 'C_2', 'c_1', 'c_2'];

export interface OdeSpec {
  residual: string;
  order: 1 | 2;
  /** Variable independiente (por omisión `x`). */
  indep?: string;
  /** Intervalo de muestreo de la variable independiente. */
  domain?: [number, number];
}

export interface OdeReport {
  /** Constantes arbitrarias que usa la expresión. */
  constants: string[];
  /** Variables que no corresponden al ejercicio. */
  unknown: string[];
  /** ¿Satisface la ecuación en todos los puntos válidos (y hay suficientes)? */
  satisfies: boolean;
  /** Puntos válidos usados. */
  valid: number;
  /** Número de constantes independientes (rango del jacobiano). */
  rank: number;
}

/** Interpreta la ecuación: `y1` y `y2` (y′, y″) pasan a las variables `y_1` y `y_2` (en el motor `y1` sería y·1). */
export function odeResidualNode(residual: string): Node {
  return toNode(residual.replace(/(?<![A-Za-z_])y([12])(?![0-9A-Za-z_])/g, 'y_$1'));
}

const RANGES: [number, number][] = [[0.2, 3], [-3, -0.2], [-1.5, 1.5], [3, 9]];

/** Derivada simbólica compilada; si falla, derivada numérica por diferencias centrales. */
function derivFn(node: Node, vars: string[], xi: number, order: number): (v: number[]) => number {
  try {
    let d: Node = node;
    for (let i = 0; i < order; i++) d = diff(d, vars[xi]!);
    const f = compile(d, vars);
    return (v) => f(...v);
  } catch {
    const f = compile(node, vars);
    return (v) => {
      const h = 1e-4 * Math.max(1, Math.abs(v[xi]!));
      const at = (dx: number): number => { const w = v.slice(); w[xi] = w[xi]! + dx; return f(...w); };
      if (order === 1) return (at(h) - at(-h)) / (2 * h);
      return (at(h) - 2 * at(0) + at(-h)) / (h * h);
    };
  }
}

/** Rango numérico por Gram–Schmidt con columnas normalizadas. */
function numericRank(cols: number[][]): number {
  const basis: number[][] = [];
  for (const c0 of cols) {
    const norm0 = Math.hypot(...c0);
    if (!(norm0 > 1e-10)) continue;
    let c = c0.map((x) => x / norm0);
    for (const b of basis) {
      const dot = c.reduce((s, x, i) => s + x * b[i]!, 0);
      c = c.map((x, i) => x - dot * b[i]!);
    }
    const n = Math.hypot(...c);
    if (n > 1e-5) basis.push(c.map((x) => x / n));
  }
  return basis.length;
}

/** Analiza `student` frente a la ecuación `spec`. Lanza `MathSyntaxError` si el residual no se interpreta. */
export function analyzeOde(student: Node, spec: OdeSpec): OdeReport {
  const indep = spec.indep ?? 'x';
  const resNode = odeResidualNode(spec.residual);
  const resVars = variables(resNode);
  const params = resVars.filter((v) => !['y', 'y_1', 'y_2', indep].includes(v));
  const sVars = variables(student);
  const constants = ODE_CONSTANTS.filter((c) => sVars.includes(c) && !params.includes(c) && c !== indep);
  const unknown = sVars.filter((v) => v !== indep && !constants.includes(v) && !params.includes(v));
  const report: OdeReport = { constants, unknown, satisfies: false, valid: 0, rank: 0 };
  if (unknown.length) return report;

  const vars = [indep, ...constants, ...params];
  const xi = 0;
  const y0 = compile(student, vars);
  const y1 = derivFn(student, vars, xi, 1);
  const y2 = spec.order === 2 ? derivFn(student, vars, xi, 2) : () => 0;
  const R = compile(resNode, [indep, 'y', 'y_1', 'y_2', ...params]);
  const rng = makeRng(31337);
  const ranges: [number, number][] = spec.domain ? [spec.domain] : RANGES;
  const rnd = (): number => (rng() < 0.5 ? -1 : 1) * (0.4 + rng() * 2.1);

  let valid = 0;
  let bad = false;
  const jacPoints: { x: number; cvals: number[]; pvals: number[] }[] = [];
  for (let trial = 0; trial < 6 && !bad; trial++) {
    const cvals = constants.map(rnd);
    const pvals = params.map(() => 0.5 + rng() * 2);
    for (const [lo, hi] of ranges) {
      for (let k = 0; k < 4; k++) {
        const x = lo + rng() * (hi - lo);
        const v = [x, ...cvals, ...pvals];
        const a = y0(...v);
        const b = y1(v);
        const c = y2(v);
        if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) continue;
        const r = R(x, a, b, c, ...pvals);
        if (!Number.isFinite(r)) continue;
        const scale = (1 + Math.abs(a) + Math.abs(b) + Math.abs(c)) * (1 + Math.abs(x)) ** 2 * (1 + pvals.reduce((s, p) => s + Math.abs(p), 0)) ** 2;
        valid++;
        if (Math.abs(r) > 1e-6 * scale) { bad = true; break; }
        if (trial < 2) jacPoints.push({ x, cvals, pvals });
      }
      if (bad) break;
    }
  }
  report.valid = valid;
  report.satisfies = !bad && valid >= 6;
  if (!report.satisfies) return report;

  if (constants.length === 0) { report.rank = 0; return report; }
  let best = 0;
  const byC = new Map<string, typeof jacPoints>();
  for (const p of jacPoints) {
    const key = p.cvals.join(',');
    if (!byC.has(key)) byC.set(key, []);
    byC.get(key)!.push(p);
  }
  for (const group of byC.values()) {
    const cols: number[][] = constants.map(() => []);
    for (const p of group.slice(0, 24)) {
      constants.forEach((_, j) => {
        const h = 1e-5 * Math.max(1, Math.abs(p.cvals[j]!));
        const up = p.cvals.slice();
        const dn = p.cvals.slice();
        up[j] = up[j]! + h;
        dn[j] = dn[j]! - h;
        cols[j]!.push((y0(p.x, ...up, ...p.pvals) - y0(p.x, ...dn, ...p.pvals)) / (2 * h));
      });
    }
    if (cols[0]!.length >= 3 && cols.every((c) => c.every(Number.isFinite))) best = Math.max(best, numericRank(cols));
  }
  report.rank = best;
  return report;
}
