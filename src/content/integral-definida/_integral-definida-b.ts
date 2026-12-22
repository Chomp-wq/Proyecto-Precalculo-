/**
 * Auxiliares compartidos por los temas de «La integral» (segunda mitad):
 * teorema fundamental (parte 2), integrales indefinidas, cambio neto, sustitución,
 * sustitución en definidas y logaritmos / trigonométricas inversas.
 *
 *  - `Term`: un sumando c·f(x) de la tabla básica (potencias, seno, coseno, sec², e^x, 1/x, …).
 *  - `Piece` / `Base`: un sumando ya formateado (LaTeX y sintaxis del motor) sin armar signos a mano.
 *  - `Const`: constante exacta «racional + múltiplos de e^k, ln n y π» para valores de integrales definidas.
 *  - Sustitución: modelo `Inner` (función interior g) + `Outer` (función exterior f) y su integrando.
 */
import { Frac, ans, ex, fmt, r } from '@/content/kit';
import type { NumberAnswer } from '@/content/kit';

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);
const toF = (x: number | Frac): Frac => (x instanceof Frac ? x : Frac.of(x));

/* -------------------------------------------------------------------------- */
/*  Bases y piezas                                                             */
/* -------------------------------------------------------------------------- */

/**
 * Función «base» sin coeficiente. Si `den` existe, la base vale 1/den (se muestra como fracción
 * para que el coeficiente quede en el numerador).
 */
export interface Base {
  tex: string;
  ex: string;
  den?: string;
  exDen?: string;
}

/** Un sumando formateado: pares [coeficiente, cuerpo] para `fmt.terms` y `ex.terms`. */
export interface Piece {
  tex: [Frac, string];
  ex: [Frac, string];
}

const isAtom = (s: string): boolean => /^[\w.]+$/.test(s);

/** Sumando K·base, con la fracción armada cuando la base es 1/den. */
export function mk(K: Frac, b: Base): Piece {
  if (b.den !== undefined && b.exDen !== undefined) {
    const sg = Frac.of(K.sign());
    const a = K.abs();
    const texBody = a.d === 1 ? r`\frac{${a.n}}{${b.den}}` : r`\frac{${a.n}}{${a.d}${b.den}}`;
    const exDen = isAtom(b.exDen) ? b.exDen : `(${b.exDen})`;
    const exBody = a.d === 1 ? `${a.n}/${exDen}` : `${a.n}/(${a.d}*${exDen})`;
    return { tex: [sg, texBody], ex: [sg, exBody] };
  }
  return { tex: [K, b.tex], ex: [K, b.ex] };
}

export const piecesTex = (ps: Piece[]): string => fmt.terms(ps.map((p) => p.tex));
export const piecesEx = (ps: Piece[]): string => ex.terms(ps.map((p) => p.ex));

/** x^p (o v^p) como base: p entero, racional con raíz cuadrada/cúbica, negativo → fracción. */
export function powBase(p: Frac, v = 'x'): Base {
  if (p.isZero()) return { tex: '', ex: '' };
  const posTex = (q: Frac): string => {
    if (q.equals(1)) return v;
    if (q.isInt()) return `${v}^{${q.n}}`;
    const rad = q.d === 2 ? r`\sqrt` : q.d === 3 ? r`\sqrt[3]` : null;
    if (rad === null) throw new Error(`powBase: raíz de índice ${q.d} no soportada`);
    return q.n === 1 ? `${rad}{${v}}` : `${rad}{${v}^{${q.n}}}`;
  };
  const posEx = (q: Frac): string => (q.equals(1) ? v : q.isInt() ? `${v}^${q.n}` : `${v}^(${q.toExpr()})`);
  if (p.sign() > 0) return { tex: posTex(p), ex: posEx(p) };
  const a = p.abs();
  return { tex: '', ex: `${v}^(${p.toExpr()})`, den: posTex(a), exDen: posEx(a) };
}

/** Forma de potencia de un término x^p en LaTeX (exponente racional explícito). */
export const powFormTex = (c: Frac, p: Frac, v = 'x'): [Frac, string] => [c, p.isZero() ? '' : p.equals(1) ? v : `${v}^{${p.toLatex()}}`];

/* -------------------------------------------------------------------------- */
/*  Términos de la tabla básica                                                */
/* -------------------------------------------------------------------------- */

