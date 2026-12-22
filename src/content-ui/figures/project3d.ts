/* Proyección 3D sencilla para SpaceView. Funciones puras. */

export interface Cam {
  /** Giro alrededor del eje z (rad). */
  yaw: number;
  /** Elevación de la cámara (rad): 0 = a ras del piso, π/2 = desde arriba. */
  pitch: number;
}

/** Fuera de la diagonal a propósito: a 45° los puntos con x = y quedan escondidos uno tras otro. */
export const DEFAULT_CAM: Cam = { yaw: -2, pitch: 0.5 };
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
  const scale = (Math.min(W, H) * 0.5) / 1.8;
  const cx = W / 2;
  const cy = H / 2 + H * 0.02;
  return (x, y, z) => {
    const [u, v, w] = normalize(box, x, y, z);
    return projectNormalized(u, v, w, cam, scale, cx, cy);
  };
}

export interface Quad {
  /** Polígono ya proyectado (3 a 8 vértices: una celda recortada puede perder o ganar esquinas). */
  pts: P2[];
  depth: number;
  /** Altura media relativa 0–1. */
  t: number;
  /** Factor de sombreado por la inclinación. */
  shade: number;
}

type P3 = [number, number, number];

/** Recorta un polígono con el plano z = c (`keep` = 1 conserva lo de arriba; −1, lo de abajo). */
function clipZ(poly: P3[], c: number, keep: 1 | -1): P3[] {
  const out: P3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const inP = (p[2] - c) * keep >= 0;
    const inQ = (q[2] - c) * keep >= 0;
    if (inP) out.push(p);
    if (inP !== inQ) {
      const t = (c - p[2]) / (q[2] - p[2]);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, c]);
    }
  }
  return out;
}

/**
 * Malla n×n de z = f(x, y), ordenada de atrás hacia adelante. Las celdas del borde se recortan: contra el techo y el
 * piso de la caja, y donde la función deja de existir (la orilla de √(4 − x² − y²) sale redonda, no dentada).
 */
export function surfaceQuads(f: (x: number, y: number) => number, box: Box, n: number, proj: Projector): Quad[] {
  const [z0, z1] = box.z;
  const zr = z1 - z0 || 1;
  const m = n + 1;
  const at = (x: number, y: number): number => {
    try {
      return f(x, y);
    } catch {
      return NaN;
    }
  };
  const xs = Array.from({ length: m }, (_, i) => box.x[0] + ((box.x[1] - box.x[0]) * i) / n);
  const ys = Array.from({ length: m }, (_, j) => box.y[0] + ((box.y[1] - box.y[0]) * j) / n);
  const zs = new Float64Array(m * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) zs[j * m + i] = at(xs[i]!, ys[j]!);
  /** Último punto con valor al ir de `a` (existe) hacia `b` (no existe). */
  const edge = (a: P3, b: P3): P3 => {
    let lo = a;
    let hi = b;
    for (let k = 0; k < 14; k++) {
      const x = (lo[0] + hi[0]) / 2;
      const y = (lo[1] + hi[1]) / 2;
      const p: P3 = [x, y, at(x, y)];
      if (Number.isFinite(p[2])) lo = p;
      else hi = p;
    }
    return lo;
  };
  const wx = 2 / (box.x[1] - box.x[0]);
  const wy = 2 / (box.y[1] - box.y[0]);
  const wz = (2 * Z_SCALE) / zr;
  const quads: Quad[] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const cell: P3[] = [
        [xs[i]!, ys[j]!, zs[j * m + i]!],
        [xs[i + 1]!, ys[j]!, zs[j * m + i + 1]!],
        [xs[i + 1]!, ys[j + 1]!, zs[(j + 1) * m + i + 1]!],
        [xs[i]!, ys[j + 1]!, zs[(j + 1) * m + i]!],
      ];
      let poly = cell;
      const alive = cell.filter((p) => Number.isFinite(p[2])).length;
      if (alive === 0) continue;
      if (alive < 4) {
        poly = [];
        for (let k = 0; k < 4; k++) {
          const p = cell[k]!;
          const q = cell[(k + 1) % 4]!;
          const okP = Number.isFinite(p[2]);
          const okQ = Number.isFinite(q[2]);
          if (okP) poly.push(p);
          if (okP && !okQ) poly.push(edge(p, q));
          else if (!okP && okQ) poly.push(edge(q, p));
        }
      }
      if (poly.some((p) => p[2] < z0)) poly = clipZ(poly, z0, 1);
      if (poly.some((p) => p[2] > z1)) poly = clipZ(poly, z1, -1);
      if (poly.length < 3) continue;
      // normal en el cubo normalizado (método de Newell: sirve para cualquier polígono)
      let nx = 0;
      let ny = 0;
      let nz = 0;
      let zm = 0;
      poly.forEach((p, k) => {
        const q = poly[(k + 1) % poly.length]!;
        nx += (p[1] - q[1]) * wy * (p[2] + q[2]) * wz;
        ny += (p[2] - q[2]) * wz * (p[0] + q[0]) * wx;
        nz += (p[0] - q[0]) * wx * (p[1] + q[1]) * wy;
        zm += p[2] / poly.length;
      });
      const len = Math.hypot(nx, ny, nz) || 1;
      const shade = 0.72 + 0.4 * Math.max(0, (-0.35 * nx - 0.45 * ny + 0.82 * nz) / len);
      const pts = poly.map((p) => proj(p[0], p[1], p[2]));
      const depth = pts.reduce((acc, p) => acc + p.depth, 0) / pts.length;
      quads.push({ pts, depth, t: Math.max(0, Math.min(1, (zm - z0) / zr)), shade });
    }
  }
  quads.sort((p, q) => q.depth - p.depth);
  return quads;
}

