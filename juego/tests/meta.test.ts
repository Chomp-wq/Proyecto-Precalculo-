import { describe, expect, it } from 'vitest';
import { CARDS, CARD_IDS, MAX_LEVEL } from '../src/core/cards';
import { DECK_SIZE, avgCost, isValidDeck, sanitizeDeck, setSlot } from '../src/meta/decks';
import { LEAGUES, START_CARDS, applyRank, leagueAt, rankFloor, unlockedCards } from '../src/meta/leagues';
import { equalLevels, upgradeCost } from '../src/meta/levels';
import { defaultProfile, migrate, unlockedOf } from '../src/meta/profile';
import { applyMatch, canUpgrade, upgradeCard } from '../src/meta/progress';
import { makeRival, rivalLevel } from '../src/meta/rival';
import { makeReward } from '../src/meta/rewards';
import { duoSetup } from '../src/meta/duo';

describe('ligas', () => {
  it('hay al menos 5 con rangos crecientes y tema propio', () => {
    expect(LEAGUES.length).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < LEAGUES.length; i++) expect(LEAGUES[i].minRank).toBeGreaterThan(LEAGUES[i - 1].minRank);
    expect(new Set(LEAGUES.map((l) => l.theme)).size).toBe(LEAGUES.length);
    expect(LEAGUES[0].minRank).toBe(0);
  });
  it('cada carta se desbloquea en exactamente una liga', () => {
    const all = LEAGUES.flatMap((l) => l.unlocks);
    expect(all.length).toBe(CARD_IDS.length);
    expect(new Set(all).size).toBe(CARD_IDS.length);
    for (const id of all) expect(CARDS[id]).toBeDefined();
  });
  it('al empezar hay 8 cartas que forman un mazo válido', () => {
    expect(START_CARDS.length).toBe(8);
    expect(isValidDeck(START_CARDS, unlockedCards(0))).toBe(true);
  });
  it('subir de liga desbloquea sus cartas, y se conservan al bajar', () => {
    const p = defaultProfile();
    expect(unlockedOf(p).length).toBe(8);
    const ch = applyRank(LEAGUES[1].minRank - 10, 0, 30);
    expect(ch.promoted).toBe(true);
    expect(ch.newCards).toEqual(LEAGUES[1].unlocks);
    expect(unlockedCards(1)).toEqual([...LEAGUES[0].unlocks, ...LEAGUES[1].unlocks]);
    const down = applyRank(ch.rank, ch.bestLeague, -20);
    expect(down.bestLeague).toBe(1);
    expect(unlockedCards(down.bestLeague)).toContain(LEAGUES[1].unlocks[0]);
  });
});

describe('rango', () => {
  it('gana ≈30 y pierde ≈20 en Normal; nunca baja de 0', () => {
    const p = defaultProfile();
    const win = applyMatch(p, { mode: 'bot', dif: 'normal', winner: 0, crowns: [1, 0], retosOk: 3, retosTotal: 4, bestStreak: 2 }, 1);
    expect(win.delta).toBe(30); expect(p.rank).toBe(30);
    applyMatch(p, { mode: 'bot', dif: 'normal', winner: 1, crowns: [0, 1], retosOk: 0, retosTotal: 1, bestStreak: 0 }, 2);
    expect(p.rank).toBe(10);
    applyMatch(p, { mode: 'bot', dif: 'normal', winner: 1, crowns: [0, 1], retosOk: 0, retosTotal: 1, bestStreak: 0 }, 3);
    applyMatch(p, { mode: 'bot', dif: 'normal', winner: 1, crowns: [0, 1], retosOk: 0, retosTotal: 1, bestStreak: 0 }, 4);
    expect(p.rank).toBe(0);
  });
  it('no se baja de liga por debajo del piso', () => {
    const r = applyRank(LEAGUES[2].minRank, 2, -20);
    expect(r.rank).toBe(LEAGUES[2].minRank - 20); // aún dentro del piso (una liga abajo)
    expect(rankFloor(2)).toBe(LEAGUES[1].minRank);
    expect(applyRank(LEAGUES[1].minRank, 2, -20).rank).toBe(LEAGUES[1].minRank);
    expect(leagueAt(applyRank(LEAGUES[1].minRank, 2, -20).rank)).toBe(1);
    expect(applyRank(5, 0, -20).rank).toBe(0);
  });
  it('un empate no cambia el rango', () => {
    const p = defaultProfile(); p.rank = 100;
    const o = applyMatch(p, { mode: 'bot', dif: 'normal', winner: null, crowns: [1, 1], retosOk: 0, retosTotal: 0, bestStreak: 0 }, 9);
    expect(o.delta).toBe(0); expect(p.rank).toBe(100);
  });
});

