import { CARDS, type CardId, type Rarity } from '../core/cards';
import type { Dif } from '../core/control';
import { Rng } from '../core/rng';
import { unlockedCards } from './leagues';

export interface Reward {
  chest: boolean;                       // hay cofre (solo al ganar)
  chestName: string;
  coins: number;
  coinParts: { base: number; crowns: number; bonus: number };
  cards: Array<[CardId, number]>;       // copias por carta, en orden estable
}

const DIF_MULT: Record<Dif, number> = { facil: 0.6, normal: 1, dificil: 1.5 };
const WEIGHT: Record<Rarity, number> = { comun: 62, especial: 26, epica: 10, legendaria: 2 };
const COPIES: Record<Rarity, [number, number]> = { comun: [4, 7], especial: [2, 4], epica: [1, 2], legendaria: [1, 1] };
export const COIN_PER_CROWN = 10, COIN_TRIPLE = 25;

/** Premio de una partida contra el bot. Todo sale de la semilla: misma semilla, mismo cofre. */
export function makeReward(seed: number, o: { league: number; dif: Dif; crowns: number; won: boolean; chestName?: string }): Reward {
  const rng = new Rng((seed ^ 0x9e3779b1) >>> 0);
  const crowns = Math.max(0, Math.min(3, Math.floor(o.crowns)));
  const m = DIF_MULT[o.dif];
  if (!o.won) {
    const coins = 4 + 3 * crowns;
    return { chest: false, chestName: '', coins, coinParts: { base: coins, crowns: 0, bonus: 0 }, cards: [] };
  }
  const base = Math.round((24 + 6 * o.league) * m);
  const cr = Math.round(COIN_PER_CROWN * crowns * m);
  const bonus = crowns >= 3 ? Math.round(COIN_TRIPLE * m) : 0;
  const pool = unlockedCards(o.league);
  const got = new Map<CardId, number>();
  const draws = 3 + crowns + (o.dif === 'dificil' ? 1 : 0) - (o.dif === 'facil' ? 1 : 0);
  for (let i = 0; i < draws; i++) {
    const rar = pickRarity(rng, pool, o.league);
    const cands = pool.filter((id) => CARDS[id].rarity === rar);
    const id = cands[Math.floor(rng.next() * cands.length)];
    const [a, b] = COPIES[rar];
    got.set(id, (got.get(id) ?? 0) + rng.int(a, b));
  }
  const cards = [...got.entries()].sort((x, y) => pool.indexOf(x[0]) - pool.indexOf(y[0]));
  return { chest: true, chestName: o.chestName ?? 'Cofre', coins: base + cr + bonus, coinParts: { base, crowns: cr, bonus }, cards };
}

function pickRarity(rng: Rng, pool: readonly CardId[], league: number): Rarity {
  const present = (Object.keys(WEIGHT) as Rarity[]).filter((r) => pool.some((id) => CARDS[id].rarity === r));
  // las ligas altas reparten un poco más de cartas raras
  const w = present.map((r) => WEIGHT[r] * (r === 'epica' || r === 'legendaria' ? 1 + 0.25 * league : 1));
  let x = rng.next() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < present.length; i++) { x -= w[i]; if (x < 0) return present[i]; }
  return present[present.length - 1];
}
