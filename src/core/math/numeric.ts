/* Cálculo numérico: derivadas, integrales, límites y formato de números. */

/** Decimal limpio: sin ceros sobrantes ni notación exponencial para tamaños normales. */
export function formatNumber(n: number, maxDecimals = 6): string {
  if (Number.isNaN(n)) return 'indefinido';
  if (!Number.isFinite(n)) return n > 0 ? '∞' : '-∞';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e21) return String(n);
  const d = Math.max(0, Math.min(100, Math.floor(maxDecimals)));
  let s = n.toFixed(d);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (s === '-0' || s === '0') {
    // Más pequeño que la precisión pedida: conserva cifras significativas.
    return Number(n.toPrecision(Math.max(2, d))).toString();
  }
  return s;
}

/* ------------------------------------------------------------------ */
/*  Derivada numérica (extrapolación de Richardson)                     */
/* ------------------------------------------------------------------ */

function stencil(f: (x: number) => number, x: number, h: number, order: 1 | 2 | 3): number {
  switch (order) {
    case 1: return (f(x + h) - f(x - h)) / (2 * h);
    case 2: return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
    case 3: return (f(x + 2 * h) - 2 * f(x + h) + 2 * f(x - h) - f(x - 2 * h)) / (2 * h * h * h);
  }
}

/** Derivada numérica de orden 1, 2 o 3 en `x`. NaN si `f` no está definida cerca de `x`. */
export function nDeriv(f: (x: number) => number, x: number, order: 1 | 2 | 3 = 1): number {
  if (!Number.isFinite(x)) return NaN;
  let h0 = 0.1 * Math.max(1, Math.abs(x));
  for (let attempt = 0; attempt < 8; attempt++, h0 /= 8) {
    const N = 8;
    const T: number[][] = [];
    let ok = true;
    let best = NaN;
    let bestErr = Infinity;
    let h = h0;
    for (let i = 0; i < N; i++, h /= 2) {
      const v = stencil(f, x, h, order);
      if (!Number.isFinite(v)) { ok = false; break; }
      const row: number[] = [v];
      T.push(row);
      let fac = 1;
      for (let j = 1; j <= i; j++) {
        fac *= 4;
        const val = (fac * T[i]![j - 1]! - T[i - 1]![j - 1]!) / (fac - 1);
        row.push(val);
        if (i >= 3 && j >= 2) {
          const err = Math.max(Math.abs(val - T[i]![j - 1]!), Math.abs(val - T[i - 1]![j - 1]!));
          if (err <= bestErr) { bestErr = err; best = val; }
        }
      }
    }
    if (ok && Number.isFinite(best)) return best;
  }
  return NaN;
}

/* ------------------------------------------------------------------ */
/*  Integral numérica adaptativa (Gauss–Kronrod 7-15)                   */
/* ------------------------------------------------------------------ */

const XGK = [
  0.991455371120812639206854697526329, 0.949107912342758524526189684047851, 0.864864423359769072789712788640926,
  0.741531185599394439863864773280788, 0.58608723546769113029414483825873, 0.405845151377397166906606412076961,
  0.207784955007898467600689403773245, 0,
];
const WGK = [
  0.02293532201052922496373200805897, 0.063092092629978553290700663189204, 0.104790010322250183839876322541518,
  0.140653259715525918745189590510238, 0.16900472663926790282658342659855, 0.190350578064785409913256402421014,
  0.204432940075298892414161999234649, 0.209482141084727828012999174891714,
];
const WG = [0.129484966168869693270611432679082, 0.27970539148927666790146777142378, 0.381830050505118944950369775488975, 0.417959183673469387755102040816327];

interface Seg { a: number; b: number; val: number; err: number }