/** Lo que se dibuja, para elegir desde dónde mirarlo. */
export interface Subject {
  surfaces: ((x: number, y: number) => number)[];
  /** Curvas y flechas como listas de puntos. */
  lines: P3[][];
}

/** Qué tan bien se ve la escena desde `cam`: 1 = de frente, 0 = algo queda de canto o apunta a la cámara. */
export function viewScore(box: Box, subject: Subject, cam: Cam): number {
  const proj: Projector = (x, y, z) => projectNormalized(...normalize(box, x, y, z), cam, 1, 0, 0);
  let worst = 1;
  for (const f of subject.surfaces) {
    let seen = 0;
    let total = 0;
    const N = 8;
    const px = (i: number): number => box.x[0] + ((box.x[1] - box.x[0]) * i) / N;
    const py = (j: number): number => box.y[0] + ((box.y[1] - box.y[0]) * j) / N;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const o = [f(px(i), py(j)), f(px(i + 1), py(j)), f(px(i), py(j + 1))];
        if (!o.every((z) => Number.isFinite(z) && z >= box.z[0] && z <= box.z[1])) continue;
        const a = normalize(box, px(i), py(j), o[0]!);
        const b = normalize(box, px(i + 1), py(j), o[1]!);
        const c = normalize(box, px(i), py(j + 1), o[2]!);
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
        const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
        total += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
        const pa = projectNormalized(...a, cam, 1, 0, 0);
        const pb = projectNormalized(...b, cam, 1, 0, 0);
        const pc = projectNormalized(...c, cam, 1, 0, 0);
        seen += Math.abs((pb.sx - pa.sx) * (pc.sy - pa.sy) - (pc.sx - pa.sx) * (pb.sy - pa.sy));
      }
    }
    if (total > 0) worst = Math.min(worst, (2 * seen) / total);
  }
  for (const pts of subject.lines) {
    let seen = 0;
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = normalize(box, ...pts[i - 1]!);
      const b = normalize(box, ...pts[i]!);
      total += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const pa = proj(...pts[i - 1]!);
      const pb = proj(...pts[i]!);
      seen += Math.hypot(pb.sx - pa.sx, pb.sy - pa.sy);
    }
    if (total > 0) worst = Math.min(worst, seen / total);
    // Una curva plana vista de canto parece recta: se mide también el área que barre alrededor de su centro.
    if (pts.length < 3) continue;
    const g: P3 = [0, 1, 2].map((k) => pts.reduce((acc, p) => acc + p[k]!, 0) / pts.length) as P3;
    const c = normalize(box, ...g);
    const pc = proj(...g);
    let area = 0;
    let flat = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = normalize(box, ...pts[i - 1]!);
      const b = normalize(box, ...pts[i]!);
      const u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]] as const;
      const v = [b[0] - c[0], b[1] - c[1], b[2] - c[2]] as const;
      area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
      const pa = proj(...pts[i - 1]!);
      const pb = proj(...pts[i]!);
      flat += Math.abs((pa.sx - pc.sx) * (pb.sy - pc.sy) - (pb.sx - pc.sx) * (pa.sy - pc.sy));
    }
    if (area > 0.02 * total * total) worst = Math.min(worst, flat / area);
  }
  return worst;
}

/** Vista inicial: la de siempre si todo se distingue; si algo queda de canto, la mejor de unas cuantas parecidas. */
export function pickCam(box: Box, subject: Subject): Cam {
  if (viewScore(box, subject, DEFAULT_CAM) >= 0.45) return DEFAULT_CAM;
  let best = DEFAULT_CAM;
  let bestScore = -1;
  for (const pitch of [DEFAULT_CAM.pitch, 0.75, 0.3]) {
    for (const yaw of [DEFAULT_CAM.yaw, -2.7, -1.25, -3.6, -0.55]) {
      const score = viewScore(box, subject, { yaw, pitch });
      if (score > bestScore + 0.05) {
        bestScore = score;
        best = { yaw, pitch };
      }
    }
  }
  return best;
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
