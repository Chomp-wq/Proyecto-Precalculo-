/**
 * Puntos notables de y = f(x) en una ventana: ceros, máximos y mínimos locales e inflexiones.
 *
 * Trabaja solo con valores de f (no con la derivada simbólica), así que sirve igual con esquinas, cúspides
 * y raíces. Primero muestrea para hallar candidatos y después comprueba cada uno de cerca: un salto o una
 * asíntota no son extremos, un tramo constante no tiene puntos y el ruido de redondeo no cuenta.
 */
export type NotableKind = 'zero' | 'max' | 'min' | 'inflection';
export interface Notable {
  kind: NotableKind;
  x: number;
  y: number;
}

const fin = Number.isFinite;
const SAMPLES = 1200;
/** Un tramo plano (o una curvatura nula) más largo que esto, en muestras, no es un punto aislado. */
const FLAT = 8;
/** Los que se listan y se marcan a la vez; con más, la gráfica ya no se entiende. */
export const MAX_POINTS = 40;

/** Mínimo de `g` en [lo, hi] por sección áurea; NaN si la función deja de estar definida. */
function golden(g: (x: number) => number, lo: number, hi: number): number {
  const k = (Math.sqrt(5) - 1) / 2;
  let x1 = hi - k * (hi - lo);
  let x2 = lo + k * (hi - lo);
  let y1 = g(x1);
  let y2 = g(x2);
  for (let i = 0; i < 90 && x1 < x2; i++) {
    if (!fin(y1) || !fin(y2)) return NaN;
    if (y1 < y2) {
      hi = x2;
      x2 = x1;
      y2 = y1;
      x1 = hi - k * (hi - lo);
      y1 = g(x1);
    } else {
      lo = x1;
      x1 = x2;
      y1 = y2;
      x2 = lo + k * (hi - lo);
      y2 = g(x2);
    }
  }
  return (lo + hi) / 2;
}

/** Bisección mientras `same(medio)` indique de qué lado queda el punto buscado. */
function bisect(lo: number, hi: number, same: (x: number) => boolean | null): [number, number] {
  for (let i = 0; i < 100; i++) {
    const m = (lo + hi) / 2;
    if (m <= lo || m >= hi) break;
    const s = same(m);
    if (s === null) return [m, m];
    if (s) lo = m;
    else hi = m;
  }
  return [lo, hi];
}

/** El número «redondo» que está pegado a `r`, si lo hay. */
function snap(r: number): number {
  const n = Math.round(r * 1e6) / 1e6;
  return Math.abs(n - r) <= 1e-7 * Math.max(1, Math.abs(r)) ? n + 0 : r;
}

