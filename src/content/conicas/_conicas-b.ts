/**
 * Utilidades compartidas por los temas «clasificar-conicas», «rotacion-ejes» y
 * «conicas-polares» de la unidad «conicas» (no es un tema).
 */
import { fmt } from '@/content/kit';

/** Coeficientes de la ecuación general Ax² + Bxy + Cy² + Dx + Ey + F = 0. */
export interface General {
  A: number;
  B: number;
  C: number;
  D: number;
  E: number;
  F: number;
}

export const TIPOS = ['Circunferencia', 'Elipse', 'Parábola', 'Hipérbola'] as const;
export type Tipo = (typeof TIPOS)[number];

/** Discriminante B² − 4AC. */
export const disc = (A: number, B: number, C: number): number => B * B - 4 * A * C;

/** Tipo de cónica (no degenerada) según el discriminante. */
export function tipoDe(A: number, B: number, C: number): Tipo {
  const d = disc(A, B, C);
  if (d < 0) return B === 0 && A === C ? 'Circunferencia' : 'Elipse';
  return d === 0 ? 'Parábola' : 'Hipérbola';
}

/**
 * Determinante de la matriz 3×3 asociada a la cónica (multiplicado por 8, para trabajar con enteros).
 * Distinto de cero ⇔ la cónica no es degenerada.
 */
export function det8({ A, B, C, D, E, F }: General): number {
  // Matriz [[A, B/2, D/2], [B/2, C, E/2], [D/2, E/2, F]]; 8·det = determinante de la matriz doble.
  const m = [
    [2 * A, B, D],
    [B, 2 * C, E],
    [D, E, 2 * F],
  ];
  const det =
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  return det;
}

/**
 * ¿Es una cónica no degenerada y con puntos reales? (elipse imaginaria o par de rectas → false).
 */
export function esReal(g: General): boolean {
  const d = det8(g);
  if (d === 0) return false;
  if (disc(g.A, g.B, g.C) < 0) return d * (g.A + g.C) < 0;
  return true;
}

/** Ecuación general en LaTeX, `= 0` incluido, con los términos en el orden dado. */
export function generalTex(g: General, order: ('A' | 'B' | 'C' | 'D' | 'E' | 'F')[] = ['A', 'B', 'C', 'D', 'E', 'F']): string {
  const body: Record<string, string> = {
    A: 'x^{2}',
    B: 'xy',
    C: 'y^{2}',
    D: 'x',
    E: 'y',
    F: '',
  };
  return `${fmt.terms(order.map((k) => [g[k], body[k]] as [number, string]))} = 0`;
}
