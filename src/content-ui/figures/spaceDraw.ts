/* Dibujo en canvas 2D de una escena 3D (SpaceView). */
import type { ColorName, SpaceSpec } from '@/core/types';
import { BOX_EDGES, corner, makeProjector, parseColor, surfaceQuads, type Box, type Cam, type P2 } from './project3d';

export interface SpaceModel {
  box: Box;
  surfaces: { f: (x: number, y: number) => number; color?: ColorName }[];
  curves: { pts: [number, number, number][]; color?: ColorName }[];
  /** Vista inicial elegida para esta escena. */
  cam: Cam;
}

type RGB = [number, number, number];

function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
const css = (c: RGB, a = 1) => `rgba(${Math.round(Math.max(0, Math.min(255, c[0])))},${Math.round(Math.max(0, Math.min(255, c[1])))},${Math.round(Math.max(0, Math.min(255, c[2])))},${a})`;

const fmt = (v: number) => String(parseFloat(v.toFixed(2))).replace('-', '−');

export function drawSpace(canvas: HTMLCanvasElement, W: number, H: number, spec: SpaceSpec, model: SpaceModel, cam: Cam): void {
  const dpr = Math.max(1, Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const cs = getComputedStyle(canvas);
  const v = (name: string, fb: RGB): RGB => parseColor(cs.getPropertyValue(name)) ?? fb;
  const bg = v('--surface', [255, 255, 255]);
  const ink = v('--text', [27, 27, 47]);
  const ink2 = v('--text-2', [91, 91, 118]);
  const colorOf = (n?: ColorName): RGB => v(`--c-${n ?? 'azul'}`, [29, 78, 216]);

  const { box } = model;
  const proj = makeProjector(box, cam, W, H);
  const line = (a: P2, b: P2) => {
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  };

  // piso con cuadrícula tenue
  ctx.lineWidth = 1;
  ctx.strokeStyle = css(ink2, 0.22);
  const G = 6;
  for (let k = 0; k <= G; k++) {
    const t = k / G;
    const x = box.x[0] + t * (box.x[1] - box.x[0]);
    const y = box.y[0] + t * (box.y[1] - box.y[0]);
    line(proj(x, box.y[0], box.z[0]), proj(x, box.y[1], box.z[0]));
    line(proj(box.x[0], y, box.z[0]), proj(box.x[1], y, box.z[0]));
  }
  // aristas de la caja (las lejanas más tenues)
  const center = proj((box.x[0] + box.x[1]) / 2, (box.y[0] + box.y[1]) / 2, (box.z[0] + box.z[1]) / 2);
  for (const [a, b] of BOX_EDGES) {
    const pa = proj(...corner(box, a));
    const pb = proj(...corner(box, b));
    const back = (pa.depth + pb.depth) / 2 > center.depth;
    ctx.strokeStyle = css(ink2, back ? 0.28 : 0.55);
    ctx.lineWidth = back ? 1 : 1.2;
    line(pa, pb);
  }

  // superficies, de atrás hacia adelante
  const mesh = css(ink, 0.2);
  const cells = model.surfaces
    .flatMap((sf) => {
      const base = colorOf(sf.color);
      const low = mix(bg, base, 0.32);
      return surfaceQuads(sf.f, box, 24, proj).map((q) => ({ q, base, low }));
    })
    .sort((p, q) => q.q.depth - p.q.depth); // todas juntas: así dos superficies que se cruzan se tapan bien
  ctx.lineJoin = 'round';
  for (const { q, base, low } of cells) {
    const c = mix(low, base, q.t);
    const k = q.shade;
    ctx.fillStyle = css([c[0] * k, c[1] * k, c[2] * k], 0.96);
    ctx.beginPath();
    q.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = mesh;
    ctx.stroke();
  }

  // ejes rotulados sobre las aristas más cercanas
  const mid = (a: P2, b: P2): P2 => ({ sx: (a.sx + b.sx) / 2, sy: (a.sy + b.sy) / 2, depth: (a.depth + b.depth) / 2 });
  const pick = (cands: [number, number][], by: (a: P2, b: P2) => number): [number, number] => {
    let best = cands[0];
    let bv = Infinity;
    for (const [a, b] of cands) {
      const val = by(proj(...corner(box, a)), proj(...corner(box, b)));
      if (val < bv) {
        bv = val;
        best = [a, b];
      }
    }
    return best;
  };
  const nearest = (a: P2, b: P2) => (a.depth + b.depth) / 2;
  const xe = pick([[0, 1], [2, 3]], nearest);
  const ye = pick([[0, 2], [1, 3]], nearest);
  const ze = pick([[0, 4], [1, 5], [2, 6], [3, 7]], (a, b) => (a.sx + b.sx) / 2);
  const axis: { e: [number, number]; name: string; k: number }[] = [
    { e: xe, name: 'x', k: 0 },
    { e: ye, name: 'y', k: 1 },
    { e: ze, name: 'z', k: 2 },
  ];
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Rótulos ya puestos: los números de ejes distintos que se encimarían (esquina compartida) se omiten.
  const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
  for (const ax of axis) {
    const ca = corner(box, ax.e[0]);
    const cb = corner(box, ax.e[1]);
    const pa = proj(...ca);
    const pb = proj(...cb);
    ctx.strokeStyle = css(ink2, 0.95);
    ctx.lineWidth = 1.8;
    line(pa, pb);
    const m = mid(pa, pb);
    let ox = m.sx - center.sx;
    let oy = m.sy - center.sy;
    const L = Math.hypot(ox, oy) || 1;
    ox /= L;
    oy /= L;
    for (const t of [0, 0.5, 1]) {
      const q: [number, number, number] = [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
      const p = proj(...q);
      const val = q[ax.k];
      ctx.strokeStyle = css(ink2, 0.95);
      ctx.lineWidth = 1.4;
      line(p, { sx: p.sx + ox * 4, sy: p.sy + oy * 4, depth: 0 });
      const lx = p.sx + ox * 15;
      const ly = p.sy + oy * 11;
      const txt = fmt(val);
      const hw = ctx.measureText(txt).width / 2 + 2;
      const box2 = { x0: lx - hw, x1: lx + hw, y0: ly - 7, y1: ly + 7 };
      if (placed.some((o) => box2.x0 < o.x1 && box2.x1 > o.x0 && box2.y0 < o.y1 && box2.y1 > o.y0)) continue;
      placed.push(box2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = css(bg, 0.9);
      ctx.strokeText(fmt(val), lx, ly);
      ctx.fillStyle = css(ink2);
      ctx.fillText(fmt(val), lx, ly);
    }
    ctx.font = 'italic 700 15px system-ui, sans-serif';
    const nx = m.sx + ox * 32;
    const ny = m.sy + oy * 24;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = css(bg, 0.9);
    ctx.strokeText(ax.name, nx, ny);
    ctx.fillStyle = css(ink);
    ctx.fillText(ax.name, nx, ny);
    ctx.font = '11px system-ui, sans-serif';
  }

  // curvas
  for (const c of model.curves) {
    if (c.pts.length < 2) continue;
    const col = colorOf(c.color);
    const path = () => {
      ctx.beginPath();
      c.pts.forEach(([x, y, z], i) => {
        const p = proj(x, y, z);
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
    };
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    path();
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = css(bg, 0.85);
    ctx.stroke();
    path();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = css(col);
    ctx.stroke();
  }

  // vectores
  for (const vec of spec.vectors ?? []) {
    const a = proj(...vec.from);
    const b = proj(...vec.to);
    const col = css(colorOf(vec.color));
    const len = Math.hypot(b.sx - a.sx, b.sy - a.sy);
    if (len < 1) continue;
    const ux = (b.sx - a.sx) / len;
    const uy = (b.sy - a.sy) / len;
    const hl = Math.min(12, len * 0.5);
    for (const [w, style] of [[5.5, css(bg, 0.85)], [2.6, col]] as [number, string][]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = style;
      line(a, { sx: b.sx - ux * hl * 0.7, sy: b.sy - uy * hl * 0.7, depth: 0 });
    }
    ctx.fillStyle = col;
    ctx.strokeStyle = css(bg, 0.85);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.sx, b.sy);
    ctx.lineTo(b.sx - ux * hl - uy * hl * 0.45, b.sy - uy * hl + ux * hl * 0.45);
    ctx.lineTo(b.sx - ux * hl + uy * hl * 0.45, b.sy - uy * hl - ux * hl * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // puntos
  for (const pt of spec.points ?? []) {
    const p = proj(...pt.at);
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 5, 0, Math.PI * 2);
    ctx.fillStyle = css(colorOf(pt.color));
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = css(bg);
    ctx.stroke();
  }
}
