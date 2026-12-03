/**
 * Utilidades compartidas por los temas 2D de la unidad «vectores» (no es un tema):
 * vectores del plano, ternas pitagóricas, ángulos notables con radicales exactos y
 * números de la forma a + b√s.
 */
import { Frac, ans, ex, fmt, gcd, isPerfectSquare } from '@/content/kit';
import type { Numeric } from '@/content/kit';
import type { NumberAnswer, Rng } from '@/core/types';
import { radExpr, radLatex } from '@/core/gen/radical';

export { radExpr, radLatex };

/** Vector o punto de ℝ². */
export type V2 = [number, number];

export const vadd = (u: V2, v: V2): V2 => [u[0] + v[0], u[1] + v[1]];
export const vsub = (u: V2, v: V2): V2 => [u[0] - v[0], u[1] - v[1]];
export const vscale = (k: number, u: V2): V2 => [k * u[0], k * u[1]];
export const vdot = (u: V2, v: V2): number => u[0] * v[0] + u[1] * v[1];
/** Determinante 2×2 (0 si y solo si los vectores son paralelos). */
export const vdet = (u: V2, v: V2): number => u[0] * v[1] - u[1] * v[0];
/** Magnitud al cuadrado. */
export const vnorm2 = (u: V2): number => vdot(u, u);

/** `\langle a, b \rangle` */
export const vecTex = (u: V2): string => fmt.vec(u[0], u[1]);
/** `(a, b)` */
export const ptTex = (p: V2): string => fmt.point(p[0], p[1]);

/** Raíz cuadrada de n como respuesta exacta: entero si n es cuadrado perfecto; si no, radical simplificado. */
export function sqrtAnswer(n: number): NumberAnswer {
  return isPerfectSquare(n) ? ans.num(Math.sqrt(n)) : ans.exact(ex.sqrt(n));
}

/** `\sqrt{n}` sin simplificar; entero si n es cuadrado perfecto. */
export const rawRoot = (n: number): string => (isPerfectSquare(n) ? `${Math.sqrt(n)}` : String.raw`\sqrt{${n}}`);

/** Ternas pitagóricas primitivas. */
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
];

/**
 * Vector de componentes enteras no nulas con magnitud entera `m` (≤ maxMag).
 * Devuelve el vector y su magnitud.
 */
export function pythVector(rng: Rng, maxMag = 30): { v: V2; m: number } {
  for (let i = 0; i < 100; i++) {
    const [a, b, c] = rng.pick(TRIPLES);
    const k = rng.int(1, 4);
    if (c * k > maxMag) continue;
    const [p, q] = rng.bool() ? [a, b] : [b, a];
    return { v: [rng.sign() * p * k, rng.sign() * q * k], m: c * k };
  }
  return { v: [3, 4], m: 5 };
}

/** Vector con componentes enteras en [lo, hi], ambas distintas de cero. */
export function nzVector(rng: Rng, lo: number, hi: number): V2 {
  return [rng.intNZ(lo, hi), rng.intNZ(lo, hi)];
}

/** `√n` como raíz sin simplificar o simplificada, según convenga, para texto: «√50 = 5√2». */
export function simplifyChain(n: number): string {
  const simp = fmt.sqrt(n);
  const raw = rawRoot(n);
  return raw === simp ? raw : `${raw} = ${simp}`;
}

/** «1 unidad» / «3 unidades». */
export const unidades = (n: number): string => (Math.abs(n) === 1 ? `${n} unidad` : `${n} unidades`);

/* -------------------------------------------------------------------------- */
/*  Radicales y ángulos notables                                               */
/* -------------------------------------------------------------------------- */

/** Número de la forma c·√s con c racional. */
export interface Rad {
  c: Frac;
  s: number;
}

const rad = (n: number, d: number, s: number): Rad => ({ c: Frac.of(n, d), s });

