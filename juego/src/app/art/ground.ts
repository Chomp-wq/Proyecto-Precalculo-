import { BRIDGES, H, LANE_X, MID, RIVER, W } from '../../core/sim';
import { crownPath, glow, glowLite, hash01, TAU } from './neon';
import { THEMES, type Theme, type ThemeId } from './themes';

/** Posiciones fijas de las estructuras (las mismas que usa la simulación). */
const ORIGIN_Y = [MID + 205, MID - 205], VERTEX_Y = [MID + 130, MID - 130];
const CX = W / 2;

const rgba = (rgb: string, a: number) => `rgba(${rgb},${a})`;

interface GroundCache { base: HTMLCanvasElement; bridges: HTMLCanvasElement; px: number; strip: { y: number; h: number } }
const cache = new Map<string, GroundCache>();

function mk(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  return [cv, cv.getContext('2d')!];
}

/** Suelo y puentes de un tema, ya pintados. `px` = píxeles de pantalla por unidad de arena. */
export function getGround(id: ThemeId, px: number): GroundCache {
  const key = `${id}@${px.toFixed(2)}`;
  let g = cache.get(key);
  if (g) return g;
  if (cache.size > 6) cache.clear();
  const th = THEMES[id];
  const [base, c] = mk(W * px, H * px); c.scale(px, px);
  paintBase(c, th);
  const strip = { y: RIVER.y0 - 14, h: RIVER.y1 - RIVER.y0 + 28 };
  const [bridges, bc] = mk(W * px, strip.h * px); bc.scale(px, px); bc.translate(0, -strip.y);
  for (const b of BRIDGES) paintBridge(bc, th, b.x, b.w);
  g = { base, bridges, px, strip }; cache.set(key, g); return g;
}

// ───────────────────────────── suelo ─────────────────────────────

function paintBase(c: CanvasRenderingContext2D, th: Theme) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, th.top); g.addColorStop(0.5, th.mid); g.addColorStop(1, th.bottom);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // velo del color de cada bando en su mitad
  const t0 = c.createLinearGradient(0, H, 0, MID); t0.addColorStop(0, 'rgba(56,232,255,0.07)'); t0.addColorStop(1, 'rgba(56,232,255,0)');
  c.fillStyle = t0; c.fillRect(0, MID, W, MID);
  const t1 = c.createLinearGradient(0, 0, 0, MID); t1.addColorStop(0, 'rgba(255,61,154,0.08)'); t1.addColorStop(1, 'rgba(255,61,154,0)');
  c.fillStyle = t1; c.fillRect(0, 0, W, MID);

  switch (th.texture) {
    case 'cuadricula': texGrid(c, th); break;
    case 'nivel': texLevel(c, th); break;
    case 'ondas': texWaves(c, th); break;
    case 'logaritmica': texLog(c, th); break;
    case 'espiral': texSpiral(c, th); break;
  }
  lanes(c, th);
  pads(c, th);
  river(c, th);
  borders(c, th);
  // viñeta
  const v = c.createRadialGradient(CX, MID, 120, CX, MID, 330);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.38)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

