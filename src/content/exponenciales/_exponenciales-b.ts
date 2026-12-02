/**
 * Utilidades compartidas por los temas del paquete `exponenciales-b`
 * (cambio de base, ecuaciones exponenciales y logarítmicas, modelos y escalas).
 */
import { r, fmt, roundTo } from '@/content/kit';

/** `\log_{b}(arg)` en LaTeX. */
export const logTex = (base: number | string, arg: number | string): string =>
  String(arg).includes('\\frac') ? r`\log_{${base}}\left(${arg}\right)` : r`\log_{${base}}(${arg})`;

/** `\ln x` sin paréntesis si el argumento es simple; con ellos si lleva una fracción. */
export const lnTex = (arg: number | string): string =>
  String(arg).includes('\\frac') ? r`\ln\left(${arg}\right)` : r`\ln ${arg}`;

/** `log_b(arg)` en sintaxis del motor (base entera sin paréntesis; en otro caso, entre paréntesis). */
export const logEx = (base: number | string, arg: number | string): string =>
  typeof base === 'number' && Number.isInteger(base) && base > 0 ? `log_${base}(${arg})` : `log_(${base})(${arg})`;

/** Decimal con exactamente `d` cifras (ya redondeado). */
export const dec = (v: number, d: number): string => fmt.dec(roundTo(v, d), d);

/** `a \times 10^{n}` en LaTeX. */
export const sci = (a: number, n: number): string => r`${fmt.num(a)} \times 10^{${n}}`;

/** Entero positivo con separador de miles (LaTeX). */
export const thou = (n: number): string => fmt.thousands(n);

/** ¿`x` es potencia entera de `b` (b ≥ 2)? Devuelve el exponente o null. */
export function intPowerOf(x: number, b: number): number | null {
  if (x < 1 || b < 2) return null;
  let p = 1;
  for (let k = 0; k < 64; k++) {
    if (p === x) return k;
    if (p > x) return null;
    p *= b;
  }
  return null;
}
