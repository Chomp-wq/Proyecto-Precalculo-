/**
 * Rejilla de un deslizador. El `<input type="range">` trabaja con el índice del paso (0…n): si trabajara con
 * el valor, un paso irracional como π/16 haría que el navegador descartara por redondeo el último (nunca se
 * llegaba a 2π). El último índice es exactamente `max`.
 */

/** Cuántos pasos hay de `min` a `max`. */
export function sliderCount(min: number, max: number, step: number): number {
  if (!(step > 0) || !(max > min)) return 0;
  // Un sobrante menor que una centésima de paso es redondeo (o un máximo escrito como 6.2832), no otro paso.
  return Math.max(1, Math.ceil((max - min) / step - 0.01));
}

/** Valor del paso `k`, sin las colas de la aritmética de punto flotante. */
export function sliderValue(min: number, max: number, step: number, k: number): number {
  if (k >= sliderCount(min, max, step)) return max;
  if (k <= 0) return min;
  const v = Number((min + k * step).toPrecision(15));
  return Math.abs(v) < step * 1e-9 ? 0 : v;
}

/** Paso más cercano a `v` (para colocar el control). */
export function sliderIndex(min: number, max: number, step: number, v: number): number {
  const n = sliderCount(min, max, step);
  if (n === 0 || v >= max) return n;
  return Math.min(n, Math.max(0, Math.round((v - min) / step)));
}
