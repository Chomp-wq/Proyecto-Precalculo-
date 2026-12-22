/**
 * Auxiliares compartidos por los temas de la regla de la cadena (segunda mitad de «Reglas de derivación»).
 *
 * Modelo: f(x) = c · [g(x)]^p con c y p racionales y g un polinomio. Sirve para mostrar la función
 * (potencia, raíz o fracción), derivarla con la regla de la cadena y escribir la respuesta limpia
 * (sintaxis del motor y LaTeX) sin armar signos ni coeficientes a mano.
 */
import { Frac, Poly, ex, fmt } from '@/content/kit';

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);

/* -------------------------------------------------------------------------- */
/*  Ventanas de muestreo                                                       */
/* -------------------------------------------------------------------------- */

/** Intervalo donde g(x) > 0 (para muestrear respuestas con raíces); null si no hay uno razonable. */
export function posWindow(g: Poly): [number, number] | null {
  let best: [number, number] | null = null;
  let start: number | null = null;
  const step = 0.25;
  for (let x = -9; x <= 9.0001; x += step) {
    const ok = g.evalNum(x) > 0.05;
    if (ok && start === null) start = x;
    if ((!ok || x > 8.99) && start !== null) {
      const end = ok ? x : x - step;
      if (end - start >= 2.5 && (best === null || end - start > best[1] - best[0])) best = [start + 0.12, end - 0.12];
      start = null;
    }
  }
  return best;
}

/* -------------------------------------------------------------------------- */
/*  Potencia de un polinomio: c · g^p                                          */
/* -------------------------------------------------------------------------- */

export interface PowChain {
  c: Frac;
  g: Poly;
  p: Frac;
}

/** Parte de la derivada: f' = K · h · g^q, con h primitivo y de coeficiente principal positivo. */
export function derivParts(ch: PowChain): { K: Frac; h: Poly; q: Frac; dg: Poly } {
  const dg = ch.g.deriv();
  let k = dg.content();
  let h = dg.scale(Frac.ONE.div(k));
  if (h.lead.sign() < 0) {
    h = h.neg();
    k = k.neg();
  }
  return { K: ch.c.mul(ch.p).mul(k), h, q: ch.p.sub(1), dg };
}

const oneTerm = (p: Poly): boolean => p.coefs().filter((c) => !c.isZero()).length === 1;
const isOne = (p: Poly): boolean => p.degree === 0 && p.lead.equals(1);

/** Base elevada a q > 0 en LaTeX: entero → potencia; fraccionario → raíz. */
export function powPieceTex(b: string, q: Frac): string {
  const paren = String.raw`\left(${b}\right)`;
  if (q.isInt()) return q.n === 1 ? paren : `${paren}^{${q.n}}`;
  const m = q.n;
  const n = q.d;
  const inner = m === 1 ? b : `${paren}^{${m}}`;
  return n === 2 ? String.raw`\sqrt{${inner}}` : String.raw`\sqrt[${n}]{${inner}}`;
}

/** Lo mismo en sintaxis del motor. */
export function powPieceEx(b: string, q: Frac): string {
  if (q.isInt()) return q.n === 1 ? `(${b})` : `(${b})^${q.n}`;
  const m = q.n;
  const n = q.d;
  const inner = m === 1 ? `(${b})` : `(${b})^${m}`;
  return n === 2 ? `sqrt(${inner})` : `root(${n}, ${inner})`;
}

/** La función c · g^p tal como se escribiría en el pizarrón (raíz, fracción o potencia). */
export function chainTex(ch: PowChain): string {
  const gt = ch.g.toLatex('x');
  const { c, p } = ch;
  if (p.sign() > 0) return fmt.coef(c, powPieceTex(gt, p));
  const den = p.neg().equals(1) ? gt : powPieceTex(gt, p.neg());
  const sign = c.sign() < 0 ? '-' : '';
  const cn = c.abs();
  const num = cn.d === 1 ? String(cn.n) : cn.toLatex();
  return String.raw`${sign}\frac{${num}}{${den}}`;
}

