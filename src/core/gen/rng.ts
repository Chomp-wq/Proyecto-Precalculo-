/**
 * RNG determinista (mulberry32). Misma semilla ⇒ misma secuencia, siempre.
 * Implementa exactamente la interfaz `Rng` de `@/core/types`.
 */
import type { Rng } from '../types';

/**
 * Convierte un texto en una semilla de 32 bits (hash tipo xmur3).
 * @example hashSeed('tema/lineales#7') // → 2891347655 (siempre el mismo)
 */
export function hashSeed(text: string): number {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

function seedToState(seed: number | string): number {
  if (typeof seed === 'string') return hashSeed(seed);
  if (!Number.isFinite(seed)) throw new Error(`createRng: semilla no válida (${seed})`);
  if (!Number.isInteger(seed)) return hashSeed(String(seed));
  const low = seed >>> 0;
  const high = Math.floor(seed / 4294967296) >>> 0;
  return (low ^ Math.imul(high, 0x9e3779b1)) >>> 0;
}

function assertInts(fn: string, ...vals: number[]): void {
  for (const v of vals) {
    if (!Number.isInteger(v)) throw new Error(`${fn}: se esperaba un entero y llegó ${v}`);
  }
}

/** Conjunto de enteros de `exclude` que caen dentro de [min, max]. */
function excludedIn(min: number, max: number, exclude: readonly number[]): Set<number> {
  const s = new Set<number>();
  for (const e of exclude) if (Number.isInteger(e) && e >= min && e <= max) s.add(e);
  return s;
}

/**
 * Crea un generador pseudoaleatorio con semilla (número o texto).
 * @example
 * const rng = createRng('lineales:42');
 * rng.int(1, 6);          // → un entero de 1 a 6, siempre el mismo con esta semilla
 * rng.intNZ(-9, 9);       // → entero no nulo
 * rng.pick(['a', 'b']);   // → 'a' o 'b'
 */
export function createRng(seed: number | string): Rng {
  let a = seedToState(seed);

  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number => {
    assertInts('rng.int', min, max);
    if (min > max) throw new Error(`rng.int: rango vacío [${min}, ${max}]`);
    return Math.floor(next() * (max - min + 1)) + min;
  };

  const intNZ = (min: number, max: number, exclude: number[] = []): number => {
    assertInts('rng.intNZ', min, max);
    if (min > max) throw new Error(`rng.intNZ: rango vacío [${min}, ${max}]`);
    const ex = excludedIn(min, max, [0, ...exclude]);
    const avail = max - min + 1 - ex.size;
    if (avail <= 0) {
      throw new Error(`rng.intNZ: no hay valores posibles en [${min}, ${max}] sin el 0 ni ${JSON.stringify(exclude)}`);
    }
    let v = min + int(0, avail - 1);
    for (const e of [...ex].sort((x, y) => x - y)) if (e <= v) v++;
    return v;
  };

  const pick = <T,>(items: readonly T[]): T => {
    if (items.length === 0) throw new Error('rng.pick: la lista está vacía');
    return items[Math.floor(next() * items.length)];
  };

  const shuffle = <T,>(items: readonly T[]): T[] => {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  const pickN = <T,>(items: readonly T[], n: number): T[] => {
    assertInts('rng.pickN', n);
    if (n < 0) throw new Error(`rng.pickN: n negativo (${n})`);
    if (n > items.length) {
      throw new Error(`rng.pickN: se piden ${n} elementos distintos pero solo hay ${items.length}`);
    }
    const out = items.slice();
    for (let i = 0; i < n; i++) {
      const j = i + Math.floor(next() * (out.length - i));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out.slice(0, n);
  };

  const distinctInts = (n: number, min: number, max: number, exclude: number[] = []): number[] => {
    assertInts('rng.distinctInts', n, min, max);
    if (n < 0) throw new Error(`rng.distinctInts: n negativo (${n})`);
    if (min > max) throw new Error(`rng.distinctInts: rango vacío [${min}, ${max}]`);
    const ex = excludedIn(min, max, exclude);
    const avail = max - min + 1 - ex.size;
    if (n > avail) {
      throw new Error(`rng.distinctInts: se piden ${n} enteros distintos pero en [${min}, ${max}] solo hay ${avail} disponibles`);
    }
    if (max - min + 1 <= 200000) {
      const pool: number[] = [];
      for (let v = min; v <= max; v++) if (!ex.has(v)) pool.push(v);
      return pickN(pool, n);
    }
    const seen = new Set<number>();
    const out: number[] = [];
    let guard = 0;
    while (out.length < n) {
      if (++guard > 1e6 + 20 * n) throw new Error('rng.distinctInts: no se pudo completar la selección');
      const v = int(min, max);
      if (ex.has(v) || seen.has(v)) continue;
      seen.add(v);
      out.push(v);
    }
    return out;
  };

  const decimal = (min: number, max: number, decimals: number): number => {
    assertInts('rng.decimal', decimals);
    if (decimals < 0 || decimals > 12) throw new Error(`rng.decimal: cifras fuera de rango (${decimals})`);
    const f = 10 ** decimals;
    const lo = Math.ceil(min * f - 1e-9);
    const hi = Math.floor(max * f + 1e-9);
    if (!(lo <= hi)) throw new Error(`rng.decimal: no hay valores con ${decimals} cifras en [${min}, ${max}]`);
    return Number((int(lo, hi) / f).toFixed(decimals));
  };

  return {
    next,
    int,
    intNZ,
    pick,
    pickN,
    shuffle,
    bool: (p = 0.5) => next() < p,
    sign: () => (next() < 0.5 ? 1 : -1),
    distinctInts,
    decimal,
  };
}
