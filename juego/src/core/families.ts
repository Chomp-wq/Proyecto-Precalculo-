import { Fr, fr, add, sub, mul, val, isInt } from './frac';

export interface ParamDef { key: string; vals: Fr[] }
export interface Family {
  id: number;
  name: string;
  color: string;
  /** Los x de las estrellas son múltiplos de 1/xDiv. */
  xDiv: number;
  params: ParamDef[];
  /** Evaluación exacta; null si no está definida o no es racional. */
  exact(p: Fr[], x: Fr): Fr | null;
  num(p: number[], x: number): number;
  /** Ecuación en HTML; `hl` = clave del parámetro a resaltar. */
  eq(p: Fr[], hl?: string): string;
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => fr(a + i));
const AS = [fr(-2), fr(-1), fr(-1, 2), fr(1, 2), fr(1), fr(2)];
const M = [fr(-3), fr(-2), fr(-1), fr(-1, 2), fr(1, 2), fr(1), fr(2), fr(3)];
const MINUS = '−';

const hlw = (s: string, on: boolean) => (on && s ? `<b class="hl">${s}</b>` : s);
export const fracHtml = (n: number, d: number) => `<span class="fr"><i>${n}</i><i>${d}</i></span>`;
const absStr = (a: Fr) => (a.d === 1 ? String(Math.abs(a.n)) : fracHtml(Math.abs(a.n), a.d));
/** Coeficiente delante de un término: 1 se omite, −1 solo el signo. */
function coef(a: Fr): string {
  if (a.n === 1 && a.d === 1) return '';
  if (a.n === -1 && a.d === 1) return MINUS;
  return (a.n < 0 ? MINUS : '') + absStr(a);
}
/** Término independiente al final: " + 3" / " − 2". */
function tail(k: Fr, on: boolean): string {
  if (k.n === 0) return '';
  return hlw(` ${k.n < 0 ? MINUS : '+'} ${absStr(k)}`, on);
}
/** "x − h" / "x + h" / "x". */
function shift(h: Fr, on: boolean): string {
  if (h.n === 0) return 'x';
  return 'x' + hlw(` ${h.n > 0 ? MINUS : '+'} ${Math.abs(h.n)}`, on);
}
export function piStr(c: number): string {
  const a = Math.abs(c);
  if (a % 2 === 0) return a / 2 === 1 ? 'π' : `${a / 2}π`;
  return a === 1 ? 'π/2' : `${a}π/2`;
}
const isqrt = (n: number) => { const r = Math.round(Math.sqrt(n)); return r * r === n ? r : -1; };