/** La función en sintaxis del motor (siempre con exponentes: sirve para el oráculo). */
export function chainEx(ch: PowChain): string {
  return `(${ch.c.toExpr()})*(${ch.g.toExpr('x')})^(${ch.p.toExpr()})`;
}

/** Derivada de f lista para la respuesta: K·h·g^q con denominadores y raíces escritos como en el pizarrón. */
export function derivEx(ch: PowChain): string {
  const { K, h, q } = derivParts(ch);
  const gE = ch.g.toExpr('x');
  const num: string[] = [];
  const den: string[] = [];
  const fracCoef = K.d !== 1 && q.sign() >= 0;
  if (fracCoef) num.push(`(${K.abs().toExpr()})`);
  else if (K.n !== 1 && K.n !== -1) num.push(String(Math.abs(K.n)));
  if (!isOne(h)) num.push(oneTerm(h) ? h.toExpr('x') : `(${h.toExpr('x')})`);
  if (q.sign() > 0) num.push(powPieceEx(gE, q));
  if (K.d !== 1 && !fracCoef) den.push(String(K.d));
  if (q.sign() < 0) den.push(powPieceEx(gE, q.neg()));
  const sign = K.sign() < 0 ? '-' : '';
  const top = num.length ? num.join('*') : '1';
  if (!den.length) return `${sign}${top}`;
  return `${sign}${top}/${den.length === 1 ? den[0] : `(${den.join('*')})`}`;
}

/** Lo mismo en LaTeX. */
export function derivTex(ch: PowChain): string {
  const { K, h, q } = derivParts(ch);
  const gT = ch.g.toLatex('x');
  const num: string[] = [];
  const den: string[] = [];
  const fracCoef = K.d !== 1 && q.sign() >= 0;
  if (fracCoef) num.push(String.raw`\frac{${Math.abs(K.n)}}{${K.d}}`);
  else if (K.n !== 1 && K.n !== -1) num.push(String(Math.abs(K.n)));
  if (!isOne(h)) {
    const onlyH = num.length === 0 && q.sign() < 0;
    num.push(oneTerm(h) || onlyH ? h.toLatex('x') : String.raw`\left(${h.toLatex('x')}\right)`);
  }
  if (q.sign() > 0) num.push(powPieceTex(gT, q));
  if (K.d !== 1 && !fracCoef) den.push(String(K.d));
  if (q.sign() < 0) den.push(powPieceTex(gT, q.neg()));
  const sign = K.sign() < 0 ? '-' : '';
  const top = num.length ? num.join(' ') : '1';
  if (!den.length) return `${sign}${top}`;
  return String.raw`${sign}\frac{${top}}{${den.join(' ')}}`;
}

/** El paso «sin simplificar»: c·p·[g]^{p-1}·g′. */
export function chainRuleTex(ch: PowChain): string {
  const gT = ch.g.toLatex('x');
  const q = ch.p.sub(1);
  const power = q.isZero() ? '' : q.equals(1) ? String.raw`\left(${gT}\right)` : String.raw`\left(${gT}\right)^{${q.toLatex()}}`;
  const dgT = ch.g.deriv().toLatex('x');
  return String.raw`${fmt.coef(ch.c.mul(ch.p), power)}\cdot\left(${dgT}\right)`;
}

/** Evalúa f′(a) con exactitud (null si g(a)^q no es racional). */
export function derivAt(ch: PowChain, a: number): Frac | null {
  const dg = ch.g.deriv().eval(a);
  const v = ch.g.eval(a);
  const q = ch.p.sub(1);
  const pw = ratPow(v, q);
  return pw === null ? null : ch.c.mul(ch.p).mul(dg).mul(pw);
}

