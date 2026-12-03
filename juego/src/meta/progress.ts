import type { CardId } from '../core/cards';
import type { Dif } from '../core/control';
import { applyRank, leagueAt, LEAGUES, rankDelta, type Outcome } from './leagues';
import { upgradeCost } from './levels';
import { levelOf, type Profile } from './profile';
import { makeReward, type Reward } from './rewards';

export interface MatchSummary {
  mode: 'bot' | 'duo'; dif: Dif; winner: 0 | 1 | null; crowns: [number, number];
  retosOk: number; retosTotal: number; bestStreak: number;   // sumados de los jugadores humanos
}
export interface MatchOutcome {
  outcome: Outcome;
  rankBefore: number; rankAfter: number; delta: number;
  leagueBefore: number; leagueAfter: number;
  promoted: boolean; newCards: CardId[];
  reward: Reward | null;
}

/** Aplica al perfil el resultado de una partida: estadísticas, récord, rango, monedas y copias del cofre. */
export function applyMatch(p: Profile, m: MatchSummary, seed: number): MatchOutcome {
  const outcome: Outcome = m.winner === 0 ? 'win' : m.winner === 1 ? 'lose' : 'draw';
  const s = p.stats;
  s.games++; s.retosOk += m.retosOk; s.retosTotal += m.retosTotal; s.bestStreak = Math.max(s.bestStreak, m.bestStreak);
  const before = { rank: p.rank, league: leagueAt(p.rank) };
  const out: MatchOutcome = { outcome, rankBefore: before.rank, rankAfter: before.rank, delta: 0, leagueBefore: before.league, leagueAfter: before.league, promoted: false, newCards: [], reward: null };
  if (m.mode === 'duo') {
    if (m.winner === 0) p.duo.p1++; else if (m.winner === 1) p.duo.p2++; else p.duo.d++;
    return out;
  }
  const r = p.rec[m.dif];
  if (outcome === 'win') { r.w++; s.wins++; } else if (outcome === 'lose') r.l++; else r.d++;
  s.crowns += m.crowns[0];
  const ch = applyRank(p.rank, p.bestLeague, rankDelta(outcome, m.dif));
  p.rank = ch.rank; p.bestLeague = ch.bestLeague; p.bestRank = Math.max(p.bestRank, ch.rank);
  const reward = makeReward(seed, { league: before.league, dif: m.dif, crowns: m.crowns[0], won: outcome === 'win', chestName: `Cofre de ${LEAGUES[before.league].nombre}` });
  p.coins += reward.coins;
  for (const [id, n] of reward.cards) p.collection[id].copies += n;
  Object.assign(out, { rankAfter: ch.rank, delta: ch.delta, leagueAfter: leagueAt(ch.rank), promoted: ch.promoted, newCards: ch.newCards, reward });
  return out;
}

export type UpgradeResult = { ok: true; level: number } | { ok: false; reason: 'bloqueada' | 'maximo' | 'copias' | 'monedas' };
/** ¿Se puede mejorar? Devuelve el motivo si no. */
export function canUpgrade(p: Profile, id: CardId, unlocked: readonly CardId[]): UpgradeResult {
  if (!unlocked.includes(id)) return { ok: false, reason: 'bloqueada' };
  const lv = levelOf(p, id), cost = upgradeCost(id, lv);
  if (!cost) return { ok: false, reason: 'maximo' };
  if (p.collection[id].copies < cost.copies) return { ok: false, reason: 'copias' };
  if (p.coins < cost.coins) return { ok: false, reason: 'monedas' };
  return { ok: true, level: lv + 1 };
}
/** Sube la carta un nivel gastando copias y monedas. */
export function upgradeCard(p: Profile, id: CardId, unlocked: readonly CardId[]): UpgradeResult {
  const c = canUpgrade(p, id, unlocked);
  if (!c.ok) return c;
  const cost = upgradeCost(id, levelOf(p, id))!;
  p.collection[id].copies -= cost.copies; p.coins -= cost.coins; p.collection[id].level = c.level;
  return c;
}
