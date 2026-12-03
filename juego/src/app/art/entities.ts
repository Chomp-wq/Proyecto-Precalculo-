import { CARDS, type CardId } from '../../core/cards';
import { STRUCT_DEF, type Proj, type Sim, type Spell, type Struct, type Team, type Unit } from '../../core/sim';
import { drawGlyph } from './glyphs';
import { crownPath, glow, glowLite, hash01, TAU } from './neon';

export const COL = { bg: '#070b1e', cyan: '#38e8ff', mag: '#ff3d9a', orange: '#ffa534', grid: '#1b2a6b', white: '#ffffff', ok: '#3dffa0', ice: '#bff4ff', haste: '#ffe45c', push: '#7dffb0' };
export const teamColor = (t: Team) => (t === 0 ? COL.cyan : COL.mag);

function hpBar(c: CanvasRenderingContext2D, x: number, y: number, w: number, hp: number, max: number, color: string, h = 4) {
  const k = Math.max(0, Math.min(1, hp / max));
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
  c.fillStyle = k < 0.3 ? '#ff5470' : color; c.fillRect(x - w / 2, y, w * k, h);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - w / 2, y, w * k, 1);
}

// ───────────────────────────── estructuras ─────────────────────────────

/** Origen y Vértices: base, cuerpo, brillo del equipo, barra de vida, nivel y estado (activo o dormido). Caídos: escombro y corona. */
export function drawStructs(c: CanvasRenderingContext2D, sim: Sim, time: number) {
  const structs = sim.structs;
  for (let i = 0; i < structs.length; i++) {
    const s = structs[i];
    if (s.alive) drawStruct(c, s, time); else drawRuin(c, s, time);
  }
  c.textBaseline = 'alphabetic';
}