const intRoot = (n: number, d: number): number | null => {
  const rt = Math.round(Math.pow(n, 1 / d));
  return Math.pow(rt, d) === n ? rt : null;
};

/** Potencia racional exacta de un racional positivo (o cualquier racional si el exponente es entero). */
export function ratPow(v: Frac, q: Frac): Frac | null {
  if (v.isZero()) return q.sign() > 0 ? Frac.ZERO : null;
  if (q.isInt()) return v.pow(q.n);
  if (v.sign() < 0) return null;
  const rn = intRoot(v.n, q.d);
  const rd = intRoot(v.d, q.d);
  if (rn === null || rd === null) return null;
  return Frac.of(rn, rd).pow(q.n);
}

/** Entero amable con signo. */
export const sgn = (rng: { bool(p?: number): boolean }): 1 | -1 => (rng.bool() ? 1 : -1);

/** Coeficiente en sintaxis del motor. */
export const exCoef = (c: Frac, body: string): string => ex.coef(c, body);

/* ========================================================================== */
/*  Cadenas de capas: c · L0( L1( … g(x) ) ) con exp, trig, potencia, raíz      */
/* ========================================================================== */

export type TrigName = 'sin' | 'cos' | 'tan' | 'cot' | 'sec' | 'csc';

export type Layer =
  | { kind: 'exp' }
  | { kind: 'trig'; t: TrigName }
  | { kind: 'pow'; n: number }
  | { kind: 'sqrt' }
  | { kind: 'shift'; k: number };

/** f(x) = c · L0(L1(… g(x))), con g polinomio. */
export interface Chain {
  c: Frac;
  layers: Layer[];
  g: Poly;
}

const TRIG_TEX: Record<TrigName, string> = { sin: String.raw`\sen`, cos: String.raw`\cos`, tan: String.raw`\tan`, cot: String.raw`\cot`, sec: String.raw`\sec`, csc: String.raw`\csc` };

/** Una expresión ya escrita, con la información que necesitan las capas siguientes. */
export interface Rendered {
  tex: string;
  ex: string;
  isX: boolean;
  trig?: { t: TrigName; argTex: string; argEx: string; argIsX: boolean };
}

/** Trigonométrica en LaTeX: `\sen x`, `\sen\left(2x\right)`, `\sec^{2} x`. */
export function trigTex(t: TrigName, argTex: string, argIsX: boolean, pow = 1): string {
  const name = pow === 1 ? TRIG_TEX[t] : `${TRIG_TEX[t]}^{${pow}}`;
  return argIsX ? `${name} ${argTex}` : String.raw`${name}\left(${argTex}\right)`;
}

/** Trigonométrica en sintaxis del motor: `sin(2x)`, `sec(x)^2`. */
export function trigEx(t: TrigName, argEx: string, pow = 1): string {
  return pow === 1 ? `${t}(${argEx})` : `${t}(${argEx})^${pow}`;
}

const isXPoly = (g: Poly): boolean => g.degree === 1 && g.lead.equals(1) && g.coef(0).isZero();

export function baseRendered(g: Poly): Rendered {
  return { tex: g.toLatex('x'), ex: g.toExpr('x'), isX: isXPoly(g) };
}

/** Aplica una capa a su argumento. */
export function applyLayer(layer: Layer, arg: Rendered): Rendered {
  switch (layer.kind) {
    case 'exp':
      return { tex: `e^{${arg.tex}}`, ex: `e^(${arg.ex})`, isX: false };
    case 'trig':
      return {
        tex: trigTex(layer.t, arg.tex, arg.isX),
        ex: trigEx(layer.t, arg.ex),
        isX: false,
        trig: { t: layer.t, argTex: arg.tex, argEx: arg.ex, argIsX: arg.isX },
      };
    case 'pow':
      if (arg.trig) {
        const a = arg.trig;
        return { tex: trigTex(a.t, a.argTex, a.argIsX, layer.n), ex: trigEx(a.t, a.argEx, layer.n), isX: false };
      }
      return { tex: String.raw`\left(${arg.tex}\right)^{${layer.n}}`, ex: `(${arg.ex})^${layer.n}`, isX: false };
    case 'sqrt':
      return { tex: String.raw`\sqrt{${arg.tex}}`, ex: `sqrt(${arg.ex})`, isX: false };
    case 'shift':
      return layer.k > 0
        ? { tex: `${layer.k} + ${arg.tex}`, ex: `${layer.k} + ${arg.ex}`, isX: false }
        : { tex: `${arg.tex} - ${-layer.k}`, ex: `${arg.ex} - ${-layer.k}`, isX: false };
  }
}

