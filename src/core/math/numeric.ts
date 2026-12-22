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
  const f0 = Math.abs(f(x));
  // Mejor estimación entre intentos: con f = e^(x⁴) el primer paso es enorme y hay que seguir reduciéndolo.
  let kept = NaN;
  let keptErr = Infinity;
  for (let attempt = 0; attempt < 8; attempt++, h0 /= 8) {
    const N = 8;
    let bestH = h0;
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
          if (err <= bestErr) { bestErr = err; best = val; bestH = h; }
        }
      }
    }
    if (!ok || !Number.isFinite(best)) {
      if (Number.isFinite(kept)) break;
      continue;
    }
    // Error total: el de la extrapolación o el de redondeo, que crece al reducir h.
    const err = Math.max(bestErr, (4e-16 * (Number.isFinite(f0) ? f0 : 0)) / Math.pow(bestH, order));
    if (err < keptErr) { kept = best; keptErr = err; }
    if (keptErr <= 1e-6 * Math.max(1e-3, Math.abs(kept))) break;
  }
  return kept;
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

/** Tolerancia relativa de la cuadratura (la baja `nMultiIntegral` al anidar). */
export const quadTol = { rel: 1e-11 };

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
    if (e <= Math.max(1e-12, quadTol.rel * Math.abs(v))) { converged = true; break; }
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

export interface IntegralInfo {
  /** Valor (finito si `status` es 'ok'; ±Infinity si diverge con signo claro; NaN si no se pudo decidir). */
  value: number;
  status: 'ok' | 'diverges' | 'undefined';
}

const HUGE = 1e12;

/**
 * Cuadratura tanh–sinh (exponencial doble) con corte fijo en t = 3.5 (el mismo en todos los niveles):
 * excelente con singularidades integrables en los extremos.
 */
function tanhSinh(f: (x: number) => number, a: number, b: number): number {
  const half = (b - a) / 2;
  const mid = (a + b) / 2;
  const T = 3.5;
  const center = f(mid);
  if (!Number.isFinite(center)) return NaN;
  let sumAll = center * (Math.PI / 2) * Math.abs(half);
  let step = 0.25;
  const term = (t: number): number => {
    const u = (Math.PI / 2) * Math.sinh(t);
    const w = ((Math.PI / 2) * Math.cosh(t)) / (Math.cosh(u) * Math.cosh(u));
    const e = Math.exp(-2 * Math.abs(u));
    const dNear = (half * 2 * e) / (1 + e);
    const x = u >= 0 ? b - dNear : a + dNear;
    if (x <= Math.min(a, b) || x >= Math.max(a, b)) return 0;
    const v = f(x);
    return Number.isFinite(v) ? v * w * Math.abs(half) : NaN;
  };
  let prev = NaN;
  let prev2 = NaN;
  for (let level = 0; level <= 5; level++) {
    for (let k = 1; k * step <= T + 1e-12; k++) {
      if (level > 0 && k % 2 === 0) continue;
      for (const sgn of [1, -1]) {
        const v = term(sgn * k * step);
        if (Number.isNaN(v)) return NaN;
        sumAll += v;
      }
    }
    const est = sumAll * step;
    if (level >= 2) {
      const d1 = Math.abs(est - prev);
      const d2 = Math.abs(prev - prev2);
      if (d1 <= 1e-12 * Math.max(1, Math.abs(est)) || (d1 < 1e-10 * Math.max(1, Math.abs(est)) && d1 <= d2)) return est;
    }
    prev2 = prev;
    prev = est;
    step /= 2;
  }
  return NaN;
}

/** Puntos interiores donde `f` no es finita o es enorme (candidatos a singularidad), de una malla gruesa. */
function singularPoints(f: (x: number) => number, a: number, b: number): number[] {
  const pts: number[] = [];
  const N = 16;
  for (let k = 1; k < N; k++) {
    const x = a + ((b - a) * k) / N;
    const v = f(x);
    if (!Number.isFinite(v) || Math.abs(v) > HUGE) pts.push(x);
  }
  return pts;
}

