import { CARDS, type CardId } from '../core/cards';
import { Bot, HumanController, Match, type Dif, type SideController } from '../core/control';
import { Rng } from '../core/rng';
import { siguienteReto, type Reto } from '../core/retos';
import { ENERGY_MAX, H, MID, NORMAL_TIME, Sim, TICK, W, type Team } from '../core/sim';
import { buzz, sfx } from './audio';
import { cardIcon, COL, drawScene, Fx, teamColor, type View } from './draw';

export type Mode = 'bot' | 'duo';
export interface SideStats { vertices: number; retosOk: number; retosTotal: number; bestStreak: number }
export interface BattleResult { mode: Mode; dif: Dif; winner: Team | null; reason: string; stats: [SideStats, SideStats]; time: number }
export interface BattleOpts { mode: Mode; dif: Dif; seed: number }

const LOCK_SECS = 4;
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Panel de un jugador humano: energía, mano, siguiente carta y reto. */
class Panel {
  el: HTMLElement;
  sel = -1;
  ok = 0; total = 0; streak = 0; best = 0;
  reto!: Reto; private rng: Rng; private prevKind?: Reto['kind'];
  private lock = 0; private nextIn = 0; private marks: Array<'good' | 'bad' | ''> = ['', '', '', ''];
  private handIds: string[] = []; private cardEls: HTMLButtonElement[] = []; private optEls: HTMLButtonElement[] = [];
  private eFill: HTMLElement; private eTxt: HTMLElement; private nextImg: HTMLImageElement; private q: HTMLElement; private lockEl: HTMLElement; private streakEl: HTMLElement; private erow: HTMLElement;
  active = false;

