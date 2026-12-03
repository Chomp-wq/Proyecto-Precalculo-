import { CARDS } from './cards';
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

/** Bot: defiende cuando lo atacan, usa edificios y hechizos con criterio, empuja con energía y «resuelve retos» con cierta probabilidad. */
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
    const sgn = me === 1 ? -1 : 1;               // hacia mi base (y crece para el bando 0)
    const onMine = (y: number) => (me === 1 ? y < MID + 15 : y > MID - 15);
    const foes = sim.units.filter((u) => u.team !== me && u.hp > 0 && onMine(u.y) && !u.bld);
    const mine = sim.units.filter((u) => u.team === me && u.hp > 0 && !u.bld);
    const hand = side.hand.map((id, slot) => ({ id, slot, d: CARDS[id] })).filter((c) => c.d.cost <= side.energy);
    if (!hand.length) return;
    const myV = sim.structsOf(me).filter((s) => s.kind === 'vertex');
    const vy = myV[0].y;
    const back = me === 1 ? -22 : 22, fwd = me === 1 ? 38 : -38;
    const place = (slot: number, lane: number, dy: number) => sim.play(me, slot, LANE_X[lane] + rng.range(-14, 14), vy + dy + rng.range(-6, 6));
    const laneOf = (x: number) => (x < 180 ? 0 : 1);
    const careless = rng.chance(cfg.mistakes);

    // 1) hechizos
    if (!careless) {
      for (const c of hand) {
        if (c.d.kind !== 'hechizo') continue;
        const fx = c.d.spell!.fx, r = c.d.splash;
        const enemies = sim.units.filter((u) => u.team !== me && u.hp > 0);
        const near = (p: { x: number; y: number }, set: typeof enemies) => set.filter((o) => Math.hypot(o.x - p.x, o.y - p.y) < r);
        if (fx === 'dano') {
          let best: { x: number; y: number } | null = null, bn = 2.5;
          for (const f of enemies) { const g = near(f, enemies); const w = g.reduce((a, o) => a + (o.bld ? 2 : 1), 0); if (w > bn) { bn = w; best = f; } }
          const weak = sim.structs.find((s) => s.team !== me && s.alive && s.hp <= c.d.dmg * 0.6);
          if (best) { sim.play(me, c.slot, best.x, best.y); return; }
          if (weak && rng.chance(0.7)) { sim.play(me, c.slot, weak.x, weak.y); return; }
        } else if (fx === 'frenar') {
          const g = foes.filter((f) => !f.air && Math.abs(f.y - vy) < 150);
          let best: { x: number; y: number } | null = null, bn = 1;
          for (const f of g) { const n = near(f, g).length; if (n > bn) { bn = n; best = f; } }
          if (best) { sim.play(me, c.slot, best.x, best.y + sgn * -10); return; }
        } else if (fx === 'acelerar') {
          const adv = mine.filter((u) => (me === 1 ? u.y > MID - 40 : u.y < MID + 40));
          let best: { x: number; y: number } | null = null, bn = 2;
          for (const f of adv) { const n = near(f, adv).length; if (n > bn) { bn = n; best = f; } }
          if (best) { sim.play(me, c.slot, best.x, best.y); return; }
        } else if (fx === 'empujar') {
          const close = foes.filter((f) => myV.some((v) => v.alive && Math.hypot(f.x - v.x, f.y - v.y) < 85));
          let best: { x: number; y: number } | null = null, bn = 1;
          for (const f of close) { const n = near(f, close).length; if (n > bn) { bn = n; best = f; } }
          if (best) { sim.play(me, c.slot, best.x, best.y); return; }
        }
      }
    }
    // 2) defensa con unidades y edificios
    if (foes.length && !careless) {
      const lane = laneOf(foes.reduce((a, f) => (Math.abs(f.y - vy) < Math.abs(a.y - vy) ? f : a)).x);
      const airFoe = foes.some((f) => f.air);
      const tank = foes.some((f) => f.maxhp > 350);
      let best: (typeof hand)[number] | null = null, bs = -99;
      for (const c of hand) {
        if (c.d.kind === 'hechizo') continue;
        const d = c.d;
        let sc = rng.next() * 1.2;
        if (d.kind === 'edificio') sc += d.dmg > 0 ? (foes.length >= 1 ? 3.2 : 0) : -2;
        else {
          if (d.hits === 'estructuras') sc -= 9;
          if (airFoe) sc += d.hits === 'todo' ? 2.5 : -4;
          if (foes.length >= 2 && d.splash > 0) sc += 2;
          if (tank) sc += (d.dmg * d.count) / d.interval / 20;
          sc += (d.hp * d.count) / 140 + (d.dmg * d.count) / d.interval / 40 - d.cost * 0.15;
        }
        if (sc > bs) { bs = sc; best = c; }
      }
      if (best) {
        if (best.d.kind === 'edificio') place(best.slot, lane, -sgn * 40); // entre el Vértice y el río, para atraer el combate
        else place(best.slot, lane, back);
        return;
      }
    }
    // 3) ataque
    if (side.energy >= cfg.push || side.energy >= 9.5) {
      const pool = hand.filter((c) => c.d.kind !== 'hechizo');
      if (!pool.length) return;
      const hasTank = mine.some((u) => u.maxhp > 300 && (me === 1 ? u.y > MID - 60 : u.y < MID + 60));
      let best = pool[0], bs = -99;
      for (const c of pool) {
        const d = c.d;
        let s = rng.next() * 2 + (d.cost <= side.energy ? 0 : -9);
        if (d.kind === 'edificio') s += d.spawns ? 1.5 : -3;
        else {
          s += d.hits === 'estructuras' ? 2 : 0;
          s += d.hp * d.count > 300 ? 1.5 : 0;
          s += d.range > 60 && hasTank ? 3 : 0;
          s += d.cost >= 4 ? 0.8 : 0;
        }
        if (s > bs) { bs = s; best = c; }
      }
      const ens = sim.structsOf((1 - me) as Team).filter((s) => s.kind === 'vertex');
      let lane: 0 | 1 = ens[0].hp <= ens[1].hp ? 0 : 1;
      if (!ens[lane].alive) lane = (1 - lane) as 0 | 1;
      if (rng.chance(0.25)) lane = (1 - lane) as 0 | 1;
      if (best.d.kind === 'edificio') place(best.slot, lane, -sgn * 55);
      else {
        // si el carril rival está abierto, se despliega más adelante (zona ampliada)
        const open = sim.laneOpen(me, lane) && best.d.hits === 'estructuras';
        place(best.slot, lane, open ? -sgn * 180 : back);
      }
    }
  }
}

/** Partida: dos controladores de bando + la simulación. Cada paso aplica primero las entradas de ambos. */
export class Match {
  constructor(readonly sim: Sim, readonly ctl: [SideController, SideController]) {}
  step() { for (const c of this.ctl) c.update(TICK, this.sim); this.sim.step(); }
  run(maxSeconds: number) { const n = Math.ceil(maxSeconds / TICK); for (let i = 0; i < n && !this.sim.over; i++) this.step(); }
}
