import { Rng } from './rng';
import { CARDS, DEFAULT_DECK, type CardDef, type CardId } from './cards';

export const W = 360, H = 500, MID = 250;
export const LANE_X = [90, 270] as const;
export const TICK = 1 / 30;
export const NORMAL_TIME = 180, OVERTIME = 60;
export const ENERGY_MAX = 10, ENERGY_SECS = 2.8;
export type Team = 0 | 1;   // 0 = abajo (cian), 1 = arriba (magenta)
export type Lane = 0 | 1;

export interface Unit {
  id: number; team: Team; card: CardId; lane: Lane;
  x: number; y: number; px: number; py: number; bx: number;
  hp: number; maxhp: number; r: number; air: boolean; wall: boolean;
  cd: number; age: number; v: number; stage: number; first: boolean; life: number;
  target: Ent | null; flash: number; atk: number; phase: number;
}
export interface Struct {
  id: number; team: Team; kind: 'origin' | 'vertex'; lane: Lane | -1;
  x: number; y: number; hp: number; maxhp: number; r: number; cd: number; alive: boolean; flash: number; air: false;
}
export type Ent = Unit | Struct;
export interface Proj {
  kind: 'bolt' | 'arc'; team: Team; card: CardId; x: number; y: number; sx: number; sy: number; tx: number; ty: number;
  t: number; dur: number; dmg: number; splash: number; target: Ent | null; hitsAir: boolean;
}
export interface Spell { team: Team; x: number; y: number; r: number; t: number; dur: number; dmg: number; sdmg: number }
export interface Side { energy: number; deck: CardId[]; hand: CardId[]; queue: CardId[]; vertices: number }
export type SimEvent = { k: 'hit' | 'boom' | 'die' | 'shot' | 'spawn' | 'fall' | 'spell' | 'grow'; x: number; y: number; team: Team; card?: CardId };
export interface Result { winner: Team | null; reason: 'origen' | 'vertices' | 'empate' }

export const STRUCT_DEF = {
  origin: { hp: 1000, dmg: 28, range: 125, interval: 1.0, r: 20 },
  vertex: { hp: 600, dmg: 22, range: 115, interval: 1.0, r: 15 },
};
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const isUnit = (e: Ent): e is Unit => 'card' in e;
const alive = (e: Ent | null): e is Ent => !!e && e.hp > 0 && (!('alive' in e) || e.alive);

export class Sim {
  rng: Rng;
  t = 0;
  phase: 'normal' | 'muerte' = 'normal';
  result: Result | null = null;
  units: Unit[] = [];
  structs: Struct[] = [];
  projs: Proj[] = [];
  spells: Spell[] = [];
  sides: [Side, Side];
  events: SimEvent[] = [];
  record = false;           // el dibujo activa esto para recibir eventos
  private nid = 1;
  private tick = 0;

  constructor(seed: number, decks?: [CardId[], CardId[]]) {
    this.rng = new Rng(seed);
    const mk = (d: CardId[]): Side => {
      const q = this.rng.shuffle(d);
      return { energy: 5, deck: d.slice(), hand: q.slice(0, 4), queue: q.slice(4), vertices: 0 };
    };
    this.sides = [mk(decks?.[0] ?? DEFAULT_DECK), mk(decks?.[1] ?? DEFAULT_DECK)];
    for (const team of [0, 1] as Team[]) {
      const s = team === 0 ? 1 : -1; // 0 abajo, 1 arriba
      const oy = MID + s * 205, vy = MID + s * 130;
      this.structs.push(this.mkStruct(team, 'origin', -1, 180, oy));
      this.structs.push(this.mkStruct(team, 'vertex', 0, LANE_X[0], vy));
      this.structs.push(this.mkStruct(team, 'vertex', 1, LANE_X[1], vy));
    }
  }
  private mkStruct(team: Team, kind: 'origin' | 'vertex', lane: Lane | -1, x: number, y: number): Struct {
    const d = STRUCT_DEF[kind];
    return { id: this.nid++, team, kind, lane, x, y, hp: d.hp, maxhp: d.hp, r: d.r, cd: 0.5, alive: true, flash: 0, air: false };
  }
  get over() { return this.result !== null; }
  get limit() { return this.phase === 'normal' ? NORMAL_TIME : NORMAL_TIME + OVERTIME; }
  get timeLeft() { return Math.max(0, this.limit - this.t); }
  get energyMult() { return this.phase === 'muerte' || this.t >= NORMAL_TIME - 60 ? 2 : 1; }
  /** Vértices que `team` ha derribado al rival. */
  vertexKills(team: Team) { return this.structs.filter((s) => s.team !== team && s.kind === 'vertex' && !s.alive).length; }
  structsOf(team: Team) { return this.structs.filter((s) => s.team === team); }
  enemyOrigin(team: Team) { return this.structs.find((s) => s.team !== team && s.kind === 'origin')!; }
  private emit(k: SimEvent['k'], x: number, y: number, team: Team, card?: CardId) { if (this.record) this.events.push({ k, x, y, team, card }); }

