import { describe, expect, it } from 'vitest';
import { Sim, MID, TICK, LANE_X, RIVER, BRIDGES, NORMAL_TIME, W, H, type Team, type Unit } from '../src/core/sim';
import { Bot, HumanController, Match, type Dif } from '../src/core/control';
import { CARDS, CARD_IDS, DEFAULT_DECK, levelMult, type CardId } from '../src/core/cards';
import { Rng } from '../src/core/rng';

const botMatch = (seed: number, dif: Dif = 'normal', decks?: [CardId[], CardId[]]) =>
  new Match(new Sim(seed, decks), [new Bot(0, dif, seed + 11), new Bot(1, dif, seed + 23)]);
const sig = (m: Match) => JSON.stringify({ t: m.sim.t.toFixed(3), r: m.sim.result, u: m.sim.units.map((u) => [u.card, Math.round(u.x), Math.round(u.y), Math.round(u.hp)]), s: m.sim.structs.map((s) => Math.round(s.hp)) });
const run = (s: Sim, sec: number) => { for (let i = 0; i < Math.round(sec / TICK) && !s.over; i++) s.step(); };
const struct = (s: Sim, team: Team, kind: 'origin' | 'vertex', lane = 0) => s.structs.find((x) => x.team === team && x.kind === kind && (kind === 'origin' || x.lane === lane))!;
const kill = (s: Sim, e: ReturnType<typeof struct>) => s.hit(e, e.hp + 1, 0);

describe('cartas', () => {
  it('hay de 16 a 18 cartas, costos de 1 a 7, las cuatro rarezas y todos los tipos', () => {
    expect(CARD_IDS.length).toBeGreaterThanOrEqual(16);
    expect(CARD_IDS.length).toBeLessThanOrEqual(18);
    const costs = new Set(CARD_IDS.map((c) => CARDS[c].cost));
    for (let k = 1; k <= 7; k++) expect(costs.has(k), `costo ${k}`).toBe(true);
    expect(new Set(CARD_IDS.map((c) => CARDS[c].rarity))).toEqual(new Set(['comun', 'especial', 'epica', 'legendaria']));
    const kinds = new Set(CARD_IDS.map((c) => CARDS[c].kind));
    for (const k of ['unidad', 'edificio', 'hechizo']) expect(kinds.has(k as never)).toBe(true);
    const fx = new Set(CARD_IDS.map((c) => CARDS[c].spell?.fx).filter(Boolean));
    expect(fx).toEqual(new Set(['dano', 'frenar', 'acelerar', 'empujar']));
    expect(CARD_IDS.some((c) => CARDS[c].air)).toBe(true);
    expect(CARD_IDS.some((c) => CARDS[c].hits === 'estructuras')).toBe(true);
    expect(CARD_IDS.some((c) => CARDS[c].count >= 3)).toBe(true);
    expect(DEFAULT_DECK).toHaveLength(8);
    for (const c of CARD_IDS) { const d = CARDS[c]; expect(d.formula && d.idea && d.rol && d.nombre).toBeTruthy(); expect(d.id).toBe(c); }
  });
  it('todas las cartas se pueden jugar (con energía, en una zona válida) y tienen efecto', () => {
    for (const id of CARD_IDS) for (const team of [0, 1] as Team[]) {
      const s = new Sim(3, [[...DEFAULT_DECK.slice(0, 7), id].filter((x, i, a) => a.indexOf(x) === i).concat(CARD_IDS).slice(0, 8), DEFAULT_DECK]);
      s.sides[team].hand[0] = id; s.sides[team].energy = 10;
      const y = team === 0 ? MID + 90 : MID - 90;
      expect(s.canPlay(team, 0, LANE_X[0], y), id).toBe(true);
      const e0 = s.sides[team].energy;
      expect(s.play(team, 0, LANE_X[0], y), id).toBe(true);
      expect(s.sides[team].energy).toBeCloseTo(e0 - CARDS[id].cost);
      expect(s.sides[team].hand).toHaveLength(4);
      expect(s.units.length + s.spells.length, id).toBeGreaterThan(0);
      run(s, 3);
      for (const u of s.units) expect(Number.isFinite(u.x + u.y + u.hp)).toBe(true);
    }
  });
  it('subir de nivel da +9 % de vida y daño por nivel y se aplica a las unidades', () => {
    expect(levelMult(1)).toBe(1);
    expect(levelMult(5)).toBeCloseTo(1.36);
    const s = new Sim(1, undefined, [{ vector: 5 }, {}]);
    s.spawn(0, 'vector', 90, 400); s.spawn(1, 'vector', 90, 100);
    const [a, b] = [s.units[0], s.units[1]];
    expect(a.level).toBe(5); expect(b.level).toBe(1);
    expect(a.maxhp).toBe(Math.round(CARDS.vector.hp * 1.36));
    expect(a.dmg).toBeCloseTo(CARDS.vector.dmg * 1.36);
    expect(b.maxhp).toBe(CARDS.vector.hp);
  });
});