function integrateFinite(g: (x: number) => number, a: number, b: number): number {
  let nanSeen = false;
  const span = b - a;
  const safe = (x: number): number => {
    let v = g(x);
    if (Number.isFinite(v)) return v;
    for (const d of [1e-9, -1e-9, 1e-7, -1e-7]) {
      v = g(x + d * span);
      if (Number.isFinite(v)) return v;
    }
    nanSeen = true;
    return 0;
  };
  const gk = (lo: number, hi: number): Seg => {
    const c = (lo + hi) / 2;
    const hl = (hi - lo) / 2;
    const fc = safe(c);
    let resk = fc * WGK[7]!;
    let resg = fc * WG[3]!;
    for (let j = 0; j < 7; j++) {
      const dx = hl * XGK[j]!;
      const f1 = safe(c - dx);
      const f2 = safe(c + dx);
      resk += WGK[j]! * (f1 + f2);
      if (j % 2 === 1) resg += WG[(j - 1) / 2]! * (f1 + f2);
    }
    return { a: lo, b: hi, val: resk * hl, err: Math.abs(resk - resg) * Math.abs(hl) };
  };
  const segs: Seg[] = [];
  const P = 4;
  for (let i = 0; i < P; i++) segs.push(gk(a + (span * i) / P, a + (span * (i + 1)) / P));
  const total = (): { v: number; e: number } => {
    let v = 0;
    let e = 0;
    for (const s of segs) { v += s.val; e += s.err; }
    return { v, e };
  };
  let converged = false;
  let limitedByCount = false;
  for (let iter = 0; iter < 400; iter++) {
    const { v, e } = total();
    if (e <= Math.max(1e-12, 1e-11 * Math.abs(v))) { converged = true; break; }
    let wi = 0;
    for (let i = 1; i < segs.length; i++) if (segs[i]!.err > segs[wi]!.err) wi = i;
    const s = segs[wi]!;
    const mid = (s.a + s.b) / 2;
    if (mid === s.a || mid === s.b) break;
    if (segs.length > 380) { limitedByCount = true; break; }
    segs.splice(wi, 1, gk(s.a, mid), gk(mid, s.b));
  }
  const { v, e } = total();
  if (nanSeen) return NaN;
  if (!converged && !(limitedByCount && e <= 1e-8 * Math.max(1, Math.abs(v)))) return NaN;
  return v;
}

/** Integral definida adaptativa. Admite límites ±Infinity. NaN si no converge o no está definida. */
export function nIntegrate(f: (x: number) => number, a: number, b: number): number {
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  if (a === b) return 0;
  if (a > b) return -nIntegrate(f, b, a);
  let r: number;
  if (Number.isFinite(a) && Number.isFinite(b)) {
    r = integrateFinite(f, a, b);
  } else if (Number.isFinite(a) && b === Infinity) {
    r = integrateFinite((t) => f(a + t / (1 - t)) / ((1 - t) * (1 - t)), 0, 1);
  } else if (a === -Infinity && Number.isFinite(b)) {
    r = integrateFinite((t) => f(b - t / (1 - t)) / ((1 - t) * (1 - t)), 0, 1);
  } else {
    r = integrateFinite((t) => {
      const d = 1 - t * t;
      return (f(t / d) * (1 + t * t)) / (d * d);
    }, -1, 1);
  }
  if (Number.isFinite(r) && Math.abs(r) < 1e-13) return 0;
  return r;
}

/* ------------------------------------------------------------------ */
/*  Límites numéricos                                                   */
/* ------------------------------------------------------------------ */

type SideResult = { kind: 'finite'; value: number } | { kind: 'inf'; sign: 1 | -1 } | { kind: 'none' };