/** args[i] = argumento de la capa i; outs[i] = capa i ya aplicada (outs[0] = f sin el coeficiente). */
export function renderChain(ch: Chain): { args: Rendered[]; outs: Rendered[] } {
  const L = ch.layers.length;
  const args: Rendered[] = new Array(L);
  const outs: Rendered[] = new Array(L);
  let cur = baseRendered(ch.g);
  for (let i = L - 1; i >= 0; i--) {
    args[i] = cur;
    outs[i] = applyLayer(ch.layers[i], cur);
    cur = outs[i];
  }
  return { args, outs };
}

/** f(x) en LaTeX. */
export function fnTex(ch: Chain): string {
  const { outs } = renderChain(ch);
  return fmt.coef(ch.c, outs[0].tex);
}

/** f(x) en sintaxis del motor (para el oráculo y las evaluaciones). */
export function fnEx(ch: Chain): string {
  const { outs } = renderChain(ch);
  return `(${ch.c.toExpr()})*(${outs[0].ex})`;
}

interface Factor {
  tex: string;
  ex: string;
  /** 0 = polinomio/constante, 1 = potencia, 2 = exponencial, 3 = trigonométrica. */
  cat: number;
  sum?: boolean;
}

export interface Dv {
  neg: boolean;
  tex: string;
  ex: string;
}

