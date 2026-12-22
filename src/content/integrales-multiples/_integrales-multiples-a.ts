/**
 * Ayudas compartidas por los temas de integrales dobles: polinomios en dos variables,
 * integración iterada exacta sobre regiones con fronteras polinómicas y sus figuras.
 */
import { r, ex, fmt, graph, Frac, Poly } from '@/content/kit';
import type { GraphSpec } from '@/core/types';

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);
export type Var = 'x' | 'y';
export const other = (v: Var): Var => (v === 'x' ? 'y' : 'x');

/** Término c · x^i · y^j. */
export interface Term {
  c: Frac;
  i: number;
  j: number;
}

export const term = (c: number | Frac, i: number, j: number): Term => ({
  c: typeof c === 'number' ? Frac.of(c) : c,
  i,
  j,
});

const powT = (v: string, k: number): string => (k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`);
const powE = (v: string, k: number): string => (k === 0 ? '' : k === 1 ? v : `${v}^${k}`);

export const sumTex = (p: Term[]): string =>
  p.length === 0 ? '0' : fmt.terms(p.map((t) => [t.c, `${powT('x', t.i)}${powT('y', t.j)}`]));

export const sumEx = (p: Term[]): string =>
  p.length === 0 ? '0' : ex.terms(p.map((t) => [t.c, [powE('x', t.i), powE('y', t.j)].filter(Boolean).join('*')]));

/** Integrando listo para escribirse antes de un diferencial (con paréntesis si es suma). */
export const factorTex = (p: Term[]): string => {
  if (p.length > 1) return r`\left(${sumTex(p)}\right)`;
  const s = sumTex(p);
  return s === '1' ? '' : s;
};

/** Antiderivada respecto a `v` (la otra variable se trata como constante). */
export const anti = (p: Term[], v: Var): Term[] =>
  p.map((t) =>
    v === 'x' ? { c: t.c.div(t.i + 1), i: t.i + 1, j: t.j } : { c: t.c.div(t.j + 1), i: t.i, j: t.j + 1 },
  );

/**
 * Región: la variable exterior va de `a` a `b` (constantes) y la interior de `lo` a `hi`
 * (polinomios en la variable exterior).
 */
export interface Region {
  outer: Var;
  a: Frac;
  b: Frac;
  lo: Poly;
  hi: Poly;
}

export interface Iterated {
  /** Antiderivada interior, todavía sin evaluar. */
  F: Term[];
  /** Resultado de la integral interior (función de la variable exterior). */
  inner: Poly;
  /** Antiderivada exterior. */
  G: Poly;
  value: Frac;
}

/** Integral iterada exacta de `f` sobre la región. */
export function iterate(f: Term[], g: Region): Iterated {
  const v = other(g.outer);
  const F = anti(f, v);
  let inner = Poly.constant(0);
  for (const t of F) {
    const p = g.outer === 'x' ? t.i : t.j;
    const q = g.outer === 'x' ? t.j : t.i;
    const diff = g.hi.pow(q).sub(g.lo.pow(q));
    inner = inner.add(Poly.monomial(t.c, p).mul(diff));
  }
  const G = inner.integ();
  return { F, inner, G, value: G.eval(g.b).sub(G.eval(g.a)) };
}

/** Polinomio en LaTeX; escribe `2 - y` en vez de `-y + 2`. */
export const polyTex = (p: Poly, v: string): string =>
  p.degree === 1 && p.lead.sign() < 0 && p.coef(0).sign() > 0
    ? `${fmt.num(p.coef(0))} - ${fmt.coef(p.coef(1).abs(), v)}`
    : p.toLatex(v);

/** `\int_{a}^{b}\int_{lo}^{hi} f \,dy\,dx` */
export function iteratedTex(f: string, outer: Var, a: string, b: string, lo: string, hi: string): string {
  return r`\int_{${a}}^{${b}}\int_{${lo}}^{${hi}} ${f}\,d${other(outer)}\,d${outer}`;
}

export const regionTex = (f: Term[], g: Region): string =>
  iteratedTex(factorTex(f), g.outer, fmt.num(g.a), fmt.num(g.b), polyTex(g.lo, g.outer), polyTex(g.hi, g.outer));

/** `\left[F\right]_{y=lo}^{y=hi}` */
export const barTex = (F: string, v: string, lo: string, hi: string): string =>
  r`\left[${F}\right]_{${v}=${lo}}^{${v}=${hi}}`;

/** Oráculo de integral doble para una región. */
export const regionOracle = (f: string, g: Region) => ({
  kind: 'multi-integral' as const,
  f,
  vars: [other(g.outer), g.outer],
  limits: [
    [g.lo.toExpr(g.outer), g.hi.toExpr(g.outer)],
    [g.a.toExpr(), g.b.toExpr()],
  ] as [string, string][],
});

/** ¿Resultado presentable? */
export const nice = (v: Frac, maxDen = 60, maxNum = 3000): boolean =>
  !v.isZero() && v.d <= maxDen && Math.abs(v.n) <= maxNum;

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

const pad = (lo: number, hi: number): [number, number] => {
  const m = Math.max(0.5, (hi - lo) * 0.18);
  return [lo - m, hi + m];
};

/**
 * Figura de una región. Con exterior x se sombrea entre las dos curvas; con exterior y
 * se rellena con tiras horizontales.
 */
export function regionFigure(g: Region, alt: string): GraphSpec {
  const a = g.a.toNumber();
  const b = g.b.toNumber();
  let min = 0;
  let max = 0;
  for (let k = 0; k <= 60; k++) {
    const t = a + ((b - a) * k) / 60;
    min = Math.min(min, g.lo.evalNum(t));
    max = Math.max(max, g.hi.evalNum(t));
  }
  const along = pad(Math.min(0, a), Math.max(0, b));
  const across = pad(min, max);
  const lo = g.lo.toExpr('x');
  const hi = g.hi.toExpr('x');
  if (g.outer === 'x') {
    const ends = [a, b].flatMap((t) =>
      g.hi.evalNum(t) - g.lo.evalNum(t) > 1e-9
        ? [{ from: [t, g.lo.evalNum(t)] as [number, number], to: [t, g.hi.evalNum(t)] as [number, number], color: 'gris' as const }]
        : [],
    );
    return graph({
      x: along,
      y: across,
      areas: [{ expr: hi, expr2: lo, from: a, to: b, color: 'azul' }],
      fns: [
        { expr: lo, color: 'rojo', domain: [a, b] },
        { expr: hi, color: 'azul', domain: [a, b] },
      ],
      segments: ends,
      alt,
    });
  }
  const n = 18;
  const strips = Array.from({ length: n }, (_, k) => {
    const t = a + ((b - a) * (k + 0.5)) / n;
    return { from: [g.lo.evalNum(t), t] as [number, number], to: [g.hi.evalNum(t), t] as [number, number], color: 'azul' as const };
  });
  const ends = [a, b].flatMap((t) =>
    g.hi.evalNum(t) - g.lo.evalNum(t) > 1e-9
      ? [{ from: [g.lo.evalNum(t), t] as [number, number], to: [g.hi.evalNum(t), t] as [number, number], color: 'gris' as const }]
      : [],
  );
  return graph({
    x: across,
    y: along,
    parametric: [
      { x: g.lo.toExpr('t'), y: 't', t: [a, b], color: 'rojo' },
      { x: g.hi.toExpr('t'), y: 't', t: [a, b], color: 'azul' },
    ],
    segments: [...strips, ...ends],
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Catálogo de regiones                                                       */
/* -------------------------------------------------------------------------- */

export interface Shape extends Region {
  /** Fronteras de la región en LaTeX (ecuaciones), para enunciados descriptivos. */
  walls: string[];
}

/** Polinomio en la variable exterior. */
export const P = Poly.of;
export const mono = (c: number | Frac, k: number): Poly => Poly.monomial(c, k);

export function shape(outer: Var, a: number, b: number, lo: Poly, hi: Poly, walls: string[]): Shape {
  return { outer, a: fr(a), b: fr(b), lo, hi, walls };
}

/** `0 \le x \le 2, \; x^{2} \le y \le 2x` */
export const setTex = (g: Region): string => {
  const v = other(g.outer);
  return r`D = \{(x, y) : ${fmt.num(g.a)} \le ${g.outer} \le ${fmt.num(g.b)},\ ${polyTex(g.lo, g.outer)} \le ${v} \le ${polyTex(g.hi, g.outer)}\}`;
};
