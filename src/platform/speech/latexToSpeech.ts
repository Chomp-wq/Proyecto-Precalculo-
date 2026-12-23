/**
 * LaTeX → español hablado (puro, sin DOM).
 * Nunca pronuncia barras invertidas ni llaves: lo que no se reconoce se omite.
 */
import { parseRichText, type Block, type Inline } from '@/content-ui/richtext/parse';

/* ========================================================================== */
/*  Números                                                                    */
/* ========================================================================== */

const UNITS = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis',
  'veintisiete', 'veintiocho', 'veintinueve',
];
const TENS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const HUNDREDS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

function below1000(n: number, apocope: boolean): string {
  if (n === 100) return 'cien';
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (r) {
    if (r < 30) {
      let w = UNITS[r];
      if (apocope && r === 1) w = 'un';
      else if (apocope && r === 21) w = 'veintiún';
      parts.push(w);
    } else {
      const t = Math.floor(r / 10);
      const u = r % 10;
      if (u === 0) parts.push(TENS[t]);
      else parts.push(`${TENS[t]} y ${apocope && u === 1 ? 'un' : UNITS[u]}`);
    }
  }
  return parts.join(' ');
}

/** Entero (0 a 999 999) en palabras; fuera de rango devuelve los dígitos. */
export function numberToWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999999) return String(n);
  if (n < 30) return UNITS[n];
  if (n < 1000) return below1000(n, false);
  const th = Math.floor(n / 1000);
  const rest = n % 1000;
  const head = th === 1 ? 'mil' : `${below1000(th, true)} mil`;
  return rest ? `${head} ${below1000(rest, false)}` : head;
}

function numberToSpeech(v: string): string {
  if (v.includes('.')) {
    const [i, f] = v.split('.');
    return `${numberToSpeech(i)} punto ${f.split('').map((d) => UNITS[+d]).join(' ')}`;
  }
  if (v.length > 1 && v.startsWith('0')) return v.split('').map((d) => UNITS[+d]).join(' ');
  return numberToWords(Number(v));
}

const ORDINAL_F: Record<number, string> = { 4: 'cuarta', 5: 'quinta', 6: 'sexta', 7: 'séptima', 8: 'octava', 9: 'novena', 10: 'décima' };
const DENOM_SING: Record<number, string> = { 2: 'medio', 3: 'tercio', 4: 'cuarto', 5: 'quinto', 6: 'sexto', 7: 'séptimo', 8: 'octavo', 9: 'noveno', 10: 'décimo' };
const DENOM_PLUR: Record<number, string> = { 2: 'medios', 3: 'tercios', 4: 'cuartos', 5: 'quintos', 6: 'sextos', 7: 'séptimos', 8: 'octavos', 9: 'novenos', 10: 'décimos' };

/* ========================================================================== */
/*  Tablas                                                                     */
/* ========================================================================== */

const LETTER: Record<string, string> = {
  a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache', i: 'i', j: 'jota', k: 'ka', l: 'ele',
  m: 'eme', n: 'ene', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'doble uve',
  x: 'equis', y: 'ye', z: 'zeta',
};

const GREEK: Record<string, string> = {
  alpha: 'alfa', beta: 'beta', gamma: 'gamma', delta: 'delta', epsilon: 'épsilon', varepsilon: 'épsilon', zeta: 'zeta',
  eta: 'eta', theta: 'theta', vartheta: 'theta', iota: 'iota', kappa: 'kappa', lambda: 'lambda', mu: 'mu', nu: 'nu',
  xi: 'xi', pi: 'pi', varpi: 'pi', rho: 'rho', varrho: 'rho', sigma: 'sigma', varsigma: 'sigma', tau: 'tau',
  upsilon: 'ípsilon', phi: 'fi', varphi: 'fi', chi: 'ji', psi: 'psi', omega: 'omega',
  Gamma: 'gamma mayúscula', Delta: 'delta', Theta: 'theta mayúscula', Lambda: 'lambda mayúscula', Xi: 'xi mayúscula',
  Pi: 'pi mayúscula', Sigma: 'sigma mayúscula', Phi: 'fi mayúscula', Psi: 'psi mayúscula', Omega: 'omega mayúscula',
};

/** Funciones con nombre: se leen «seno de …». */
const FUNC: Record<string, string> = {
  sin: 'seno', sen: 'seno', cos: 'coseno', tan: 'tangente', tg: 'tangente', cot: 'cotangente', ctg: 'cotangente',
  sec: 'secante', csc: 'cosecante', cosec: 'cosecante',
  sinh: 'seno hiperbólico', senh: 'seno hiperbólico', cosh: 'coseno hiperbólico', tanh: 'tangente hiperbólica',
  coth: 'cotangente hiperbólica', sech: 'secante hiperbólica', csch: 'cosecante hiperbólica',
  arcsin: 'arcoseno', arcsen: 'arcoseno', arccos: 'arcocoseno', arctan: 'arcotangente', arctg: 'arcotangente',
  arccot: 'arcocotangente', arcsec: 'arcosecante', arccsc: 'arcocosecante',
  ln: 'logaritmo natural', log: 'logaritmo', lg: 'logaritmo', exp: 'exponencial', det: 'determinante',
  max: 'máximo', min: 'mínimo', sup: 'supremo', inf: 'ínfimo', gcd: 'máximo común divisor', mcd: 'máximo común divisor',
  mcm: 'mínimo común múltiplo', lcm: 'mínimo común múltiplo', deg: 'grado', dim: 'dimensión', ker: 'núcleo',
  sgn: 'signo', sign: 'signo', arg: 'argumento', Re: 'parte real', Im: 'parte imaginaria', Pr: 'probabilidad',
  tr: 'traza', rank: 'rango', proj: 'proyección', comp: 'componente', div: 'divergencia', rot: 'rotacional',
  curl: 'rotacional', grad: 'gradiente',
};

const BIG: Record<string, string> = {
  int: 'integral', oint: 'integral de línea cerrada', iint: 'integral doble', iiint: 'integral triple',
  sum: 'suma', prod: 'producto', lim: 'límite', limsup: 'límite superior', liminf: 'límite inferior',
  bigcup: 'unión', bigcap: 'intersección',
};