/** Derivada de la cadena, escrita limpia: coeficiente, polinomio, potencia, exponencial y trigonométricas. */
export function derivOf(ch: Chain): Dv {
  const { args, outs } = renderChain(ch);
  let c = ch.c;
  const num: Factor[] = [];
  const den: Factor[] = [];
  ch.layers.forEach((layer, i) => {
    const arg = args[i];
    const out = outs[i];
    switch (layer.kind) {
      case 'exp':
        num.push({ tex: out.tex, ex: out.ex, cat: 2 });
        break;
      case 'trig': {
        const T = (t: TrigName, pow = 1): Factor => ({ tex: trigTex(t, arg.tex, arg.isX, pow), ex: trigEx(layer.t === t ? t : t, arg.ex, pow), cat: 3 });
        switch (layer.t) {
          case 'sin':
            num.push(T('cos'));
            break;
          case 'cos':
            c = c.neg();
            num.push(T('sin'));
            break;
          case 'tan':
            num.push(T('sec', 2));
            break;
          case 'cot':
            c = c.neg();
            num.push(T('csc', 2));
            break;
          case 'sec':
            num.push(T('sec'), T('tan'));
            break;
          case 'csc':
            c = c.neg();
            num.push(T('csc'), T('cot'));
            break;
        }
        break;
      }
      case 'pow': {
        c = c.mul(layer.n);
        const m = layer.n - 1;
        if (arg.trig) {
          const a = arg.trig;
          num.push({ tex: trigTex(a.t, a.argTex, a.argIsX, m), ex: trigEx(a.t, a.argEx, m), cat: 1 });
        } else {
          num.push({ tex: m === 1 ? String.raw`\left(${arg.tex}\right)` : String.raw`\left(${arg.tex}\right)^{${m}}`, ex: m === 1 ? `(${arg.ex})` : `(${arg.ex})^${m}`, cat: 1 });
        }
        break;
      }
      case 'sqrt':
        c = c.div(2);
        den.push({ tex: out.tex, ex: out.ex, cat: 1 });
        break;
      case 'shift':
        break;
    }
  });
  const dg = ch.g.deriv();
  let k = dg.content();
  let h = dg.scale(Frac.ONE.div(k));
  if (h.lead.sign() < 0) {
    h = h.neg();
    k = k.neg();
  }
  c = c.mul(k);
  if (!isOne(h)) {
    const single = oneTerm(h);
    num.push({ tex: single ? h.toLatex('x') : String.raw`\left(${h.toLatex('x')}\right)`, ex: single ? h.toExpr('x') : `(${h.toExpr('x')})`, cat: 0, sum: !single });
  }
  const sorted = [...num].sort((a, b) => a.cat - b.cat);
  const parts: string[] = [];
  const partsEx: string[] = [];
  const denT: string[] = [];
  const denE: string[] = [];
  const fracCoef = c.d !== 1 && den.length === 0;
  if (fracCoef) {
    parts.push(String.raw`\frac{${Math.abs(c.n)}}{${c.d}}`);
    partsEx.push(`(${c.abs().toExpr()})`);
  } else if (c.n !== 1 && c.n !== -1) {
    parts.push(String(Math.abs(c.n)));
    partsEx.push(String(Math.abs(c.n)));
  }
  if (c.d !== 1 && !fracCoef) {
    denT.push(String(c.d));
    denE.push(String(c.d));
  }
  for (const f of sorted) {
    parts.push(f.tex);
    partsEx.push(f.ex);
  }
  for (const f of den) {
    denT.push(f.tex);
    denE.push(f.ex);
  }
  const topT = parts.length ? parts.join(' ') : '1';
  const topE = partsEx.length ? partsEx.join('*') : '1';
  const neg = c.sign() < 0;
  if (!denT.length) return { neg, tex: topT, ex: topE };
  return { neg, tex: String.raw`\frac{${topT}}{${denT.join(' ')}}`, ex: `${topE}/${denE.length === 1 ? denE[0] : `(${denE.join('*')})`}` };
}

/** Une términos con su signo: `a - b + c`. */
export function joinDv(items: Dv[], kind: 'tex' | 'ex'): string {
  return items.map((d, i) => (i === 0 ? (d.neg ? '-' : '') : d.neg ? ' - ' : ' + ') + d[kind]).join('');
}

/** Variables de las capas: u, v, w, s. */
export const LAYER_VARS = ['u', 'v', 'w', 's'];

/** Capa escrita en términos de su variable: e^{u}, \sen u, u^{3}, \sqrt{u}. */
export function layerTex(layer: Layer, v: string): string {
  switch (layer.kind) {
    case 'exp':
      return `e^{${v}}`;
    case 'trig':
      return `${TRIG_TEX[layer.t]} ${v}`;
    case 'pow':
      return `${v}^{${layer.n}}`;
    case 'sqrt':
      return String.raw`\sqrt{${v}}`;
    case 'shift':
      return layer.k > 0 ? `${layer.k} + ${v}` : `${v} - ${-layer.k}`;
  }
}

/** Derivada de la capa respecto a su variable. */
export function layerDTex(layer: Layer, v: string): string {
  switch (layer.kind) {
    case 'exp':
      return `e^{${v}}`;
    case 'trig': {
      const S = TRIG_TEX;
      switch (layer.t) {
        case 'sin':
          return `${S.cos} ${v}`;
        case 'cos':
          return `-${S.sin} ${v}`;
        case 'tan':
          return `${S.sec}^{2} ${v}`;
        case 'cot':
          return `-${S.csc}^{2} ${v}`;
        case 'sec':
          return `${S.sec} ${v}\\,${S.tan} ${v}`;
        case 'csc':
          return `-${S.csc} ${v}\\,${S.cot} ${v}`;
      }
      return '';
    }
    case 'pow':
      return layer.n === 2 ? `2${v}` : `${layer.n}${v}^{${layer.n - 1}}`;
    case 'sqrt':
      return String.raw`\frac{1}{2\sqrt{${v}}}`;
    case 'shift':
      return '1';
  }
}

