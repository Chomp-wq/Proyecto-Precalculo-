import { CARDS, type CardId } from '../core/cards';
import { H, LANE_X, MID, STRUCT_DEF, W, type Sim, type SimEvent, type Team, type Unit } from '../core/sim';

export const COL = { bg: '#070b1e', cyan: '#38e8ff', mag: '#ff3d9a', orange: '#ffa534', grid: '#1b2a6b', white: '#ffffff' };
export const teamColor = (t: Team) => (t === 0 ? COL.cyan : COL.mag);
export const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

function glow(c: CanvasRenderingContext2D, color: string, w: number, path: () => void, fill?: string) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (fill) { c.fillStyle = fill; path(); c.fill(); }
  c.strokeStyle = color; c.globalAlpha = 0.22; c.lineWidth = w * 3.2; path(); c.stroke();
  c.globalAlpha = 1; c.lineWidth = w; path(); c.stroke();
  c.strokeStyle = '#fff'; c.globalAlpha = 0.5; c.lineWidth = w * 0.35; path(); c.stroke();
  c.restore();
}

/** Forma de neón de cada carta. `f` es la dirección de avance (-1 arriba, +1 abajo). */
export function drawGlyph(c: CanvasRenderingContext2D, id: CardId, x: number, y: number, r: number, color: string, time: number, f: number) {
  const w = Math.max(1.6, r * 0.22);
  switch (id) {
    case 'puntos':
      glow(c, color, w, () => { c.beginPath(); c.arc(x, y, r * 0.72, 0, 7); }, color + '88'); break;
    case 'recta':
      glow(c, color, w, () => { const h = y + f * r * 1.4, t = y - f * r * 1.4; c.beginPath(); c.moveTo(x, t); c.lineTo(x, h); c.moveTo(x - r * 0.7, h - f * r * 0.8); c.lineTo(x, h); c.lineTo(x + r * 0.7, h - f * r * 0.8); }); break;
    case 'parabola':
      glow(c, color, w, () => { c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 7 - 1; const px = x + u * r * 1.2, py = y - f * r * 0.8 + f * 1.7 * r * u * u; i ? c.lineTo(px, py) : c.moveTo(px, py); } });
      glow(c, color, w * 0.7, () => { c.beginPath(); c.arc(x, y - f * r * 0.8, r * 0.18, 0, 7); }, color); break;
    case 'senoide':
      glow(c, color, w, () => { c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 8 - 1; const px = x + u * r * 1.5, py = y + Math.sin(u * Math.PI * 2 + time * 6) * r * 0.55; i ? c.lineTo(px, py) : c.moveTo(px, py); } });
      glow(c, color, w * 0.6, () => { c.beginPath(); c.arc(x, y, r * 0.28, 0, 7); }, color); break;
    case 'vector':
      glow(c, color, w * 1.1, () => { const h = y + f * r * 1.1, t = y - f * r * 1.4; c.beginPath(); c.moveTo(x, t); c.lineTo(x, h); c.moveTo(x - r * 0.75, h - f * r * 0.9); c.lineTo(x, h); c.lineTo(x + r * 0.75, h - f * r * 0.9); c.closePath(); }, color + '55'); break;
    case 'asintota':
      glow(c, color, w * 0.9, () => { c.beginPath(); c.moveTo(x - r * 2.2, y); c.lineTo(x + r * 2.2, y); c.moveTo(x - r * 2.2, y - r * 0.9); c.lineTo(x - r * 2.2, y + r * 0.9); c.moveTo(x + r * 2.2, y - r * 0.9); c.lineTo(x + r * 2.2, y + r * 0.9); });
      glow(c, color, w * 0.6, () => { c.beginPath(); c.moveTo(x - r * 1.8, y - r * 1.1); c.quadraticCurveTo(x - r * 0.4, y - r * 0.3, x, y - r * 0.2); c.quadraticCurveTo(x + r * 0.4, y - r * 0.3, x + r * 1.8, y - r * 1.1); }); break;
    case 'exponencial':
      glow(c, color, w, () => { c.beginPath(); c.moveTo(x, y - r * 1.15); c.lineTo(x + r * 1.15, y); c.lineTo(x, y + r * 1.15); c.lineTo(x - r * 1.15, y); c.closePath(); }, color + '33');
      glow(c, color, w * 0.8, () => { c.beginPath(); for (let i = 0; i <= 10; i++) { const u = i / 10; const px = x - r * 0.65 + u * r * 1.3, py = y + r * 0.6 - r * 1.2 * (Math.exp(2.4 * u) - 1) / (Math.exp(2.4) - 1); i ? c.lineTo(px, py) : c.moveTo(px, py); } }); break;
    case 'integral':
      glow(c, color, w * 0.8, () => { c.beginPath(); c.moveTo(x - r * 1.3, y + r * 0.7); c.lineTo(x + r * 1.3, y + r * 0.7); });
      glow(c, color, w, () => { c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16; const px = x - r * 1.3 + u * r * 2.6, py = y + r * 0.7 - Math.sin(u * Math.PI) * r * 1.5; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.lineTo(x + r * 1.3, y + r * 0.7); c.closePath(); }, color + '44'); break;
  }
}

