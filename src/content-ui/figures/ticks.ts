/* Marcas "bonitas" para los ejes (1, 2, 5 × 10ⁿ) y su formato. Funciones puras. */

/** Redondea para eliminar ruido de punto flotante (0.30000000000000004 → 0.3). */
export function clean(v: number): number {
  return Math.abs(v) < 1e-12 ? 0 : parseFloat(v.toPrecision(12));
}

/** Paso "bonito" (1, 2, 5 × 10ⁿ) para que `span` tenga cerca de `target` marcas. */
export function niceStep(span: number, target = 7): number {
  if (!(span > 0) || !isFinite(span)) return 1;
  const raw = span / Math.max(1, target);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  const f = n <= 1.4 ? 1 : n <= 3.2 ? 2 : n <= 7.2 ? 5 : 10;
  return clean(f * mag);
}

/** Valores múltiplos de `step` dentro de [min, max] (con tolerancia en los bordes). */
export function ticksIn(min: number, max: number, step: number): number[] {
  if (!(step > 0) || !(max > min)) return [];
  const eps = step * 1e-6;
  const out: number[] = [];
  const k0 = Math.ceil((min - eps) / step);
  const k1 = Math.floor((max + eps) / step);
  if (k1 - k0 > 400) return out;
  for (let k = k0; k <= k1; k++) out.push(clean(k * step));
  return out;
}

/** Marcas con ~`target` elementos. */
export function niceTicks(min: number, max: number, target = 7): { step: number; values: number[] } {
  const step = niceStep(max - min, target);
  return { step, values: ticksIn(min, max, step) };
}

/** Texto de una marca numérica con el signo menos tipográfico. */
export function formatTick(v: number, step: number): string {
  if (Math.abs(v) < step * 1e-9) return '0';
  const decimals = Math.min(8, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));
  let s = v.toFixed(decimals);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s.replace('-', '−');
}

/** Paso en múltiplos de π (en unidades de π: 1/4, 1/2, 1, 2, 4…) para ~`target` marcas. */
export function piStep(span: number, target = 7): number {
  const raw = span / Math.PI / Math.max(1, target);
  const cands = [0.25, 0.5, 1, 2, 4, 8, 16];
  for (const c of cands) if (c >= raw * 0.85) return c;
  return 32;
}

/** Marcas en múltiplos de `stepPi`·π dentro de [min, max]. Devuelve `k` (número de pasos) y el valor. */
export function piTicksIn(min: number, max: number, stepPi: number): { k: number; value: number }[] {
  const step = stepPi * Math.PI;
  const eps = 1e-6;
  const out: { k: number; value: number }[] = [];
  const k0 = Math.ceil(min / step - eps);
  const k1 = Math.floor(max / step + eps);
  if (k1 - k0 > 200) return out;
  for (let k = k0; k <= k1; k++) out.push({ k, value: k * step });
  return out;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return Math.abs(a);
}

/** Rótulo de k·(num/den)·π: "π", "3π/2", "−π/4", "0". `stepPi` es 1/den o un entero. */
export function piLabel(k: number, stepPi: number): string {
  if (k === 0) return '0';
  // numerador/denominador de k·stepPi
  let num: number;
  let den: number;
  if (stepPi >= 1) {
    num = k * stepPi;
    den = 1;
  } else {
    den = Math.round(1 / stepPi);
    num = k;
  }
  const g = gcd(num, den);
  num /= g;
  den /= g;
  const sign = num < 0 ? '−' : '';
  const a = Math.abs(num);
  const head = a === 1 ? 'π' : `${a}π`;
  return den === 1 ? `${sign}${head}` : `${sign}${head}/${den}`;
}