  addEnergy(team: Team, n: number) { const s = this.sides[team]; s.energy = Math.min(ENERGY_MAX, s.energy + n); }

  /** ¿Se puede desplegar `card` en (x, y)? Cada bando solo en su mitad; los hechizos, en cualquier punto. */
  validPoint(team: Team, card: CardId, x: number, y: number): boolean {
    if (x < 0 || x > W || y < 0 || y > H) return false;
    if (CARDS[card].kind === 'hechizo') return true;
    return team === 0 ? y >= MID + 8 : y <= MID - 8;
  }
  canPlay(team: Team, slot: number, x: number, y: number): boolean {
    if (this.over) return false;
    const id = this.sides[team].hand[slot];
    return !!id && this.sides[team].energy >= CARDS[id].cost && this.validPoint(team, id, x, y);
  }
  /** Juega la carta de la mano `slot` en (x, y). Devuelve true si se jugó. */
  play(team: Team, slot: number, x: number, y: number): boolean {
    if (!this.canPlay(team, slot, x, y)) return false;
    const s = this.sides[team], id = s.hand[slot];
    s.energy -= CARDS[id].cost;
    this.spawn(team, id, x, y);
    s.hand[slot] = s.queue.shift()!;
    s.queue.push(id);
    return true;
  }
  /** Coloca una carta sin gastar energía ni mano (pruebas y capturas). */
  spawn(team: Team, id: CardId, x: number, y: number) {
    const d = CARDS[id];
    if (d.kind === 'hechizo') {
      this.spells.push({ team, x, y, r: d.splash, t: 0, dur: 1.1, dmg: d.dmg, sdmg: 80 });
      this.emit('spell', x, y, team, id);
      return;
    }
    const cy = team === 0 ? Math.min(H - 14, Math.max(MID + 12, y)) : Math.max(14, Math.min(MID - 12, y));
    const dir = team === 0 ? -1 : 1;
    const offs = d.count === 3 ? [[-11, 0], [11, 0], [0, -dir * 11]] : [[0, 0]];
    for (const [ox, oy] of offs) {
      const bx = Math.max(12, Math.min(W - 12, x + ox));
      const yy = cy + oy;
      this.units.push({
        id: this.nid++, team, card: id, lane: bx < 180 ? 0 : 1, x: bx, y: yy, px: bx, py: yy, bx,
        hp: d.hp, maxhp: d.hp, r: d.r, air: d.air, wall: d.kind === 'muro', cd: 0.3, age: 0, v: d.speed, stage: 0, first: true,
        life: d.kind === 'muro' ? 30 : Infinity, target: null, flash: 0, atk: 0, phase: this.rng.range(0, 6.28),
      });
    }
    this.emit('spawn', x, cy, team, id);
  }

  private damage(e: Ent, amount: number, from: Team) {
    if (!alive(e)) return;
    e.hp -= amount; e.flash = 0.12;
    if (e.hp <= 0) {
      if (!isUnit(e)) {
        e.hp = 0; e.alive = false;
        this.emit('fall', e.x, e.y, e.team);
      } else this.emit('die', e.x, e.y, e.team, e.card);
    }
    void from;
  }

  private findTarget(u: Unit, d: CardDef): Ent | null {
    let best: Ent | null = null, bd = Infinity;
    const aggro = Math.max(d.range + 25, 75);
    if (d.hits !== 'estructuras') {
      for (const o of this.units) {
        if (o.team === u.team || o.hp <= 0) continue;
        if (o.air && d.hits !== 'todo') continue;
        const dd = dist(u, o);
        if (dd < aggro && dd < bd) { bd = dd; best = o; }
      }
      if (best) return best;
    }
    bd = Infinity;
    for (const s of this.structs) {
      if (s.team === u.team || !s.alive) continue;
      const dd = dist(u, s) - s.r;
      if (dd < d.range + 30 && dd < bd) { bd = dd; best = s; }
    }
    return best;
  }
  private objective(u: Unit): Struct {
    const v = this.structs.find((s) => s.team !== u.team && s.kind === 'vertex' && s.lane === u.lane && s.alive);
    return v ?? this.enemyOrigin(u.team);
  }