const ADDITIVE = new Set(['+', '-', 'pm', 'mp']);
const RELATIONS = new Set([
  '=', '<', '>', 'le', 'leq', 'ge', 'geq', 'ne', 'neq', 'approx', 'equiv', 'sim', 'simeq', 'cong', 'propto',
  'in', 'notin', 'subset', 'subseteq', 'supset', 'supseteq', 'to', 'rightarrow', 'Rightarrow', 'Leftrightarrow', 'iff',
  'implies', 'Leftarrow', 'leftarrow', 'mapsto', 'gets', 'll', 'gg', 'perp', 'parallel', 'mid', 'ni', 'leftrightarrow',
]);
const MULDIV = new Set(['cdot', 'times', 'div', '/', 'ast', 'star', 'bullet']);

/** Símbolos y operadores: clave (carácter o nombre del comando) → texto hablado. */
const SYM: Record<string, string> = {
  '+': 'más', '-': 'menos', '−': 'menos', '=': 'igual a', '<': 'menor que', '>': 'mayor que',
  pm: 'más menos', mp: 'menos más', cdot: 'por', times: 'por', ast: 'por', star: 'por', bullet: 'por', div: 'entre', '/': 'entre',
  ne: 'distinto de', neq: 'distinto de', le: 'menor o igual que', leq: 'menor o igual que',
  ge: 'mayor o igual que', geq: 'mayor o igual que', ll: 'mucho menor que', gg: 'mucho mayor que',
  approx: 'aproximadamente igual a', equiv: 'equivalente a', sim: 'semejante a', simeq: 'aproximadamente igual a',
  cong: 'congruente con', propto: 'proporcional a',
  in: 'pertenece a', notin: 'no pertenece a', ni: 'contiene a', subset: 'está contenido en', subseteq: 'está contenido o es igual a',
  supset: 'contiene a', supseteq: 'contiene o es igual a', cup: 'unión', cap: 'intersección', setminus: 'menos',
  emptyset: 'conjunto vacío', varnothing: 'conjunto vacío',
  forall: 'para todo', exists: 'existe', nexists: 'no existe', neg: 'no', lnot: 'no', land: 'y', wedge: 'y', lor: 'o', vee: 'o',
  therefore: 'por lo tanto', because: 'porque',
  to: 'tiende a', rightarrow: 'tiende a', longrightarrow: 'tiende a', mapsto: 'se asigna a', gets: 'tiende a',
  leftarrow: 'viene de', Rightarrow: 'entonces', implies: 'entonces', Longrightarrow: 'entonces',
  Leftarrow: 'se deduce de', Leftrightarrow: 'si y solo si', iff: 'si y solo si', leftrightarrow: 'si y solo si',
  infty: 'infinito', partial: 'parcial de', nabla: 'gradiente', ell: 'ele', hbar: 'hache barra', aleph: 'álef',
  ldots: 'puntos suspensivos', dots: 'puntos suspensivos', cdots: 'puntos suspensivos', vdots: 'puntos suspensivos',
  ddots: 'puntos suspensivos', prime: 'prima', circ: 'grados', degree: 'grados', angle: 'ángulo', triangle: 'triángulo',
  perp: 'perpendicular a', parallel: 'paralela a', mid: 'tal que', '%': 'por ciento', '!': 'factorial', ',': ',', ';': ',',
  ':': ':', '.': '.', '?': '', '|': 'barra', '\\\\': ';', '&': ',', '*': 'por', "'": 'prima',
  '(': 'abre paréntesis', ')': 'cierra paréntesis', '[': 'abre corchete', ']': 'cierra corchete',
  lbrace: 'abre llave', rbrace: 'cierra llave', '{': 'abre llave', '}': 'cierra llave', langle: 'abre ángulo', rangle: 'cierra ángulo',
  oplus: 'más', otimes: 'por', dagger: '', checkmark: '', quad: '', qquad: '',
};

const SET_NAMES: Record<string, string> = { R: 'los reales', N: 'los naturales', Z: 'los enteros', Q: 'los racionales', C: 'los complejos' };
const SET_LETTER: Record<string, string> = { R: 'erre', N: 'ene', Z: 'zeta', Q: 'cu', C: 'ce' };

/** Comandos sin efecto (espacios, tamaños, estilos). */
const IGNORE = new Set([
  ',', ';', ':', '!', ' ', 'quad', 'qquad', 'displaystyle', 'textstyle', 'scriptstyle', 'scriptscriptstyle', 'limits',
  'nolimits', 'bigl', 'bigr', 'Bigl', 'Bigr', 'biggl', 'biggr', 'Biggl', 'Biggr', 'big', 'Big', 'bigg', 'Bigg', 'middle',
  'hline', 'cr', 'hfill', 'noindent', 'nonumber', 'notag', 'relax', 'mathstrut', 'strut', 'dag', 'ddag', 'hspace', 'vspace',
]);
/** Comandos cuyo argumento se lee tal cual. */
const TRANSPARENT = new Set([
  'azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian', 'gris', 'boxed', 'cancel', 'bcancel', 'xcancel', 'underline',
  'mathbf', 'mathit', 'mathsf', 'mathtt', 'mathcal', 'mathscr', 'mathfrak', 'boldsymbol', 'bm', 'mathrm', 'operatorname',
  'underbrace', 'overbrace', 'substack', 'mathop', 'mathbin', 'mathrel', 'displaylines', 'fbox', 'framebox',
]);
/** Comandos con un primer argumento (color, clase) que se descarta. */
const SKIP_FIRST = new Set(['textcolor', 'htmlClass', 'colorbox', 'htmlStyle', 'htmlId', 'class', 'style']);
const SKIP_ONLY = new Set(['color', 'pagecolor']);
const DROP_ARG = new Set(['phantom', 'hphantom', 'vphantom', 'label', 'tag', 'hspace', 'vspace', 'rule', 'kern']);
const ACCENT: Record<string, string> = {
  vec: 'vector', overrightarrow: 'vector', hat: 'gorro', widehat: 'gorro', bar: 'barra', overline: 'barra',
  dot: 'punto', ddot: 'doble punto', tilde: 'tilde', widetilde: 'tilde', mathring: 'círculo',
};
/** Comandos cuyo argumento entre llaves se captura como texto crudo. */
const RAW_TEXT = new Set(['text', 'textrm', 'textbf', 'textit', 'textsf', 'texttt', 'mbox', 'hbox', 'mathrm', 'mathbb', 'operatorname', 'begin', 'end']);

