import { Rng } from './rng';
import { CARDS, DEFAULT_DECK, levelMult, type CardDef, type CardId, type Levels, type SpellFx } from './cards';

/** Geometría de la arena: el eje X (y = MID) es el río; dos puentes sobre los carriles. */
export const W = 360, H = 500, MID = 250;
export const LANE_X = [90, 270] as const;
export const RIVER_H = 14;          // semialto del río
export const BRIDGE_W = 46;         // ancho de cada puente
export const ZONE_DEPTH = 78;       // cuánto se adentra la zona ampliada en el campo rival
export const TICK = 1 / 30;
export const NORMAL_TIME = 180, EXTRA_TIME = 60;
export const ENERGY_MAX = 10, ENERGY_SECS = 2.8;
export const STRUCT_LVL_BONUS = 0.09;
export type Team = 0 | 1;   // 0 = abajo (cian), 1 = arriba (magenta)
export type Lane = 0 | 1;
export type Lv = Levels;
export const RIVER = { y0: MID - RIVER_H, y1: MID + RIVER_H };
export const BRIDGES: Array<{ x: number; w: number }> = LANE_X.map((x) => ({ x, w: BRIDGE_W }));

export interface Unit {
  id: number; team: Team; card: CardId; lane: Lane; level: number;
  x: number; y: number; px: number; py: number; bx: number;
  hp: number; maxhp: number; r: number; air: boolean; bld: boolean; dmg: number; cap: number;
  cd: number; age: number; v: number; stage: number; first: boolean; life: number; lifeMax: number;
  target: Ent | null; flash: number; atkT: number; phase: number; state: 'walk' | 'attack' | 'idle';
  slowT: number; hasteT: number; kb: number; kdir: number; spawnCd: number;
  mv: boolean; ax: number; ay: number; dead: boolean;
}
export interface Struct {
  id: number; team: Team; kind: 'origin' | 'vertex'; lane: Lane | -1; lvl: number; dmg: number;
  x: number; y: number; hp: number; maxhp: number; r: number; cd: number; alive: boolean; active: boolean; flash: number; air: false;
}
export type Ent = Unit | Struct;
export interface Proj {
  kind: 'bolt' | 'arc'; team: Team; card: CardId; x: number; y: number; sx: number; sy: number; tx: number; ty: number;
  t: number; dur: number; dmg: number; splash: number; target: Ent | null; hitsAir: boolean;
}
export interface Spell {
  team: Team; card: CardId; fx: SpellFx; x: number; y: number; r: number; t: number; delay: number; dur: number;
  dmg: number; sdmg: number; factor: number; push: number; applied: boolean;
}
export interface Side { energy: number; deck: CardId[]; hand: CardId[]; queue: CardId[]; next: CardId; vertices: number; levels: Lv; lvl: number }
export type SimEvent = { k: 'hit' | 'boom' | 'die' | 'shot' | 'spawn' | 'fall' | 'spell' | 'grow' | 'dmg' | 'wake' | 'push' | 'x2' | 'crown'; x: number; y: number; team: Team; card?: CardId; n?: number };
export type EndReason = 'origen' | 'coronas' | 'extra' | 'dano' | 'empate';
export interface Result { winner: Team | null; reason: EndReason; crowns: [number, number] }
export interface Rect { x0: number; y0: number; x1: number; y1: number; ext: boolean; lane: Lane | -1 }

export const STRUCT_DEF = {
  origin: { hp: 1000, dmg: 28, range: 125, interval: 1.0, r: 20 },
  vertex: { hp: 600, dmg: 22, range: 115, interval: 1.0, r: 15 },
};
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const isUnit = (e: Ent): e is Unit => 'card' in e;
const alive = (e: Ent | null): e is Ent => !!e && e.hp > 0 && (!('alive' in e) || e.alive);
const sideOf = (y: number) => (y < MID - RIVER_H ? -1 : y > MID + RIVER_H ? 1 : 0);
const nearBridge = (x: number) => (Math.abs(x - LANE_X[0]) <= Math.abs(x - LANE_X[1]) ? LANE_X[0] : LANE_X[1]);
export const onBridge = (x: number) => LANE_X.some((b) => Math.abs(x - b) <= BRIDGE_W / 2);
const SLOW = CARDS.asintota.spell!.factor, HASTE = CARDS.derivada.spell!.factor;

