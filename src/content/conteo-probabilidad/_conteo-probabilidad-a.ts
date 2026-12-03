/**
 * Auxiliares compartidos por los temas de conteo y probabilidad (paquete A).
 */

/** Producto en LaTeX: `3 \cdot 4 \cdot 5`. */
export function prodTex(nums: number[]): string {
  return nums.join(' \\cdot ');
}

/** Producto en sintaxis del motor: `3*4*5` (para oráculos). */
export function prodExpr(nums: number[]): string {
  return nums.join('*');
}

/** Producto de una lista de enteros. */
export function prod(nums: number[]): number {
  return nums.reduce((a, b) => a * b, 1);
}

/** Producto de los primeros `k` factores de una lista. */
export function prefixProd(nums: number[], k: number): number {
  return prod(nums.slice(0, k));
}

/** Lista de lugares de una fila para ejemplos: «1.º, 2.º…» no se usa; se devuelve el ordinal en palabras. */
export const ORDINALS = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta'] as const;