/** ¿f se dispara cerca del extremo `at` (hacia `towards`)? Compara |f| a distancias 1e-3 y 1e-9. */
function blowsUp(f: (x: number) => number, at: number, towards: number): boolean {
  const L = towards - at;
  const f0 = f(at);
  if (!Number.isFinite(f0) || Math.abs(f0) > HUGE) return true;
  const v3 = Math.abs(f(at + L * 1e-3));
  const v9 = Math.abs(f(at + L * 1e-9));
  return Number.isFinite(v9) && Number.isFinite(v3) ? v9 > 20 * v3 + 1e3 : !Number.isNaN(v9) ? true : false;
}

/**
 * ∫₀^∞ G(s) ds donde G ya viene de un cambio de variable exponencial (x = a + e^{-s} o x = e^{s}). Así una
 * singularidad x^{-p} o una cola x^{-p} se vuelven e^{-rs}, y las logarítmicas, s^{-q}. Se integra hasta S y se
 * ajusta G ≈ c·s^{-q}·e^{-rs} al final: el ajuste decide si converge y da lo que falta. Ante la duda, 'undefined'.
 */
function exponentialTail(G: (s: number) => number, limit: number): IntegralInfo {
  const none: IntegralInfo = { value: NaN, status: 'undefined' };
  let S = limit;
  // Si G se desborda antes de S (crece muchísimo), se analiza donde todavía es finita.
  for (let k = 0; k < 12 && !(Number.isFinite(G(S)) && Number.isFinite(G(S * 0.9)) && Number.isFinite(G(S * 0.77))); k++) S *= 0.7;
  if (S < 6) return none;
  const d = S / 8;
  const near: number[] = [];
  for (let k = 0; k <= 40; k++) near.push(G(S - 2 * d + (2 * d * ((k * 0.6180339887) % 1))));
  if (near.some((v) => !Number.isFinite(v))) return none;
  const chunks = [0, 4, 10, 20, 45, 100, 220].filter((x) => x < S);
  let body = 0;
  for (let k = 0; k < chunks.length; k++) {
    const v = integrateFinite(G, chunks[k]!, chunks[k + 1] ?? S);
    if (!Number.isFinite(v)) return none;
    body += v;
  }
  const g1 = G(S - 2 * d);
  const g2 = G(S - d);
  const g3 = G(S);
  if (Math.max(...near.map(Math.abs), Math.abs(g1), Math.abs(g3)) * S <= 1e-13 * Math.max(1e-3, Math.abs(body))) return { value: body, status: 'ok' };
  const sgn = Math.sign(g1);
  if (sgn === 0 || Math.sign(g2) !== sgn || Math.sign(g3) !== sgn || near.some((v) => Math.sign(v) !== sgn)) return none;
  const l1 = Math.log((S - d) / (S - 2 * d));
  const l2 = Math.log(S / (S - d));
  const a1 = Math.log(g1 / g2);
  const a2 = Math.log(g2 / g3);
  const q = (a1 - a2) / (l1 - l2);
  const r = (a2 - q * l2) / d;
  const diverges: IntegralInfo = { value: sgn * Infinity, status: 'diverges' };
  // Con poco recorrido (S pequeño), una potencia desplazada (s + s₀)^{-q} se confunde con una exponencial lenta.
  const clear = Math.abs(q) < 0.02 || Math.abs(r) * S > 4;
  if (!clear && S < 100) return none;
  if (r < -0.003) return diverges;
  if (r > 0.003) {
    const model = (s: number): number => g3 * Math.pow(s / S, -q) * Math.exp(-r * (s - S));
    const rest = integrateFinite(model, S, S + 45 / r);
    return Number.isFinite(rest) ? { value: body + rest, status: 'ok' } : none;
  }
  // Decaimiento de potencia en s (casos con logaritmos, como 1/(x ln²x)): converge solo si q > 1.
  const q0 = Math.log(g1 / g3) / Math.log(S / (S - 2 * d));
  if (q0 < 1.03) return diverges;
  const qr = Math.round(2 * q0) / 2;
  if (qr <= 1 || Math.abs(q0 - qr) > 0.06) return none;
  const k = Math.pow(g1 / g3, 1 / qr);
  const s0 = (k * (S - 2 * d) - S) / (k - 1);
  return { value: body + (g3 * (S - s0)) / (qr - 1), status: 'ok' };
}