/** Ventana donde una función es positiva (para muestrear respuestas con raíces); null si no hay una razonable. */
export function windowWhere(fn: (x: number) => number): [number, number] | null {
  let best: [number, number] | null = null;
  let start: number | null = null;
  const step = 0.25;
  for (let x = -9; x <= 9.0001; x += step) {
    const v = fn(x);
    const ok = Number.isFinite(v) && v > 0.05;
    if (ok && start === null) start = x;
    if ((!ok || x > 8.99) && start !== null) {
      const end = ok ? x : x - step;
      if (end - start >= 2.5 && (best === null || end - start > best[1] - best[0])) best = [start + 0.12, end - 0.12];
      start = null;
    }
  }
  return best;
}

/** Producto «crudo» de las derivadas de cada capa, evaluadas en su argumento, antes de ordenar. */
export function rawProductTex(ch: Chain): string {
  const { args, outs } = renderChain(ch);
  const parts: string[] = [];
  ch.layers.forEach((layer, i) => {
    const arg = args[i];
    switch (layer.kind) {
      case 'exp':
        parts.push(outs[i].tex);
        break;
      case 'trig': {
        const T = (t: TrigName, pow = 1): string => trigTex(t, arg.tex, arg.isX, pow);
        const map: Record<TrigName, string> = {
          sin: T('cos'),
          cos: `-${T('sin')}`,
          tan: T('sec', 2),
          cot: `-${T('csc', 2)}`,
          sec: `${T('sec')}\\,${T('tan')}`,
          csc: `-${T('csc')}\\,${T('cot')}`,
        };
        parts.push(map[layer.t]);
        break;
      }
      case 'pow': {
        const m = layer.n - 1;
        if (arg.trig) parts.push(`${layer.n}${trigTex(arg.trig.t, arg.trig.argTex, arg.trig.argIsX, m)}`);
        else parts.push(m === 1 ? String.raw`${layer.n}\left(${arg.tex}\right)` : String.raw`${layer.n}\left(${arg.tex}\right)^{${m}}`);
        break;
      }
      case 'sqrt':
        parts.push(String.raw`\frac{1}{2\sqrt{${arg.tex}}}`);
        break;
      case 'shift':
        break;
    }
  });
  parts.push(String.raw`\left(${ch.g.deriv().toLatex('x')}\right)`);
  const joined = parts.map((p) => (p.startsWith('-') ? String.raw`\left(${p}\right)` : p)).join(String.raw` \cdot `);
  return ch.c.equals(1) ? joined : `${fmt.coef(ch.c, '')}\\cdot ${joined}`.replace(/^\\cdot /, '');
}

/** Condiciones de muestreo de una cadena: lejos de polos de tan/sec/cot/csc y con g > 0 bajo una raíz. */
export function chainPreds(ch: Chain): ((x: number) => boolean)[] {
  const out: ((x: number) => boolean)[] = [];
  const last = ch.layers[ch.layers.length - 1];
  if (!last) return out;
  if (last.kind === 'trig' && (last.t === 'tan' || last.t === 'cot' || last.t === 'sec' || last.t === 'csc')) {
    out.push((x) => ch.g.evalNum(x) > 0.3 && ch.g.evalNum(x) < 1.2);
  }
  if (last.kind === 'sqrt') out.push((x) => ch.g.evalNum(x) > 0.05);
  return out;
}

/**
 * Ventana de muestreo para las respuestas: la más larga dentro de [lo, hi] donde se cumplen todas las
 * condiciones. Limitar |x| evita que las derivadas numéricas pierdan precisión con argumentos enormes.
 */