export type Kind = 'pow' | 'sin' | 'cos' | 'sec2' | 'csc2' | 'secTan' | 'cscCot' | 'exp' | 'inv' | 'arctan' | 'arcsin';

/** Sumando c·f(x). Para `pow`, `p` es el exponente. */
export interface Term {
  c: Frac;
  kind: Kind;
  p?: Frac;
}

export const T = {
  pow: (c: number | Frac, p: number | Frac): Term => ({ c: toF(c), kind: 'pow', p: toF(p) }),
  of: (kind: Exclude<Kind, 'pow'>, c: number | Frac = 1): Term => ({ c: toF(c), kind }),
};

/** Base de f(x) para el integrando. */
export function termBase(t: Term, v = 'x'): Base {
  switch (t.kind) {
    case 'pow':
      return powBase(t.p!, v);
    case 'sin':
      return { tex: r`\sen ${v}`, ex: `sin(${v})` };
    case 'cos':
      return { tex: r`\cos ${v}`, ex: `cos(${v})` };
    case 'sec2':
      return { tex: r`\sec^{2} ${v}`, ex: `sec(${v})^2` };
    case 'csc2':
      return { tex: r`\csc^{2} ${v}`, ex: `csc(${v})^2` };
    case 'secTan':
      return { tex: r`\sec ${v} \tan ${v}`, ex: `sec(${v})*tan(${v})` };
    case 'cscCot':
      return { tex: r`\csc ${v} \cot ${v}`, ex: `csc(${v})*cot(${v})` };
    case 'exp':
      return { tex: `e^{${v}}`, ex: `e^${v}` };
    case 'inv':
      return { tex: '', ex: `1/${v}`, den: v, exDen: v };
    case 'arctan':
      return { tex: '', ex: `1/(1+${v}^2)`, den: `1 + ${v}^{2}`, exDen: `1 + ${v}^2` };
    case 'arcsin':
      return { tex: '', ex: `1/sqrt(1-${v}^2)`, den: r`\sqrt{1 - ${v}^{2}}`, exDen: `sqrt(1 - ${v}^2)` };
  }
}

/** Integrando como piezas. */
export const termPiece = (t: Term, v = 'x'): Piece => mk(t.c, termBase(t, v));
export const termsTex = (ts: Term[], v = 'x'): string => piecesTex(ts.map((t) => termPiece(t, v)));
export const termsEx = (ts: Term[], v = 'x'): string => piecesEx(ts.map((t) => termPiece(t, v)));

/** Antiderivada (sin constante) de un término. */
export function antiPiece(t: Term, v = 'x'): Piece {
  const c = t.c;
  const base = (tex: string, e: string): Base => ({ tex, ex: e });
  switch (t.kind) {
    case 'pow': {
      if (t.p!.equals(-1)) return mk(c, base(r`\ln|${v}|`, `ln(abs(${v}))`));
      const q = t.p!.add(1);
      return mk(c.div(q), powBase(q, v));
    }
    case 'inv':
      return mk(c, base(r`\ln|${v}|`, `ln(abs(${v}))`));
    case 'sin':
      return mk(c.neg(), base(r`\cos ${v}`, `cos(${v})`));
    case 'cos':
      return mk(c, base(r`\sen ${v}`, `sin(${v})`));
    case 'sec2':
      return mk(c, base(r`\tan ${v}`, `tan(${v})`));
    case 'csc2':
      return mk(c.neg(), base(r`\cot ${v}`, `cot(${v})`));
    case 'secTan':
      return mk(c, base(r`\sec ${v}`, `sec(${v})`));
    case 'cscCot':
      return mk(c.neg(), base(r`\csc ${v}`, `csc(${v})`));
    case 'exp':
      return mk(c, base(`e^{${v}}`, `e^${v}`));
    case 'arctan':
      return mk(c, base(r`\arctan ${v}`, `arctan(${v})`));
    case 'arcsin':
      return mk(c, base(r`\arcsen ${v}`, `arcsin(${v})`));
  }
}
export const antiTex = (ts: Term[], v = 'x'): string => piecesTex(ts.map((t) => antiPiece(t, v)));
export const antiEx = (ts: Term[], v = 'x'): string => piecesEx(ts.map((t) => antiPiece(t, v)));