/** ∫ de f entre el extremo singular `at` y `to` (en valor de ∫ sobre el intervalo, sin orientación). */
function singularEnd(f: (x: number) => number, at: number, to: number): IntegralInfo {
  const L = to - at;
  // Más cerca de `at` que esto, at + δ pierde demasiadas cifras de δ.
  const S = at === 0 ? 200 : Math.min(200, Math.log(Math.abs(L) / (1e-9 * Math.max(Math.abs(at), 1e-280))));
  return exponentialTail((s) => {
    const dx = L * Math.exp(-s);
    return f(at + dx) * Math.abs(dx);
  }, S);
}

/** Polo o singularidad interior: máximos locales de |f| que se disparan al afinarlos. */
function interiorPoles(f: (x: number) => number, a: number, b: number): number[] {
  const N = 400;
  const h = (b - a) / N;
  const mag = (x: number): number => {
    const v = f(x);
    return Number.isNaN(v) ? Infinity : Math.abs(v);
  };
  const m: number[] = [];
  for (let k = 0; k <= N; k++) m.push(mag(a + k * h));
  const out: number[] = [];
  for (let k = 1; k < N; k++) {
    if (!(m[k]! >= m[k - 1]! && m[k]! >= m[k + 1]!) || m[k] === 0) continue;
    let lo = a + (k - 1) * h;
    let hi = a + (k + 1) * h;
    for (let it = 0; it < 100 && hi - lo > 1e-15 * Math.max(1, Math.abs(lo)); it++) {
      const x1 = lo + (hi - lo) / 3;
      const x2 = hi - (hi - lo) / 3;
      if (mag(x1) >= mag(x2)) hi = x2;
      else lo = x1;
    }
    let x = (lo + hi) / 2;
    const nice = Number(x.toPrecision(10));
    if (!Number.isFinite(f(nice))) x = nice;
    const base = Math.min(m[k - 1]!, m[k + 1]!);
    if (mag(x) > 50 * base + 1e3 && x > a + 1e-12 && x < b - 1e-12 && !out.some((p) => Math.abs(p - x) < h)) out.push(x);
  }
  return out;
}

/** Integral en [a, b] con posibles singularidades en los extremos. */
function integrateEnds(f: (x: number) => number, a: number, b: number): IntegralInfo {
  const r = integrateFinite(f, a, b);
  const m = (a + b) / 2;
  const sa = blowsUp(f, a, b);
  const sb = blowsUp(f, b, a);
  if (Number.isFinite(r) && !sa && !sb) return { value: r, status: 'ok' };
  if (!sa && !sb) return { value: NaN, status: 'undefined' };
  const left: IntegralInfo = sa ? singularEnd(f, a, m) : { value: integrateFinite(f, a, m), status: 'ok' };
  const right: IntegralInfo = sb ? singularEnd(f, b, m) : { value: integrateFinite(f, m, b), status: 'ok' };
  if (left.status === 'ok' && right.status === 'ok' && Number.isFinite(left.value + right.value)) return { value: left.value + right.value, status: 'ok' };
  if (left.status === 'diverges' || right.status === 'diverges') {
    const sl = left.status === 'diverges' ? Math.sign(left.value) : 0;
    const sr = right.status === 'diverges' ? Math.sign(right.value) : 0;
    const other = left.status === 'diverges' ? right : left;
    if ((sl !== 0 && sr !== 0 && sl !== sr) || other.status === 'undefined') return { value: NaN, status: 'undefined' };
    return { value: (sl || sr) * Infinity, status: 'diverges' };
  }
  const t = tanhSinh(f, a, b);
  return Number.isFinite(t) ? { value: t, status: 'ok' } : { value: NaN, status: 'undefined' };
}

