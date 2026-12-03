import { describe, expect, it } from 'vitest';
import { Sim, MID, TICK, LANE_X } from '../src/core/sim';
import { Bot, HumanController, Match, type Dif } from '../src/core/control';
import { CARD_IDS, type CardId } from '../src/core/cards';
import { Rng } from '../src/core/rng';

const botMatch = (seed: number, dif: Dif = 'normal', decks?: [CardId[], CardId[]]) =>
  new Match(new Sim(seed, decks), [new Bot(0, dif, seed + 11), new Bot(1, dif, seed + 23)]);
const sig = (m: Match) => JSON.stringify({ t: m.sim.t.toFixed(3), r: m.sim.result, u: m.sim.units.map((u) => [u.card, Math.round(u.x), Math.round(u.y), Math.round(u.hp)]), s: m.sim.structs.map((s) => Math.round(s.hp)) });

describe('simulación', () => {
  it('misma semilla, mismo resultado', () => {
    const a = botMatch(42), b = botMatch(42), c = botMatch(43);
    a.run(200); b.run(200); c.run(200);
    expect(sig(a)).toBe(sig(b));
    expect(sig(a)).not.toBe(sig(c));
  });
  it('40 partidas bot contra bot (Normal) terminan sin errores y a tiempo', () => {
    let draws = 0, w0 = 0, w1 = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const m = botMatch(seed * 7919);
      m.run(300);
      expect(m.sim.over, `seed ${seed}`).toBe(true);
      expect(m.sim.t).toBeLessThanOrEqual(240 + 0.1);
      for (const u of m.sim.units) expect(Number.isFinite(u.x + u.y + u.hp)).toBe(true);
      const w = m.sim.result!.winner; if (w === null) draws++; else if (w === 0) w0++; else w1++;
    }
    console.log('bot vs bot normal: abajo', w0, 'arriba', w1, 'empates', draws);
    expect(Math.max(w0, w1)).toBeLessThan(40); // ningún lado gana siempre
  });
  it('equilibrio: ninguna carta aparece en más del 90 % de los mazos ganadores', () => {
    const rng = new Rng(2024);
    const ref: CardId[] = [...CARD_IDS];
    const inWin: Record<string, number> = Object.fromEntries(CARD_IDS.map((c) => [c, 0]));
    const wins: Record<string, number> = Object.fromEntries(CARD_IDS.map((c) => [c, 0]));
    let nWin = 0;
    for (let i = 0; i < 80; i++) {
      const deck = Array.from({ length: 8 }, () => rng.pick(CARD_IDS));
      const m = botMatch(1000 + i, 'normal', [deck, ref]);
      m.run(300);
      if (m.sim.result!.winner === 0) { nWin++; for (const c of new Set(deck)) inWin[c]++; }
      void wins;
    }
    console.log('mazos ganadores:', nWin, Object.entries(inWin).map(([c, n]) => `${c} ${(100 * n / Math.max(1, nWin)).toFixed(0)}%`).join(', '));
    expect(nWin).toBeGreaterThan(5);
    for (const c of CARD_IDS) expect(inWin[c] / nWin, c).toBeLessThanOrEqual(0.9);
  });
});

describe('modo 2 jugadores', () => {
  it('cada bando solo despliega en su mitad (excepto hechizos)', () => {
    const s = new Sim(1);
    const slot = (t: 0 | 1, id: CardId) => { s.sides[t].hand[0] = id; s.sides[t].energy = 10; return 0; };
    expect(s.canPlay(0, slot(0, 'puntos'), 90, MID - 50)).toBe(false);
    expect(s.canPlay(0, slot(0, 'puntos'), 90, MID + 50)).toBe(true);
    expect(s.canPlay(1, slot(1, 'puntos'), 90, MID + 50)).toBe(false);
    expect(s.canPlay(1, slot(1, 'puntos'), 90, MID - 50)).toBe(true);
    expect(s.canPlay(0, slot(0, 'integral'), 90, MID - 100)).toBe(true);
    expect(s.play(0, slot(0, 'recta'), 90, MID - 100)).toBe(false);
    expect(s.units.length).toBe(0);
  });
  it('dos entradas simultáneas (una por bando) se aplican en el mismo paso', () => {
    const sim = new Sim(5);
    const p1 = new HumanController(0), p2 = new HumanController(1);
    const m = new Match(sim, [p1, p2]);
    sim.sides[0].hand[0] = 'recta'; sim.sides[1].hand[0] = 'vector';
    sim.sides[0].energy = 10; sim.sides[1].energy = 10;
    p1.input(0, LANE_X[0], 400); p2.input(0, LANE_X[1], 100);
    const t0 = sim.t;
    m.step();
    expect(sim.t).toBeCloseTo(t0 + TICK);
    expect(sim.units.map((u) => [u.team, u.card]).sort()).toEqual([[0, 'recta'], [1, 'vector']]);
    expect(sim.sides[0].energy).toBeLessThan(8.1);
    expect(sim.sides[1].energy).toBeLessThan(6.1);
  });
});
