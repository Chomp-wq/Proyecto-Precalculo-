import { type FnName, type Node } from './ast';
import { type ParseOpts, toNode } from './parser';

/** Número como texto plano que el parser puede leer de vuelta (sin notación exponencial). */
export function numStr(v: number): string {
  if (!Number.isFinite(v)) return v > 0 ? 'inf' : v < 0 ? '-inf' : 'NaN';
  if (Number.isInteger(v) && Math.abs(v) < 1e21) return String(v);
  let s = String(v);
  if (/e/i.test(s)) {
    s = v.toFixed(20).replace(/0+$/, '').replace(/\.$/, '');
  }
  return s;
}

const prec = (n: Node): number => {
  switch (n.k) {
    case 'bin':
      return n.op === '+' || n.op === '-' ? 1 : n.op === '*' || n.op === '/' ? 2 : 4;
    case 'neg':
      return 3;
    case 'fact':
      return 5;
    case 'num':
      return n.v < 0 ? 3 : 6;
    default:
      return 6;
  }
};

const isNegLike = (n: Node): boolean => n.k === 'neg' || (n.k === 'num' && n.v < 0);

/* ------------------------------------------------------------------ */
/*  toExpr                                                              */
/* ------------------------------------------------------------------ */

function ex(n: Node, min: number): string {
  const p = prec(n);
  let s: string;
  switch (n.k) {
    case 'num':
      s = n.v < 0 ? '-' + numStr(-n.v) : numStr(n.v);
      break;
    case 'var':
      s = n.name;
      break;
    case 'const':
      s = n.name;
      break;
    case 'neg':
      s = '-' + ex(n.a, 4);
      break;
    case 'fact':
      s = ex(n.a, 6) + '!';
      break;
    case 'bin': {
      let lmin: number;
      let rmin: number;
      switch (n.op) {
        case '+': case '-': lmin = 1; rmin = 2; break;
        case '*': case '/': lmin = 2; rmin = 3; break;
        default: lmin = 5; rmin = 4;
      }
      const l = ex(n.a, lmin);
      let r = ex(n.b, rmin);
      if (r.startsWith('-')) r = '(' + r + ')';
      s = l + n.op + r;
      break;
    }
    case 'call': {
      if (n.fn === 'logb') {
        const b = n.args[0]!;
        const bs = b.k === 'num' && b.v >= 0 && !String(numStr(b.v)).includes('-') ? numStr(b.v)
          : b.k === 'var' && /^[A-Za-z]$/.test(b.name) ? b.name
          : '(' + ex(b, 0) + ')';
        s = `log_${bs}(${ex(n.args[1]!, 0)})`;
      } else {
        s = `${n.fn}(${n.args.map((a) => ex(a, 0)).join(', ')})`;
      }
      break;
    }
  }
  return p < min ? '(' + s + ')' : s;
}

/** Vuelve a la sintaxis del motor: `parse(toExpr(n))` conserva la estructura de `n`. */
export function toExpr(node: Node): string {
  return ex(node, 0);
}

/* ------------------------------------------------------------------ */
/*  toLatex                                                             */
/* ------------------------------------------------------------------ */

const GREEK_LATEX = new Set(['theta', 'phi', 'alpha', 'beta', 'gamma', 'lambda', 'mu', 'rho', 'omega']);

const FN_LATEX: Record<Exclude<FnName, 'sqrt' | 'cbrt' | 'root' | 'abs' | 'logb' | 'floor'>, string> = {
  sin: '\\operatorname{sen}', cos: '\\cos', tan: '\\tan', cot: '\\cot', sec: '\\sec', csc: '\\csc',
  asin: '\\operatorname{arcsen}', acos: '\\arccos', atan: '\\arctan',
  acot: '\\operatorname{arccot}', asec: '\\operatorname{arcsec}', acsc: '\\operatorname{arccsc}',
  sinh: '\\operatorname{senh}', cosh: '\\cosh', tanh: '\\tanh',
  asinh: '\\operatorname{arcsenh}', acosh: '\\operatorname{arccosh}', atanh: '\\operatorname{arctanh}',
  exp: '\\exp', ln: '\\ln', log: '\\log', sign: '\\operatorname{sgn}',
};