/** (cos, sen) de los ángulos notables del primer cuadrante. */
const BASE: Record<number, [Rad, Rad]> = {
  0: [rad(1, 1, 1), rad(0, 1, 1)],
  30: [rad(1, 2, 3), rad(1, 2, 1)],
  45: [rad(1, 2, 2), rad(1, 2, 2)],
  60: [rad(1, 2, 1), rad(1, 2, 3)],
};

const negRad = (x: Rad): Rad => ({ c: x.c.neg(), s: x.s });

/**
 * (cos θ, sen θ) exactos para θ múltiplo de 30° o de 45° (en grados, cualquier entero).
 * Cada componente es c·√s.
 */
export function unitDirection(deg: number): [Rad, Rad] {
  const d = ((deg % 360) + 360) % 360;
  const quad = Math.floor(d / 90);
  const ref = d - 90 * quad;
  const base = BASE[ref];
  if (!base) throw new Error(`unitDirection: ángulo no notable (${deg}°)`);
  const [c, s] = base;
  switch (quad) {
    case 0:
      return [c, s];
    case 1:
      return [negRad(s), c];
    case 2:
      return [negRad(c), negRad(s)];
    default:
      return [s, negRad(c)];
  }
}

/**
 * Número a + b√s con a, b racionales y s fijo (2 o 3): sirve para sumar componentes
 * de vectores dados por magnitud y ángulo notable (todas con el mismo radical).
 */
export class Q {
  constructor(
    readonly a: Frac,
    readonly b: Frac,
    readonly s: number,
  ) {}

  static of(a: Numeric, b: Numeric, s: number): Q {
    return new Q(Frac.from(a), Frac.from(b), s);
  }

  /** Convierte c·√s' (con s' = 1 o s) en a + b√s. */
  static fromRad(x: Rad, s: number): Q {
    if (x.s === 1) return new Q(x.c, Frac.of(0), s);
    if (x.s !== s) throw new Error(`Q.fromRad: radicales distintos (${x.s} y ${s})`);
    return new Q(Frac.of(0), x.c, s);
  }

  add(o: Q): Q {
    return new Q(this.a.add(o.a), this.b.add(o.b), this.s);
  }
  sub(o: Q): Q {
    return new Q(this.a.sub(o.a), this.b.sub(o.b), this.s);
  }
  neg(): Q {
    return new Q(this.a.neg(), this.b.neg(), this.s);
  }
  scale(k: Numeric): Q {
    return new Q(this.a.mul(k), this.b.mul(k), this.s);
  }
  value(): number {
    return this.a.toNumber() + this.b.toNumber() * Math.sqrt(this.s);
  }
  /** LaTeX: `100\sqrt{3} - 20`; si solo hay radical, `\frac{5\sqrt{2}}{2}`. */
  tex(): string {
    if (this.a.isZero()) return radLatex(this.b, this.s);
    return fmt.terms([
      [this.b, String.raw`\sqrt{${this.s}}`],
      [this.a, ''],
    ]);
  }
  /** Sintaxis del motor: `100sqrt(3) - 20`; si solo hay radical, `5sqrt(2)/2`. */
  expr(): string {
    if (this.a.isZero()) return radExpr(this.b, this.s);
    return ex.terms([
      [this.b, `sqrt(${this.s})`],
      [this.a, ''],
    ]);
  }
}

/** Radical que hace falta para que todas las componentes de un ángulo notable vivan en un mismo cuerpo a + b√s. */
export function radicalOf(deg: number): 1 | 2 | 3 {
  const [c, s] = unitDirection(deg);
  return Math.max(c.s, s.s) as 1 | 2 | 3;
}

/** Componentes exactas m·(cos θ, sen θ) como números a + b√s. */
export function polarQ(m: number, deg: number, s: number): [Q, Q] {
  const [c, sn] = unitDirection(deg);
  return [Q.fromRad(c, s).scale(m), Q.fromRad(sn, s).scale(m)];
}

/** Máximo común divisor de las componentes (para reducir vectores enteros). */
export const vgcd = (u: V2): number => gcd(Math.abs(u[0]), Math.abs(u[1]));
