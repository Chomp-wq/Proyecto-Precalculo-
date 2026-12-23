/**
 * Modelo y cálculos del Laboratorio (funciones puras, sin React).
 * El estado se guarda en el motor (`engine.setSetting`), así que todo es JSON simple.
 */
import {
  compile, diff, evaluate, nDeriv, nIntegrate, nLimit, simplify, tex, tryParse, variables, toExpr, formatNumber,
  type Node,
} from '@/core/math';
import type { ColorName } from '@/core/types';
import type { NotableKind } from './notable';

/* ------------------------------------------------------------------ */
/*  Estado                                                              */
/* ------------------------------------------------------------------ */

export type LabMode = 'fx' | 'param' | 'polar' | 'surface';
export type RiemannMethod = 'left' | 'right' | 'mid';

export interface LabFn {
  id: number;
  /** y = f(x); x(t) en paramétrica; r(θ) en polar; z = f(x, y) en superficie. */
  expr: string;
  /** y(t) en paramétrica. */
  expr2: string;
  color: ColorName;
  visible: boolean;
}

export interface View {
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
}

export interface LabTools {
  tangent: boolean;
  /** Punto de tangencia. */
  x0: number;
  /** Separación de la secante: 0 = tangente. */
  h: number;
  deriv: boolean;
  area: boolean;
  a: number;
  b: number;
  riemann: boolean;
  n: number;
  method: RiemannMethod;
  points: boolean;
}

export interface LabState {
  mode: LabMode;
  fns: LabFn[];
  sel: number;
  params: Record<string, number>;
  view: View;
  /** Rango del parámetro t (paramétrica) o θ (polar), como texto del motor. */
  tMin: string;
  tMax: string;
  /** Lado de la caja 3D (±). */
  box: number;
  tools: LabTools;
}

export const MAX_FNS = 4;
export const FN_COLORS: ColorName[] = ['azul', 'rojo', 'verde', 'naranja'];
export const DEFAULT_VIEW: View = { xmin: -6, xmax: 6, ymin: -5, ymax: 5 };
export const MAX_PARAMS = 6;
export const PARAM_RANGE: [number, number] = [-5, 5];

export const defaultTools = (): LabTools => ({
  tangent: false, x0: 1, h: 0, deriv: false, area: false, a: 0, b: 2, riemann: false, n: 8, method: 'left', points: false,
});

export const newFn = (id: number, expr = '', expr2 = ''): LabFn => ({
  id, expr, expr2, color: FN_COLORS[id % FN_COLORS.length]!, visible: true,
});

export function defaultState(): LabState {
  return {
    mode: 'fx',
    fns: [newFn(0, 'x^2')],
    sel: 0,
    params: {},
    view: { ...DEFAULT_VIEW },
    tMin: '0',
    tMax: '2pi',
    box: 3,
    tools: defaultTools(),
  };
}

/** Variable independiente según el modo. */
export const INDEP: Record<LabMode, string[]> = {
  fx: ['x'],
  param: ['t'],
  polar: ['theta'],
  surface: ['x', 'y'],
};

/* ------------------------------------------------------------------ */
/*  Expresiones compiladas                                              */
/* ------------------------------------------------------------------ */

export interface Compiled {
  ok: boolean;
  error?: string;
  /** Nombres libres que no son la variable independiente: parámetros. */
  free: string[];
}

const cache = new Map<string, Compiled>();

