/*
 * SINTAXIS DE ENTRADA (lo que teclea el estudiante y lo que usan las respuestas del contenido)
 *  - Operaciones + - * / ^ !, paréntesis o corchetes, |x|, multiplicación implícita (2x, x(x+1)).
 *  - Constantes pi (π), e, inf (∞); variables de una letra o griegas, con subíndice (x_1, C_2; C1 = C_1).
 *  - Funciones con paréntesis: sqrt(x), root(3, x), abs(x), sin(x) o sen(x), log_2(x), sen^2(x).
 *  - Como en el cuaderno (trigonométricas, ln, log, log_2): sen x, 2sen x, sen 2x, sen²x, ln x^2 = ln(x^2).
 *    El argumento sin paréntesis es un solo término (número, variables, constantes y sus potencias) y se corta
 *    en + − / = , otra función o un paréntesis que cierra. Si es ambiguo (sen x/2, sen x·y, sen 2(x+1)) es un
 *    error que muestra las dos lecturas; también `sen 2√x`, `ln 5e^x` o `log2 x`. sqrt, abs, root, cbrt y exp
 *    siempre llevan paréntesis.
 */
import { MathSyntaxError } from './errors';
import {
  type ConstName,
  type FnName,
  type Node,
  hasVars,
  mkBin,
  mkCall,
  mkConst,
  mkFact,
  mkNeg,
  mkNum,
  mkVar,
} from './ast';

export interface ParseOpts {
  /** En modo complejo `i` es la unidad imaginaria (si no, es una variable más). */
  complex?: boolean;
}

/* ------------------------------------------------------------------ */
/*  Tablas de nombres                                                   */
/* ------------------------------------------------------------------ */

const FN_ALIASES: Record<string, FnName> = {
  sin: 'sin', sen: 'sin',
  cos: 'cos',
  tan: 'tan', tg: 'tan',
  cot: 'cot', ctg: 'cot',
  sec: 'sec',
  csc: 'csc', cosec: 'csc',
  asin: 'asin', asen: 'asin', arcsin: 'asin', arcsen: 'asin',
  acos: 'acos', arccos: 'acos',
  atan: 'atan', arctan: 'atan', arctg: 'atan',
  asec: 'asec', arcsec: 'asec',
  acsc: 'acsc', arccsc: 'acsc',
  acot: 'acot', arccot: 'acot',
  sinh: 'sinh', senh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  asinh: 'asinh', asenh: 'asinh', arcsinh: 'asinh', arcsenh: 'asinh',
  acosh: 'acosh', arccosh: 'acosh',
  atanh: 'atanh', arctanh: 'atanh',
  exp: 'exp',
  ln: 'ln',
  log: 'log',
  sqrt: 'sqrt', raiz: 'sqrt',
  cbrt: 'cbrt',
  root: 'root',
  abs: 'abs',
  floor: 'floor', piso: 'floor',
  sign: 'sign', sgn: 'sign',
};

/** Funciones que admiten `f^2(x)`. */
const POWERABLE = new Set<FnName>([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'asin', 'acos', 'atan', 'acot', 'asec', 'acsc',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'exp', 'ln', 'log',
]);

/** Funciones que se pueden escribir sin paréntesis, como en el cuaderno: `sen x`, `ln x`, `log_2 x`. */
const BARE = new Set<FnName>([...POWERABLE, 'logb'].filter((f) => f !== 'exp') as FnName[]);

/** Funciones que, pegadas a `sen 2`, dejan duda de si son parte del argumento. */
const OUTER_FNS = new Set<FnName>(['sqrt', 'cbrt', 'root', 'abs', 'exp']);

const GREEK_SYMBOLS: Record<string, string> = {
  'θ': 'theta', 'φ': 'phi', 'α': 'alpha', 'β': 'beta', 'γ': 'gamma',
  'λ': 'lambda', 'μ': 'mu', 'ρ': 'rho', 'ω': 'omega',
};
const GREEK_NAMES = ['theta', 'phi', 'alpha', 'beta', 'gamma', 'lambda', 'mu', 'rho', 'omega'];

type Piece = { kind: 'fn'; fn: FnName; len: number } | { kind: 'const'; name: ConstName; len: number } | { kind: 'var'; name: string; len: number };