describe('arena: río, puentes y zonas', () => {
  it('el río es una banda alrededor del eje X con un puente por carril', () => {
    expect(RIVER.y0).toBeLessThan(MID); expect(RIVER.y1).toBeGreaterThan(MID);
    expect(BRIDGES).toHaveLength(2);
    BRIDGES.forEach((b, i) => { expect(b.x).toBe(LANE_X[i]); expect(b.w).toBeGreaterThan(30); });
  });
  it('las unidades terrestres cruzan el río solo por los puentes (y las aéreas, por donde quieran)', () => {
    const s = new Sim(9);
    // un Vector (terrestre) lejos de los puentes y una Senoide aérea
    s.spawn(0, 'vector', 180, 400); s.spawn(0, 'puntos', 20, 300); s.spawn(0, 'recta', 340, 330); s.spawn(1, 'puntos', 180, 100); s.spawn(0, 'senoide', 180, 420);
    let crossed = 0, airOver = false;
    for (let i = 0; i < 30 * 40 && !s.over; i++) {
      s.step();
      for (const u of s.units) {
        const inRiver = u.y > RIVER.y0 + 0.5 && u.y < RIVER.y1 - 0.5;
        if (!u.air && inRiver) {
          expect(BRIDGES.some((b) => Math.abs(u.x - b.x) <= b.w / 2 + 0.5), `${u.card} en el río fuera de un puente: x=${u.x.toFixed(1)}`).toBe(true);
          crossed++;
        }
        if (u.air && inRiver) airOver = true;
      }
    }
    expect(crossed).toBeGreaterThan(20); // sí cruzan, y por los puentes
    expect(airOver).toBe(true);
  });
  it('los ejércitos grandes también respetan el río (40 s de bots)', () => {
    for (const seed of [4, 5, 6]) {
      const m = botMatch(seed * 31);
      for (let i = 0; i < 30 * 120 && !m.sim.over; i++) {
        m.step();
        for (const u of m.sim.units) if (!u.air && !u.bld && u.y > RIVER.y0 + 0.5 && u.y < RIVER.y1 - 0.5)
          expect(BRIDGES.some((b) => Math.abs(u.x - b.x) <= b.w / 2 + 0.5), `${u.card} x=${u.x}`).toBe(true);
      }
    }
  });
  it('un terrestre no puede desplegarse sobre el río; la zona propia es solo la mitad del bando', () => {
    const s = new Sim(1);
    s.sides[0].hand[0] = 'puntos'; s.sides[0].energy = 10;
    expect(s.canPlay(0, 0, 90, MID)).toBe(false);
    expect(s.canPlay(0, 0, 90, MID + 10)).toBe(false);
    expect(s.canPlay(0, 0, 90, MID + 60)).toBe(true);
    expect(s.canPlay(0, 0, 90, MID - 60)).toBe(false);
    expect(s.deployZones(0)).toHaveLength(1);
  });
  it('al caer un Vértice enemigo se amplía la zona de despliegue en ese carril (solo ahí)', () => {
    const s = new Sim(1);
    s.sides[0].hand[0] = 'puntos'; s.sides[0].energy = 10;
    const inEnemyHalf = (x: number) => s.canPlay(0, 0, x, MID - 40);
    expect(inEnemyHalf(90)).toBe(false); expect(inEnemyHalf(270)).toBe(false);
    kill(s, struct(s, 1, 'vertex', 0));
    expect(inEnemyHalf(90)).toBe(true);     // carril 0 abierto
    expect(inEnemyHalf(270)).toBe(false);   // el otro sigue cerrado
    expect(s.canPlay(0, 0, 90, 100)).toBe(false); // pero no llega hasta el fondo
    expect(s.deployZones(0).length).toBe(2);
    expect(s.deployZones(1)).toHaveLength(1);      // el rival no gana nada
    // y se puede jugar de verdad
    expect(s.play(0, 0, 90, MID - 40)).toBe(true);
    expect(s.units.at(-1)!.y).toBeLessThan(MID - RIVER.y1 + MID);
  });
});

