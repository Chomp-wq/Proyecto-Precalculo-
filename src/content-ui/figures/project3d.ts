/* Proyección 3D sencilla para SpaceView. Funciones puras. */

export interface Cam {
  /** Giro alrededor del eje z (rad). */
  yaw: number;
  /** Elevación de la cámara (rad): 0 = a ras del piso, π/2 = desde arriba. */
  pitch: number;
}

export const DEFAULT_CAM: Cam = { yaw: -2.35, pitch: 0.5 };
export const PITCH_MIN = -0.15;
export const PITCH_MAX = 1.5;

export interface Box {
  x: [number, number];
  y: [number, number];
  z: [number, number];
}

export interface P2 {
  sx: number;
  sy: number;
  /** Mayor = más lejos de la cámara. */
  depth: number;
}

export type Projector = (x: number, y: number, z: number) => P2;

/** Altura relativa de la caja respecto a su ancho (para que no se vea demasiado alta). */
const Z_SCALE = 0.85;

/** Normaliza (x, y, z) del dominio al cubo [-1, 1]³ (z comprimido por Z_SCALE). */
export function normalize(box: Box, x: number, y: number, z: number): [number, number, number] {
  const u = (2 * (x - box.x[0])) / (box.x[1] - box.x[0]) - 1;
  const v = (2 * (y - box.y[0])) / (box.y[1] - box.y[0]) - 1;
  const w = ((2 * (z - box.z[0])) / (box.z[1] - box.z[0]) - 1) * Z_SCALE;
  return [u, v, w];
}

/** Gira un punto normalizado y lo envía al plano de la pantalla (y hacia abajo). */
export function projectNormalized(u: number, v: number, w: number, cam: Cam, scale: number, cx: number, cy: number): P2 {
  const cyaw = Math.cos(cam.yaw);
  const syaw = Math.sin(cam.yaw);
  const xr = u * cyaw - v * syaw;
  const yr = u * syaw + v * cyaw;
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const up = w * cp + yr * sp;
  const depth = yr * cp - w * sp;
  return { sx: cx + xr * scale, sy: cy - up * scale, depth };
}

/** Proyector para una caja y un lienzo W×H (la caja ocupa ~ 78 % del lado menor). */
export function makeProjector(box: Box, cam: Cam, W: number, H: number): Projector {
  const scale = (Math.min(W, H) * 0.5) / 1.62;
  const cx = W / 2;
  const cy = H / 2 + H * 0.02;
  return (x, y, z) => {
    const [u, v, w] = normalize(box, x, y, z);
    return projectNormalized(u, v, w, cam, scale, cx, cy);
  };
}

export interface Quad {
  pts: [P2, P2, P2, P2];
  depth: number;
  /** Altura media relativa 0–1. */
  t: number;
  /** Factor de sombreado por la inclinación. */
  shade: number;
}

/** Malla n×n de z = f(x, y), ordenada de atrás hacia adelante. Omite celdas con valores no finitos. */
export function surfaceQuads(f: (x: number, y: number) => number, box: Box, n: number, proj: Projector): Quad[] {
  const [z0, z1] = box.z;
  const zr = z1 - z0 || 1;
  const m = n + 1;
  const zs = new Float64Array(m * m);
  const ps: P2[] = new Array(m * m);
  for (let j = 0; j < m; j++) {
    const y = box.y[0] + ((box.y[1] - box.y[0]) * j) / n;
    for (let i = 0; i < m; i++) {
      const x = box.x[0] + ((box.x[1] - box.x[0]) * i) / n;
      let z = NaN;
      try {
        z = f(x, y);
      } catch {
        /* NaN */
      }
      zs[j * m + i] = z;
      if (Number.isFinite(z)) ps[j * m + i] = proj(x, y, Math.max(z0, Math.min(z1, z)));
    }
  }
  const dxn = 2 / n; // paso normalizado en x e y
  const quads: Quad[] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * m + i;
      const b = a + 1;
      const c = a + m + 1;
      const d = a + m;
      const za = zs[a];
      const zb = zs[b];
      const zc = zs[c];
      const zd = zs[d];
      if (!(Number.isFinite(za) && Number.isFinite(zb) && Number.isFinite(zc) && Number.isFinite(zd))) continue;
      if (Math.max(za, zb, zc, zd) < z0 || Math.min(za, zb, zc, zd) > z1) continue;
      const zm = (za + zb + zc + zd) / 4;
      const t = Math.max(0, Math.min(1, (zm - z0) / zr));
      // normal aproximada en el cubo normalizado
      const k = (2 * Z_SCALE) / zr;
      const fx = ((zb + zc - za - zd) / 2) * k / dxn;
      const fy = ((zd + zc - za - zb) / 2) * k / dxn;
      const inv = 1 / Math.hypot(fx, fy, 1);
      const shade = 0.72 + 0.4 * Math.max(0, (-0.35 * -fx + -0.45 * -fy + 0.82) * inv);
      const pts: [P2, P2, P2, P2] = [ps[a], ps[b], ps[c], ps[d]];
      quads.push({ pts, depth: (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) / 4, t, shade });
    }
  }
  quads.sort((p, q) => q.depth - p.depth);
  return quads;
}

/** Las 12 aristas de la caja como pares de esquinas (índices 0–7: bit0 = x, bit1 = y, bit2 = z). */
export const BOX_EDGES: [number, number][] = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

export function corner(box: Box, idx: number): [number, number, number] {
  return [box.x[idx & 1 ? 1 : 0], box.y[idx & 2 ? 1 : 0], box.z[idx & 4 ? 1 : 0]];
}

/** Color #rgb / #rrggbb / rgb(...) → [r, g, b]; null si no se entiende. */
export function parseColor(s: string): [number, number, number] | null {
  const t = s.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(t);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16)) as [number, number, number];
  m = /^#([0-9a-f]{6})$/i.exec(t);
  if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
  const r = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(t);
  return r ? [Number(r[1]), Number(r[2]), Number(r[3])] : null;
}