const SQUARE_FORM = new Set<FnName>(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinh', 'cosh', 'tanh']);

function latexVar(name: string): string {
  const [base, sub] = name.split('_') as [string, string | undefined];
  const b = GREEK_LATEX.has(base) ? '\\' + base : base;
  return sub !== undefined ? `${b}_{${sub}}` : b;
}

/** Une dos fragmentos LaTeX insertando un espacio si un comando termina en letras y sigue una letra. */
function cat(a: string, b: string): string {
  if (/\\[A-Za-z]+$/.test(a) && /^[A-Za-z]/.test(b)) return a + ' ' + b;
  return a + b;
}

const paren = (s: string): string => `\\left(${s}\\right)`;

function startsWithDigit(n: Node): boolean {
  switch (n.k) {
    case 'num': return n.v >= 0;
    case 'bin':
      if (n.op === '*' || n.op === '^') return startsWithDigit(n.a);
      return false;
    case 'fact': return startsWithDigit(n.a);
    default: return false;
  }
}

function latexNum(v: number): string {
  return numStr(v);
}

/** ¿Lo impreso empieza con un signo menos? */
function startsWithMinus(n: Node): boolean {
  switch (n.k) {
    case 'neg': return true;
    case 'num': return n.v < 0;
    case 'bin':
      if (n.op === '*' || n.op === '+' || n.op === '-') return startsWithMinus(n.a);
      if (n.op === '/') return n.a.k === 'neg';
      return false;
    default: return false;
  }
}

/** `first`: el fragmento abre la expresión (o un grupo), así que un menos inicial no necesita paréntesis. */
function lx(n: Node, first = true): string {
  switch (n.k) {
    case 'num':
      if (n.v < 0) return first ? '-' + latexNum(-n.v) : paren('-' + latexNum(-n.v));
      return latexNum(n.v);
    case 'var':
      return latexVar(n.name);
    case 'const':
      return n.name === 'pi' ? '\\pi' : n.name === 'inf' ? '\\infty' : n.name;
    case 'neg': {
      const a = n.a;
      let s: string;
      if (startsWithMinus(a)) s = '-' + paren(lx(a));
      else if (a.k === 'bin' && (a.op === '/' || a.op === '*')) s = '-' + lx(a);
      else if (prec(a) < 3) s = '-' + paren(lx(a));
      else s = '-' + lx(a);
      return first ? s : paren(s);
    }
    case 'fact': {
      const a = n.a;
      const atomic = a.k === 'num' || a.k === 'var' || a.k === 'const' || (a.k === 'call' && a.fn !== 'exp');
      return (atomic && !(a.k === 'num' && a.v < 0) ? lx(a) : paren(lx(a))) + '!';
    }
    case 'bin':
      return latexBin(n, first);
    case 'call':
      return latexCall(n);
  }
}

function latexBin(n: Extract<Node, { k: 'bin' }>, first: boolean): string {
  const { op, a, b } = n;
  switch (op) {
    case '+':
    case '-': {
      const l = lx(a, first);
      const r = prec(b) < 2 ? paren(lx(b)) : lx(b, false);
      return l + op + r;
    }
    case '/': {
      if (a.k === 'neg') {
        const f = `-\\frac{${lx(a.a)}}{${lx(b)}}`;
        return first ? f : paren(f);
      }
      return `\\frac{${lx(a)}}{${lx(b)}}`;
    }
    case '*': {
      const l = prec(a) < 2 || (!first && startsWithMinus(a)) ? paren(lx(a)) : lx(a, first);
      const r = prec(b) < 2 ? paren(lx(b)) : lx(b, false);
      const rightIsFrac = b.k === 'bin' && b.op === '/';
      if (startsWithDigit(b) || rightIsFrac) return l + '\\cdot ' + r;
      return cat(l, r);
    }
    case '^': {
      const e = lx(b);
      if (a.k === 'call' && SQUARE_FORM.has(a.fn) && b.k === 'num' && Number.isInteger(b.v) && b.v >= 2) {
        const name = FN_LATEX[a.fn as keyof typeof FN_LATEX];
        return `${name}^{${e}}${paren(lx(a.args[0]!))}`;
      }
      const needParen = a.k === 'neg' || a.k === 'bin' || a.k === 'fact' || (a.k === 'num' && a.v < 0) || (a.k === 'call' && a.fn === 'exp');
      const base = needParen ? paren(lx(a)) : lx(a);
      return `${base}^{${e}}`;
    }
  }
}

function latexCall(n: Extract<Node, { k: 'call' }>): string {
  const [a0, a1] = n.args;
  switch (n.fn) {
    case 'sqrt': return `\\sqrt{${lx(a0!)}}`;
    case 'cbrt': return `\\sqrt[3]{${lx(a0!)}}`;
    case 'root': return `\\sqrt[${lx(a0!)}]{${lx(a1!)}}`;
    case 'abs': return `\\left|${lx(a0!)}\\right|`;
    case 'floor': return `\\left\\lfloor ${lx(a0!)}\\right\\rfloor`;
    case 'exp': return a0!.k === 'num' && a0!.v === 1 ? 'e' : `e^{${lx(a0!)}}`;
    case 'logb': return `\\log_{${lx(a0!)}}${paren(lx(a1!))}`;
    default:
      return `${FN_LATEX[n.fn]}${paren(lx(a0!))}`;
  }
}

/** LaTeX que conserva la estructura escrita (sin reordenar ni simplificar). El seno se escribe "sen". */
export function toLatex(expr: string | Node, opts: ParseOpts = {}): string {
  return lx(toNode(expr, opts));
}

/** Alias para autores de contenido. */
export const tex: typeof toLatex = toLatex;