function sideLimit(g: (h: number) => number, h0: number): SideResult {
  // Zona de divergencia: h = 1e-2 … 1e-6
  const zs: number[] = [];
  for (let k = 2; k <= 6; k++) zs.push(g(Math.pow(10, -k)));
  if (zs.some((v) => Number.isNaN(v))) return { kind: 'none' };
  const last = zs[zs.length - 1]!;
  const sgn = Math.sign(last);
  if (sgn !== 0 && zs.every((v) => Math.sign(v) === sgn)) {
    if (!Number.isFinite(last)) return { kind: 'inf', sign: sgn as 1 | -1 };
    const mags = zs.map((v) => Math.abs(v));
    let incr = true;
    for (let i = 1; i < mags.length; i++) if (!(mags[i]! > mags[i - 1]!)) incr = false;
    const d1 = mags[1]! - mags[0]!;
    const dl = mags[mags.length - 1]! - mags[mags.length - 2]!;
    if (incr && mags[mags.length - 1]! > 3 && dl >= 0.5 * d1 && dl > 0.5) {
      return { kind: 'inf', sign: sgn as 1 | -1 };
    }
  }
  if (zs.some((v) => !Number.isFinite(v))) return { kind: 'none' };
  // Candidato A: Richardson en h = h0, h0/2, …
  const N = 8;
  const v: number[] = [];
  let h = h0;
  let richOk = true;
  for (let i = 0; i < N; i++, h /= 2) {
    const val = g(h);
    if (!Number.isFinite(val)) { richOk = false; break; }
    v.push(val);
  }
  let best = NaN;
  let bestErr = Infinity;
  if (richOk) {
    const T: number[][] = [];
    for (let i = 0; i < N; i++) {
      T.push([v[i]!]);
      let fac = 1;
      for (let j = 1; j <= i; j++) {
        fac *= 2;
        const val = (fac * T[i]![j - 1]! - T[i - 1]![j - 1]!) / (fac - 1);
        T[i]!.push(val);
        const err = Math.max(Math.abs(val - T[i]![j - 1]!), Math.abs(val - T[i - 1]![j - 1]!));
        if (err <= bestErr) { bestErr = err; best = val; }
      }
    }
  }
  // Candidato B (solo si A no es convincente): pares consecutivos de potencias de 10
  if (!(bestErr <= 1e-8 * Math.max(1, Math.abs(best)))) {
    const raw: number[] = [];
    for (let k = 1; k <= 14; k++) raw.push(g(Math.pow(10, -k)));
    for (let k = 0; k + 1 < raw.length; k++) {
      const a = raw[k]!;
      const b = raw[k + 1]!;
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      const err = Math.abs(a - b);
      if (err < bestErr) { bestErr = err; best = b; }
    }
  }
  if (!Number.isFinite(best)) return { kind: 'none' };
  // Verificación: en h pequeños (pero sin ruido de cancelación) el valor debe estar cerca del candidato.
  for (const hp of [1.3e-5, 2.2e-5, 4.1e-5, 8.7e-5]) {
    const val = g(hp);
    const half = g(hp / 2);
    if (!Number.isFinite(val) || !Number.isFinite(half)) return { kind: 'none' };
    const scale = Math.max(1, Math.abs(best));
    const d = Math.abs(val - best);
    const dHalf = Math.abs(half - best);
    const smooth = d <= 3 * Math.abs(val - half) + 1e-6 * scale;
    const slow = d <= 0.02 * scale && dHalf <= d + 1e-9 * scale;
    if (d > 1e-3 * scale && !smooth && !slow) return { kind: 'none' };
  }
  if (bestErr > 1e-5 * Math.max(1, Math.abs(best))) return { kind: 'none' };
  return { kind: 'finite', value: best };
}

function clean(x: number): number {
  if (Math.abs(x) < 1e-10) return 0;
  const r = Math.round(x);
  if (Math.abs(x - r) < 1e-9) return r;
  return x;
}

/**
 * Límite numérico de f en `at` (puede ser ±Infinity).
 * NaN si no existe; ±Infinity si diverge.
 */
export function nLimit(f: (x: number) => number, at: number, side: 'left' | 'right' | 'both' = 'both'): number {
  if (Number.isNaN(at)) return NaN;
  const combine = (r: SideResult): number => (r.kind === 'finite' ? clean(r.value) : r.kind === 'inf' ? r.sign * Infinity : NaN);
  if (!Number.isFinite(at)) {
    const dir = at > 0 ? 1 : -1;
    return combine(sideLimit((t) => f(dir / t), 0.05));
  }
  const h0 = 0.04;
  const right = (): SideResult => sideLimit((h) => f(at + h), h0);
  const left = (): SideResult => sideLimit((h) => f(at - h), h0);
  if (side === 'right') return combine(right());
  if (side === 'left') return combine(left());
  const L = left();
  const R = right();
  if (L.kind === 'none' || R.kind === 'none') return NaN;
  if (L.kind === 'inf' && R.kind === 'inf') return L.sign === R.sign ? L.sign * Infinity : NaN;
  if (L.kind === 'finite' && R.kind === 'finite') {
    const tol = 1e-6 * Math.max(1, Math.abs(L.value), Math.abs(R.value));
    if (Math.abs(L.value - R.value) > tol) return NaN;
    return clean((L.value + R.value) / 2);
  }
  return NaN;
}