/** Integral sobre [a, b] finito con respaldo para singularidades en los extremos o dentro. */
function integrateRobust(f: (x: number) => number, a: number, b: number): IntegralInfo {
  let sp = singularPoints(f, a, b);
  if (sp.length === 0) {
    const r = integrateEnds(f, a, b);
    if (r.status === 'ok') return r;
    sp = interiorPoles(f, a, b);
    if (sp.length === 0) return r;
  }
  // se parte en las singularidades (agrupa puntos contiguos de la malla)
  const cuts = [a];
  const step = (b - a) / 16;
  let lastX = -Infinity;
  for (const x of sp) {
    if (lastX === -Infinity || Math.abs(x - lastX) > 1.5 * Math.abs(step)) cuts.push(x);
    lastX = x;
  }
  cuts.push(b);
  let total = 0;
  let inf = 0;
  for (let i = 0; i + 1 < cuts.length; i++) {
    const lo = cuts[i]!;
    const hi = cuts[i + 1]!;
    if (Math.abs(hi - lo) < 1e-12) continue;
    const piece = integrateEnds(f, lo, hi);
    if (piece.status === 'ok') total += piece.value;
    else if (piece.status === 'diverges') {
      const sgn = Math.sign(piece.value) || 1;
      if (inf !== 0 && inf !== sgn) return { value: NaN, status: 'undefined' };
      inf = sgn;
    } else return { value: NaN, status: 'undefined' };
  }
  if (inf !== 0) return { value: inf * Infinity, status: 'diverges' };
  return { value: total, status: 'ok' };
}

/** Cola [a, ∞) de f. */
function tailIntegral(f: (x: number) => number, a: number): IntegralInfo {
  for (const R of [1e2, 1e4, 1e6]) {
    const v = f(a + R);
    if (v === Infinity || v === -Infinity) return { value: v, status: 'diverges' };
  }
  const g = (t: number): number => f(a + t / (1 - t)) / ((1 - t) * (1 - t));
  const direct = integrateRobust(g, 0, 1);
  if (direct.status === 'ok') return direct;
  // [a, a+1] y [a+1, a+20] como integrales comunes; el resto, con x = a + 19 + e^s.
  const head = [integrateRobust(f, a, a + 1), integrateRobust(f, a + 1, a + 20)];
  const tail = exponentialTail((s) => {
    const e = Math.exp(s);
    return f(a + 19 + e) * e;
  }, 200);
  if (tail.status !== 'undefined' && head.every((p) => p.status === 'ok')) {
    return tail.status === 'ok' ? { value: head[0]!.value + head[1]!.value + tail.value, status: 'ok' } : tail;
  }
  if (head.some((p) => p.status === 'diverges') && tail.status === 'ok') return head.find((p) => p.status === 'diverges')!;
  // oscilatoria: trozos de longitud π y promedios repetidos de las sumas parciales (Euler)
  for (const h of [Math.PI, 2 * Math.PI, 1]) {
    const S: number[] = [];
    let acc = 0;
    let ok = true;
    for (let k = 0; k < 120; k++) {
      const piece = integrateFinite(f, a + k * h, a + (k + 1) * h);
      if (!Number.isFinite(piece)) { ok = false; break; }
      acc += piece;
      S.push(acc);
    }
    if (!ok) continue;
    let cur = S;
    let last = NaN;
    for (let it = 0; it < 40 && cur.length > 3; it++) {
      cur = cur.slice(1).map((x, i) => (x + cur[i]!) / 2);
      last = cur[cur.length - 1]!;
    }
    const prev = cur[cur.length - 2]!;
    if (Number.isFinite(last) && Math.abs(last - prev) <= 1e-9 * Math.max(1, Math.abs(last))) {
      // debe además haber un decaimiento real: el último trozo es pequeño
      // (con trozos de un periodo, cos x integra 0 en cada uno: por eso se mira también la amplitud de f)
      const lastPiece = S[S.length - 1]! - S[S.length - 2]!;
      const amp = (x0: number): number => Math.max(...Array.from({ length: 40 }, (_, i) => Math.abs(f(x0 + ((i + 0.5) * 2 * Math.PI) / 40))));
      const decays = amp(a + 118 * h) < 0.2 * amp(a + 0.01);
      if (decays && Math.abs(lastPiece) < 0.05 * Math.max(1, Math.abs(last))) return { value: last, status: 'ok' };
    }
  }
  // divergencia: las integrales hasta a+10^k siguen creciendo
  const I = (R: number): number => integrateRobust(f, a, a + R).value;
  const i4 = I(1e4);
  const i6 = I(1e6);
  const i8 = I(1e8);
  if (Number.isFinite(i4) && Number.isFinite(i6) && Number.isFinite(i8)) {
    const d1 = i6 - i4;
    const d2 = i8 - i6;
    if (Math.abs(d2) >= 0.5 * Math.abs(d1) && Math.abs(d2) > 0.5 && Math.sign(d1) === Math.sign(d2)) {
      return { value: Math.sign(d2) * Infinity, status: 'diverges' };
    }
  }
  return { value: NaN, status: 'undefined' };
}