  private updateUnit(u: Unit, dt: number) {
    const d = CARDS[u.card];
    u.px = u.x; u.py = u.y; u.age += dt; u.cd = Math.max(0, u.cd - dt); u.flash = Math.max(0, u.flash - dt); u.atk = Math.max(0, u.atk - dt);
    if (u.wall) { u.life -= dt; if (u.life <= 0) { u.hp = 0; this.emit('die', u.x, u.y, u.team, u.card); } return; }
    if (u.card === 'exponencial') {
      const st = Math.min(3, Math.floor(u.age / 4));
      if (st > u.stage) { u.stage = st; u.hp *= 2; u.maxhp *= 2; u.r *= Math.SQRT2; this.emit('grow', u.x, u.y, u.team, u.card); }
    }
    let slow = 1;
    for (const w of this.units) if (w.wall && w.team !== u.team && w.hp > 0 && dist(w, u) < CARDS.asintota.splash) { slow = 0.4; break; }
    if (!alive(u.target) || (this.tick + u.id) % 4 === 0) u.target = this.findTarget(u, d);
    const tg = u.target;
    const dir = u.team === 0 ? -1 : 1;
    let moving = true;
    if (tg) {
      const dd = dist(u, tg) - tg.r;
      if (dd <= d.range) {
        moving = false;
        if (u.cd <= 0) this.attack(u, d, tg);
      } else this.moveTo(u, tg.x - (u.x - u.bx), tg.y, u.v * slow, dt);
    } else {
      const o = this.objective(u);
      const vx = Math.max(-0.6, Math.min(0.6, (o.x - u.bx) * 0.03)) * u.v * slow;
      u.bx += vx * dt; u.y += dir * u.v * slow * dt;
    }
    if (u.card === 'vector') u.v = moving ? Math.min(120, u.v + 45 * dt) : d.speed;
    u.bx = Math.max(8, Math.min(W - 8, u.bx));
    u.y = Math.max(8, Math.min(H - 8, u.y));
    u.x = u.air ? u.bx + Math.sin(u.age * 3.4 + u.phase) * 20 : u.bx;
  }
  private moveTo(u: Unit, tx: number, ty: number, sp: number, dt: number) {
    const dx = tx - u.bx, dy = ty - u.y, dd = Math.hypot(dx, dy) || 1;
    const s = Math.min(sp * dt, dd);
    u.bx += (dx / dd) * s; u.y += (dy / dd) * s;
  }
  private attack(u: Unit, d: CardDef, tg: Ent) {
    u.cd = d.interval; u.atk = 0.22;
    let dmg = d.dmg;
    if (u.card === 'exponencial') dmg *= 1 + 0.5 * u.stage;
    if (u.card === 'vector' && u.first) { dmg *= 2; u.first = false; }
    if (d.range <= 20) { this.damage(tg, dmg, u.team); this.emit('hit', tg.x, tg.y, u.team, u.card); return; }
    const hitsAir = d.hits === 'todo';
    if (u.card === 'parabola') {
      this.projs.push({ kind: 'arc', team: u.team, card: u.card, x: u.x, y: u.y, sx: u.x, sy: u.y, tx: tg.x, ty: tg.y, t: 0, dur: 0.85, dmg, splash: d.splash, target: tg, hitsAir });
    } else {
      this.projs.push({ kind: 'bolt', team: u.team, card: u.card, x: u.x, y: u.y, sx: u.x, sy: u.y, tx: tg.x, ty: tg.y, t: 0, dur: 1, dmg, splash: 0, target: tg, hitsAir });
    }
    this.emit('shot', u.x, u.y, u.team, u.card);
  }

  private updateStruct(s: Struct, dt: number) {
    if (!s.alive) return;
    s.flash = Math.max(0, s.flash - dt); s.cd = Math.max(0, s.cd - dt);
    if (s.cd > 0) return;
    const d = STRUCT_DEF[s.kind];
    let best: Unit | null = null, bd = Infinity;
    for (const u of this.units) {
      if (u.team === s.team || u.hp <= 0) continue;
      const dd = dist(s, u);
      if (dd <= d.range && dd < bd) { bd = dd; best = u; }
    }
    if (!best) return;
    s.cd = d.interval;
    this.projs.push({ kind: 'bolt', team: s.team, card: 'puntos', x: s.x, y: s.y, sx: s.x, sy: s.y, tx: best.x, ty: best.y, t: 0, dur: 1, dmg: d.dmg, splash: 0, target: best, hitsAir: true });
    this.emit('shot', s.x, s.y, s.team);
  }