function drawStruct(c: CanvasRenderingContext2D, s: Struct, time: number) {
  const col = teamColor(s.team), d = STRUCT_DEF[s.kind], hit = s.flash > 0;
  const color = hit ? '#fff' : col, pulse = 1 + 0.035 * Math.sin(time * 3 + s.id);
  const origin = s.kind === 'origin', dim = origin && !s.active;
  const x = s.x, y = s.y, r = s.r;
  // base: plataforma oscura con aro
  c.fillStyle = 'rgba(2,4,16,0.55)'; c.beginPath(); c.ellipse(x, y + r * 0.35, r * 1.5, r * 1.1, 0, 0, TAU); c.fill();
  c.strokeStyle = col; c.globalAlpha = dim ? 0.3 : 0.55; c.lineWidth = 1.3;
  c.beginPath(); c.ellipse(x, y + r * 0.35, r * 1.5, r * 1.1, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
  if (origin) {
    // cuerpo: hexágono con núcleo; si está dormido se ve apagado, si está activo gira un anillo
    c.save(); if (dim) c.globalAlpha = 0.62;
    glow(c, color, 2.4, () => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; const px = x + Math.cos(a) * r * 1.12 * pulse, py = y + Math.sin(a) * r * 1.12 * pulse; k ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); }, col + '2a');
    glow(c, color, 1.5, () => { c.beginPath(); c.arc(x, y, r * 0.58, 0, TAU); }, col + '33');
    // ejes cartesianos en miniatura
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x + r * 0.5, y); c.moveTo(x, y - r * 0.5); c.lineTo(x, y + r * 0.5); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill();
    c.restore();
    if (s.active) {
      // anillo giratorio de tres arcos: el Origen ya dispara
      c.save(); c.strokeStyle = '#fff'; c.globalAlpha = 0.85; c.lineWidth = 1.6; c.lineCap = 'round';
      for (let k = 0; k < 3; k++) { const a = time * 1.6 + (k * TAU) / 3; c.beginPath(); c.arc(x, y, r * 1.4, a, a + 0.7); c.stroke(); }
      c.restore();
    } else {
      // dormido: letras «z» flotantes
      c.fillStyle = 'rgba(200,215,255,0.8)'; c.font = 'bold 9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const zy = Math.sin(time * 2) * 1.5; c.fillText('z', x + r * 0.9, y - r * 0.9 + zy); c.font = 'bold 7px system-ui, sans-serif'; c.fillText('z', x + r * 1.25, y - r * 1.35 + zy);
    }
  } else {
    // Vértice: rombo con «V» y base
    glow(c, color, 2.1, () => { c.beginPath(); c.moveTo(x, y - r * pulse); c.lineTo(x + r * pulse, y); c.lineTo(x, y + r * pulse); c.lineTo(x - r * pulse, y); c.closePath(); }, col + '2a');
    glowLite(c, color, 1.2, () => { c.beginPath(); c.moveTo(x, y - r * 0.5); c.lineTo(x + r * 0.5, y); c.lineTo(x, y + r * 0.5); c.lineTo(x - r * 0.5, y); c.closePath(); });
    c.fillStyle = '#fff'; c.font = 'bold 10px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('V', x, y + 1);
    // destello de ataque
    if (s.cd > 0.85) { c.strokeStyle = '#fff'; c.globalAlpha = (s.cd - 0.85) * 5; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * 1.35, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  }
  // grietas cuando le queda menos de la mitad
  const k = s.hp / s.maxhp;
  if (k < 0.55) {
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1; c.beginPath();
    c.moveTo(x - r * 0.2, y - r * 0.9); c.lineTo(x + r * 0.05, y - r * 0.3); c.lineTo(x - r * 0.25, y + r * 0.1);
    if (k < 0.3) { c.moveTo(x + r * 0.5, y + r * 0.9); c.lineTo(x + r * 0.2, y + r * 0.3); c.lineTo(x + r * 0.6, y - r * 0.1); }
    c.stroke();
  }
  // insignia de nivel
  const lv = s.lvl || 1;
  const bx = x + r * 1.15, by = y + r * 0.95;
  c.fillStyle = 'rgba(5,8,26,0.9)'; c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.arc(bx, by, 6.5, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.font = 'bold 8px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(lv), bx, by + 0.5);
  // barra de vida (hacia el lado del enemigo, para no tapar la base)
  const w = origin ? 46 : 34, by2 = origin ? y + r + 9 : s.team === 0 ? y + r + 9 : y - r - 13;
  hpBar(c, x, by2, w, s.hp, s.maxhp, col, 4);
  void d;
}

function drawRuin(c: CanvasRenderingContext2D, s: Struct, time: number) {
  const x = s.x, y = s.y, r = s.r, origin = s.kind === 'origin';
  // escombro: fragmentos oscuros con filo del color del bando
  c.save();
  for (let i = 0; i < 7; i++) {
    const a = hash01(s.id * 13 + i) * TAU, rr = hash01(s.id * 7 + i) * r * 1.1, sz = 2.5 + hash01(s.id * 5 + i) * 4;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.7;
    c.fillStyle = '#10163a'; c.strokeStyle = teamColor(s.team); c.globalAlpha = 0.55; c.lineWidth = 1;
    c.beginPath(); c.moveTo(px - sz, py + sz * 0.6); c.lineTo(px - sz * 0.2, py - sz); c.lineTo(px + sz, py + sz * 0.4); c.closePath(); c.fill(); c.stroke();
  }
  c.globalAlpha = 0.35; c.strokeStyle = 'rgba(150,160,200,1)'; c.setLineDash([3, 4]); c.lineWidth = 1.2;
  c.beginPath(); c.ellipse(x, y + r * 0.35, r * 1.4, r, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  c.restore();
  // corona del rival que lo derribó (tres si cayó el Origen)
  const col = teamColor((1 - s.team) as Team), n = origin ? 3 : 1, bob = Math.sin(time * 2 + s.id) * 1.2;
  for (let i = 0; i < n; i++) {
    const cx = x + (i - (n - 1) / 2) * 15, cy = y - r - 7 + bob + (n === 3 && i === 1 ? -4 : 0), w = origin ? 14 : 16;
    glow(c, col, 1.2, () => crownPath(c, cx, cy, w), col + '55');
  }
}

// ───────────────────────────── unidades ─────────────────────────────

function drawBuilding(c: CanvasRenderingContext2D, u: Unit, x: number, y: number, col: string, time: number) {
  const card = CARDS[u.card], r = u.r;
  // base hexagonal con dos aros, el cuerpo es el glifo
  c.fillStyle = 'rgba(2,4,16,0.6)'; c.beginPath(); c.ellipse(x, y + 3, r * 1.5, r * 1.05, 0, 0, TAU); c.fill();
  glowLite(c, col, 1.3, () => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; const px = x + Math.cos(a) * r * 1.45, py = y + 3 + Math.sin(a) * r * 1.0; k ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); });
  drawGlyph(c, u.card, x, y - 2, r * 0.95, col, time + u.phase, u.team === 0 ? -1 : 1);
  // anillo de duración: se vacía conforme se gasta su vida
  const k = Math.max(0, Math.min(1, u.life / (u.lifeMax || 1)));
  if (u.lifeMax && isFinite(u.lifeMax)) {
    c.strokeStyle = '#fff'; c.globalAlpha = 0.6; c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y + 1, r * 1.7, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); c.globalAlpha = 1;
  }
  // el generador muestra una chispa antes de crear un punto
  if (card.spawns && u.spawnCd < 0.5) { c.strokeStyle = col; c.globalAlpha = 0.9 * (1 - u.spawnCd * 2); c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * (1 + u.spawnCd * 3), 0, TAU); c.stroke(); c.globalAlpha = 1; }
}

