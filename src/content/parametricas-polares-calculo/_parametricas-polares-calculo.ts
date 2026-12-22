/**
 * Utilidades compartidas por los temas de «Cálculo con curvas paramétricas y polares».
 *  - `QS`: aritmética exacta en Q(√d) (d = 2 o 3) para valores de seno y coseno en ángulos especiales.
 *  - Formato de resultados de la forma (p + q√d) / D.
 *  - Ventanas de figuras ajustadas a la curva.
 */
import { Frac, fmt, ex, lcm, ans } from '@/content/kit';
import type { Numeric } from '@/content/kit';
import type { NumberAnswer } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Q(√d)                                                                      */
/* -------------------------------------------------------------------------- */

/** Número a + b√d con a, b racionales. */
export class QS {
  constructor(
    readonly a: Frac,
    readonly b: Frac,
    readonly d: number,
  ) {}

  static of(a: Numeric, b: Numeric = 0, d = 3): QS {
    return new QS(Frac.from(a), Frac.from(b), d);
  }

  private dd(o: QS): number {
    return this.b.isZero() ? o.d : this.d;
  }

  add(o: QS): QS {
    return new QS(this.a.add(o.a), this.b.add(o.b), this.dd(o));
  }

  sub(o: QS): QS {
    return new QS(this.a.sub(o.a), this.b.sub(o.b), this.dd(o));
  }

  mul(o: QS | Numeric): QS {
    const q = o instanceof QS ? o : QS.of(o, 0, this.d);
    const d = this.dd(q);
    return new QS(this.a.mul(q.a).add(this.b.mul(q.b).mul(d)), this.a.mul(q.b).add(this.b.mul(q.a)), d);
  }

  neg(): QS {
    return new QS(this.a.neg(), this.b.neg(), this.d);
  }

  inv(): QS {
    const n = this.a.mul(this.a).sub(this.b.mul(this.b).mul(this.d));
    if (n.isZero()) throw new Error('QS.inv: división entre cero');
    return new QS(this.a.div(n), this.b.neg().div(n), this.d);
  }

  div(o: QS): QS {
    return this.mul(o.inv());
  }

  isZero(): boolean {
    return this.a.isZero() && this.b.isZero();
  }

  isRational(): boolean {
    return this.b.isZero();
  }

  toNumber(): number {
    return this.a.toNumber() + this.b.toNumber() * Math.sqrt(this.d);
  }
}

const h = Frac.of(1, 2);

/** Seno y coseno exactos de un ángulo (en grados) múltiplo de 30° o de 45°. */
export function exactSinCos(deg: number): { s: QS; c: QS } {
  const n = ((deg % 360) + 360) % 360;
  if (n % 90 === 0) {
    const k = n / 90;
    return { s: QS.of([0, 1, 0, -1][k]), c: QS.of([1, 0, -1, 0][k]) };
  }
  const half3 = (sg: number): QS => QS.of(0, h.mul(sg), 3); // ±√3/2
  const half = (sg: number): QS => QS.of(h.mul(sg), 0, 3); // ±1/2
  if (n % 30 === 0) {
    const T: Record<number, [QS, QS]> = {
      30: [half(1), half3(1)],
      60: [half3(1), half(1)],
      120: [half3(1), half(-1)],
      150: [half(1), half3(-1)],
      210: [half(-1), half3(-1)],
      240: [half3(-1), half(-1)],
      300: [half3(-1), half(1)],
      330: [half(-1), half3(1)],
    };
    const [s, c] = T[n];
    return { s, c };
  }
  if (n % 45 === 0) {
    const r2 = (sg: number): QS => QS.of(0, h.mul(sg), 2); // ±√2/2
    const T: Record<number, [QS, QS]> = {
      45: [r2(1), r2(1)],
      135: [r2(1), r2(-1)],
      225: [r2(-1), r2(-1)],
      315: [r2(-1), r2(1)],
    };
    const [s, c] = T[n];
    return { s, c };
  }
  throw new Error(`exactSinCos: ángulo no soportado (${deg}°)`);
}