const iconCache = new Map<string, string>();
/** PNG (data URL) con el icono de una carta, para las manos y la pantalla de mazo. */
export function cardIcon(id: CardId, size: number, color: string): string {
  const key = `${id}${size}${color}`;
  let u = iconCache.get(key);
  if (u) return u;
  const cv = document.createElement('canvas'); cv.width = cv.height = size * 2;
  const c = cv.getContext('2d')!; c.scale(2, 2);
  const r = id === 'asintota' ? size * 0.2 : id === 'integral' ? size * 0.3 : size * 0.3;
  drawGlyph(c, id, size / 2, size / 2, r, color, 0.5, -1);
  u = cv.toDataURL(); iconCache.set(key, u); return u;
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
interface Ring { x: number; y: number; r: number; max: number; life: number; maxLife: number; color: string }
interface Pop { x: number; y: number; text: string; color: string; life: number }

export class Fx {
  parts: Particle[] = []; rings: Ring[] = []; pops: Pop[] = [];
  shake = 0; flash = 0; flashColor = '#fff';
  private rm = reduceMotion();
  burst(x: number, y: number, color: string, n: number, sp: number) {
    if (this.rm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (0.3 + Math.random()); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, color, size: 1.5 + Math.random() * 2 }); }
  }
  ring(x: number, y: number, r: number, color: string, life = 0.5) { this.rings.push({ x, y, r: 2, max: r, life, maxLife: life, color }); }
  pop(x: number, y: number, text: string, color: string) { this.pops.push({ x, y, text, color, life: 1 }); }
  consume(events: SimEvent[], sound: (n: 'play' | 'shot' | 'hit' | 'boom' | 'fall') => void) {
    for (const e of events) {
      const col = teamColor(e.team);
      switch (e.k) {
        case 'hit': this.burst(e.x, e.y, e.team === 0 ? COL.mag : COL.cyan, 5, 60); sound('hit'); break;
        case 'shot': sound('shot'); break;
        case 'boom': this.burst(e.x, e.y, col, 18, 120); this.ring(e.x, e.y, e.card === 'integral' ? 58 : 30, col); if (!this.rm) this.shake = Math.max(this.shake, 3); sound('boom'); break;
        case 'die': this.burst(e.x, e.y, e.team === 0 ? COL.cyan : COL.mag, 14, 90); break;
        case 'fall': this.burst(e.x, e.y, e.team === 0 ? COL.cyan : COL.mag, 50, 190); this.ring(e.x, e.y, 70, '#fff', 0.8); if (!this.rm) { this.shake = 8; this.flash = 0.35; } this.flashColor = e.team === 0 ? COL.mag : COL.cyan; sound('fall'); break;
        case 'spawn': this.ring(e.x, e.y, 22, col, 0.35); sound('play'); break;
        case 'grow': this.ring(e.x, e.y, 34, col, 0.5); break;
        case 'spell': this.ring(e.x, e.y, 58, col, 0.4); break;
      }
    }
    events.length = 0;
  }
  update(dt: number) {
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.life -= dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const r of this.rings) { r.life -= dt; r.r = r.max * (1 - r.life / r.maxLife); }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const p of this.pops) { p.life -= dt * 1.1; p.y -= 24 * dt; }
    this.pops = this.pops.filter((p) => p.life > 0);
    this.shake = Math.max(0, this.shake - dt * 14); this.flash = Math.max(0, this.flash - dt);
  }
  draw(c: CanvasRenderingContext2D) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const r of this.rings) { c.globalAlpha = Math.max(0, r.life / r.maxLife); c.strokeStyle = r.color; c.lineWidth = 2; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 7); c.stroke(); }
    for (const p of this.parts) { c.globalAlpha = Math.max(0, p.life / p.max); c.fillStyle = p.color; c.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
    c.restore();
  }
}

export interface View { sel: [CardId | null, CardId | null]; twoPlayer: boolean }