  constructor(readonly b: Battle, readonly team: Team, seed: number, compact: boolean, rotated: boolean) {
    this.rng = new Rng(seed);
    const el = (this.el = document.createElement('div'));
    el.className = `panel t${team} ${compact ? 'compact' : 'big'} ${rotated ? 'rot' : ''}`;
    el.innerHTML = `
      <div class="erow"><div class="ebar"><i></i><span class="etxt">5</span></div><div class="next"><small>Sig.</small><img alt=""></div></div>
      <div class="hand">${[0, 1, 2, 3].map(() => `<button class="card" type="button"><img alt=""><b class="cost"></b><span class="cname"></span></button>`).join('')}</div>
      <div class="reto"><div class="q"></div><div class="opts">${[0, 1, 2, 3].map(() => `<button type="button" class="opt"></button>`).join('')}</div><div class="lock"></div><span class="streak"></span></div>`;
    this.cardEls = [...el.querySelectorAll<HTMLButtonElement>('.card')];
    this.optEls = [...el.querySelectorAll<HTMLButtonElement>('.opt')];
    this.eFill = el.querySelector('.ebar i')!; this.eTxt = el.querySelector('.etxt')!; this.nextImg = el.querySelector('.next img')!;
    this.q = el.querySelector('.q')!; this.lockEl = el.querySelector('.lock')!; this.streakEl = el.querySelector('.streak')!; this.erow = el.querySelector('.erow')!;
    this.cardEls.forEach((c, i) => c.addEventListener('pointerdown', (e) => { e.preventDefault(); this.select(i); }));
    this.optEls.forEach((o, i) => o.addEventListener('pointerdown', (e) => { e.preventDefault(); this.answer(i); }));
    this.newReto();
  }
  select(i: number) {
    if (this.b.paused) return;
    const id = this.b.sim.sides[this.team].hand[i];
    sfx('ui');
    if (this.sel === i) { this.sel = -1; return; }
    if (this.b.sim.sides[this.team].energy < CARDS[id].cost) { sfx('nope'); this.flashPoor(i); }
    this.sel = i;
  }
  private flashPoor(i: number) { const c = this.cardEls[i]; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
  newReto() {
    this.reto = siguienteReto(this.rng, this.prevKind); this.prevKind = this.reto.kind;
    this.marks = ['', '', '', '']; this.q.textContent = this.reto.prompt;
    this.optEls.forEach((o, i) => { o.textContent = this.reto.options[i]; });
    this.fit();
  }
  /** Reduce la letra hasta que la pregunta quepa en una línea (modo compacto). */
  fit() {
    this.q.style.fontSize = '';
    if (!this.el.classList.contains('compact') || !this.el.isConnected) return;
    let fs = 14; this.q.style.fontSize = fs + 'px';
    while (this.q.scrollWidth > this.q.clientWidth + 1 && fs > 9) { fs -= 0.5; this.q.style.fontSize = fs + 'px'; }
  }
  answer(i: number) {
    if (!this.active || this.b.paused || this.lock > 0 || this.nextIn > 0 || this.b.sim.over) return;
    this.total++;
    const good = i === this.reto.correct;
    if (good) {
      this.ok++; this.streak++; this.best = Math.max(this.best, this.streak);
      const n = this.streak >= 3 ? 3 : 2;
      this.b.sim.addEnergy(this.team, n);
      this.marks[i] = 'good'; this.nextIn = 0.5; sfx('good'); buzz(15);
      this.popText(`+${n}`);
    } else {
      this.streak = 0; this.marks[i] = 'bad'; this.marks[this.reto.correct] = 'good'; this.lock = LOCK_SECS; sfx('bad'); buzz(40);
    }
  }
  private popText(t: string) {
    const s = document.createElement('span'); s.className = 'epop'; s.textContent = t + ' ⚡'; this.erow.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
  update(dt: number) {
    const sim = this.b.sim, side = sim.sides[this.team];
    if (!this.b.paused) {
      if (this.lock > 0) { this.lock -= dt; if (this.lock <= 0) { this.lock = 0; this.newReto(); } }
      if (this.nextIn > 0) { this.nextIn -= dt; if (this.nextIn <= 0) { this.nextIn = 0; this.newReto(); } }
    }
    this.eFill.style.width = (100 * side.energy) / ENERGY_MAX + '%';
    this.eTxt.textContent = String(Math.floor(side.energy));
    this.el.classList.toggle('x2', sim.energyMult === 2);
    const ids = side.hand.join(',') + '|' + side.queue[0];
    if (ids !== this.handIds.join(',')) {
      this.handIds = [ids];
      side.hand.forEach((id, i) => { const c = this.cardEls[i], d = CARDS[id]; (c.querySelector('img') as HTMLImageElement).src = cardIcon(id, 56, teamColor(this.team)); c.querySelector('.cost')!.textContent = String(d.cost); c.querySelector('.cname')!.textContent = d.nombre; });
      this.nextImg.src = cardIcon(side.queue[0], 40, teamColor(this.team));
    }
    side.hand.forEach((id, i) => { const c = this.cardEls[i]; c.classList.toggle('poor', side.energy < CARDS[id].cost); c.classList.toggle('sel', this.sel === i); });
    this.optEls.forEach((o, i) => { o.classList.toggle('good', this.marks[i] === 'good'); o.classList.toggle('bad', this.marks[i] === 'bad'); o.disabled = this.lock > 0 && this.marks[i] === ''; });
    this.el.classList.toggle('locked', this.lock > 0);
    this.lockEl.style.transform = `scaleX(${this.lock / LOCK_SECS})`;
    this.streakEl.textContent = this.streak >= 2 ? `Racha ×${this.streak}` : '';
  }
  selectedCard(): CardId | null { return this.sel >= 0 ? this.b.sim.sides[this.team].hand[this.sel] : null; }
  stats(): SideStats { return { vertices: this.b.sim.vertexKills(this.team), retosOk: this.ok, retosTotal: this.total, bestStreak: this.best }; }
}

export class Battle {
  sim: Sim; match: Match; human: HumanController[] = []; panels: Panel[] = []; bot: Bot | null = null;
  paused = false; countdown = 3.2; started = false; endTimer = -1; destroyed = false;
  private root: HTMLElement; private cv!: HTMLCanvasElement; private c!: CanvasRenderingContext2D; private fx = new Fx();
  private acc = 0; private last = 0; private time = 0; private raf = 0; private scale = 1; private ox = 0; private oy = 0; private dpr = 1;
  private timerEls: HTMLElement[] = []; private cdEls: HTMLElement[] = []; private pauseEl!: HTMLElement; private lastCd = 4; private ro?: ResizeObserver;
  private onVis = () => { if (document.hidden) this.pause(); };

  constructor(host: HTMLElement, readonly opts: BattleOpts, private onEnd: (r: BattleResult) => void, private onExit: () => void) {
    this.sim = new Sim(opts.seed);
    this.sim.record = true;
    const duo = opts.mode === 'duo';
    const h0 = new HumanController(0);
    this.human[0] = h0;
    let c1: SideController;
    if (duo) { const h1 = new HumanController(1); this.human[1] = h1; c1 = h1; } else { this.bot = new Bot(1, opts.dif, opts.seed ^ 0x5bd1e995); c1 = this.bot; }
    this.match = new Match(this.sim, [h0, c1]);
    this.root = host;
    host.innerHTML = '';
    const wrap = document.createElement('div'); wrap.className = `battle ${duo ? 'duo' : 'solo'}`;
    const arena = document.createElement('div'); arena.className = 'arena';
    this.cv = document.createElement('canvas'); this.cv.className = 'arena-cv'; arena.appendChild(this.cv);
    this.c = this.cv.getContext('2d')!;
    const p0 = new Panel(this, 0, opts.seed * 31 + 7, duo, false); this.panels[0] = p0;
    if (duo) {
      const p1 = new Panel(this, 1, opts.seed * 17 + 1234567, true, true); this.panels[1] = p1; wrap.appendChild(p1.el);
    }
    wrap.appendChild(arena); wrap.appendChild(p0.el);
    // HUD
    const hud = document.createElement('div'); hud.className = 'hud';
    const mkTimer = (rot: boolean) => { const t = document.createElement('div'); t.className = 'timer' + (rot ? ' rot' : ''); hud.appendChild(t); this.timerEls.push(t); };
    mkTimer(false); if (duo) mkTimer(true);
    const pb = document.createElement('button'); pb.className = 'pausebtn'; pb.type = 'button'; pb.setAttribute('aria-label', 'Pausa'); pb.innerHTML = '<span></span><span></span>';
    pb.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pause(); });
    hud.appendChild(pb);
    arena.appendChild(hud);
    const mkCd = (rot: boolean) => { const d = document.createElement('div'); d.className = 'cdown' + (rot ? ' rot' : ''); arena.appendChild(d); this.cdEls.push(d); };
    mkCd(false); if (duo) mkCd(true);
    this.pauseEl = document.createElement('div'); this.pauseEl.className = 'pause hidden';
    this.pauseEl.innerHTML = `<div class="box"><h2>Pausa</h2><button class="btn" data-a="resume">Continuar</button><button class="btn ghost" data-a="exit">Salir al menú</button></div>`;
    this.pauseEl.addEventListener('click', (e) => { const a = (e.target as HTMLElement).dataset.a; if (a === 'resume') this.resume(); if (a === 'exit') this.exit(); });
    arena.appendChild(this.pauseEl);
    host.appendChild(wrap);
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); this.tap(e); });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(arena);
    document.addEventListener('visibilitychange', this.onVis);
    this.panels.forEach((p) => p.update(0)); this.panels.forEach((p) => p.el.isConnected && p.newReto());
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  private resize() {
    const r = this.cv.getBoundingClientRect(); if (!r.width) return;
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
    this.scale = Math.min(r.width / W, r.height / H);
    this.ox = (r.width - W * this.scale) / 2; this.oy = (r.height - H * this.scale) / 2;
    this.panels.forEach((p) => p.fit());
  }

  /** Un toque en la arena: se atiende por separado, así dos jugadores pueden tocar a la vez. */
  private tap(e: PointerEvent) {
    if (this.paused || !this.started || this.sim.over) return;
    const r = this.cv.getBoundingClientRect();
    const x = (e.clientX - r.left - this.ox) / this.scale, y = (e.clientY - r.top - this.oy) / this.scale;
    if (x < 0 || x > W || y < 0 || y > H) return;
    const own: Team = y >= MID ? 0 : 1;
    const order: Team[] = [own, (1 - own) as Team];
    for (const t of order) {
      const p = this.panels[t]; if (!p) continue;
      const id = p.selectedCard(); if (!id) continue;
      if (t !== own && CARDS[id].kind !== 'hechizo') continue;
      if (this.sim.canPlay(t, p.sel, x, y)) { this.human[t].input(p.sel, x, y); p.sel = -1; buzz(10); }
      else { sfx('nope'); const side = this.sim.sides[t]; this.fx.pop(x, y, side.energy < CARDS[id].cost ? 'Energía' : 'Tu mitad', COL.orange); }
      return;
    }
  }

  pause() { if (this.paused || this.sim.over) return; this.paused = true; this.pauseEl.classList.remove('hidden'); }
  resume() { this.paused = false; this.pauseEl.classList.add('hidden'); this.last = performance.now(); }
  /** Botón atrás de Android. */
  back() { if (this.paused) this.resume(); else this.pause(); }
  exit() { this.destroy(); this.onExit(); }
  destroy() { this.destroyed = true; cancelAnimationFrame(this.raf); this.ro?.disconnect(); document.removeEventListener('visibilitychange', this.onVis); }

  /** Avanza la simulación `sec` segundos (ganchos de e2e y pruebas visuales). */
  advance(sec: number) {
    this.started = true; this.countdown = 0; this.panels.forEach((p) => (p.active = true)); this.cdEls.forEach((d) => d.classList.add('hidden'));
    const n = Math.round(sec / TICK);
    for (let i = 0; i < n && !this.sim.over; i++) { this.match.step(); this.fx.consume(this.sim.events, () => {}); this.fx.update(TICK); }
    this.time += sec;
  }

  private frame(ts: number) {
    if (this.destroyed) return;
    const dt = Math.min(0.1, (ts - this.last) / 1000); this.last = ts;
    if (!this.paused) {
      this.time += dt;
      if (!this.started) this.tickCountdown(dt);
      else if (!this.sim.over) {
        this.acc += dt;
        while (this.acc >= TICK && !this.sim.over) { this.match.step(); this.acc -= TICK; }
        if (this.sim.over) this.finish();
      } else if (this.endTimer >= 0) {
        this.endTimer -= dt;
        if (this.endTimer < 0) this.onEnd(this.makeResult());
      }
      this.fx.consume(this.sim.events, (n) => sfx(n));
      this.fx.update(dt);
      this.panels.forEach((p) => p.update(dt));
    }
    this.render();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  private tickCountdown(dt: number) {
    this.countdown -= dt;
    const n = Math.ceil(this.countdown);
    if (n !== this.lastCd) { this.lastCd = n; if (n > 0) sfx('tick'); }
    const txt = this.countdown > 0 ? String(Math.min(3, n)) : '¡Ya!';
    this.cdEls.forEach((d) => { d.textContent = txt; d.classList.toggle('hidden', this.countdown < -0.5); });
    if (this.countdown <= 0 && !this.started) { this.started = true; sfx('go'); this.panels.forEach((p) => (p.active = true)); }
  }
  private finish() {
    this.endTimer = 1.8;
    const w = this.sim.result!.winner;
    if (this.opts.mode === 'bot') sfx(w === 0 ? 'win' : w === null ? 'tick' : 'lose'); else sfx('win');
  }
  private makeResult(): BattleResult {
    const r = this.sim.result!;
    const botStats: SideStats = { vertices: this.sim.vertexKills(1), retosOk: this.bot?.retosOk ?? 0, retosTotal: this.bot?.retosTotal ?? 0, bestStreak: 0 };
    return { mode: this.opts.mode, dif: this.opts.dif, winner: r.winner, reason: r.reason, stats: [this.panels[0].stats(), this.panels[1]?.stats() ?? botStats], time: this.sim.t };
  }
  /** Para pruebas visuales: fuerza el final inmediato. */
  forceEnd() { this.endTimer = 0.01; if (!this.sim.over) this.sim.result = { winner: 0, reason: 'origen' }; }

  private render() {
    const c = this.c, d = this.dpr;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.bg; c.fillRect(0, 0, this.cv.width, this.cv.height);
    const sh = this.fx.shake, sx = sh ? (Math.random() - 0.5) * sh : 0, sy = sh ? (Math.random() - 0.5) * sh : 0;
    c.setTransform(this.scale * d, 0, 0, this.scale * d, (this.ox + sx) * d, (this.oy + sy) * d);
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    const view: View = { sel: [this.panels[0]?.selectedCard() ?? null, this.panels[1]?.selectedCard() ?? null], twoPlayer: this.opts.mode === 'duo' };
    drawScene(c, this.sim, this.time, this.fx, view, this.paused ? 1 : this.acc / TICK);
    c.restore();
    const left = Math.ceil(this.sim.timeLeft), txt = fmt(left);
    const label = this.sim.phase === 'muerte' ? 'Muerte súbita ' : '';
    this.timerEls.forEach((t) => { const s = label + txt + (this.sim.energyMult === 2 ? ' ⚡×2' : ''); if (t.textContent !== s) t.textContent = s; t.classList.toggle('warn', this.sim.phase === 'muerte' || this.sim.t >= NORMAL_TIME - 60); });
  }
}
