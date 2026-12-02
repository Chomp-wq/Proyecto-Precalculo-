/* Colocación de rótulos (KaTeX en HTML) sin que se encimen ni se salgan del lienzo. */

export interface LabelReq {
  id: string;
  latex: string;
  /** Punto de anclaje (píxeles). */
  ax: number;
  ay: number;
  /** Direcciones preferidas; (0,0) centra el rótulo en el ancla. */
  prefs?: [number, number][];
  color?: string;
  gap?: number;
}

export interface PlacedLabel {
  id: string;
  latex: string;
  cx: number;
  cy: number;
  color?: string;
}

export interface BoxRect {
  l: number;
  t: number;
  r: number;
  b: number;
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

function overlap(a: BoxRect, b: BoxRect, pad = 2): number {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l) + pad;
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t) + pad;
  return w > 0 && h > 0 ? w * h : 0;
}

/** Normaliza una dirección para que su mayor componente valga ±1. */
export function squareDir(ux: number, uy: number): [number, number] {
  const m = Math.max(Math.abs(ux), Math.abs(uy));
  return m < 1e-9 ? [0, 0] : [ux / m, uy / m];
}

export function placeLabels(reqs: LabelReq[], W: number, H: number, obstacles: BoxRect[] = []): PlacedLabel[] {
  const placed: BoxRect[] = [];
  const out: PlacedLabel[] = [];
  for (const q of reqs) {
    const { w, h } = estimateTexSize(q.latex);
    const gap = q.gap ?? 7;
    const prefs = q.prefs && q.prefs.length ? q.prefs : DIRS;
    const all: [number, number][] = [...prefs, ...DIRS.filter((d) => !prefs.some((p) => p[0] === d[0] && p[1] === d[1]))];
    let best: { cx: number; cy: number; cost: number } | null = null;
    for (let i = 0; i < all.length; i++) {
      const [ux, uy] = all[i];
      let cx = q.ax + ux * (w / 2 + gap);
      let cy = q.ay + uy * (h / 2 + gap);
      let cost = i * 0.01;
      // fuera del lienzo: se ajusta y se penaliza
      const mx = Math.max(2 + w / 2, Math.min(W - 2 - w / 2, cx));
      const my = Math.max(2 + h / 2, Math.min(H - 2 - h / 2, cy));
      if (mx !== cx || my !== cy) cost += 2 + Math.hypot(mx - cx, my - cy);
      cx = mx;
      cy = my;
      const box = { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 };
      for (const p of placed) cost += overlap(box, p) * 4;
      for (const o of obstacles) cost += overlap(box, o, 0);
      if (!best || cost < best.cost) best = { cx, cy, cost };
      if (cost < 0.1) break;
    }
    const b = best!;
    placed.push({ l: b.cx - w / 2, r: b.cx + w / 2, t: b.cy - h / 2, b: b.cy + h / 2 });
    out.push({ id: q.id, latex: q.latex, cx: Math.round(b.cx * 10) / 10, cy: Math.round(b.cy * 10) / 10, color: q.color });
  }
  return out;
}
