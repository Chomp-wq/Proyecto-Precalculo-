import { CARDS, type CardId } from '../core/cards';
import { H, MID, W, type Sim, type SimEvent, type Team } from '../core/sim';
import { COL, drawProj, drawSpell, drawStructs, drawUnit, teamColor } from './art/entities';
import { drawRiverFlow, getGround } from './art/ground';
import { crownPath, glow, TAU } from './art/neon';
import type { ThemeId } from './art/themes';
import { drawGlyph } from './art/glyphs';
import type { Unit } from '../core/sim';

export { cardIcon, drawGlyph } from './art/glyphs';
export { COL, teamColor };
export const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
interface Ring { x: number; y: number; r: number; max: number; life: number; maxLife: number; color: string; arrows: number }
interface Pop { x: number; y: number; text: string; color: string; life: number; big: boolean }
type Sound = 'play' | 'shot' | 'hit' | 'boom' | 'fall' | 'crown';

const MAX_PARTS = 260, MAX_POPS = 28;

/** Efectos visuales: partículas, ondas, números de daño, sacudida de cámara y anuncio de corona. */
export class Fx {
  parts: Particle[] = []; rings: Ring[] = []; pops: Pop[] = [];
  shake = 0; flash = 0; flashColor = '#fff';
  banner = { text: '', color: '#fff', life: 0, crown: false };
  private rm = reduceMotion();
  burst(x: number, y: number, color: string, n: number, sp: number) {
    if (this.rm) n = Math.ceil(n / 3);
    for (let i = 0; i < n && this.parts.length < MAX_PARTS; i++) { const a = Math.random() * TAU, s = sp * (0.3 + Math.random()); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, color, size: 1.5 + Math.random() * 2 }); }
  }
  ring(x: number, y: number, r: number, color: string, life = 0.5, arrows = 0) { this.rings.push({ x, y, r: 2, max: r, life, maxLife: life, color, arrows }); }
  pop(x: number, y: number, text: string, color: string, big = false) { if (this.pops.length < MAX_POPS) this.pops.push({ x, y, text, color, life: 1, big }); }
  announce(text: string, color: string, crown: boolean) { this.banner.text = text; this.banner.color = color; this.banner.life = 1.8; this.banner.crown = crown; }
  consume(events: SimEvent[], sound: (n: Sound) => void) {
    for (let i = 0; i < events.length; i++) {
      const e = events[i], col = teamColor(e.team);
      switch (e.k) {
        case 'hit': this.burst(e.x, e.y, teamColor((1 - e.team) as Team), 5, 60); sound('hit'); break;
        case 'dmg': if (e.n && e.n > 0) this.pop(e.x + (Math.random() - 0.5) * 8, e.y - 10, String(e.n), e.n >= 60 ? '#ffe45c' : '#ffffff', e.n >= 60); break;
        case 'shot': sound('shot'); break;
        case 'boom': { const rad = e.card ? CARDS[e.card].splash || 30 : 30; this.burst(e.x, e.y, col, 18, 120); this.ring(e.x, e.y, rad, col); this.ring(e.x, e.y, rad * 0.6, '#fff', 0.3); if (!this.rm) this.shake = Math.max(this.shake, 3); sound('boom'); break; }
        case 'die': this.burst(e.x, e.y, col, 14, 90); this.ring(e.x, e.y, 16, col, 0.3); break;
        case 'fall': this.burst(e.x, e.y, col, 60, 200); this.ring(e.x, e.y, 80, '#fff', 0.8); this.ring(e.x, e.y, 50, col, 0.6); if (!this.rm) { this.shake = 8; this.flash = 0.3; } this.flashColor = teamColor((1 - e.team) as Team); sound('fall'); break;
        case 'crown': this.announce('¡Corona!', teamColor(e.team), true); sound('crown'); break;
        case 'spawn': this.ring(e.x, e.y, 22, col, 0.35); sound('play'); break;
        case 'grow': this.ring(e.x, e.y, 34, col, 0.5); break;
        case 'spell': this.ring(e.x, e.y, e.card ? CARDS[e.card].splash : 58, col, 0.4); break;
        case 'push': this.ring(e.x, e.y, 56, COL.push, 0.6, e.team === 0 ? -1 : 1); if (!this.rm) this.shake = Math.max(this.shake, 3); break;
        case 'wake': this.ring(e.x, e.y, 46, '#fff', 0.7); this.burst(e.x, e.y, col, 14, 80); break;
        case 'x2': this.announce('¡Energía doble!', COL.orange, false); break;
      }
    }
    events.length = 0;
  }
  update(dt: number) {
    let n = 0;
    for (let i = 0; i < this.parts.length; i++) { const p = this.parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.life -= dt; if (p.life > 0) this.parts[n++] = p; }
    this.parts.length = n; n = 0;
    for (let i = 0; i < this.rings.length; i++) { const r = this.rings[i]; r.life -= dt; r.r = r.max * (1 - r.life / r.maxLife); if (r.life > 0) this.rings[n++] = r; }
    this.rings.length = n; n = 0;
    for (let i = 0; i < this.pops.length; i++) { const p = this.pops[i]; p.life -= dt * 1.2; p.y -= 22 * dt; if (p.life > 0) this.pops[n++] = p; }
    this.pops.length = n;
    this.shake = Math.max(0, this.shake - dt * 14); this.flash = Math.max(0, this.flash - dt); this.banner.life = Math.max(0, this.banner.life - dt);
  }
  draw(c: CanvasRenderingContext2D) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      c.globalAlpha = Math.max(0, r.life / r.maxLife); c.strokeStyle = r.color; c.lineWidth = 2; c.beginPath(); c.arc(r.x, r.y, r.r, 0, TAU); c.stroke();
      if (r.arrows) { c.beginPath(); for (let k = -1; k <= 1; k++) { const ax = r.x + k * r.max * 0.4, ay = r.y + r.arrows * r.r * 0.8; c.moveTo(ax - 5, ay - r.arrows * 5); c.lineTo(ax, ay); c.lineTo(ax + 5, ay - r.arrows * 5); } c.stroke(); }
    }
    for (const p of this.parts) { c.globalAlpha = Math.max(0, p.life / p.max); c.fillStyle = p.color; c.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
    c.restore();
  }
  /** Capa superior: números de daño, anuncio y destello de pantalla. */
  drawTop(c: CanvasRenderingContext2D) {
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (const p of this.pops) {
      c.globalAlpha = Math.min(1, p.life * 1.6); c.font = `bold ${p.big ? 14 : 11}px system-ui, sans-serif`;
      c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.strokeText(p.text, p.x, p.y); c.fillStyle = p.color; c.fillText(p.text, p.x, p.y);
    }
    c.globalAlpha = 1;
    const b = this.banner;
    if (b.life > 0) {
      const k = 1.8 - b.life, sc = k < 0.2 ? 0.6 + k * 2 : 1, al = Math.min(1, b.life * 2.2, k * 6);
      c.save(); c.translate(W / 2, MID); c.scale(sc, sc); c.globalAlpha = al;
      c.fillStyle = 'rgba(4,7,22,0.72)'; c.fillRect(-W / 2, -34, W, 68);
      c.strokeStyle = b.color; c.lineWidth = 2; c.beginPath(); c.moveTo(-W / 2, -34); c.lineTo(W / 2, -34); c.moveTo(-W / 2, 34); c.lineTo(W / 2, 34); c.stroke();
      if (b.crown) glow(c, b.color, 2, () => crownPath(c, 0, -10, 42), b.color + '66');
      c.fillStyle = '#fff'; c.font = 'bold 24px system-ui, sans-serif'; c.textBaseline = 'middle'; c.shadowColor = b.color; c.shadowBlur = 0;
      c.fillText(b.text, 0, b.crown ? 22 : 0);
      c.restore(); c.globalAlpha = 1;
    }
    if (this.flash > 0) { c.globalAlpha = this.flash * 0.6; c.fillStyle = this.flashColor; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
}

export interface Ghost { team: Team; card: CardId; x: number; y: number; ok: boolean }
export interface View { sel: [CardId | null, CardId | null]; twoPlayer: boolean; theme: ThemeId; px: number; ghost?: Ghost | null }

/** Resalta las zonas de despliegue de la carta elegida y sombrea el resto. */
function drawZones(c: CanvasRenderingContext2D, sim: Sim, time: number, view: View) {
  const n = (view.sel[0] ? 1 : 0) + (view.sel[1] ? 1 : 0);
  for (const t of [0, 1] as Team[]) {
    const sel = view.sel[t]; if (!sel) continue;
    const spell = CARDS[sel].kind === 'hechizo';
    const zs = spell ? [{ x0: 0, y0: 0, x1: W, y1: H, ext: false }] : sim.deployRects(t, sel);
    const col = teamColor(t), pulse = 0.5 + 0.5 * Math.sin(time * 5);
    if (n === 1 && !spell) { // sombrea lo que no es zona válida
      c.fillStyle = 'rgba(2,4,14,0.5)'; c.beginPath(); c.rect(0, 0, W, H);
      for (const z of zs) c.rect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0);
      c.fill('evenodd');
    }
    for (const z of zs) {
      const ext = (z as { ext?: boolean }).ext;
      c.fillStyle = col; c.globalAlpha = (ext ? 0.12 : 0.07) + (ext ? 0.08 : 0.04) * pulse; c.fillRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0);
      c.globalAlpha = ext ? 0.9 : 0.55; c.strokeStyle = col; c.lineWidth = ext ? 1.6 : 1.2; c.setLineDash([5, 6]); c.lineDashOffset = -time * 14;
      c.strokeRect(z.x0 + 1.5, z.y0 + 1.5, z.x1 - z.x0 - 3, z.y1 - z.y0 - 3);
    }
    c.setLineDash([]); c.globalAlpha = 1;
  }
}

