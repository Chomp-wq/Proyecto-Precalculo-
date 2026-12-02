/**
 * Utilidades compartidas por los temas del paquete `exponenciales-a`
 * (funciones exponenciales, número e, definición de logaritmo, funciones logarítmicas y leyes).
 */
import { r, fmt, Frac, roundTo, evaluate } from '@/content/kit';

/** `\log_{b}(arg)` en LaTeX. */
export const logTex = (base: number | string, arg: number | string): string => r`\log_{${base}}(${arg})`;

/** `log_b(arg)` en sintaxis del motor (base entera sin paréntesis; en otro caso, entre paréntesis). */
export const logEx = (base: number | Frac, arg: number | string): string => {
  const b = base instanceof Frac ? (base.isInt() ? base.toNumber() : null) : base;
  return b !== null ? `log_${b}(${arg})` : `log_(${(base as Frac).toExpr()})(${arg})`;
};

/** LaTeX de una base: entero o fracción entre paréntesis grandes. */
export const baseTex = (b: Frac | number): string => {
  const f = b instanceof Frac ? b : Frac.of(b);
  return f.isInt() ? fmt.num(f) : r`\left(${f.toLatex()}\right)`;
};

/** `base^{e}` en LaTeX (base positiva, entera o fraccionaria). */
export const powTex = (b: Frac | number, e: string | number): string =>
  e === 1 || e === '1' ? baseTex(b) : `${baseTex(b)}^{${e}}`;

/** Base en sintaxis del motor, entre paréntesis si es fracción. */
export const baseEx = (b: Frac | number): string => {
  const f = b instanceof Frac ? b : Frac.of(b);
  return f.isInt() ? `${f.toNumber()}` : `(${f.toExpr()})`;
};

/** Porcentaje en LaTeX a partir de una tasa decimal (0.045 → `4.5\%`). */
export const pctTex = (rate: number): string => r`${fmt.num(roundTo(rate * 100, 4))}\%`;

/** ¿Dos funciones de x coinciden en varios puntos? (para comprobar que un distractor no es correcto) */
export function sameFn(e1: string, e2: string): boolean {
  for (const x of [0.5, 1, 2, 3.5, -1.5]) {
    const a = evaluate(e1, { x });
    const b = evaluate(e2, { x });
    if (!(Math.abs(a - b) > 1e-9 * Math.max(1, Math.abs(a)))) continue;
    return false;
  }
  return true;
}