/* ========================================================================== */
/*  Léxico                                                                     */
/* ========================================================================== */

type Tok = { k: 'cmd' | 'ch'; v: string } | { k: 'raw'; v: string; cmd: string };

function readBalanced(src: string, from: number): { raw: string; end: number } | null {
  if (src[from] !== '{') return null;
  let depth = 0;
  for (let i = from; i < src.length; i++) {
    if (src[i] === '\\') i++;
    else if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) return { raw: src.slice(from + 1, i), end: i + 1 };
    }
  }
  return null;
}

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
    } else if (c === '\\') {
      const m = /^[A-Za-z]+/.exec(src.slice(i + 1));
      if (m) {
        const name = m[0];
        i += 1 + name.length;
        if (src[i] === '*') i++;
        if (RAW_TEXT.has(name)) {
          let j = i;
          while (j < src.length && /\s/.test(src[j])) j++;
          const g = readBalanced(src, j);
          // `\mathrm` y `\operatorname` solo se capturan si el contenido son letras.
          if (g && (name === 'text' || /^[^\\{}]*$/.test(g.raw))) {
            if (name === 'begin' || name === 'end') toks.push({ k: 'cmd', v: name });
            toks.push({ k: 'raw', v: g.raw, cmd: name });
            i = g.end;
            continue;
          }
        }
        toks.push({ k: 'cmd', v: name });
      } else if (i + 1 < src.length) {
        toks.push({ k: 'cmd', v: src[i + 1] });
        i += 2;
      } else i++;
    } else {
      toks.push({ k: 'ch', v: c });
      i++;
    }
  }
  return toks;
}

/* ========================================================================== */
/*  Árbol                                                                      */
/* ========================================================================== */

interface Scripts {
  sup?: Node[];
  sub?: Node[];
  primes?: number;
}
type Node = Scripts &
  (
    | { k: 'num'; v: string }
    | { k: 'var'; v: string }
    | { k: 'greek'; v: string }
    | { k: 'sym'; v: string }
    | { k: 'text'; v: string }
    | { k: 'set'; v: string }
    | { k: 'group'; body: Node[] }
    | { k: 'paren'; body: Node[]; kind: 'round' | 'square' | 'brace' | 'angle' }
    | { k: 'interval'; body: Node[]; open: string; close: string }
    | { k: 'abs'; body: Node[]; norm: boolean }
    | { k: 'frac'; n: Node[]; d: Node[] }
    | { k: 'binom'; n: Node[]; d: Node[] }
    | { k: 'sqrt'; idx?: Node[]; body: Node[] }
    | { k: 'func'; name: string }
    | { k: 'big'; name: string }
    | { k: 'accent'; kind: string; body: Node[] }
    | { k: 'env'; name: string; body: Node[] }
    | { k: 'eval'; body: Node[] }
  );

const isCh = (t: Tok | undefined, v?: string): boolean => !!t && t.k === 'ch' && (v === undefined || t.v === v);
const isCmd = (t: Tok | undefined, v: string): boolean => !!t && t.k === 'cmd' && t.v === v;

class Parser {
  private p = 0;
  constructor(private toks: Tok[]) {}

  parseAll(): Node[] {
    return this.seq();
  }

  private seq(stopAtBrace = false): Node[] {
    const out: Node[] = [];
    while (this.p < this.toks.length) {
      const t = this.toks[this.p];
      if (stopAtBrace && isCh(t, '}')) break;
      const n = this.atom();
      if (n) out.push(n);
    }
    return out;
  }

  /** Argumento de comando: un grupo `{…}` o un solo símbolo. */
  private arg(): Node[] {
    const t = this.toks[this.p];
    if (!t) return [];
    if (isCh(t, '{')) {
      this.p++;
      const body = this.seq(true);
      if (isCh(this.toks[this.p], '}')) this.p++;
      return body;
    }
    if (t.k === 'ch' && /[0-9]/.test(t.v)) {
      this.p++;
      return [{ k: 'num', v: t.v }];
    }
    const n = this.atom(true);
    return n ? [n] : [];
  }

  private scripts(n: Node): Node {
    for (;;) {
      const t = this.toks[this.p];
      if (isCh(t, "'")) {
        this.p++;
        n.primes = (n.primes ?? 0) + 1;
      } else if (isCh(t, '^')) {
        this.p++;
        const a = this.arg();
        if (a.length > 0 && a.every((x) => x.k === 'sym' && x.v === 'prime')) n.primes = (n.primes ?? 0) + a.length;
        else n.sup = (n.sup ?? []).concat(a);
      } else if (isCh(t, '_')) {
        this.p++;
        n.sub = (n.sub ?? []).concat(this.arg());
      } else break;
    }
    return n;
  }

  /** Índice del cierre de `open` a partir de `from` (tokens), o -1. */
  private findClose(from: number, open: string, close: string): number {
    let depth = 0;
    for (let i = from; i < this.toks.length; i++) {
      const t = this.toks[i];
      if (isCh(t, '{')) {
        let d = 0;
        for (; i < this.toks.length; i++) {
          if (isCh(this.toks[i], '{')) d++;
          else if (isCh(this.toks[i], '}') && --d === 0) break;
        }
      } else if (isCh(t, open)) depth++;
      else if (isCh(t, close)) {
        if (depth === 0) return i;
        depth--;
      }
    }
    return -1;
  }

