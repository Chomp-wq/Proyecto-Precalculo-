/**
 * Auxiliares compartidos por los temas del paquete «analisis-funciones-a»:
 * puntos-criticos, extremos-absolutos, rolle-valor-medio, monotonia, primera-derivada y concavidad.
 *
 * Familias de funciones (todas con números amables):
 *  - Polinomios cúbicos y cuartos construidos «de atrás hacia adelante»: se eligen los números
 *    críticos y se integra f′ = lead·∏(x − rᵢ), de modo que f tiene coeficientes enteros.
 *  - Racional  f(x) = (x² − r₁r₂)/(x − a)  con a = (r₁ + r₂)/2, d = (r₂ − r₁)/2:
 *      f(x) = x + a + d²/(x − a),   f′(x) = (x − r₁)(x − r₂)/(x − a)²,   f″(x) = 2d²/(x − a)³,
 *      f(r₁) = 2r₁ y f(r₂) = 2r₂.
 * También viven aquí los tramos con signo (tablas de signos) y su formato de intervalos.
 */
import { Frac, Poly, ex, fmt, r, table } from '@/content/kit';
import type { Rng, TableSpec } from '@/core/types';

export type Num = number | Frac;
export const F = (n: Num): Frac => (n instanceof Frac ? n : Frac.of(n));

/* -------------------------------------------------------------------------- */
/*  Polinomios a partir de sus números críticos                                */
/* -------------------------------------------------------------------------- */

/** Polinomio con f′ = lead·∏(x − rᵢ) y término constante `d`; `null` si algún coeficiente no es entero. */
export function polyFromDeriv(roots: Num[], lead: Num, d: Num = 0): Poly | null {
  const p = Poly.fromRoots(roots, lead).integ().add(d);
  return p.coefs().every((c) => c.isInt()) ? p : null;
}

export interface PolyCase {
  /** f. */
  p: Poly;
  /** f′. */
  dp: Poly;
  /** Raíces (simples) de f′, de menor a mayor. */
  roots: number[];
  /** Coeficiente principal de f′. */
  lead: number;
}

const sortNum = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);

/** Cúbica con dos números críticos distintos. L1: pares simétricos o cercanos; L2 y L3: más variedad. */
export function randomCubic(rng: Rng, level: 1 | 2 | 3, opts: { sign?: 1 | -1; constant?: boolean } = {}): PolyCase {
  const L1: [number, number][] = [[-1, 1], [-2, 2], [-3, 3], [0, 2], [0, 4], [-2, 0], [-4, 0], [1, 3], [-1, 3], [-3, 1], [2, 4], [-3, -1]];
  for (let i = 0; i < 300; i++) {
    let p: number;
    let q: number;
    let a: number;
    if (level === 1) {
      [p, q] = rng.pick(L1);
      a = 1;
    } else {
      p = rng.int(-4, 4);
      q = rng.int(-4, 4);
      if (p === q || Math.abs(p - q) > 6) continue;
      a = rng.pick(level === 2 ? [1, 1, 2, -1, -2] : [1, 2, -1, -2, 3, -3]);
    }
    if (opts.sign !== undefined) a = Math.abs(a) * opts.sign;
    if (p > q) [p, q] = [q, p];
    const d = opts.constant === false ? 0 : rng.int(-5, 5);
    const poly = polyFromDeriv([p, q], 3 * a, d);
    if (!poly) continue;
    return { p: poly, dp: poly.deriv(), roots: [p, q], lead: 3 * a };
  }
  const poly = polyFromDeriv([-1, 1], 3, 0)!;
  return { p: poly, dp: poly.deriv(), roots: [-1, 1], lead: 3 };
}