const line: Family = {
  id: 0, name: 'Rectas', color: '#4de1ff', xDiv: 1,
  params: [{ key: 'm', vals: M }, { key: 'b', vals: range(-4, 4) }],
  exact: (p, x) => add(mul(p[0], x), p[1]),
  num: (p, x) => p[0] * x + p[1],
  eq: (p, hl) => `y = ${hlw(coef(p[0]), hl === 'm')}x${tail(p[1], hl === 'b')}`,
};
const parab: Family = {
  id: 1, name: 'Parábolas', color: '#ff5fd2', xDiv: 1,
  params: [{ key: 'a', vals: AS }, { key: 'h', vals: range(-4, 4) }, { key: 'k', vals: range(-4, 4) }],
  exact: (p, x) => { const d = sub(x, p[1]); return add(mul(p[0], mul(d, d)), p[2]); },
  num: (p, x) => p[0] * (x - p[1]) ** 2 + p[2],
  eq: (p, hl) => {
    const inner = p[1].n === 0 ? 'x' : `(${shift(p[1], hl === 'h')})`;
    return `y = ${hlw(coef(p[0]), hl === 'a')}${inner}<sup>2</sup>${tail(p[2], hl === 'k')}`;
  },
};
const abs: Family = {
  id: 2, name: 'Valor absoluto', color: '#9dff6a', xDiv: 1,
  params: [{ key: 'a', vals: AS }, { key: 'h', vals: range(-4, 4) }, { key: 'k', vals: range(-4, 4) }],
  exact: (p, x) => { const d = sub(x, p[1]); return add(mul(p[0], d.n < 0 ? fr(-d.n, d.d) : d), p[2]); },
  num: (p, x) => p[0] * Math.abs(x - p[1]) + p[2],
  eq: (p, hl) => `y = ${hlw(coef(p[0]), hl === 'a')}|${shift(p[1], hl === 'h')}|${tail(p[2], hl === 'k')}`,
};
const sqrt: Family = {
  id: 3, name: 'Raíz cuadrada', color: '#ffb04d', xDiv: 1,
  params: [{ key: 'a', vals: AS }, { key: 'h', vals: range(-4, 4) }, { key: 'k', vals: range(-4, 4) }],
  exact: (p, x) => {
    const d = sub(x, p[1]);
    if (!isInt(d) || d.n < 0) return null;
    const s = isqrt(d.n);
    return s < 0 ? null : add(mul(p[0], fr(s)), p[2]);
  },
  num: (p, x) => (x < p[1] ? NaN : p[0] * Math.sqrt(x - p[1]) + p[2]),
  eq: (p, hl) => `y = ${hlw(coef(p[0]), hl === 'a')}√<span class="rad">${shift(p[1], hl === 'h')}</span>${tail(p[2], hl === 'k')}`,
};
const sen: Family = {
  id: 4, name: 'Senoidales', color: '#b58cff', xDiv: 2,
  params: [
    { key: 'A', vals: range(1, 3) },
    { key: 'B', vals: [fr(1, 2), fr(1), fr(2)] },
    { key: 'C', vals: range(-2, 2) },
    { key: 'D', vals: range(-3, 3) },
  ],
  // x en unidades de π/2; el ángulo B(x−C)·π/2 = m·π/4. Solo m par da valores exactos.
  exact: (p, x) => {
    const m = mul(fr(2), mul(p[1], sub(x, p[2])));
    if (!isInt(m) || m.n % 2 !== 0) return null;
    const j = (((m.n / 2) % 4) + 4) % 4;
    return add(mul(p[0], fr([0, 1, 0, -1][j])), p[3]);
  },
  num: (p, x) => p[0] * Math.sin(p[1] * (x - p[2]) * Math.PI / 2) + p[3],
  eq: (p, hl) => {
    const c = p[2].n, b = p[1];
    const sh = c === 0 ? 'x' : `(x${hlw(` ${c > 0 ? MINUS : '+'} ${piStr(c)}`, hl === 'C')})`;
    let inner: string;
    if (b.n === 1 && b.d === 1) inner = c === 0 ? 'x' : sh.slice(1, -1);
    else inner = hlw(absStr(b), hl === 'B') + sh;
    const a = p[0].n === 1 ? '' : String(p[0].n);
    return `y = ${hlw(a, hl === 'A')} sen(${inner})${tail(p[3], hl === 'D')}`.replace('y =  sen', 'y = sen');
  },
};
const expo: Family = {
  id: 5, name: 'Exponenciales', color: '#ff6b6b', xDiv: 1,
  params: [{ key: 'a', vals: [fr(1), fr(2), fr(-1)] }, { key: 'h', vals: range(-3, 3) }, { key: 'k', vals: range(-4, 4) }],
  exact: (p, x) => {
    const e = sub(x, p[1]);
    if (!isInt(e) || Math.abs(e.n) > 20) return null;
    const pw = e.n >= 0 ? fr(2 ** e.n) : fr(1, 2 ** -e.n);
    return add(mul(p[0], pw), p[2]);
  },
  num: (p, x) => p[0] * 2 ** (x - p[1]) + p[2],
  eq: (p, hl) => {
    const a = p[0].n === 1 ? '' : p[0].n === -1 ? MINUS : `${p[0].n}·`;
    const e = p[1].n === 0 ? 'x' : shift(p[1], hl === 'h');
    return `y = ${hlw(a, hl === 'a')}2<sup>${e}</sup>${tail(p[2], hl === 'k')}`;
  },
};

export const FAMILIES: Family[] = [line, parab, abs, sqrt, sen, expo];
export const paramValues = (f: Family, idx: number[]): Fr[] => idx.map((i, k) => f.params[k].vals[i]);
export const paramNums = (f: Family, idx: number[]): number[] => paramValues(f, idx).map(val);
/** Texto de un valor de parámetro para los botones. */
export function valText(f: Family, k: number, v: Fr): string {
  if (f.id === 4 && f.params[k].key === 'C') return v.n === 0 ? '0' : (v.n < 0 ? MINUS : '') + piStr(v.n);
  return (v.n < 0 ? MINUS : '') + Math.abs(v.n) + (v.d !== 1 ? '/' + v.d : '');
}