  /** Primer cierre `)` o `]` al nivel actual (para intervalos mixtos). */
  private findAnyClose(from: number): number {
    let depth = 0;
    for (let i = from; i < this.toks.length; i++) {
      const t = this.toks[i];
      if (isCh(t, '(') || isCh(t, '[')) depth++;
      else if (isCh(t, ')') || isCh(t, ']')) {
        if (depth === 0) return i;
        depth--;
      }
    }
    return -1;
  }

  private sub(from: number, to: number): Node[] {
    return new Parser(this.toks.slice(from, to)).parseAll();
  }

  /** Cierre de `\left … \right`. */
  private findRight(from: number): number {
    let depth = 0;
    for (let i = from; i < this.toks.length; i++) {
      if (isCmd(this.toks[i], 'left')) depth++;
      else if (isCmd(this.toks[i], 'right')) {
        if (depth === 0) return i;
        depth--;
      }
    }
    return -1;
  }

  private delim(t: Tok | undefined): string {
    if (!t) return '';
    if (t.k === 'ch') return t.v;
    if (t.k === 'cmd') return t.v === '{' ? '{' : t.v === '}' ? '}' : t.v;
    return '';
  }

  private atom(single = false): Node | null {
    const t = this.toks[this.p];
    if (!t) return null;

    if (t.k === 'raw') {
      this.p++;
      return this.scripts(this.rawNode(t));
    }
    if (t.k === 'ch') {
      const c = t.v;
      if (/[0-9]/.test(c)) {
        let v = c;
        this.p++;
        if (!single) {
          for (;;) {
            const q = this.toks[this.p];
            const q2 = this.toks[this.p + 1];
            if (q && q.k === 'ch' && /[0-9]/.test(q.v)) {
              v += q.v;
              this.p++;
            } else if (q && isCh(q, '.') && q2 && q2.k === 'ch' && /[0-9]/.test(q2.v) && !v.includes('.')) {
              v += '.';
              this.p++;
            } else break;
          }
        }
        return this.scripts({ k: 'num', v });
      }
      if (/[A-Za-z]/.test(c)) {
        this.p++;
        return this.scripts({ k: 'var', v: c });
      }
      if (c === '{') {
        this.p++;
        const body = this.seq(true);
        if (isCh(this.toks[this.p], '}')) this.p++;
        return this.scripts({ k: 'group', body });
      }
      if (c === '}') {
        this.p++;
        return null;
      }
      if (c === '(' || c === '[') {
        const close = c === '(' ? ')' : ']';
        const j = this.findClose(this.p + 1, c, close);
        if (j >= 0) {
          const body = this.sub(this.p + 1, j);
          this.p = j + 1;
          return this.scripts({ k: 'paren', body, kind: c === '(' ? 'round' : 'square' });
        }
        const k = this.findAnyClose(this.p + 1);
        if (k >= 0) {
          const body = this.sub(this.p + 1, k);
          const closeCh = (this.toks[k] as { v: string }).v;
          this.p = k + 1;
          return this.scripts({ k: 'interval', body, open: c, close: closeCh });
        }
      }
      if (c === '|') {
        const j = this.findClose(this.p + 1, '\u0000', '|');
        if (j > this.p + 1) {
          const body = this.sub(this.p + 1, j);
          this.p = j + 1;
          return this.scripts({ k: 'abs', body, norm: false });
        }
      }
      this.p++;
      if (c === '^' || c === '_') return null;
      return this.scripts({ k: 'sym', v: c });
    }

    // Comandos
    const name = t.v;
    this.p++;
    switch (name) {
      case 'left': {
        const dl = this.delim(this.toks[this.p]);
        this.p++;
        const j = this.findRight(this.p);
        const end = j < 0 ? this.toks.length : j;
        const body = this.sub(this.p, end);
        this.p = j < 0 ? end : j + 1;
        const dr = j < 0 ? '' : this.delim(this.toks[this.p]);
        if (j >= 0) this.p++;
        if (dl === '.' && dr === '|') return this.scripts({ k: 'eval', body });
        if (dl === '|' || dr === '|') return this.scripts({ k: 'abs', body, norm: false });
        if (dl === '\\|' || dl === 'Vert' || dl === 'lVert' || dl === '|') return this.scripts({ k: 'abs', body, norm: true });
        if (dl === '{' || dl === 'lbrace') return this.scripts({ k: 'paren', body, kind: 'brace' });
        if (dl === 'langle') return this.scripts({ k: 'paren', body, kind: 'angle' });
        if (dl === '(' && (dr === ']' || dr === '[')) return this.scripts({ k: 'interval', body, open: dl, close: dr });
        if (dl === '[' && (dr === ')' || dr === '(')) return this.scripts({ k: 'interval', body, open: dl, close: dr });
        if (dl === '.' && dr === '.') return this.scripts({ k: 'group', body });
        return this.scripts({ k: 'paren', body, kind: dl === '[' ? 'square' : 'round' });
      }
      case 'right':
        this.p++;
        return null;
      case 'langle': {
        const j = this.toks.findIndex((x, i) => i >= this.p && isCmd(x, 'rangle'));
        if (j < 0) return this.scripts({ k: 'sym', v: 'langle' });
        const body = this.sub(this.p, j);
        this.p = j + 1;
        return this.scripts({ k: 'paren', body, kind: 'angle' });
      }
      case 'lvert':
      case 'lVert': {
        const j = this.toks.findIndex((x, i) => i >= this.p && x.k === 'cmd' && (x.v === 'rvert' || x.v === 'rVert'));
        if (j >= 0) {
          const body = this.sub(this.p, j);
          this.p = j + 1;
          return this.scripts({ k: 'abs', body, norm: name === 'lVert' });
        }
        return null;
      }
      case '|':
      case 'Vert': {
        const j = this.toks.findIndex((x, i) => i >= this.p && x.k === 'cmd' && x.v === name);
        if (j > this.p) {
          const body = this.sub(this.p, j);
          this.p = j + 1;
          return this.scripts({ k: 'abs', body, norm: true });
        }
        return null;
      }
      case 'frac':
      case 'dfrac':
      case 'tfrac':
      case 'cfrac': {
        const n = this.arg();
        const d = this.arg();
        return this.scripts({ k: 'frac', n, d });
      }
      case 'binom':
      case 'dbinom':
      case 'tbinom': {
        const n = this.arg();
        const d = this.arg();
        return this.scripts({ k: 'binom', n, d });
      }
      case 'sqrt': {
        let idx: Node[] | undefined;
        if (isCh(this.toks[this.p], '[')) {
          const j = this.findClose(this.p + 1, '[', ']');
          if (j >= 0) {
            idx = this.sub(this.p + 1, j);
            this.p = j + 1;
          }
        }
        return this.scripts({ k: 'sqrt', idx, body: this.arg() });
      }
      case 'begin': {
        const nameTok = this.toks[this.p];
        const envName = nameTok && nameTok.k === 'raw' ? nameTok.v : '';
        if (nameTok && nameTok.k === 'raw') this.p++;
        let depth = 0;
        let j = this.p;
        for (; j < this.toks.length; j++) {
          const x = this.toks[j];
          if (isCmd(x, 'begin')) depth++;
          else if (isCmd(x, 'end')) {
            if (depth === 0) break;
            depth--;
          }
        }
        const body = this.sub(this.p, j);
        this.p = j;
        if (isCmd(this.toks[this.p], 'end')) {
          this.p++;
          if (this.toks[this.p]?.k === 'raw') this.p++;
        }
        return { k: 'env', name: envName, body };
      }
      case 'end':
        if (this.toks[this.p]?.k === 'raw') this.p++;
        return null;
    }

    if (ACCENT[name]) return this.scripts({ k: 'accent', kind: ACCENT[name], body: this.arg() });
    if (SKIP_FIRST.has(name)) {
      this.arg();
      return this.scripts({ k: 'group', body: this.arg() });
    }
    if (SKIP_ONLY.has(name)) {
      this.arg();
      return null;
    }
    if (DROP_ARG.has(name)) {
      this.arg();
      return null;
    }
    if (IGNORE.has(name)) return null;
    if (TRANSPARENT.has(name)) return this.scripts({ k: 'group', body: this.arg() });
    if (name in FUNC) return this.scripts({ k: 'func', name });
    if (name in BIG) return this.scripts({ k: 'big', name });
    if (name in GREEK) return this.scripts({ k: 'greek', v: GREEK[name] });
    if (name in SET_NAMES) return this.scripts({ k: 'set', v: name });
    if (name in SYM) return this.scripts({ k: 'sym', v: name });
    // Comando desconocido: se omite (su argumento, si lo hay, se lee como grupo).
    return null;
  }