const flip = (f: (x: number) => number) => (x: number): number => f(-x);

/**
 * Integral definida con información de convergencia. Admite límites ±Infinity, singularidades
 * integrables y oscilaciones moderadas; reporta divergencia (`status: 'diverges'`).
 */
export function nIntegrateInfo(f: (x: number) => number, a: number, b: number): IntegralInfo {
  if (Number.isNaN(a) || Number.isNaN(b)) return { value: NaN, status: 'undefined' };
  if (a === b) return { value: 0, status: 'ok' };
  if (a > b) {
    const r = nIntegrateInfo(f, b, a);
    return { value: -r.value, status: r.status };
  }
  let r: IntegralInfo;
  if (Number.isFinite(a) && Number.isFinite(b)) r = integrateRobust(f, a, b);
  else if (Number.isFinite(a)) r = tailIntegral(f, a);
  else if (Number.isFinite(b)) r = tailIntegral(flip(f), -b);
  else {
    const left = tailIntegral(flip(f), 0);
    const right = tailIntegral(f, 0);
    if (left.status === 'ok' && right.status === 'ok') r = { value: left.value + right.value, status: 'ok' };
    else if (left.status === 'undefined' || right.status === 'undefined') r = { value: NaN, status: 'undefined' };
    else if (left.status === 'diverges' && right.status === 'diverges' && Math.sign(left.value) === Math.sign(right.value)) r = left;
    else if (left.status === 'diverges' && right.status === 'ok') r = left;
    else if (right.status === 'diverges' && left.status === 'ok') r = right;
    else r = { value: NaN, status: 'undefined' };
  }
  if (r.status === 'ok' && Math.abs(r.value) < 1e-13) return { value: 0, status: 'ok' };
  return r;
}

/** Integral definida adaptativa. Admite límites ±Infinity. NaN si no converge, diverge o no está definida. */
export function nIntegrate(f: (x: number) => number, a: number, b: number): number {
  const r = nIntegrateInfo(f, a, b);
  return r.status === 'ok' ? r.value : NaN;
}

/* ------------------------------------------------------------------ */
/*  Límites numéricos                                                   */
/* ------------------------------------------------------------------ */

type SideResult = { kind: 'finite'; value: number; err?: number } | { kind: 'inf'; sign: 1 | -1 } | { kind: 'none' };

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
  return { kind: 'finite', value: best, err: bestErr };
}

/**
 * Límite cuando h → 0⁺ mirando solo pasos moderados (h ≥ 10⁻³), para lo que se rompe con h diminutos: cancelación
 * fuerte como (e^x − 1 − x − x²/2)/(ln(1+x) − x). Exige que dos extrapolaciones independientes coincidan y que los
 * valores se acerquen de verdad; si no, NaN.
 */
