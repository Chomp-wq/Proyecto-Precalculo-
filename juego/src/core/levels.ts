import { Fr, fr, eq, val } from './frac';
import { FAMILIES, Family, paramValues } from './families';
import { mulberry32, randInt } from './rng';

export interface Star { x: Fr; y: Fr }
export interface Level {
  world: number; level: number; seed: number;
  target: number[]; start: number[]; stars: Star[]; par: number;
}
export const WIN = 6;       // ventana visible: −6…6
export const STAR_MAX = 5;  // las estrellas caen en |x|,|y| ≤ 5
export const LEVELS_PER_WORLD = 8;

export const passes = (f: Family, idx: number[], s: Star): boolean => {
  const y = f.exact(paramValues(f, idx), s.x);
  return y !== null && eq(y, s.y);
};
export const isSolved = (lv: Level, idx: number[]): boolean => {
  const f = FAMILIES[lv.world];
  return lv.stars.every((s) => passes(f, idx, s));
};
export const distance = (a: number[], b: number[]) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);

function* combos(f: Family): Generator<number[]> {
  const n = f.params.length;
  const idx = new Array(n).fill(0);
  for (;;) {
    yield idx.slice();
    let k = n - 1;
    while (k >= 0 && ++idx[k] === f.params[k].vals.length) idx[k--] = 0;
    if (k < 0) return;
  }
}
/** Cuántas combinaciones de parámetros pasan por todas las estrellas. */
export function countSolutions(f: Family, stars: Star[], limit = 2): number {
  let c = 0;
  for (const idx of combos(f)) {
    if (stars.every((s) => passes(f, idx, s)) && ++c >= limit) return c;
  }
  return c;
}

export const campaignSeed = (world: number, level: number) => (world + 1) * 7919 + level * 104729 + 17;

/** Genera un nivel resoluble. `difficulty` 0…7. */
export function generateLevel(world: number, difficulty: number, seed: number): Level {
  const f = FAMILIES[world];
  const r = mulberry32(seed);
  let nStars = difficulty < 2 ? 2 : difficulty < 5 ? 3 : 4;
  for (let attempt = 0; ; attempt++) {
    if (attempt > 0 && attempt % 150 === 0 && nStars < 4) nStars++;
    const target = f.params.map((p) => randInt(r, 0, p.vals.length - 1));
    const pv = paramValues(f, target);
    const cand: Star[] = [];
    for (let k = -STAR_MAX * f.xDiv; k <= STAR_MAX * f.xDiv; k++) {
      const x = fr(k, f.xDiv);
      const y = f.exact(pv, x);
      if (y && y.d === 1 && Math.abs(y.n) <= STAR_MAX) cand.push({ x, y });
    }
    if (cand.length < nStars) continue;
    const stars: Star[] = [];
    while (stars.length < nStars) stars.push(cand.splice(Math.floor(r() * cand.length), 1)[0]);
    stars.sort((a, b) => val(a.x) - val(b.x));
    if (countSolutions(f, stars) !== 1) continue;
    // Estado inicial: distancia cercana a la deseada (crece con la dificultad).
    const want = 1 + difficulty;
    let start: number[] | null = null;
    for (let t = 0; t < 300 && !start; t++) {
      const s = f.params.map((p) => randInt(r, 0, p.vals.length - 1));
      const d = distance(s, target);
      if (d >= 1 && (Math.abs(d - want) <= (t < 150 ? 0 : 1))) start = s;
    }
    if (!start) continue;
    return { world, level: difficulty, seed, target, start, stars, par: distance(start, target) };
  }
}

/** Camino mínimo: lista de (parámetro, dirección). */
export function minimalPath(lv: Level): { k: number; d: 1 | -1 }[] {
  const path: { k: number; d: 1 | -1 }[] = [];
  lv.target.forEach((t, k) => {
    const d = t > lv.start[k] ? 1 : -1;
    for (let i = 0; i < Math.abs(t - lv.start[k]); i++) path.push({ k, d });
  });
  return path;
}

/** Estrellas (1–3) según movimientos frente al par; cada pista resta una (mínimo 1). */
export function scoreStars(moves: number, par: number, hints = 0): number {
  const s = moves <= par ? 3 : moves <= Math.ceil(par * 1.5) + 1 ? 2 : 1;
  return Math.max(1, s - hints);
}
