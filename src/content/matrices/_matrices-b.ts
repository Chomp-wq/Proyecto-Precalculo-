/**
 * Utilidades compartidas por los temas del paquete `matrices-b`
 * (determinantes, inversa, cramer). Los archivos que empiezan con `_` no cuentan como temas.
 */
import { r, fmt, Frac } from '@/content/kit';

/** Matriz con entradas racionales exactas. */
export type FM = Frac[][];
/** Entrada para mostrar: número, fracción o texto LaTeX (p. ej. `k`). */
export type Cell = number | Frac | string;

export const toF = (rows: number[][]): FM => rows.map((row) => row.map((v) => Frac.of(v)));

export function cell(v: Cell): string {
  return typeof v === 'string' ? v : fmt.num(v);
}

/** Matriz entre paréntesis. */
export function pm(rows: Cell[][]): string {
  const body = rows.map((row) => row.map(cell).join(' & ')).join(r` \\ `);
  return r`\begin{pmatrix} ${body} \end{pmatrix}`;
}

/** Determinante: matriz entre barras verticales. */
export function vm(rows: Cell[][]): string {
  const body = rows.map((row) => row.map(cell).join(' & ')).join(r` \\ `);
  return r`\begin{vmatrix} ${body} \end{vmatrix}`;
}

/** Matriz aumentada de coeficientes y constantes (para sistemas). */
export function sysTex(lines: string[]): string {
  return r`\begin{cases} ${lines.join(r` \\ `)} \end{cases}`;
}

/** Ecuación lineal `a x + b y + … = c`. */
export function eqLine(coefs: (number | Frac)[], vars: string[], rhs: number | Frac): string {
  return `${fmt.terms(coefs.map((c, i) => [c, vars[i]!] as [number | Frac, string]))} = ${fmt.num(rhs)}`;
}

/* -------------------------------------------------------------------------- */
/*  Álgebra de matrices exacta                                                 */
/* -------------------------------------------------------------------------- */

/** Signo del cofactor en la posición (i, j) (base 0). */
export const sgn = (i: number, j: number): 1 | -1 => ((i + j) % 2 === 0 ? 1 : -1);

/** Matriz sin la fila i ni la columna j. */
export function minorF(m: FM, i: number, j: number): FM {
  return m.filter((_, a) => a !== i).map((row) => row.filter((_, b) => b !== j));
}

/** Determinante por cofactores a lo largo de la primera fila (cualquier tamaño). */
export function detF(m: FM): Frac {
  const n = m.length;
  if (n === 1) return m[0]![0]!;
  if (n === 2) return m[0]![0]!.mul(m[1]![1]!).sub(m[0]![1]!.mul(m[1]![0]!));
  let total = Frac.of(0);
  for (let j = 0; j < n; j++) {
    const a = m[0]![j]!;
    if (a.isZero()) continue;
    total = total.add(a.mul(detF(minorF(m, 0, j))).mul(sgn(0, j)));
  }
  return total;
}

/** Cofactor C_ij = (-1)^(i+j) M_ij. */
export const cofF = (m: FM, i: number, j: number): Frac => detF(minorF(m, i, j)).mul(sgn(i, j));

export const cofMatrix = (m: FM): FM => m.map((row, i) => row.map((_, j) => cofF(m, i, j)));

export const transpose = (m: FM): FM => m[0]!.map((_, j) => m.map((row) => row[j]!));

export const scaleM = (m: FM, k: Frac | number): FM => m.map((row) => row.map((v) => v.mul(k)));

export function mulM(a: FM, b: FM): FM {
  return a.map((row) => b[0]!.map((_, j) => row.reduce((acc, v, k) => acc.add(v.mul(b[k]![j]!)), Frac.of(0))));
}

/** Inversa por la adjunta; `null` si el determinante es 0. */
export function inverseF(m: FM): FM | null {
  const d = detF(m);
  if (d.isZero()) return null;
  return transpose(cofMatrix(m)).map((row) => row.map((v) => v.div(d)));
}

/** Matriz de enteros (números). */
export const nums = (m: FM): number[][] => m.map((row) => row.map((v) => v.toNumber()));

/* -------------------------------------------------------------------------- */
/*  Expresiones del motor (para oráculos)                                      */
/* -------------------------------------------------------------------------- */

const eng = (v: Cell): string => (typeof v === 'string' ? `(${v})` : `(${v instanceof Frac ? v.toExpr() : v})`);

