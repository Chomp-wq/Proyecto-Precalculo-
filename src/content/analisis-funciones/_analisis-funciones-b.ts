/**
 * Utilidades compartidas por los temas del paquete «analisis-funciones-b»
 * (segunda derivada, gráficas de f′ y f″, L’Hôpital, formas indeterminadas y trazado de curvas).
 */
import { r, fmt, ex, Frac, Poly } from '@/content/kit';
import type { ColorName, Rng } from '@/core/types';

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);

/* -------------------------------------------------------------------------- */
/*  Polinomios factorizados                                                    */
/* -------------------------------------------------------------------------- */

/** Factor lineal (x − c) en LaTeX: `x`, `(x - 2)`, `(x + 3)`. */
export const linFactor = (c: number): string => (c === 0 ? 'x' : c > 0 ? `(x - ${c})` : `(x + ${-c})`);

/** Producto `k(x − r1)(x − r2)…` en LaTeX; las raíces repetidas se agrupan como potencia. */
export function factoredTex(k: Frac, roots: number[]): string {
  const groups: [number, number][] = [];
  for (const c of [...roots].sort((a, b) => a - b)) {
    const g = groups.find((q) => q[0] === c);
    if (g) g[1]++;
    else groups.push([c, 1]);
  }
  const body = groups.map(([c, m]) => (m === 1 ? linFactor(c) : `${linFactor(c)}^{${m}}`)).join('');
  if (k.equals(1)) return body;
  if (k.equals(-1)) return `-${body}`;
  return `${fmt.num(k)}${body}`;
}

/** Lista «x = a, x = b» en LaTeX. */
export const eqList = (xs: number[], v = 'x'): string => xs.map((c) => `${v} = ${c}`).join(r`,\ `);

/** Texto de una lista de números en LaTeX (para «en x = 1, 3 y 5»). */
export const numList = (xs: (number | Frac)[]): string => fmt.list(xs.map((c) => fmt.num(c)));

/** «$x = a$, $x = b$ y $x = c$» como texto enriquecido (la «y» queda fuera de la fórmula). */
export const atX = (xs: (number | Frac)[], v = 'x'): string => fmt.list(xs.map((c) => `$${v} = ${fmt.num(c)}$`));

/** Fracción con signo delante: −16 sobre x³ → «-\frac{16}{x^{3}}». */
export const signedFrac = (n: number, den: string): string => r`${n < 0 ? '-' : ''}\frac{${Math.abs(n)}}{${den}}`;

/** Potencia de e en LaTeX sin exponentes triviales: e^{0} → 1, e^{1} → e. */
export const eTex = (c: number): string => (c === 0 ? '1' : c === 1 ? 'e' : `e^{${c}}`);

/* -------------------------------------------------------------------------- */
/*  Regiones de signo                                                          */
/* -------------------------------------------------------------------------- */

export interface Region {
  lo: number | '-inf';
  hi: number | 'inf';
  sign: 1 | -1;
}

/**
 * Regiones (de izquierda a derecha) en que queda dividida la recta por las raíces SIMPLES `roots`
 * (ordenadas) de un polinomio cuyo coeficiente principal tiene el signo `lead`.
 */
export function regions(roots: number[], lead: 1 | -1): Region[] {
  const n = roots.length;
  return Array.from({ length: n + 1 }, (_, i) => ({
    lo: i === 0 ? ('-inf' as const) : roots[i - 1],
    hi: i === n ? ('inf' as const) : roots[i],
    sign: ((n - i) % 2 === 0 ? lead : -lead) as 1 | -1,
  }));
}

export const regEx = (g: Region): string => ex.interval(g.lo, g.hi);
export const regTex = (g: Region): string => fmt.interval(g.lo, g.hi);
export const unionEx = (gs: Region[]): string => (gs.length ? gs.map(regEx).join(' U ') : 'vacio');
export const unionTex = (gs: Region[]): string => (gs.length ? gs.map(regTex).join(r` \cup `) : r`\varnothing`);

/**
 * Expresión con el MISMO signo que `p` pero acotada en los extremos (se divide entre una potencia de
 * √(1 + x²) elevada al grado): el oráculo `sign` descarta valores mayores que 1e12 y fallaría con polinomios de grado ≥ 3.
 */
export const signExpr = (p: Poly): string =>
  p.degree >= 3 ? `(${p.toExpr('x')})/sqrt(1 + x^2)^${p.degree}` : p.toExpr('x');

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

