/**
 * Utilidades compartidas por los temas del paquete `polares-parametricas-a`:
 * valores exactos de coseno y seno de ángulos especiales (como c·√s), formato de ángulos
 * y de números complejos, y la cuadrícula polar para las figuras.
 */
import { Frac, fmt, ex, simplifySqrt, ans } from '@/content/kit';
import type { GraphSpec } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Números de la forma c·√s                                                   */
/* -------------------------------------------------------------------------- */

export interface Rad {
  c: Frac;
  s: number;
}

export const rad = (c: number | Frac, s = 1): Rad => ({ c: c instanceof Frac ? c : Frac.of(c), s });

export const isZeroRad = (v: Rad): boolean => v.c.isZero();

/** LaTeX de c·√s: `\frac{3\sqrt{2}}{2}`, `-\sqrt{3}`, `4`. */
export function radTex(v: Rad): string {
  if (v.c.isZero()) return '0';
  if (v.s === 1) return v.c.toLatex();
  const p = Math.abs(v.c.n);
  const numer = `${p === 1 ? '' : p}\\sqrt{${v.s}}`;
  const sign = v.c.n < 0 ? '-' : '';
  return v.c.d === 1 ? `${sign}${numer}` : `${sign}\\frac{${numer}}{${v.c.d}}`;
}

/** Sintaxis del motor de c·√s: `3sqrt(2)/2`, `-sqrt(3)`, `4`. */
export function radExpr(v: Rad): string {
  if (v.c.isZero()) return '0';
  if (v.s === 1) return v.c.toExpr();
  const p = Math.abs(v.c.n);
  const numer = `${p === 1 ? '' : p}sqrt(${v.s})`;
  const sign = v.c.n < 0 ? '-' : '';
  return v.c.d === 1 ? `${sign}${numer}` : `${sign}${numer}/${v.c.d}`;
}

/** Valor decimal de c·√s (solo para dibujar figuras). */
export const radVal = (v: Rad): number => (v.c.isZero() ? 0 : v.c.toNumber() * Math.sqrt(v.s));

/** Respuesta abierta de un valor c·√s: fracción irreducible si es racional, valor exacto si lleva radical. */
export const radAns = (v: Rad) => (v.s === 1 ? ans.frac(v.c) : ans.exact(radExpr(v)));

export const negRad = (v: Rad): Rad => ({ c: v.c.neg(), s: v.s });
export const absRad = (v: Rad): Rad => ({ c: v.c.abs(), s: v.s });
export const isNegRad = (v: Rad): boolean => v.c.sign() < 0;

export function mulRad(a: Rad, b: Rad): Rad {
  if (a.c.isZero() || b.c.isZero()) return rad(0);
  const { coef, radicand } = simplifySqrt(a.s * b.s);
  return { c: a.c.mul(b.c).mul(coef), s: radicand };
}

export const scaleRad = (v: Rad, k: number | Frac): Rad => ({ c: v.c.mul(k), s: v.s });

/** LaTeX entre paréntesis (`\left( \right)`) si el valor es negativo. */
export const parRad = (v: Rad): string => (isNegRad(v) ? `\\left(${radTex(v)}\\right)` : radTex(v));

/* -------------------------------------------------------------------------- */
/*  Ángulos                                                                    */
/* -------------------------------------------------------------------------- */

/** Grados en [0, 360). */
export const norm360 = (d: number): number => ((d % 360) + 360) % 360;

/** Grados en (−180, 180]. */
export function normPm180(d: number): number {
  const m = norm360(d);
  return m > 180 ? m - 360 : m;
}

/** Ángulo en grados → fracción de π en LaTeX (`\frac{5\pi}{6}`, `\pi`, `0`). */
export const angTex = (deg: number): string => fmt.pi(deg, 180);

/** Ángulo en grados → fracción de π en sintaxis del motor (`5pi/6`). */
export const angEx = (deg: number): string => ex.pi(deg, 180);

/** Ángulos especiales (múltiplos de 30° y de 45°) en [0, 360). */
export const SPECIAL_DEGS: readonly number[] = (() => {
  const s = new Set<number>();
  for (let k = 0; k < 12; k++) s.add(30 * k);
  for (let k = 0; k < 8; k++) s.add(45 * k);
  return [...s].sort((a, b) => a - b);
})();

const REF: Record<number, [Rad, Rad]> = {
  0: [rad(1), rad(0)],
  30: [rad(Frac.of(1, 2), 3), rad(Frac.of(1, 2))],
  45: [rad(Frac.of(1, 2), 2), rad(Frac.of(1, 2), 2)],
  60: [rad(Frac.of(1, 2)), rad(Frac.of(1, 2), 3)],
  90: [rad(0), rad(1)],
};