  private rawNode(t: { k: 'raw'; v: string; cmd: string }): Node {
    const v = t.v.trim();
    if (t.cmd === 'mathbb') {
      return v in SET_NAMES ? { k: 'set', v } : { k: 'text', v };
    }
    if (t.cmd === 'operatorname' || t.cmd === 'mathrm') {
      const key = v.toLowerCase();
      if (key in FUNC && (t.cmd === 'operatorname' || v.length > 1)) return { k: 'func', name: key };
      if (v.length === 1 && /[A-Za-z]/.test(v)) return { k: 'var', v };
      return { k: 'text', v };
    }
    return { k: 'text', v };
  }
}

/* ========================================================================== */
/*  Locución                                                                   */
/* ========================================================================== */

const isSym = (n: Node | undefined, set: Set<string>): boolean => !!n && n.k === 'sym' && set.has(n.v);
const isValue = (n: Node | undefined): boolean =>
  !!n && ['num', 'var', 'greek', 'paren', 'frac', 'sqrt', 'group', 'abs', 'set', 'text', 'accent', 'binom', 'func'].includes(n.k);

function isCompound(nodes: Node[]): boolean {
  return nodes.some((n, i) => (n.k === 'sym' && (RELATIONS.has(n.v) || (ADDITIVE.has(n.v) && i > 0))) || (n.k === 'group' && isCompound(n.body)));
}

function isSimpleArgList(nodes: Node[]): boolean {
  return nodes.every((n) => (['num', 'var', 'greek', 'set'].includes(n.k) && !n.sup) || (n.k === 'sym' && (n.v === ',' || n.v === '-')));
}

const FUNC_LETTERS = new Set(['f', 'g', 'h', 'F', 'G', 'H']);

function letterName(v: string): string {
  const lower = v.toLowerCase();
  const name = LETTER[lower];
  return v === lower ? name : `${name} mayúscula`;
}

/** ¿Este nodo actúa como función aplicada al paréntesis que le sigue? */
function isCallee(n: Node | undefined, next: Node | undefined): boolean {
  if (!n || !next || next.k !== 'paren' || next.kind !== 'round') return false;
  if (n.k === 'var') return FUNC_LETTERS.has(n.v) || isSimpleArgList(next.body);
  if (n.k === 'greek') return isSimpleArgList(next.body);
  return false;
}

function exponentPhrase(sup: Node[], baseIsInverseCapable: boolean): { text: string; long: boolean } {
  if (sup.length === 1) {
    const s = sup[0];
    if (s.k === 'num' && /^\d+$/.test(s.v)) {
      const n = Number(s.v);
      if (n === 2) return { text: 'al cuadrado', long: false };
      if (n === 3) return { text: 'al cubo', long: false };
      if (n >= 4 && n <= 10) return { text: `a la ${ORDINAL_F[n]}`, long: false };
      if (n === 0) return { text: 'a la cero', long: false };
      return { text: `a la ${speakSeq(sup)}`, long: false };
    }
    if (s.k === 'sym' && s.v === '+') return { text: 'por la derecha', long: false };
    if (s.k === 'sym' && s.v === '-') return { text: 'por la izquierda', long: false };
    if (s.k === 'sym' && (s.v === 'circ' || s.v === 'degree')) return { text: 'grados', long: false };
    if (s.k === 'var' && s.v === 'T') return { text: 'transpuesta', long: false };
    if (s.k === 'sym' && s.v === '*') return { text: 'estrella', long: false };
    if (['var', 'greek', 'set', 'text'].includes(s.k) && !s.sup && !s.sub) return { text: `a la ${speakSeq(sup)}`, long: false };
  }
  if (sup.length === 2 && sup[0].k === 'sym' && sup[0].v === '-' && sup[1].k === 'num') {
    if (sup[1].v === '1' && baseIsInverseCapable) return { text: 'inversa', long: false };
    return { text: `a la menos ${numberToSpeech(sup[1].v)}`, long: false };
  }
  return { text: `elevado a ${speakSeq(sup)}`, long: true };
}