/** Cuártica con tres números críticos distintos (f′ = 4a(x − p)(x − q)(x − s)). */
export function randomQuartic(rng: Rng, level: 1 | 2 | 3, opts: { sign?: 1 | -1 } = {}): PolyCase {
  for (let i = 0; i < 400; i++) {
    const rs = rng.distinctInts(3, -3, 3);
    const roots = sortNum(rs);
    if (roots[2] - roots[0] > 6) continue;
    let a = rng.pick(level === 3 ? [1, -1] : [1, 1, -1]);
    if (opts.sign !== undefined) a = opts.sign;
    let poly = polyFromDeriv(roots, 4 * a, rng.int(-4, 4));
    if (!poly && i > 150) {
      a *= 3;
      poly = polyFromDeriv(roots, 4 * a, rng.int(-4, 4));
    }
    if (!poly) continue;
    return { p: poly, dp: poly.deriv(), roots, lead: 4 * a };
  }
  const poly = polyFromDeriv([-2, 0, 2], 4, 0)!;
  return { p: poly, dp: poly.deriv(), roots: [-2, 0, 2], lead: 4 };
}

/** Producto `lead(x − r₁)(x − r₂)…` en LaTeX (raíz 0 → `x`). Un factor repetido se escribe con exponente. */
export function facLatex(lead: Num, roots: Num[]): string {
  const L = F(lead);
  const counts: [Frac, number][] = [];
  for (const rt of roots.map(F)) {
    const hit = counts.find(([v]) => v.equals(rt));
    if (hit) hit[1]++;
    else counts.push([rt, 1]);
  }
  // El factor `x` (raíz 0) va primero: 6x(x + 4) y no 6(x + 4)x.
  counts.sort((a, b) => (a[0].isZero() ? -1 : 0) - (b[0].isZero() ? -1 : 0));
  const body = counts
    .map(([v, m]) => {
      const base = v.isZero() ? 'x' : `\\left(${fmt.linear(1, v.neg(), 'x')}\\right)`;
      return m === 1 ? base : `${base}^{${m}}`;
    })
    .join('');
  if (L.equals(1)) return body;
  if (L.equals(-1)) return `-${body}`;
  return `${fmt.num(L)}${body}`;
}

/** Factor `(x − r)` suelto en LaTeX (`x` si r = 0). */
export const facOne = (rt: Num): string => (F(rt).isZero() ? 'x' : fmt.linear(1, F(rt).neg(), 'x'));

/** Ecuación `factor = 0` despejada: `x - 3 = 0 \Rightarrow x = 3`. */
export const solveFactor = (rt: Num): string => (F(rt).isZero() ? r`x = 0` : r`${fmt.linear(1, F(rt).neg(), 'x')} = 0 \;\Rightarrow\; x = ${fmt.num(F(rt))}`);

/* -------------------------------------------------------------------------- */
/*  Familia racional f(x) = (x² − r₁r₂)/(x − a)                                */
/* -------------------------------------------------------------------------- */

export interface RatCase {
  r1: number;
  r2: number;
  a: number;
  d: number;
  /** x² − r₁r₂ */
  num: Poly;
  /** x² − 2a·x + r₁r₂ (numerador de f′). */
  dnum: Poly;
}

export function ratCase(a: number, d: number): RatCase {
  const r1 = a - d;
  const r2 = a + d;
  return { r1, r2, a, d, num: Poly.of(1, 0, -r1 * r2), dnum: Poly.of(1, -2 * a, r1 * r2) };
}

export function randomRat(rng: Rng, level: 1 | 2 | 3): RatCase {
  if (level === 1) return ratCase(0, rng.int(1, 3));
  for (let i = 0; i < 100; i++) {
    const a = rng.int(-3, 3);
    const d = rng.int(1, level === 2 ? 2 : 3);
    if (level === 2 && a === 0) continue;
    return ratCase(a, d);
  }
  return ratCase(1, 1);
}

/** f(x) en LaTeX. */
export const ratTex = (c: RatCase): string => r`\frac{${c.num.toLatex('x')}}{${fmt.linear(1, -c.a, 'x')}}`;
/** f(x) en sintaxis del motor. */
export const ratEx = (c: RatCase): string => `(${c.num.toExpr()})/(${ex.linear(1, -c.a, 'x')})`;
/** f′(x) en sintaxis del motor. */
export const ratDEx = (c: RatCase): string => `(${c.dnum.toExpr()})/(${ex.linear(1, -c.a, 'x')})^2`;
/** f′(x) en LaTeX con el numerador desarrollado. */
export const ratDTex = (c: RatCase): string => r`\frac{${c.dnum.toLatex('x')}}{\left(${fmt.linear(1, -c.a, 'x')}\right)^{2}}`;
/** f′(t) exacta (t ≠ a). */
export const ratDAt = (c: RatCase, t: Frac): Frac => c.dnum.eval(t).div(t.sub(c.a).pow(2));

