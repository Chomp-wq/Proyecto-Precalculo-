import { FAMILIES, Family, paramValues, paramNums, valText } from '../core/families';
import { Level, WIN, generateLevel, campaignSeed, isSolved, passes, scoreStars, minimalPath } from '../core/levels';
import { val } from '../core/frac';
import { addFrame, fitCanvas, starPath, reduced } from './loop';
import { sfx, buzz } from './audio';
import { save, persist, unlockedWorlds } from './storage';

export interface GameOpts {
  mode: 'campaign' | 'timed';
  world: number;
  level: number;
  onExit(): void;
  /** Campaña: guarda el progreso y avisa si se abrió un mundo. */
  onWon?(stars: number): number | null;
  onNext?(): void;
  onReplay?(): void;
}
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string }
const TIME_LIMIT = 90;
const MINUS = '−';
const STARS_TXT = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

export class Game {
  lv!: Level;
  fam!: Family;
  idx: number[] = [];
  moves = 0;
  hints = 0;
  phase: 'play' | 'comet' | 'done' = 'play';
  paused = false;
  private el: HTMLElement;
  private cv: HTMLCanvasElement;
  private g!: CanvasRenderingContext2D;
  private W = 0; private H = 0;
  private lit: number[] = [];
  private ghost: { p: number[]; t: number } | null = null;
  private now = 0;
  private comet: { pts: { x: number; y: number }[]; t0: number; got: boolean[]; n: number } | null = null;
  private particles: Particle[] = [];
  private stop: () => void;
  private ro: ResizeObserver;
  private timeLeft = TIME_LIMIT;
  private points = 0;
  private solved = 0;
  private ended = false;
  private hintRow = -1;
  private toastT = 0;
  private lastStars = 1;