export class Sim {
  rng: Rng;
  t = 0;
  phase: 'normal' | 'extra' | 'fin' = 'normal';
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
  private pending: Unit[] = [];
  private wasX2 = false;

  constructor(seed: number, decks?: [CardId[], CardId[]], levels?: [Lv, Lv]) {
    this.rng = new Rng(seed);
    const mk = (d: CardId[], lv: Lv): Side => {
      const q = this.rng.shuffle(d);
      const ls = d.map((c) => lv[c] ?? 1);
      return { energy: 5, deck: d.slice(), hand: q.slice(0, 4), queue: q.slice(4), next: q[4], vertices: 0, levels: lv, lvl: Math.max(1, Math.round(ls.reduce((a, b) => a + b, 0) / ls.length)) };
    };
    this.sides = [mk(decks?.[0] ?? DEFAULT_DECK, levels?.[0] ?? {}), mk(decks?.[1] ?? DEFAULT_DECK, levels?.[1] ?? {})];
    for (const team of [0, 1] as Team[]) {
      const s = team === 0 ? 1 : -1;
      const oy = MID + s * 205, vy = MID + s * 130, lv = this.sides[team].lvl;
      this.structs.push(this.mkStruct(team, 'origin', -1, 180, oy, lv));
      this.structs.push(this.mkStruct(team, 'vertex', 0, LANE_X[0], vy, lv));
      this.structs.push(this.mkStruct(team, 'vertex', 1, LANE_X[1], vy, lv));
    }
  }
  private mkStruct(team: Team, kind: 'origin' | 'vertex', lane: Lane | -1, x: number, y: number, lvl: number): Struct {
    const d = STRUCT_DEF[kind], m = 1 + STRUCT_LVL_BONUS * (lvl - 1), hp = Math.round(d.hp * m);
    return { id: this.nid++, team, kind, lane, lvl, dmg: d.dmg * m, x, y, hp, maxhp: hp, r: d.r, cd: 0.5, alive: true, active: kind === 'vertex', flash: 0, air: false };
  }
  get over() { return this.result !== null; }
  get limit() { return this.phase === 'normal' ? NORMAL_TIME : NORMAL_TIME + EXTRA_TIME; }
  get timeLeft() { return Math.max(0, this.limit - this.t); }
  get energyMult() { return this.phase === 'extra' || this.t >= NORMAL_TIME - 60 ? 2 : 1; }
  /** Vértices que `team` ha derribado al rival. */
  vertexKills(team: Team) { return this.structs.filter((s) => s.team !== team && s.kind === 'vertex' && !s.alive).length; }
  /** Coronas [abajo, arriba]. */
  get crowns(): [number, number] { return [this.crownsOf(0), this.crownsOf(1)]; }
  /** Coronas de `team`: 1 por Vértice derribado; derribar el Origen vale las 3. */
  crownsOf(team: Team) { return this.enemyOrigin(team).alive ? this.vertexKills(team) : 3; }
  /** Daño total acumulado en las estructuras de `team` (desempate del tiempo extra). */
  damageTaken(team: Team) { return this.structsOf(team).reduce((a, s) => a + (s.maxhp - Math.max(0, s.hp)), 0); }
  structsOf(team: Team) { return this.structs.filter((s) => s.team === team); }
  enemyOrigin(team: Team) { return this.structs.find((s) => s.team !== team && s.kind === 'origin')!; }
  private emit(k: SimEvent['k'], x: number, y: number, team: Team, card?: CardId, n?: number) { if (this.record) this.events.push({ k, x, y, team, card, n }); }

  addEnergy(team: Team, n: number) { const s = this.sides[team]; s.energy = Math.min(ENERGY_MAX, s.energy + n); }