describe('Origen, coronas y tiempo extra', () => {
  it('el Origen empieza dormido y se activa al recibir daño', () => {
    const s = new Sim(1);
    const o = struct(s, 1, 'origin');
    expect(o.active).toBe(false);
    expect(struct(s, 1, 'vertex', 0).active).toBe(true);
    s.spawn(0, 'puntos', 170, 70); run(s, 0.2);
    expect(s.units.length).toBeGreaterThan(0);
    // sin daño ni Vértice caído: no dispara aunque haya enemigos a tiro
    expect(s.projs.filter((p) => p.team === 1 && p.sx === o.x && p.sy === o.y)).toHaveLength(0);
    s.hit(o, 10, 0);
    expect(o.active).toBe(true);
  });
  it('el Origen se activa cuando cae un Vértice propio y entonces dispara', () => {
    const s = new Sim(2);
    const o = struct(s, 1, 'origin');
    expect(o.active).toBe(false);
    kill(s, struct(s, 1, 'vertex', 1));
    expect(o.active).toBe(true);
    s.spawn(0, 'vector', 180, 215); // dentro del alcance del Origen
    let shots = 0; for (let i = 0; i < 90; i++) { s.step(); shots += s.projs.filter((p) => p.sx === o.x && p.sy === o.y && p.t === 0 && p.team === 1).length; }
    expect(s.units[0].hp).toBeLessThan(s.units[0].maxhp);
  });
  it('coronas: 1 por Vértice, 3 al derribar el Origen (victoria inmediata)', () => {
    const s = new Sim(1);
    expect(s.crowns).toEqual([0, 0]);
    kill(s, struct(s, 1, 'vertex', 0)); expect(s.crowns).toEqual([1, 0]);
    kill(s, struct(s, 0, 'vertex', 1)); expect(s.crowns).toEqual([1, 1]);
    kill(s, struct(s, 1, 'vertex', 1)); expect(s.crowns).toEqual([2, 1]);
    expect(s.over).toBe(false);
    kill(s, struct(s, 1, 'origin')); s.step();
    expect(s.crowns[0]).toBe(3);
    expect(s.result).toEqual({ winner: 0, reason: 'origen', crowns: [3, 1] });
    expect(s.phase).toBe('fin');
  });
  it('al terminar el tiempo gana quien tenga más coronas', () => {
    const s = new Sim(1);
    kill(s, struct(s, 1, 'vertex', 0));
    s.t = NORMAL_TIME - TICK / 2; s.step();
    expect(s.result).toMatchObject({ winner: 0, reason: 'coronas', crowns: [1, 0] });
  });
  it('empate en coronas: 1 minuto extra, la siguiente corona gana', () => {
    const s = new Sim(1);
    s.t = NORMAL_TIME - TICK / 2; s.step();
    expect(s.over).toBe(false); expect(s.phase).toBe('extra');
    expect(s.energyMult).toBeGreaterThan(1);
    expect(s.timeLeft).toBeGreaterThan(55);
    run(s, 20);
    kill(s, struct(s, 0, 'vertex', 0)); s.step();
    expect(s.result).toMatchObject({ winner: 1, reason: 'extra', crowns: [0, 1] });
  });
  it('si el tiempo extra termina empatado gana quien tenga menos daño en sus estructuras', () => {
    const s = new Sim(1);
    s.t = NORMAL_TIME - TICK / 2; s.step();
    s.hit(struct(s, 1, 'vertex', 0), 100, 0); // daño al bando 1
    s.hit(struct(s, 0, 'vertex', 0), 30, 1);
    expect(s.damageTaken(0)).toBeLessThan(s.damageTaken(1));
    s.t = NORMAL_TIME + 60 - TICK / 2; s.step();
    expect(s.result).toMatchObject({ winner: 0, reason: 'dano' });
    const s2 = new Sim(1); s2.t = NORMAL_TIME - TICK / 2; s2.step(); s2.t = NORMAL_TIME + 60 - TICK / 2; s2.step();
    expect(s2.result).toMatchObject({ winner: null, reason: 'empate' });
  });
  it('la energía se duplica en el último minuto', () => {
    const s = new Sim(1);
    expect(s.energyMult).toBe(1); s.t = NORMAL_TIME - 59; expect(s.energyMult).toBe(2);
  });
});