function fracSpeech(n: Node[], d: Node[]): { text: string; compound: boolean } {
  // Fracciones numéricas simples: «un medio», «tres cuartos».
  const neg = n.length === 2 && n[0].k === 'sym' && n[0].v === '-';
  const num = neg ? n[1] : n[0];
  if ((n.length === 1 || neg) && d.length === 1 && num.k === 'num' && d[0].k === 'num' && !num.sup && !d[0].sup) {
    const a = Number(num.v);
    const b = Number(d[0].v);
    if (/^\d+$/.test(num.v) && /^\d+$/.test(d[0].v) && b >= 2 && b <= 10 && a >= 1 && a <= 99) {
      const word = a === 1 ? `un ${DENOM_SING[b]}` : `${numberToSpeech(num.v)} ${DENOM_PLUR[b]}`;
      return { text: neg ? `menos ${word}` : word, compound: false };
    }
  }
  const cn = isCompound(n);
  const cd = isCompound(d);
  const a = speakSeq(n);
  const b = speakSeq(d);
  const text = `${cn ? `la cantidad ${a},` : a} sobre ${cd ? `la cantidad ${b}` : b}`;
  return { text, compound: cn || cd };
}


/* ---------- Derivadas en notación de Leibniz ---------- */

const ORDER_WORD = ['', '', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta'];

/** Exponente entero pequeño de un nodo (`d^2`), o 1 si no tiene. */
function powerOf(n: Node): number {
  if (!n.sup || n.sup.length !== 1 || n.sup[0].k !== 'num') return n.sup && n.sup.length ? 0 : 1;
  const v = Number(n.sup[0].v);
  return Number.isInteger(v) && v >= 1 && v <= 9 ? v : 0;
}

/** Lee la parte de abajo: (d|∂)(^k)? variable(^m)? … → variables con su orden, o null. */
function parseDenominator(d: Node[], op: 'd' | 'partial'): { v: Node; order: number }[] | null {
  const out: { v: Node; order: number }[] = [];
  let i = 0;
  while (i < d.length) {
    const a = d[i];
    const isOp = op === 'd' ? a.k === 'var' && a.v === 'd' : a.k === 'sym' && a.v === 'partial';
    const b = d[i + 1];
    if (!isOp || !b || (b.k !== 'var' && b.k !== 'greek') || a.sup || a.sub) return null;
    const m = powerOf(b);
    if (!m) return null;
    out.push({ v: { ...b, sup: undefined } as Node, order: m });
    i += 2;
  }
  return out.length ? out : null;
}

/**
 * «dy/dx», «d²y/dx²», «∂f/∂x», «∂²f/∂x∂y» y el operador «d/dx».
 * Devuelve null si la fracción no es una derivada.
 */
function leibniz(n: Node[], d: Node[]): string | null {
  const first = n[0];
  if (!first || d.length < 2) return null;
  const op: 'd' | 'partial' | null = first.k === 'var' && first.v === 'd' ? 'd' : first.k === 'sym' && first.v === 'partial' ? 'partial' : null;
  if (!op) return null;
  const k = powerOf(first);
  if (!k || first.sub) return null;
  const vars = parseDenominator(d, op);
  if (!vars) return null;
  const total = vars.reduce((a, x) => a + x.order, 0);
  if (total !== k) return null;
  const rest = n.slice(1);
  const wrt = vars.map((x) => `${speakNode(x.v, undefined, undefined).text}${x.order > 1 && op === 'partial' ? '' : ''}`);
  const withRepeats = vars.map((x, i) => (x.order > 1 && vars.length > 1 ? `${wrt[i]} (${x.order} veces)` : wrt[i]));
  const names = vars.length === 1 ? wrt[0] : withRepeats.join(' y ');
  const kind = op === 'partial' ? 'derivada parcial' : 'derivada';
  const head = k === 1 ? kind : k <= 6 ? `${ORDER_WORD[k]} ${kind}` : `${kind} de orden ${numberToWords(k)}`;
  if (rest.length === 0) return `${head} con respecto a ${names}, de`;
  const fn = speakSeq(rest);
  return `${head} de ${isCompound(rest) ? `la cantidad ${fn},` : fn} con respecto a ${names}`;
}

function speakScripts(n: Node, base: string, opts: { callee?: boolean; inverse?: boolean } = {}): { text: string; pause: boolean } {
  let text = base;
  let pause = false;
  if (n.primes) text += ' ' + (n.primes === 1 ? 'prima' : n.primes === 2 ? 'doble prima' : n.primes === 3 ? 'triple prima' : `prima ${n.primes} veces`);
  if (n.sub && n.sub.length) text += ` sub ${speakSeq(n.sub)}`;
  if (n.sup && n.sup.length) {
    const e = exponentPhrase(n.sup, !!opts.inverse);
    text += (e.text === 'inversa' ? ' ' : n.k === 'paren' || n.k === 'group' ? ', ' : ' ') + e.text;
    pause = e.long;
  }
  return { text, pause };
}

function speakNode(n: Node, prev: Node | undefined, next: Node | undefined): { text: string; pause: boolean } {
  switch (n.k) {
    case 'num': {
      const base = numberToSpeech(n.v);
      return speakScripts(n, base);
    }
    case 'var':
      return speakScripts(n, letterName(n.v), { inverse: FUNC_LETTERS.has(n.v) && next?.k === 'paren' });
    case 'greek':
      return speakScripts(n, n.v);
    case 'text':
      return speakScripts(n, n.v.replace(/\s+/g, ' ').trim());
    case 'set': {
      // `\R` solo es «los reales»; con exponente es «erre dos», «erre ene».
      if (n.sup && n.sup.length) {
        const sup = speakSeq(n.sup);
        return { text: `${SET_LETTER[n.v]} ${sup}`, pause: false };
      }
      return speakScripts(n, SET_NAMES[n.v]);
    }
    case 'sym': {
      const base = SYM[n.v] ?? '';
      if (n.v === '!' && prev?.k === 'paren') return { text: `, ${base}`, pause: false };
      return speakScripts(n, base);
    }
    case 'group':
      return speakScripts(n, speakSeq(n.body));
    case 'paren': {
      const inner = speakSeq(n.body);
      const compound = isCompound(n.body);
      const hasScripts = !!(n.sup || n.sub || n.primes);
      const callee = isCallee(prev, n);
      const wrap =
        !callee &&
        compound &&
        (hasScripts ||
          isValue(prev) ||
          isSym(prev, new Set(['-', 'pm', 'mp', ...MULDIV])) ||
          isValue(next) ||
          isSym(next, MULDIV) ||
          (next?.k === 'sym' && next.v === '!'));
      let text = n.kind === 'brace' ? `el conjunto ${inner}` : n.kind === 'angle' ? `el vector ${inner}` : inner;
      if (wrap) text = `la cantidad ${inner}`;
      const lead = !callee && (prev?.k === 'num' || prev?.k === 'paren' || (prev?.k === 'var' && !isCallee(prev, n))) ? 'por ' : '';
      const r = speakScripts({ ...n, sub: undefined }, text);
      return { text: lead + (callee ? `de ${r.text}` : r.text), pause: r.pause || (n.kind === 'round' && compound && !!next && !isSym(next, new Set([',', ';', '.']))) };
    }
    case 'interval': {
      const parts: Node[][] = [[]];
      for (const x of n.body) {
        if (x.k === 'sym' && x.v === ',') parts.push([]);
        else parts[parts.length - 1].push(x);
      }
      const left = n.open === '[' ? 'cerrado' : 'abierto';
      const right = n.close === ']' ? 'cerrado' : 'abierto';
      const kind = left === right ? left : `${left} por la izquierda y ${right} por la derecha`;
      const text =
        parts.length === 2 ? `el intervalo ${kind} de ${speakSeq(parts[0])} a ${speakSeq(parts[1])}` : `el intervalo ${kind} ${speakSeq(n.body)}`;
      return speakScripts(n, text);
    }
    case 'abs':
      return speakScripts(n, `${n.norm ? 'norma' : 'valor absoluto'} de ${speakSeq(n.body)}`);
    case 'eval': {
      const body = speakSeq(n.body);
      const sub = n.sub && n.sub.length ? speakSeq(n.sub) : '';
      const sup = n.sup && n.sup.length ? speakSeq(n.sup) : '';
      if (sub && sup) return { text: `${body}, evaluada desde ${sub} hasta ${sup}`, pause: true };
      return { text: sub ? `${body}, evaluada en ${sub}` : body, pause: !!sub };
    }
    case 'frac': {
      const lb = leibniz(n.n, n.d);
      if (lb) return { ...speakScripts(n, lb), pause: false };
      const f = fracSpeech(n.n, n.d);
      return { ...speakScripts(n, f.text), pause: f.compound };
    }
    case 'binom':
      return speakScripts(n, `binomial de ${speakSeq(n.n)} y ${speakSeq(n.d)}`);
    case 'sqrt': {
      const body = speakSeq(n.body);
      let head = 'raíz cuadrada';
      if (n.idx && n.idx.length) {
        const i = speakSeq(n.idx);
        const idx = n.idx.length === 1 && n.idx[0].k === 'num' ? Number(n.idx[0].v) : 0;
        head = idx === 2 ? 'raíz cuadrada' : idx === 3 ? 'raíz cúbica' : idx === 4 ? 'raíz cuarta' : idx === 5 ? 'raíz quinta' : `raíz de índice ${i}`;
      }
      const r = speakScripts(n, `${head} de ${body}`);
      return { text: r.text, pause: r.pause || isCompound(n.body) || n.body.length > 1 };
    }
    case 'accent':
      return speakScripts(n, n.kind === 'vector' ? `vector ${speakSeq(n.body)}` : `${speakSeq(n.body)} ${n.kind}`);
    case 'env': {
      const body = speakSeq(n.body);
      if (/matrix|array/.test(n.name)) return { text: `matriz: ${body}`, pause: false };
      if (n.name === 'cases') return { text: `sistema por casos: ${body}`, pause: false };
      return { text: body, pause: false };
    }
    case 'func':
    case 'big':
      return { text: '', pause: false };
  }
}

/** Texto de un operador grande o función con sus límites/subíndices. */
function speakBig(n: Extract<Node, { k: 'big' }>): string {
  const sub = n.sub && n.sub.length ? speakSeq(n.sub) : '';
  const sup = n.sup && n.sup.length ? speakSeq(n.sup) : '';
  const word = BIG[n.name];
  switch (n.name) {
    case 'int':
    case 'iint':
    case 'iiint':
    case 'oint':
      if (sub && sup) return `${word} desde ${sub} hasta ${sup} de`;
      if (sub) return `${word} sobre ${sub} de`;
      return `${word} de`;
    case 'sum':
    case 'prod':
      if (sub && sup) return `${word} desde ${sub} hasta ${sup} de`;
      if (sub) return /igual/.test(sub) ? `${word} desde ${sub} de` : `${word} sobre ${sub} de`;
      return `${word} de`;
    case 'lim':
    case 'limsup':
    case 'liminf':
      return sub ? `${word} cuando ${sub} de` : `${word} de`;
    default:
      return sub ? `${word} sobre ${sub}` : word;
  }
}

function speakFunc(n: Extract<Node, { k: 'func' }>, hasArg: boolean): string {
  const word = FUNC[n.name];
  let text = word;
  if (n.name === 'log' && n.sub && n.sub.length) text = `logaritmo base ${speakSeq(n.sub)}`;
  else if (n.sub && n.sub.length) text += ` sub ${speakSeq(n.sub)}`;
  if (n.sup && n.sup.length) {
    const e = exponentPhrase(n.sup, true);
    if (e.text === 'inversa') text += ' inverso';
    else text += ' ' + e.text;
  }
  return hasArg ? `${text} de` : text;
}

function speakSeq(nodes: Node[]): string {
  const parts: string[] = [];
  const push = (s: string) => {
    if (s) parts.push(s);
  };
  const addPause = (idx: number) => {
    const nx = nodes[idx + 1];
    if (nx && !(nx.k === 'sym' && [',', ';', '.', ':', '!'].includes(nx.v))) parts.push(',');
  };

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const prev = nodes[i - 1];
    const next = nodes[i + 1];

    if (n.k === 'func') {
      const hasArg = !!next && next.k !== 'sym';
      push(speakFunc(n, hasArg || (!!next && next.k === 'sym' && next.v === '(')));
      if (hasArg && next) {
        // El argumento inmediato: un paréntesis se lee sin los paréntesis.
        let argText: string;
        let compoundArg = false;
        if (next.k === 'paren' && next.kind === 'round') {
          argText = speakSeq(next.body);
          compoundArg = isCompound(next.body);
          const r = speakScripts({ ...next, sub: undefined }, argText);
          argText = r.text;
        } else {
          argText = speakNode(next, undefined, nodes[i + 2]).text;
        }
        push(argText);
        i++;
        const after = nodes[i + 1];
        if (after && (isSym(after, ADDITIVE) || isSym(after, RELATIONS) || isSym(after, MULDIV) || compoundArg)) {
          if (!isSym(after, new Set([',', ';']))) parts.push(',');
        }
      }
      continue;
    }
    if (n.k === 'big') {
      push(speakBig(n));
      continue;
    }
    // `d` + variable tras una integral: «, diferencial de equis» (dA, dV, dS: área, volumen, superficie).
    if (
      n.k === 'var' && n.v === 'd' && !n.sup && next && (next.k === 'var' || next.k === 'greek' || next.k === 'accent') &&
      nodes.slice(0, i).some((x) => x.k === 'big' && (x.name === 'int' || x.name === 'iint' || x.name === 'iiint' || x.name === 'oint'))
    ) {
      if (parts.length && parts[parts.length - 1] !== ',') parts.push(',');
      const WHAT: Record<string, string> = { A: 'área', V: 'volumen', S: 'superficie' };
      if (next.k === 'var' && WHAT[next.v] && !next.sup && !next.sub) {
        push(`diferencial de ${WHAT[next.v]}`);
        i++;
      } else {
        push('diferencial de');
      }
      continue;
    }

    const r = speakNode(n, prev, next);
    push(r.text);
    if (r.pause) addPause(i);
  }
  return tidy(parts.join(' '));
}