const FN_KEYS = Object.keys(FN_ALIASES).sort((a, b) => b.length - a.length);
const OTHER_KEYS: { key: string; piece: (len: number) => Piece }[] = [
  { key: 'infinito', piece: (len) => ({ kind: 'const', name: 'inf', len }) },
  { key: 'inf', piece: (len) => ({ kind: 'const', name: 'inf', len }) },
  { key: 'pi', piece: (len) => ({ kind: 'const', name: 'pi', len }) },
  { key: 'e', piece: (len) => ({ kind: 'const', name: 'e', len }) },
  ...GREEK_NAMES.map((g) => ({ key: g, piece: (len: number): Piece => ({ kind: 'var', name: g, len }) })),
];

/** Toma el nombre conocido más largo (función, constante o griega) en la posición `p` de la corrida. */
function matchPiece(run: string, p: number): Piece {
  const ch = run[p]!;
  if (ch === 'π') return { kind: 'const', name: 'pi', len: 1 };
  if (ch === '∞') return { kind: 'const', name: 'inf', len: 1 };
  const g = GREEK_SYMBOLS[ch];
  if (g) return { kind: 'var', name: g, len: 1 };
  let best: Piece | null = null;
  for (const key of FN_KEYS) {
    if (key.length < 2) continue;
    if (run.substr(p, key.length).toLowerCase() === key) {
      best = { kind: 'fn', fn: FN_ALIASES[key]!, len: key.length };
      break;
    }
  }
  for (const o of OTHER_KEYS) {
    if (run.startsWith(o.key, p) && (!best || o.key.length > best.len)) {
      best = o.piece(o.key.length);
      break;
    }
  }
  if (best) return best;
  return { kind: 'var', name: ch, len: 1 };
}

/* ------------------------------------------------------------------ */
/*  Normalización de Unicode                                            */
/* ------------------------------------------------------------------ */

const SUP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '',
};