/** Dibuja una unidad con su sombra, su animación (caminar, atacar), estados de hechizo y barra de vida. */
export function drawUnit(c: CanvasRenderingContext2D, u: Unit, time: number, a: number) {
  const x = u.px + (u.x - u.px) * a, y = u.py + (u.y - u.py) * a;
  const t = teamColor(u.team), col = u.flash > 0 ? '#fff' : t, f = u.team === 0 ? -1 : 1;
  const rr = Math.max(u.r, 6.5) * 1.12;
  if (u.bld) {
    drawBuilding(c, u, x, y, col, time);
  } else {
    // sombra: elipse bajo la unidad; en el aire, más separada y tenue
    const lift = u.air ? 9 : 0;
    c.fillStyle = u.air ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.38)';
    c.beginPath(); c.ellipse(x, y + u.r * 0.75 + lift, u.r * (u.air ? 0.75 : 1), u.r * 0.38, 0, 0, TAU); c.fill();
    if (!u.air) { c.strokeStyle = t; c.globalAlpha = 0.45; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + u.r * 0.75, u.r * 1.05, u.r * 0.42, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    // estela de aceleración: copias tenues hacia atrás
    if (u.hasteT > 0) {
      for (let k = 1; k <= 2; k++) { c.globalAlpha = 0.28 / k; drawGlyph(c, u.card, x, y + f * -1 * -k * 6 * -1, rr, COL.haste, time + u.phase, f); }
      c.globalAlpha = 1;
    }
    // animación: caminar (rebote y cabeceo), atacar (embestida hacia el blanco y pulso)
    let ox = 0, oy = -lift, sx = 1, sy = 1, rot = 0;
    if (u.state === 'walk') { const w = Math.sin(time * (u.hasteT > 0 ? 17 : 11) + u.phase); oy += -Math.abs(w) * 1.6; rot = w * 0.09; sy = 1 + w * 0.05; sx = 1 - w * 0.05; }
    else if (u.state === 'attack') {
      const k = Math.min(1, u.atkT / 0.22), tg = u.target;
      let dx = 0, dy = f;
      if (tg) { dx = tg.x - u.x; dy = tg.y - u.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; }
      const lunge = Math.sin(k * Math.PI) * (u.r > 9 ? 4 : 3);
      ox = dx * lunge; oy += dy * lunge; sx = sy = 1 + k * 0.22;
    } else { const w = Math.sin(time * 3 + u.phase); sy = 1 + w * 0.025; }
    if (u.kb > 0) rot += Math.sin(time * 30) * 0.15;
    c.save(); c.translate(x + ox, y + oy); if (rot) c.rotate(rot); c.scale(sx, sy);
    if (u.slowT > 0) c.globalAlpha = 0.92;
    drawGlyph(c, u.card, 0, 0, rr, u.slowT > 0 && u.flash <= 0 ? COL.ice : col, time + u.phase, f);
    c.restore();
    // distinción aire / tierra: halo punteado giratorio en el aire
    if (u.air) {
      c.save(); c.strokeStyle = t; c.globalAlpha = 0.55; c.lineWidth = 1; c.setLineDash([2, 3]); c.lineDashOffset = -time * 8;
      c.beginPath(); c.arc(x + ox, y + oy, rr * 1.15, 0, TAU); c.stroke(); c.restore();
    }
    // congelado: cristal de hielo; acelerado: chispas
    if (u.slowT > 0) {
      c.save(); c.strokeStyle = COL.ice; c.globalAlpha = 0.8; c.lineWidth = 1.2; c.beginPath();
      for (let k = 0; k < 3; k++) { const an = (k * Math.PI) / 3 + 0.3; c.moveTo(x + Math.cos(an) * rr * 1.2, y + oy + Math.sin(an) * rr * 1.2); c.lineTo(x - Math.cos(an) * rr * 1.2, y + oy - Math.sin(an) * rr * 1.2); }
      c.stroke(); c.restore();
    }
    // exponencial: factor de crecimiento
    if (u.card === 'exponencial' && u.stage > 0) { c.fillStyle = '#fff'; c.font = 'bold 9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('×' + 2 ** u.stage, x, y + oy + 1); }
  }
  if (u.hp < u.maxhp) {
    const w = Math.max(16, u.r * 2), by = y - u.r - (u.air ? 17 : 10);
    hpBar(c, x, by, w, u.hp, u.maxhp, t, 3);
    if (u.level > 1) { c.fillStyle = '#fff'; c.font = 'bold 7px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText('N' + u.level, x, by - 1); }
  }
}

// ───────────────────────────── hechizos ─────────────────────────────

/** Zona de un hechizo: cada efecto tiene su propia forma, para distinguirlos de un vistazo. */
export function drawSpell(c: CanvasRenderingContext2D, sp: Spell, time: number) {
  const col = teamColor(sp.team), pre = sp.t < sp.delay, k = Math.min(1, sp.t / sp.dur);
  const fadeIn = Math.min(1, sp.t / 0.2), fadeOut = sp.fx === 'dano' || sp.fx === 'empujar' ? 1 : Math.min(1, (sp.dur - sp.t) / 0.6);
  const al = fadeIn * Math.max(0, fadeOut);
  c.save(); c.globalAlpha = al;
  c.translate(sp.x, sp.y);
  // círculo de alcance
  c.strokeStyle = col; c.setLineDash([3, 4]); c.lineWidth = 1.2; c.globalAlpha = al * 0.55; c.beginPath(); c.arc(0, 0, sp.r, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = al;
  const r = sp.r;
  switch (sp.fx) {
    case 'dano': { // área bajo la curva que se va rellenando
      const kk = Math.min(1, sp.t / sp.delay), base = r * 0.5, x0 = -r;
      const curve = (u: number) => base - Math.sin(u * Math.PI) * r * 0.95 - Math.sin(u * 3 * Math.PI) * 4;
      c.globalAlpha = al * 0.3; c.fillStyle = col; c.beginPath(); c.moveTo(x0, base);
      const n = Math.max(1, Math.floor(24 * kk));
      for (let i = 0; i <= n; i++) { const u = i / 24; c.lineTo(x0 + u * 2 * r, curve(u)); }
      c.lineTo(x0 + (n / 24) * 2 * r, base); c.closePath(); c.fill(); c.globalAlpha = al;
      glow(c, col, 2, () => { c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24; i ? c.lineTo(x0 + u * 2 * r, curve(u)) : c.moveTo(x0, curve(u)); } });
      glowLite(c, '#fff', 1, () => { c.beginPath(); c.moveTo(x0, base); c.lineTo(r, base); });
      break;
    }
    case 'frenar': { // congelación: hielo azul, hipérbolas pegadas a sus asíntotas y copos
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(190,244,255,0.32)'); g.addColorStop(1, 'rgba(120,200,255,0.1)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.strokeStyle = COL.ice; c.globalAlpha = al * 0.55; c.lineWidth = 1; c.beginPath();
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.2; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); const bx = Math.cos(a) * r * 0.55, by = Math.sin(a) * r * 0.55, ca = Math.cos(a + 1.1) * 7, sa = Math.sin(a + 1.1) * 7; c.moveTo(bx - ca, by - sa); c.lineTo(bx + ca, by + sa); }
      c.stroke(); c.globalAlpha = al;
      c.save(); c.setLineDash([4, 4]); c.strokeStyle = '#fff'; c.globalAlpha = al * 0.6; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke(); c.restore();
      glow(c, COL.ice, 1.5, () => { c.beginPath(); c.moveTo(-r * 0.9, -r * 0.12); c.quadraticCurveTo(-r * 0.25, -r * 0.08, -r * 0.12, -r * 0.9); c.moveTo(r * 0.9, r * 0.12); c.quadraticCurveTo(r * 0.25, r * 0.08, r * 0.12, r * 0.9); });
      break;
    }
    case 'acelerar': { // aceleración: chevrones dorados que suben a gran velocidad
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,228,92,0.22)'); g.addColorStop(1, 'rgba(255,228,92,0.04)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      const f = sp.team === 0 ? -1 : 1;
      c.strokeStyle = COL.haste; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
      c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
      for (let col2 = -1; col2 <= 1; col2++) for (let i = 0; i < 4; i++) {
        const ph = ((time * 1.8 + i / 4 + col2 * 0.17) % 1), yy = f * (-r + ph * r * 2) * -1, xx = col2 * r * 0.5;
        c.globalAlpha = al * Math.sin(ph * Math.PI) * 0.95;
        c.beginPath(); c.moveTo(xx - 8, yy + f * 7 * -1 * -1); c.lineTo(xx, yy); c.lineTo(xx + 8, yy + f * 7 * -1 * -1); c.stroke();
      }
      c.restore(); c.globalAlpha = al;
      break;
    }
    case 'empujar': { // empuje: ondas de choque con flechas hacia el campo del rival
      const f = sp.team === 0 ? -1 : 1, kk = pre ? sp.t / sp.delay : 0.3 + k;
      c.fillStyle = COL.push; c.globalAlpha = al * (pre ? 0.1 : 0.16); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.globalAlpha = al;
      c.strokeStyle = COL.push; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        const ph = (kk * 1.4 + i / 3) % 1, yy = f * (ph * r * 1.1 - r * 0.2), w = r * (0.85 - ph * 0.15);
        c.globalAlpha = al * (1 - ph);
        c.beginPath(); c.moveTo(-w, yy - f * w * 0.25); c.lineTo(0, yy + f * w * 0.2); c.lineTo(w, yy - f * w * 0.25); c.stroke();
      }
      c.globalAlpha = al; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -f * r * 0.5); c.lineTo(0, f * r * 0.55); c.moveTo(-6, f * r * 0.55 - f * 7); c.lineTo(0, f * r * 0.55); c.lineTo(6, f * r * 0.55 - f * 7); c.stroke();
      break;
    }
  }
  c.restore();
}

