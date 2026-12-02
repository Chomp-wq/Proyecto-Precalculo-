/* Colocación de rótulos (KaTeX en HTML): candidatos + costo, sin encimar curvas, puntos, ejes ni marcas. */

export interface PlacedLabel {
  id: string;
  latex: string;
  cx: number;
  cy: number;
  color?: string;
  /** Rectángulo ocupado (px). */
  box: BoxRect;
}

export interface BoxRect {
  l: number;
  t: number;
  r: number;
  b: number;
}

/** Posición candidata: el rótulo se coloca junto a (ax, ay) en la dirección (ux, uy). (0,0) = centrado. */
export interface Cand {
  ax: number;
  ay: number;
  ux: number;
  uy: number;
  gap: number;
  /** Costo previo (preferencias). */
  bias?: number;
}

export interface LabelReq {
  id: string;
  latex: string;
  color?: string;
  cands: Cand[];
  /** Se coloca siempre (se recorta hacia dentro del lienzo) en vez de descartarse fuera. */
  clamp?: boolean;
  /** Menor = se coloca antes. */
  order?: number;
}

export interface Obstacles {
  /** Puntos de curvas (densos): penalizan cada punto dentro del rótulo. */
  pts?: [number, number][];
  /** Rectángulos con peso (puntos, ejes, números de marcas). */
  boxes?: (BoxRect & { wt: number })[];
}

const FN = /\\(?:sin|cos|tan|cot|sec|csc|ln|log|lim|sen|exp)\b/g;

/** Tamaño aproximado (px) de un rótulo KaTeX de 15 px, sin medir el DOM. */
export function estimateTexSize(latex: string): { w: number; h: number } {
  const tall = /\\d?frac|\\sum|\\int|\\binom|\\lim|\\vec/.test(latex);
  let s = latex.replace(FN, 'xxx');
  s = s.replace(/\\(?:text|mathrm|operatorname)\s*\{([^}]*)\}/g, '$1');
  s = s.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}^_\s]/g, '');
  const n = Math.max(1, s.length);
  return { w: Math.round(n * 8.2 + 8), h: tall ? 38 : 22 };
}

export const DIRS: [number, number][] = [
  [1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0],
];
export const SIDES4: [number, number][] = [[0, -1], [0, 1], [1, 0], [-1, 0]];

/** Normaliza una dirección para que su mayor componente valga ±1. */
export function squareDir(ux: number, uy: number): [number, number] {
  const m = Math.max(Math.abs(ux), Math.abs(uy));
  return m < 1e-9 ? [0, 0] : [ux / m, uy / m];
}

/** Candidatos alrededor de un punto: 8 direcciones a 2 distancias. */
export function pointCands(ax: number, ay: number, first?: [number, number][]): Cand[] {
  const out: Cand[] = [];
  const dirs = first && first.length ? [...first, ...DIRS.filter((d) => !first.some((f) => f[0] === d[0] && f[1] === d[1]))] : DIRS;
  for (const gap of [6, 14]) {
    dirs.forEach((d, i) => out.push({ ax, ay, ux: d[0], uy: d[1], gap, bias: i * 0.02 + (gap > 6 ? 0.5 : 0) }));
  }
  return out;
}

/** Densifica una polilínea para usarla como obstáculo (un punto cada ~`step` px). */
export function densify(poly: [number, number][], step = 4, out: [number, number][] = []): [number, number][] {
  for (let i = 0; i + 1 < poly.length; i++) {
    const [a, b] = poly[i];
    const [c, d] = poly[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / step));
    for (let k = 0; k < n; k++) out.push([a + ((c - a) * k) / n, b + ((d - b) * k) / n]);
  }
  if (poly.length) out.push(poly[poly.length - 1]);
  return out;
}

/** Candidatos a lo largo de una polilínea (varias posiciones × arriba/abajo/izquierda/derecha y diagonales). */
export function alongCands(poly: [number, number][], sides: [number, number][] = [...SIDES4, ...DIRS.slice(0, 4)], prefFrac = 0.8, gap = 5): Cand[] {
  const out: Cand[] = [];
  if (poly.length < 2) return out;
  const n = 14;
  for (let k = 0; k < n; k++) {
    const f = 0.04 + (0.92 * k) / (n - 1);
    const p = poly[Math.min(poly.length - 1, Math.floor(f * (poly.length - 1)))];
    sides.forEach((d, i) => out.push({ ax: p[0], ay: p[1], ux: d[0], uy: d[1], gap, bias: Math.abs(f - prefFrac) * 3 + i * 0.02 }));
  }
  return out;
}

