/**
 * Utilidades compartidas por los temas de «Trigonometría del triángulo» (paquete B):
 * ángulos de cualquier medida, ley de senos, ley de cosenos y área de un triángulo.
 */
import { r, graph, fmt, ex, Frac, ans, roundTo, simplifySqrt } from '@/content/kit';
import type { ColorName, GraphSpec, NumberAnswer } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Trigonometría numérica en grados                                           */
/* -------------------------------------------------------------------------- */

export const RAD = Math.PI / 180;
export const sinD = (d: number): number => Math.sin(d * RAD);
export const cosD = (d: number): number => Math.cos(d * RAD);
export const asinD = (x: number): number => Math.asin(x) / RAD;
export const acosD = (x: number): number => Math.acos(x) / RAD;

/** Sintaxis del motor de sen(d°) y cos(d°). */
export const sinE = (d: number | string): string => `sin((${d})*pi/180)`;
export const cosE = (d: number | string): string => `cos((${d})*pi/180)`;

/** Redondea y devuelve LaTeX (sin ceros sobrantes). */
export const dec = (x: number, d: number): string => fmt.num(roundTo(x, d));

/**
 * ¿El valor redondeado a `d` decimales es «estable»? Es decir, no está tan cerca de un empate
 * (…5) que un estudiante que redondea pasos intermedios caiga fuera de la tolerancia.
 */
export function stable(x: number, d: number): boolean {
  const k = x * 10 ** d;
  return Math.abs(Math.abs(k - Math.trunc(k)) - 0.5) > 0.06;
}

/** Normaliza un ángulo en grados a [0, 360). */
export const norm360 = (d: number): number => ((d % 360) + 360) % 360;

/** Cuadrante (1 a 4) de un ángulo en grados que no es múltiplo de 90°. */
export const quadrantOf = (d: number): 1 | 2 | 3 | 4 => (Math.floor(norm360(d) / 90) + 1) as 1 | 2 | 3 | 4;

export const QUADRANT_NAME = ['primer', 'segundo', 'tercer', 'cuarto'] as const;
export const ROMAN = ['I', 'II', 'III', 'IV'] as const;

/* -------------------------------------------------------------------------- */
/*  Valores exactos √(n/d) con signo                                            */
/* -------------------------------------------------------------------------- */

export interface ExactVal {
  tex: string;
  expr: string;
  value: number;
  /** Respuesta lista: fracción si es racional, valor exacto si lleva radical. */
  answer: NumberAnswer;
}

/** ±√(n/d) racionalizada. */
export function signedSqrt(negative: boolean, n: number, d = 1): ExactVal {
  const q = Frac.of(n, d);
  const rational = simplifySqrt(q.n * q.d).radicand === 1;
  const s = negative ? '-' : '';
  const value = (negative ? -1 : 1) * Math.sqrt(n / d);
  if (rational) {
    const f = Frac.of(Math.round(Math.sqrt(q.n)), Math.round(Math.sqrt(q.d))).mul(negative ? -1 : 1);
    return { tex: f.toLatex(), expr: f.toExpr(), value, answer: ans.frac(f) };
  }
  const expr = `${s}${ex.sqrtFrac(n, d)}`;
  return { tex: `${s}${fmt.sqrtFrac(n, d)}`, expr, value, answer: ans.exact(expr) };
}

/** Valor racional a/b como respuesta. */
export function fracVal(n: number, d: number): ExactVal {
  const f = Frac.of(n, d);
  return { tex: f.toLatex(), expr: f.toExpr(), value: f.toNumber(), answer: ans.frac(f) };
}

/** Respuesta a partir de una cadena del motor que puede ser racional o llevar radicales. */
export function answerOfExpr(expr: string, _value?: number): NumberAnswer {
  if (!/sqrt|pi/.test(expr)) return ans.frac(Frac.from(expr.replace(/\s/g, '')));
  return ans.exact(expr);
}

/* -------------------------------------------------------------------------- */
/*  Diagrama de un triángulo cualquiera                                        */
/* -------------------------------------------------------------------------- */