function tidy(s: string): string {
  return s
    .replace(/[\\{}^_$]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\bigual a el /g, 'igual al ')
    .replace(/\s+([,;.:])/g, '$1')
    .replace(/([,;:])(?:\s*[,;:])+/g, '$1')
    .replace(/^[\s,;:]+/, '')
    .replace(/[\s,;:]+$/, '')
    .trim();
}

/** LaTeX → español hablado. */
export function latexToSpeech(latex: string): string {
  try {
    const nodes = new Parser(tokenize(latex)).parseAll();
    return tidy(speakSeq(nodes));
  } catch {
    return '';
  }
}

/* ========================================================================== */
/*  Texto enriquecido                                                          */
/* ========================================================================== */

const PROSE_SYMBOLS: [RegExp, string][] = [
  [/≤/g, ' menor o igual que '], [/≥/g, ' mayor o igual que '], [/≠/g, ' distinto de '], [/≈/g, ' aproximadamente igual a '],
  [/×/g, ' por '], [/·/g, ' por '], [/÷/g, ' entre '], [/∞/g, ' infinito '], [/π/g, ' pi '], [/θ/g, ' theta '],
  [/√/g, ' raíz cuadrada de '], [/→/g, ' tiende a '], [/⇒/g, ' entonces '], [/∈/g, ' pertenece a '], [/°/g, ' grados'],
  [/%/g, ' por ciento'], [/−/g, ' menos '], [/\s=\s/g, ' igual a '], [/\s\+\s/g, ' más '],
];