function overlapArea(a: BoxRect, b: BoxRect): number {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Índice espacial sencillo (celdas de 16 px) para contar puntos dentro de un rectángulo. */
class PointIndex {
  private cells = new Map<number, [number, number][]>();
  constructor(pts: [number, number][]) {
    for (const p of pts) {
      const k = this.key(Math.floor(p[0] / 16), Math.floor(p[1] / 16));
      const l = this.cells.get(k);
      if (l) l.push(p);
      else this.cells.set(k, [p]);
    }
  }
  private key(i: number, j: number) {
    return (i + 2000) * 5000 + (j + 2000);
  }
  count(r: BoxRect): number {
    let n = 0;
    for (let i = Math.floor(r.l / 16); i <= Math.floor(r.r / 16); i++) {
      for (let j = Math.floor(r.t / 16); j <= Math.floor(r.b / 16); j++) {
        const l = this.cells.get(this.key(i, j));
        if (!l) continue;
        for (const p of l) if (p[0] >= r.l && p[0] <= r.r && p[1] >= r.t && p[1] <= r.b) n++;
      }
    }
    return n;
  }
}

/** Costo de un rectángulo candidato (sin contar su posición relativa al ancla). */
export function rectCost(rect: BoxRect, idx: PointIndex | null, boxes: (BoxRect & { wt: number })[], placed: BoxRect[]): number {
  let c = idx ? idx.count(rect) * 30 : 0;
  for (const b of boxes) c += overlapArea(rect, b) * b.wt;
  for (const p of placed) c += overlapArea(rect, p) * 8;
  return c;
}

const PADX = 3;
const PADY = 2;

/**
 * Coloca los rótulos por orden de prioridad, eligiendo para cada uno el candidato de menor costo.
 * Un candidato que se sale del lienzo se descarta (salvo `clamp`, que se recorta hacia dentro).
 */
export function placeLabels(reqs: LabelReq[], W: number, H: number, obs: Obstacles = {}): PlacedLabel[] {
  const idx = obs.pts && obs.pts.length ? new PointIndex(obs.pts) : null;
  const boxes = obs.boxes ?? [];
  const placed: BoxRect[] = [];
  const results = new Map<string, PlacedLabel>();
  const sorted = reqs.map((q, i) => ({ q, i })).sort((a, b) => (a.q.order ?? 5) - (b.q.order ?? 5) || a.i - b.i);
  for (const { q } of sorted) {
    const { w, h } = estimateTexSize(q.latex);
    const hw = w / 2 + PADX;
    const hh = h / 2 + PADY;
    let best: { cx: number; cy: number; cost: number } | null = null;
    for (const c of q.cands) {
      let cx = c.ax + c.ux * (w / 2 + c.gap);
      let cy = c.ay + c.uy * (h / 2 + c.gap);
      let cost = (c.bias ?? 0) + c.gap * 0.05;
      const mx = Math.max(2 + hw, Math.min(W - 2 - hw, cx));
      const my = Math.max(2 + hh, Math.min(H - 2 - hh, cy));
      if (mx !== cx || my !== cy) {
        if (!q.clamp) continue; // prohibido salirse del lienzo
        cost += Math.hypot(mx - cx, my - cy) * 0.5;
      }
      cx = mx;
      cy = my;
      cost += rectCost({ l: cx - hw, r: cx + hw, t: cy - hh, b: cy + hh }, idx, boxes, placed);
      if (!best || cost < best.cost) best = { cx, cy, cost };
    }
    if (!best) {
      const c = q.cands[0];
      if (!c) continue;
      best = {
        cx: Math.max(2 + hw, Math.min(W - 2 - hw, c.ax + c.ux * (w / 2 + c.gap))),
        cy: Math.max(2 + hh, Math.min(H - 2 - hh, c.ay + c.uy * (h / 2 + c.gap))),
        cost: 0,
      };
    }
    const box = { l: best.cx - hw, r: best.cx + hw, t: best.cy - hh, b: best.cy + hh };
    placed.push(box);
    results.set(q.id, { id: q.id, latex: q.latex, cx: Math.round(best.cx * 10) / 10, cy: Math.round(best.cy * 10) / 10, color: q.color, box });
  }
  return reqs.map((q) => results.get(q.id)).filter((x): x is PlacedLabel => !!x);
}

/** Petición simple: ancla + direcciones preferidas (para la recta numérica y el espacio 3D). */
export interface SimpleReq {
  id: string;
  latex: string;
  ax: number;
  ay: number;
  prefs?: [number, number][];
  color?: string;
  gap?: number;
}

export function placeSimple(reqs: SimpleReq[], W: number, H: number, obs: Obstacles = {}): PlacedLabel[] {
  return placeLabels(
    reqs.map((q) => ({
      id: q.id,
      latex: q.latex,
      color: q.color,
      cands: (q.prefs && q.prefs.length ? q.prefs : DIRS).map((d, i) => ({ ax: q.ax, ay: q.ay, ux: d[0], uy: d[1], gap: q.gap ?? 7, bias: i * 0.02 })).concat(
        q.prefs && q.prefs.length ? DIRS.map((d, i) => ({ ax: q.ax, ay: q.ay, ux: d[0], uy: d[1], gap: q.gap ?? 7, bias: 1 + i * 0.02 })) : [],
      ),
      clamp: true,
    })),
    W,
    H,
    obs,
  );
}