export function normalizeInput(s: string): string {
  let out = s
    .replace(/[×·⋅∙∗]/g, '*')
    .replace(/[÷⁄]/g, '/')
    .replace(/[−–—‒]/g, '-')
    .replace(/[   ]/g, ' ')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^' + [...m].map((c) => SUP[c] ?? c).join(''));
  // Subíndices Unicode (x₁, a₂) → x_1, a_2; `C1`, `c2` → C_1, c_2 (las constantes de integración).
  out = out.replace(/[₀-₉]+/g, (m) => '_' + [...m].map((c) => String(c.charCodeAt(0) - 0x2080)).join(''));
  out = out.replace(/(?<![A-Za-z_0-9.])([Cc])(\d+)(?![A-Za-z_.])/g, '$1_$2');
  // «arc sen(x)», «arc tan x»: separadas son las mismas inversas.
  out = out.replace(/(?<![A-Za-z])arc[ \t]+(?=(?:(?:sen|sin|cos|tan)h?|tg|cot|sec|csc)(?![A-Za-z]))/gi, 'arc');
  out = out.replace(/∛\s*(?=[([])/g, 'cbrt');
  out = out.replace(/√\s*(?=[([])/g, 'sqrt');
  out = out.replace(/√\s*(\d+(?:\.\d+)?|\.\d+|[A-Za-zθφαβγλμρω])/g, 'sqrt($1)');
  out = out.replace(/√/g, 'sqrt');
  return out;
}

/* ------------------------------------------------------------------ */
/*  Lexer                                                               */
/* ------------------------------------------------------------------ */

type Tok =
  | { t: 'num'; v: number; pos: number }
  | { t: 'var'; name: string; pos: number }
  | { t: 'const'; name: ConstName; pos: number }
  | { t: 'func'; fn: FnName; raw: string; pos: number }
  | { t: 'op'; v: '+' | '-' | '*' | '/' | '^'; pos: number }
  | { t: 'lp'; ch: '(' | '['; pos: number }
  | { t: 'rp'; ch: ')' | ']'; pos: number }
  | { t: 'bo'; pos: number }
  | { t: 'bc'; pos: number }
  | { t: 'comma'; pos: number }
  | { t: 'bang'; pos: number }
  | { t: 'eof'; pos: number };

const isRunChar = (c: string): boolean => /[A-Za-z]/.test(c) || c in GREEK_SYMBOLS || c === 'π' || c === '∞';
const isDigit = (c: string | undefined): boolean => c !== undefined && c >= '0' && c <= '9';

function lex(src: string, opts: ParseOpts): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  let barDepth = 0;
  const n = src.length;
  const operandEnd = (): boolean => {
    const l = toks[toks.length - 1];
    return !!l && (l.t === 'num' || l.t === 'var' || l.t === 'const' || l.t === 'rp' || l.t === 'bc' || l.t === 'bang');
  };
  while (i < n) {
    const c = src[i]!;
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }
    if (isDigit(c) || (c === '.' && isDigit(src[i + 1]))) {
      const start = i;
      while (isDigit(src[i])) i++;
      if (src[i] === '.') {
        i++;
        while (isDigit(src[i])) i++;
      }
      if (src[i] === '.' ) throw new MathSyntaxError('Número mal escrito: tiene dos puntos decimales', i);
      toks.push({ t: 'num', v: parseFloat(src.slice(start, i)), pos: start });
      continue;
    }
    if (isRunChar(c)) {
      let j = i;
      while (j < n && isRunChar(src[j]!)) j++;
      const run = src.slice(i, j);
      let p = 0;
      while (p < run.length) {
        const piece = matchPiece(run, p);
        const pos = i + p;
        const last = p + piece.len >= run.length;
        p += piece.len;
        if (piece.kind === 'fn') {
          const raw = run.substr(p - piece.len, piece.len);
          toks.push({ t: 'func', fn: piece.fn, raw, pos });
          if (last && src[j] === '_') {
            if (piece.fn !== 'log') throw new MathSyntaxError('Solo log lleva subíndice: log_2(x)', j);
            toks[toks.length - 1] = { t: 'func', fn: 'logb', raw, pos };
            j++;
            // base: número, una letra o (expr)
            if (isDigit(src[j]) || (src[j] === '.' && isDigit(src[j + 1]))) {
              const s0 = j;
              while (isDigit(src[j])) j++;
              if (src[j] === '.' && isDigit(src[j + 1])) { j++; while (isDigit(src[j])) j++; }
              toks.push({ t: 'num', v: parseFloat(src.slice(s0, j)), pos: s0 });
            } else if (j < n && isRunChar(src[j]!)) {
              const ch = src[j]!;
              const g = GREEK_SYMBOLS[ch];
              if (ch === 'π') toks.push({ t: 'const', name: 'pi', pos: j });
              else if (ch === 'e') toks.push({ t: 'const', name: 'e', pos: j });
              else toks.push({ t: 'var', name: g ?? ch, pos: j });
              j++;
            } else if (src[j] !== '(' && src[j] !== '[') {
              throw new MathSyntaxError('Escribe la base del logaritmo, por ejemplo log_2(x)', j);
            }
          }
        } else if (piece.kind === 'const') {
          if (piece.name === 'e' && last && src[j] === '_') throw new MathSyntaxError('Subíndice no válido después de "e"', j);
          toks.push({ t: 'const', name: piece.name, pos });
        } else {
          let name = piece.name;
          if (last && src[j] === '_') {
            j++;
            let sub = '';
            if (src[j] === '{') {
              const close = src.indexOf('}', j);
              if (close < 0) throw new MathSyntaxError('Subíndice sin cerrar', j);
              sub = src.slice(j + 1, close).replace(/\s+/g, '');
              j = close + 1;
            } else if (isDigit(src[j])) {
              const s0 = j;
              while (isDigit(src[j])) j++;
              sub = src.slice(s0, j);
            } else if (j < n && /[A-Za-z]/.test(src[j]!)) {
              sub = src[j]!;
              j++;
            }
            if (!sub) throw new MathSyntaxError('Subíndice incompleto: escribe, por ejemplo, x_1 o a_n', j);
            name += '_' + sub;
          }
          if (opts.complex && name === 'i') toks.push({ t: 'const', name: 'i', pos });
          else toks.push({ t: 'var', name, pos });
        }
      }
      i = j;
      continue;
    }
    switch (c) {
      case '+': case '-': case '*': case '/': case '^':
        toks.push({ t: 'op', v: c, pos: i }); i++; continue;
      case '(': case '[':
        toks.push({ t: 'lp', ch: c, pos: i }); i++; continue;
      case ')': case ']':
        toks.push({ t: 'rp', ch: c, pos: i }); i++; continue;
      case '{': case '}':
        throw new MathSyntaxError('Las llaves no se usan aquí; usa paréntesis ( )', i);
      case ',':
        toks.push({ t: 'comma', pos: i }); i++; continue;
      case '!':
        toks.push({ t: 'bang', pos: i }); i++; continue;
      case '|': {
        if (!operandEnd()) { toks.push({ t: 'bo', pos: i }); barDepth++; }
        else if (barDepth > 0) { toks.push({ t: 'bc', pos: i }); barDepth--; }
        else { toks.push({ t: 'bo', pos: i }); barDepth++; }
        i++; continue;
      }
      case '=':
        throw new MathSyntaxError('Aquí no va el signo =', i);
      case '_':
        throw new MathSyntaxError('Subíndice sin letra: escribe, por ejemplo, x_1', i);
      default:
        throw new MathSyntaxError(`No reconozco "${c}"`, i);
    }
  }
  toks.push({ t: 'eof', pos: n });
  return toks;
}

/* ------------------------------------------------------------------ */
/*  Parser                                                              */
/* ------------------------------------------------------------------ */

const INVERSE_HINT: Record<string, string> = {
  sin: 'arcsin(x)', cos: 'arccos(x)', tan: 'arctan(x)', cot: 'arccot(x)', sec: 'arcsec(x)', csc: 'arccsc(x)',
  sinh: 'arcsinh(x)', cosh: 'arccosh(x)', tanh: 'arctanh(x)',
};

class Parser {
  private i = 0;
  constructor(private toks: Tok[], private src: string) {}

  private cur(): Tok { return this.toks[this.i]!; }
  private peekPrev(): Tok | undefined { return this.toks[this.i - 1]; }

  parseAll(): Node {
    if (this.cur().t === 'eof') throw new MathSyntaxError('Escribe una expresión', 0);
    const node = this.parseAdd();
    const t = this.cur();
    if (t.t !== 'eof') {
      switch (t.t) {
        case 'rp': throw new MathSyntaxError('Sobra un paréntesis de cierre', t.pos);
        case 'comma': throw new MathSyntaxError('Aquí no va una coma. Para decimales usa punto, por ejemplo 3.5', t.pos);
        case 'bc': throw new MathSyntaxError('Sobra una barra | de cierre', t.pos);
        case 'bang': throw new MathSyntaxError('Factorial mal colocado', t.pos);
        default: throw new MathSyntaxError('No entiendo lo que sigue en esta posición', t.pos);
      }
    }
    return node;
  }

  private parseAdd(): Node {
    let left = this.parseMul();
    for (;;) {
      const t = this.cur();
      if (t.t === 'op' && (t.v === '+' || t.v === '-')) {
        this.i++;
        const right = this.parseMul();
        left = mkBin(t.v, left, right);
      } else return left;
    }
  }

  private startsOperand(): boolean {
    const t = this.cur();
    return t.t === 'num' || t.t === 'var' || t.t === 'const' || t.t === 'func' || t.t === 'lp' || t.t === 'bo';
  }

  private parseMul(): Node {
    let left = this.parseUnary();
    for (;;) {
      const t = this.cur();
      if (t.t === 'op' && (t.v === '*' || t.v === '/')) {
        this.i++;
        const right = this.parseUnary();
        left = mkBin(t.v, left, right);
      } else if (this.startsOperand()) {
        const right = this.parsePow();
        left = mkBin('*', left, right);
      } else return left;
    }
  }

  private parseUnary(): Node {
    const t = this.cur();
    if (t.t === 'op' && t.v === '-') {
      this.i++;
      return mkNeg(this.parseUnary());
    }
    if (t.t === 'op' && t.v === '+') {
      this.i++;
      return this.parseUnary();
    }
    return this.parsePow();
  }

  private parsePow(): Node {
    const base = this.parsePostfix();
    const t = this.cur();
    if (t.t === 'op' && t.v === '^') {
      this.i++;
      const exp = this.parseSignedPow();
      return mkBin('^', base, exp);
    }
    return base;
  }

  private parseSignedPow(): Node {
    const t = this.cur();
    if (t.t === 'op' && t.v === '-') { this.i++; return mkNeg(this.parseSignedPow()); }
    if (t.t === 'op' && t.v === '+') { this.i++; return this.parseSignedPow(); }
    return this.parsePow();
  }

  private parsePostfix(): Node {
    let a = this.parseAtom();
    while (this.cur().t === 'bang') {
      this.i++;
      a = mkFact(a);
    }
    return a;
  }

  private expectClose(open: Tok & { t: 'lp' }): void {
    const t = this.cur();
    if (t.t === 'rp') {
      const ok = (open.ch === '(' && t.ch === ')') || (open.ch === '[' && t.ch === ']');
      if (!ok) throw new MathSyntaxError('Los paréntesis y corchetes no coinciden', t.pos);
      this.i++;
      return;
    }
    if (t.t === 'comma') throw new MathSyntaxError('Aquí no va una coma. Para decimales usa punto, por ejemplo 3.5', t.pos);
    throw new MathSyntaxError('Falta cerrar un paréntesis', t.pos);
  }

  private parseAtom(): Node {
    const t = this.cur();
    switch (t.t) {
      case 'num': this.i++; return mkNum(t.v);
      case 'var': this.i++; return mkVar(t.name);
      case 'const': this.i++; return mkConst(t.name);
      case 'func': return this.parseFunc();
      case 'lp': {
        this.i++;
        if (this.cur().t === 'rp') throw new MathSyntaxError('Hay paréntesis vacíos', this.cur().pos);
        if (this.cur().t === 'eof') throw new MathSyntaxError('Falta cerrar un paréntesis', this.cur().pos);
        const inner = this.parseAdd();
        this.expectClose(t);
        return inner;
      }
      case 'bo': {
        this.i++;
        if (this.cur().t === 'bc') throw new MathSyntaxError('Las barras | | están vacías', this.cur().pos);
        const inner = this.parseAdd();
        if (this.cur().t !== 'bc') throw new MathSyntaxError('Falta cerrar la barra |', this.cur().pos);
        this.i++;
        return mkCall('abs', inner);
      }
      case 'op': {
        const prev = this.peekPrev();
        if (prev && prev.t === 'op') throw new MathSyntaxError('Hay dos operadores seguidos', t.pos);
        throw new MathSyntaxError(`Falta un valor antes de "${t.v}"`, t.pos);
      }
      case 'eof': {
        const prev = this.peekPrev();
        if (prev && prev.t === 'op') throw new MathSyntaxError(`Falta un valor después de "${prev.v}"`, t.pos);
        if (prev && prev.t === 'lp') throw new MathSyntaxError('Falta cerrar un paréntesis', t.pos);
        throw new MathSyntaxError('La expresión está incompleta', t.pos);
      }
      case 'rp': {
        const prev = this.peekPrev();
        if (prev && prev.t === 'op') throw new MathSyntaxError(`Falta un valor después de "${prev.v}"`, t.pos);
        throw new MathSyntaxError('Sobra un paréntesis de cierre', t.pos);
      }
      case 'comma':
        throw new MathSyntaxError('Aquí no va una coma. Para decimales usa punto, por ejemplo 3.5', t.pos);
      case 'bang':
        throw new MathSyntaxError('Falta un valor antes de "!"', t.pos);
      case 'bc':
        throw new MathSyntaxError('Sobra una barra | de cierre', t.pos);
    }
  }

  /** ¿`e^x`, `e^(2x)`…? Es una exponencial (otra función), no una letra más del argumento. */
  private isExpAt(k: number): boolean {
    const t = this.toks[k]!;
    const hat = this.toks[k + 1];
    return t.t === 'const' && t.name === 'e' && hat?.t === 'op' && hat.v === '^' && this.toks[k + 2]?.t !== 'num';
  }

  /** ¿Empieza aquí una raíz, un valor absoluto o una exponencial? */
  private isOuterFnAt(k: number): boolean {
    const t = this.toks[k]!;
    if (t.t === 'func') return OUTER_FNS.has(t.fn);
    return this.isExpAt(k);
  }

  private isFactorAt(k: number): boolean {
    const t = this.toks[k]!;
    // La unidad imaginaria no entra en el argumento: `sen x i` es sen(x)·i.
    if (t.t === 'const' && t.name === 'i') return false;
    return (t.t === 'num' || t.t === 'var' || t.t === 'const') && !this.isExpAt(k);
  }

  private startsBareArg(): boolean {
    let k = this.i;
    const t = this.toks[k]!;
    if (t.t === 'op' && t.v === '-') k++;
    const a = this.toks[k]!;
    return a.t === 'num' || a.t === 'var' || a.t === 'const' || a.t === 'func';
  }

  /**
   * Argumento sin paréntesis: un solo término (un número, variables y constantes con sus potencias, como `2πx^2`).
   * Se corta en + − / = , otra función o un paréntesis que cierra. Si lo que sigue podría pertenecer al argumento
   * (`sen x/2`, `sen x·y`, `sen 2(x+1)`), no se adivina: se piden paréntesis.
   */
  private parseBareArg(f: Tok & { t: 'func' }): Node {
    const t = this.cur();
    const neg = t.t === 'op' && t.v === '-';
    if (neg) this.i++;
    const from = this.cur().pos;
    const nested = this.cur().t === 'func';
    let arg = this.parsePow();
    if (!nested) {
      while (this.cur().t !== 'num' && this.isFactorAt(this.i)) arg = mkBin('*', arg, this.parsePow());
    }
    if (neg) arg = mkNeg(arg);

    const next = this.cur();
    const explicit = next.t === 'op' && (next.v === '*' || next.v === '/');
    const doubtful = explicit
      ? this.isFactorAt(this.i + 1)
      : next.t === 'num' || next.t === 'lp' || next.t === 'bo'
        // `sen 2√x`, `ln 5e^x`: tras un número o una constante, la raíz o la exponencial pegada parece del argumento.
        || (!hasVars(arg) && this.isOuterFnAt(this.i));
    if (doubtful) {
      const name = f.raw === 'sin' ? 'sen' : f.raw;
      const a = (neg ? '-' : '') + this.src.slice(from, next.pos).trim();
      if (explicit) this.i++;
      const start = this.cur().pos;
      this.parsePow();
      const rest = this.src.slice(start, this.cur().pos).trim();
      // Dos números seguidos se separan con · para que no se lean como uno solo.
      const op = explicit ? (next.v === '*' ? '·' : '/') : /^[\d.]/.test(rest) ? '·' : '';
      throw new MathSyntaxError(`Pon paréntesis para que se entienda: ¿${name}(${a})${op}${rest} o ${name}(${a}${op}${rest})?`, next.pos);
    }
    return arg;
  }

  /**
   * `log2 x`, `log2x`, `log2(x)`: el número pegado a «log» puede ser la base o parte del argumento. No se adivina.
   * (`log100` o `log2 + 1`, sin nada que multiplicar después, sí son el logaritmo del número.)
   */
  private checkGluedBase(f: Tok & { t: 'func' }): void {
    const t = this.cur();
    if (f.fn !== 'log' || t.t !== 'num' || !Number.isInteger(t.v) || t.pos !== f.pos + f.raw.length) return;
    this.i++;
    if (this.startsOperand()) {
      const base = this.src.slice(t.pos, this.cur().pos).trim();
      const start = this.cur().pos;
      this.parsePow();
      let rest = this.src.slice(start, this.cur().pos).trim();
      if (/^\([^()]*\)$/.test(rest)) rest = rest.slice(1, -1);
      const product = `${base}${/^[\d.]/.test(rest) ? '·' : ''}${rest}`;
      throw new MathSyntaxError(`Pon paréntesis para que se entienda: ¿log_${base}(${rest}) o log(${product})?`, t.pos);
    }
    this.i--;
  }

  private parseFunc(): Node {
    const f = this.cur() as Tok & { t: 'func' };
    this.i++;
    this.checkGluedBase(f);
    let base: Node | null = null;
    if (f.fn === 'logb') {
      const t = this.cur();
      if (t.t === 'num') { this.i++; base = mkNum(t.v); }
      else if (t.t === 'var') { this.i++; base = mkVar(t.name); }
      else if (t.t === 'const') { this.i++; base = mkConst(t.name); }
      else if (t.t === 'lp') {
        this.i++;
        base = this.parseAdd();
        this.expectClose(t);
      } else throw new MathSyntaxError('Escribe la base del logaritmo, por ejemplo log_2(x)', t.pos);
    }
    let power: Node | null = null;
    const hat = this.cur();
    if (hat.t === 'op' && hat.v === '^' && f.fn !== 'logb') {
      this.i++;
      const t = this.cur();
      if (t.t === 'op' && t.v === '-') {
        const hint = INVERSE_HINT[f.fn];
        throw new MathSyntaxError(
          hint ? `Para la función inversa escribe ${hint.replace('(x)', '')}(x), no ${f.raw}^-1(x)` : `Exponente no válido en ${f.raw}`,
          hat.pos,
        );
      }
      if (t.t === 'num' && Number.isInteger(t.v) && t.v >= 1 && POWERABLE.has(f.fn)) {
        power = mkNum(t.v);
        this.i++;
      } else {
        throw new MathSyntaxError(`Escribe el argumento entre paréntesis: ${f.raw}(x)^2 o ${f.raw}^2(x)`, hat.pos);
      }
    }
    const open = this.cur();
    if (open.t === 'bo' && f.fn !== 'root') {
      // ln|x|, sen|x|: las barras agrupan por sí solas.
      this.i++;
      if (this.cur().t === 'bc') throw new MathSyntaxError('Las barras | | están vacías', this.cur().pos);
      const inner = this.parseAdd();
      if (this.cur().t !== 'bc') throw new MathSyntaxError('Falta cerrar la barra |', this.cur().pos);
      this.i++;
      const arg = mkCall('abs', inner);
      const node = f.fn === 'logb' ? mkCall('logb', base!, arg) : mkCall(f.fn, arg);
      return power ? mkBin('^', node, power) : node;
    }
    if (open.t !== 'lp' && BARE.has(f.fn) && this.startsBareArg()) {
      const arg = this.parseBareArg(f);
      const node = f.fn === 'logb' ? mkCall('logb', base!, arg) : mkCall(f.fn, arg);
      return power ? mkBin('^', node, power) : node;
    }
    if (open.t !== 'lp') {
      const ex = f.fn === 'logb' ? 'log_2(x)' : f.fn === 'root' ? 'root(3, x)' : `${f.raw}(x)`;
      throw new MathSyntaxError(`Escribe el argumento entre paréntesis: ${ex}`, open.pos);
    }
    this.i++;
    if (this.cur().t === 'rp') throw new MathSyntaxError(`Falta el argumento de ${f.raw}`, this.cur().pos);
    const args: Node[] = [];
    for (;;) {
      args.push(this.parseAdd());
      if (this.cur().t === 'comma') { this.i++; continue; }
      break;
    }
    this.expectClose(open);
    let node: Node;
    if (f.fn === 'logb') {
      if (args.length !== 1) throw new MathSyntaxError('log_b solo lleva un argumento: log_2(x)', open.pos);
      node = mkCall('logb', base!, args[0]!);
    } else if (f.fn === 'root') {
      if (args.length !== 2) throw new MathSyntaxError('root necesita dos valores: root(3, x)', open.pos);
      node = mkCall('root', args[0]!, args[1]!);
    } else {
      if (args.length !== 1) throw new MathSyntaxError(`${f.raw} solo lleva un argumento. Para decimales usa punto, por ejemplo 3.5`, open.pos);
      node = mkCall(f.fn, args[0]!);
    }
    return power ? mkBin('^', node, power) : node;
  }
}

/* ------------------------------------------------------------------ */
/*  API                                                                 */
/* ------------------------------------------------------------------ */

export function parse(input: string, opts: ParseOpts = {}): Node {
  if (typeof input !== 'string') throw new MathSyntaxError('Escribe una expresión', 0);
  if (input.length > 1000) throw new MathSyntaxError('La expresión es demasiado larga', 0);
  const src = normalizeInput(input);
  const toks = lex(src, opts);
  return new Parser(toks, src).parseAll();
}

export function tryParse(
  input: string,
  opts: ParseOpts = {},
): { ok: true; node: Node } | { ok: false; error: MathSyntaxError } {
  try {
    return { ok: true, node: parse(input, opts) };
  } catch (e) {
    if (e instanceof MathSyntaxError) return { ok: false, error: e };
    return { ok: false, error: new MathSyntaxError('No se pudo interpretar la expresión', 0) };
  }
}

/** Convierte texto o nodo en nodo (con caché para textos). */
const CACHE = new Map<string, Node>();
export function toNode(expr: string | Node, opts: ParseOpts = {}): Node {
  if (typeof expr !== 'string') return expr;
  const key = (opts.complex ? 'c:' : 'r:') + expr;
  const hit = CACHE.get(key);
  if (hit) return hit;
  const node = parse(expr, opts);
  if (CACHE.size > 800) CACHE.clear();
  CACHE.set(key, node);
  return node;
}