function prose(text: string): string {
  let s = text;
  for (const [re, rep] of PROSE_SYMBOLS) s = s.replace(re, rep);
  return s.replace(/[*_`#]/g, '').replace(/\s+/g, ' ');
}

function inlineSpeech(nodes: Inline[]): string {
  return nodes
    .map((n) => {
      switch (n.t) {
        case 'text':
          return prose(n.text);
        case 'math':
          return ` ${latexToSpeech(n.latex)} `;
        case 'bold':
        case 'italic':
        case 'color':
          return inlineSpeech(n.children);
      }
    })
    .join('');
}

const ORDINAL = ['Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo', 'Noveno', 'Décimo'];

function endSentence(s: string): string {
  const t = s.replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  if (!t) return '';
  return /[.!?:;]$/.test(t) ? t : `${t}.`;
}

function blockSpeech(b: Block): string {
  switch (b.t) {
    case 'p':
      return endSentence(inlineSpeech(b.inline));
    case 'math':
      return endSentence(latexToSpeech(b.latex));
    case 'ul':
      return b.items.map((it) => endSentence(inlineSpeech(it))).join(' ');
    case 'ol':
      return b.items
        .map((it, i) => {
          const n = (b.start ?? 1) + i;
          return endSentence(`${ORDINAL[n - 1] ?? `Número ${n}`}, ${inlineSpeech(it).trim()}`);
        })
        .join(' ');
  }
}

/** Texto enriquecido (Markdown mínimo + LaTeX) → texto para la voz. */
export function richTextToSpeech(text: string): string {
  return parseRichText(text)
    .map(blockSpeech)
    .filter(Boolean)
    .join(' ')
    .replace(/[\\{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