describe('editor de mazos', () => {
  const un = unlockedCards(2);
  it('siempre deja 8 cartas distintas y desbloqueadas', () => {
    let deck = sanitizeDeck([], START_CARDS);
    expect(isValidDeck(deck, START_CARDS)).toBe(true);
    for (let i = 0; i < 60; i++) {
      const slot = (i * 5) % DECK_SIZE, id = un[(i * 7) % un.length];
      deck = setSlot(deck, slot, id, un);
      expect(isValidDeck(deck, un)).toBe(true);
    }
    // bloqueada: se ignora
    const locked = LEAGUES[4].unlocks[0];
    expect(setSlot(deck, 0, locked, un)).toEqual(deck);
    expect(setSlot(deck, 99, un[0], un)).toEqual(deck);
  });
  it('sanitizar repara mazos rotos y el costo promedio es correcto', () => {
    const rota = sanitizeDeck(['recta', 'recta', 'inventada', LEAGUES[4].unlocks[0], 5], START_CARDS);
    expect(isValidDeck(rota, START_CARDS)).toBe(true);
    const d = START_CARDS;
    expect(avgCost(d)).toBeCloseTo(d.reduce((a, c) => a + CARDS[c].cost, 0) / 8, 6);
  });
});

describe('niveles y mejoras', () => {
  it('el costo crece con el nivel y la rareza, y termina en MAX_LEVEL', () => {
    for (const id of CARD_IDS) {
      let prev = { copies: 0, coins: 0 };
      for (let lv = 1; lv < MAX_LEVEL; lv++) {
        const c = upgradeCost(id, lv)!;
        expect(c.copies).toBeGreaterThanOrEqual(prev.copies); expect(c.coins).toBeGreaterThan(prev.coins);
        prev = c;
      }
      expect(upgradeCost(id, MAX_LEVEL)).toBeNull();
    }
    const com = CARD_IDS.find((i) => CARDS[i].rarity === 'comun')!;
    const leg = CARD_IDS.find((i) => CARDS[i].rarity === 'legendaria')!;
    expect(upgradeCost(leg, 1)!.coins).toBeGreaterThan(upgradeCost(com, 1)!.coins);
  });
  it('mejorar gasta copias y monedas y no pasa de MAX_LEVEL', () => {
    const p = defaultProfile(); const un = unlockedOf(p); const id = un[0];
    expect(canUpgrade(p, id, un)).toEqual({ ok: false, reason: 'copias' });
    p.collection[id].copies = 1000;
    expect(canUpgrade(p, id, un)).toEqual({ ok: false, reason: 'monedas' });
    p.coins = 100000;
    const c0 = upgradeCost(id, 1)!;
    const r = upgradeCard(p, id, un);
    expect(r).toEqual({ ok: true, level: 2 });
    expect(p.collection[id].level).toBe(2);
    expect(p.collection[id].copies).toBe(1000 - c0.copies);
    expect(p.coins).toBe(100000 - c0.coins);
    for (let i = 0; i < 20; i++) upgradeCard(p, id, un);
    expect(p.collection[id].level).toBe(MAX_LEVEL);
    expect(upgradeCard(p, id, un)).toEqual({ ok: false, reason: 'maximo' });
    expect(upgradeCard(p, LEAGUES[4].unlocks[0], un)).toEqual({ ok: false, reason: 'bloqueada' });
  });
});

describe('recompensas', () => {
  const o = { league: 2, dif: 'normal' as const, crowns: 2, won: true };
  it('son deterministas con la semilla y cambian con otra', () => {
    expect(makeReward(1234, o)).toEqual(makeReward(1234, o));
    const diff = [1, 2, 3, 4, 5, 6].some((s) => JSON.stringify(makeReward(s, o)) !== JSON.stringify(makeReward(1234, o)));
    expect(diff).toBe(true);
  });
  it('el cofre solo trae cartas desbloqueadas y las coronas dan monedas', () => {
    const un = unlockedCards(2);
    for (let s = 1; s < 40; s++) {
      const r = makeReward(s, o);
      expect(r.chest).toBe(true);
      expect(r.cards.length).toBeGreaterThan(0);
      for (const [id, n] of r.cards) { expect(un).toContain(id); expect(n).toBeGreaterThan(0); }
    }
    expect(makeReward(7, { ...o, crowns: 3 }).coins).toBeGreaterThan(makeReward(7, { ...o, crowns: 0 }).coins);
    expect(makeReward(7, { ...o, dif: 'dificil' }).coins).toBeGreaterThan(makeReward(7, { ...o, dif: 'facil' }).coins);
  });
  it('perder no da cofre', () => {
    const r = makeReward(5, { ...o, won: false });
    expect(r.chest).toBe(false); expect(r.cards).toEqual([]);
  });
  it('applyMatch es determinista y aplica monedas y copias', () => {
    const a = defaultProfile(), b = defaultProfile();
    const m = { mode: 'bot' as const, dif: 'normal' as const, winner: 0 as const, crowns: [2, 1] as [number, number], retosOk: 5, retosTotal: 6, bestStreak: 3 };
    const oa = applyMatch(a, m, 77), ob = applyMatch(b, m, 77);
    expect(oa).toEqual(ob); expect(a).toEqual(b);
    expect(a.coins).toBe(oa.reward!.coins);
    const total = Object.values(a.collection).reduce((s, c) => s + c.copies, 0);
    expect(total).toBe(oa.reward!.cards.reduce((s, [, n]) => s + n, 0));
  });
});