  constructor(private root: HTMLElement, private o: GameOpts) {
    this.el = document.createElement('div');
    this.el.className = 'screen game';
    root.appendChild(this.el);
    this.el.innerHTML = `
      <div class="gbar">
        <button class="ibtn" data-a="pause" aria-label="Pausa">❚❚</button>
        <div class="ginfo"></div>
        <div class="gcount"></div>
      </div>
      <div class="eq" aria-live="polite"></div>
      <div class="plotwrap"><canvas></canvas><div class="toast"></div></div>
      <div class="params"></div>
      <div class="gtools">
        <button class="btn small" data-a="hint"></button>
        <button class="btn small" data-a="reset">Reiniciar</button>
      </div>
      <div class="overlay" hidden></div>`;
    this.cv = this.el.querySelector('canvas')!;
    this.q('.plotwrap').addEventListener('click', () => {}, false);
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.q('.plotwrap'));
    this.stop = addFrame((t, dt) => this.frame(t, dt));
    if (o.mode === 'campaign') this.loadLevel(generateLevel(o.world, o.level, campaignSeed(o.world, o.level)));
    else this.nextTimed();
    if (o.mode === 'campaign' && o.world === 0 && o.level === 0 && !save.tut) this.showTutorial();
    this.resize();
  }

  private q<T extends HTMLElement = HTMLElement>(s: string) { return this.el.querySelector(s) as T; }
  destroy() { this.stop(); this.ro.disconnect(); this.el.remove(); }

  // ---------- niveles ----------
  private nextTimed() {
    const ws = unlockedWorlds();
    const w = ws[Math.floor(Math.random() * ws.length)];
    const diff = Math.min(7, Math.floor(this.solved / 2) + Math.floor(Math.random() * 2));
    this.loadLevel(generateLevel(w, diff, (Math.random() * 4294967296) >>> 0));
  }
  loadLevel(lv: Level) {
    this.lv = lv; this.fam = FAMILIES[lv.world];
    this.idx = lv.start.slice();
    this.moves = 0; this.hints = 0; this.phase = 'play'; this.comet = null; this.ghost = null;
    this.lit = lv.stars.map((s) => (passes(this.fam, this.idx, s) ? 1 : 0));
    this.hintRow = -1;
    this.buildRows();
    this.refresh(undefined);
    this.q('.overlay').setAttribute('hidden', '');
  }
  private buildRows() {
    const f = this.fam;
    this.q('.params').innerHTML = f.params.map((p, k) => `
      <div class="prow" data-k="${k}">
        <span class="pname" style="color:${f.color}">${p.key}</span>
        <button class="pb" data-k="${k}" data-d="-1" aria-label="Bajar ${p.key}">${MINUS}</button>
        <span class="pval"></span>
        <button class="pb" data-k="${k}" data-d="1" aria-label="Subir ${p.key}">+</button>
      </div>`).join('');
  }
  private refresh(hl?: string) {
    const f = this.fam;
    this.q(".eq").innerHTML = `<span>${f.eq(paramValues(f, this.idx), hl)}</span>`;
    this.el.querySelectorAll<HTMLElement>('.prow').forEach((row, k) => {
      row.querySelector('.pval')!.textContent = valText(f, k, f.params[k].vals[this.idx[k]]);
      const bs = row.querySelectorAll<HTMLButtonElement>('.pb');
      bs[0].disabled = this.idx[k] <= 0;
      bs[1].disabled = this.idx[k] >= f.params[k].vals.length - 1;
      row.classList.toggle('hint', k === this.hintRow);
    });
    this.q('.gcount').innerHTML = `Mov. <b>${this.moves}</b> · Par <b>${this.lv.par}</b>`;
    const hb = this.q('[data-a=hint]');
    if (this.o.mode === 'timed') hb.textContent = 'Saltar nivel';
    else hb.textContent = `Pista (−★)`;
    this.q('.ginfo').innerHTML = this.o.mode === 'timed'
      ? `⏱ <b>${Math.ceil(this.timeLeft)}</b> s · <b>${this.points}</b> pts`
      : `${f.name} · Nivel <b>${this.lv.level + 1}</b>`;
  }

  // ---------- interacción ----------
  private onClick(e: Event) {
    const t = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!t) return;
    if (t.classList.contains('pb')) return this.move(+t.dataset.k!, +t.dataset.d! as 1 | -1);
    const a = t.dataset.a;
    if (a === 'pause') this.pause();
    else if (a === 'hint') this.o.mode === 'timed' ? this.skip() : this.hint();
    else if (a === 'reset') this.reset();
    else if (a === 'resume') { this.paused = false; this.hideOverlay(); }
    else if (a === 'exit') this.o.onExit();
    else if (a === 'next') this.o.onNext?.();
    else if (a === 'replay') this.o.onReplay?.();
    else if (a === 'tut') { save.tut = true; persist(); this.hideOverlay(); }
  }
  move(k: number, d: 1 | -1) {
    if (this.phase !== 'play' || this.paused || this.ended) return;
    const n = this.idx[k] + d;
    if (n < 0 || n >= this.fam.params[k].vals.length) { sfx.error(); return; }
    const before = this.lv.stars.filter((s) => passes(this.fam, this.idx, s)).length;
    this.ghost = { p: paramNums(this.fam, this.idx), t: this.now };
    this.idx[k] = n; this.moves++;
    if (this.hintRow === k) this.hintRow = -1;
    this.refresh(this.fam.params[k].key);
    buzz();
    const now = this.lv.stars.filter((s) => passes(this.fam, this.idx, s)).length;
    if (isSolved(this.lv, this.idx)) return this.solved_();
    now > before ? sfx.star() : sfx.tap();
  }
  private reset() {
    if (this.phase !== 'play' || this.paused) return;
    this.ghost = { p: paramNums(this.fam, this.idx), t: this.now };
    this.idx = this.lv.start.slice(); this.moves = 0; this.hintRow = -1;
    this.refresh(); sfx.tap();
  }
  private hint() {
    if (this.phase !== 'play' || this.paused) return;
    let best = -1, bk = 0;
    this.idx.forEach((v, k) => { const d = Math.abs(v - this.lv.target[k]); if (d > best) { best = d; bk = k; } });
    this.hints++; this.hintRow = bk;
    const dir = this.lv.target[bk] > this.idx[bk] ? '+' : MINUS;
    this.toast(`Mueve «${this.fam.params[bk].key}» con ${dir}`);
    this.refresh(); sfx.star();
  }
  private skip() { if (this.phase === 'play' && !this.paused) { this.nextTimed(); sfx.tap(); } }
  private toast(s: string) {
    const t = this.q('.toast'); t.textContent = s; t.classList.add('on'); this.toastT = this.now + 2.2;
  }

  // ---------- victoria ----------
  private solved_() {
    this.phase = 'comet';
    const f = this.fam, p = paramNums(f, this.idx);
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 600; i++) {
      const x = Math.round((-WIN + i * 0.02) * 1000) / 1000, y = f.num(p, x);
      if (Number.isFinite(y) && Math.abs(y) <= WIN + 0.6) pts.push({ x, y });
    }
    this.comet = { pts, t0: this.now, got: this.lv.stars.map(() => false), n: 0 };
    this.lit = this.lv.stars.map(() => 1);
    sfx.comet(); buzz(true);
  }
  private cometDur() { return reduced() ? 0.5 : 1.7; }
  private finishComet() {
    this.phase = 'done';
    const stars = scoreStars(this.moves, this.lv.par, this.hints);
    this.lastStars = stars;
    sfx.win();
    if (this.o.mode === 'timed') {
      this.points += 100 + (stars - 1) * 50 + (this.moves <= this.lv.par ? 25 : 0);
      this.solved++;
      this.nextTimed();
      return;
    }
    const unlocked = this.o.onWon?.(stars) ?? null;
    const nextOk = this.lv.level < 7;
    const ov = this.q('.overlay');
    ov.innerHTML = `<div class="card win">
      <h2>¡Nivel superado!</h2>
      <div class="vstars">${[0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.25}s">★</span>`).join('')}</div>
      <p>Movimientos: <b>${this.moves}</b> · Par: <b>${this.lv.par}</b></p>
      ${this.hints ? `<p class="dim">Usaste ${this.hints} pista${this.hints > 1 ? 's' : ''}.</p>` : ''}
      ${unlocked !== null ? `<p class="unlock">¡Nuevo mundo: ${FAMILIES[unlocked].name}!</p>` : ''}
      <div class="btns">
        ${nextOk ? '<button class="btn primary" data-a="next">Siguiente nivel</button>' : ''}
        <button class="btn${nextOk ? '' : ' primary'}" data-a="replay">Repetir</button>
        <button class="btn" data-a="exit">Niveles</button>
      </div></div>`;
    ov.removeAttribute('hidden');
  }
  private timeUp() {
    this.ended = true;
    const rec = this.points > save.best;
    if (rec) { save.best = this.points; persist(); }
    const ov = this.q('.overlay');
    ov.innerHTML = `<div class="card win"><h2>¡Se acabó el tiempo!</h2>
      <div class="score">${this.points}</div><p>puntos · ${this.solved} nivel${this.solved === 1 ? '' : 'es'}</p>
      <p class="${rec ? 'unlock' : 'dim'}">${rec ? '¡Nuevo récord!' : `Récord: ${save.best}`}</p>
      <div class="btns"><button class="btn primary" data-a="replay">Jugar otra vez</button>
      <button class="btn" data-a="exit">Menú</button></div></div>`;
    ov.removeAttribute('hidden');
    sfx.win();
  }

  // ---------- overlays ----------
  private hideOverlay() { this.q('.overlay').setAttribute('hidden', ''); }
  pause() {
    if (this.phase === 'done' || this.ended || this.paused) return;
    this.paused = true;
    const ov = this.q('.overlay');
    ov.innerHTML = `<div class="card"><h2>Pausa</h2><div class="btns">
      <button class="btn primary" data-a="resume">Continuar</button>
      <button class="btn" data-a="exit">Salir</button></div></div>`;
    ov.removeAttribute('hidden');
  }
  private showTutorial() {
    const ov = this.q('.overlay');
    ov.innerHTML = `<div class="card tut"><h2>Cómo jugar</h2>
      <p>Toca <b>+</b> y <b>${MINUS}</b> para mover la recta. Haz que pase por las estrellas.</p>
      <div class="btns"><button class="btn primary" data-a="tut">Entendido</button></div></div>`;
    ov.removeAttribute('hidden');
  }

  // ---------- e2e ----------
  setIdx(i: number[]) { this.idx = i.slice(); this.lit = this.lv.stars.map((s) => (passes(this.fam, this.idx, s) ? 1 : 0)); this.refresh(); }
  nearSolution(_param = 0) {
    let best: number[] | null = null, bl = -1;
    this.lv.target.forEach((_, k) => [-1, 1].forEach((d) => {
      const i = this.lv.target.slice(); i[k] += d;
      if (i[k] < 0 || i[k] >= this.fam.params[k].vals.length) return;
      const l = this.lv.stars.filter((st) => passes(this.fam, i, st)).length;
      if (l < this.lv.stars.length && l > bl) { bl = l; best = i; }
    }));
    this.setIdx(best ?? this.lv.start);
  }
  solve() { for (const m of minimalPath(this.lv)) this.move(m.k, m.d); }

  // ---------- dibujo ----------
  private resize() {
    const w = this.q('.plotwrap').clientWidth, h = this.q('.plotwrap').clientHeight;
    if (!w || !h) return;
    this.W = this.H = Math.floor(Math.min(w, h));
    this.g = fitCanvas(this.cv, this.W, this.H);
  }
  private frame(t: number, dt: number) {
    this.now = t;
    if (this.o.mode === 'timed' && !this.paused && !this.ended) {
      const before = Math.ceil(this.timeLeft);
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (Math.ceil(this.timeLeft) !== before) this.q('.ginfo').innerHTML = `⏱ <b>${Math.ceil(this.timeLeft)}</b> s · <b>${this.points}</b> pts`;
      if (this.timeLeft <= 0) this.timeUp();
    }
    if (this.toastT && t > this.toastT) { this.q('.toast').classList.remove('on'); this.toastT = 0; }
    if (!this.g) return;
    // luz de las estrellas
    this.lv.stars.forEach((s, i) => {
      const target = this.phase !== 'play' || passes(this.fam, this.idx, s) ? 1 : 0;
      this.lit[i] += (target - this.lit[i]) * Math.min(1, dt * 10);
    });
    if (this.comet && this.phase === 'comet') this.stepComet(dt);
    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; }
    this.draw();
  }
  private stepComet(dt: number) {
    const c = this.comet!;
    const prog = (this.now - c.t0) / this.cometDur();
    const head = Math.min(1, prog);
    c.n = Math.floor(head * (c.pts.length - 1));
    const hx = c.pts[c.n]?.x ?? WIN;
    this.lv.stars.forEach((s, i) => {
      if (!c.got[i] && val(s.x) <= hx) {
        c.got[i] = true;
        this.burst(val(s.x), val(s.y));
        sfx.collect(c.got.filter(Boolean).length);
      }
    });
    if (prog >= 1.15) { this.comet = null; this.finishComet(); }
    void dt;
  }
  private burst(x: number, y: number) {
    const { px, py } = { px: this.sx(x), py: this.sy(y) };
    const n = reduced() ? 4 : 22;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = 30 + Math.random() * 110;
      this.particles.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.7, max: 0.7, c: i % 2 ? '#ffe27a' : this.fam.color });
    }
  }
  private pad() { return 16; }
  private cell() { return (this.W - 2 * this.pad()) / (2 * WIN); }
  private sx(x: number) { return this.pad() + (x + WIN) * this.cell(); }
  private sy(y: number) { return this.pad() + (WIN - y) * this.cell(); }

  private curve(p: number[], color: string, alpha: number, width: number) {
    const g = this.g, f = this.fam;
    g.beginPath();
    let pen = false;
    for (let i = 0; i <= 600; i++) {
      const x = Math.round((-WIN + i * 0.02) * 1000) / 1000, y = f.num(p, x);
      if (!Number.isFinite(y) || Math.abs(y) > 14) { pen = false; continue; }
      pen ? g.lineTo(this.sx(x), this.sy(y)) : g.moveTo(this.sx(x), this.sy(y));
      pen = true;
    }
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = width;
    g.shadowColor = color; g.shadowBlur = 14; g.stroke();
    g.shadowBlur = 0; g.strokeStyle = '#fff'; g.globalAlpha = alpha * 0.75; g.lineWidth = width * 0.38; g.stroke();
    g.globalAlpha = 1;
  }
  private draw() {
    const g = this.g, W = this.W, c = this.cell(), f = this.fam;
    g.clearRect(0, 0, W, W);
    g.fillStyle = 'rgba(8,14,40,0.72)';
    g.beginPath(); g.roundRect(0, 0, W, W, 14); g.fill();
    g.strokeStyle = 'rgba(130,170,255,0.25)'; g.lineWidth = 1; g.stroke();
    // cuadrícula
    g.beginPath();
    for (let i = -WIN; i <= WIN; i++) {
      if (i === 0) continue;
      g.moveTo(this.sx(i), this.sy(-WIN)); g.lineTo(this.sx(i), this.sy(WIN));
      g.moveTo(this.sx(-WIN), this.sy(i)); g.lineTo(this.sx(WIN), this.sy(i));
    }
    g.strokeStyle = 'rgba(120,160,255,0.13)'; g.stroke();
    g.beginPath();
    g.moveTo(this.sx(-WIN), this.sy(0)); g.lineTo(this.sx(WIN), this.sy(0));
    g.moveTo(this.sx(0), this.sy(-WIN)); g.lineTo(this.sx(0), this.sy(WIN));
    g.strokeStyle = 'rgba(200,220,255,0.6)'; g.lineWidth = 1.5; g.stroke();
    // rótulos
    g.fillStyle = 'rgba(190,210,255,0.8)'; g.font = `${Math.max(9, Math.floor(c * 0.3))}px system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'top';
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue;
      if (f.id === 4) {
        if (i % 2 !== 0) continue;
        g.fillText(`${i < 0 ? MINUS : ''}${Math.abs(i / 2) === 1 ? '' : Math.abs(i / 2)}π`, this.sx(i), this.sy(0) + 3);
      } else g.fillText(`${i < 0 ? MINUS : ''}${Math.abs(i)}`, this.sx(i), this.sy(0) + 3);
    }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let i = -5; i <= 5; i++) if (i !== 0) g.fillText(`${i < 0 ? MINUS : ''}${Math.abs(i)}`, this.sx(0) - 4, this.sy(i));
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText('x', this.sx(WIN) - 10, this.sy(0) - 5);
    g.fillText('y', this.sx(0) + 5, this.sy(WIN) + 12);
    if (f.id === 4) { g.textAlign = 'right'; g.fillText('cada cuadro en x = π/2', W - 8, W - 6); }
    // curvas
    g.save();
    g.beginPath(); g.rect(this.pad(), this.pad(), W - 2 * this.pad(), W - 2 * this.pad()); g.clip();
    if (this.ghost && !reduced()) {
      const a = 0.45 * (1 - (this.now - this.ghost.t) / 0.7);
      if (a > 0.02) this.curve(this.ghost.p, f.color, a, 3); else this.ghost = null;
    }
    this.curve(paramNums(f, this.idx), f.color, 1, 3.4);
    g.restore();
    // estrellas
    this.lv.stars.forEach((s, i) => {
      const x = this.sx(val(s.x)), y = this.sy(val(s.y)), r = c * 0.36, l = this.lit[i];
      starPath(g, x, y, r);
      g.fillStyle = 'rgba(150,175,230,0.14)'; g.fill();
      g.strokeStyle = 'rgba(170,195,245,0.9)'; g.lineWidth = 1.6; g.stroke();
      if (l > 0.02) {
        const pulse = reduced() ? 1 : 1 + 0.08 * Math.sin(this.now * 5 + i);
        starPath(g, x, y, r * (1 + 0.15 * l) * pulse);
        g.globalAlpha = l; g.fillStyle = '#ffe27a'; g.shadowColor = '#ffd23f'; g.shadowBlur = 18;
        g.fill(); g.shadowBlur = 0; g.globalAlpha = 1;
      }
    });
    // cometa
    const cm = this.comet;
    if (cm && cm.pts.length) {
      for (let k = Math.max(0, cm.n - 40); k < cm.n; k++) {
        const q = cm.pts[k], a = (k - (cm.n - 40)) / 40;
        g.globalAlpha = a * 0.8; g.fillStyle = '#fff';
        g.beginPath(); g.arc(this.sx(q.x), this.sy(q.y), 1 + a * 3, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      const h = cm.pts[cm.n];
      g.shadowColor = '#fff'; g.shadowBlur = 24; g.fillStyle = '#fff';
      g.beginPath(); g.arc(this.sx(h.x), this.sy(h.y), 6, 0, 7); g.fill(); g.shadowBlur = 0;
    }
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, p.life / p.max); g.fillStyle = p.c;
      g.beginPath(); g.arc(p.x, p.y, 2.4, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  get currentStars() { return this.lastStars; }
}