/* -------------------------------------------------------------------------- */
/*  Constantes exactas                                                         */
/* -------------------------------------------------------------------------- */

/** racional + Σ coef·(e^k | ln n | π). Claves: 'e', 'e^2', 'e^(-1)', 'ln(3)', 'pi'. */
export interface Const {
  rat: Frac;
  ext: Record<string, Frac>;
}

export const cConst = (rat: number | Frac = 0): Const => ({ rat: toF(rat), ext: {} });

function cPut(k: Const, key: string, c: Frac): void {
  const nx = (k.ext[key] ?? Frac.ZERO).add(c);
  if (nx.isZero()) delete k.ext[key];
  else k.ext[key] = nx;
}

export function cAdd(a: Const, b: Const, sign: 1 | -1 = 1): Const {
  const out: Const = { rat: a.rat.add(sign === 1 ? b.rat : b.rat.neg()), ext: { ...a.ext } };
  for (const [key, c] of Object.entries(b.ext)) cPut(out, key, sign === 1 ? c : c.neg());
  return out;
}
export const cSub = (a: Const, b: Const): Const => cAdd(a, b, -1);
export const cNeg = (a: Const): Const => cSub(cConst(0), a);
export const cScale = (a: Const, s: Frac): Const => {
  const out = cConst(a.rat.mul(s));
  for (const [key, c] of Object.entries(a.ext)) cPut(out, key, c.mul(s));
  return out;
};
export const cIsRational = (k: Const): boolean => Object.keys(k.ext).length === 0;

const keyVal = (key: string): number => {
  if (key === 'pi') return Math.PI;
  if (key === 'e') return Math.E;
  let m = /^e\^\(?(-?\d+)\)?$/.exec(key);
  if (m) return Math.E ** Number(m[1]);
  m = /^ln\((\d+)\)$/.exec(key);
  if (m) return Math.log(Number(m[1]));
  throw new Error(`Clave de constante desconocida: ${key}`);
};
export const cValue = (k: Const): number => Object.entries(k.ext).reduce((s, [key, c]) => s + c.toNumber() * keyVal(key), k.rat.toNumber());

const keyTex = (key: string): string => {
  if (key === 'pi') return r`\pi`;
  if (key === 'e') return 'e';
  let m = /^e\^\(?(-?\d+)\)?$/.exec(key);
  if (m) return `e^{${m[1]}}`;
  m = /^ln\((\d+)\)$/.exec(key);
  if (m) return r`\ln ${m[1]}`;
  throw new Error(`Clave de constante desconocida: ${key}`);
};

/** Orden de presentación: potencias de e (mayor primero), logaritmos, π, y al final el racional. */
function orderedKeys(k: Const): string[] {
  const rank = (key: string): number => (key.startsWith('e') ? 0 : key.startsWith('ln') ? 1 : 2);
  const eVal = (key: string): number => (key === 'e' ? 1 : Number(/-?\d+/.exec(key)?.[0] ?? 0));
  return Object.keys(k.ext).sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? eVal(b) - eVal(a) : a < b ? -1 : 1));
}

export const cTex = (k: Const): string => fmt.terms([...orderedKeys(k).map((key): [Frac, string] => [k.ext[key]!, keyTex(key)]), [k.rat, '']]);
export const cEx = (k: Const): string => ex.terms([...orderedKeys(k).map((key): [Frac, string] => [k.ext[key]!, key]), [k.rat, '']]);