// ───────────────────────────── proyectiles ─────────────────────────────

export function drawProj(c: CanvasRenderingContext2D, p: Proj) {
  const col = teamColor(p.team);
  if (p.kind === 'arc') { // trayectoria parabólica visible
    const k = Math.min(1, p.t / p.dur), hh = 46;
    c.save(); c.strokeStyle = col; c.globalAlpha = 0.35; c.setLineDash([3, 4]); c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i <= 16; i++) { const u = i / 16; const px = p.sx + (p.tx - p.sx) * u, py = p.sy + (p.ty - p.sy) * u - 4 * hh * u * (1 - u); i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke(); c.restore();
    const py = p.y - 4 * hh * k * (1 - k);
    glow(c, col, 3, () => { c.beginPath(); c.arc(p.x, py, 3.4, 0, TAU); }, col);
    // marca de impacto
    c.strokeStyle = col; c.globalAlpha = 0.4; c.lineWidth = 1; c.beginPath(); c.arc(p.tx, p.ty, p.splash, 0, TAU); c.stroke(); c.globalAlpha = 1;
  } else {
    const dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy) || 1;
    c.save(); c.strokeStyle = col; c.globalAlpha = 0.5; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x - (dx / l) * 8, p.y - (dy / l) * 8); c.lineTo(p.x, p.y); c.stroke(); c.restore();
    glow(c, col, 2.2, () => { c.beginPath(); c.arc(p.x, p.y, 2.2, 0, TAU); }, col);
  }
}

export type { CardId };