function drawBg(c: CanvasRenderingContext2D, time: number, view: View) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#12082a'); g.addColorStop(0.5, '#070b1e'); g.addColorStop(1, '#06142a');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(80,110,255,0.10)'; c.lineWidth = 1; c.beginPath();
  for (let x = 0; x <= W; x += 30) { c.moveTo(x, 0); c.lineTo(x, H); }
  for (let y = MID % 30; y <= H; y += 30) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
  // curvas decorativas tenues
  c.strokeStyle = 'rgba(120,150,255,0.13)'; c.lineWidth = 1.5; c.beginPath();
  for (let x = 0; x <= W; x += 6) { const y = MID - Math.sin((x - 180) / 38 + time * 0.5) * 22; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  // carriles
  c.setLineDash([6, 8]); c.strokeStyle = 'rgba(130,160,255,0.22)'; c.beginPath();
  for (const lx of LANE_X) { c.moveTo(lx, 0); c.lineTo(lx, H); } c.stroke(); c.setLineDash([]);
  // zonas de despliegue
  for (const t of [0, 1] as Team[]) {
    const sel = view.sel[t]; if (!sel) continue;
    const spell = CARDS[sel].kind === 'hechizo';
    const y0 = spell ? 0 : t === 0 ? MID : 0, y1 = spell ? H : t === 0 ? H : MID;
    c.fillStyle = (t === 0 ? 'rgba(56,232,255,' : 'rgba(255,61,154,') + (0.07 + 0.04 * Math.sin(time * 5)) + ')';
    c.fillRect(0, y0, W, y1 - y0);
    c.strokeStyle = teamColor(t); c.globalAlpha = 0.5; c.setLineDash([4, 6]); c.strokeRect(2, y0 + 2, W - 4, y1 - y0 - 4); c.setLineDash([]); c.globalAlpha = 1;
  }
  // eje X
  glow(c, '#9db4ff', 1.6, () => { c.beginPath(); c.moveTo(4, MID); c.lineTo(W - 4, MID); c.moveTo(W - 12, MID - 5); c.lineTo(W - 4, MID); c.lineTo(W - 12, MID + 5); c.moveTo(12, MID - 5); c.lineTo(4, MID); c.lineTo(12, MID + 5); });
  c.fillStyle = 'rgba(190,205,255,0.7)'; c.font = '9px system-ui, sans-serif'; c.textAlign = 'center';
  for (let k = -5; k <= 5; k++) { if (!k) continue; const x = 180 + k * 30; c.fillRect(x - 0.5, MID - 3, 1, 6); c.fillText(String(k).replace('-', '−'), x, MID + 15); }
  c.font = 'italic 12px serif'; c.fillText('x', W - 12, MID - 9);
}

function hpBar(c: CanvasRenderingContext2D, x: number, y: number, w: number, hp: number, max: number, color: string) {
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x - w / 2, y, w, 4);
  c.fillStyle = color; c.fillRect(x - w / 2, y, w * Math.max(0, hp / max), 4);
}

function drawStructs(c: CanvasRenderingContext2D, sim: Sim, time: number) {
  for (const s of sim.structs) {
    const col = teamColor(s.team), d = STRUCT_DEF[s.kind];
    if (!s.alive) {
      c.strokeStyle = 'rgba(150,160,200,0.35)'; c.lineWidth = 1.5; c.setLineDash([3, 4]);
      c.beginPath(); c.arc(s.x, s.y, s.r * 0.9, 0, 7); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.moveTo(s.x - 7, s.y - 7); c.lineTo(s.x + 7, s.y + 7); c.moveTo(s.x + 7, s.y - 7); c.lineTo(s.x - 7, s.y + 7); c.stroke();
      continue;
    }
    const color = s.flash > 0 ? '#fff' : col;
    const pulse = 1 + 0.04 * Math.sin(time * 3 + s.id);
    if (s.kind === 'origin') {
      glow(c, color, 2.4, () => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3 + time * 0.2; const px = s.x + Math.cos(a) * d.r * 1.15 * pulse, py = s.y + Math.sin(a) * d.r * 1.15 * pulse; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); }, col + '22');
      glow(c, color, 1.6, () => { c.beginPath(); c.arc(s.x, s.y, d.r * 0.55, 0, 7); });
      c.fillStyle = '#fff'; c.font = 'bold 14px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('O', s.x, s.y + 1);
    } else {
      glow(c, color, 2.2, () => { c.beginPath(); c.moveTo(s.x, s.y - d.r * pulse); c.lineTo(s.x + d.r * pulse, s.y); c.lineTo(s.x, s.y + d.r * pulse); c.lineTo(s.x - d.r * pulse, s.y); c.closePath(); }, col + '22');
      c.fillStyle = '#fff'; c.font = 'bold 11px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('V', s.x, s.y + 1);
    }
    const by = s.team === 0 ? s.y - s.r - 10 : s.y + s.r + 6;
    hpBar(c, s.x, by, 40, s.hp, s.maxhp, col);
  }
  c.textBaseline = 'alphabetic';
}

