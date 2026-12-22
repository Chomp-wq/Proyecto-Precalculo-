/**
 * Ayudas compartidas por los temas de `aplicaciones-integral` (paquete B):
 * regiones planas entre curvas (polinomios), su figura y su descripción en el enunciado.
 */
import { r, fmt, graph, Frac, Poly } from '@/content/kit';
import type { GraphSpec, Rng } from '@/core/types';

export type Num = number | Frac;

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);

/** Integral definida exacta de un polinomio en [a, b]. */
export function defInt(p: Poly, a: Num, b: Num): Frac {
  const F = p.integ();
  return F.eval(b).sub(F.eval(a));
}

/** Polinomio entre paréntesis, en sintaxis del motor. */
export const pe = (p: Poly, v = 'x'): string => `(${p.toExpr(v)})`;

/** Polinomio en LaTeX, envuelto en `\left( \right)` si es una suma o resta. */
export function bodyTex(p: Poly, v = 'x'): string {
  const t = p.toLatex(v);
  const multi = /[+-]/.test(t.replace(/^-/, ''));
  return multi ? r`\left( ${t} \right)` : t;
}

/** `\left[ F \right]_a^b`. */
export function bracketTex(F: string, a: Num | string, b: Num | string): string {
  const l = (z: Num | string): string => (typeof z === 'string' ? z : fmt.num(z));
  return r`\left[ ${F} \right]_{${l(a)}}^{${l(b)}}`;
}

/** Ventana [lo, hi] (enteros) que contiene los valores dados, con holgura. */
export function windowOf(vals: number[], includeZero = true): [number, number] {
  let lo = includeZero ? 0 : Infinity;
  let hi = includeZero ? 0 : -Infinity;
  for (const v of vals) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const pad = Math.max(1, Math.round(0.12 * (hi - lo)));
  return [Math.floor(lo - pad), Math.ceil(hi + pad)];
}

function sample(p: Poly, a: number, b: number, n = 120): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(p.evalNum(a + ((b - a) * i) / n));
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Regiones                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Región `g(s) ≤ t ≤ f(s)` para `a ≤ s ≤ b` (s = x o y según la orientación).
 *  - 'lineas': la curva f, el eje (g = 0) y las rectas s = a, s = b.
 *  - 'raices': la curva f y el eje; los límites son las raíces de f.
 *  - 'curvas': dos curvas que se cortan en s = a y s = b.
 */
export type RegionKind = 'lineas' | 'raices' | 'curvas';

export interface Region {
  kind: RegionKind;
  f: Poly;
  g: Poly;
  a: number;
  b: number;
}

const ZERO = Poly.constant(0);

/** Parábola s² y su cuerda: f − g = λ (s − a)(b − s). */
export function chordRegion(a: number, b: number, lam: Frac = fr(1)): Region {
  return { kind: 'curvas', f: Poly.of(a + b, -a * b).scale(lam), g: Poly.of(1, 0, 0).scale(lam), a, b };
}

/** Parábola invertida y recta horizontal: f − g = (s − a)(b − s). */
export function capRegion(a: number, b: number): Region {
  return { kind: 'curvas', f: Poly.of(-1, a + b, 0), g: Poly.constant(a * b), a, b };
}

/** Curva que corta al eje en a y b: f = λ (s − a)(b − s). */
export function rootsRegion(a: number, b: number, lam: Frac = fr(1)): Region {
  return { kind: 'raices', f: Poly.fromRoots([a, b], lam.neg()), g: ZERO, a, b };
}

/** Curva f sobre el eje entre las rectas s = a y s = b. */
export function linesRegion(f: Poly, a: number, b: number): Region {
  return { kind: 'lineas', f, g: ZERO, a, b };
}

/** ¿Es una región válida (f ≥ g, no degenerada, extremos a ≥ minA)? */
export function validRegion(reg: Region, minA: number): boolean {
  if (reg.a < minA || reg.b <= reg.a) return false;
  const d = reg.f.sub(reg.g);
  const vals = sample(d, reg.a, reg.b);
  if (Math.min(...vals) < -1e-9) return false;
  return Math.max(...vals) > 0.5;
}

/**
 * Región al azar según el nivel (para cascarones y bases de secciones).
 * `minA` es el menor extremo izquierdo permitido (0 para girar alrededor del eje y).
 */