/** Coseno y seno exactos de un ángulo en grados (múltiplo de 30° o de 45°, cualquier signo). */
export function cosSin(deg: number): { cos: Rad; sin: Rad } {
  const d = norm360(deg);
  let ref: number;
  let cosNeg = false;
  let sinNeg = false;
  if (d <= 90) ref = d;
  else if (d <= 180) [ref, cosNeg] = [180 - d, true];
  else if (d <= 270) [ref, cosNeg, sinNeg] = [d - 180, true, true];
  else {
    ref = 360 - d;
    sinNeg = true;
  }
  const pair = REF[ref];
  if (!pair) throw new Error(`cosSin: ángulo no especial (${deg}°)`);
  const [c, s] = pair;
  return { cos: cosNeg ? negRad(c) : c, sin: sinNeg ? negRad(s) : s };
}

/** Cuadrante (1–4) de un ángulo en grados que no está sobre un eje; 0 si está sobre un eje. */
export function quadrant(deg: number): 0 | 1 | 2 | 3 | 4 {
  const d = norm360(deg);
  if (d % 90 === 0) return 0;
  return (Math.floor(d / 90) + 1) as 1 | 2 | 3 | 4;
}

/** Ángulo de referencia (agudo) en grados de un ángulo que no está sobre un eje. */
export function refAngle(deg: number): number {
  const d = norm360(deg);
  if (d < 90) return d;
  if (d < 180) return 180 - d;
  if (d < 270) return d - 180;
  return 360 - d;
}

/* -------------------------------------------------------------------------- */
/*  Complejos                                                                  */
/* -------------------------------------------------------------------------- */

/** `a + bi` en LaTeX a partir de partes real e imaginaria exactas. */
export function complexTex(re: Rad, im: Rad): string {
  const reZ = re.c.isZero();
  const imZ = im.c.isZero();
  if (reZ && imZ) return '0';
  const imAbs = absRad(im);
  const unit = imAbs.s === 1 && imAbs.c.n === 1 && imAbs.c.d === 1;
  const imBody = unit ? 'i' : `${radTex(imAbs)}i`;
  if (imZ) return radTex(re);
  if (reZ) return `${isNegRad(im) ? '-' : ''}${imBody}`;
  return `${radTex(re)} ${isNegRad(im) ? '-' : '+'} ${imBody}`;
}

/** `r(cos θ + i sen θ)` en LaTeX; `rTex` ya viene escrito y `angle` en LaTeX. */
export function cisTex(rTex: string, angle: string): string {
  const body = `\\cos ${angle} + i\\,\\sen ${angle}`;
  return rTex === '1' ? `\\cos ${angle} + i\\,\\sen ${angle}` : `${rTex}\\left(${body}\\right)`;
}

/* -------------------------------------------------------------------------- */
/*  Figuras: cuadrícula polar                                                  */
/* -------------------------------------------------------------------------- */

const r4 = (v: number): number => Math.round(v * 10000) / 10000;

/**
 * Circunferencias de radios 1…R y rayos cada `stepDeg` grados, rotulados con su ángulo.
 * Devuelve piezas para mezclar en un `graph`.
 */
export function polarGrid(R: number, stepDeg: number): Pick<GraphSpec, 'polar' | 'segments' | 'labels'> {
  const polar = [];
  for (let k = 1; k <= R; k++) polar.push({ r: String(k), theta: [0, 2 * Math.PI] as [number, number], color: 'gris' as const });
  const segments = [];
  const labels = [];
  for (let d = 0; d < 360; d += stepDeg) {
    const a = (d * Math.PI) / 180;
    segments.push({
      from: [0, 0] as [number, number],
      to: [r4(R * Math.cos(a)), r4(R * Math.sin(a))] as [number, number],
      color: 'gris' as const,
      dashed: true,
    });
    labels.push({ x: r4((R + 0.75) * Math.cos(a)), y: r4((R + 0.75) * Math.sin(a)), text: angTex(d), color: 'gris' as const });
  }
  return { polar, segments, labels };
}

/* -------------------------------------------------------------------------- */
/*  Utilidades de formato                                                      */
/* -------------------------------------------------------------------------- */

/** Cuadrado de un valor c·√s en LaTeX, con paréntesis cuando hace falta. */
export const sqTex = (v: Rad): string =>
  v.s === 1 && v.c.isInt() && v.c.sign() >= 0 ? `${radTex(v)}^{2}` : `\\left(${radTex(v)}\\right)^{2}`;
