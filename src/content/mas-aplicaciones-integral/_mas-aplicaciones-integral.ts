/**
 * Ayudas compartidas por los temas de `mas-aplicaciones-integral`:
 * aritmética exacta, ventanas de figuras y trampas numéricas.
 */
import { r, graph, evaluate, Frac, Poly } from '@/content/kit';
import type { ColorName, GraphSpec } from '@/core/types';

export type Num = number | Frac;

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);

/** Integral definida exacta de un polinomio en [a, b]. */
export function defInt(p: Poly, a: Num, b: Num): Frac {
  const F = p.integ();
  return F.eval(b).sub(F.eval(a));
}

/** Número para teclear como trampa (texto plano). */
export const numStr = (v: number): string => String(Number(v.toFixed(6)));

/** Ventana (enteros) para la curva `expr` en [a, b], con holgura; incluye el origen. */
export function curveWindow(expr: string, a: number, b: number): { x: [number, number]; y: [number, number] } {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 80; i++) {
    const x = a + ((b - a) * i) / 80;
    const v = evaluate(expr, { x });
    if (Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  const padX = Math.max(0.5, (b - a) * 0.15);
  const padY = Math.max(0.5, (hi - lo) * 0.15);
  return {
    x: [Math.floor(Math.min(0, a - padX)), Math.ceil(b + padX)],
    y: [Math.floor(Math.min(0, lo) - padY), Math.ceil(Math.max(0, hi) + padY)],
  };
}

/** Curva y = expr resaltada en [a, b], con sus dos extremos marcados. */
export function curveFigure(expr: string, a: number, b: number, alt: string, color: ColorName = 'azul'): GraphSpec {
  const w = curveWindow(expr, a, b);
  const ya = evaluate(expr, { x: a });
  const yb = evaluate(expr, { x: b });
  return graph({
    x: w.x,
    y: w.y,
    fns: [{ expr, color, domain: [a, b] }],
    points: [
      { x: a, y: ya, color: 'rojo', label: r`A` },
      { x: b, y: yb, color: 'rojo', label: r`B` },
    ],
    alt,
  });
}
