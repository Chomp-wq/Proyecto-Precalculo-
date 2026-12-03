import { CARD_IDS, DEFAULT_DECK, MAX_LEVEL, type CardId, type Levels } from '../core/cards';
import { DECK_SIZE, DECK_SLOTS, sanitizeDeck } from './decks';
import { LEAGUES, START_CARDS, leagueAt, unlockedCards } from './leagues';
import { clampLevel } from './levels';

export interface Rec { w: number; l: number; d: number }
export interface Owned { copies: number; level: number }
export interface Profile {
  v: 2;
  sound: boolean; vib: boolean;
  coins: number;
  rank: number; bestRank: number; bestLeague: number;
  collection: Record<string, Owned>;     // por carta
  decks: CardId[][];                     // 3 mazos de 8
  active: number;                        // mazo activo (0 a 2)
  rec: Record<string, Rec>;              // por dificultad
  duo: { p1: number; p2: number; d: number };
  duoLevel: number;                      // nivel igualado del modo 2 jugadores
  stats: { games: number; wins: number; retosOk: number; retosTotal: number; bestStreak: number; crowns: number };
}

export const PROFILE_VERSION = 2;
export const DEFAULT_DUO_LEVEL = Math.min(5, MAX_LEVEL);

export function defaultProfile(): Profile {
  const collection: Record<string, Owned> = {};
  for (const id of CARD_IDS) collection[id] = { copies: 0, level: 1 };
  const base = sanitizeDeck(DEFAULT_DECK, START_CARDS, START_CARDS);
  return {
    v: PROFILE_VERSION, sound: true, vib: true, coins: 0,
    rank: 0, bestRank: 0, bestLeague: 0,
    collection, decks: [base.slice(), base.slice(), base.slice()], active: 0,
    rec: { facil: { w: 0, l: 0, d: 0 }, normal: { w: 0, l: 0, d: 0 }, dificil: { w: 0, l: 0, d: 0 } },
    duo: { p1: 0, p2: 0, d: 0 }, duoLevel: DEFAULT_DUO_LEVEL,
    stats: { games: 0, wins: 0, retosOk: 0, retosTotal: 0, bestStreak: 0, crowns: 0 },
  };
}

const rec = (o: unknown): Record<string, unknown> => (o && typeof o === 'object' ? (o as Record<string, unknown>) : {});
const num = (x: unknown, def: number, min = 0, max = Infinity): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(min, Math.min(max, Math.floor(x))) : def);
const bool = (x: unknown, def: boolean): boolean => (typeof x === 'boolean' ? x : def);

/**
 * Convierte cualquier dato guardado en un perfil válido.
 * Acepta el formato v1 (sin `v`: solo ajustes, récords y estadísticas) y descarta lo que no sirva.
 */
export function migrate(raw: unknown): Profile {
  const d = defaultProfile();
  const o = rec(raw);
  d.sound = bool(o.sound, d.sound); d.vib = bool(o.vib, d.vib);
  const rr = rec(o.rec);
  for (const k of Object.keys(d.rec)) { const r = rec(rr[k]); d.rec[k] = { w: num(r.w, 0), l: num(r.l, 0), d: num(r.d, 0) }; }
  const du = rec(o.duo); d.duo = { p1: num(du.p1, 0), p2: num(du.p2, 0), d: num(du.d, 0) };
  const st = rec(o.stats);
  d.stats = { games: num(st.games, 0), wins: num(st.wins, 0), retosOk: num(st.retosOk, 0), retosTotal: num(st.retosTotal, 0), bestStreak: num(st.bestStreak, 0), crowns: num(st.crowns, 0) };
  if (o.v !== PROFILE_VERSION) return d;        // formato anterior: progreso nuevo, récords conservados
  d.coins = num(o.coins, 0);
  d.rank = num(o.rank, 0); d.bestRank = Math.max(d.rank, num(o.bestRank, 0));
  d.bestLeague = Math.min(LEAGUES.length - 1, Math.max(num(o.bestLeague, 0), leagueAt(d.bestRank)));
  const col = rec(o.collection);
  for (const id of CARD_IDS) { const c = rec(col[id]); d.collection[id] = { copies: num(c.copies, 0), level: clampLevel(num(c.level, 1, 1, MAX_LEVEL)) }; }
  const un = unlockedCards(d.bestLeague);
  const decks = Array.isArray(o.decks) ? o.decks : [];
  d.decks = Array.from({ length: DECK_SLOTS }, (_, i) => sanitizeDeck(Array.isArray(decks[i]) ? (decks[i] as unknown[]) : [], un, DEFAULT_DECK));
  d.active = num(o.active, 0, 0, DECK_SLOTS - 1);
  d.duoLevel = num(o.duoLevel, DEFAULT_DUO_LEVEL, 1, MAX_LEVEL);
  return d;
}

export const unlockedOf = (p: Profile): CardId[] => unlockedCards(p.bestLeague);
export const levelOf = (p: Profile, id: CardId): number => p.collection[id]?.level ?? 1;
/** Niveles del jugador para las cartas de un mazo (el resto queda en 1). */
export function levelsOf(p: Profile, deck: readonly CardId[]): Levels {
  const out: Levels = {};
  for (const id of deck) out[id] = levelOf(p, id);
  return out;
}
export const activeDeck = (p: Profile): CardId[] => p.decks[p.active].slice();
export { DECK_SIZE };