function drawUnit(c: CanvasRenderingContext2D, u: Unit, time: number, a: number) {
  const x = u.px + (u.x - u.px) * a, y = u.py + (u.y - u.py) * a;
  const col = u.flash > 0 ? '#fff' : teamColor(u.team), f = u.team === 0 ? -1 : 1;
  if (u.air) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + 16, u.r * 0.9, u.r * 0.35, 0, 0, 7); c.fill(); }
  let sc = 1; if (u.atk > 0) sc = 1 + u.atk * 0.8;
  c.save(); c.translate(x, y); c.scale(sc, sc); c.translate(-x, -y);
  if (u.wall) {
    const k = Math.min(1, u.life / 4);
    c.strokeStyle = teamColor(u.team); c.globalAlpha = 0.25 * k; c.setLineDash([5, 5]); c.beginPath(); c.arc(x, y, CARDS.asintota.splash, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = k < 1 ? 0.4 + 0.6 * Math.abs(Math.sin(time * 8)) : 1;
  }
  drawGlyph(c, u.card, x, y, u.r, col, time + u.phase, f);
  c.restore(); c.globalAlpha = 1;
  if (u.card === 'exponencial' && u.stage > 0) { c.fillStyle = '#fff'; c.font = 'bold 9px system-ui'; c.textAlign = 'center'; c.fillText('×' + 2 ** u.stage, x, y + 3); }
  if (u.hp < u.maxhp) hpBar(c, x, y - u.r - 9, Math.max(16, u.r * 2), u.hp, u.maxhp, teamColor(u.team));
}

export function drawScene(c: CanvasRenderingContext2D, sim: Sim, time: number, fx: Fx, view: View, alpha: number) {
  drawBg(c, time, view);
  drawStructs(c, sim, time);
  for (const sp of sim.spells) { // área bajo la curva que se va rellenando
    const col = teamColor(sp.team), k = sp.t / sp.dur, x0 = sp.x - sp.r, base = sp.y + sp.r * 0.5;
    const curve = (u: number) => base - Math.sin(u * Math.PI) * sp.r * 0.95 - Math.sin(u * 3 * Math.PI) * 4;
    c.save(); c.fillStyle = col; c.globalAlpha = 0.28; c.beginPath(); c.moveTo(x0, base);
    for (let i = 0; i <= 24 * k; i++) { const u = i / 24; c.lineTo(x0 + u * 2 * sp.r, curve(u)); }
    c.lineTo(x0 + k * 2 * sp.r, base); c.closePath(); c.fill(); c.restore();
    glow(c, col, 2, () => { c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24; i ? c.lineTo(x0 + u * 2 * sp.r, curve(u)) : c.moveTo(x0, curve(u)); } });
    c.strokeStyle = col; c.globalAlpha = 0.4; c.setLineDash([3, 4]); c.beginPath(); c.arc(sp.x, sp.y, sp.r, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  const us = sim.units.slice().sort((a, b) => a.y - b.y);
  for (const u of us) if (!u.air) drawUnit(c, u, time, alpha);
  for (const u of us) if (u.air) drawUnit(c, u, time, alpha);
  for (const p of sim.projs) {
    const col = p.card === 'puntos' ? teamColor(p.team) : teamColor(p.team);
    if (p.kind === 'arc') { // trayectoria parabólica visible
      const k = Math.min(1, p.t / p.dur), hh = 46;
      c.save(); c.strokeStyle = col; c.globalAlpha = 0.35; c.setLineDash([3, 4]); c.lineWidth = 1.5; c.beginPath();
      for (let i = 0; i <= 16; i++) { const u = i / 16; const px = p.sx + (p.tx - p.sx) * u, py = p.sy + (p.ty - p.sy) * u - 4 * hh * u * (1 - u); i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke(); c.restore();
      const py = p.y - 4 * hh * k * (1 - k);
      glow(c, col, 3, () => { c.beginPath(); c.arc(p.x, py, 3.2, 0, 7); }, col);
    } else glow(c, col, 2.2, () => { c.beginPath(); c.arc(p.x, p.y, 2.2, 0, 7); }, col);
  }
  fx.draw(c);
  for (const p of fx.pops) { c.globalAlpha = Math.min(1, p.life * 1.4); c.fillStyle = p.color; c.font = 'bold 14px system-ui'; c.textAlign = 'center'; c.fillText(p.text, p.x, p.y); c.globalAlpha = 1; }
  if (fx.flash > 0) { c.globalAlpha = fx.flash * 0.6; c.fillStyle = fx.flashColor; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
