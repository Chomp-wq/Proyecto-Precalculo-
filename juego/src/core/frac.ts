/** Fracciones exactas con enteros pequeños. */
export interface Fr { n: number; d: number }
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export function fr(n: number, d = 1): Fr {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}
export const add = (a: Fr, b: Fr) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Fr, b: Fr) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Fr, b: Fr) => fr(a.n * b.n, a.d * b.d);
export const eq = (a: Fr, b: Fr) => a.n === b.n && a.d === b.d;
export const val = (a: Fr) => a.n / a.d;
export const isInt = (a: Fr) => a.d === 1;