export function windowFor(preds: ((x: number) => boolean)[], lo = -2, hi = 2): { ok: boolean; domain?: Record<string, [number, number]> } {
  if (!preds.length) return { ok: true, domain: { x: [lo, hi] } };
  let best: [number, number] | null = null;
  let start: number | null = null;
  const stepX = 0.01;
  for (let x = lo; x <= hi + 1e-9; x += stepX) {
    const ok = preds.every((p) => p(x));
    if (ok && start === null) start = x;
    if ((!ok || x > hi - stepX / 2) && start !== null) {
      const end = ok ? x : x - stepX;
      if (end - start >= 0.2 && (best === null || end - start > best[1] - best[0])) best = [start, end];
      start = null;
    }
  }
  if (!best) return { ok: false };
  const pad = (best[1] - best[0]) * 0.08;
  return { ok: true, domain: { x: [best[0] + pad, best[1] - pad] } };
}

/** Un factor de un producto o cociente: la función y su derivada limpia. */
export interface Piece {
  tex: string;
  ex: string;
  /** Es una suma (lleva paréntesis dentro de un producto). */
  sum: boolean;
  neg: boolean;
}

export interface Fac {
  fn: Piece;
  d: Piece;
  /** Cadena que lo originó, si la hay (para mostrar la derivación con la regla de la cadena). */
  ch?: Chain;
  poly?: Poly;
  preds: ((x: number) => boolean)[];
}

const polySum = (p: Poly): boolean => p.coefs().filter((c) => !c.isZero()).length > 1;

/** Factor polinomial. */
export function facPoly(p: Poly): Fac {
  const dp = p.deriv();
  const dSum = polySum(dp);
  const dNeg = !dSum && dp.lead.sign() < 0;
  return {
    fn: { tex: p.toLatex('x'), ex: p.toExpr('x'), sum: polySum(p), neg: false },
    d: { tex: dNeg ? dp.neg().toLatex('x') : dp.toLatex('x'), ex: dNeg ? dp.neg().toExpr('x') : dp.toExpr('x'), sum: dSum, neg: dNeg },
    poly: p,
    preds: [],
  };
}

/** Factor que viene de una cadena (con c = 1). */
export function facChain(ch: Chain): Fac {
  const { outs } = renderChain(ch);
  const d = derivOf(ch);
  return {
    fn: { tex: outs[0].tex, ex: outs[0].ex, sum: false, neg: false },
    d: { tex: d.tex, ex: d.ex, sum: false, neg: d.neg },
    ch,
    preds: chainPreds(ch),
  };
}

const wrapT = (p: Piece): string => (p.sum ? String.raw`\left(${p.tex}\right)` : p.tex);
const wrapE = (p: Piece): string => (p.sum ? `(${p.ex})` : p.ex);