  private updateProj(p: Proj, dt: number): boolean {
    if (p.kind === 'bolt') {
      if (alive(p.target)) { p.tx = p.target.x; p.ty = p.target.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, dd = Math.hypot(dx, dy), step = 230 * dt;
      if (dd <= step + 4) {
        if (alive(p.target)) { this.damage(p.target, p.dmg, p.team); this.emit('hit', p.tx, p.ty, p.team, p.card); }
        return false;
      }
      p.x += (dx / dd) * step; p.y += (dy / dd) * step;
      return true;
    }
    p.t += dt;
    const k = Math.min(1, p.t / p.dur);
    p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k;
    if (p.t >= p.dur) {
      this.emit('boom', p.tx, p.ty, p.team, p.card);
      for (const u of this.units) if (u.team !== p.team && u.hp > 0 && (p.hitsAir || !u.air) && dist(u, { x: p.tx, y: p.ty }) <= p.splash) this.damage(u, p.dmg, p.team);
      for (const s of this.structs) if (s.team !== p.team && s.alive && dist(s, { x: p.tx, y: p.ty }) <= p.splash + s.r) this.damage(s, p.dmg, p.team);
      return false;
    }
    return true;
  }

  step() {
    if (this.over) return;
    const dt = TICK;
    this.t += dt; this.tick++;
    const regen = (dt / ENERGY_SECS) * this.energyMult;
    for (const s of this.sides) s.energy = Math.min(ENERGY_MAX, s.energy + regen);
    for (const u of this.units) if (u.hp > 0) this.updateUnit(u, dt);
    // separación entre unidades terrestres
    const gs = this.units.filter((u) => !u.air && !u.wall && u.hp > 0);
    for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
      const a = gs[i], b = gs[j], dx = b.bx - a.bx, dy = b.y - a.y, dd = Math.hypot(dx, dy), min = (a.r + b.r) * 0.9;
      if (dd < min && dd > 0.01) { const p = (min - dd) * 0.25; a.bx -= (dx / dd) * p; a.y -= (dy / dd) * p; b.bx += (dx / dd) * p; b.y += (dy / dd) * p; a.x = a.bx; b.x = b.bx; }
    }
    for (const s of this.structs) this.updateStruct(s, dt);
    this.projs = this.projs.filter((p) => this.updateProj(p, dt));
    this.spells = this.spells.filter((sp) => {
      sp.t += dt;
      if (sp.t < sp.dur) return true;
      this.emit('boom', sp.x, sp.y, sp.team, 'integral');
      for (const u of this.units) if (u.team !== sp.team && u.hp > 0 && dist(u, sp) <= sp.r) this.damage(u, sp.dmg, sp.team);
      for (const s of this.structs) if (s.team !== sp.team && s.alive && dist(s, sp) <= sp.r + s.r) this.damage(s, sp.sdmg, sp.team);
      return false;
    });
    this.units = this.units.filter((u) => u.hp > 0);
    for (const s of this.structs) if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 0.5);
    this.checkEnd();
  }

  private checkEnd() {
    const dead0 = !this.structs.find((s) => s.team === 0 && s.kind === 'origin')!.alive;
    const dead1 = !this.structs.find((s) => s.team === 1 && s.kind === 'origin')!.alive;
    if (dead0 || dead1) {
      this.result = { winner: dead0 && dead1 ? null : dead0 ? 1 : 0, reason: dead0 && dead1 ? 'empate' : 'origen' };
      return;
    }
    const k0 = this.vertexKills(0), k1 = this.vertexKills(1);
    if (this.phase === 'muerte' && k0 !== k1) { this.result = { winner: k0 > k1 ? 0 : 1, reason: 'vertices' }; return; }
    if (this.t >= this.limit) {
      if (k0 !== k1) this.result = { winner: k0 > k1 ? 0 : 1, reason: 'vertices' };
      else if (this.phase === 'normal') { this.phase = 'muerte'; }
      else this.result = { winner: null, reason: 'empate' };
    }
  }
}