/** Analiza `expr` con las variables independientes `vars`. Nunca lanza. */
export function analyze(expr: string, vars: string[]): Compiled {
  const text = expr.trim();
  if (!text) return { ok: false, free: [] };
  const key = `${vars.join(',')}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let out: Compiled;
  const p = tryParse(text);
  if (!p.ok) out = { ok: false, error: p.error.message, free: [] };
  else {
    const free = variables(p.node).filter((v) => !vars.includes(v));
    out = { ok: true, free };
  }
  if (cache.size > 400) cache.clear();
  cache.set(key, out);
  return out;
}

/** Cierre listo para evaluar con los parámetros fijos. `null` si no se puede. */
export function bindFn(expr: string, vars: string[], params: Record<string, number>): ((...v: number[]) => number) | null {
  const a = analyze(expr, vars);
  if (!a.ok) return null;
  const names = a.free;
  const raw = compile(expr, [...vars, ...names]);
  const pv = names.map((n) => (Number.isFinite(params[n]) ? params[n]! : 1));
  if (vars.length === 1) return (x: number) => raw(x, ...pv);
  if (vars.length === 2) return (x: number, y: number) => raw(x, y, ...pv);
  return (...v: number[]) => raw(...v, ...pv);
}

/** Parámetros (nombres libres) de todas las expresiones activas, en orden alfabético. */
export function paramNames(state: Pick<LabState, 'mode' | 'fns'>): string[] {
  const vars = INDEP[state.mode];
  const set = new Set<string>();
  const fns = state.mode === 'surface' ? state.fns.slice(0, 1) : state.fns;
  for (const f of fns) {
    for (const e of state.mode === 'param' ? [f.expr, f.expr2] : [f.expr]) {
      const a = analyze(e, vars);
      for (const n of a.free) if (/^[A-Za-z]$|^[a-z]_\d+$|^(alpha|beta|gamma|lambda|mu|rho|omega|phi)$/.test(n)) set.add(n);
    }
  }
  return [...set].sort().slice(0, MAX_PARAMS);
}

/** Valores de los parámetros: conserva los previos y usa 1 para los nuevos. */
export function resolveParams(names: string[], prev: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const n of names) out[n] = Number.isFinite(prev[n]) ? prev[n]! : 1;
  return out;
}

/** Variables que no son parámetros válidos (p. ej. `y` en y = f(x)) se evalúan como parámetro 1; las listamos para avisar. */
export function unknownNames(state: Pick<LabState, 'mode' | 'fns'>): string[] {
  const vars = INDEP[state.mode];
  const ok = new Set(paramNames(state));
  const bad = new Set<string>();
  for (const f of state.fns) {
    for (const e of state.mode === 'param' ? [f.expr, f.expr2] : [f.expr]) {
      for (const n of analyze(e, vars).free) if (!ok.has(n)) bad.add(n);
    }
  }
  return [...bad];
}

/** Sustituye variables por números en un AST. */
function substitute(n: Node, map: Record<string, number>): Node {
  switch (n.k) {
    case 'var': {
      const v = map[n.name];
      if (v === undefined || !Number.isFinite(v)) return n;
      return v < 0 ? { k: 'neg', a: { k: 'num', v: -v } } : { k: 'num', v };
    }
    case 'neg': return { k: 'neg', a: substitute(n.a, map) };
    case 'fact': return { k: 'fact', a: substitute(n.a, map) };
    case 'bin': return { k: 'bin', op: n.op, a: substitute(n.a, map), b: substitute(n.b, map) };
    case 'call': return { ...n, args: n.args.map((a) => substitute(a, map)) };
    default: return n;
  }
}

/** Expresión con los parámetros ya sustituidos (para la vista 3D, que no admite parámetros). */
export function withParams(expr: string, params: Record<string, number>): string | null {
  const p = tryParse(expr);
  if (!p.ok) return null;
  return toExpr(substitute(p.node, params));
}

/* ------------------------------------------------------------------ */
/*  Derivadas                                                           */
/* ------------------------------------------------------------------ */

export interface Derivative {
  /** f′ lista para evaluar. */
  f1: (x: number) => number;
  /** f″. */
  f2: (x: number) => number;
  /** LaTeX de f′(x) (null si no se pudo derivar simbólicamente). */
  tex1: string | null;
  tex2: string | null;
}

/** ¿Vale 0 (salvo redondeo) en todos los puntos de muestra donde está definida? */
function vanishes(g: (x: number) => number): boolean {
  let seen = 0;
  for (let i = 0; i < 60; i++) {
    const y = g(-9.87 + i * 0.335);
    if (!Number.isFinite(y)) continue;
    if (Math.abs(y) > 1e-8) return false;
    seen++;
  }
  return seen > 10;
}

/** Derivada simbólica si se puede; si no, numérica. Los parámetros quedan fijos. */
export function derivatives(expr: string, params: Record<string, number>, f: (x: number) => number): Derivative {
  const a = analyze(expr, ['x']);
  const names = a.free;
  const pv = names.map((n) => (Number.isFinite(params[n]) ? params[n]! : 1));
  const num1 = (x: number) => nDeriv(f, x, 1);
  const num2 = (x: number) => nDeriv(f, x, 2);
  let d1: Node | null = null;
  let d2: Node | null = null;
  try {
    d1 = diff(expr, 'x');
    d2 = diff(d1, 'x');
  } catch {
    d1 = d1 ?? null;
  }
  let f1 = num1;
  let f2 = num2;
  let tex1: string | null = null;
  let tex2: string | null = null;
  if (d1) {
    const c = compile(d1, ['x', ...names]);
    f1 = (x) => c(x, ...pv);
    tex1 = tex(simplify(d1));
  }
  if (d2) {
    const c = compile(d2, ['x', ...names]);
    f2 = (x) => c(x, ...pv);
    tex2 = tex(simplify(d2));
    // Con |u| la segunda derivada puede quedar como una fracción enorme que en realidad vale 0.
    if (/abs|\|/.test(expr) && vanishes(f2)) tex2 = '0';
  }
  return { f1, f2, tex1, tex2 };
}

/* ------------------------------------------------------------------ */
/*  Raíces, extremos e inflexiones (ver `notable.ts`)                   */
/* ------------------------------------------------------------------ */

export { MAX_POINTS, notablePoints, type Notable, type NotableKind } from './notable';

export const NOTABLE_LABEL: Record<NotableKind, string> = {
  zero: 'Cero',
  max: 'Máximo local',
  min: 'Mínimo local',
  inflection: 'Inflexión',
};

const fin = Number.isFinite;

/* ------------------------------------------------------------------ */
/*  Área y sumas de Riemann                                             */
/* ------------------------------------------------------------------ */

export interface Rect {
  x0: number;
  x1: number;
  /** Altura con signo. */
  h: number;
}

export function riemannRects(f: (x: number) => number, a: number, b: number, n: number, method: RiemannMethod): Rect[] {
  const out: Rect[] = [];
  if (!(fin(a) && fin(b)) || n < 1) return out;
  const w = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const x0 = a + i * w;
    const x1 = x0 + w;
    const xs = method === 'left' ? x0 : method === 'right' ? x1 : (x0 + x1) / 2;
    const h = f(xs);
    out.push({ x0, x1, h: fin(h) ? h : 0 });
  }
  return out;
}

export const riemannSum = (rects: Rect[]): number => rects.reduce((s, r) => s + r.h * (r.x1 - r.x0), 0);

export const exactArea = (f: (x: number) => number, a: number, b: number): number => nIntegrate(f, a, b);

/* ------------------------------------------------------------------ */
/*  Tabla y límite                                                      */
/* ------------------------------------------------------------------ */

export interface TableRow {
  x: number;
  y: number;
}

export function valueTable(f: (x: number) => number, start: number, step: number, rows = 9): TableRow[] {
  const out: TableRow[] = [];
  for (let i = 0; i < rows; i++) {
    const x = Math.round((start + i * step) * 1e9) / 1e9;
    let y = NaN;
    try { y = f(x); } catch { /* indefinido */ }
    out.push({ x, y });
  }
  return out;
}

export interface LimitRow {
  x: number;
  y: number;
}

export interface LimitInfo {
  /** Punto al que tiende x (puede ser ±∞). */
  at: number;
  /** Valores por la izquierda y por la derecha. En el infinito solo hay una tabla: `right`. */
  left: LimitRow[];
  right: LimitRow[];
  /** Límite por la izquierda y por la derecha, y el global. */
  l: number;
  r: number;
  both: number;
}

export function limitInfo(f: (x: number) => number, c: number): LimitInfo {
  const row = (x: number): LimitRow => {
    let y = NaN;
    try { y = f(x); } catch { /* indefinido */ }
    return { x, y };
  };
  if (!fin(c)) {
    const v = nLimit(f, c);
    return { at: c, left: [], right: [1, 2, 3, 4, 5].map((k) => row(Math.sign(c) * 10 ** k)), l: v, r: v, both: v };
  }
  const hs = [0.1, 0.01, 0.001, 0.0001];
  return {
    at: c,
    left: hs.map((h) => row(c - h)),
    right: hs.map((h) => row(c + h)),
    l: nLimit(f, c, 'left'),
    r: nLimit(f, c, 'right'),
    both: nLimit(f, c, 'both'),
  };
}

/** La conclusión en palabras. */
export function limitVerdict(i: LimitInfo): string {
  const none = (rows: LimitRow[]) => rows.every((r) => Number.isNaN(r.y));
  if (!fin(i.at)) {
    if (!Number.isNaN(i.both)) return `El límite es ${fmt(i.both, 5)}.`;
    if (none(i.right)) return `La función no está definida para valores ${i.at > 0 ? 'grandes' : 'muy negativos'} de x.`;
    return 'No existe: f(x) no se acerca a ningún número.';
  }
  const side = (v: number) => (Number.isNaN(v) ? 'no se acerca a ningún número' : `tiende a ${fmt(v, 5)}`);
  const noLeft = none(i.left);
  const noRight = none(i.right);
  if (noLeft && noRight) return 'La función no está definida cerca de ahí, así que no hay límite.';
  if (noLeft) return `La función no está definida por la izquierda; por la derecha ${side(i.r)}.`;
  if (noRight) return `La función no está definida por la derecha; por la izquierda ${side(i.l)}.`;
  const same = i.l === i.r || Math.abs(i.l - i.r) < 1e-6 * Math.max(1, Math.abs(i.l));
  if (same) return `El límite es ${fmt(Number.isNaN(i.both) ? i.l : i.both, 5)}.`;
  return `No existe: por la izquierda ${side(i.l)} y por la derecha ${side(i.r)}.`;
}

/** Punto de un límite: un número o ±∞ (`inf`, `∞`, `-inf`). `null` si no se entiende. */
export function parseLimitPoint(text: string): number | null {
  if (!text.trim()) return null;
  try {
    const v = evaluate(text);
    return Number.isNaN(v) ? null : v;
  } catch {
    return null;
  }
}

/** Texto de un número para mostrar (decimal limpio con signo menos tipográfico). */
export function fmt(v: number, decimals = 4): string {
  if (Number.isNaN(v)) return 'no existe';
  if (!fin(v)) return v > 0 ? '∞' : '−∞';
  return formatNumber(v, decimals).replace('-', '−');
}

/** Lee un número escrito en sintaxis del motor (`2pi`, `-1.5`); `null` si no es válido. */
export function parseNumber(text: string): number | null {
  if (!text.trim()) return null;
  try {
    const v = evaluate(text);
    return fin(v) ? v : null;
  } catch {
    return null;
  }
}

/** Paso de deslizador que además permite caer justo en múltiplos de π/2. */
export function snapSlider(v: number, step: number): number {
  const k = Math.round(v / (Math.PI / 2));
  const exact = k * (Math.PI / 2);
  if (k !== 0 && Math.abs(exact - v) <= step / 2 + 1e-9) return exact;
  return Math.round(v * 1e9) / 1e9;
}

/** Como `fmt`, pero escribe los múltiplos de π/2 con π. */
export function fmtPi(v: number, decimals = 2): string {
  const k = Math.round(v / (Math.PI / 2));
  if (k === 0 || Math.abs(v - k * (Math.PI / 2)) > 1e-9) return fmt(v, decimals);
  const num = k % 2 === 0 ? k / 2 : k;
  const head = num === 1 ? '' : num === -1 ? '−' : String(num).replace('-', '−');
  return k % 2 === 0 ? `${head}π` : `${head}π/2`;
}

/* ------------------------------------------------------------------ */
/*  Ventana                                                             */
/* ------------------------------------------------------------------ */

/** Ventana de y que muestre lo esencial de las funciones en [xmin, xmax]. */
export function fitY(fs: ((x: number) => number)[], xmin: number, xmax: number): [number, number] | null {
  const ys: number[] = [];
  for (const f of fs) {
    for (let i = 0; i <= 240; i++) {
      let y = NaN;
      try { y = f(xmin + ((xmax - xmin) * i) / 240); } catch { /* */ }
      if (fin(y)) ys.push(y);
    }
  }
  if (ys.length < 4) return null;
  ys.sort((p, q) => p - q);
  const lo = ys[Math.floor(ys.length * 0.03)]!;
  const hi = ys[Math.ceil(ys.length * 0.97) - 1]!;
  let a = Math.min(lo, 0);
  let b = Math.max(hi, 0);
  if (b - a < 1e-6) {
    a -= 1;
    b += 1;
  }
  const m = (b - a) * 0.12;
  return [a - m, b + m];
}

export const clampView = (v: View): View => {
  const MAX = 1e7;
  const MIN = 1e-7;
  let { xmin, xmax, ymin, ymax } = v;
  if (!(xmax - xmin > MIN)) { const c = (xmin + xmax) / 2; xmin = c - MIN; xmax = c + MIN; }
  if (!(ymax - ymin > MIN)) { const c = (ymin + ymax) / 2; ymin = c - MIN; ymax = c + MIN; }
  if (xmax - xmin > MAX) { xmin = -MAX / 2; xmax = MAX / 2; }
  if (ymax - ymin > MAX) { ymin = -MAX / 2; ymax = MAX / 2; }
  return { xmin, xmax, ymin, ymax };
};

/* ------------------------------------------------------------------ */
/*  Ejemplos                                                            */
/* ------------------------------------------------------------------ */

export interface LabExample {
  id: string;
  title: string;
  hint: string;
  make: () => LabState;
}

const base = (over: Partial<LabState>): LabState => ({ ...defaultState(), ...over });
const fn = (id: number, expr: string, expr2 = ''): LabFn => newFn(id, expr, expr2);

export const EXAMPLES: LabExample[] = [
  {
    id: 'deriv',
    title: 'Compara x² y su derivada',
    hint: 'La derivada es la pendiente de la curva en cada punto.',
    make: () => base({
      fns: [fn(0, 'x^2')],
      view: { xmin: -4, xmax: 4, ymin: -3, ymax: 9 },
      tools: { ...defaultTools(), deriv: true, tangent: true, x0: 1.5 },
    }),
  },
  {
    id: 'secante',
    title: 'Secante → tangente',
    hint: 'Acerca h a 0 y mira cómo la secante se vuelve la tangente.',
    make: () => base({
      fns: [fn(0, 'x^3-3x')],
      view: { xmin: -3, xmax: 3, ymin: -5, ymax: 5 },
      tools: { ...defaultTools(), tangent: true, x0: 0.5, h: 1.5 },
    }),
  },
  {
    id: 'area-sen',
    title: 'Área de sen x',
    hint: 'El área con signo entre 0 y 2π es 0: lo de arriba cancela lo de abajo.',
    make: () => base({
      fns: [fn(0, 'sin(x)')],
      view: { xmin: -1, xmax: 7.5, ymin: -2, ymax: 2 },
      tools: { ...defaultTools(), area: true, a: 0, b: 2 * Math.PI },
    }),
  },
  {
    id: 'riemann',
    title: 'Sumas de Riemann de x²',
    hint: 'Sube n y compara la suma con el área exacta.',
    make: () => base({
      fns: [fn(0, 'x^2')],
      view: { xmin: -0.5, xmax: 3.5, ymin: -1, ymax: 10 },
      tools: { ...defaultTools(), riemann: true, a: 0, b: 3, n: 6, method: 'left' },
    }),
  },
  {
    id: 'extremos',
    title: 'Máximos, mínimos e inflexión',
    hint: 'Marca ceros, extremos locales y puntos de inflexión.',
    make: () => base({
      fns: [fn(0, 'x^3-3x')],
      view: { xmin: -3, xmax: 3, ymin: -5, ymax: 5 },
      tools: { ...defaultTools(), points: true, deriv: true },
    }),
  },
  {
    id: 'asintotas',
    title: 'Asíntotas de tan x',
    hint: 'Las ramas no se unen: hay asíntotas verticales.',
    make: () => base({
      fns: [fn(0, 'tan(x)'), fn(1, '1/x')],
      view: { xmin: -6, xmax: 6, ymin: -6, ymax: 6 },
    }),
  },
  {
    id: 'param',
    title: 'Deslizador: a·sen(b·x)',
    hint: 'Mueve a y b para ver amplitud y frecuencia.',
    make: () => base({
      fns: [fn(0, 'a*sin(b*x)')],
      params: { a: 2, b: 1 },
      view: { xmin: -7, xmax: 7, ymin: -5, ymax: 5 },
    }),
  },
  {
    id: 'lissajous',
    title: 'Curva paramétrica',
    hint: 'x(t) = sen 3t, y(t) = sen 2t.',
    make: () => base({
      mode: 'param',
      fns: [fn(0, 'sin(3t)', 'sin(2t)')],
      view: { xmin: -2, xmax: 2, ymin: -2, ymax: 2 },
    }),
  },
  {
    id: 'rosa',
    title: 'Rosa polar',
    hint: 'r = 2·cos(3θ).',
    make: () => base({
      mode: 'polar',
      fns: [fn(0, '2cos(3theta)')],
      view: { xmin: -3, xmax: 3, ymin: -3, ymax: 3 },
    }),
  },
  {
    id: 'silla',
    title: 'Superficie: silla de montar',
    hint: 'z = x² − y². Gira la figura con el dedo.',
    make: () => base({
      mode: 'surface',
      fns: [fn(0, 'x^2-y^2')],
      box: 2,
    }),
  },
];

/* ------------------------------------------------------------------ */
/*  Persistencia                                                        */
/* ------------------------------------------------------------------ */

const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d: string, max = 200): string => (typeof v === 'string' ? v.slice(0, max) : d);
const COLORS = new Set<string>(['azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian', 'gris']);

/** Reconstruye un estado válido a partir de lo guardado (o `null` si no hay nada utilizable). */
export function sanitizeState(raw: unknown): LabState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const d = defaultState();
  const mode: LabMode = r.mode === 'param' || r.mode === 'polar' || r.mode === 'surface' ? r.mode : 'fx';
  const fnsRaw = Array.isArray(r.fns) ? r.fns : [];
  const fns: LabFn[] = fnsRaw.slice(0, MAX_FNS).map((f, i) => {
    const o = (f ?? {}) as Record<string, unknown>;
    return {
      id: i,
      expr: str(o.expr, ''),
      expr2: str(o.expr2, ''),
      color: COLORS.has(String(o.color)) ? (o.color as ColorName) : FN_COLORS[i % FN_COLORS.length]!,
      visible: o.visible !== false,
    };
  });
  if (!fns.length) return null;
  const v = (r.view ?? {}) as Record<string, unknown>;
  const view = clampView({
    xmin: num(v.xmin, d.view.xmin), xmax: num(v.xmax, d.view.xmax), ymin: num(v.ymin, d.view.ymin), ymax: num(v.ymax, d.view.ymax),
  });
  const t = (r.tools ?? {}) as Record<string, unknown>;
  const dt = defaultTools();
  const tools: LabTools = {
    tangent: t.tangent === true, x0: num(t.x0, dt.x0), h: Math.max(0, num(t.h, 0)),
    deriv: t.deriv === true, area: t.area === true, a: num(t.a, dt.a), b: num(t.b, dt.b),
    riemann: t.riemann === true, n: Math.max(1, Math.min(200, Math.round(num(t.n, dt.n)))),
    method: t.method === 'right' || t.method === 'mid' ? t.method : 'left', points: t.points === true,
  };
  const params: Record<string, number> = {};
  if (r.params && typeof r.params === 'object') {
    for (const [k, val] of Object.entries(r.params as Record<string, unknown>).slice(0, 12)) {
      if (/^[A-Za-z_0-9]{1,8}$/.test(k) && typeof val === 'number' && Number.isFinite(val)) params[k] = val;
    }
  }
  return {
    mode,
    fns,
    sel: Math.max(0, Math.min(fns.length - 1, Math.round(num(r.sel, 0)))),
    params,
    view,
    tMin: str(r.tMin, d.tMin, 20),
    tMax: str(r.tMax, d.tMax, 20),
    box: [2, 3, 5, 10].includes(num(r.box, 3)) ? num(r.box, 3) : 3,
    tools,
  };
}

export const SETTING_KEY = 'lab.last';

/** Estado ya limpio para guardar (sin referencias a objetos vivos). */
export const serializeState = (s: LabState): unknown => JSON.parse(JSON.stringify(s));

/* ------------------------------------------------------------------ */
/*  Gráficas guardadas con nombre                                       */
/* ------------------------------------------------------------------ */

export const SAVED_KEY = 'lab.saved';
export const MAX_SAVED = 20;
export const MAX_NAME = 40;

export interface SavedGraph {
  id: number;
  name: string;
  state: LabState;
}

/** Lista válida a partir de lo guardado (descarta lo que no sirva). */
export function readSaved(raw: unknown): SavedGraph[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedGraph[] = [];
  for (const item of raw) {
    const o = (item ?? {}) as Record<string, unknown>;
    const state = sanitizeState(o.state);
    const name = str(o.name, '', MAX_NAME).trim();
    if (state && name) out.push({ id: out.length, name, state });
    if (out.length === MAX_SAVED) break;
  }
  return out;
}
