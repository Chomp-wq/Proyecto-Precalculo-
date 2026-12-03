import { CARDS, RARITY_COLOR, type CardId, type Levels } from '../core/cards';
import { Bot, HumanController, Match, type Dif, type SideController } from '../core/control';
import { Rng } from '../core/rng';
import { siguienteReto, type Reto } from '../core/retos';
import { ENERGY_MAX, H, MID, Sim, TICK, W, type Team } from '../core/sim';
import { buzz, sfx } from './audio';
import { injectBattleCss } from './art/battleCss';
import { THEMES, type ThemeId } from './art/themes';
import { cardIcon, COL, drawScene, Fx, teamColor, type View } from './draw';

export type Mode = 'bot' | 'duo';
export interface SideStats { vertices: number; retosOk: number; retosTotal: number; bestStreak: number }
export interface BattleResult { mode: Mode; dif: Dif; winner: Team | null; reason: string; stats: [SideStats, SideStats]; time: number; crowns: [number, number] }
export interface BattleOpts { mode: Mode; dif: Dif; seed: number; decks: [CardId[], CardId[]]; levels: [Levels, Levels]; theme: ThemeId }

const LOCK_SECS = 4;
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const CROWN_SVG = '<svg viewBox="0 0 16 14"><path d="M1 12 L0.5 3 L4.5 6.5 L8 1.5 L11.5 6.5 L15.5 3 L15 12 Z"/></svg>';
const crownRow = (cls: string) => `<span class="cr ${cls}">${CROWN_SVG.repeat(3)}</span>`;

/** Panel de un jugador humano: energía por segmentos, mano de 4 cartas, siguiente carta y reto. */
class Panel {
  el: HTMLElement;
  sel = -1;
  ok = 0; total = 0; streak = 0; best = 0;
  reto!: Reto; private rng: Rng; private prevKind?: Reto['kind'];
  private lock = 0; private nextIn = 0; private marks: Array<'good' | 'bad' | ''> = ['', '', '', ''];
  private handKey = ''; private lastE = -1; private cardEls: HTMLButtonElement[] = []; private optEls: HTMLButtonElement[] = []; private segs: HTMLElement[] = [];
  private eTxt: HTMLElement; private nextImg: HTMLImageElement; private nextCost: HTMLElement; private q: HTMLElement; private lockEl: HTMLElement; private streakEl: HTMLElement; private erow: HTMLElement;
  active = false;

