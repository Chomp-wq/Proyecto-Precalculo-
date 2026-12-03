import { CARDS, type CardId } from './cards';
import { Rng } from './rng';
import { MID, LANE_X, type Sim, type Team, TICK } from './sim';

/** Un controlador de bando decide qué hace un bando en cada paso. El bot y el jugador humano implementan lo mismo. */
export interface SideController {
  readonly team: Team;
  update(dt: number, sim: Sim): void;
}

/** Entradas de una persona: se encolan desde la interfaz y se aplican en el siguiente paso de simulación. */
export class HumanController implements SideController {
  private queue: Array<{ slot: number; x: number; y: number }> = [];
  private energyQ = 0;
  constructor(readonly team: Team) {}
  input(slot: number, x: number, y: number) { this.queue.push({ slot, x, y }); }
  grantEnergy(n: number) { this.energyQ += n; }
  update(_dt: number, sim: Sim) {
    if (this.energyQ) { sim.addEnergy(this.team, this.energyQ); this.energyQ = 0; }
    for (const a of this.queue) sim.play(this.team, a.slot, a.x, a.y);
    this.queue.length = 0;
  }
}

export type Dif = 'facil' | 'normal' | 'dificil';
export const DIFS: Record<Dif, { nombre: string; think: number; push: number; retoEvery: number; retoP: number; mistakes: number; desc: string }> = {
  facil: { nombre: 'Fácil', think: 1.8, push: 9, retoEvery: 14, retoP: 0.5, mistakes: 0.3, desc: 'Reacciona despacio y falla muchos retos.' },
  normal: { nombre: 'Normal', think: 1.0, push: 7, retoEvery: 9, retoP: 0.7, mistakes: 0.1, desc: 'Defiende bien y empuja cuando junta energía.' },
  dificil: { nombre: 'Difícil', think: 0.55, push: 6, retoEvery: 6.5, retoP: 0.88, mistakes: 0, desc: 'Reacciona rápido y casi nunca falla un reto.' },
};

/** Bot: defiende cuando lo atacan, empuja con energía y «resuelve retos» con cierta probabilidad. */
export class Bot implements SideController {
  private rng: Rng;
  private thinkCd = 1; private retoCd: number;
  retosOk = 0; retosTotal = 0;
  constructor(readonly team: Team, private dif: Dif, seed: number) {
    this.rng = new Rng(seed);
    this.retoCd = DIFS[dif].retoEvery * (0.5 + this.rng.next());
  }
  update(dt: number, sim: Sim) {
    if (sim.over) return;
    const cfg = DIFS[this.dif];
    this.retoCd -= dt;
    if (this.retoCd <= 0) {
      this.retoCd = cfg.retoEvery * (0.8 + this.rng.next() * 0.4);
      this.retosTotal++;
      if (this.rng.chance(cfg.retoP)) { this.retosOk++; sim.addEnergy(this.team, 2); }
    }
    this.thinkCd -= dt;
    if (this.thinkCd > 0) return;
    this.thinkCd = cfg.think * (0.8 + this.rng.next() * 0.4);
    this.decide(sim, cfg);
  }
  private decide(sim: Sim, cfg: (typeof DIFS)[Dif]) {
    const me = this.team, side = sim.sides[me], rng = this.rng;
    const mine = (y: number) => (me === 1 ? y < MID + 15 : y > MID - 15);
    const foes = sim.units.filter((u) => u.team !== me && u.hp > 0 && mine(u.y) && !u.wall);
    const hand = side.hand.map((id, slot) => ({ id, slot, d: CARDS[id] })).filter((c) => c.d.cost <= side.energy);
    if (!hand.length) return;
    const vy = sim.structsOf(me).find((s) => s.kind === 'vertex')!.y;
    const back = me === 1 ? -22 : 22, fwd = me === 1 ? 38 : -38;
    const place = (slot: number, lane: number, dy: number) => sim.play(me, slot, LANE_X[lane] + rng.range(-14, 14), vy + dy + rng.range(-6, 6));
    // hechizo sobre un grupo enemigo o un Vértice casi caído
    const integral = hand.find((c) => c.id === 'integral');
    if (integral && cfg.mistakes < 0.3) {
      let best: { x: number; y: number } | null = null, bn = 2;
      for (const f of sim.units) {
        if (f.team === me || f.hp <= 0) continue;
        const n = sim.units.filter((o) => o.team !== me && o.hp > 0 && Math.hypot(o.x - f.x, o.y - f.y) < 50).length;
        if (n > bn) { bn = n; best = { x: f.x, y: f.y }; }
      }
      const weak = sim.structs.find((s) => s.team !== me && s.alive && s.hp <= 80 + 10);
      if (best) { sim.play(me, integral.slot, best.x, best.y); return; }
      if (weak && rng.chance(0.7)) { sim.play(me, integral.slot, weak.x, weak.y); return; }
    }
    if (foes.length && !rng.chance(cfg.mistakes)) {
      const lane = (foes.reduce((a, f) => (Math.abs(f.y - vy) < Math.abs(a.y - vy) ? f : a)).lane) as 0 | 1;
      const airFoe = foes.some((f) => f.air);
      const score: Record<CardId, number> = { puntos: 2, recta: 0, parabola: 4, senoide: 3, vector: 3, asintota: 2.5, exponencial: 2, integral: -9 };
      let best = hand[0], bs = -99;
      for (const c of hand) { const s = score[c.id] + rng.next() * 1.2 + (airFoe && (c.id === 'parabola' || c.id === 'senoide') ? 2 : 0) - (airFoe && c.id === 'vector' ? 3 : 0); if (s > bs) { bs = s; best = c; } }
      if (best.id === 'asintota') place(best.slot, lane, fwd * 0.7); else place(best.slot, lane, back);
      return;
    }
    if (side.energy >= cfg.push || side.energy >= 9.5) {
      const pool = hand.filter((c) => c.id !== 'integral' && c.id !== 'asintota');
      if (!pool.length) return;
      const pref: Record<CardId, number> = { puntos: 1, recta: 2, parabola: 2, senoide: 2.5, vector: 3, asintota: 0, exponencial: 3.5, integral: 0 };
      let best = pool[0], bs = -99;
      for (const c of pool) { const s = pref[c.id] + rng.next() * 2 + (c.d.cost <= side.energy ? 0 : -9); if (s > bs) { bs = s; best = c; } }
      const ens = sim.structsOf(1 - me as Team).filter((s) => s.kind === 'vertex');
      let lane: 0 | 1 = ens[0].hp <= ens[1].hp ? 0 : 1;
      if (!ens[lane].alive) lane = (1 - lane) as 0 | 1;
      if (rng.chance(0.25)) lane = (1 - lane) as 0 | 1;
      place(best.slot, lane, back);
    }
  }
}

/** Partida: dos controladores de bando + la simulación. Cada paso aplica primero las entradas de ambos. */
export class Match {
  constructor(readonly sim: Sim, readonly ctl: [SideController, SideController]) {}
  step() { for (const c of this.ctl) c.update(TICK, this.sim); this.sim.step(); }
  run(maxSeconds: number) { const n = Math.ceil(maxSeconds / TICK); for (let i = 0; i < n && !this.sim.over; i++) this.step(); }
}
