/* Marching squares con interpolación lineal y encadenado de segmentos. Funciones puras. */
import type { Pt } from './sampling';

export interface Grid {
  nx: number; // número de nodos en x
  ny: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Valores por filas: v[j * nx + i] en (x0 + i·dx, y0 + j·dy). */
  v: Float64Array;
}

export function makeGrid(f: (x: number, y: number) => number, x0: number, x1: number, y0: number, y1: number, nx: number, ny: number): Grid {
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const y = y0 + ((y1 - y0) * j) / (ny - 1);
    for (let i = 0; i < nx; i++) {
      const x = x0 + ((x1 - x0) * i) / (nx - 1);
      let val = NaN;
      try {
        val = f(x, y);
      } catch {
        /* NaN */
      }
      v[j * nx + i] = val;
    }
  }
  return { nx, ny, x0, x1, y0, y1, v };
}

interface Seg {
  a: string;
  b: string;
  pa: Pt;
  pb: Pt;
}

/** Segmentos de la curva de nivel `level` (cada extremo con una clave de arista). */
export function marchingSegments(g: Grid, level: number): Seg[] {
  const { nx, ny, v } = g;
  const dx = (g.x1 - g.x0) / (nx - 1);
  const dy = (g.y1 - g.y0) / (ny - 1);
  const segs: Seg[] = [];
  const val = (i: number, j: number) => v[j * nx + i] - level;
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = val(i, j); // abajo-izquierda
      const b = val(i + 1, j); // abajo-derecha
      const c = val(i + 1, j + 1); // arriba-derecha
      const d = val(i, j + 1); // arriba-izquierda
      if (!(isFinite(a) && isFinite(b) && isFinite(c) && isFinite(d))) continue;
      const code = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const xi = g.x0 + i * dx;
      const yj = g.y0 + j * dy;
      // aristas: 0 abajo (a-b), 1 derecha (b-c), 2 arriba (d-c), 3 izquierda (a-d)
      const edge = (e: number): { k: string; p: Pt } => {
        switch (e) {
          case 0: {
            const t = a / (a - b);
            return { k: `h${i},${j}`, p: [xi + t * dx, yj] };
          }
          case 1: {
            const t = b / (b - c);
            return { k: `v${i + 1},${j}`, p: [xi + dx, yj + t * dy] };
          }
          case 2: {
            const t = d / (d - c);
            return { k: `h${i},${j + 1}`, p: [xi + t * dx, yj + dy] };
          }
          default: {
            const t = a / (a - d);
            return { k: `v${i},${j}`, p: [xi, yj + t * dy] };
          }
        }
      };
      const add = (e1: number, e2: number) => {
        const p = edge(e1);
        const q = edge(e2);
        segs.push({ a: p.k, b: q.k, pa: p.p, pb: q.p });
      };
      switch (code) {
        case 1: case 14: add(3, 0); break;
        case 2: case 13: add(0, 1); break;
        case 3: case 12: add(3, 1); break;
        case 4: case 11: add(1, 2); break;
        case 6: case 9: add(0, 2); break;
        case 7: case 8: add(3, 2); break;
        case 5: case 10: {
          const center = (a + b + c + d) / 4;
          const joinLow = (code === 5) === (center > 0);
          if (joinLow) {
            add(3, 2);
            add(0, 1);
          } else {
            add(3, 0);
            add(1, 2);
          }
          break;
        }
      }
    }
  }
  return segs;
}

/** Une segmentos que comparten extremo en polilíneas (cerradas cuando dan la vuelta). */
export function chainSegments(segs: Seg[]): Pt[][] {
  const byKey = new Map<string, number[]>();
  segs.forEach((s, i) => {
    for (const k of [s.a, s.b]) {
      const l = byKey.get(k);
      if (l) l.push(i);
      else byKey.set(k, [i]);
    }
  });
  const used = new Uint8Array(segs.length);
  const out: Pt[][] = [];
  const next = (key: string, from: number): number => {
    const l = byKey.get(key);
    if (!l) return -1;
    for (const i of l) if (i !== from && !used[i]) return i;
    return -1;
  };
  for (let s = 0; s < segs.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const seg = segs[s];
    const line: Pt[] = [seg.pa, seg.pb];
    let endKey = seg.b;
    let from = s;
    for (;;) {
      const n = next(endKey, from);
      if (n < 0) break;
      used[n] = 1;
      const sg = segs[n];
      if (sg.a === endKey) {
        line.push(sg.pb);
        endKey = sg.b;
      } else {
        line.push(sg.pa);
        endKey = sg.a;
      }
      from = n;
    }
    // extiende por el otro extremo
    let startKey = seg.a;
    from = s;
    for (;;) {
      const n = next(startKey, from);
      if (n < 0) break;
      used[n] = 1;
      const sg = segs[n];
      if (sg.a === startKey) {
        line.unshift(sg.pb);
        startKey = sg.b;
      } else {
        line.unshift(sg.pa);
        startKey = sg.a;
      }
      from = n;
    }
    out.push(line);
  }
  return out;
}

/** Curva de nivel como polilíneas en coordenadas de datos. */
export function contourLines(g: Grid, level: number): Pt[][] {
  return chainSegments(marchingSegments(g, level));
}
