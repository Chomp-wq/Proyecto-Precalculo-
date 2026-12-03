import type { CardId, Levels } from '../core/cards';
import { clampLevel, equalLevels } from './levels';
import { LEAGUES } from './leagues';
import type { ThemeId } from '../app/art/themes';
import { type Profile } from './profile';

export interface DuoSetup { decks: [CardId[], CardId[]]; levels: [Levels, Levels]; theme: ThemeId; level: number }
/** Configura el modo 2 jugadores: cada uno con un mazo guardado y los niveles igualados para ambos. */
export function duoSetup(p: Profile, slots: [number, number], level: number, theme?: ThemeId): DuoSetup {
  const decks: [CardId[], CardId[]] = [p.decks[slots[0]].slice(), p.decks[slots[1]].slice()];
  const lv = equalLevels(decks, level);
  return { decks, levels: [{ ...lv }, { ...lv }], theme: theme ?? LEAGUES[p.bestLeague].theme, level: clampLevel(level) };
}