function smoothLimit(g: (h: number) => number): number {
  const found: number[] = [];
  for (const h0 of [0.21, 0.157]) {
    const v: number[] = [];
    const T: number[][] = [];
    let best = NaN;
    let bestErr = Infinity;
    for (let i = 0, h = h0; i < 9; i++, h /= 2) {
      const val = g(h);
      if (!Number.isFinite(val)) break;
      v.push(val);
      T.push([val]);
      let fac = 1;
      for (let j = 1; j <= i; j++) {
        fac *= 2;
        const e = (fac * T[i]![j - 1]! - T[i - 1]![j - 1]!) / (fac - 1);
        T[i]!.push(e);
        if (i < 3 || j < 2) continue;
        const err = Math.max(Math.abs(e - T[i]![j - 1]!), Math.abs(e - T[i - 1]![j - 1]!));
        if (err < bestErr) { bestErr = err; best = e; }
      }
    }
    const scale = Math.max(1, Math.abs(best));
    if (v.length < 6 || !(bestErr <= 1e-5 * scale)) return NaN;
    for (let i = 2; i < 5; i++) {
      if (Math.abs(v[i + 1]! - best) > 0.8 * Math.abs(v[i]! - best) + 1e-7 * scale) return NaN;
    }
    found.push(best);
  }
  const [a, b] = found as [number, number];
  return Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(a)) ? (a + b) / 2 : NaN;
}

/**
 * Límite lateral. Si el método directo no decide, reintenta con pasos moderados y con cambios de variable que
 * vuelven suaves las potencias fraccionarias (h = s², s³, s⁴) y los logaritmos (h = e^(−1/s)): √n/(√n + 3), 1/ln n.
 */
function sideOrSmooth(g: (h: number) => number, h0: number): SideResult {
  const direct = sideLimit(g, h0);
  // Finito pero impreciso (∛n/(2∛n + 1)): se afina, sin salirse de lo que ya encontró el método directo.
  const rough = direct.kind === 'finite' && (direct.err ?? 0) > 1e-7 * Math.max(1, Math.abs(direct.value));
  if (direct.kind === 'inf' || (direct.kind === 'finite' && !rough)) return direct;
  const changes: ((s: number) => number)[] = [(s) => s, (s) => s * s, (s) => s ** 3, (s) => s ** 4, (s) => Math.exp(-1 / s)];
  for (const c of changes) {
    const value = smoothLimit((s) => g(c(s)));
    if (Number.isFinite(value) && !(rough && Math.abs(value - (direct as { value: number }).value) > 1e-3 * Math.max(1, Math.abs(value)))) return { kind: 'finite', value };
  }
  return direct;
}

function clean(x: number): number {
  if (Math.abs(x) < 1e-10) return 0;
  const r = Math.round(x);
  if (Math.abs(x - r) < 1e-9) return r;
  return x;
}

/**
 * Límite en +∞ de una función que se desborda (∞/∞ en `(3e^x + 1)/(2e^x - 5)` desde x ≈ 710): se busca el último
 * x con valor finito y solo se acepta si f ya se estabilizó bastante antes. Si no, NaN.
 */
function overflowLimit(f: (x: number) => number): number {
  if (Number.isFinite(f(2e4))) return NaN; // no es un desbordamiento: el límite de verdad no se pudo hallar
  let lo = 5;
  let hi = 2e4;
  if (!Number.isFinite(f(lo))) return NaN;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (Number.isFinite(f(mid))) lo = mid;
    else hi = mid;
  }
  const best = f(lo * 0.98);
  const tol = 1e-9 * Math.max(1, Math.abs(best));
  for (const q of [0.45, 0.57, 0.68, 0.81, 0.93]) if (!(Math.abs(f(lo * q) - best) <= tol)) return NaN;
  return clean(best);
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
    const v = combine(sideOrSmooth((t) => f(dir / t), 0.05));
    return Number.isNaN(v) ? overflowLimit((x) => f(dir * x)) : v;
  }
  const h0 = 0.04;
  const right = (): SideResult => sideOrSmooth((h) => f(at + h), h0);
  const left = (): SideResult => sideOrSmooth((h) => f(at - h), h0);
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
