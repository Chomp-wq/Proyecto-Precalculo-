/**
 * Utilidades compartidas por los temas del paquete `matrices-a`
 * (matriz-aumentada, gauss-jordan, operaciones, producto).
 * Los archivos que empiezan con `_` no cuentan como temas.
 */
import { r, fmt, Frac } from '@/content/kit';
import type { Rng } from '@/core/types';

/** Matriz con entradas racionales exactas. */
export type Mat = Frac[][];
export type Cell = number | Frac | string;

export const toMat = (rows: number[][]): Mat => rows.map((row) => row.map((v) => Frac.of(v)));
export const cloneMat = (m: Mat): Mat => m.map((row) => [...row]);

/** Entrada para LaTeX (las cadenas se dejan tal cual). */
export function cell(v: Cell): string {
  return typeof v === 'string' ? v : fmt.num(v);
}

/** Matriz entre paréntesis. */
export function pmat(rows: Cell[][]): string {
  const body = rows.map((row) => row.map(cell).join(' & ')).join(r` \\ `);
  return r`\begin{pmatrix} ${body} \end{pmatrix}`;
}

/** Matriz aumentada: la última columna va separada por una barra. */
export function amat(rows: Cell[][], nCoef: number): string {
  const cols = 'c'.repeat(nCoef) + '|c';
  const body = rows.map((row) => row.map(cell).join(' & ')).join(r` \\ `);
  return r`\left(\begin{array}{${cols}} ${body} \end{array}\right)`;
}

/** Una ecuación lineal `a x + b y + … = c`. */
export function eqLine(coefs: (number | Frac)[], vars: string[], rhs: number | Frac): string {
  return `${fmt.terms(coefs.map((c, i) => [c, vars[i]!] as [number | Frac, string]))} = ${fmt.num(rhs)}`;
}

/** Sistema de ecuaciones con llave. */
export function sysTex(lines: string[]): string {
  return r`\begin{cases} ${lines.join(r` \\ `)} \end{cases}`;
}

/** Sistema a partir de la matriz aumentada (filas = coeficientes + constante). */
export function sysFromMat(m: Mat, vars: string[]): string {
  const n = vars.length;
  return sysTex(m.map((row) => eqLine(row.slice(0, n), vars, row[n]!)));
}

/* -------------------------------------------------------------------------- */
/*  Operaciones elementales de fila                                            */
/* -------------------------------------------------------------------------- */

export type RowOp =
  | { t: 'swap'; i: number; j: number }
  | { t: 'scale'; i: number; k: Frac }
  | { t: 'add'; i: number; j: number; k: Frac };

const Fr = (n: number): string => `F_${n + 1}`;

/** Notación de la operación (índices base 0 → se muestran base 1). */
export function opTex(op: RowOp): string {
  switch (op.t) {
    case 'swap':
      return `${Fr(op.i)} \\leftrightarrow ${Fr(op.j)}`;
    case 'scale':
      return `${Fr(op.i)} \\to ${fmt.coef(op.k, Fr(op.i))}`;
    default:
      return `${Fr(op.i)} \\to ${fmt.terms([[1, Fr(op.i)], [op.k, Fr(op.j)]])}`;
  }
}

export function applyOp(m: Mat, op: RowOp): Mat {
  const out = cloneMat(m);
  if (op.t === 'swap') {
    const tmp = out[op.i]!;
    out[op.i] = out[op.j]!;
    out[op.j] = tmp;
  } else if (op.t === 'scale') {
    out[op.i] = out[op.i]!.map((v) => v.mul(op.k));
  } else {
    out[op.i] = out[op.i]!.map((v, c) => v.add(op.k.mul(out[op.j]![c]!)));
  }
  return out;
}

export function applyOps(m: Mat, ops: RowOp[]): Mat {
  return ops.reduce(applyOp, m);
}

/** Flecha con las operaciones encima (una por renglón). */
export function arrowTex(ops: RowOp[]): string {
  if (ops.length === 1) return r`\xrightarrow{${opTex(ops[0]!)}}`;
  return r`\xrightarrow{\substack{${ops.map(opTex).join(r` \\ `)}}}`;
}

/* -------------------------------------------------------------------------- */
/*  Gauss-Jordan                                                               */
/* -------------------------------------------------------------------------- */

export interface GJStep {
  /** Columna (base 0) y fila (base 0) del pivote de este paso. */
  col: number;
  row: number;
  ops: RowOp[];
  before: Mat;
  after: Mat;
}