/** Producto de dos piezas (omite factores iguales a 1). */
export function mulPiece(a: Piece, b: Piece): Piece {
  const neg = a.neg !== b.neg;
  if (a.tex === '1' && !a.sum) return { ...b, neg };
  if (b.tex === '1' && !b.sum) return { ...a, neg };
  // Separa el coeficiente entero inicial: `3 e^{x}` = 3 · `e^{x}`.
  const split = (p: Piece): { c: number; tex: string; ex: string } => {
    if (p.sum) return { c: 1, tex: String.raw`\left(${p.tex}\right)`, ex: `(${p.ex})` };
    const mt = /^(\d+)(?: (.*))?$/.exec(p.tex);
    const me = /^(\d+)(?:\*(.*))?$/.exec(p.ex);
    if (mt && me) return { c: Number(mt[1]), tex: mt[2] ?? '', ex: me[2] ?? '' };
    return { c: 1, tex: p.tex, ex: p.ex };
  };
  const fn = (t: string): boolean => /^(e\^|\\(sen|cos|tan|cot|sec|csc))/.test(t);
  let sa = split(a);
  let sb = split(b);
  // Potencias de x contiguas: `x^{3}` · `x \left(…\right)` = `x^{4} \left(…\right)`.
  const px = (q: { tex: string; ex: string }): { k: number; tex: string; ex: string } | null => {
    const mt = /^x(?:\^\{(\d+)\})?(?: (.*))?$/.exec(q.tex);
    const me = /^x(?:\^(\d+))?(?:\*(.*))?$/.exec(q.ex);
    if (!mt || !me) return null;
    return { k: mt[1] ? Number(mt[1]) : 1, tex: mt[2] ?? '', ex: me[2] ?? '' };
  };
  const xa = px(sa);
  const xb = px(sb);
  if (xa && xb) {
    const k = xa.k + xb.k;
    const tailT = [xa.tex, xb.tex].filter((t) => t).join(' ');
    const tailE = [xa.ex, xb.ex].filter((t) => t).join('*');
    sa = { c: sa.c * sb.c, tex: `x^{${k}}${tailT ? ' ' + tailT : ''}`, ex: `x^${k}${tailE ? '*' + tailE : ''}` };
    sb = { c: 1, tex: '', ex: '' };
  } else if (sa.tex === sb.tex && /^\\(sen|cos)\\left/.test(sa.tex)) {
    // sen(3x)·sen(3x) = sen²(3x)
    sa = { c: sa.c * sb.c, tex: sa.tex.replace(/^(\\(?:sen|cos))/, '$1^{2}'), ex: `${sa.ex}*${sb.ex}` };
    sb = { c: 1, tex: '', ex: '' };
  }
  const rest = [sa, sb].filter((q) => q.tex !== '');
  rest.sort((p, q) => Number(fn(p.tex)) - Number(fn(q.tex)));
  const c = sa.c * sb.c;
  const texParts = rest.map((q) => (q.tex.includes('\\frac') ? `{${q.tex}}` : q.tex));
  const exParts = rest.map((q) => q.ex);
  const tex = [c !== 1 || rest.length === 0 ? String(c) : '', ...texParts].filter((t) => t !== '').join(' ');
  const exs = [c !== 1 || rest.length === 0 ? String(c) : '', ...exParts].filter((t) => t !== '').join('*');
  return { tex, ex: exs, sum: false, neg };
}

/** Une piezas con sus signos (a ± b ± …). */
export function joinPieces(items: Piece[], kind: 'tex' | 'ex'): string {
  return items.map((d, i) => (i === 0 ? (d.neg ? '-' : '') : d.neg ? ' - ' : ' + ') + d[kind]).join('');
}

/** Cuadrado del denominador, escrito como en el pizarrón. */
export function squareOf(v: Fac): { tex: string; ex: string } {
  if (v.poly) {
    const cs = v.poly.coefs().filter((c) => !c.isZero());
    if (cs.length === 1 && cs[0].equals(1) && v.poly.degree >= 1) return { tex: `x^{${2 * v.poly.degree}}`, ex: `x^${2 * v.poly.degree}` };
  }
  if (v.poly) return { tex: String.raw`\left(${v.fn.tex}\right)^{2}`, ex: `(${v.fn.ex})^2` };
  const ch = v.ch;
  if (ch && ch.layers.length === 1) {
    const l = ch.layers[0];
    if (l.kind === 'pow') return { tex: String.raw`\left(${ch.g.toLatex('x')}\right)^{${2 * l.n}}`, ex: `(${ch.g.toExpr('x')})^${2 * l.n}` };
    if (l.kind === 'sqrt') return { tex: ch.g.toLatex('x'), ex: `(${ch.g.toExpr('x')})` };
    if (l.kind === 'exp') return { tex: `e^{${(ch.g.scale(2)).toLatex('x')}}`, ex: `e^(${ch.g.scale(2).toExpr('x')})` };
  }
  return { tex: String.raw`\left(${v.fn.tex}\right)^{2}`, ex: `(${v.fn.ex})^2` };
}
