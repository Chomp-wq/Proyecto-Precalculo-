import { Rng } from './rng';

export type RetoKind = 'poly' | 'slope' | 'vertex' | 'linear' | 'trig' | 'log' | 'exp' | 'domain' | 'comp' | 'inverse' | 'abs' | 'vec' | 'det';
export const RETO_KINDS: RetoKind[] = ['poly', 'slope', 'vertex', 'linear', 'trig', 'log', 'exp', 'domain', 'comp', 'inverse', 'abs', 'vec', 'det'];

export interface Reto {
  kind: RetoKind;
  params: number[];     // datos con los que se generó (para verificar en pruebas)
  prompt: string;
  options: string[];    // 4 opciones distintas
  correct: number;      // índice de la correcta
}

const M = '−'; // signo menos tipográfico
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
export const sup = (n: number) => String(n).split('').map((c) => SUP[c]).join('');
export const sub = (n: number) => String(n).split('').map((c) => SUB[c]).join('');
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const num = (n: number) => (n < 0 ? M + Math.abs(n) : String(n));
/** Fracción reducida p/q como texto. */
export function frac(p: number, q: number): string {
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q) || 1; p /= g; q /= g;
  return q === 1 ? num(p) : `${num(p)}/${q}`;
}
/** Término "ax^k" sin "1x" ni coeficientes feos; `first` evita el signo + inicial. */
function term(c: number, v: string, first: boolean): string {
  if (c === 0) return '';
  const abs = Math.abs(c);
  const body = v === '' ? String(abs) : (abs === 1 ? '' : String(abs)) + v;
  if (first) return (c < 0 ? M : '') + body;
  return ` ${c < 0 ? M : '+'} ${body}`;
}
/** Polinomio a partir de coeficientes de mayor a menor grado. */
export function polyStr(cs: number[]): string {
  let s = '';
  const deg = cs.length - 1;
  cs.forEach((c, i) => {
    const d = deg - i;
    const v = d === 0 ? '' : d === 1 ? 'x' : 'x' + sup(d);
    s += term(c, v, s === '');
  });
  return s || '0';
}
const xPlus = (b: number) => (b === 0 ? 'x' : `x ${b < 0 ? M : '+'} ${Math.abs(b)}`);

/** Arma 4 opciones: la correcta + 3 distractores distintos (candidatos primero, luego relleno). */
function build(rng: Rng, correct: string, cands: string[], filler: () => string): { options: string[]; correct: number } {
  const seen = new Set<string>([correct]);
  const ds: string[] = [];
  for (const c of cands) if (!seen.has(c) && ds.length < 3) { seen.add(c); ds.push(c); }
  let guard = 0;
  while (ds.length < 3 && guard++ < 200) { const c = filler(); if (!seen.has(c)) { seen.add(c); ds.push(c); } }
  const all = rng.shuffle([correct, ...ds.slice(0, 3)]);
  return { options: all, correct: all.indexOf(correct) };
}
const nz = (rng: Rng, lo: number, hi: number) => { let v = 0; while (v === 0) v = rng.int(lo, hi); return v; };

const EXACT = [0, 0.5, Math.SQRT2 / 2, Math.sqrt(3) / 2, 1, Math.sqrt(3) / 3, Math.sqrt(3)];
const EXACT_TXT = ['0', '1/2', '√2/2', '√3/2', '1', '√3/3', '√3'];
export function exactText(v: number): string {
  const a = Math.abs(v);
  const i = EXACT.findIndex((e) => Math.abs(e - a) < 1e-9);
  if (i < 0) throw new Error('valor no notable ' + v);
  return (v < -1e-12 ? M : '') + EXACT_TXT[i];
}
export const TRIG_ANGLES = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];