export interface TriSpec {
  /** Longitudes reales (solo dan la forma del dibujo): a opuesto a A, etc. */
  a: number;
  b: number;
  c: number;
  /** Rótulos LaTeX de los lados (a = BC, b = CA, c = AB). */
  sides?: { a?: string; b?: string; c?: string };
  /** Rótulos LaTeX de los ángulos (arco en cada vértice). */
  angles?: { A?: string; B?: string; C?: string };
  colors?: { a?: ColorName; b?: ColorName; c?: ColorName };
  angleColors?: { A?: ColorName; B?: ColorName; C?: ColorName };
  /** Rotula los vértices A, B y C (por omisión sí). */
  vertices?: boolean;
  /** Nombres de los vértices (por omisión A, B, C). */
  names?: { A?: string; B?: string; C?: string };
  /** Segmento punteado de la altura desde A. */
  height?: { label?: string; color?: ColorName };
  alt: string;
}

/** Triángulo ABC: B = (0, 0), C a la derecha, A arriba. Los lados reales fijan la forma. */
export function triFigure(o: TriSpec): GraphSpec {
  const { a, b, c } = o;
  const xA0 = (a * a + c * c - b * b) / (2 * a);
  const yA0 = Math.sqrt(Math.max(c * c - xA0 * xA0, 0));
  const minX0 = Math.min(0, xA0);
  const maxX0 = Math.max(a, xA0);
  const k = 8 / Math.max(maxX0 - minX0, yA0 * 1.15);
  const B: [number, number] = [0, 0];
  const C: [number, number] = [a * k, 0];
  const A: [number, number] = [xA0 * k, yA0 * k];
  const col = { a: o.colors?.a ?? 'azul', b: o.colors?.b ?? 'azul', c: o.colors?.c ?? 'azul' };
  const acol = { A: o.angleColors?.A ?? 'rojo', B: o.angleColors?.B ?? 'rojo', C: o.angleColors?.C ?? 'rojo' };

  const arcAt = (V: [number, number], P: [number, number], Q: [number, number], color: ColorName, label?: string) => {
    const d1 = Math.atan2(P[1] - V[1], P[0] - V[0]);
    const d2 = Math.atan2(Q[1] - V[1], Q[0] - V[0]);
    let delta = d2 - d1;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta <= -Math.PI) delta += 2 * Math.PI;
    const from = delta > 0 ? d1 : d2;
    const to = from + Math.abs(delta);
    const rr = Math.min(1.1, 0.3 * Math.min(Math.hypot(P[0] - V[0], P[1] - V[1]), Math.hypot(Q[0] - V[0], Q[1] - V[1])));
    return { cx: V[0], cy: V[1], r: rr, from, to, color, label };
  };

  const arcs = [];
  if (o.angles?.A !== undefined) arcs.push(arcAt(A, B, C, acol.A, o.angles.A));
  if (o.angles?.B !== undefined) arcs.push(arcAt(B, C, A, acol.B, o.angles.B));
  if (o.angles?.C !== undefined) arcs.push(arcAt(C, A, B, acol.C, o.angles.C));

  const segments = [
    { from: B, to: C, color: col.a, label: o.sides?.a },
    { from: C, to: A, color: col.b, label: o.sides?.b },
    { from: A, to: B, color: col.c, label: o.sides?.c },
  ];
  if (o.height) segments.push({ from: A, to: [A[0], 0] as [number, number], color: o.height.color ?? 'verde', label: o.height.label, dashed: true } as never);

  const xs = [B[0], C[0], A[0]];
  return graph({
    x: [Math.min(...xs) - 1.6, Math.max(...xs) + 1.6],
    y: [-1.6, A[1] + 1.6],
    axes: false,
    grid: false,
    equalAspect: true,
    segments,
    points:
      o.vertices === false
        ? undefined
        : [
            { x: A[0], y: A[1], color: 'gris', label: o.names?.A ?? 'A' },
            { x: B[0], y: B[1], color: 'gris', label: o.names?.B ?? 'B' },
            { x: C[0], y: C[1], color: 'gris', label: o.names?.C ?? 'C' },
          ],
    arcs,
    alt: o.alt,
  });
}

/** Ángulos (en grados) de un triángulo a partir de sus tres lados (ley de cosenos). */
export function anglesFromSides(a: number, b: number, c: number): { A: number; B: number; C: number } {
  return {
    A: acosD((b * b + c * c - a * a) / (2 * b * c)),
    B: acosD((a * a + c * c - b * b) / (2 * a * c)),
    C: acosD((a * a + b * b - c * c) / (2 * a * b)),
  };
}

/** Texto de unidades en LaTeX: `120\ \text{m}`. */
export const withUnit = (value: string, unit: string): string => r`${value}\ \text{${unit}}`;
