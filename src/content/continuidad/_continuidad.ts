/**
 * Utilidades compartidas por los temas de la unidad «Continuidad».
 * (Los archivos que empiezan con «_» no cuentan como temas.)
 */
import { r, fmt, ex, Frac, Poly } from '@/content/kit';
import type { Rng } from '@/core/types';

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);

/** Sistema `\begin{cases} … \end{cases}`: cada fila es [expresión LaTeX, condición LaTeX o `null` para «x = a» ya escrita]. */
export function casesTex(rows: [expr: string, cond: string][]): string {
  return r`\begin{cases} ${rows.map(([e, c]) => r`${e} & \text{si } ${c}`).join(r` \\ `)} \end{cases}`;
}

/** `x \to a`, `x \to a^{-}` o `x \to a^{+}` (con paréntesis si a es negativo y hay lado). */
export function toTex(a: number | string, side?: '-' | '+'): string {
  if (!side) return `${a}`;
  const base = typeof a === 'number' ? fmt.paren(a) : a;
  return r`${base}^{${side}}`;
}

/** `\lim_{x \to a} cuerpo` en modo destacado. */
export function limTex(a: number | string, body: string, side?: '-' | '+'): string {
  return r`\lim_{x \to ${toTex(a, side)}} ${body}`;
}

/** Evaluación de un polinomio en `a` mostrando la sustitución: `3(-2)^{2} - (-2) + 5`. */
export function substTex(p: Poly, a: number): string {
  const items: [number | Frac, string][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    const A = a === 0 ? '(0)' : fmt.paren(a);
    const body = k === 0 ? '' : k === 1 ? A : `${A}^{${k}}`;
    items.push([c, body]);
  }
  if (items.length === 0) return '0';
  // Sustituir en x^1 deja el número solo: `3 \cdot 2`; fmt.terms se encarga del signo.
  return fmt.terms(items);
}

/** Polinomio de grado 1 o 2 con coeficientes enteros pequeños (término principal no nulo). */
export function randPoly(rng: Rng, deg: 1 | 2, opts: { lead?: number[]; mid?: number; cst?: number } = {}): Poly {
  const lead = rng.pick(opts.lead ?? (deg === 1 ? [1, 2, 3, -1, -2] : [1, -1, 2]));
  const cst = rng.int(-(opts.cst ?? 5), opts.cst ?? 5);
  if (deg === 1) return Poly.of(lead, cst);
  const mid = rng.int(-(opts.mid ?? 3), opts.mid ?? 3);
  return Poly.of(lead, mid, cst);
}

/** Desplaza `p` hacia arriba o abajo para que valga `value` en `a`. */
export function through(p: Poly, a: number, value: number | Frac): Poly {
  return p.add(Poly.constant(Frac.from(value).sub(p.eval(a))));
}

/** Lista de Frac a número entero (se asume que ya es entero). */
export const int = (f: Frac): number => f.toNumber();

/**
 * Expresión del motor que vale `left` para x < a y `right` para x > a (para oráculos de límite).
 * En x = a no está definida.
 */
export function pwExpr(left: string, right: string, a: number | string, v = 'x'): string {
  return `(${left}) + ((${right}) - (${left}))*(1 + (${v} - (${a}))/abs(${v} - (${a})))/2`;
}

/** Cadena `(-2)` o `2` para usar dentro del motor. */
export const px = (a: number | string): string => (typeof a === 'number' && a < 0 ? `(${a})` : `${a}`);

/** Factor `(x - a)` bien escrito: `x`, `(x - 2)` o `(x + 3)`. */
export function factorTex(a: number, v = 'x'): string {
  return a === 0 ? v : `(${v} ${fmt.signed(-a)})`;
}

export type Shape = 'line' | 'parabola';

/** Pendientes agradables para los trozos de las gráficas. */
export const SLOPES: Frac[] = [fr(-1), fr(-1, 2), fr(1, 2), fr(1)];

/** Expresión del motor de un trozo que vale `base` en `a`: recta o parábola suave. */
export function pieceExpr(base: number, m: Frac, shape: Shape, a: number): string {
  return shape === 'line'
    ? `${base} + (${m.toExpr()})*(x - ${px(a)})`
    : `${base} + (${m.div(3).toExpr()})*(x - ${px(a)})^2`;
}