/** Determinante 2×2 o 3×3 en sintaxis del motor (regla de Sarrus, independiente de `detF`). */
export function detExpr(m: Cell[][]): string {
  const g = (i: number, j: number): string => eng(m[i]![j]!);
  if (m.length === 2) return `${g(0, 0)}*${g(1, 1)} - ${g(0, 1)}*${g(1, 0)}`;
  return [
    `${g(0, 0)}*${g(1, 1)}*${g(2, 2)}`,
    `${g(0, 1)}*${g(1, 2)}*${g(2, 0)}`,
    `${g(0, 2)}*${g(1, 0)}*${g(2, 1)}`,
    `-${g(0, 2)}*${g(1, 1)}*${g(2, 0)}`,
    `-${g(0, 0)}*${g(1, 2)}*${g(2, 1)}`,
    `-${g(0, 1)}*${g(1, 0)}*${g(2, 2)}`,
  ].join(' + ');
}

/* -------------------------------------------------------------------------- */
/*  Texto                                                                      */
/* -------------------------------------------------------------------------- */

/** Un sumando con signo: el coeficiente se absorbe en `neg` y en el cuerpo. */
export function term(coef: Frac | number, body: string): { neg: boolean; body: string } {
  const c = coef instanceof Frac ? coef : Frac.of(coef);
  const a = c.abs();
  return { neg: c.sign() < 0, body: a.equals(1) ? body : `${fmt.num(a)} \\cdot ${body}` };
}

/** Une sumandos: `a - b + c`, con el signo del primero pegado. */
export function joinTerms(parts: { neg: boolean; body: string }[]): string {
  return parts.map((p, i) => (i === 0 ? (p.neg ? '-' : '') + p.body : (p.neg ? ' - ' : ' + ') + p.body)).join('');
}

/** `p \cdot s - q \cdot t` para una matriz 2×2 (con paréntesis en los negativos). */
export function det2Tex(m: FM): string {
  const [[a, b], [c, d]] = m as [[Frac, Frac], [Frac, Frac]];
  return `${fmt.paren(a)} \\cdot ${fmt.paren(d)} - ${fmt.paren(b)} \\cdot ${fmt.paren(c)}`;
}

export type Line = { kind: 'row' | 'col'; idx: number };

export interface LineEntry {
  i: number;
  j: number;
  a: Frac;
  /** Signo del cofactor en esta posición. */
  s: 1 | -1;
  minor: FM;
  minorVal: Frac;
  /** Coeficiente que acompaña al menor: s · a. */
  coef: Frac;
}

/** Entradas de una fila o columna de una matriz 3×3 con sus menores. */
export function lineEntries(m: FM, line: Line): LineEntry[] {
  return [0, 1, 2].map((t) => {
    const i = line.kind === 'row' ? line.idx : t;
    const j = line.kind === 'row' ? t : line.idx;
    const a = m[i]![j]!;
    const s = sgn(i, j);
    const minor = minorF(m, i, j);
    return { i, j, a, s, minor, minorVal: detF(minor), coef: a.mul(s) };
  });
}

/** «fila 2» o «columna 3». */
export const lineName = (l: Line): string => `${l.kind === 'row' ? 'fila' : 'columna'} ${l.idx + 1}`;

/**
 * Determinante 3×3 desarrollado por una línea, en dos renglones de LaTeX:
 * con los menores como 2×2 y con sus valores. Omite los términos con entrada 0.
 */
export function expansionTex(m: FM, line: Line): { withMinors: string; withValues: string; total: Frac } {
  const es = lineEntries(m, line).filter((e) => !e.a.isZero());
  const withMinors = joinTerms(es.map((e) => term(e.coef, vm(e.minor.map((row) => row)))));
  const withValues = joinTerms(es.map((e) => term(e.coef, fmt.paren(e.minorVal))));
  return { withMinors, withValues, total: es.reduce((acc, e) => acc.add(e.coef.mul(e.minorVal)), Frac.of(0)) };
}

/** Desarrollo numérico por la primera fila con menores como productos cruzados. */
export function expandRow1Tex(m: FM): string {
  const es = lineEntries(m, { kind: 'row', idx: 0 }).filter((e) => !e.a.isZero());
  const parts = es.map((e) => term(e.coef, `\\left(${det2Tex(e.minor)}\\right)`));
  return joinTerms(parts);
}

/** Descripción de una entrada: `a_{23}`. */
export const sub = (i: number, j: number, base = 'a'): string => `${base}_{${i + 1}${j + 1}}`;
