import { CARDS, MAX_LEVEL, levelMult, type CardId, type Levels, type Rarity } from '../core/cards';

/** Multiplicador de vida y daño de una carta a un nivel (tolera tanto `levelMult(nivel)` como `levelMult(id, nivel)`). */
export function statMult(id: CardId, level: number): number {
  const f = levelMult as unknown as (...a: unknown[]) => number;
  const lv = clampLevel(level);
  return f.length >= 2 ? f(id, lv) : f(lv);
}
export const clampLevel = (n: number): number => Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number.isFinite(n) ? n : 1)));

// ---------- costo de mejora ----------
const COPIES_BASE: Record<Rarity, number> = { comun: 2, especial: 2, epica: 2, legendaria: 1 };
const COPIES_GROWTH: Record<Rarity, number> = { comun: 1.5, especial: 1.45, epica: 1.4, legendaria: 1.35 };
const COINS_BASE: Record<Rarity, number> = { comun: 25, especial: 60, epica: 150, legendaria: 400 };
const COINS_GROWTH = 1.55;

export interface UpgradeCost { copies: number; coins: number }
/** Costo de pasar de `level` a `level + 1`; null si ya está en el nivel máximo. Crece con la rareza y el nivel. */
export function upgradeCost(id: CardId, level: number): UpgradeCost | null {
  const lv = clampLevel(level);
  if (lv >= MAX_LEVEL) return null;
  const r = CARDS[id].rarity;
  return {
    copies: Math.ceil(COPIES_BASE[r] * Math.pow(COPIES_GROWTH[r], lv - 1)),
    coins: Math.round((COINS_BASE[r] * Math.pow(COINS_GROWTH, lv - 1)) / 5) * 5,
  };
}

/** Niveles iguales para todas las cartas de los mazos dados (modo 2 jugadores). */
export function equalLevels(decks: readonly (readonly CardId[])[], level: number): Levels {
  const out: Levels = {};
  const lv = clampLevel(level);
  for (const d of decks) for (const id of d) out[id] = lv;
  return out;
}