const order: Unit[] = [];
/** Dibuja toda la escena de la arena. `alpha` interpola entre dos pasos de la simulación. */
export function drawScene(c: CanvasRenderingContext2D, sim: Sim, time: number, fx: Fx, view: View, alpha: number) {
  const g = getGround(view.theme, view.px);
  c.drawImage(g.base, 0, 0, W, H);
  drawRiverFlow(c, view.theme, time, sim.energyMult > 1);
  c.drawImage(g.bridges, 0, g.strip.y, W, g.strip.h);
  drawZones(c, sim, time, view);
  drawStructs(c, sim, time);
  for (let i = 0; i < sim.spells.length; i++) drawSpell(c, sim.spells[i], time);
  order.length = 0;
  for (let i = 0; i < sim.units.length; i++) order.push(sim.units[i]);
  order.sort((a, b) => a.y - b.y);
  for (let i = 0; i < order.length; i++) if (!order[i].air) drawUnit(c, order[i], time, alpha);
  for (let i = 0; i < order.length; i++) if (order[i].air) drawUnit(c, order[i], time, alpha);
  for (let i = 0; i < sim.projs.length; i++) drawProj(c, sim.projs[i]);
  fx.draw(c);
  const gh = view.ghost; // vista previa de la carta que se arrastra
  if (gh) {
    const d = CARDS[gh.card], col = gh.ok ? teamColor(gh.team) : COL.orange;
    c.save(); c.globalAlpha = 0.65;
    if (d.kind === 'hechizo') { c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.arc(gh.x, gh.y, d.splash, 0, TAU); c.stroke(); c.setLineDash([]); }
    else drawGlyph(c, gh.card, gh.x, gh.y, d.r, col, 0, gh.team === 0 ? -1 : 1);
    c.restore();
  }
  fx.drawTop(c);
}
