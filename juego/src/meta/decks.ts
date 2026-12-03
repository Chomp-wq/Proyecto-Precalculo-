import { CARDS, type CardId } from '../core/cards';

export const DECK_SIZE = 8;
export const DECK_SLOTS = 3;

export const avgCost = (deck: readonly CardId[]): number =>
  deck.length ? deck.reduce((a, id) => a + (CARDS[id]?.cost ?? 0), 0) / deck.length : 0;

export function isValidDeck(deck: readonly CardId[], unlocked: readonly CardId[]): boolean {
  return deck.length === DECK_SIZE && new Set(deck).size === DECK_SIZE && deck.every((id) => unlocked.includes(id));
}

/** Deja un mazo válido: conserva las cartas buenas en su orden, quita repetidas o bloqueadas y completa hasta 8. */
export function sanitizeDeck(deck: readonly unknown[], unlocked: readonly CardId[], fallback: readonly CardId[] = []): CardId[] {
  const out: CardId[] = [];
  const ok = (x: unknown): x is CardId => typeof x === 'string' && unlocked.includes(x as CardId) && !out.includes(x as CardId);
  for (const x of deck) if (out.length < DECK_SIZE && ok(x)) out.push(x);
  for (const x of fallback) if (out.length < DECK_SIZE && ok(x)) out.push(x);
  const byCost = [...unlocked].sort((a, b) => CARDS[a].cost - CARDS[b].cost);
  for (const x of byCost) if (out.length < DECK_SIZE && ok(x)) out.push(x);
  return out;
}

/** Cambia la carta de la ranura `slot` por `id`. Si `id` ya está en el mazo, intercambia posiciones. Si algo no es válido, devuelve el mismo mazo. */
export function setSlot(deck: readonly CardId[], slot: number, id: CardId, unlocked: readonly CardId[]): CardId[] {
  if (slot < 0 || slot >= deck.length || !unlocked.includes(id)) return deck.slice();
  const out = deck.slice();
  const at = out.indexOf(id);
  if (at >= 0) { out[at] = out[slot]; }
  out[slot] = id;
  return out;
}