  constructor(readonly b: Battle, readonly team: Team, seed: number, compact: boolean, rotated: boolean) {
    this.rng = new Rng(seed);
    const el = (this.el = document.createElement('div'));
    el.className = `mrb-panel t${team} ${compact ? 'compact' : 'big'} ${rotated ? 'rot' : ''}`;
    el.innerHTML = `
      <div class="mrb-erow"><div class="mrb-enum">5</div><div class="mrb-segs">${'<b><i></i></b>'.repeat(10)}</div><div class="mrb-next"><small>Sig.</small><img alt=""><em></em></div></div>
      <div class="mrb-hand">${[0, 1, 2, 3].map(() => `<button class="mrb-card" type="button"><img alt=""><b class="cost"></b><span class="lv"></span><span class="nm"></span></button>`).join('')}</div>
      <div class="mrb-reto"><div class="mrb-q"></div><div class="mrb-opts">${[0, 1, 2, 3].map(() => `<button type="button" class="mrb-opt"></button>`).join('')}</div><div class="mrb-lock"></div><span class="mrb-streak"></span></div>`;
    this.cardEls = [...el.querySelectorAll<HTMLButtonElement>('.mrb-card')];
    this.optEls = [...el.querySelectorAll<HTMLButtonElement>('.mrb-opt')];
    this.segs = [...el.querySelectorAll<HTMLElement>('.mrb-segs i')];
    this.eTxt = el.querySelector('.mrb-enum')!; this.nextImg = el.querySelector('.mrb-next img')!; this.nextCost = el.querySelector('.mrb-next em')!;
    this.q = el.querySelector('.mrb-q')!; this.lockEl = el.querySelector('.mrb-lock')!; this.streakEl = el.querySelector('.mrb-streak')!; this.erow = el.querySelector('.mrb-erow')!;
    this.cardEls.forEach((c, i) => c.addEventListener('pointerdown', (e) => { e.preventDefault(); this.select(i); this.b.beginDrag(this.team, i, e); }));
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
    const s = document.createElement('span'); s.className = 'mrb-epop'; s.textContent = t + ' ⚡'; this.erow.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
  update(dt: number) {
    const sim = this.b.sim, side = sim.sides[this.team];
    if (!this.b.paused) {
      if (this.lock > 0) { this.lock -= dt; if (this.lock <= 0) { this.lock = 0; this.newReto(); } }
      if (this.nextIn > 0) { this.nextIn -= dt; if (this.nextIn <= 0) { this.nextIn = 0; this.newReto(); } }
    }
    // energía: 10 segmentos que se llenan uno a uno
    const eq = Math.round(side.energy * 10);
    if (eq !== this.lastE) {
      this.lastE = eq;
      for (let k = 0; k < ENERGY_MAX; k++) this.segs[k].style.transform = `scaleX(${Math.max(0, Math.min(1, side.energy - k))})`;
      this.eTxt.textContent = String(Math.floor(side.energy));
    }
    this.el.classList.toggle('x2', sim.energyMult > 1);
    const key = side.hand.join(',') + '|' + side.next;
    if (key !== this.handKey) {
      this.handKey = key;
      side.hand.forEach((id, i) => {
        const c = this.cardEls[i], d = CARDS[id], lv = side.levels[id] ?? 1;
        (c.querySelector('img') as HTMLImageElement).src = cardIcon(id, 56, teamColor(this.team));
        c.querySelector('.cost')!.textContent = String(d.cost); c.querySelector('.nm')!.textContent = d.nombre;
        c.querySelector('.lv')!.textContent = lv > 1 ? 'Nv ' + lv : ''; c.style.setProperty('--rar', RARITY_COLOR[d.rarity]);
      });
      this.nextImg.src = cardIcon(side.next, 40, teamColor(this.team)); this.nextCost.textContent = String(CARDS[side.next].cost);
    }
    side.hand.forEach((id, i) => { const c = this.cardEls[i]; c.classList.toggle('poor', side.energy < CARDS[id].cost); c.classList.toggle('sel', this.sel === i); });
    this.optEls.forEach((o, i) => { o.classList.toggle('good', this.marks[i] === 'good'); o.classList.toggle('bad', this.marks[i] === 'bad'); o.disabled = this.lock > 0 && this.marks[i] === ''; });
    this.lockEl.style.transform = `scaleX(${this.lock / LOCK_SECS})`;
    this.streakEl.textContent = this.streak >= 2 ? `Racha ×${this.streak}` : '';
  }
  selectedCard(): CardId | null { return this.sel >= 0 ? this.b.sim.sides[this.team].hand[this.sel] : null; }
  stats(): SideStats { return { vertices: this.b.sim.vertexKills(this.team), retosOk: this.ok, retosTotal: this.total, bestStreak: this.best }; }
}

interface Score { el: HTMLElement; time: HTMLElement; tag: HTMLElement; c0: SVGElement[]; c1: SVGElement[]; crowns: string }

export class Battle {
  sim: Sim; match: Match; human: HumanController[] = []; panels: Panel[] = []; bot: Bot | null = null;
  paused = false; countdown = 3.2; started = false; endTimer = -1; destroyed = false;
  private root: HTMLElement; private cv!: HTMLCanvasElement; private c!: CanvasRenderingContext2D; private fx = new Fx();
  private acc = 0; private last = 0; private time = 0; private raf = 0; private scale = 1; private ox = 0; private oy = 0; private dpr = 1;
  private scores: Score[] = []; private cdEls: HTMLElement[] = []; private pauseEl!: HTMLElement; private lastCd = 4; private ro?: ResizeObserver;
  private theme: ThemeId; private view: View;
  private onVis = () => { if (document.hidden) this.pause(); };