/** Valor del trozo a distancia horizontal `d` de `a`. */
export function pieceVal(base: number, m: Frac, shape: Shape, d: number): number {
  return shape === 'line' ? base + m.toNumber() * d : base + (m.toNumber() / 3) * d * d;
}

/** `sustitución = valor`, sin repetir cuando la sustitución ya es el valor (p. ej. `2 = 2`). */
export function evalChain(p: Poly, a: number): string {
  const sub = substTex(p, a);
  const val = fmt.num(p.eval(a));
  return sub === val ? val : `${sub} = ${val}`;
}

const val = (x: number | Frac): number => (x instanceof Frac ? x.toNumber() : x);

/** Intervalos de R sin los puntos dados (ordenados): `(-inf, 1) U (1, 4) U (4, inf)`; `R` si no hay ninguno. */
export function exclUnion(points: (number | Frac)[]): string {
  const ps = [...points].sort((x, y) => val(x) - val(y));
  if (ps.length === 0) return 'R';
  const parts: string[] = [ex.interval('-inf', ps[0])];
  for (let i = 0; i + 1 < ps.length; i++) parts.push(ex.interval(ps[i], ps[i + 1]));
  parts.push(ex.interval(ps[ps.length - 1], 'inf'));
  return ex.union(...parts);
}

/** Lo mismo en LaTeX para mostrar. */
export function exclUnionTex(points: (number | Frac)[]): string {
  const ps = [...points].sort((x, y) => val(x) - val(y));
  if (ps.length === 0) return r`\R`;
  const parts: string[] = [fmt.interval('-inf', ps[0])];
  for (let i = 0; i + 1 < ps.length; i++) parts.push(fmt.interval(ps[i], ps[i + 1]));
  parts.push(fmt.interval(ps[ps.length - 1], 'inf'));
  return fmt.union(...parts);
}

/* -------------------------------------------------------------------------- */
/*  Trozos con una constante desconocida (tema «parámetros»)                   */
/* -------------------------------------------------------------------------- */

export type KKind = 'kx' | 'kx2' | 'x2kx' | 'kfac';

export interface KForm {
  /** Coeficiente de la constante al evaluar en x = a, y resto. El trozo vale A·k + B en x = a. */
  A: Frac;
  B: Frac;
  /** LaTeX del trozo; `sub` = true escribe el número `a` entre paréntesis en lugar de x. */
  latex(sub: boolean): string;
  /** Sintaxis del motor del trozo evaluado en x = a. */
  exprAt(): string;
}

/** Trozo con la constante `v` (por omisión `k`) en el punto `a`, con constante libre `c`. */
export function kForm(kind: KKind, a: number, c: number, v = 'k'): KForm {
  const X = (sub: boolean): string => (sub ? `(${a})` : 'x');
  const aE = `(${a})`;
  switch (kind) {
    case 'kx':
      return {
        A: fr(a),
        B: fr(c),
        latex: (sub) => fmt.terms([[1, `${v}${X(sub)}`], [c, '']]),
        exprAt: () => `${v}*${aE} + (${c})`,
      };
    case 'kx2':
      return {
        A: fr(a * a),
        B: fr(c),
        latex: (sub) => fmt.terms([[1, `${v}${X(sub)}^{2}`], [c, '']]),
        exprAt: () => `${v}*${aE}^2 + (${c})`,
      };
    case 'x2kx':
      return {
        A: fr(a),
        B: fr(a * a + c),
        latex: (sub) => fmt.terms([[1, `${X(sub)}^{2}`], [1, `${v}${X(sub)}`], [c, '']]),
        exprAt: () => `${aE}^2 + ${v}*${aE} + (${c})`,
      };
    default:
      return {
        A: fr(a + c),
        B: fr(0),
        latex: (sub) => r`${v}\left(${fmt.terms([[1, sub ? `${a}` : 'x'], [c, '']])}\right)`,
        exprAt: () => `${v}*(${a} + (${c}))`,
      };
  }
}