export interface GJResult {
  steps: GJStep[];
  rref: Mat;
  pivots: number[];
  kind: 'unique' | 'infinite' | 'none';
  /** Hay fracciones (no enteros) en alguna matriz intermedia. */
  maxDen: number;
  /** Máximo valor absoluto de las entradas en todo el proceso. */
  maxAbs: number;
  opCount: number;
  hasSwap: boolean;
  hasScale: boolean;
}

/** Reduce la matriz aumentada por Gauss-Jordan, columna por columna, registrando cada paso. */
export function gaussJordan(start: Mat, nCoef: number): GJResult {
  let m = cloneMat(start);
  const rows = m.length;
  const steps: GJStep[] = [];
  const pivots: number[] = [];
  let pr = 0;
  let maxDen = 1;
  let maxAbs = 0;
  const track = (mm: Mat): void => {
    for (const row of mm) {
      for (const v of row) {
        maxDen = Math.max(maxDen, v.d);
        maxAbs = Math.max(maxAbs, Math.abs(v.n) / v.d);
      }
    }
  };
  track(m);
  for (let c = 0; c < nCoef && pr < rows; c++) {
    const cand: number[] = [];
    for (let i = pr; i < rows; i++) if (!m[i]![c]!.isZero()) cand.push(i);
    if (cand.length === 0) continue;
    // Elección del pivote: la fila actual si ya vale ±1; si no, una fila inferior con 1; si no, la de menor valor absoluto.
    let pick = cand[0]!;
    const isUnit = (i: number): boolean => m[i]![c]!.abs().equals(1);
    if (cand.includes(pr) && isUnit(pr)) pick = pr;
    else {
      const ones = cand.filter((i) => m[i]![c]!.equals(1));
      if (cand.includes(pr) && ones.length === 0) pick = pr;
      else if (ones.length > 0) pick = ones[0]!;
      else {
        pick = cand.reduce((best, i) => (m[i]![c]!.abs().cmp(m[best]![c]!.abs()) < 0 ? i : best), cand[0]!);
      }
    }
    const before = m;
    const ops: RowOp[] = [];
    if (pick !== pr) {
      const op: RowOp = { t: 'swap', i: pr, j: pick };
      ops.push(op);
      m = applyOp(m, op);
    }
    const p = m[pr]![c]!;
    if (!p.equals(1)) {
      const op: RowOp = { t: 'scale', i: pr, k: p.inv() };
      ops.push(op);
      m = applyOp(m, op);
    }
    for (let i = 0; i < rows; i++) {
      if (i === pr) continue;
      const v = m[i]![c]!;
      if (v.isZero()) continue;
      const op: RowOp = { t: 'add', i, j: pr, k: v.neg() };
      ops.push(op);
      m = applyOp(m, op);
    }
    track(m);
    if (ops.length > 0) steps.push({ col: c, row: pr, ops, before, after: m });
    pivots.push(c);
    pr++;
  }
  let kind: GJResult['kind'] = pivots.length === nCoef ? 'unique' : 'infinite';
  for (const row of m) {
    if (row.slice(0, nCoef).every((v) => v.isZero()) && !row[nCoef]!.isZero()) kind = 'none';
  }
  const all = steps.flatMap((s) => s.ops);
  return {
    steps,
    rref: m,
    pivots,
    kind,
    maxDen,
    maxAbs,
    opCount: all.length,
    hasSwap: all.some((o) => o.t === 'swap'),
    hasScale: all.some((o) => o.t === 'scale'),
  };
}

/* -------------------------------------------------------------------------- */
/*  Construcción de matrices «de atrás hacia adelante»                          */
/* -------------------------------------------------------------------------- */

/** Aplica al azar `n` operaciones «F_i → F_i + k F_j» (k pequeño) a una matriz. */
export function scrambleAdds(rng: Rng, m: Mat, n: number): Mat {
  let out = m;
  const rows = m.length;
  for (let s = 0; s < n; s++) {
    const i = rng.int(0, rows - 1);
    let j = rng.int(0, rows - 1);
    if (j === i) j = (j + 1) % rows;
    const k = rng.pick([-2, -1, 1, 2]);
    out = applyOp(out, { t: 'add', i, j, k: Frac.of(k) });
  }
  return out;
}

/** ¿La matriz es «presentable»? Entradas enteras acotadas, sin filas nulas ni repetidas. */
export function presentable(m: Mat, nCoef: number, maxAbs: number): boolean {
  const seen = new Set<string>();
  for (const row of m) {
    if (row.some((v) => !v.isInt() || Math.abs(v.n) > maxAbs)) return false;
    if (row.slice(0, nCoef).every((v) => v.isZero())) return false;
    const key = row.map((v) => v.n).join(',');
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

export const toNums = (row: Frac[]): number[] => row.map((v) => v.toNumber());
