/**
 * Utilidades compartidas por los temas de la unidad «Trigonometría del triángulo» (paquete A):
 * el diagrama del triángulo rectángulo, nombres de las razones y razones exactas con radicales.
 */
import { r, graph, fmt, ex, Frac, simplifySqrt, ans } from '@/content/kit';
import type { ColorName, GraphSpec, NumberAnswer } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Las seis razones                                                           */
/* -------------------------------------------------------------------------- */

export type Fn6 = 'sen' | 'cos' | 'tan' | 'csc' | 'sec' | 'cot';
export const FN6: readonly Fn6[] = ['sen', 'cos', 'tan', 'csc', 'sec', 'cot'];
export type Side = 'op' | 'ad' | 'hip';

export const FN_TEX: Record<Fn6, string> = {
  sen: r`\sen`,
  cos: r`\cos`,
  tan: r`\tan`,
  csc: r`\csc`,
  sec: r`\sec`,
  cot: r`\cot`,
};

/** Lados (numerador, denominador) de cada razón respecto a un ángulo agudo. */
export const FN_SIDES: Record<Fn6, [Side, Side]> = {
  sen: ['op', 'hip'],
  cos: ['ad', 'hip'],
  tan: ['op', 'ad'],
  csc: ['hip', 'op'],
  sec: ['hip', 'ad'],
  cot: ['ad', 'op'],
};

/** Nombre de cada lado en español, con artículo (para frases). */
export const SIDE_NAME: Record<Side, string> = {
  op: 'el cateto opuesto',
  ad: 'el cateto adyacente',
  hip: 'la hipotenusa',
};

/** Razón recíproca. */
export const RECIPROCAL: Record<Fn6, Fn6> = { sen: 'csc', cos: 'sec', tan: 'cot', csc: 'sen', sec: 'cos', cot: 'tan' };

/** Expresión del motor de una razón en el ángulo `angle` (en radianes, como expresión). */
export function fnEngine(fn: Fn6, angle: string): string {
  switch (fn) {
    case 'sen':
      return `sin(${angle})`;
    case 'cos':
      return `cos(${angle})`;
    case 'tan':
      return `tan(${angle})`;
    case 'csc':
      return `1/sin(${angle})`;
    case 'sec':
      return `1/cos(${angle})`;
    default:
      return `1/tan(${angle})`;
  }
}

/* -------------------------------------------------------------------------- */
/*  Razones exactas a partir del cuadrado de los lados                         */
/* -------------------------------------------------------------------------- */

export interface SideRatio {
  /** LaTeX con el denominador racionalizado. */
  tex: string;
  /** Sintaxis del motor. */
  expr: string;
  value: number;
  rational: boolean;
  frac: Frac | null;
  /** Respuesta lista para usar (`ans.frac` si es racional; `ans.exact` si lleva radical). */
  answer: NumberAnswer;
}

/**
 * Razón entre dos lados dados por el CUADRADO de su longitud: √(sn / sd).
 * Con lados enteros (sn, sd cuadrados perfectos) es una fracción; si no, un radical racionalizado.
 */
export function sideRatio(sn: number, sd: number): SideRatio {
  const q = Frac.of(sn, sd);
  const rational = simplifySqrt(q.n * q.d).radicand === 1;
  const tex = fmt.sqrtFrac(q.n, q.d);
  const expr = ex.sqrtFrac(q.n, q.d);
  const value = Math.sqrt(sn / sd);
  if (rational) {
    const f = Frac.of(Math.round(Math.sqrt(q.n)), Math.round(Math.sqrt(q.d)));
    return { tex, expr, value, rational, frac: f, answer: ans.frac(f) };
  }
  return { tex, expr, value, rational, frac: null, answer: ans.exact(expr) };
}

/** Terna pitagórica: lados cortos y la hipotenusa. */
export const TRIPLES: readonly [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
];

/* -------------------------------------------------------------------------- */
/*  Diagrama del triángulo rectángulo                                          */
/* -------------------------------------------------------------------------- */

export interface TriMark {
  at: 'A' | 'B';
  /** LaTeX del ángulo (p. ej. `\theta` o `35^\circ`). */
  label?: string;
  color?: ColorName;
}

export interface TriOpts {
  /** Proporción del cateto horizontal AC y del vertical CB (el dibujo se escala solo). */
  w: number;
  h: number;
  /** Refleja el dibujo (A a la derecha). */
  mirror?: boolean;
  /** Rótulos de los lados: `b` = AC (horizontal), `a` = CB (vertical), `c` = AB (hipotenusa). */
  sides?: { b?: string; a?: string; c?: string };
  colors?: { b?: ColorName; a?: ColorName; c?: ColorName };
  /** Rotula los vértices A, B y C (el ángulo recto está en C). */
  vertices?: boolean;
  marks?: TriMark[];
  alt: string;
}

/**
 * Triángulo rectángulo ABC con el ángulo recto en C: A abajo-izquierda, C abajo-derecha y B arriba-derecha
 * (o su reflejo). Lado `a` opuesto a A, lado `b` opuesto a B, hipotenusa `c`.
 */
export function triFigure(o: TriOpts): GraphSpec {
  const k = 6.5 / Math.max(o.w, o.h);
  const W = o.w * k;
  const H = o.h * k;
  const s = o.mirror ? -1 : 1;
  const A: [number, number] = [0, 0];
  const C: [number, number] = [s * W, 0];
  const B: [number, number] = [s * W, H];
  const col = { b: o.colors?.b ?? 'azul', a: o.colors?.a ?? 'azul', c: o.colors?.c ?? 'azul' } as const;
  const q = Math.min(0.5, 0.3 * Math.min(W, H));
  const alpha = Math.atan2(H, W);
  const ang = (p: number): number => (o.mirror ? Math.PI - p : p);
  const rr = Math.min(1.3, 0.45 * Math.min(W, H));

  return graph({
    x: o.mirror ? [-W - 1.6, 1.6] : [-1.6, W + 1.6],
    y: [-1.5, H + 1.5],
    axes: false,
    grid: false,
    equalAspect: true,
    segments: [
      { from: A, to: C, color: col.b, label: o.sides?.b },
      { from: C, to: B, color: col.a, label: o.sides?.a },
      { from: A, to: B, color: col.c, label: o.sides?.c },
      { from: [s * (W - q), 0], to: [s * (W - q), q], color: 'gris' },
      { from: [s * (W - q), q], to: [s * W, q], color: 'gris' },
    ],
    points: o.vertices
      ? [
          { x: A[0], y: A[1], color: 'gris', label: 'A' },
          { x: B[0], y: B[1], color: 'gris', label: 'B' },
          { x: C[0], y: C[1], color: 'gris', label: 'C' },
        ]
      : undefined,
    arcs: (o.marks ?? []).map((m) =>
      m.at === 'A'
        ? { cx: 0, cy: 0, r: rr, from: ang(0), to: ang(alpha), color: m.color ?? 'rojo', label: m.label }
        : { cx: B[0], cy: B[1], r: rr, from: ang(-Math.PI + alpha), to: ang(-Math.PI / 2), color: m.color ?? 'rojo', label: m.label },
    ),
    alt: o.alt,
  });
}
