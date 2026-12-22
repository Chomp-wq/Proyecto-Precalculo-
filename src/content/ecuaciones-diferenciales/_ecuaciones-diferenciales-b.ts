/**
 * Utilidades compartidas por los temas aplicaciones-separables, logistica,
 * lineales-primer-orden y depredador-presa.
 */
import { Frac, fmt } from '@/content/kit';

/** Decimal exacto de una fracción cuyo denominador solo tiene factores 2 y 5 (si no, null). */
export function decStr(f: Frac): string | null {
  let d = f.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  if (d !== 1) return null;
  const s = Number(f.abs().toNumber().toFixed(8)).toString();
  return (f.n < 0 ? '-' : '') + s;
}

/** Fracción de LaTeX `p/q` sin signo, con numerador 1 omitido cuando va delante de una variable. */
function ratioTex(abs: Frac, v: string): string {
  if (abs.d === 1) return abs.n === 1 ? v : `${abs.n}${v}`;
  return abs.n === 1 ? String.raw`\frac{${v}}{${abs.d}}` : String.raw`\frac{${abs.n}${v}}{${abs.d}}`;
}

/** `e^{k v}` en LaTeX, con el exponente limpio (k racional). Con `dec` usa decimales si es posible. */
export function expTex(k: Frac | number, v = 't', dec = false): string {
  const kf = k instanceof Frac ? k : Frac.of(k);
  const sign = kf.n < 0 ? '-' : '';
  const abs = kf.abs();
  if (dec) {
    const s = decStr(abs);
    if (s !== null) return `e^{${sign}${s === '1' ? '' : s}${v}}`;
  }
  return `e^{${sign}${ratioTex(abs, v)}}`;
}

/** `e^(k v)` en sintaxis del motor. Con `dec` usa decimales si es posible. */
export function expEx(k: Frac | number, v = 't', dec = false): string {
  const kf = k instanceof Frac ? k : Frac.of(k);
  const sign = kf.n < 0 ? '-' : '';
  const abs = kf.abs();
  if (dec) {
    const s = decStr(abs);
    if (s !== null) return `e^(${sign}${s === '1' ? '' : s + '*'}${v})`;
  }
  const c = abs.n === 1 ? '' : `${abs.n}*`;
  if (abs.d === 1) return `e^(${sign}${c}${v})`;
  return `e^(${sign}${c}${v}/${abs.d})`;
}

/** Número como texto del enunciado (decimal con punto, sin ceros sobrantes). */
export function numStr(n: number): string {
  return fmt.num(Number(n.toFixed(8)));
}