export function generarReto(kind: RetoKind, seed: number): Reto {
  const rng = new Rng(seed);
  let prompt = '', params: number[] = [], res: { options: string[]; correct: number };
  switch (kind) {
    case 'poly': {
      const a = nz(rng, -3, 3), b = nz(rng, -5, 5), c = nz(rng, -6, 6), x = nz(rng, -3, 4);
      const v = a * x * x + b * x + c;
      prompt = `Si f(x) = ${polyStr([a, b, c])}, ¿cuánto vale f(${num(x)})?`;
      params = [a, b, c, x];
      res = build(rng, num(v), [num(a * x * x - b * x + c), num(a * x * 2 + b * x + c), num(a * x * x + b * x), num(a * x * x + b * x - c)],
        () => num(v + nz(rng, -6, 6)));
      break;
    }
    case 'slope': {
      let x1 = rng.int(-4, 4), x2 = rng.int(-4, 4), y1 = rng.int(-5, 5), y2 = rng.int(-5, 5);
      while (x2 === x1) x2 = rng.int(-4, 4);
      if (y1 === y2) y2 += 3;
      const dy = y2 - y1, dx = x2 - x1;
      prompt = `¿Cuál es la pendiente de la recta que pasa por (${num(x1)}, ${num(y1)}) y (${num(x2)}, ${num(y2)})?`;
      params = [x1, y1, x2, y2];
      res = build(rng, frac(dy, dx), [frac(dx, dy), frac(-dy, dx), frac(dy, x1 + x2 === 0 ? dx + 1 : x1 + x2), frac(dx, -dy)],
        () => frac(dy + nz(rng, -3, 3), dx));
      break;
    }
    case 'vertex': {
      const a = nz(rng, -3, 3), h = nz(rng, -4, 4), k = nz(rng, -6, 6);
      const b = -2 * a * h, c = a * h * h + k;
      prompt = `¿Cuál es el vértice de la parábola y = ${polyStr([a, b, c])}?`;
      params = [a, b, c];
      const P = (p: number, q: number) => `(${num(p)}, ${num(q)})`;
      res = build(rng, P(h, k), [P(-h, k), P(h, -k), P(h, c), P(b, k), P(-h, -k)], () => P(h + nz(rng, -2, 2), k + nz(rng, -2, 2)));
      break;
    }
    case 'linear': {
      const a = nz(rng, -6, 6), x = rng.int(-6, 7), b = nz(rng, -9, 9);
      if (Math.abs(a) < 2) return generarReto(kind, seed + 7919);
      const c = a * x + b;
      prompt = `Resuelve: ${term(a, 'x', true)} ${b < 0 ? M : '+'} ${Math.abs(b)} = ${num(c)}`;
      params = [a, b, c];
      const X = (p: number, q: number) => 'x = ' + frac(p, q);
      res = build(rng, X(x, 1), [X(c - b, 1), X(c + b, a), X(-x, 1), X(c, a)], () => X(x + nz(rng, -3, 3), 1));
      break;
    }
    case 'trig': {
      const fn = rng.pick(['sen', 'cos', 'tan'] as const);
      let ang = rng.pick(TRIG_ANGLES);
      const rad = (d: number) => (d * Math.PI) / 180;
      const f = (n: string, d: number) => (n === 'sen' ? Math.sin(rad(d)) : n === 'cos' ? Math.cos(rad(d)) : Math.tan(rad(d)));
      while (fn === 'tan' && (ang === 90 || ang === 270)) ang = rng.pick(TRIG_ANGLES);
      const v = f(fn, ang);
      const other = fn === 'sen' ? 'cos' : 'sen';
      const cands: number[] = [];
      if (fn !== 'tan') cands.push(f(other, ang)); else cands.push(1 / (Math.abs(v) < 1e-9 ? 1 : v));
      cands.push(-v, f(fn, 180 - ang), f(fn, 90 - ang));
      const ok = (x: number) => EXACT.some((e) => Math.abs(e - Math.abs(x)) < 1e-9) && Number.isFinite(x);
      prompt = `Valor exacto de ${fn} ${ang}°`;
      params = [fn === 'sen' ? 0 : fn === 'cos' ? 1 : 2, ang];
      res = build(rng, exactText(v), cands.filter(ok).map(exactText), () => exactText((rng.chance(0.5) ? 1 : -1) * rng.pick(EXACT)));
      break;
    }
    case 'log': {
      const base = rng.pick([2, 2, 3, 5, 10]);
      const n = base === 2 ? rng.int(2, 6) : base === 3 ? rng.int(2, 4) : base === 5 ? rng.int(2, 3) : rng.int(2, 4);
      const inv = rng.chance(0.25);
      const arg = base ** n;
      const argTxt = inv ? `1/${arg}` : String(arg);
      prompt = `Calcula log${sub(base)}(${argTxt})`;
      params = [base, arg, inv ? 1 : 0];
      const v = inv ? -n : n;
      res = build(rng, num(v), [num(-v), num(v + 1), num(v - 1), num(arg / base), num(base * n)], () => num(v + nz(rng, -3, 3)));
      break;
    }
    case 'exp': {
      const kindE = rng.int(0, 2);
      let m = rng.int(2, 7), n = rng.int(2, 6);
      let v: number, op: string, cands: number[];
      if (kindE === 0) { op = `x${sup(m)} · x${sup(n)}`; v = m + n; cands = [m * n, Math.abs(m - n), m + n + 1, m + n - 1]; }
      else if (kindE === 1) { if (m <= n + 1) m = n + 2 + rng.int(0, 2); op = `x${sup(m)} ÷ x${sup(n)}`; v = m - n; cands = [m + n, m * n, m - n + 1, n - m]; }
      else { op = `(x${sup(m)})${sup(n)}`; v = m * n; cands = [m + n, m ** 2 > 0 ? m + n + 1 : 0, m * n - 1, m * n + n]; }
      const X = (e: number) => (e === 1 ? 'x' : e === 0 ? '1' : 'x' + sup(e));
      prompt = `Simplifica ${op}`;
      params = [kindE, m, n];
      res = build(rng, X(v), cands.map(X), () => X(v + nz(rng, -3, 3)));
      break;
    }
    case 'domain': {
      const k = rng.int(1, 3), a = nz(rng, -6, 6), m = k * a; // √(kx − m) con m = k·a
      prompt = `¿Cuál es el dominio de f(x) = √(${k === 1 ? 'x' : k + 'x'} ${m < 0 ? '+' : M} ${Math.abs(m)})?`;
      params = [k, m];
      const D = (op: string, v: number) => `x ${op} ${num(v)}`;
      res = build(rng, D('≥', a), [D('>', a), D('≤', a), D('≥', -a), D('≥', m), D('>', -a)], () => D('≥', a + nz(rng, -3, 3)));
      break;
    }
    case 'comp': {
      const a = nz(rng, -3, 3), b = nz(rng, -5, 5), c = nz(rng, -2, 2), d = nz(rng, -5, 5), x = nz(rng, -3, 3);
      const f = (t: number) => a * t + b, g = (t: number) => c * t * t + d;
      const v = f(g(x));
      prompt = `Si f(x) = ${polyStr([a, b])} y g(x) = ${polyStr([c, 0, d])}, calcula f(g(${num(x)}))`;
      params = [a, b, c, d, x];
      res = build(rng, num(v), [num(g(f(x))), num(f(x) * g(x)), num(f(x) + g(x)), num(f(-g(x)))], () => num(v + nz(rng, -6, 6)));
      break;
    }
    case 'inverse': {
      const a = rng.int(2, 5), b = nz(rng, -7, 7);
      prompt = `Halla la inversa de f(x) = ${polyStr([a, b])}`;
      params = [a, b];
      const I = (s: string) => s;
      const flip = xPlus(b), orig = xPlus(-b);
      res = build(rng, I(`(${orig})/${a}`), [I(`(${flip})/${a}`), I(`${a}(${orig})`), I(`x/${a} ${b < 0 ? '+' : M} ${Math.abs(b)}`), I(`1/(${polyStr([a, b])})`)],
        () => I(`(${xPlus(rng.int(-9, 9))})/${rng.int(2, 6)}`));
      break;
    }
    case 'abs': {
      const a = nz(rng, -3, 3), b = nz(rng, -6, 6), x = nz(rng, -5, 5);
      const v = Math.abs(a * x + b);
      prompt = `Calcula |${polyStr([a, b])}| cuando x = ${num(x)}`;
      params = [a, b, x];
      res = build(rng, num(v), [num(a * x + b), num(Math.abs(a * x) + Math.abs(b)), num(Math.abs(a * x - b)), num(-v), num(Math.abs(a) * x + b)], () => num(v + nz(rng, -5, 5)));
      break;
    }
    case 'vec': {
      const T = rng.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15]]);
      const a = T[0] * (rng.chance(0.5) ? 1 : -1), b = T[1] * (rng.chance(0.5) ? 1 : -1), sw = rng.chance(0.5);
      const [p, q] = sw ? [b, a] : [a, b];
      prompt = `¿Cuál es la magnitud del vector ⟨${num(p)}, ${num(q)}⟩?`;
      params = [p, q];
      res = build(rng, num(T[2]), [num(T[0] + T[1]), num(T[0] * T[0] + T[1] * T[1]), num(Math.abs(T[1] - T[0])), num(T[2] + 1), num(T[2] - 1)], () => num(T[2] + nz(rng, -4, 4)));
      break;
    }
    case 'det': {
      const a = nz(rng, -5, 5), b = nz(rng, -5, 5), c = nz(rng, -5, 5), d = nz(rng, -5, 5);
      const v = a * d - b * c;
      prompt = `Determinante de la matriz [${num(a)} ${num(b)}; ${num(c)} ${num(d)}]`;
      params = [a, b, c, d];
      res = build(rng, num(v), [num(a * d + b * c), num(a * b - c * d), num(b * c - a * d), num(a * c - b * d), num(a * d)], () => num(v + nz(rng, -6, 6)));
      break;
    }
  }
  return { kind, params, prompt, options: res.options, correct: res.correct };
}

/** Siguiente reto: elige un tipo al azar sin repetir el anterior. */
export function siguienteReto(rng: Rng, prev?: RetoKind): Reto {
  let k = rng.pick(RETO_KINDS);
  if (k === prev) k = RETO_KINDS[(RETO_KINDS.indexOf(k) + 1 + rng.int(0, 8)) % RETO_KINDS.length];
  return generarReto(k, rng.int(1, 2 ** 31));
}
