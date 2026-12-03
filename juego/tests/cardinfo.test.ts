import { describe, expect, it } from 'vitest';
import { CARDS, CARD_IDS, MAX_LEVEL } from '../src/core/cards';
import { cardTypeLabel, speedLabel, statRows } from '../src/app/screens/cardinfo';
import { DECK_SIZE, deckSummary, isValidDeck, replaceCard } from '../src/meta/decks';
import { unlockedCards } from '../src/meta/leagues';
import { START_CARDS } from '../src/meta/leagues';

describe('textos de carta', () => {
  it('las 18 cartas tienen desc, rol e idea no vacíos', () => {
    expect(CARD_IDS.length).toBe(18);
    for (const id of CARD_IDS) {
      for (const k of ['desc', 'rol', 'idea'] as const) expect(CARDS[id][k].trim().length, `${id}.${k}`).toBeGreaterThan(10);
    }
  });
});

describe('ficha: filas de estadísticas', () => {
  const bad = /NaN|undefined|Infinity|null/;
  it('se arma para todas las cartas en nivel 1 y MAX_LEVEL, con y sin nivel siguiente', () => {
    for (const id of CARD_IDS) {
      for (const [lv, next] of [[1, undefined], [1, 2], [MAX_LEVEL, undefined], [MAX_LEVEL - 1, MAX_LEVEL]] as const) {
        const rows = statRows(id, lv, next);
        expect(rows.length, id).toBeGreaterThanOrEqual(3);
        for (const r of rows) { expect(r.label.length).toBeGreaterThan(0); expect(r.value).not.toMatch(bad); expect(r.value.length).toBeGreaterThan(0); }
        expect(cardTypeLabel(CARDS[id])).not.toMatch(bad);
      }
    }
  });
  it('muestra daño por segundo = daño ÷ intervalo, y «3 × vida» en enjambres', () => {
    const p = statRows('puntos', 1);
    expect(p.find((r) => r.label === 'Vida')!.value).toBe('3 × 40');
    expect(p.find((r) => r.label === 'Daño por segundo')!.value).toBe('12.5');
    expect(statRows('recta', 1).find((r) => r.label === 'Daño por segundo')!.value).toBe('30');
  });
  it('con nivel siguiente muestra «actual → siguiente»', () => {
    expect(statRows('logaritmo', 1, 2).find((r) => r.label === 'Vida')!.value).toBe('330 → 360');
  });
  it('habilidades y velocidad salen de los datos', () => {
    const hab = (id: Parameters<typeof statRows>[0]) => statRows(id, 1).filter((r) => r.label === 'Habilidad').map((r) => r.value).join(' ');
    expect(hab('logaritmo')).toContain('más de 24');
    expect(hab('valorabs')).toContain('30 %');
    expect(hab('exponencial')).toContain('duplica');
    expect(hab('matriz')).toContain('3 Puntos');
    expect(hab('vector')).toContain('doble');
    expect(hab('asintota')).toContain('40 %');
    expect(speedLabel(18)).toBe('Lenta (18)');
    expect(speedLabel(78)).toBe('Muy rápida (78)');
  });
});

describe('mazos: usar → reemplazar', () => {
  const un = unlockedCards(4);
  it('deja 8 cartas distintas y desbloqueadas', () => {
    let deck = START_CARDS.slice();
    for (const id of CARD_IDS) {
      for (let slot = 0; slot < DECK_SIZE; slot++) {
        const out = replaceCard(deck, slot, id, un);
        expect(isValidDeck(out, un)).toBe(true);
        expect(out.length).toBe(DECK_SIZE);
      }
      deck = replaceCard(deck, 3, id, un);
    }
  });
  it('rechaza cartas bloqueadas y conserva el mazo', () => {
    const lock = unlockedCards(0), deck = START_CARDS.slice();
    const locked = CARD_IDS.find((i) => !lock.includes(i))!;
    expect(replaceCard(deck, 0, locked, lock)).toEqual(deck);
  });
  it('resumen del mazo', () => {
    const s = deckSummary(['senoide', 'infinito', 'asintota', 'integral', 'elipse', 'sucesion', 'puntos', 'recta']);
    expect(s).toEqual({ air: 2, spells: 2, buildings: 2, antiAir: 4 });
  });
});