/** Entre paréntesis (para restar o multiplicar) cuando tiene signo o varios términos. */
export function cParen(k: Const): string {
  const t = cTex(k);
  return t.startsWith('-') || /[+-]/.test(t.replace(/^-/, '').replace(/\^\{-/g, '')) ? r`\left(${t}\right)` : t;
}

/** Respuesta numérica exacta: fracción si es racional; si no, valor exacto con e, ln o π. */
export function cAnswer(k: Const, unit?: string): NumberAnswer {
  const opts = unit ? { unit } : {};
  return cIsRational(k) ? ans.frac(k.rat, 1, opts) : ans.exact(cEx(k), opts);
}

/* -------------------------------------------------------------------------- */
/*  Evaluar antiderivadas en un punto                                          */
/* -------------------------------------------------------------------------- */

/** Punto de evaluación: número racional, o múltiplo racional de π (`pi: true`). */
export type Pt = { pi: boolean; v: Frac };
export const P = (v: number | Frac): Pt => ({ pi: false, v: toF(v) });
export const PI = (n: number, d = 1): Pt => ({ pi: true, v: Frac.of(n, d) });
export const ptTex = (x: Pt): string => (x.pi ? fmt.pi(x.v.n, x.v.d) : fmt.num(x.v));
export const ptEx = (x: Pt): string => (x.pi ? (x.v.isZero() ? '0' : ex.pi(x.v.n, x.v.d)) : ex.num(x.v));
export const ptNum = (x: Pt): number => (x.pi ? x.v.toNumber() * Math.PI : x.v.toNumber());

/** base^q exacta (q racional); base ≥ 0 cuando q no es entero. `null` si no es exacta. */
export function exactPow(base: Frac, q: Frac): Frac | null {
  if (q.isInt()) {
    if (base.isZero() && q.n <= 0) return null;
    return base.pow(q.n);
  }
  if (base.sign() < 0) return null;
  const root = (n: number): number | null => {
    const s = Math.round(Math.pow(n, 1 / q.d));
    return s ** q.d === n ? s : null;
  };
  const rn = root(base.n);
  const rd = root(base.d);
  if (rn === null || rd === null) return null;
  return Frac.of(rn, rd).pow(q.n);
}

/** sen(vπ), cos(vπ) para v múltiplo de 1/2. */
export function trigAtPi(kind: 'sin' | 'cos', v: Frac): Frac {
  const m = v.mul(2);
  if (!m.isInt()) throw new Error('trigAtPi: ángulo no múltiplo de π/2');
  const k = ((m.n % 4) + 4) % 4;
  const table = kind === 'sin' ? [0, 1, 0, -1] : [1, 0, -1, 0];
  return Frac.of(table[k]!);
}

/** F(x) para F una antiderivada de la suma de términos (constante 0), como constante exacta. */
export function evalAnti(terms: Term[], x: Pt): Const {
  const out = cConst(0);
  for (const t of terms) {
    const c = t.c;
    if (x.pi) {
      const v = x.v;
      if (t.kind === 'sin') out.rat = out.rat.sub(c.mul(trigAtPi('cos', v)));
      else if (t.kind === 'cos') out.rat = out.rat.add(c.mul(trigAtPi('sin', v)));
      else if (t.kind === 'sec2') {
        const m = v.mul(4);
        if (!m.isInt() || Math.abs(m.n) > 1) throw new Error('evalAnti: tan fuera de ±π/4');
        out.rat = out.rat.add(c.mul(m.n));
      } else if (t.kind === 'pow' && t.p!.isZero()) cPut(out, 'pi', c.mul(v));
      else throw new Error(`evalAnti: término no soportado en modo π (${t.kind})`);
      continue;
    }
    const v = x.v;
    switch (t.kind) {
      case 'pow': {
        if (t.p!.equals(-1)) {
          if (v.equals(1)) break;
          if (!v.isInt() || v.n < 2) throw new Error('evalAnti: ln solo con enteros ≥ 1');
          cPut(out, `ln(${v.n})`, c);
          break;
        }
        const q = t.p!.add(1);
        const val = exactPow(v, q);
        if (val === null) throw new Error(`evalAnti: potencia inexacta ${v.toExpr()}^${q.toExpr()}`);
        out.rat = out.rat.add(c.div(q).mul(val));
        break;
      }
      case 'inv': {
        if (v.equals(1)) break;
        if (!v.isInt() || v.n < 2) throw new Error('evalAnti: ln solo con enteros ≥ 1');
        cPut(out, `ln(${v.n})`, c);
        break;
      }
      case 'exp': {
        if (!v.isInt()) throw new Error('evalAnti: e^x solo con enteros');
        if (v.n === 0) out.rat = out.rat.add(c);
        else cPut(out, v.n === 1 ? 'e' : v.n > 0 ? `e^${v.n}` : `e^(${v.n})`, c);
        break;
      }
      case 'arctan': {
        if (v.isZero()) break;
        if (v.equals(1)) cPut(out, 'pi', c.div(4));
        else if (v.equals(-1)) cPut(out, 'pi', c.div(-4));
        else throw new Error('evalAnti: arctan solo en 0, ±1');
        break;
      }
      default:
        throw new Error(`evalAnti: término no soportado (${t.kind})`);
    }
  }
  return out;
}

/** ∫ₐᵇ de la suma de términos = F(b) − F(a). */
export const definite = (terms: Term[], a: Pt, b: Pt): Const => cSub(evalAnti(terms, b), evalAnti(terms, a));

/* -------------------------------------------------------------------------- */
/*  Notación de integrales                                                     */
/* -------------------------------------------------------------------------- */

/** ∫ₐᵇ cuerpo dx (con paréntesis alrededor del cuerpo si `wrap`). */
export const intTex = (a: string, b: string, body: string, wrap = false, v = 'x'): string =>
  r`\int_{${a}}^{${b}} ${wrap ? r`\left(${body}\right)` : body}\,\dd ${v}`;

/** ∫ cuerpo dx. */
export const indefTex = (body: string, wrap = false, v = 'x'): string =>
  r`\int ${wrap ? r`\left(${body}\right)` : body}\,\dd ${v}`;

/** [F]ₐᵇ. */
export const barTex = (F: string, a: string, b: string): string => r`\left[ ${F} \right]_{${a}}^{${b}}`;

/** Saca la lista de términos distintos por clave (útil para evitar repetir tipos). */
export function pickDistinct<T>(rng: { shuffle<U>(l: readonly U[]): U[] }, list: readonly T[], n: number): T[] {
  return rng.shuffle(list).slice(0, n);
}

/* -------------------------------------------------------------------------- */
/*  Sustitución: función interior g y función exterior f                       */
/* -------------------------------------------------------------------------- */

/**
 * Interior g(x) con g'(x) = λ·h(x). `h` es el factor que acompaña a f(g) en el integrando
 * (`hNum` en el numerador, `hDen` en el denominador).
 */
export interface Inner {
  id: 'lin' | 'sq' | 'negsq' | 'cu' | 'qu' | 'sqrtx' | 'sinx' | 'cosx' | 'expx' | 'lnx';
  tex: string;
  ex: string;
  /** g'(x). */
  dTex: string;
  dEx: string;
  lambda: Frac;
  hNum: string;
  hNumEx: string;
  hDen: string;
  hDenEx: string;
  /** `sen`/`cos`: las potencias se escriben sen^n x. */
  trig?: 'sin' | 'cos';
  /** Solo se define para x > 0 (o g > 0 en un intervalo): usar `domain`. */
  domain?: [number, number];
  /** g(x) > 0 siempre (o en `domain`): permite exponentes fraccionarios y negativos. */
  positive: boolean;
  /** Valor exacto de u = g(x) en un punto (para cambiar los límites de integración). */
  map?: (x: Pt) => Pt;
}

const plainMap = (g: (v: Frac) => Frac) => (x: Pt): Pt => {
  if (x.pi) throw new Error('map: se esperaba un límite racional');
  return { pi: false, v: g(x.v) };
};

const noH = { hNum: '', hNumEx: '', hDen: '', hDenEx: '' };

export const Inn = {
  lin(a: number, b: number): Inner {
    const dom: [number, number] = a > 0 ? [-b / a + 0.3, -b / a + 5] : [-b / a - 5, -b / a - 0.3];
    return { id: 'lin', tex: fmt.linear(a, b), ex: ex.linear(a, b), dTex: `${a}`, dEx: `${a}`, lambda: fr(a), ...noH, domain: dom, positive: false, map: (x: Pt): Pt => (x.pi ? { pi: true, v: x.v.mul(a) } : { pi: false, v: x.v.mul(a).add(b) }) };
  },
  sq(c: number): Inner {
    return { id: 'sq', tex: fmt.terms([[1, 'x^{2}'], [c, '']]), ex: ex.terms([[1, 'x^2'], [c, '']]), dTex: '2x', dEx: '2x', lambda: fr(2), ...noH, hNum: 'x', hNumEx: 'x', positive: c > 0, map: plainMap((v) => v.mul(v).add(c)) };
  },
  negsq(c: number): Inner {
    return { id: 'negsq', tex: fmt.terms([[c, ''], [-1, 'x^{2}']]), ex: ex.terms([[c, ''], [-1, 'x^2']]), dTex: '-2x', dEx: '-2x', lambda: fr(-2), ...noH, hNum: 'x', hNumEx: 'x', positive: false, map: plainMap((v) => Frac.of(c).sub(v.mul(v))) };
  },
  cu(c: number): Inner {
    return { id: 'cu', tex: fmt.terms([[1, 'x^{3}'], [c, '']]), ex: ex.terms([[1, 'x^3'], [c, '']]), dTex: '3x^{2}', dEx: '3x^2', lambda: fr(3), ...noH, hNum: 'x^{2}', hNumEx: 'x^2', positive: false, map: plainMap((v) => v.pow(3).add(c)) };
  },
  qu(c: number): Inner {
    return { id: 'qu', tex: fmt.terms([[1, 'x^{4}'], [c, '']]), ex: ex.terms([[1, 'x^4'], [c, '']]), dTex: '4x^{3}', dEx: '4x^3', lambda: fr(4), ...noH, hNum: 'x^{3}', hNumEx: 'x^3', positive: c > 0, map: plainMap((v) => v.pow(4).add(c)) };
  },
  sqrtx(): Inner {
    return { id: 'sqrtx', tex: r`\sqrt{x}`, ex: 'sqrt(x)', dTex: r`\frac{1}{2\sqrt{x}}`, dEx: '1/(2sqrt(x))', lambda: fr(1, 2), ...noH, hDen: r`\sqrt{x}`, hDenEx: 'sqrt(x)', domain: [0.3, 6], positive: true };
  },
  sinx(): Inner {
    return { id: 'sinx', tex: r`\sen x`, ex: 'sin(x)', dTex: r`\cos x`, dEx: 'cos(x)', lambda: fr(1), ...noH, hNum: r`\cos x`, hNumEx: 'cos(x)', trig: 'sin', positive: false, map: (x: Pt): Pt => ({ pi: false, v: trigAtPi('sin', x.v) }) };
  },
  cosx(): Inner {
    return { id: 'cosx', tex: r`\cos x`, ex: 'cos(x)', dTex: r`-\sen x`, dEx: '-sin(x)', lambda: fr(-1), ...noH, hNum: r`\sen x`, hNumEx: 'sin(x)', trig: 'cos', positive: false, map: (x: Pt): Pt => ({ pi: false, v: trigAtPi('cos', x.v) }) };
  },
  expx(c: number): Inner {
    return { id: 'expx', tex: fmt.terms([[1, 'e^{x}'], [c, '']]), ex: ex.terms([[1, 'e^x'], [c, '']]), dTex: 'e^{x}', dEx: 'e^x', lambda: fr(1), ...noH, hNum: 'e^{x}', hNumEx: 'e^x', positive: c > 0 };
  },
  lnx(): Inner {
    return { id: 'lnx', tex: r`\ln x`, ex: 'ln(x)', dTex: r`\frac{1}{x}`, dEx: '1/x', lambda: fr(1), ...noH, hDen: 'x', hDenEx: 'x', domain: [1.3, 6], positive: false };
  },
};

export type Outer = { kind: 'pow'; n: Frac } | { kind: 'sin' } | { kind: 'cos' } | { kind: 'exp' } | { kind: 'sec2' };

/** g entre paréntesis salvo que sea un símbolo. */
const wrapG = (g: string): string => (/^[a-zA-Z]$/.test(g) ? g : r`\left(${g}\right)`);

/** g^e como base (e racional ≠ 0, 1): fracción si e < 0; `sen^n x` si g es trigonométrica. */
export function gPowBase(inner: Pick<Inner, 'tex' | 'ex' | 'trig'>, e: Frac, gTex = inner.tex, gEx = inner.ex): Base {
  const a = e.abs();
  const exWrap = isAtom(gEx) ? gEx : `(${gEx})`;
  const posTex = (): string => {
    if (a.equals(1)) return inner.trig && gTex === inner.tex ? (inner.trig === 'sin' ? r`\sen x` : r`\cos x`) : gTex;
    if (inner.trig && a.isInt() && gTex === inner.tex) return `${inner.trig === 'sin' ? r`\sen` : r`\cos`}^{${a.n}} x`;
    if (a.equals(Frac.of(1, 2))) return r`\sqrt{${gTex}}`;
    if (a.isInt()) return `${wrapG(gTex)}^{${a.n}}`;
    return `${wrapG(gTex)}^{${a.toLatex()}}`;
  };
  const posEx = a.equals(1) ? gEx : a.isInt() ? `${exWrap}^${a.n}` : `${exWrap}^(${a.toExpr()})`;
  if (e.sign() > 0) return { tex: posTex(), ex: e.equals(1) ? gEx : posEx };
  return { tex: '', ex: `${exWrap}^(${e.toExpr()})`, den: posTex(), exDen: posEx };
}

/** Base de f(g) con g dado (LaTeX y motor). */
export function outerBase(o: Outer, inner: Pick<Inner, 'tex' | 'ex' | 'trig'>, gTex = inner.tex, gEx = inner.ex): Base {
  switch (o.kind) {
    case 'pow':
      return gPowBase(inner, o.n, gTex, gEx);
    case 'sin':
      return { tex: r`\sen ${wrapG(gTex)}`, ex: `sin(${gEx})` };
    case 'cos':
      return { tex: r`\cos ${wrapG(gTex)}`, ex: `cos(${gEx})` };
    case 'exp':
      return { tex: `e^{${gTex}}`, ex: `e^(${gEx})` };
    case 'sec2':
      return { tex: r`\sec^{2} ${wrapG(gTex)}`, ex: `sec(${gEx})^2` };
  }
}

/** Antiderivada de f respecto de su argumento: coeficiente y base (sobre g dado). */
export function outerAnti(o: Outer, inner: Pick<Inner, 'tex' | 'ex' | 'trig'>, gTex = inner.tex, gEx = inner.ex): { c: Frac; base: Base } {
  switch (o.kind) {
    case 'pow': {
      const e = o.n.add(1);
      return { c: Frac.of(1).div(e), base: gPowBase(inner, e, gTex, gEx) };
    }
    case 'sin':
      return { c: fr(-1), base: { tex: r`\cos ${wrapG(gTex)}`, ex: `cos(${gEx})` } };
    case 'cos':
      return { c: fr(1), base: { tex: r`\sen ${wrapG(gTex)}`, ex: `sin(${gEx})` } };
    case 'exp':
      return { c: fr(1), base: { tex: `e^{${gTex}}`, ex: `e^(${gEx})` } };
    case 'sec2':
      return { c: fr(1), base: { tex: r`\tan ${wrapG(gTex)}`, ex: `tan(${gEx})` } };
  }
}

/** El integrando A·h(x)·f(g(x)) en LaTeX y en sintaxis del motor. */
export function integrand(inner: Inner, o: Outer, A: number): { tex: string; ex: string; multi: boolean } {
  const f = outerBase(o, inner);
  const numF: string[] = [];
  const denF: string[] = [];
  const numE: string[] = [];
  const denE: string[] = [];
  if (inner.hNum) {
    numF.push(inner.hNum);
    numE.push(inner.hNumEx);
  }
  if (inner.hDen) {
    denF.push(inner.hDen);
    denE.push(inner.hDenEx);
  }
  if (f.den !== undefined) {
    denF.push(f.den);
    denE.push(isAtom(f.exDen!) ? f.exDen! : `(${f.exDen})`);
  } else {
    numF.push(f.tex);
    numE.push(f.ex);
  }
  const a = Math.abs(A);
  const body = numF.reduce((acc, t) => (acc && /[A-Za-z]$/.test(acc) && /^[A-Za-z\\]/.test(t) ? `${acc}\\,${t}` : acc + t), '');
  const num = fmt.coef(a, body);
  let tex: string;
  if (denF.length) tex = r`${A < 0 ? '-' : ''}\frac{${num}}{${denF.join('')}}`;
  else tex = A < 0 ? `-${num}` : num;
  const numEx = [String(A), ...numE].join('*');
  const exs = denE.length ? `(${numEx})/(${denE.join('*')})` : numEx;
  return { tex, ex: exs, multi: false };
}

/** Respuesta de la sustitución: k·F(g(x)). Devuelve piezas para LaTeX y motor. */
export function substAnswer(inner: Inner, o: Outer, A: number): { k: Frac; piece: Piece } {
  const k = fr(A).div(inner.lambda);
  const { c, base } = outerAnti(o, inner);
  return { k, piece: mk(k.mul(c), base) };
}
