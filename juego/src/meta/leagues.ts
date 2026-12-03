import { CARDS, CARD_IDS, DEFAULT_DECK, type CardId } from '../core/cards';
import type { Dif } from '../core/control';
import type { ThemeId } from '../app/art/themes';

export interface League {
  id: string;
  nombre: string;
  minRank: number;
  theme: ThemeId;
  unlocks: CardId[];
  lema: string;
  color: string;
}

/** Cartas preferidas por liga (después de la inicial). Los ids que no existan se ignoran y las cartas sobrantes se reparten solas. */
const PLAN: string[][] = [
  [],
  ['raiz', 'elipse', 'valorabs'],
  ['derivada', 'traslacion', 'sucesion'],
  ['logaritmo', 'matriz'],
  ['pi', 'infinito'],
];
const BASE: Array<Omit<League, 'unlocks'>> = [
  { id: 'plano', nombre: 'Plano Cartesiano', minRank: 0, theme: 'plano', lema: 'Puntos, rectas y parábolas: donde empieza todo.', color: '#6f9bff' },
  { id: 'conicas', nombre: 'Valle de las Cónicas', minRank: 400, theme: 'conicas', lema: 'Elipses, raíces y valores absolutos.', color: '#b57bff' },
  { id: 'ondas', nombre: 'Mar de Ondas', minRank: 900, theme: 'ondas', lema: 'Cambio, desplazamientos y sucesiones.', color: '#3de0c0' },
  { id: 'logaritmos', nombre: 'Torre Logarítmica', minRank: 1500, theme: 'logaritmos', lema: 'Logaritmos, matrices y crecimiento.', color: '#ffb347' },
  { id: 'infinito', nombre: 'Cumbre del Infinito', minRank: 2200, theme: 'infinito', lema: 'Límites, π e infinitos: la cima.', color: '#ffe066' },
];

/** Reparte las cartas entre las ligas: la primera trae el mazo inicial (8 cartas) y el resto sigue el plan. */
function buildUnlocks(): CardId[][] {
  const known = (xs: readonly string[]) => xs.filter((x): x is CardId => x in CARDS);
  const used = new Set<CardId>();
  const take = (xs: CardId[]) => xs.filter((x) => !used.has(x) && (used.add(x), true));
  const out: CardId[][] = BASE.map(() => []);
  out[0] = take(known(DEFAULT_DECK));
  const byCost = (a: CardId, b: CardId) => CARDS[a].cost - CARDS[b].cost || CARD_IDS.indexOf(a) - CARD_IDS.indexOf(b);
  // si el mazo inicial viniera corto, se completa con las cartas más baratas
  for (const id of [...CARD_IDS].sort(byCost)) { if (out[0].length >= 8) break; if (!used.has(id)) { used.add(id); out[0].push(id); } }
  for (let i = 1; i < BASE.length; i++) out[i] = take(known(PLAN[i] ?? []));
  const rest = CARD_IDS.filter((id) => !used.has(id)).sort(byCost);
  rest.forEach((id, k) => out[1 + Math.floor((k * (BASE.length - 1)) / rest.length)].push(id));
  return out;
}
const UNLOCKS = buildUnlocks();
export const LEAGUES: League[] = BASE.map((b, i) => ({ ...b, unlocks: UNLOCKS[i] }));
export const START_CARDS: CardId[] = LEAGUES[0].unlocks.slice();

/** Índice de la liga que corresponde a un rango. */
export function leagueAt(rank: number): number {
  let k = 0;
  LEAGUES.forEach((l, i) => { if (rank >= l.minRank) k = i; });
  return k;
}
/** Cartas desbloqueadas al haber alcanzado la liga `best` (se conservan aunque el rango baje). */
export function unlockedCards(best: number): CardId[] {
  return LEAGUES.slice(0, Math.max(0, Math.min(best, LEAGUES.length - 1)) + 1).flatMap((l) => l.unlocks);
}
/** Índice de la liga que desbloquea una carta (−1 si ninguna). */
export const leagueOfCard = (id: CardId): number => LEAGUES.findIndex((l) => l.unlocks.includes(id));

/** Progreso hacia la siguiente liga: 0 a 1 (1 si ya es la última). */
export function leagueProgress(rank: number): { idx: number; next: League | null; pct: number; missing: number } {
  const idx = leagueAt(rank), cur = LEAGUES[idx], next = LEAGUES[idx + 1] ?? null;
  if (!next) return { idx, next, pct: 1, missing: 0 };
  return { idx, next, pct: (rank - cur.minRank) / (next.minRank - cur.minRank), missing: next.minRank - rank };
}

// ---------- rango ----------
export type Outcome = 'win' | 'lose' | 'draw';
/** Puntos de rango por resultado y dificultad: ganar ≈ +30 y perder ≈ −20 en Normal. */
export const RANK_WIN: Record<Dif, number> = { facil: 20, normal: 30, dificil: 40 };
export const RANK_LOSS: Record<Dif, number> = { facil: 25, normal: 20, dificil: 15 };
export const rankDelta = (o: Outcome, dif: Dif): number => (o === 'win' ? RANK_WIN[dif] : o === 'lose' ? -RANK_LOSS[dif] : 0);

/** Piso de rango: no se puede caer más de una liga por debajo de la más alta alcanzada. */
export const rankFloor = (bestLeague: number): number => LEAGUES[Math.max(0, bestLeague - 1)].minRank;

export interface RankChange { rank: number; bestLeague: number; delta: number; promoted: boolean; newCards: CardId[] }
/** Aplica un cambio de rango: nunca baja de 0 ni del piso de liga, y sube `bestLeague` al cruzar una liga nueva. */
export function applyRank(rank: number, bestLeague: number, delta: number): RankChange {
  const floor = Math.min(rank, rankFloor(bestLeague));
  const next = Math.max(floor, 0, rank + delta);
  const lg = leagueAt(next);
  const promoted = lg > bestLeague;
  const newCards = promoted ? LEAGUES.slice(bestLeague + 1, lg + 1).flatMap((l) => l.unlocks) : [];
  return { rank: next, bestLeague: Math.max(bestLeague, lg), delta: next - rank, promoted, newCards };
}