/** Altura simétrica [−Y, Y] que contiene las gráficas de `polys` en la ventana x. */
export function yWindow(polys: Poly[], x: [number, number], pad = 1.12, min = 3): [number, number] {
  let m = 0;
  for (const p of polys) {
    for (let i = 0; i <= 80; i++) m = Math.max(m, Math.abs(p.evalNum(x[0] + ((x[1] - x[0]) * i) / 80)));
  }
  const Y = Math.max(min, Math.ceil(m * pad));
  return [-Y, Y];
}

const LEADS = [fr(1), fr(1, 2), fr(1, 3), fr(1, 4), fr(1, 6), fr(1, 8), fr(1, 10), fr(2), fr(3), fr(1, 12), fr(1, 16), fr(1, 24), fr(1, 32), fr(1, 48), fr(1, 64), fr(1, 96)];

/** ¿Con el coeficiente `k` se distinguen a simple vista todas las jorobas `h`? */
const readable = (h: number[], k: Frac): boolean =>
  Math.min(...h) * k.toNumber() >= 0.8 && Math.min(...h) * k.toNumber() <= 3.2 && Math.max(...h) * k.toNumber() <= 9;

/** ¿Hay un coeficiente con el que se lea el signo entre todas las raíces vecinas? (1 y 2 solas quedan demasiado juntas.) */
export function legibleRoots(roots: number[]): boolean {
  const h = humps(Poly.fromRoots(roots, 1), roots);
  return h.length === 0 || LEADS.some((k) => readable(h, k));
}

/** Altura máxima de |p| entre cada par de raíces vecinas distintas. */
export function humps(p: Poly, roots: number[]): number[] {
  const rs = [...new Set(roots)].sort((a, b) => a - b);
  return rs.slice(1).map((b, i) => {
    const a = rs[i]!;
    let m = 0;
    for (let t = 1; t < 40; t++) m = Math.max(m, Math.abs(p.evalNum(a + ((b - a) * t) / 40)));
    return m;
  });
}

/**
 * Coeficiente principal ±k para que el polinomio con raíces `roots` se vea bien en la ventana
 * (altura máxima entre `lo` y `hi`).
 */
export function fitLead(rng: Rng, roots: number[], x: [number, number] = [-4, 4], lo = 3, hi = 9): Frac {
  const base = Poly.fromRoots(roots, 1);
  const h = humps(base, roots);
  let m = 0;
  for (let i = 0; i <= 80; i++) m = Math.max(m, Math.abs(base.evalNum(x[0] + ((x[1] - x[0]) * i) / 80)));
  const cands = rng.shuffle([...LEADS]);
  if (h.length) {
    // Con dos o más raíces manda la joroba más baja: el signo entre raíces vecinas debe leerse a simple vista.
    const ok = cands.find((k) => readable(h, k));
    if (ok) return ok.mul(rng.sign());
  }
  let best = cands[0];
  let bestGap = Infinity;
  for (const k of cands) {
    const v = m * k.toNumber();
    if (v >= lo && v <= hi) return k.mul(rng.sign());
    const gap = v < lo ? lo - v : v - hi;
    if (gap < bestGap) {
      best = k;
      bestGap = gap;
    }
  }
  return best.mul(rng.sign());
}

const COLOR_ADJ: Record<string, string> = { azul: 'azul', naranja: 'naranja', verde: 'verde', rojo: 'roja', morado: 'morada' };

/** Describe en palabras cómo sube y baja un polinomio en la ventana x (para el texto alternativo). */
export function trendAlt(p: Poly, color: ColorName, x: [number, number], what = 'Curva'): string {
  const d = p.deriv();
  const segs: string[] = [];
  for (let t = x[0]; t <= x[1] + 1e-9; t += 0.05) {
    const v = d.evalNum(t);
    if (Math.abs(v) < 1e-9) continue;
    const s = v > 0 ? 'sube' : 'baja';
    if (segs[segs.length - 1] !== s) segs.push(s);
  }
  const body = segs.length === 0 ? 'es horizontal' : segs.length === 1 ? `siempre ${segs[0]}` : `${segs[0]}, luego ${segs.slice(1).join(' y luego ')}`;
  return `${what} ${COLOR_ADJ[color] ?? color} que, de izquierda a derecha, ${body}.`;
}
