import { CARDS, MAX_LEVEL, type CardId, type Levels } from '../core/cards';
import type { Dif } from '../core/control';
import { Rng } from '../core/rng';
import { avgCost, DECK_SIZE } from './decks';
import { LEAGUES, leagueAt, unlockedCards } from './leagues';
import { clampLevel } from './levels';

const DIF_OFFSET: Record<Dif, number> = { facil: -1, normal: 0, dificil: 1 };

/** Nivel base del rival: sube con el rango del jugador y se mueve ±1 según la dificultad. */
export function rivalLevel(rank: number, dif: Dif): number {
  const base = 1 + Math.round(((MAX_LEVEL - 1) * Math.min(1, Math.max(0, rank) / 3200)));
  return clampLevel(base + DIF_OFFSET[dif]);
}

export interface Rival { deck: CardId[]; levels: Levels; level: number; league: number }
/** Mazo y niveles del bot según el rango del jugador. Determinista con la semilla. */
export function makeRival(rank: number, dif: Dif, seed: number, playerAvg?: number): Rival {
  const rng = new Rng(seed ^ 0x5bd1e995);
  const league = leagueAt(rank);
  const pool = unlockedCards(league);
  let best: CardId[] = pool.slice(0, DECK_SIZE), bestScore = Infinity;
  for (let i = 0; i < 60; i++) {
    const deck = rng.shuffle(pool).slice(0, DECK_SIZE);
    const cheap = deck.filter((id) => CARDS[id].cost <= 3).length;
    const score = Math.abs(avgCost(deck) - 3.6) + (cheap < 3 ? 2 : 0) + (deck.some((id) => CARDS[id].air || CARDS[id].hits === 'todo') ? 0 : 1);
    if (score < bestScore) { bestScore = score; best = deck; }
    if (score < 0.35) break;
  }
  // el nivel sigue al rango y se acerca al promedio del mazo del jugador
  const byRank = rivalLevel(rank, dif);
  const level = playerAvg === undefined ? byRank : clampLevel(Math.round((byRank + playerAvg + DIF_OFFSET[dif]) / 2));
  const levels: Levels = {};
  for (const id of best) levels[id] = clampLevel(level + (rng.chance(0.25) ? (rng.chance(0.5) ? 1 : -1) : 0));
  return { deck: best, levels, level, league };
}
export const leagueName = (rank: number): string => LEAGUES[leagueAt(rank)].nombre;