  /** ¿Está abierta la zona ampliada de `team` en el carril `lane`? (cayó el Vértice rival de ese carril) */
  laneOpen(team: Team, lane: Lane) { return this.structs.some((s) => s.team !== team && s.kind === 'vertex' && s.lane === lane && !s.alive); }
  /** Rectángulos donde `team` puede desplegar `card` (los hechizos, toda la arena). */
  deployRects(team: Team, card?: CardId): Rect[] {
    if (card && CARDS[card].kind === 'hechizo') return [{ x0: 0, y0: 0, x1: W, y1: H, ext: false, lane: -1 }];
    const g = RIVER_H + 6;
    const rs: Rect[] = [team === 0 ? { x0: 0, y0: MID + g, x1: W, y1: H, ext: false, lane: -1 } : { x0: 0, y0: 0, x1: W, y1: MID - g, ext: false, lane: -1 }];
    for (const lane of [0, 1] as Lane[]) {
      if (!this.laneOpen(team, lane)) continue;
      const x0 = lane === 0 ? 0 : W / 2, x1 = lane === 0 ? W / 2 : W;
      rs.push(team === 0 ? { x0, y0: MID - ZONE_DEPTH, x1, y1: MID - RIVER_H - 2, ext: true, lane } : { x0, y0: MID + RIVER_H + 2, x1, y1: MID + ZONE_DEPTH, ext: true, lane });
    }
    return rs;
  }
  /** Zonas de despliegue de unidades y edificios de `team` (incluye las ampliadas). */
  deployZones(team: Team): Array<{ x0: number; y0: number; x1: number; y1: number }> { return this.deployRects(team); }
  /** ¿Se puede desplegar `card` en (x, y)? */
  validPoint(team: Team, card: CardId, x: number, y: number): boolean {
    if (x < 0 || x > W || y < 0 || y > H) return false;
    return this.deployRects(team, card).some((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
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
    s.queue.push(id); s.next = s.queue[0];
    return true;
  }
  levelOf(team: Team, id: CardId) { return Math.max(1, this.sides[team].levels[id] ?? 1); }

  private mkUnit(team: Team, id: CardId, x: number, y: number, lvl: number): Unit {
    const d = CARDS[id], m = levelMult(lvl), bx = Math.max(12, Math.min(W - 12, x));
    const hp = Math.round(d.hp * m);
    return {
      id: this.nid++, team, card: id, lane: bx < W / 2 ? 0 : 1, level: lvl, x: bx, y, px: bx, py: y, bx,
      hp, maxhp: hp, r: d.r, air: d.air, bld: d.kind === 'edificio', dmg: d.dmg * m, cap: d.dmgCap ? d.dmgCap * m : Infinity,
      cd: 0.3, age: 0, v: d.speed, stage: 0, first: true, life: d.life ?? Infinity, lifeMax: d.life ?? Infinity,
      target: null, flash: 0, atkT: 0, state: 'idle', phase: this.rng.range(0, 6.28), slowT: 0, hasteT: 0, kb: 0, kdir: 0, spawnCd: 1.4,
      mv: false, ax: 0, ay: team === 0 ? -1 : 1, dead: false,
    };
  }
  /** Coloca una carta sin gastar energía ni mano (pruebas, capturas y el bot). */
  spawn(team: Team, id: CardId, x: number, y: number) {
    const d = CARDS[id], lvl = this.levelOf(team, id), m = levelMult(lvl);
    if (d.kind === 'hechizo') {
      const sp = d.spell!;
      this.spells.push({ team, card: id, fx: sp.fx, x, y, r: d.splash, t: 0, delay: sp.delay, dur: sp.dur, dmg: d.dmg * m, sdmg: sp.sdmg * m, factor: sp.factor, push: sp.push, applied: false });
      this.emit('spell', x, y, team, id);
      return;
    }
    const yy = Math.max(14, Math.min(H - 14, y));
    const dir = team === 0 ? -1 : 1;
    const offs = d.count === 3 ? [[-11, 0], [11, 0], [0, -dir * 11]] : [[0, 0]];
    for (const [ox, oy] of offs) {
      const u = this.mkUnit(team, id, x + ox, yy + oy, lvl);
      if (!u.air && !u.bld && Math.abs(u.y - MID) < RIVER_H && !onBridge(u.x)) u.y = MID + (team === 0 ? 1 : -1) * (RIVER_H + 1);
      u.py = u.y;
      this.units.push(u);
    }
    this.emit('spawn', x, yy, team, id);
  }

  /** Aplica daño a una entidad. `src` + `melee` activan el reflejo del Valor absoluto. */
  hit(e: Ent, amount: number, from: Team, src?: Unit, melee = false) {
    if (!alive(e)) return;
    if (isUnit(e)) {
      amount = Math.min(amount, e.cap);
      const rf = CARDS[e.card].reflect;
      if (rf && melee && src && src.team !== e.team) this.hit(src, amount * rf, e.team);
    }
    e.hp -= amount; e.flash = 0.12;
    this.emit('dmg', e.x, e.y, e.team, undefined, Math.round(amount));
    if (!isUnit(e) && e.kind === 'origin') this.wake(e);
    if (e.hp <= 0) {
      if (!isUnit(e)) {
        e.hp = 0; e.alive = false;
        this.emit('fall', e.x, e.y, e.team); this.emit('crown', e.x, e.y, e.team === 0 ? 1 : 0);
        if (e.kind === 'vertex') this.wake(this.structs.find((s) => s.team === e.team && s.kind === 'origin')!);
      } else this.kill(e);
    }
    void from;
  }
  private wake(o: Struct) { if (o.alive && !o.active) { o.active = true; o.cd = 0.8; this.emit('wake', o.x, o.y, o.team); } }
  private kill(u: Unit) {
    if (u.dead) return;
    u.dead = true; u.hp = Math.min(u.hp, 0);
    this.emit('die', u.x, u.y, u.team, u.card);
    const ds = CARDS[u.card].deathSpawn;
    if (ds) for (let i = 0; i < ds.n; i++) {
      const a = (i / ds.n) * 6.283 + 0.5, c = this.mkUnit(u.team, ds.card, u.x + Math.cos(a) * 12, u.y + Math.sin(a) * 12, u.level);
      this.pending.push(c);
    }
  }
  private area(team: Team, x: number, y: number, r: number, dmg: number, air: boolean, src?: Unit) {
    for (const u of this.units) if (u.team !== team && u.hp > 0 && (air || !u.air) && dist(u, { x, y }) <= r + u.r * 0.5) this.hit(u, dmg, team, src);
    for (const s of this.structs) if (s.team !== team && s.alive && dist(s, { x, y }) <= r + s.r) this.hit(s, dmg, team, src);
  }

  private findTarget(u: Unit, d: CardDef): Ent | null {
    let best: Ent | null = null, bd = Infinity;
    const aggro = Math.max(d.range + 25, 75);
    const melee = d.range <= 20 && !u.air;
    if (d.hits !== 'estructuras') {
      for (const o of this.units) {
        if (o.team === u.team || o.hp <= 0) continue;
        if (o.air && d.hits !== 'todo') continue;
        if (melee) { const a = sideOf(u.y), b = sideOf(o.y); if (a && b && a !== b) continue; }
        const dd = dist(u, o);
        if (dd < aggro && dd < bd) { bd = dd; best = o; }
      }
      if (best) return best;
    } else {
      for (const o of this.units) {
        if (o.team === u.team || o.hp <= 0 || !o.bld) continue;
        const a = sideOf(u.y), b = sideOf(o.y); if (a && b && a !== b) continue;
        const dd = dist(u, o);
        if (dd < 130 && dd < bd) { bd = dd; best = o; }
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

  /** Avanza hacia (gx, gy); las unidades terrestres rodean el río por el puente más conveniente. */
  private navigate(u: Unit, gx: number, gy: number, sp: number, dt: number) {
    let ax = gx, ay = gy;
    if (!u.air) {
      const su = sideOf(u.y), sg = gy < MID ? -1 : 1;
      if (su !== sg) {
        if (su === 0) { ax = nearBridge(u.bx); ay = MID + sg * (RIVER_H + 8); }
        else {
          const b = Math.abs(u.bx - LANE_X[0]) + Math.abs(LANE_X[0] - gx) * 0.5 <= Math.abs(u.bx - LANE_X[1]) + Math.abs(LANE_X[1] - gx) * 0.5 ? LANE_X[0] : LANE_X[1];
          if (Math.abs(u.bx - b) > BRIDGE_W / 2 - 8) { ax = b; ay = MID + su * (RIVER_H + 6); } else { ax = b; ay = MID + sg * (RIVER_H + 8); }
        }
      }
    }
    const dx = ax - u.bx, dy = ay - u.y, dd = Math.hypot(dx, dy) || 1, s = Math.min(sp * dt, dd);
    u.bx += (dx / dd) * s; u.y += (dy / dd) * s;
  }
  /** Las unidades terrestres no pisan el río fuera de los puentes. */
  private riverClamp(u: Unit) {
    if (u.air || u.bld || Math.abs(u.y - MID) >= RIVER_H || onBridge(u.bx)) return;
    if (Math.abs(u.py - MID) < RIVER_H - 0.01) { // ya iba sobre un puente: se desliza hasta su borde
      const b = nearBridge(u.bx); u.bx = b + Math.sign(u.bx - b || 1) * (BRIDGE_W / 2 - 1);
    } else u.y = MID + (u.py < MID ? -1 : 1) * RIVER_H;
    u.x = u.bx;
  }

  private updateUnit(u: Unit, dt: number) {
    const d = CARDS[u.card];
    u.px = u.x; u.py = u.y; u.age += dt; u.flash = Math.max(0, u.flash - dt); u.atkT = Math.max(0, u.atkT - dt);
    u.slowT = Math.max(0, u.slowT - dt); u.hasteT = Math.max(0, u.hasteT - dt);
    const sp = (u.slowT > 0 ? SLOW : 1) * (u.hasteT > 0 ? HASTE : 1);
    u.cd = Math.max(0, u.cd - dt * sp);
    if (u.bld) this.updateBuilding(u, d, dt);
    if (u.bld) return;
    if (u.kb > 0) { // empujado por un hechizo
      const s = Math.min(u.kb, 240 * dt); u.kb -= s; u.y = Math.max(8, Math.min(H - 8, u.y + u.kdir * s)); u.mv = false;
      this.riverClamp(u); u.x = u.air ? u.bx + Math.sin(u.age * 3.4 + u.phase) * 20 : u.bx; return;
    }
    if (d.grow) {
      const st = Math.min(3, Math.floor(u.age / 4));
      if (st > u.stage) { u.stage = st; u.hp *= 2; u.maxhp *= 2; u.r *= Math.SQRT2; u.cap *= 2; this.emit('grow', u.x, u.y, u.team, u.card); }
    }
    if (!alive(u.target) || (this.tick + u.id) % 4 === 0) u.target = this.findTarget(u, d);
    const tg = u.target;
    u.mv = true;
    if (tg) {
      const dd = dist(u, tg) - tg.r;
      if (dd <= d.range) { u.mv = false; if (u.cd <= 0) this.attack(u, d, tg); }
      else this.navigate(u, tg.x - (u.x - u.bx), tg.y, u.v * sp, dt);
    } else {
      const o = this.objective(u);
      this.navigate(u, o.x, o.y, u.v * sp, dt);
    }
    if (d.charge) u.v = u.mv ? Math.min(120, u.v + 45 * dt) : d.speed;
    u.bx = Math.max(8, Math.min(W - 8, u.bx));
    u.y = Math.max(8, Math.min(H - 8, u.y));
    u.x = u.air ? u.bx + Math.sin(u.age * 3.4 + u.phase) * 20 : u.bx;
    this.riverClamp(u);
    u.state = u.atkT > 0 ? 'attack' : u.mv ? 'walk' : 'idle';
  }
  private updateBuilding(u: Unit, d: CardDef, dt: number) {
    u.life -= dt;
    u.hp -= (u.maxhp / u.lifeMax) * dt; // la estructura se desgasta con el tiempo
    if (u.life <= 0 || u.hp <= 0) { u.hp = 0; this.kill(u); return; }
    if (d.spawns) {
      u.spawnCd -= dt;
      if (u.spawnCd <= 0) {
        u.spawnCd = d.spawns.every;
        const dir = u.team === 0 ? -1 : 1, c = this.mkUnit(u.team, d.spawns.card, u.x + this.rng.range(-8, 8), u.y + dir * 20, u.level);
        c.lane = u.lane; this.pending.push(c); this.emit('spawn', c.x, c.y, u.team, d.spawns.card);
      }
    }
    if (d.dmg > 0) {
      if (!alive(u.target) || (this.tick + u.id) % 4 === 0) {
        let best: Ent | null = null, bd = Infinity;
        for (const o of this.units) { if (o.team === u.team || o.hp <= 0) continue; const dd = dist(u, o); if (dd <= d.range && dd < bd) { bd = dd; best = o; } }
        u.target = best;
      }
      if (u.target && dist(u, u.target) > d.range) u.target = null;
      if (u.target && u.cd <= 0) this.attack(u, d, u.target);
    }
  }
  private attack(u: Unit, d: CardDef, tg: Ent) {
    u.cd = d.interval; u.atkT = 0.22;
    const dx = tg.x - u.x, dy = tg.y - u.y, dl = Math.hypot(dx, dy) || 1; u.ax = dx / dl; u.ay = dy / dl;
    let dmg = u.dmg;
    if (d.grow) dmg *= 1 + 0.5 * u.stage;
    if (d.charge && u.first) { dmg *= 2; u.first = false; }
    if (d.range <= 20) {
      if (d.splash > 0) this.area(u.team, tg.x, tg.y, d.splash, dmg, false, u);
      else this.hit(tg, dmg, u.team, u, true);
      this.emit('hit', tg.x, tg.y, u.team, u.card);
      return;
    }
    const hitsAir = d.hits === 'todo';
    if (u.card === 'parabola') {
      this.projs.push({ kind: 'arc', team: u.team, card: u.card, x: u.x, y: u.y, sx: u.x, sy: u.y, tx: tg.x, ty: tg.y, t: 0, dur: 0.85, dmg, splash: d.splash, target: tg, hitsAir });
    } else {
      this.projs.push({ kind: 'bolt', team: u.team, card: u.card, x: u.x, y: u.y, sx: u.x, sy: u.y, tx: tg.x, ty: tg.y, t: 0, dur: 1, dmg, splash: d.splash, target: tg, hitsAir });
    }
    this.emit('shot', u.x, u.y, u.team, u.card);
  }

  private updateStruct(s: Struct, dt: number) {
    if (!s.alive) return;
    s.flash = Math.max(0, s.flash - dt); s.cd = Math.max(0, s.cd - dt);
    if (!s.active || s.cd > 0) return; // el Origen duerme hasta recibir daño o perder un Vértice
    const d = STRUCT_DEF[s.kind];
    let best: Unit | null = null, bd = Infinity;
    for (const u of this.units) {
      if (u.team === s.team || u.hp <= 0) continue;
      const dd = dist(s, u);
      if (dd <= d.range && dd < bd) { bd = dd; best = u; }
    }
    if (!best) return;
    s.cd = d.interval;
    this.projs.push({ kind: 'bolt', team: s.team, card: 'puntos', x: s.x, y: s.y, sx: s.x, sy: s.y, tx: best.x, ty: best.y, t: 0, dur: 1, dmg: s.dmg, splash: 0, target: best, hitsAir: true });
    this.emit('shot', s.x, s.y, s.team);
  }

  private updateProj(p: Proj, dt: number): boolean {
    if (p.kind === 'bolt') {
      if (alive(p.target)) { p.tx = p.target.x; p.ty = p.target.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, dd = Math.hypot(dx, dy), step = 230 * dt;
      if (dd <= step + 4) {
        if (p.splash > 0) { this.emit('boom', p.tx, p.ty, p.team, p.card); this.area(p.team, p.tx, p.ty, p.splash, p.dmg, p.hitsAir); }
        else if (alive(p.target)) { this.hit(p.target, p.dmg, p.team); this.emit('hit', p.tx, p.ty, p.team, p.card); }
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
      this.area(p.team, p.tx, p.ty, p.splash, p.dmg, p.hitsAir);
      return false;
    }
    return true;
  }

  private updateSpell(sp: Spell, dt: number): boolean {
    sp.t += dt;
    const inside = (e: { x: number; y: number }) => dist(e, sp) <= sp.r;
    if (sp.fx === 'frenar' && sp.t >= sp.delay) for (const u of this.units) if (u.team !== sp.team && u.hp > 0 && !u.bld && inside(u)) u.slowT = 0.3;
    if (sp.fx === 'acelerar' && sp.t >= sp.delay) for (const u of this.units) if (u.team === sp.team && u.hp > 0 && !u.bld && inside(u)) u.hasteT = 0.3;
    if (!sp.applied && sp.t >= sp.delay) {
      sp.applied = true;
      if (sp.fx === 'dano') {
        this.emit('boom', sp.x, sp.y, sp.team, sp.card);
        for (const u of this.units) if (u.team !== sp.team && u.hp > 0 && dist(u, sp) <= sp.r + u.r * 0.5) this.hit(u, sp.dmg, sp.team);
        for (const s of this.structs) if (s.team !== sp.team && s.alive && dist(s, sp) <= sp.r + s.r) this.hit(s, sp.sdmg, sp.team);
      } else if (sp.fx === 'empujar') {
        this.emit('push', sp.x, sp.y, sp.team, sp.card);
        const dir = sp.team === 0 ? -1 : 1; // lejos de quien lanza
        for (const u of this.units) if (u.team !== sp.team && u.hp > 0 && !u.bld && dist(u, sp) <= sp.r + u.r * 0.5) { u.kb = sp.push; u.kdir = dir; u.target = null; this.hit(u, sp.dmg, sp.team); }
      }
    }
    return sp.t < sp.dur;
  }

  step() {
    if (this.over) return;
    const dt = TICK;
    this.t += dt; this.tick++;
    const regen = (dt / ENERGY_SECS) * this.energyMult;
    for (const s of this.sides) s.energy = Math.min(ENERGY_MAX, s.energy + regen);
    const x2 = this.energyMult === 2; if (x2 && !this.wasX2) this.emit('x2', W / 2, MID, 0); this.wasX2 = x2;
    for (const u of this.units) if (u.hp > 0) this.updateUnit(u, dt);
    if (this.pending.length) { this.units.push(...this.pending); this.pending = []; }
    // separación entre unidades terrestres
    const gs = this.units.filter((u) => !u.air && !u.bld && u.hp > 0);
    for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
      const a = gs[i], b = gs[j], dx = b.bx - a.bx, dy = b.y - a.y, dd = Math.hypot(dx, dy), min = (a.r + b.r) * 0.9;
      if (dd < min && dd > 0.01) { const p = (min - dd) * 0.25; a.bx -= (dx / dd) * p; a.y -= (dy / dd) * p; b.bx += (dx / dd) * p; b.y += (dy / dd) * p; a.x = a.bx; b.x = b.bx; }
    }
    for (const u of gs) { this.riverClamp(u); }
    for (const s of this.structs) this.updateStruct(s, dt);
    this.projs = this.projs.filter((p) => this.updateProj(p, dt));
    this.spells = this.spells.filter((sp) => this.updateSpell(sp, dt));
    if (this.pending.length) { this.units.push(...this.pending); this.pending = []; }
    this.units = this.units.filter((u) => u.hp > 0);
    this.checkEnd();
    if (this.result) this.phase = 'fin';
  }

  private checkEnd() {
    const dead0 = !this.structs.find((s) => s.team === 0 && s.kind === 'origin')!.alive;
    const dead1 = !this.structs.find((s) => s.team === 1 && s.kind === 'origin')!.alive;
    const c0 = this.crownsOf(0), c1 = this.crownsOf(1), crowns: [number, number] = [c0, c1];
    if (dead0 || dead1) {
      this.result = dead0 && dead1 ? { winner: null, reason: 'empate', crowns } : { winner: dead0 ? 1 : 0, reason: 'origen', crowns };
      return;
    }
    if (this.phase === 'extra' && c0 !== c1) { this.result = { winner: c0 > c1 ? 0 : 1, reason: 'extra', crowns }; return; }
    if (this.t >= this.limit) {
      if (this.phase === 'normal') {
        if (c0 !== c1) this.result = { winner: c0 > c1 ? 0 : 1, reason: 'coronas', crowns };
        else this.phase = 'extra'; // empate: 1 minuto en el que la siguiente corona gana
      } else {
        const d0 = this.damageTaken(0), d1 = this.damageTaken(1);
        this.result = Math.abs(d0 - d1) < 1e-6 ? { winner: null, reason: 'empate', crowns } : { winner: d0 < d1 ? 0 : 1, reason: 'dano', crowns };
      }
    }
  }
}
