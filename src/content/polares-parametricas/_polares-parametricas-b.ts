/**
 * Utilidades compartidas por los temas del paquete `polares-parametricas-b`:
 * números de la forma c·√s, valores exactos de coseno y seno de ángulos especiales
 * (múltiplos de 30° y de 45°), y formato de números complejos en forma rectangular y polar.
 */
import { Frac, fmt, ex, simplifySqrt, ans } from '@/content/kit';

/* -------------------------------------------------------------------------- */
/*  Números de la forma c·√s                                                   */
/* -------------------------------------------------------------------------- */

export interface Rad {
  c: Frac;
  s: number;
}

export const rad = (c: number | Frac, s = 1): Rad => ({ c: c instanceof Frac ? c : Frac.of(c), s });
export const negRad = (v: Rad): Rad => ({ c: v.c.neg(), s: v.s });
export const absRad = (v: Rad): Rad => ({ c: v.c.abs(), s: v.s });
export const isNegRad = (v: Rad): boolean => v.c.sign() < 0;
export const isZeroRad = (v: Rad): boolean => v.c.isZero();
export const radVal = (v: Rad): number => (v.c.isZero() ? 0 : v.c.toNumber() * Math.sqrt(v.s));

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

export function mulRad(a: Rad, b: Rad): Rad {
  if (a.c.isZero() || b.c.isZero()) return rad(0);
  const { coef, radicand } = simplifySqrt(a.s * b.s);
  return { c: a.c.mul(b.c).mul(coef), s: radicand };
}

/** Potencia entera positiva de c·√s. */
export function powRad(v: Rad, n: number): Rad {
  let out = rad(1);
  for (let i = 0; i < n; i++) out = mulRad(out, v);
  return out;
}

/** Respuesta numérica abierta de un c·√s: fracción si es racional, valor exacto si lleva radical. */
export const radAns = (v: Rad) => (v.s === 1 ? ans.frac(v.c) : ans.exact(radExpr(v)));

/* -------------------------------------------------------------------------- */
/*  Ángulos (en grados, múltiplos de 30° y de 45°)                              */
/* -------------------------------------------------------------------------- */

export const norm360 = (d: number): number => ((d % 360) + 360) % 360;

/** Ángulo en grados → múltiplo de π en LaTeX (`\frac{5\pi}{6}`, `\pi`, `0`). */
export const angTex = (deg: number): string => fmt.pi(deg, 180);
/** Ángulo en grados → múltiplo de π en sintaxis del motor (`5pi/6`). */
export const angEx = (deg: number): string => ex.pi(deg, 180);

/** Ángulos especiales en [0, 360). */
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

/** Coseno y seno exactos de un ángulo en grados (múltiplo de 30° o de 45°). */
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

/** `\rho(\cos θ + i\,\sen θ)` en LaTeX; `modTex` y `angle` ya vienen en LaTeX. */
export function cisTex(modTex: string, angle: string): string {
  const body = `\\cos ${angle} + i\\,\\sen ${angle}`;
  return modTex === '1' ? body : `${modTex}\\left(${body}\\right)`;
}

/** Módulo (como Rad) por cos y sen del ángulo: la forma rectangular de ρ·cis(θ). */
export function rect(mod: Rad, deg: number): { re: Rad; im: Rad } {
  const { cos, sin } = cosSin(deg);
  return { re: mulRad(mod, cos), im: mulRad(mod, sin) };
}

/** Número compacto en LaTeX con paréntesis si es negativo o suma. */
export const parRad = (v: Rad): string => (isNegRad(v) ? `\\left(${radTex(v)}\\right)` : radTex(v));
