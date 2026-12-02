/* Muestreo de curvas con detección de discontinuidades y recorte. Funciones puras. */

export type Pt = [number, number];
export interface Rect {
  l: number;
  t: number;
  r: number;
  b: number;
}

const ok = (v: number): boolean => Number.isFinite(v);

/**
 * Muestrea y = f(x) en [x0, x1] y devuelve trazos continuos (en coordenadas de datos).
 * - Valores no finitos cortan el trazo; el borde del dominio se refina por bisección.
 * - Un salto grande entre muestras vecinas se refina por bisección: si el salto persiste
 *   (asíntota o discontinuidad de salto) el trazo se corta ahí, y ambas ramas llegan hasta
 *   la discontinuidad (y por tanto hasta el borde de la ventana); si no, se une.
 * Los puntos pueden quedar muy fuera de la ventana: recórtalos con `clipPolyline`.
 */
export function sampleFunction(
  f: (x: number) => number,
  x0: number,
  x1: number,
  yMin: number,
  yMax: number,
  n = 500,
): Pt[][] {
  const strokes: Pt[][] = [];
  if (!(x1 > x0) || !ok(x0) || !ok(x1)) return strokes;
  const H = yMax - yMin > 0 ? yMax - yMin : 1;
  const jump = 0.1 * H;
  let cur: Pt[] = [];
  const flush = () => {
    if (cur.length > 1) strokes.push(cur);
    cur = [];
  };
  const safe = (x: number): number => {
    try {
      return f(x);
    } catch {
      return NaN;
    }
  };
  const far = (a: number, b: number) => (a > yMax && b > yMax) || (a < yMin && b < yMin);

  /** Subdivide un tramo continuo y empinado para que el trazo siga la curva. */
  const subdivide = (xa: number, ya: number, xb: number, yb: number, depth: number) => {
    if (depth > 0 && Math.abs(yb - ya) > jump && !far(ya, yb)) {
      const xm = (xa + xb) / 2;
      const ym = safe(xm);
      if (ok(ym)) {
        subdivide(xa, ya, xm, ym, depth - 1);
        subdivide(xm, ym, xb, yb, depth - 1);
        return;
      }
    }
    cur.push([xb, yb]);
  };

  let px = x0;
  let py = safe(x0);
  if (ok(py)) cur.push([px, py]);
  const dx = (x1 - x0) / n;
  for (let i = 1; i <= n; i++) {
    const x = i === n ? x1 : x0 + i * dx;
    const y = safe(x);
    if (ok(py) && ok(y)) {
      if (Math.abs(y - py) > jump && !far(py, y)) {
        let lo = px;
        let hi = x;
        let ylo = py;
        let yhi = y;
        let hole = false;
        for (let k = 0; k < 52; k++) {
          const m = (lo + hi) / 2;
          if (m <= lo || m >= hi) break;
          const ym = safe(m);
          if (!ok(ym)) {
            hole = true;
            break;
          }
          if (Math.abs(ym - ylo) >= Math.abs(yhi - ym)) {
            hi = m;
            yhi = ym;
          } else {
            lo = m;
            ylo = ym;
          }
        }
        if (hole || Math.abs(yhi - ylo) > 0.05 * H) {
          cur.push([lo, ylo]);
          flush();
          cur = [[hi, yhi]];
          cur.push([x, y]);
        } else {
          subdivide(px, py, x, y, 5);
        }
      } else {
        cur.push([x, y]);
      }
    } else if (ok(py) && !ok(y)) {
      let lo = px;
      let hi = x;
      for (let k = 0; k < 52; k++) {
        const m = (lo + hi) / 2;
        if (m <= lo || m >= hi) break;
        if (ok(safe(m))) lo = m;
        else hi = m;
      }
      const yl = safe(lo);
      if (ok(yl) && lo > px) cur.push([lo, yl]);
      flush();
    } else if (!ok(py) && ok(y)) {
      let lo = px; // indefinido
      let hi = x; // definido
      for (let k = 0; k < 52; k++) {
        const m = (lo + hi) / 2;
        if (m <= lo || m >= hi) break;
        if (ok(safe(m))) hi = m;
        else lo = m;
      }
      const yh = safe(hi);
      cur = ok(yh) && hi < x ? [[hi, yh]] : [];
      cur.push([x, y]);
    }
    px = x;
    py = y;
  }
  flush();
  return strokes;
}

/** Muestrea una curva (x(t), y(t)); corta en valores no finitos y en saltos enormes. */
export function sampleParametric(
  fx: (t: number) => number,
  fy: (t: number) => number,
  t0: number,
  t1: number,
  n: number,
  win: { xMin: number; xMax: number; yMin: number; yMax: number },
): Pt[][] {
  const strokes: Pt[][] = [];
  if (!(t1 > t0)) return strokes;
  const diag = Math.hypot(win.xMax - win.xMin, win.yMax - win.yMin) || 1;
  let cur: Pt[] = [];
  const flush = () => {
    if (cur.length > 1) strokes.push(cur);
    cur = [];
  };
  let last: Pt | null = null;
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    let x = NaN;
    let y = NaN;
    try {
      x = fx(t);
      y = fy(t);
    } catch {
      /* NaN */
    }
    if (!ok(x) || !ok(y)) {
      flush();
      last = null;
      continue;
    }
    if (last && Math.hypot(x - last[0], y - last[1]) > 0.25 * diag) flush();
    cur.push([x, y]);
    last = [x, y];
  }
  flush();
  return strokes;
}

/** Recorta un trazo (píxeles) contra un rectángulo (Liang–Barsky); puede dar varios trozos. */
export function clipPolyline(pts: Pt[], r: Rect): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const dxs = bx - ax;
    const dys = by - ay;
    let t0 = 0;
    let t1 = 1;
    const p = [-dxs, dxs, -dys, dys];
    const q = [ax - r.l, r.r - ax, ay - r.t, r.b - ay];
    let inside = true;
    for (let k = 0; k < 4; k++) {
      if (p[k] === 0) {
        if (q[k] < 0) {
          inside = false;
          break;
        }
      } else {
        const u = q[k] / p[k];
        if (p[k] < 0) {
          if (u > t1) {
            inside = false;
            break;
          }
          if (u > t0) t0 = u;
        } else {
          if (u < t0) {
            inside = false;
            break;
          }
          if (u < t1) t1 = u;
        }
      }
    }
    if (!inside) {
      if (cur.length > 1) out.push(cur);
      cur = [];
      continue;
    }
    const sx = ax + t0 * dxs;
    const sy = ay + t0 * dys;
    const ex = ax + t1 * dxs;
    const ey = ay + t1 * dys;
    const last = cur[cur.length - 1];
    if (!last || Math.abs(last[0] - sx) > 1e-6 || Math.abs(last[1] - sy) > 1e-6) {
      if (cur.length > 1) out.push(cur);
      cur = [[sx, sy]];
    }
    cur.push([ex, ey]);
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

const r1 = (v: number) => (Math.round(v * 10) / 10).toString();

/** Trazos de píxeles → atributo `d` de un <path>. */
export function strokesToPath(strokes: Pt[][]): string {
  let d = '';
  for (const s of strokes) {
    if (s.length < 2) continue;
    d += `M${r1(s[0][0])} ${r1(s[0][1])}`;
    for (let i = 1; i < s.length; i++) d += `L${r1(s[i][0])} ${r1(s[i][1])}`;
  }
  return d;
}