export function randomRegion(rng: Rng, level: 1 | 2 | 3, minA = 0): Region {
  for (let i = 0; i < 300; i++) {
    let reg: Region;
    if (level === 1) {
      if (rng.bool(0.6)) {
        const k = rng.pick([1, 2]);
        reg = linesRegion(Poly.monomial(rng.int(1, 3), k), 0, rng.int(1, 3));
      } else {
        reg = chordRegion(0, rng.int(2, 4));
      }
    } else if (level === 2) {
      const t = rng.int(0, 2);
      const a = rng.int(Math.max(minA, 0), 2);
      const b = a + rng.int(1, 3);
      if (t === 0) {
        const f = Poly.of(rng.pick([-1, 1, 1, 2]), rng.int(-4, 4), rng.int(1, 6));
        reg = linesRegion(f, a, b);
      } else if (t === 1) {
        reg = rootsRegion(a, a + rng.int(2, 4));
      } else {
        reg = chordRegion(a, b);
      }
    } else {
      const t = rng.int(0, 3);
      const a = rng.int(Math.max(minA, 0), 2);
      const b = a + rng.int(1, 3);
      if (t === 0) reg = chordRegion(a, b, rng.pick([fr(2), fr(1, 2), fr(3)]));
      else if (t === 1) reg = a >= 1 ? capRegion(a, b) : chordRegion(a, b, fr(2));
      else if (t === 2) reg = rootsRegion(a, a + rng.int(2, 4), rng.pick([fr(2), fr(1, 2)]));
      else {
        const f = Poly.of(rng.pick([1, 2]), rng.int(-3, 0), rng.int(-2, 2), rng.int(1, 5));
        reg = linesRegion(f, a, Math.min(b, a + 2));
      }
    }
    if (validRegion(reg, minA)) return reg;
  }
  return chordRegion(0, 2);
}

/* -------------------------------------------------------------------------- */
/*  Texto y figura                                                             */
/* -------------------------------------------------------------------------- */

export type Dir = 'x' | 'y';

/** «la curva … y el eje …» para el enunciado (LaTeX en línea ya con `$`). */
export function regionPhrase(reg: Region, v: Dir): string {
  const w = v === 'x' ? 'y' : 'x';
  const F = reg.f.toLatex(v);
  const G = reg.g.toLatex(v);
  switch (reg.kind) {
    case 'lineas':
      return r`la curva $${w} = ${F}$, el eje $${v}$ y las rectas $${v} = ${reg.a}$ y $${v} = ${reg.b}$`;
    case 'raices':
      return r`la curva $${w} = ${F}$ y el eje $${v}$`;
    default:
      return r`las curvas $${w} = ${F}$ y $${w} = ${G}$`;
  }
}

export interface FigOpts {
  /** Recta del eje de giro (x = c si v = 'x'; y = c si v = 'y'). */
  axisAt?: number;
  axisLabel?: string;
  /** Segmento de una sección o franja en s = slice. */
  slice?: number;
  sliceLabel?: string;
  alt: string;
}

/** Figura de la región; para v = 'y' la región se sombrea con trazos horizontales. */
export function regionFigure(reg: Region, v: Dir, o: FigOpts): GraphSpec {
  const { f, g, a, b } = reg;
  const hasG = reg.kind === 'curvas';
  const ax = o.axisAt;
  const sLo = Math.min(a, 0, ax ?? 0) - 1;
  const sHi = Math.max(b, ax ?? b) + 1;
  const tVals = [...sample(f, a, b), ...sample(g, a, b)];
  const [tLo, tHi] = windowOf(tVals);
  if (v === 'x') {
    return graph({
      x: [sLo, sHi],
      y: [tLo, tHi],
      fns: [
        { expr: f.toExpr('x'), color: 'azul', domain: [a, b] },
        ...(hasG ? [{ expr: g.toExpr('x'), color: 'verde' as const, domain: [a, b] as [number, number] }] : []),
      ],
      areas: [{ expr: f.toExpr('x'), expr2: g.toExpr('x'), from: a, to: b, color: 'azul' }],
      vlines: [
        ...(reg.kind === 'lineas' ? [{ at: a, dashed: true }, { at: b, dashed: true }] : []),
        ...(ax !== undefined ? [{ at: ax, color: 'rojo' as const, label: o.axisLabel }] : []),
      ],
      segments:
        o.slice !== undefined
          ? [{ from: [o.slice, g.evalNum(o.slice)] as [number, number], to: [o.slice, f.evalNum(o.slice)] as [number, number], color: 'naranja' as const, label: o.sliceLabel }]
          : [],
      alt: o.alt,
    });
  }
  // v = 'y': x = f(y), región entre x = g(y) y x = f(y), a ≤ y ≤ b.
  const N = 16;
  const hatch = Array.from({ length: N }, (_, i) => {
    const y = a + ((b - a) * (i + 0.5)) / N;
    return { from: [g.evalNum(y), y] as [number, number], to: [f.evalNum(y), y] as [number, number], color: 'azul' as const };
  });
  return graph({
    x: [tLo, tHi],
    y: [sLo, sHi],
    parametric: [
      { x: f.toExpr('t'), y: 't', t: [a, b], color: 'azul' },
      ...(hasG ? [{ x: g.toExpr('t'), y: 't', t: [a, b] as [number, number], color: 'verde' as const }] : []),
    ],
    segments: [
      ...hatch,
      ...(o.slice !== undefined
        ? [{ from: [g.evalNum(o.slice), o.slice] as [number, number], to: [f.evalNum(o.slice), o.slice] as [number, number], color: 'naranja' as const, label: o.sliceLabel }]
        : []),
    ],
    hlines: [
      ...(reg.kind === 'lineas' ? [{ at: a, dashed: true }, { at: b, dashed: true }] : []),
      ...(ax !== undefined ? [{ at: ax, color: 'rojo' as const, label: o.axisLabel }] : []),
    ],
    alt: o.alt,
  });
}