describe('mecánicas de edificios y hechizos', () => {
  it('la Sucesión genera Puntos y la Elipse dispara; los edificios se desgastan y desaparecen', () => {
    const s = new Sim(1); s.record = true;
    s.spawn(0, 'sucesion', 90, 340); s.spawn(0, 'elipse', 270, 340);
    let gen = 0;
    for (let i = 0; i < 300; i++) { s.step(); gen += s.events.filter((e) => e.k === 'spawn' && e.card === 'puntos').length; s.events.length = 0; }
    expect(gen).toBeGreaterThanOrEqual(2);
    const el = s.units.find((u) => u.card === 'elipse')!;
    expect(el.hp).toBeLessThan(el.maxhp);
    s.spawn(1, 'vector', 270, 290); run(s, 6);
    expect(s.units.find((u) => u.card === 'vector')!.hp).toBeLessThan(CARDS.vector.hp);
    run(s, 35);
    expect(s.units.some((u) => u.bld)).toBe(false);
  });
  it('Asíntota frena, Derivada acelera, Traslación empuja e Integral daña en área', () => {
    const dist = (extra?: CardId, team: Team = 1) => { const s = new Sim(7); s.spawn(1, 'valorabs', 270, 100); if (extra) s.spawn(team, extra, 270, 100); run(s, 1.5); return s.units.find((u) => u.card === 'valorabs')!.y - 100; };
    const ref = dist();
    expect(dist('derivada', 1)).toBeGreaterThan(ref * 1.3);   // acelera a los propios
    expect(dist('derivada', 0)).toBeCloseTo(ref, 3);          // no acelera a los rivales
    expect(dist('asintota', 0)).toBeLessThan(ref * 0.7);      // frena a los rivales
    expect(dist('asintota', 1)).toBeCloseTo(ref, 3);          // no frena a los propios
    const push = new Sim(7); push.spawn(1, 'vector', 270, 150); push.spawn(0, 'traslacion', 270, 150); run(push, 1.05);
    expect(push.units[0].y).toBeLessThan(150 - 30);           // empujado hacia su base (arriba)
    expect(push.units[0].y).toBeGreaterThan(8);
    const dmg = new Sim(7); dmg.spawn(1, 'vector', 270, 100); dmg.spawn(1, 'raiz', 280, 100); dmg.spawn(1, 'raiz', 120, 100); dmg.spawn(0, 'integral', 275, 100); run(dmg, 1.3);
    expect(dmg.units.filter((u) => u.card === 'raiz')).toHaveLength(1);       // la que estaba fuera del área sobrevive
    expect(dmg.units.find((u) => u.card === 'vector')!.hp).toBeLessThan(CARDS.vector.hp);
  });
  it('Valor absoluto devuelve daño cuerpo a cuerpo, Logaritmo comprime golpes, Matriz libera Puntos', () => {
    const s = new Sim(1);
    s.spawn(0, 'valorabs', 90, 280); s.spawn(1, 'puntos', 90, 230); run(s, 3);
    expect(s.units.filter((u) => u.card === 'puntos' && u.team === 1).every((u) => u.hp < CARDS.puntos.hp)).toBe(true);
    const l = new Sim(1); l.spawn(0, 'logaritmo', 90, 400); const lg = l.units[0];
    l.hit(lg, 500, 1); expect(lg.maxhp - lg.hp).toBe(24);
    const m = new Sim(1); m.spawn(0, 'matriz', 90, 400); m.hit(m.units[0], 99999, 1); run(m, 0.1);
    expect(m.units.filter((u) => u.card === 'puntos')).toHaveLength(3);
  });
  it('misma semilla, mismo resultado (determinista)', () => {
    const a = botMatch(42), b = botMatch(42), c = botMatch(43);
    a.run(200); b.run(200); c.run(200);
    expect(sig(a)).toBe(sig(b));
    expect(sig(a)).not.toBe(sig(c));
  });
});