  constructor(host: HTMLElement, readonly opts: BattleOpts, private onEnd: (r: BattleResult) => void, private onExit: () => void) {
    injectBattleCss();
    this.theme = THEMES[opts.theme] ? opts.theme : 'plano';
    this.sim = new Sim(opts.seed, opts.decks, opts.levels);
    this.sim.record = true;
    const duo = opts.mode === 'duo';
    const h0 = new HumanController(0);
    this.human[0] = h0;
    let c1: SideController;
    if (duo) { const h1 = new HumanController(1); this.human[1] = h1; c1 = h1; } else { this.bot = new Bot(1, opts.dif, opts.seed ^ 0x5bd1e995); c1 = this.bot; }
    this.match = new Match(this.sim, [h0, c1]);
    this.view = { sel: [null, null], twoPlayer: duo, theme: this.theme, px: 1 };
    this.root = host;
    host.innerHTML = '';
    const wrap = document.createElement('div'); wrap.className = `mrb ${duo ? 'duo' : 'solo'}`;
    const arena = document.createElement('div'); arena.className = 'mrb-arena';
    this.cv = document.createElement('canvas'); this.cv.className = 'mrb-cv'; arena.appendChild(this.cv);
    this.c = this.cv.getContext('2d')!;
    const p0 = new Panel(this, 0, opts.seed * 31 + 7, duo, false); this.panels[0] = p0;
    if (duo) {
      const p1 = new Panel(this, 1, opts.seed * 17 + 1234567, true, true); this.panels[1] = p1; wrap.appendChild(p1.el);
    }
    wrap.appendChild(arena); wrap.appendChild(p0.el);
    // HUD: marcador de coronas, reloj y avisos de tiempo
    const hud = document.createElement('div'); hud.className = 'mrb-hud';
    const mkScore = (rot: boolean) => {
      const el = document.createElement('div'); el.className = 'mrb-score' + (rot ? ' rot' : '');
      el.innerHTML = `${crownRow('c0')}<span class="mrb-time"></span>${crownRow('c1')}`;
      const tag = document.createElement('div'); tag.className = 'mrb-tag hidden' + (rot ? ' rot' : '');
      hud.appendChild(el); hud.appendChild(tag);
      this.scores.push({ el, time: el.querySelector('.mrb-time')!, tag, c0: [...el.querySelectorAll<SVGElement>('.c0 svg')], c1: [...el.querySelectorAll<SVGElement>('.c1 svg')], crowns: '' });
    };
    mkScore(false); if (duo) mkScore(true);
    const pb = document.createElement('button'); pb.className = 'mrb-pausebtn'; pb.type = 'button'; pb.setAttribute('aria-label', 'Pausa'); pb.innerHTML = '<span></span><span></span>';
    pb.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pause(); });
    hud.appendChild(pb);
    arena.appendChild(hud);
    const mkCd = (rot: boolean) => { const d = document.createElement('div'); d.className = 'mrb-cd' + (rot ? ' rot' : ''); arena.appendChild(d); this.cdEls.push(d); };
    mkCd(false); if (duo) mkCd(true);
    this.pauseEl = document.createElement('div'); this.pauseEl.className = 'mrb-pause hidden';
    this.pauseEl.innerHTML = `<div class="box"><h2>Pausa</h2><button class="mrb-btn" data-a="resume">Continuar</button><button class="mrb-btn ghost" data-a="exit">Salir al menú</button></div>`;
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
    this.view.px = Math.round(this.scale * this.dpr * 20) / 20;
    this.panels.forEach((p) => p.fit());
  }

  /** Arrastrar una carta de la mano hasta la arena: al soltar se juega (si el punto es válido). Tocar y luego tocar la arena sigue funcionando. */
  beginDrag(team: Team, slot: number, e: PointerEvent) {
    if (this.paused || !this.started || this.sim.over) return;
    this.endDrag?.();
    const sx = e.clientX, sy = e.clientY, pid = e.pointerId; let moved = false;
    const toArena = (cx: number, cy: number) => { const r = this.cv.getBoundingClientRect(); return { x: (cx - r.left - this.ox) / this.scale, y: (cy - r.top - this.oy) / this.scale }; };
    const move = (m: PointerEvent) => {
      if (m.pointerId !== pid) return;
      if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) < 12) return;
      moved = true;
      const p = this.panels[team]; p.sel = slot;
      const a = toArena(m.clientX, m.clientY), id = this.sim.sides[team].hand[slot];
      this.view.ghost = { team, card: id, x: a.x, y: a.y, ok: this.sim.canPlay(team, slot, a.x, a.y) };
    };
    const up = (m: PointerEvent) => {
      if (m.pointerId !== pid) return;
      this.endDrag?.();
      if (!moved) return;
      const a = toArena(m.clientX, m.clientY);
      if (this.sim.canPlay(team, slot, a.x, a.y)) { this.human[team].input(slot, a.x, a.y); this.panels[team].sel = -1; buzz(10); }
      else if (a.x >= 0 && a.x <= W && a.y >= 0 && a.y <= H) { sfx('nope'); this.fx.pop(a.x, a.y, this.sim.sides[team].energy < CARDS[this.sim.sides[team].hand[slot]].cost ? 'Energía' : 'Zona no válida', COL.orange, true); }
    };
    this.endDrag = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); this.view.ghost = null; this.endDrag = null; };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  private endDrag: (() => void) | null = null;

  /** Un toque en la arena: se atiende por separado, así dos jugadores pueden tocar a la vez. */
  private tap(e: PointerEvent) {
    if (this.paused || !this.started || this.sim.over) return;
    const r = this.cv.getBoundingClientRect();
    const x = (e.clientX - r.left - this.ox) / this.scale, y = (e.clientY - r.top - this.oy) / this.scale;
    if (x < 0 || x > W || y < 0 || y > H) return;
    const own: Team = y >= MID ? 0 : 1;
    const order: Team[] = [own, (1 - own) as Team];
    let tried: { t: Team; id: CardId } | null = null;
    for (const t of order) {
      const p = this.panels[t]; if (!p) continue;
      const id = p.selectedCard(); if (!id) continue;
      if (this.sim.canPlay(t, p.sel, x, y)) { this.human[t].input(p.sel, x, y); p.sel = -1; buzz(10); return; }
      tried = tried ?? { t, id };
    }
    if (tried) {
      sfx('nope');
      const poor = this.sim.sides[tried.t].energy < CARDS[tried.id].cost;
      this.fx.pop(x, y, poor ? 'Energía' : 'Zona no válida', COL.orange, true);
    }
  }

  pause() { if (this.paused || this.sim.over) return; this.paused = true; this.pauseEl.classList.remove('hidden'); }
  resume() { this.paused = false; this.pauseEl.classList.add('hidden'); this.last = performance.now(); }
  /** Botón atrás de Android. */
  back() { if (this.paused) this.resume(); else this.pause(); }
  exit() { this.destroy(); this.onExit(); }
  destroy() { this.endDrag?.(); this.destroyed = true; cancelAnimationFrame(this.raf); this.ro?.disconnect(); document.removeEventListener('visibilitychange', this.onVis); }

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
      } else if (this.endTimer < 0) {
        this.finish(); // la partida terminó fuera del bucle normal (ganchos de prueba)
      } else {
        this.endTimer -= dt;
        if (this.endTimer < 0) this.onEnd(this.makeResult());
      }
      this.fx.consume(this.sim.events, (n) => sfx(n === 'crown' ? 'good' : n));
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
    return { mode: this.opts.mode, dif: this.opts.dif, winner: r.winner, reason: r.reason, stats: [this.panels[0].stats(), this.panels[1]?.stats() ?? botStats], time: this.sim.t, crowns: r.crowns };
  }
  /** Para pruebas visuales: fuerza el final inmediato. */
  forceEnd() { this.endTimer = 0.01; if (!this.sim.over) this.sim.result = { winner: 0, reason: 'origen', crowns: this.sim.crowns }; }

  /** Actualiza reloj, coronas y avisos de energía doble y tiempo extra. */
  private updateHud() {
    const sim = this.sim, left = Math.ceil(sim.timeLeft), txt = fmt(left), cr = sim.crowns, key = cr.join(',');
    const extra = sim.phase === 'extra', x2 = sim.energyMult > 1;
    const tag = extra ? 'Tiempo extra · ⚡×2' : x2 ? '¡Energía doble! ⚡×2' : '';
    for (const s of this.scores) {
      if (s.time.textContent !== txt) s.time.textContent = txt;
      s.time.classList.toggle('warn', extra || x2);
      if (s.tag.textContent !== tag) { s.tag.textContent = tag; s.tag.classList.toggle('hidden', !tag); }
      if (s.crowns !== key) { s.crowns = key; s.c0.forEach((e, i) => e.classList.toggle('on', i < cr[0])); s.c1.forEach((e, i) => e.classList.toggle('on', i < cr[1])); }
    }
  }

  private render() {
    const c = this.c, d = this.dpr;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.bg; c.fillRect(0, 0, this.cv.width, this.cv.height);
    const sh = this.fx.shake, sx = sh ? (Math.random() - 0.5) * sh : 0, sy = sh ? (Math.random() - 0.5) * sh : 0;
    c.setTransform(this.scale * d, 0, 0, this.scale * d, (this.ox + sx) * d, (this.oy + sy) * d);
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    const v = this.view; v.sel[0] = this.panels[0]?.selectedCard() ?? null; v.sel[1] = this.panels[1]?.selectedCard() ?? null;
    drawScene(c, this.sim, this.time, this.fx, v, this.paused ? 1 : this.acc / TICK);
    c.restore();
    this.updateHud();
  }
}