export function notablePoints(f: (x: number) => number, a: number, b: number): Notable[] {
  if (!(b > a)) return [];
  const at = (x: number): number => {
    try { return f(x); } catch { return NaN; }
  };
  const dx = (b - a) / SAMPLES;
  const xs = Array.from({ length: SAMPLES + 1 }, (_, i) => a + i * dx);
  const ys = xs.map(at);
  const sizes = ys.filter(fin).map(Math.abs).sort((p, q) => p - q);
  const typical = sizes[Math.floor(sizes.length / 2)] ?? 1;
  const scale = Math.max(1, typical);
  const found: Record<NotableKind, number[]> = { zero: [], max: [], min: [], inflection: [] };

  /** Un agujero (no definida justo en un número redondo) no es un punto. */
  const hole = (r: number): boolean => {
    const n = Math.round(r * 1e4) / 1e4;
    return Math.abs(n - r) < dx * 1e-2 && !fin(at(n));
  };

  /** Continua en r por ambos lados: al acercarse, f se acerca a f(r). Falla en saltos y asíntotas. */
  const continuous = (r: number): boolean => {
    const v = at(r);
    if (!fin(v)) return false;
    const noise = 1e-9 * Math.max(1, Math.abs(v));
    return [-1, 1].every((s) => {
      const v1 = at(r + s * dx * 1e-2);
      const v2 = at(r + s * dx * 1e-5);
      const v3 = at(r + s * dx * 1e-8);
      if (!fin(v1) || !fin(v2) || !fin(v3)) return false;
      if (Math.abs(v3 - v) <= noise) return true;
      return Math.abs(v2 - v3) <= 0.8 * Math.abs(v1 - v2) + noise && Math.abs(v3 - v) <= 0.8 * Math.abs(v1 - v) + noise;
    });
  };

  /* ------------------------------- ceros ------------------------------- */

  const isZero = (r: number): boolean => {
    const v = at(r);
    if (!fin(v)) return false;
    if (Math.abs(v) <= 1e-12 * scale) return true;
    let sides = 0;
    for (const s of [-1, 1]) {
      const a1 = Math.abs(at(r + s * dx * 1e-2));
      const a2 = Math.abs(at(r + s * dx * 1e-5));
      const a3 = Math.abs(at(r + s * dx * 1e-8));
      if (!fin(a1) || !fin(a2) || !fin(a3)) continue;
      // Debe seguir bajando hacia 0 (en un salto o sin cero, se queda igual).
      if (!(a2 <= 0.7 * a1 && a3 <= 0.7 * a2 && Math.abs(v) <= a2)) return false;
      sides++;
    }
    return sides > 0;
  };
  /** Se prueba el número «redondo» de al lado y, si ahí ya no hay cero (raíz irracional), el que se halló. */
  const tryZero = (raw: number) => {
    if (!fin(raw)) return;
    const r = [snap(raw), raw].find((c) => !hole(c) && isZero(c));
    if (r !== undefined) found.zero.push(r);
  };

  for (let i = 0; i <= SAMPLES; i++) {
    const y = ys[i]!;
    const prev = ys[i - 1];
    const next = ys[i + 1];
    const x = xs[i]!;
    if (!fin(y)) continue;
    if (y === 0) {
      if (prev !== 0 && next !== 0) found.zero.push(snap(x));
    }
    if (next !== undefined && fin(next) && y * next < 0) {
      const [lo, hi] = bisect(x, xs[i + 1]!, (m) => {
        const v = at(m);
        return v === 0 || !fin(v) ? null : v * y > 0;
      });
      tryZero((lo + hi) / 2);
    } else if (
      y !== 0 && prev !== undefined && next !== undefined && prev * y > 0 && next * y > 0 &&
      Math.abs(y) <= Math.abs(prev) && Math.abs(y) < Math.abs(next)
    ) {
      // Toca el eje sin cruzarlo (cero doble o esquina).
      tryZero(golden((t) => Math.abs(at(t)), xs[i - 1]!, xs[i + 1]!));
    }
    // Orilla del dominio (por ejemplo √(x − 2)).
    for (const j of [i - 1, i + 1]) {
      if (j < 0 || j > SAMPLES || fin(ys[j]!)) continue;
      let inside = x;
      let outside = xs[j]!;
      for (let k = 0; k < 100; k++) {
        const m = (inside + outside) / 2;
        if (m === inside || m === outside) break;
        if (fin(at(m))) inside = m;
        else outside = m;
      }
      const round = Math.round(inside * 1e9) / 1e9;
      const off = Math.abs(round - inside) / Math.max(1, Math.abs(inside));
      // Pegada a un número redondo donde no está definida: es un agujero (x·ln x en 0), no una orilla con cero.
      if (off <= 1e-15 && !fin(at(round))) continue;
      // Si el redondeo cae apenas fuera del dominio (orilla irracional), vale el número hallado.
      const edge = off <= 1e-9 && fin(at(round)) ? round + 0 : inside;
      if (fin(at(edge)) && isZero(edge)) found.zero.push(edge);
    }
  }

  /* ------------------------------ extremos ------------------------------ */

  // Una cima muy plana (1 + x⁸) da el mismo número en todo un tramito: se toma su centro.
  const center = (r: number, lo: number, hi: number): number => {
    const v = at(r);
    if (!fin(v)) return r;
    const [, from] = bisect(lo, r, (m) => at(m) !== v);
    const [to] = bisect(r, hi, (m) => at(m) === v);
    return (from + to) / 2;
  };

  for (let i = 1; i < SAMPLES; i++) {
    const y = ys[i]!;
    let j = i;
    while (j + 1 <= SAMPLES && ys[j + 1] === y) j++;
    const prev = ys[i - 1]!;
    const next = ys[j + 1];
    if (next === undefined || !fin(y) || !fin(prev) || !fin(next) || j - i > FLAT) {
      i = j;
      continue;
    }
    const kind = prev < y && next < y ? 'max' : prev > y && next > y ? 'min' : null;
    if (kind) {
      const sign = kind === 'max' ? -1 : 1;
      const best = golden((t) => sign * at(t), xs[i - 1]!, xs[j + 1]!);
      const r = snap(center(best, xs[i - 1]!, xs[j + 1]!));
      const v = at(r);
      if (fin(v) && !hole(r) && continuous(r)) {
        const noise = 1e-11 * Math.max(1, Math.abs(v));
        const around = (h: number) => [at(r - h), at(r + h)];
        const isBest = around(dx / 2).every((n) => sign * (n - v) >= -noise);
        // Si ni alejándose cambia, es una constante con ruido de redondeo.
        const moves = [dx, 8 * dx, 32 * dx].some((h) => around(h).some((n) => Math.abs(n - v) > noise));
        if (isBest && moves) found[kind].push(r);
      }
    }
    i = j;
  }

  // Un extremo que asoma al otro lado del eje tiene un cero a cada lado, aunque caigan los dos entre
  // dos muestras o una muestra justo encima de uno: (x − 1)(x − 1.001).
  for (const r of [...found.max, ...found.min]) {
    const v = at(r);
    for (const q of [r - dx, r + dx]) {
      if (!(at(q) * v < 0)) continue;
      const [lo, hi] = bisect(Math.min(r, q), Math.max(r, q), (m) => {
        const w = at(m);
        return w === 0 || !fin(w) ? null : w * at(Math.min(r, q)) > 0;
      });
      tryZero((lo + hi) / 2);
    }
  }

  /* ----------------------------- inflexiones ---------------------------- */

  let last = 0;
  let lastSign = 0;
  for (let i = 1; i < SAMPLES; i++) {
    const [p, y, n] = [ys[i - 1]!, ys[i]!, ys[i + 1]!];
    if (!fin(p) || !fin(y) || !fin(n)) {
      lastSign = 0;
      continue;
    }
    const c = p - 2 * y + n;
    const sign = Math.abs(c) <= 4e-13 * Math.max(typical, Math.abs(y)) ? 0 : Math.sign(c);
    if (!sign) continue;
    if (lastSign && sign !== lastSign && i - last <= FLAT * 4) {
      const h = dx / 10;
      const before = lastSign;
      const curve = (m: number, step: number) => at(m - step) - 2 * at(m) + at(m + step);
      const [lo, hi] = bisect(xs[last]!, xs[i]!, (m) => {
        const g = curve(m, h);
        return g === 0 || !fin(g) ? null : Math.sign(g) === before;
      });
      const r = snap((lo + hi) / 2);
      const v = at(r);
      // La concavidad debe cambiar también un poco más lejos (no basta un pico aislado, como en una cúspide).
      const flips = [3, 10, 30].some((k) => Math.sign(curve(r - k * dx, dx)) === before && Math.sign(curve(r + k * dx, dx)) === sign);
      if (fin(v) && flips && !hole(r) && continuous(r)) {
        // En una esquina la concavidad puede cambiar, pero sin tangente no hay inflexión.
        const left = (v - at(r - dx)) / dx;
        const right = (at(r + dx) - v) / dx;
        if (Math.abs(left - right) <= 0.1 * Math.max(1, Math.abs(left), Math.abs(right))) found.inflection.push(r);
      }
    }
    last = i;
    lastSign = sign;
  }

  /**
   * ¿`p` y `q`, a menos de dos muestras, son dos ceros y no el mismo hallado dos veces? Entre dos ceros
   * distintos la función se aparta de 0 más que el ruido de redondeo: (x − 1)(x − 1.001).
   */
  const apart = (p: number, q: number) => q - p > dx * 1e-2 && Math.abs(at((p + q) / 2)) > 1e-9 * scale;

  const lists = (['zero', 'max', 'min', 'inflection'] as const).map((kind) => {
    const list: Notable[] = [];
    let prev = -Infinity;
    for (const x of found[kind].sort((p, q) => p - q)) {
      if (x - prev <= dx * 1.5 && !(kind === 'zero' && apart(prev, x))) continue;
      prev = x;
      list.push({ kind, x, y: kind === 'zero' ? 0 : at(x) });
    }
    return list;
  });
  return trim(lists, (a + b) / 2);
}

/**
 * Si no caben todos, se reparten los lugares entre los cuatro tipos y de cada uno quedan los más cercanos
 * al centro (antes se cortaba la lista: con muchos ceros no salía ni un máximo, y solo los de la izquierda).
 */
function trim(lists: Notable[][], mid: number): Notable[] {
  const near = lists.map((l) => [...l].sort((p, q) => Math.abs(p.x - mid) - Math.abs(q.x - mid)));
  const take = lists.map(() => 0);
  let left = MAX_POINTS;
  for (let grew = true; grew && left > 0; ) {
    grew = false;
    near.forEach((l, k) => {
      if (left > 0 && take[k]! < l.length) {
        take[k]!++;
        left--;
        grew = true;
      }
    });
  }
  return near.flatMap((l, k) => l.slice(0, take[k]).sort((p, q) => p.x - q.x));
}