describe('bot contra bot y equilibrio', () => {
  it('40 partidas bot contra bot (Normal) terminan sin errores y a tiempo', () => {
    let draws = 0, w0 = 0, w1 = 0; const reasons: Record<string, number> = {};
    for (let seed = 1; seed <= 40; seed++) {
      const rng = new Rng(seed * 101);
      const d0 = rng.shuffle(CARD_IDS).slice(0, 8), d1 = rng.shuffle(CARD_IDS).slice(0, 8);
      const m = botMatch(seed * 7919, 'normal', [d0, d1]);
      m.run(300);
      expect(m.sim.over, `seed ${seed}`).toBe(true);
      expect(m.sim.t).toBeLessThanOrEqual(NORMAL_TIME + 60 + 0.1);
      for (const u of m.sim.units) expect(Number.isFinite(u.x + u.y + u.hp), `seed ${seed}`).toBe(true);
      for (const u of m.sim.units) { expect(u.x).toBeGreaterThanOrEqual(-1); expect(u.x).toBeLessThanOrEqual(W + 1); expect(u.y).toBeGreaterThanOrEqual(0); expect(u.y).toBeLessThanOrEqual(H); }
      const r = m.sim.result!; reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
      if (r.winner === null) draws++; else if (r.winner === 0) w0++; else w1++;
    }
    console.log('bot vs bot normal: abajo', w0, 'arriba', w1, 'empates', draws, JSON.stringify(reasons));
    expect(Math.max(w0, w1)).toBeLessThan(40);
  });
  it('las tres dificultades juegan partidas completas', () => {
    for (const dif of ['facil', 'normal', 'dificil'] as Dif[]) {
      const m = botMatch(77, dif); m.run(300); expect(m.sim.over, dif).toBe(true);
    }
  });
  it('el bot usa edificios y hechizos en partidas normales', () => {
    const used: Record<string, number> = {};
    for (let seed = 1; seed <= 12; seed++) {
      const m = botMatch(seed * 13, 'dificil', [CARD_IDS.slice(), CARD_IDS.slice()]);
      m.sim.record = true;
      while (!m.sim.over) { m.step(); for (const e of m.sim.events) if (e.k === 'spawn' || e.k === 'spell') used[CARDS[e.card ?? 'puntos'].kind] = (used[CARDS[e.card ?? 'puntos'].kind] ?? 0) + 1; m.sim.events.length = 0; }
    }
    expect(used.hechizo ?? 0).toBeGreaterThan(5);
    expect(used.edificio ?? 0).toBeGreaterThan(5);
  });
  it('equilibrio: ninguna carta aparece en más del 90 % de los mazos ganadores (80 mazos al azar)', () => {
    const rng = new Rng(2024);
    const inWin: Record<string, number> = Object.fromEntries(CARD_IDS.map((c) => [c, 0]));
    let nWin = 0;
    for (let i = 0; i < 80; i++) {
      const deck = rng.shuffle(CARD_IDS).slice(0, 8);
      const m = botMatch(1000 + i, 'normal', [deck, DEFAULT_DECK]);
      m.run(300);
      if (m.sim.result!.winner === 0) { nWin++; for (const c of deck) inWin[c]++; }
    }
    const rows = Object.entries(inWin).map(([c, n]) => [c, Math.round((100 * n) / Math.max(1, nWin))] as const).sort((a, b) => b[1] - a[1]);
    console.log('mazos ganadores:', nWin, 'de 80;', rows.map(([c, p]) => `${c} ${p}%`).join(', '));
    expect(nWin).toBeGreaterThan(5);
    for (const c of CARD_IDS) expect(inWin[c] / nWin, c).toBeLessThanOrEqual(0.9);
  });
});

describe('modo 2 jugadores (núcleo)', () => {
  it('cada bando solo despliega en su mitad (excepto hechizos)', () => {
    const s = new Sim(1);
    const slot = (t: Team, id: CardId) => { s.sides[t].hand[0] = id; s.sides[t].energy = 10; return 0; };
    expect(s.canPlay(0, slot(0, 'puntos'), 90, MID - 50)).toBe(false);
    expect(s.canPlay(0, slot(0, 'puntos'), 90, MID + 50)).toBe(true);
    expect(s.canPlay(1, slot(1, 'puntos'), 90, MID + 50)).toBe(false);
    expect(s.canPlay(1, slot(1, 'puntos'), 90, MID - 50)).toBe(true);
    expect(s.canPlay(0, slot(0, 'integral'), 90, MID - 100)).toBe(true);
    expect(s.play(0, slot(0, 'recta'), 90, MID - 100)).toBe(false);
    expect(s.units.length).toBe(0);
  });
  it('dos entradas simultáneas se aplican en el mismo paso y los niveles iguales dan unidades iguales', () => {
    const lv = { vector: 5, recta: 5 };
    const sim = new Sim(5, undefined, [lv, lv]);
    const p1 = new HumanController(0), p2 = new HumanController(1);
    const m = new Match(sim, [p1, p2]);
    sim.sides[0].hand[0] = 'vector'; sim.sides[1].hand[0] = 'vector';
    sim.sides[0].energy = 10; sim.sides[1].energy = 10;
    p1.input(0, LANE_X[0], 400); p2.input(0, LANE_X[0], 100);
    m.step();
    const [a, b] = sim.units as Unit[];
    expect([a.team, b.team].sort()).toEqual([0, 1]);
    expect(a.maxhp).toBe(b.maxhp); expect(a.dmg).toBe(b.dmg); expect(a.level).toBe(b.level);
    expect(sim.sides[0].next).toBe(sim.sides[0].queue[0]);
  });
});