function texGrid(c: CanvasRenderingContext2D, th: Theme) {
  c.lineWidth = 1;
  c.strokeStyle = rgba(th.line, 0.09); c.beginPath();
  for (let x = 0; x <= W; x += 15) { c.moveTo(x, 0); c.lineTo(x, H); }
  for (let y = MID % 15; y <= H; y += 15) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
  c.strokeStyle = rgba(th.line, 0.2); c.beginPath();
  for (let x = CX % 30; x <= W; x += 30) { c.moveTo(x, 0); c.lineTo(x, H); }
  for (let y = MID % 30; y <= H; y += 30) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
  // eje Y tenue
  c.strokeStyle = rgba(th.line, 0.4); c.beginPath(); c.moveTo(CX, 0); c.lineTo(CX, H); c.stroke();
  // gráficas de fondo: parábola y senoide muy tenues
  c.strokeStyle = rgba(th.line, 0.16); c.lineWidth = 1.4;
  c.beginPath(); for (let x = 0; x <= W; x += 6) { const u = (x - CX) / 60, y = MID + 150 - u * u * 24; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  c.beginPath(); for (let x = 0; x <= W; x += 6) { const u = (x - CX) / 60, y = MID - 150 + u * u * 24; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  c.beginPath(); for (let x = 0; x <= W; x += 5) { const y = MID + Math.sin((x - CX) / 22) * 60; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
}

function texLevel(c: CanvasRenderingContext2D, th: Theme) {
  // curvas de nivel elípticas alrededor de cada Origen
  for (const oy of ORIGIN_Y) {
    for (let i = 1; i <= 9; i++) {
      c.strokeStyle = rgba(th.line, 0.05 + 0.15 / (1 + i * 0.35)); c.lineWidth = i % 3 === 0 ? 1.4 : 0.9;
      c.beginPath(); c.ellipse(CX, oy, 26 + i * 24, 18 + i * 17, 0, 0, TAU); c.stroke();
    }
  }
  // hipérbolas y parábolas que cruzan el campo
  c.lineWidth = 1.1;
  for (let k = 1; k <= 4; k++) {
    c.strokeStyle = rgba(th.line, 0.13);
    for (const sgn of [-1, 1]) {
      c.beginPath();
      for (let i = -12; i <= 12; i++) { const t = i / 4, x = CX + sgn * 18 * k * Math.cosh(t), y = MID + 32 * k * Math.sinh(t) * 1.7; i === -12 ? c.moveTo(x, y) : c.lineTo(x, y); }
      c.stroke();
    }
  }
  c.strokeStyle = rgba(th.line, 0.12);
  for (let k = 1; k <= 3; k++) { c.beginPath(); for (let x = 0; x <= W; x += 6) { const u = (x - CX) / 40, y = MID + k * 38 + u * u * 4 * k; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.beginPath(); for (let x = 0; x <= W; x += 6) { const u = (x - CX) / 40, y = MID - k * 38 - u * u * 4 * k; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  c.strokeStyle = rgba(th.line, 0.18); c.beginPath(); c.moveTo(CX, 0); c.lineTo(CX, H); c.stroke();
}

function texWaves(c: CanvasRenderingContext2D, th: Theme) {
  c.lineWidth = 1;
  for (let y = 6; y < H; y += 12) {
    const d = Math.abs(y - MID);
    const amp = 3 + Math.min(d, 200) * 0.045;
    c.strokeStyle = rgba(th.line, 0.05 + 0.1 * (1 - Math.min(1, d / 260)));
    c.beginPath();
    for (let x = 0; x <= W; x += 6) { const yy = y + Math.sin(x / 26 + y * 0.045) * amp; x ? c.lineTo(x, yy) : c.moveTo(x, yy); }
    c.stroke();
  }
  // ondas grandes de interferencia alrededor de los Orígenes
  for (const oy of ORIGIN_Y) for (let i = 1; i <= 6; i++) { c.strokeStyle = rgba(th.line, 0.1); c.beginPath(); c.arc(CX, oy, i * 30, 0, TAU); c.stroke(); }
}

function texLog(c: CanvasRenderingContext2D, th: Theme) {
  // marcas verticales con espaciado logarítmico a ambos lados del eje Y
  c.lineWidth = 1;
  for (let dec = 0; dec < 3; dec++) {
    for (let k = 1; k < 10; k++) {
      const off = (dec + Math.log10(k)) * 60; if (off > CX + 2) continue;
      c.strokeStyle = rgba(th.line, k === 1 ? 0.3 : 0.1 + 0.05 * (10 - k) / 9);
      c.beginPath(); c.moveTo(CX + off, 0); c.lineTo(CX + off, H); c.moveTo(CX - off, 0); c.lineTo(CX - off, H); c.stroke();
    }
  }
  // marcas horizontales logarítmicas a partir del río hacia cada Origen
  for (const sgn of [-1, 1]) for (let dec = 0; dec < 3; dec++) for (let k = 1; k < 10; k++) {
    const off = (dec + Math.log10(k)) * 78 + 14; const y = MID + sgn * off; if (y < 0 || y > H) continue;
    c.strokeStyle = rgba(th.line, k === 1 ? 0.3 : 0.1 + 0.05 * (10 - k) / 9);
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
  }
  // curvas y = log x y y = 2ˣ de fondo
  c.strokeStyle = rgba(th.line, 0.2); c.lineWidth = 1.4;
  c.beginPath(); for (let x = CX + 4; x <= W; x += 4) { const y = MID + 190 - Math.log2((x - CX) / 6) * 26; x === CX + 4 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
  c.beginPath(); for (let x = 0; x <= W; x += 4) { const y = MID - 20 - Math.pow(2, (x - CX) / 38 + 1.2) * 3; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
}

function texSpiral(c: CanvasRenderingContext2D, th: Theme) {
  // estrellas
  for (let i = 0; i < 90; i++) {
    const x = hash01(i * 3 + 1) * W, y = hash01(i * 3 + 2) * H, s = 0.5 + hash01(i * 3 + 3) * 1.1;
    c.fillStyle = rgba(th.line, 0.1 + hash01(i) * 0.3); c.fillRect(x, y, s, s);
  }
  // espirales logarítmicas alrededor de cada Origen
  for (const oy of ORIGIN_Y) {
    for (let arm = 0; arm < 3; arm++) {
      c.strokeStyle = rgba(th.line, 0.17); c.lineWidth = 1.1; c.beginPath();
      for (let i = 0; i <= 90; i++) { const t = i / 90 * 5.2 + arm * (TAU / 3), rr = 6 * Math.exp(0.33 * t) * 0.5; const x = CX + Math.cos(t) * rr, y = oy + Math.sin(t) * rr * 0.72; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
  }
  // lemniscata gigante sobre el río
  c.strokeStyle = rgba(th.line, 0.22); c.lineWidth = 1.3; c.beginPath();
  for (let i = 0; i <= 80; i++) { const t = (i / 80) * TAU, d = 1 + Math.sin(t) ** 2; const x = CX + (Math.cos(t) / d) * 170, y = MID + (Math.sin(t) * Math.cos(t) / d) * 110; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.closePath(); c.stroke();
}

/** Carriles: sendas punteadas que llevan de cada Origen a su puente. */
function lanes(c: CanvasRenderingContext2D, th: Theme) {
  c.save(); c.setLineDash([6, 8]); c.strokeStyle = rgba(th.line, 0.3); c.lineWidth = 1.2; c.beginPath();
  for (const lx of LANE_X) { c.moveTo(lx, 14); c.lineTo(lx, H - 14); }
  c.stroke(); c.restore();
}

/** Plataformas de cada estructura: anillos concéntricos del color del bando. */
function pads(c: CanvasRenderingContext2D, _th: Theme) {
  for (const team of [0, 1]) {
    const col = team === 0 ? '56,232,255' : '255,61,154';
    const spots: Array<[number, number, number]> = [[CX, ORIGIN_Y[team], 44], [LANE_X[0], VERTEX_Y[team], 32], [LANE_X[1], VERTEX_Y[team], 32]];
    for (const [x, y, rr] of spots) {
      const g = c.createRadialGradient(x, y, 2, x, y, rr);
      g.addColorStop(0, `rgba(${col},0.22)`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill();
      c.strokeStyle = `rgba(${col},0.3)`; c.lineWidth = 1;
      c.beginPath(); c.arc(x, y, rr * 0.82, 0, TAU); c.stroke();
      c.setLineDash([3, 5]); c.beginPath(); c.arc(x, y, rr * 0.55, 0, TAU); c.stroke(); c.setLineDash([]);
    }
  }
}

// ───────────────────────────── río ─────────────────────────────

/** Base del río (estática): agua, orillas con neón y el eje X con sus marcas. */
function river(c: CanvasRenderingContext2D, th: Theme) {
  const { y0, y1 } = RIVER;
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, th.river[0] + 'dd'); g.addColorStop(0.5, th.river[1] + '66'); g.addColorStop(1, th.river[0] + 'dd');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
  // orillas
  for (const y of [y0, y1]) glow(c, th.accent, 1.4, () => { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); });
  // eje X al centro con sus marcas numeradas
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(4, MID); c.lineTo(W - 4, MID);
  c.moveTo(W - 11, MID - 4); c.lineTo(W - 4, MID); c.lineTo(W - 11, MID + 4); c.moveTo(11, MID - 4); c.lineTo(4, MID); c.lineTo(11, MID + 4); c.stroke();
  c.fillStyle = 'rgba(220,230,255,0.85)'; c.font = '9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let k = -5; k <= 5; k++) { if (!k) continue; const x = CX + k * 30; c.fillRect(x - 0.5, MID - 3, 1, 6); }
  c.font = 'italic 12px Georgia, serif'; c.fillText('x', W - 10, MID - 9);
  c.textBaseline = 'alphabetic';
}

/** Capa animada del río: corrientes que fluyen y destellos. Se dibuja cada cuadro, sin crear objetos. */
export function drawRiverFlow(c: CanvasRenderingContext2D, id: ThemeId, time: number, fast: boolean) {
  const th = THEMES[id], { y0, y1 } = RIVER, hh = (y1 - y0) / 2;
  c.save(); c.beginPath(); c.rect(0, y0, W, y1 - y0); c.clip();
  c.lineWidth = 1.4; c.lineCap = 'round';
  const sp = fast ? 56 : 34;
  for (let k = 0; k < 3; k++) {
    const yy = MID + (k - 1) * hh * 0.62;
    c.strokeStyle = k === 1 ? 'rgba(255,255,255,0.5)' : th.river[1]; c.globalAlpha = k === 1 ? 0.6 : 0.5;
    c.beginPath();
    for (let x = -8; x <= W + 8; x += 8) { const y = yy + Math.sin((x + time * sp * (k % 2 ? 1 : -1) * 0.5) / 15 + k * 2) * 2.6; x === -8 ? c.moveTo(x, y) : c.lineTo(x, y); }
    c.stroke();
  }
  c.globalAlpha = 0.75; c.fillStyle = '#fff';
  for (let i = 0; i < 14; i++) { const x = ((i * 53 + time * sp) % (W + 20)) - 10, y = MID + Math.sin(i * 7.3) * hh * 0.8; c.fillRect(x, y, 3 + (i % 3), 1); }
  c.restore();
}

// ───────────────────────────── puentes ─────────────────────────────

/** Puente: tablero con tablones, barandas de neón, pilares en las esquinas y una flecha tenue en cada sentido. */
function paintBridge(c: CanvasRenderingContext2D, th: Theme, x: number, w: number) {
  const y0 = RIVER.y0 - 6, y1 = RIVER.y1 + 6, x0 = x - w / 2, x1 = x + w / 2, h = y1 - y0;
  // sombra sobre el agua
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x0 + 2, y0 + 4, w, h);
  // tablero
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, '#10183f'); g.addColorStop(0.5, '#1b2763'); g.addColorStop(1, '#10183f');
  c.fillStyle = g; c.fillRect(x0, y0, w, h);
  // tablones
  c.strokeStyle = 'rgba(160,185,255,0.22)'; c.lineWidth = 1; c.beginPath();
  for (let y = y0 + 3; y < y1; y += 4) { c.moveTo(x0 + 2, y); c.lineTo(x1 - 2, y); }
  c.stroke();
  // barandas de neón
  for (const bx of [x0, x1]) glowLite(c, th.accent, 1.6, () => { c.beginPath(); c.moveTo(bx, y0 - 2); c.lineTo(bx, y1 + 2); });
  // línea central punteada y flechas de doble sentido
  c.save(); c.setLineDash([3, 4]); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.moveTo(x, y0 + 2); c.lineTo(x, y1 - 2); c.stroke(); c.restore();
  c.strokeStyle = th.accent2; c.globalAlpha = 0.55; c.lineWidth = 1.3; c.beginPath();
  const ay = (y0 + y1) / 2;
  for (const d of [-1, 1]) { const ax = x + d * w * 0.25; c.moveTo(ax - 3, ay - 3 * d + 0); c.lineTo(ax, ay - 7 * d * 0); }
  c.moveTo(x - w * 0.25, y0 + 6); c.lineTo(x - w * 0.25, y1 - 6); c.moveTo(x - w * 0.25 - 3, y0 + 10); c.lineTo(x - w * 0.25, y0 + 6); c.lineTo(x - w * 0.25 + 3, y0 + 10);
  c.moveTo(x + w * 0.25, y0 + 6); c.lineTo(x + w * 0.25, y1 - 6); c.moveTo(x + w * 0.25 - 3, y1 - 10); c.lineTo(x + w * 0.25, y1 - 6); c.lineTo(x + w * 0.25 + 3, y1 - 10);
  c.stroke(); c.globalAlpha = 1;
  // pilares en las cuatro esquinas (rombos)
  for (const bx of [x0, x1]) for (const by of [y0, y1]) {
    glow(c, th.accent, 1.1, () => { c.beginPath(); c.moveTo(bx, by - 5); c.lineTo(bx + 4.5, by); c.lineTo(bx, by + 5); c.lineTo(bx - 4.5, by); c.closePath(); }, '#0a1030');
  }
}

// ───────────────────────────── bordes ─────────────────────────────

function borders(c: CanvasRenderingContext2D, th: Theme) {
  const lay = (fn: (x: number, side: number) => void) => { fn(11, -1); fn(W - 11, 1); };
  c.save(); c.lineWidth = 1.1;
  switch (th.deco) {
    case 'regla': {
      // regla con marcas cada 10 y números cada 50
      c.strokeStyle = rgba(th.line, 0.55); c.fillStyle = rgba(th.line, 0.8); c.font = '7px system-ui, sans-serif'; c.textAlign = 'center';
      c.beginPath();
      for (let y = 6; y < H; y += 10) { const big = (Math.round(y - MID) % 50) === 0; lay((x, s) => { c.moveTo(x - s * 11, y); c.lineTo(x - s * 11 + s * (big ? 8 : 4), y); }); }
      c.stroke();
      for (let y = MID - 200; y <= MID + 200; y += 50) { if (y === MID) continue; lay((x) => { c.fillText(String(Math.round((MID - y) / 50)).replace('-', '−'), x, y + 2.5); }); }
      break;
    }
    case 'focos': {
      // pequeñas elipses con sus focos, apiladas en los costados
      for (let y = 30; y < H; y += 58) {
        if (Math.abs(y - MID) < 28) continue;
        lay((x) => {
          c.strokeStyle = rgba(th.line, 0.55); c.beginPath(); c.ellipse(x, y, 7, 15, 0, 0, TAU); c.stroke();
          c.fillStyle = th.accent; c.globalAlpha = 0.7; c.beginPath(); c.arc(x, y - 8, 1.4, 0, TAU); c.arc(x, y + 8, 1.4, 0, TAU); c.fill(); c.globalAlpha = 1;
        });
      }
      break;
    }
    case 'pulsos': {
      // ondas verticales con el valor de π en las crestas
      c.strokeStyle = rgba(th.line, 0.6);
      lay((x, s) => { c.beginPath(); for (let y = 4; y <= H - 4; y += 4) { const xx = x + Math.sin(y / 11) * 5 * s * -1 * -1; y === 4 ? c.moveTo(xx, y) : c.lineTo(xx, y); } c.stroke(); });
      c.fillStyle = rgba(th.line, 0.85); c.font = 'italic 8px Georgia, serif'; c.textAlign = 'center';
      for (let k = 1; k <= 7; k++) { const y = MID + (k - 4) * 56 + (k > 4 ? 12 : -4); if (Math.abs(y - MID) < 24) continue; lay((x) => c.fillText(k === 2 || k === 6 ? '2π' : 'π', x, y)); }
      break;
    }
    case 'decadas': {
      // escala logarítmica: marcas apretadas hacia el río con etiquetas 1, 10, 100
      c.strokeStyle = rgba(th.line, 0.6); c.fillStyle = rgba(th.line, 0.9); c.font = '7px system-ui, sans-serif'; c.textAlign = 'center';
      c.beginPath();
      for (const sgn of [-1, 1]) for (let dec = 0; dec < 3; dec++) for (let k = 1; k < 10; k++) {
        const y = MID + sgn * ((dec + Math.log10(k)) * 78 + 14); if (y < 4 || y > H - 4) continue;
        lay((x, s) => { c.moveTo(x - s * 11, y); c.lineTo(x - s * 11 + s * (k === 1 ? 9 : 4), y); });
      }
      c.stroke();
      for (const sgn of [-1, 1]) for (let dec = 0; dec < 3; dec++) { const y = MID + sgn * (dec * 78 + 14); if (y < 8 || y > H - 8) continue; lay((x) => c.fillText(['1', '10', '100'][dec], x, y - 3)); }
      break;
    }
    case 'lemniscatas': {
      // símbolos ∞ y pequeñas espirales en cada borde
      for (let y = 34; y < H; y += 60) {
        if (Math.abs(y - MID) < 28) continue;
        lay((x) => {
          c.strokeStyle = rgba(th.line, 0.6); c.beginPath();
          for (let i = 0; i <= 24; i++) { const t = (i / 24) * TAU, d = 1 + Math.sin(t) ** 2; const xx = x + (Math.cos(t) / d) * 8, yy = y + (Math.sin(t) * Math.cos(t) / d) * 8; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
          c.closePath(); c.stroke();
        });
      }
      break;
    }
  }
  c.restore();
  // marco fino de neón alrededor de la arena
  c.save(); c.strokeStyle = th.accent; c.globalAlpha = 0.28; c.lineWidth = 1.5; c.strokeRect(1, 1, W - 2, H - 2); c.restore();
  void crownPath;
}