/** Descompone v = (P + Q√d) / D con enteros y D > 0. */
function qsParts(v: QS): { P: number; Q: number; D: number } {
  const D = lcm(v.a.d, v.b.d);
  return { P: v.a.mul(D).toNumber(), Q: v.b.mul(D).toNumber(), D };
}

/** LaTeX de v como una sola fracción, con el signo al frente cuando conviene. */
export function qsLatex(v: QS): string {
  if (v.isRational()) return fmt.num(v.a);
  const { P, Q, D } = qsParts(v);
  const rad = String.raw`\sqrt{${v.d}}`;
  const flip = D > 1 && P <= 0 && Q <= 0;
  const num = flip ? fmt.terms([[-P, ''], [-Q, rad]]) : fmt.terms([[P, ''], [Q, rad]]);
  const body = D === 1 ? num : String.raw`\frac{${num}}{${D}}`;
  return flip ? `-${body}` : body;
}

/** Sintaxis del motor de v. */
export function qsExpr(v: QS): string {
  if (v.isRational()) return ex.num(v.a);
  const { P, Q, D } = qsParts(v);
  const rad = `sqrt(${v.d})`;
  const flip = D > 1 && P <= 0 && Q <= 0;
  const num = flip ? ex.terms([[-P, ''], [-Q, rad]]) : ex.terms([[P, ''], [Q, rad]]);
  const body = D === 1 ? num : `(${num})/${D}`;
  return flip ? `-${body}` : body;
}

/** ¿Se ve «limpio»? (numeradores y denominador pequeños). */
export function qsNice(v: QS, maxN = 24, maxD = 6): boolean {
  if (v.isRational()) return Math.abs(v.a.n) <= maxN && v.a.d <= maxD;
  const { P, Q, D } = qsParts(v);
  return Math.abs(P) <= maxN && Math.abs(Q) <= maxN && D <= maxD;
}

/** Respuesta numérica exacta: fracción (si es racional) o expresión con radical. */
export function qsAnswer(v: QS): NumberAnswer {
  return v.isRational() ? ans.frac(v.a) : ans.exact(qsExpr(v));
}

/* -------------------------------------------------------------------------- */
/*  Ángulos                                                                    */
/* -------------------------------------------------------------------------- */

/** π·deg/180 en LaTeX. */
export const degPiTex = (deg: number): string => (deg === 0 ? '0' : fmt.pi(Frac.of(deg, 180)));
/** π·deg/180 en sintaxis del motor. */
export const degPiExpr = (deg: number): string => (deg === 0 ? '0' : ex.pi(Frac.of(deg, 180)));
/** π·deg/180 como número. */
export const degRad = (deg: number): number => (deg * Math.PI) / 180;

/* -------------------------------------------------------------------------- */
/*  Ventanas de figuras                                                        */
/* -------------------------------------------------------------------------- */

export interface Win {
  x: [number, number];
  y: [number, number];
}

/** Ventana (con márgenes y extremos enteros) que contiene todos los puntos dados. */
export function fitWindow(xs: number[], ys: number[], opts: { pad?: number; minSpan?: number; square?: boolean } = {}): Win {
  const pad = opts.pad ?? 0.12;
  const minSpan = opts.minSpan ?? 4;
  const rng = (v: number[]): [number, number] => {
    const f = v.filter(Number.isFinite);
    let lo = Math.min(...f);
    let hi = Math.max(...f);
    if (hi - lo < minSpan) {
      const mid = (hi + lo) / 2;
      lo = mid - minSpan / 2;
      hi = mid + minSpan / 2;
    }
    const m = (hi - lo) * pad;
    return [Math.floor(lo - m), Math.ceil(hi + m)];
  };
  let x = rng(xs);
  let y = rng(ys);
  if (opts.square) {
    const span = Math.max(x[1] - x[0], y[1] - y[0]);
    const cx = (x[0] + x[1]) / 2;
    const cy = (y[0] + y[1]) / 2;
    x = [Math.floor(cx - span / 2), Math.ceil(cx + span / 2)];
    y = [Math.floor(cy - span / 2), Math.ceil(cy + span / 2)];
  }
  return { x, y };
}

/** Muestras uniformes de [a, b]. */
export function linspace(a: number, b: number, n = 200): number[] {
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}