/* -------------------------------------------------------------------------- */
/*  Tramos con signo (tablas de signos)                                        */
/* -------------------------------------------------------------------------- */

export type Bound = Frac | '-inf' | 'inf';
export interface Piece {
  lo: Bound;
  hi: Bound;
  sign: 1 | -1;
}

/** Valor de prueba amable estrictamente dentro de (lo, hi): un entero (el más cercano a 0) o el punto medio. */
export function testPoint(lo: Bound, hi: Bound): Frac {
  const L = lo === '-inf' ? -Infinity : (lo as Frac).toNumber();
  const H = hi === 'inf' ? Infinity : (hi as Frac).toNumber();
  if (L === -Infinity && H === Infinity) return Frac.of(0);
  if (L === -Infinity) return Frac.of(Math.ceil(H) - 1);
  if (H === Infinity) return Frac.of(Math.floor(L) + 1);
  const first = Math.floor(L) + 1;
  const last = Math.ceil(H) - 1;
  if (first <= last) {
    if (first <= 0 && last >= 0) return Frac.of(0);
    return Frac.of(first > 0 ? first : last);
  }
  return (lo as Frac).add(hi as Frac).div(2);
}

/** Tramos que determinan los puntos de corte `breaks`; `signAt` da el signo (±) en un valor de prueba de cada tramo. */
export function buildPieces(breaks: Num[], signAt: (x: Frac) => number): Piece[] {
  const bs = breaks.map(F).sort((a, b) => a.cmp(b));
  const bounds: Bound[] = ['-inf', ...bs, 'inf'];
  const out: Piece[] = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const lo = bounds[i];
    const hi = bounds[i + 1];
    out.push({ lo, hi, sign: signAt(testPoint(lo, hi)) > 0 ? 1 : -1 });
  }
  return out;
}

export const pieceTex = (p: Piece): string => fmt.interval(p.lo, p.hi);
export const pieceEx = (p: Piece): string => ex.interval(p.lo, p.hi);
export const where = (ps: Piece[], sign: 1 | -1): Piece[] => ps.filter((p) => p.sign === sign);
export const unionTex = (ps: Piece[]): string => (ps.length ? fmt.union(...ps.map(pieceTex)) : r`\varnothing`);
export const unionEx = (ps: Piece[]): string => (ps.length ? ex.union(...ps.map(pieceEx)) : 'vacio');

/** Tabla de signos: un renglón por tramo con su valor de prueba. */
export function signTable(opts: {
  pieces: Piece[];
  /** Valor de la derivada (f′ o f″) en un punto. */
  fn: (x: Frac) => Frac;
  /** `f'` o `f''`. */
  symbol: string;
  /** Texto de lo que ocurre con f cuando el signo es +, y cuando es −. */
  pos: string;
  neg: string;
  /** Encabezado de la última columna. */
  last: string;
}): TableSpec {
  const rows = opts.pieces.map((p) => {
    const t = testPoint(p.lo, p.hi);
    return [`$${pieceTex(p)}$`, `$${opts.symbol}(${fmt.num(t)}) = ${fmt.num(opts.fn(t))}$`, p.sign > 0 ? '$+$' : '$-$', p.sign > 0 ? opts.pos : opts.neg];
  });
  return table({
    headers: [r`Intervalo`, r`Valor de prueba`, r`Signo de $${opts.symbol}$`, opts.last],
    rows,
    alt: `Tabla con un renglón por intervalo: el valor de prueba, el signo de la derivada y lo que hace la función en ese intervalo.`,
  });
}

/** Puntos de corte más a la izquierda y a la derecha, para dar margen a una ventana de gráfica. */
export const spanOf = (xs: number[], pad = 1.5): [number, number] => [Math.min(...xs) - pad, Math.max(...xs) + pad];