describe('rival bot', () => {
  it('su mazo es válido y se ajusta al rango', () => {
    for (const rank of [0, 450, 1000, 1600, 2500]) {
      const r = makeRival(rank, 'normal', 99);
      expect(isValidDeck(r.deck, unlockedCards(leagueAt(rank)))).toBe(true);
      expect(makeRival(rank, 'normal', 99)).toEqual(r);
    }
    expect(rivalLevel(2500, 'normal')).toBeGreaterThan(rivalLevel(0, 'normal'));
    expect(rivalLevel(500, 'dificil')).toBeGreaterThanOrEqual(rivalLevel(500, 'facil'));
    for (const lv of Object.values(makeRival(3000, 'dificil', 5).levels)) { expect(lv).toBeLessThanOrEqual(MAX_LEVEL); expect(lv).toBeGreaterThanOrEqual(1); }
  });
});

describe('migración', () => {
  it('el formato viejo conserva récords y estadísticas, y trae mazos válidos', () => {
    const viejo = {
      sound: false, vib: true,
      rec: { facil: { w: 2, l: 1, d: 0 }, normal: { w: 5, l: 3, d: 1 }, dificil: { w: 0, l: 4, d: 0 } },
      duo: { p1: 3, p2: 2, d: 1 },
      stats: { games: 20, retosOk: 80, retosTotal: 100, bestStreak: 7 },
    };
    const p = migrate(viejo);
    expect(p.v).toBe(2);
    expect(p.sound).toBe(false);
    expect(p.rec.normal).toEqual({ w: 5, l: 3, d: 1 });
    expect(p.duo).toEqual({ p1: 3, p2: 2, d: 1 });
    expect(p.stats.games).toBe(20); expect(p.stats.bestStreak).toBe(7);
    expect(p.rank).toBe(0); expect(p.decks.length).toBe(3);
    for (const d of p.decks) expect(isValidDeck(d, unlockedOf(p))).toBe(true);
    for (const id of CARD_IDS) expect(p.collection[id].level).toBe(1);
  });
  it('datos corruptos o fuera de rango no rompen', () => {
    for (const x of [null, undefined, 5, 'x', [], {}, { v: 2, coins: 'a', rank: -5, decks: 'z', collection: { recta: { level: 99, copies: -3 } }, active: 9 }]) {
      const p = migrate(x);
      expect(p.rank).toBeGreaterThanOrEqual(0); expect(p.active).toBeLessThanOrEqual(2);
      for (const d of p.decks) expect(isValidDeck(d, unlockedOf(p))).toBe(true);
    }
    const p = migrate({ v: 2, collection: { recta: { level: 99, copies: -3 } } });
    expect(p.collection.recta.level).toBe(MAX_LEVEL); expect(p.collection.recta.copies).toBe(0);
  });
  it('un perfil nuevo sobrevive a ida y vuelta por JSON', () => {
    const p = defaultProfile(); p.coins = 50; p.rank = 480; p.bestLeague = 1; p.bestRank = 480;
    expect(migrate(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
});

describe('2 jugadores', () => {
  it('los niveles quedan iguales para ambos bandos', () => {
    const p = defaultProfile();
    p.decks[1] = sanitizeDeck(['raiz', 'elipse'], unlockedCards(1), p.decks[0]); p.bestLeague = 1;
    for (const lv of [1, 5, MAX_LEVEL, 99]) {
      const s = duoSetup(p, [0, 1], lv);
      const esperado = Math.min(lv, MAX_LEVEL);
      expect(s.levels[0]).toEqual(s.levels[1]);
      for (const d of s.decks) for (const id of d) expect(s.levels[0][id]).toBe(esperado);
    }
    expect(equalLevels([START_CARDS], 5)).toEqual(equalLevels([START_CARDS], 5));
  });
  it('los dos pueden usar el mismo mazo', () => {
    const p = defaultProfile();
    const s = duoSetup(p, [0, 0], 4);
    expect(s.decks[0]).toEqual(s.decks[1]);
  });
});
