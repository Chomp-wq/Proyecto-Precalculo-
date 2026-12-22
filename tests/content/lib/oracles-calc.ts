/**
 * Oráculos de cálculo: parciales, integrales múltiples, series, EDO, Taylor, tangentes, signo, dominio,
 * series de potencias, puntos críticos y curvas. Cada uno recalcula la respuesta con un método
 * independiente del que usó el autor del contenido.
 */
import type { AnswerSpec, ExprAnswer, MultiAnswer, NumberAnswer, Oracle, SetAnswer, SimpleAnswer, TupleAnswer } from '@/core/types';
import { errMsg } from './engine';
import type { Reporter } from './report';
import { short } from './util';
import { MAX_POINTS, MIN_POINTS, REL, ABS, close, label, numTol, round, scalar, tryCompile, vars as varsOf } from './oracles';

export const CALC_KINDS = new Set(['partial', 'multi-integral', 'sum', 'ode', 'taylor', 'tangent', 'through', 'sign', 'domain', 'power-series', 'critical', 'on-curve', 'implicit']);

type Any = Oracle & { kind: string };

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** Generador pseudoaleatorio determinista (LCG) para muestrear puntos «feos». */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Puntos candidatos para `n` variables: mezcla de rangos positivos, negativos y mixtos. */
function samplePoints(n: number, count: number, domain: ([number, number] | undefined)[] = []): number[][] {
  const rnd = lcg(12345 + n);
  const out: number[][] = [];
  for (let i = 0; i < count; i++) {
    const mode = i % 3;
    out.push(
      Array.from({ length: n }, (_, j) => {
        const d = domain[j];
        if (d) return d[0] + rnd() * (d[1] - d[0]);
        if (mode === 0) return 0.3 + rnd() * 2.2;
        if (mode === 1) return -(0.3 + rnd() * 2.2);
        return (rnd() * 2 - 1) * 2.5;
      }),
    );
  }
  return out;
}

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];

/** Compara la respuesta (expr con varias variables) con una referencia en muchos puntos. */
function compareMulti(
  r: Reporter,
  field: string,
  o: Any,
  ans: ExprAnswer,
  names: string[],
  ref: (pt: number[]) => number,
  what: string,
): void {
  const g = tryCompile(r, field, o, ans.expr, names);
  if (!g) return;
  let used = 0;
  let bad = 0;
  let firstBad = '';
  for (const pt of samplePoints(names.length, 120, names.map((n) => ans.domain?.[n]))) {
    if (used >= MAX_POINTS + 6) break;
    const want = ref(pt);
    const got = g(...pt);
    if (!Number.isFinite(want) || !Number.isFinite(got)) continue;
    used++;
    if (!close(want, got, 1e-5, 1e-6)) {
      bad++;
      if (!firstBad) firstBad = `${names.map((n, i) => `${n} = ${round(pt[i]!)}`).join(', ')}: ${what} = ${round(want)}, la respuesta da ${round(got)}`;
    }
  }
  if (used < MIN_POINTS) r.add(field, `${label(o)}: solo se pudieron muestrear ${used} puntos válidos (mínimo ${MIN_POINTS}); revisa f, la respuesta o su dominio`, short(ans.expr));
  else if (bad > 0.25 * used) r.add(field, `${label(o)}: la respuesta NO coincide (${bad} de ${used} puntos): ${firstBad}`, `respuesta ${short(ans.expr, 50)}`);
}

function needKind<K extends SimpleAnswer['kind']>(r: Reporter, field: string, o: Any, a: SimpleAnswer, kinds: K[]): Extract<SimpleAnswer, { kind: K }> | null {
  if ((kinds as string[]).includes(a.kind)) return a as Extract<SimpleAnswer, { kind: K }>;
  r.add(field, `${label(o)} solo aplica a respuestas de tipo ${kinds.map((k) => `«${k}»`).join(' o ')} (la respuesta es «${a.kind}»)`);
  return null;
}

/** Compara un número de la respuesta con el calculado. */
function expectNumber(r: Reporter, field: string, o: Any, nm: NumberAnswer, got: number, what: string, at?: string): void {
  if (nm.special) {
    if (Number.isFinite(got)) r.add(field, `${label(o)}: la respuesta es «${nm.special}» pero ${what} da ${round(got)}`, at);
    return;
  }
  if (!Number.isFinite(got)) return void r.add(field, `${label(o)}: ${what} no es un número finito (${got}) y la respuesta es ${round(nm.value)}`, at);
  const t = numTol(nm);
  if (!close(got, nm.value, Math.max(t.rel, 1e-6), Math.max(t.abs, 1e-7))) r.add(field, `${label(o)}: ${what} da ${round(got)} y la respuesta es ${round(nm.value)}`, at);
}

/* -------------------------------------------------------------------------- */
/*  component                                                                  */
/* -------------------------------------------------------------------------- */

/** Aplica `component` a una respuesta tuple (componente i) o matrix (elemento i en orden por filas). */
export function componentOf(r: Reporter, field: string, o: Oracle, a: SimpleAnswer): SimpleAnswer | null {
  const c = o.component as number;
  let entry: string | undefined;
  let tol: number | undefined;
  let vs: string[] | undefined;
  if (a.kind === 'tuple') {
    entry = a.values[c];
    tol = a.tol;
    vs = a.vars;
  } else if (a.kind === 'matrix') {
    entry = a.rows.flat()[c];
    tol = a.tol;
  } else {
    r.add(field, `${label(o)}: \`component\` solo aplica a respuestas «tuple» o «matrix» (la respuesta es «${a.kind}»)`);
    return null;
  }
  if (entry === undefined || !Number.isInteger(c) || c < 0) {
    r.add(field, `${label(o)}: no existe la componente ${c} de la respuesta (índice desde 0)`);
    return null;
  }
  const names = varsOf(r, field, o, entry);
  if (!names) return null;
  if (names.length === 0) {
    const value = scalar(r.E, entry);
    if (!Number.isFinite(value)) {
      r.add(field, `${label(o)}: la componente ${c} («${entry}») no es un número finito`);
      return null;
    }
    return { kind: 'number', value, ...(tol !== undefined ? { tol } : {}) };
  }
  return { kind: 'expr', expr: entry, ...(vs ? { vars: vs } : {}) };
}

/* -------------------------------------------------------------------------- */
/*  Despachador                                                                */
/* -------------------------------------------------------------------------- */

export function checkCalcOracle(r: Reporter, field: string, whole: AnswerSpec, a: SimpleAnswer | MultiAnswer, o: Any): void {
  const E = r.E;
  const kind = (o as { kind: string }).kind;
  if (kind === 'critical') return checkCritical(r, field, a, o as Extract<Oracle, { kind: 'critical' }>);
  const sa = a as SimpleAnswer;
  try {
    switch (kind) {
      case 'partial': return checkPartial(r, field, sa, o as Extract<Oracle, { kind: 'partial' }>);
      case 'multi-integral': return checkMultiIntegral(r, field, sa, o as Extract<Oracle, { kind: 'multi-integral' }>);
      case 'sum': return checkSum(r, field, sa, o as Extract<Oracle, { kind: 'sum' }>);
      case 'ode': return checkOde(r, field, sa, o as Extract<Oracle, { kind: 'ode' }>);
      case 'taylor': return checkTaylor(r, field, sa, o as Extract<Oracle, { kind: 'taylor' }>);
      case 'tangent': return checkTangent(r, field, sa, o as Extract<Oracle, { kind: 'tangent' }>);
      case 'implicit': return checkImplicit(r, field, sa, o as Extract<Oracle, { kind: 'implicit' }>);
      case 'through': return checkThrough(r, field, sa, o as Extract<Oracle, { kind: 'through' }>);
      case 'sign': return checkSign(r, field, sa, o as Extract<Oracle, { kind: 'sign' }>);
      case 'domain': return checkDomain(r, field, sa, o as Extract<Oracle, { kind: 'domain' }>);
      case 'power-series': return checkPowerSeries(r, field, sa, o as Extract<Oracle, { kind: 'power-series' }>);
      case 'on-curve': return checkOnCurve(r, field, sa, o as Extract<Oracle, { kind: 'on-curve' }>);
    }
  } catch (e) {
    r.add(field, `${label(o)}: falló al comprobar (${errMsg(e)})`);
  }
  void E;
  void whole;
}

/* -------------------------------------------------------------------------- */
/*  partial                                                                    */
/* -------------------------------------------------------------------------- */

function checkPartial(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'partial' }>): void {
  const E = r.E;
  if (!Array.isArray(o.wrt) || o.wrt.length < 1 || o.wrt.length > 3) return void r.add(field, `${label(o)}: wrt debe tener de 1 a 3 variables (tiene ${Array.isArray(o.wrt) ? o.wrt.length : 0})`);
  const fv = varsOf(r, field, o, o.f);
  if (!fv) return;
  if (o.at !== undefined) {
    const nm = needKind(r, field, o, a, ['number']);
    if (!nm) return;
    const names = uniq([...fv, ...o.wrt, ...Object.keys(o.at)]);
    const pt = names.map((n) => (o.at![n] === undefined ? NaN : scalar(E, o.at![n]!)));
    if (pt.some((x) => !Number.isFinite(x))) return void r.add(field, `${label(o)}: \`at\` debe dar un valor finito a cada variable (${names.join(', ')})`);
    const got = E.nPartial(o.f, names, pt, o.wrt);
    expectNumber(r, field, o, nm, got, `la derivada parcial ∂${o.wrt.join('')} en el punto`, short(o.f, 40));
    return;
  }
  const ex = needKind(r, field, o, a, ['expr']);
  if (!ex) return;
  const av = varsOf(r, field, o, ex.expr);
  if (!av) return;
  const names = uniq([...fv, ...o.wrt, ...av]);
  compareMulti(r, field, o, ex, names, (pt) => E.nPartial(o.f, names, pt, o.wrt), `∂${o.wrt.join('')}f numérica`);
}

/* -------------------------------------------------------------------------- */
/*  multi-integral                                                             */
/* -------------------------------------------------------------------------- */

function checkMultiIntegral(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'multi-integral' }>): void {
  const E = r.E;
  const nm = needKind(r, field, o, a, ['number']);
  if (!nm) return;
  const n = o.vars?.length ?? 0;
  if (n < 2 || n > 3 || o.limits?.length !== n) return void r.add(field, `${label(o)}: vars y limits deben tener 2 o 3 elementos del mismo tamaño`);
  const f = tryCompile(r, field, o, o.f, o.vars);
  if (!f) return;
  const lims: [number | ((...v: number[]) => number), number | ((...v: number[]) => number)][] = [];
  for (let i = 0; i < n; i++) {
    const later = o.vars.slice(i + 1);
    const pair = o.limits[i]!.map((b) => {
      if (typeof b === 'number') return b;
      let vs: string[] | null;
      try {
        vs = E.variables(b);
      } catch (e) {
        r.add(field, `${label(o)}: el límite «${b}» no se puede interpretar (${errMsg(e)})`);
        return NaN;
      }
      const bad = vs.filter((v) => !later.includes(v));
      if (bad.length) {
        r.add(field, `${label(o)}: el límite «${b}» de ${o.vars[i]} usa «${bad.join('», «')}»: solo puede usar las variables exteriores (${later.join(', ') || 'ninguna'})`);
        return NaN;
      }
      if (vs.length === 0) return scalar(E, b);
      const g = E.compile(b, later);
      return (...v: number[]) => g(...v);
    });
    lims.push([pair[0]!, pair[1]!]);
  }
  if (lims.some((l) => l.some((b) => typeof b === 'number' && Number.isNaN(b)))) return;
  const got = E.nMultiIntegral((...v) => f(...v), lims);
  expectNumber(r, field, o, nm, got, 'la integral múltiple numérica', short(o.f, 40));
}

/* -------------------------------------------------------------------------- */
/*  sum                                                                        */
/* -------------------------------------------------------------------------- */

function checkSum(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'sum' }>): void {
  const E = r.E;
  const nm = needKind(r, field, o, a, ['number']);
  if (!nm) return;
  const v = o.var ?? 'n';
  const t = tryCompile(r, field, o, o.term, [v]);
  if (!t) return;
  const to = o.to === 'inf' ? Infinity : o.to;
  const got = E.nSum((k) => t(k), o.from, to);
  expectNumber(r, field, o, nm, got, 'la suma numérica', `Σ ${short(o.term, 30)}, ${v} = ${o.from}…${o.to}`);
}

/* -------------------------------------------------------------------------- */
/*  ode                                                                        */
/* -------------------------------------------------------------------------- */

function checkOde(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'ode' }>): void {
  const E = r.E;
  const ex = needKind(r, field, o, a, ['expr']);
  if (!ex) return;
  const indep = o.indep ?? 'x';
  const rep = E.analyzeOde(ex.expr, { residual: o.residual, order: o.order, indep, domain: ex.domain?.[indep] });
  if (rep.unknown.length) return void r.add(field, `${label(o)}: la solución usa variables que no corresponden: ${rep.unknown.join(', ')}`);
  if (!rep.satisfies) return void r.add(field, `${label(o)}: la respuesta NO satisface la ecuación diferencial «${short(o.residual, 40)} = 0»`, short(ex.expr, 50));
  if (!o.initial) {
    if (rep.rank !== o.order) r.add(field, `${label(o)}: una solución general debe llevar ${o.order} constante(s) independiente(s) y la respuesta tiene ${rep.rank}`, short(ex.expr, 50));
    return;
  }
  if (rep.constants.length > 0) return void r.add(field, `${label(o)}: es una solución particular y la respuesta aún lleva constantes (${rep.constants.join(', ')})`);
  const g = tryCompile(r, field, o, ex.expr, [indep]);
  if (!g) return;
  for (const c of o.initial) {
    const x0 = scalar(E, c.x);
    const want = scalar(E, c.value);
    if (!Number.isFinite(x0) || !Number.isFinite(want)) return void r.add(field, `${label(o)}: condición inicial inválida (${JSON.stringify(c)})`);
    const got = c.order === 0 ? g(x0) : E.nDeriv((t) => g(t), x0, 1);
    if (!Number.isFinite(got) || !close(got, want, 1e-5, 1e-6)) {
      r.add(field, `${label(o)}: no cumple la condición inicial ${c.order === 0 ? 'y' : "y'"}(${round(x0)}) = ${round(want)} (la respuesta da ${round(got)})`);
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  taylor                                                                     */
/* -------------------------------------------------------------------------- */

function checkTaylor(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'taylor' }>): void {
  const E = r.E;
  const ex = needKind(r, field, o, a, ['expr']);
  if (!ex) return;
  const v = o.var ?? 'x';
  const x0 = scalar(E, o.at);
  if (!Number.isFinite(x0)) return void r.add(field, `${label(o)}: «at» no es un número finito`);
  if (!Number.isInteger(o.degree) || o.degree < 0 || o.degree > 12) return void r.add(field, `${label(o)}: degree debe ser un entero de 0 a 12`);
  const coefs: number[] = [];
  let expr = o.f;
  let fact = 1;
  for (let k = 0; k <= o.degree; k++) {
    if (k > 0) {
      expr = E.diff(expr, v);
      fact *= k;
    }
    const val = E.evaluate(expr, { [v]: x0 });
    if (!Number.isFinite(val)) return void r.add(field, `${label(o)}: la derivada ${k} de f no está definida en ${round(x0)}`);
    coefs.push(val / fact);
  }
  const g = tryCompile(r, field, o, ex.expr, [v]);
  if (!g) return;
  let bad = 0;
  let first = '';
  const hs = [-1.3, -0.7, -0.31, -0.11, 0.07, 0.19, 0.43, 0.88, 1.4, 2.1];
  for (const h of hs) {
    const want = coefs.reduce((s, c, k) => s + c * h ** k, 0);
    const got = g(x0 + h);
    if (!Number.isFinite(got) || !close(want, got, 1e-6, 1e-7)) {
      bad++;
      if (!first) first = `${v} = ${round(x0 + h)}: el polinomio de Taylor da ${round(want)} y la respuesta ${round(got)}`;
    }
  }
  if (bad > 0) r.add(field, `${label(o)}: la respuesta NO es el polinomio de Taylor de grado ${o.degree} de ${short(o.f, 30)} en ${round(x0)} (${bad} de ${hs.length} puntos): ${first}`);
}

/* -------------------------------------------------------------------------- */
/*  tangent                                                                    */
/* -------------------------------------------------------------------------- */

function checkTangent(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'tangent' }>): void {
  const E = r.E;
  const ans = needKind(r, field, o, a, ['equation', 'expr']);
  if (!ans) return;
  const keys = Object.keys(o.at ?? {});
  if (keys.length < 1 || keys.length > 3) return void r.add(field, `${label(o)}: \`at\` debe dar de 1 a 3 variables`);
  const p0 = keys.map((k) => scalar(E, o.at[k]!));
  if (p0.some((x) => !Number.isFinite(x))) return void r.add(field, `${label(o)}: \`at\` tiene un valor que no es un número finito`);
  const implicit = 'implicit' in o && typeof o.implicit === 'string';
  let names: string[];
  let ref: (pt: number[]) => number;
  if (implicit) {
    names = keys;
    const F = (o as { implicit: string }).implicit;
    const grad = names.map((_, i) => E.nPartial(F, names, p0, [names[i]!]));
    if (grad.some((g) => !Number.isFinite(g)) || grad.every((g) => Math.abs(g) < 1e-9)) return void r.add(field, `${label(o)}: el gradiente de F en el punto no está definido o es nulo`);
    ref = (pt) => pt.reduce((s, x, i) => s + grad[i]! * (x - p0[i]!), 0);
  } else {
    const f = (o as { f: string }).f;
    const out = keys.length === 1 ? 'y' : 'z';
    if (keys.length > 2) return void r.add(field, `${label(o)}: la tangente a y = f(x) o z = f(x, y) lleva 1 o 2 variables en \`at\``);
    const f0 = E.nPartial(f, keys, p0, []);
    const grad = keys.map((k) => E.nPartial(f, keys, p0, [k]));
    if (![f0, ...grad].every(Number.isFinite)) return void r.add(field, `${label(o)}: f o su derivada no están definidas en el punto`);
    names = [...keys, out];
    ref = (pt) => pt[keys.length]! - (f0 + grad.reduce((s, g, i) => s + g * (pt[i]! - p0[i]!), 0));
  }
  // D_resp = lhs − rhs (o out − expr); debe ser un múltiplo constante no nulo de D_ref.
  let dAns: (pt: number[]) => number;
  if (ans.kind === 'equation') {
    const lv = varsOf(r, field, o, ans.lhs);
    const rv = varsOf(r, field, o, ans.rhs);
    if (!lv || !rv) return;
    const stray = uniq([...lv, ...rv]).filter((v) => !names.includes(v));
    if (stray.length) return void r.add(field, `${label(o)}: la ecuación usa «${stray.join('», «')}», que no son las variables ${names.join(', ')}`);
    const L = E.compile(ans.lhs, names);
    const R = E.compile(ans.rhs, names);
    dAns = (pt) => L(...pt) - R(...pt);
  } else {
    const av = varsOf(r, field, o, ans.expr);
    if (!av) return;
    const stray = av.filter((v) => !names.includes(v));
    if (stray.length) return void r.add(field, `${label(o)}: la expresión usa «${stray.join('», «')}», que no son las variables ${names.join(', ')}`);
    const g = E.compile(ans.expr, names);
    dAns = (pt) => pt[names.length - 1]! - g(...pt);
  }
  let q: number | null = null;
  let used = 0;
  for (const pt of samplePoints(names.length, 40)) {
    const d = ref(pt);
    const s = dAns(pt);
    if (!Number.isFinite(d) || !Number.isFinite(s) || Math.abs(d) < 1e-6) continue;
    used++;
    const ratio = s / d;
    if (q === null) q = ratio;
    else if (!close(ratio, q, 1e-6, 1e-8)) {
      return void r.add(field, `${label(o)}: la respuesta NO es la recta/plano tangente en el punto indicado`, short(ans.kind === 'expr' ? ans.expr : `${ans.lhs} = ${ans.rhs}`, 50));
    }
  }
  if (used < MIN_POINTS || q === null || Math.abs(q) < 1e-9) r.add(field, `${label(o)}: la respuesta NO es la recta/plano tangente en el punto indicado`, short(ans.kind === 'expr' ? ans.expr : `${ans.lhs} = ${ans.rhs}`, 50));
}

/* -------------------------------------------------------------------------- */
/*  implicit                                                                   */
/* -------------------------------------------------------------------------- */

/** Raíz de g más cercana a y0 (Newton con derivada numérica, sin alejarse más de `reach`). */
function nearRoot(g: (y: number) => number, y0: number, reach: number): number {
  let y = y0;
  for (let i = 0; i < 40; i++) {
    const v = g(y);
    const h = 1e-6 * Math.max(1, Math.abs(y));
    const slope = (g(y + h) - g(y - h)) / (2 * h);
    if (!Number.isFinite(v) || !Number.isFinite(slope) || slope === 0) return NaN;
    const step = v / slope;
    y -= step;
    if (Math.abs(y - y0) > reach) return NaN;
    if (Math.abs(step) < 1e-13 * Math.max(1, Math.abs(y))) return y;
  }
  return NaN;
}

/**
 * Despeja numéricamente `dep` en puntos de la curva o superficie, la mueve un poco en `wrt` y mide la
 * razón de cambio (extrapolada): no usa la fórmula −F_x/F_y ni ninguna derivada simbólica.
 */
function checkImplicit(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'implicit' }>): void {
  const ans = needKind(r, field, o, a, ['expr']);
  if (!ans) return;
  const dep = o.dep ?? 'y';
  const order = o.order ?? 1;
  const rv = varsOf(r, field, o, o.relation);
  const av = varsOf(r, field, o, ans.expr);
  if (!rv || !av) return;
  if (o.wrt === dep || !rv.includes(dep) || !rv.includes(o.wrt)) return void r.add(field, `${label(o)}: la relación debe contener a «${dep}» y a «${o.wrt}», que son distintas`);
  const stray = av.filter((v) => !rv.includes(v));
  if (stray.length) return void r.add(field, `${label(o)}: la respuesta usa «${stray.join('», «')}», que no está en la relación`);
  const F = tryCompile(r, field, o, o.relation, rv);
  const g = tryCompile(r, field, o, ans.expr, rv);
  if (!F || !g) return;
  const iDep = rv.indexOf(dep);
  const iWrt = rv.indexOf(o.wrt);
  const at = (pt: number[], x: number, y: number): number => F(...pt.map((v, i) => (i === iDep ? y : i === iWrt ? x : v)));
  let used = 0;
  let bad = 0;
  let firstBad = '';
  for (const pt of samplePoints(rv.length, 400, rv.map((n) => ans.domain?.[n]))) {
    if (used >= MAX_POINTS + 6) break;
    const x0 = pt[iWrt]!;
    // Si la relación llega lejos (x² + y² = 400), también se busca desde más lejos del origen.
    const y0 = [1, 4, 12].map((k) => nearRoot((y) => at(pt, x0, y), k * pt[iDep]!, 10 * k)).find(Number.isFinite) ?? NaN;
    if (!Number.isFinite(y0)) continue;
    const h = order === 1 ? 1e-3 : 4e-3;
    const move = (d: number): number => nearRoot((y) => at(pt, x0 + d, y), y0, 0.5);
    const quot = (d: number): number => (order === 1 ? (move(d) - move(-d)) / (2 * d) : (move(d) - 2 * y0 + move(-d)) / (d * d));
    const coarse = quot(h);
    const fine = quot(h / 2);
    // Cerca de una tangente vertical las dos estimaciones difieren: ese punto no sirve de prueba.
    if (!close(coarse, fine, 1e-3, 1e-4)) continue;
    const want = (4 * fine - coarse) / 3;
    const got = g(...pt.map((v, i) => (i === iDep ? y0 : v)));
    if (!Number.isFinite(want) || !Number.isFinite(got)) continue;
    used++;
    if (!close(want, got, 1e-4, 1e-5)) {
      bad++;
      if (!firstBad) firstBad = `${rv.map((n, i) => `${n} = ${round(i === iDep ? y0 : pt[i]!)}`).join(', ')}: la derivada numérica es ${round(want)} y la respuesta da ${round(got)}`;
    }
  }
  if (used < MIN_POINTS) r.add(field, `${label(o)}: solo se encontraron ${used} puntos de la relación (mínimo ${MIN_POINTS}); revisa la relación o da un \`domain\``, short(o.relation));
  else if (bad > 0.1 * used) r.add(field, `${label(o)}: la respuesta NO es la derivada implícita (${bad} de ${used} puntos): ${firstBad}`, `respuesta ${short(ans.expr, 50)}`);
}

/* -------------------------------------------------------------------------- */
/*  through                                                                    */
/* -------------------------------------------------------------------------- */

function checkThrough(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'through' }>): void {
  const E = r.E;
  const ans = needKind(r, field, o, a, ['equation', 'tuple']);
  if (!ans) return;
  if (!Array.isArray(o.points) || o.points.length < 1) return void r.add(field, `${label(o)}: points debe tener al menos un punto`);
  if (ans.kind === 'tuple') return checkLinePasses(r, field, o, ans, o.points);
  const lv = varsOf(r, field, o, ans.lhs);
  const rv = varsOf(r, field, o, ans.rhs);
  if (!lv || !rv) return;
  const names = uniq([...Object.keys(o.points[0]!)]);
  const stray = uniq([...lv, ...rv]).filter((v) => !names.includes(v));
  if (stray.length) return void r.add(field, `${label(o)}: la ecuación usa «${stray.join('», «')}» y los puntos solo dan ${names.join(', ')}`);
  const L = E.compile(ans.lhs, names);
  const R = E.compile(ans.rhs, names);
  o.points.forEach((p, i) => {
    const pt = names.map((n) => scalar(E, p[n] as number | string));
    if (pt.some((x) => !Number.isFinite(x))) return void r.add(field, `${label(o)}: el punto ${i + 1} no da un valor finito a cada variable (${names.join(', ')})`);
    const l = L(...pt);
    const rr = R(...pt);
    if (!Number.isFinite(l) || !Number.isFinite(rr)) return void r.add(field, `${label(o)}: la ecuación no está definida en el punto ${i + 1}`);
    if (Math.abs(l - rr) > 1e-7 + 1e-6 * (Math.abs(l) + Math.abs(rr))) {
      r.add(field, `${label(o)}: la ecuación NO se cumple en el punto ${i + 1} (${names.map((n, k) => `${n} = ${round(pt[k]!)}`).join(', ')}): lhs = ${round(l)}, rhs = ${round(rr)}`);
    }
  });
}

/** Una parametrización r(t) pasa por cada punto (componentes en el orden de las claves del punto). */
function checkLinePasses(r: Reporter, field: string, o: Oracle, ans: TupleAnswer, points: Record<string, number | string>[]): void {
  const E = r.E;
  const param = ans.vars?.[0] ?? 't';
  const comps = ans.values.map((v) => tryCompile(r, field, o, v, [param]));
  if (comps.some((c) => !c)) return;
  const fs = comps as ((t: number) => number)[];
  const q0 = fs.map((f) => f(0));
  const dir = fs.map((f, i) => f(1) - q0[i]!);
  points.forEach((p, k) => {
    const pt = Object.keys(p).map((n) => scalar(E, p[n] as number | string));
    if (pt.length !== fs.length || pt.some((x) => !Number.isFinite(x))) return void r.add(field, `${label(o)}: el punto ${k + 1} debe tener ${fs.length} coordenadas finitas`);
    const i = dir.findIndex((d) => Math.abs(d) > 1e-9);
    if (i < 0) return void r.add(field, `${label(o)}: la parametrización no tiene dirección`);
    const t = (pt[i]! - q0[i]!) / dir[i]!;
    const ok = fs.every((f, j) => Math.abs(f(t) - pt[j]!) <= 1e-7 + 1e-6 * Math.abs(pt[j]!));
    if (!ok) r.add(field, `${label(o)}: la recta NO pasa por el punto ${k + 1} (${pt.map(round).join(', ')})`);
  });
}

/* -------------------------------------------------------------------------- */
/*  sign / domain (conjuntos descritos por una condición)                      */
/* -------------------------------------------------------------------------- */

interface Piece { lo: number; hi: number; loClosed: boolean; hiClosed: boolean }

function setMatches(
  r: Reporter,
  field: string,
  o: Oracle,
  intervalText: string,
  holds: (x: number) => boolean,
  special: (lo: number, hi: number) => number[],
  within: Piece[] | null,
  what: string,
): void {
  const E = r.E;
  let pieces: Piece[];
  try {
    pieces = E.parseIntervals(intervalText).pieces;
  } catch (e) {
    return void r.add(field, `${label(o)}: no se entiende el intervalo «${intervalText}» (${errMsg(e)})`);
  }
  const inP = (ps: Piece[], x: number): boolean => ps.some((p) => (x > p.lo || (x === p.lo && p.loClosed)) && (x < p.hi || (x === p.hi && p.hiClosed)));
  const inSet = (x: number): boolean => inP(pieces, x);
  const expected = (x: number): boolean => holds(x) && (within === null || inP(within, x));
  const finite = [...pieces, ...(within ?? [])].flatMap((p) => [p.lo, p.hi]).filter(Number.isFinite);
  const L = finite.length ? Math.min(...finite) - 4 : -10;
  const R = finite.length ? Math.max(...finite) + 4 : 10;
  const tests = new Set<number>();
  const N = 600;
  for (let i = 0; i < N; i++) tests.add(L + ((R - L) * (i + 0.4321)) / N);
  for (const far of [-1e4, -1e3, -100, -30, 30, 100, 1e3, 1e4]) tests.add(far + 0.123);
  for (const e of finite) for (const d of [-1e-4, 1e-4, -1e-2, 1e-2]) tests.add(e + d * (1 + Math.abs(e)));
  const exact = new Set<number>(finite);
  for (const s of special(L, R)) {
    const near = finite.find((e) => Math.abs(e - s) <= 1e-6 * (1 + Math.abs(e)));
    exact.add(near ?? s);
  }
  let bad = 0;
  let first = '';
  const test = (x: number, isExact: boolean): void => {
    const want = expected(x);
    const got = inSet(x);
    if (want !== got) {
      bad++;
      if (!first) first = `en x = ${round(x)}${isExact ? ' (punto frontera o aislado)' : ''} ${what} ${want ? 'se cumple' : 'NO se cumple'} y la respuesta ${got ? 'lo incluye' : 'no lo incluye'}`;
    }
  };
  for (const x of tests) test(x, false);
  for (const x of exact) test(x, true);
  if (bad > 0) r.add(field, `${label(o)}: el conjunto de la respuesta NO coincide con el real (${bad} discrepancias): ${first}`, short(intervalText, 50));
}

const SIGN_TEST: Record<string, (v: number, tol: number) => boolean> = {
  '>0': (v, t) => v > t,
  '<0': (v, t) => v < -t,
  '>=0': (v, t) => v >= -t,
  '<=0': (v, t) => v <= t,
};

function checkSign(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'sign' }>): void {
  const E = r.E;
  const iv = needKind(r, field, o, a, ['interval']);
  if (!iv) return;
  const test = SIGN_TEST[o.is];
  if (!test) return void r.add(field, `${label(o)}: \`is\` debe ser '>0', '<0', '>=0' o '<=0' (es ${JSON.stringify(o.is)})`);
  const v = o.var ?? 'x';
  const g = tryCompile(r, field, o, o.expr, [v]);
  if (!g) return;
  const holds = (x: number): boolean => {
    const val = g(x);
    // El tope (polos) crece con |x|: un polinomio cúbico vale 4e12 en x = 1e4 sin que haya ningún polo.
    if (!Number.isFinite(val) || Math.abs(val) > 1e12 * Math.max(1, Math.abs(x)) ** 6) return false;
    // La tolerancia es relativa a los vecinos: 2/x^3 en x = 1e4 vale 2e-12 y sigue siendo positivo.
    const near = Math.abs(g(x + 0.5)) + Math.abs(g(x - 0.5));
    const tol = 1e-9 * (Number.isFinite(near) ? near : 1) + 1e-15;
    return test(val, tol);
  };
  let within: Piece[] | null = null;
  if (o.within) {
    try {
      within = E.parseIntervals(o.within).pieces;
    } catch (e) {
      return void r.add(field, `${label(o)}: \`within\` no es un intervalo válido (${errMsg(e)})`);
    }
  }
  const special = (lo: number, hi: number): number[] => {
    const { roots, poles } = E.scanRoots((t) => g(t), lo, hi, 6000);
    return [...roots, ...poles];
  };
  setMatches(r, field, o, iv.value, holds, special, within, `«${short(o.expr, 24)} ${o.is}»`);
}

function checkDomain(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'domain' }>): void {
  const E = r.E;
  const iv = needKind(r, field, o, a, ['interval']);
  if (!iv) return;
  const v = o.var ?? 'x';
  const g = tryCompile(r, field, o, o.f, [v]);
  if (!g) return;
  const holds = (x: number): boolean => {
    const val = Math.abs(g(x));
    if (Number.isNaN(val)) return false;
    if (val <= 1e12) return true;
    // Enorme: es un polo si los vecinos son mucho menores; si también son enormes, la función solo crece mucho (e^x, x⁵).
    const d = 1e-3 * Math.max(1, Math.abs(x));
    const near = [g(x - d), g(x + d)].map(Math.abs).filter((y) => !Number.isNaN(y));
    return near.length > 0 && near.every((y) => y > 1e200 || y > 1e-3 * val);
  };
  const special = (lo: number, hi: number): number[] => {
    const pts: number[] = [];
    for (let k = Math.ceil(lo * 2); k <= Math.floor(hi * 2); k++) pts.push(k / 2);
    for (let k = Math.ceil((lo * 2) / Math.PI); k <= Math.floor((hi * 2) / Math.PI); k++) pts.push((k * Math.PI) / 2);
    pts.push(...E.scanRoots((t) => g(t), lo, hi, 6000).poles);
    return pts;
  };
  setMatches(r, field, o, iv.value, holds, special, null, `f(x) = ${short(o.f, 24)} está definida; `);
}

/* -------------------------------------------------------------------------- */
/*  power-series                                                               */
/* -------------------------------------------------------------------------- */

/** Radio de convergencia por el cociente (con respaldo en la raíz) con extrapolación; Infinity, 0 o un valor. */
function radiusOf(c: (n: number) => number, from: number): number {
  const grids = [[40, 80, 160], [20, 40, 80], [10, 20, 40]];
  for (const ns of grids) {
    const rs = ns.map((n) => {
      const a = Math.abs(c(from + n));
      const b = Math.abs(c(from + n + 1));
      if (Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0) return a / b;
      return Math.pow(Math.abs(c(from + n)), -1 / (from + n));
    });
    if (!rs.every(Number.isFinite)) continue;
    const [r1, r2, r3] = rs as [number, number, number];
    if (r3 > 1.4 * r2 && r2 > 1.4 * r1) return Infinity;
    if (r3 < 0.7 * r2 && r2 < 0.7 * r1) return 0;
    return 2 * r3 - r2;
  }
  return NaN;
}

/** ¿Converge la serie numérica Σ c_n xⁿ? `null` si no se puede decidir con seguridad. */
function endpointConverges(c: (n: number) => number, x: number, from: number): boolean | null {
  const t = (n: number): number => c(n) * x ** n;
  const N1 = from + 400;
  const N2 = from + 800;
  const a = Math.abs(t(N1));
  const b = Math.abs(t(N2));
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0 || b === 0) return null;
  const p = -Math.log(b / a) / Math.log(N2 / N1);
  if (p > 1.25) return true;
  const alternating = Array.from({ length: 6 }, (_, k) => t(N1 + k) * t(N1 + k + 1) < 0).every(Boolean);
  if (alternating) {
    if (p > 0.15 && b < a) return true;
    if (p < 0.05) return false;
    return null;
  }
  if (p < 0.8) return false;
  return null;
}

function checkPowerSeries(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'power-series' }>): void {
  const E = r.E;
  const ans = needKind(r, field, o, a, ['interval', 'number']);
  if (!ans) return;
  const c = tryCompile(r, field, o, o.coef, ['n']);
  if (!c) return;
  const ctr = scalar(E, o.center);
  if (!Number.isFinite(ctr)) return void r.add(field, `${label(o)}: «center» no es un número finito`);
  const from = o.from ?? 0;
  const R = radiusOf((n) => c(n), from);
  if (Number.isNaN(R)) return; // no se pudo decidir: no falla
  if (ans.kind === 'number') {
    if (ans.special === 'inf') {
      if (Number.isFinite(R)) r.add(field, `${label(o)}: la respuesta es «inf» pero el radio calculado es ${round(R)}`);
      return;
    }
    if (ans.special) return;
    if (!Number.isFinite(R) || !close(R, ans.value, 5e-3, 1e-3)) r.add(field, `${label(o)}: el radio de convergencia calculado es ${round(R)} y la respuesta es ${round(ans.value)}`, short(o.coef, 40));
    return;
  }
  let pieces: Piece[];
  try {
    pieces = E.parseIntervals(ans.value).pieces;
  } catch (e) {
    return void r.add(field, `${label(o)}: no se entiende el intervalo (${errMsg(e)})`);
  }
  if (R === Infinity) {
    if (!(pieces.length === 1 && pieces[0]!.lo === -Infinity && pieces[0]!.hi === Infinity)) r.add(field, `${label(o)}: el radio calculado es infinito y la respuesta es ${short(ans.value, 30)} (debería ser R)`);
    return;
  }
  if (R === 0) {
    if (!(pieces.length === 1 && pieces[0]!.lo === pieces[0]!.hi && close(pieces[0]!.lo, ctr, 1e-9, 1e-9))) r.add(field, `${label(o)}: el radio calculado es 0 y la respuesta debería ser {${round(ctr)}}`);
    return;
  }
  if (pieces.length !== 1 || !Number.isFinite(pieces[0]!.lo) || !Number.isFinite(pieces[0]!.hi)) {
    return void r.add(field, `${label(o)}: la respuesta debe ser un solo intervalo acotado centrado en ${round(ctr)} con radio ${round(R)}`);
  }
  const p = pieces[0]!;
  if (!close(p.lo, ctr - R, 5e-3, 1e-3) || !close(p.hi, ctr + R, 5e-3, 1e-3)) {
    return void r.add(field, `${label(o)}: el intervalo esperado es de ${round(ctr - R)} a ${round(ctr + R)} y la respuesta es de ${round(p.lo)} a ${round(p.hi)}`, short(o.coef, 40));
  }
  const left = endpointConverges((n) => c(n), -R, from);
  const right = endpointConverges((n) => c(n), R, from);
  if (left !== null && left !== p.loClosed) r.add(field, `${label(o)}: en el extremo izquierdo la serie ${left ? 'converge (debería llevar corchete)' : 'diverge (debería llevar paréntesis)'}`);
  if (right !== null && right !== p.hiClosed) r.add(field, `${label(o)}: en el extremo derecho la serie ${right ? 'converge (debería llevar corchete)' : 'diverge (debería llevar paréntesis)'}`);
}

/* -------------------------------------------------------------------------- */
/*  critical                                                                   */
/* -------------------------------------------------------------------------- */

function checkCritical(r: Reporter, field: string, a: SimpleAnswer | MultiAnswer, o: Extract<Oracle, { kind: 'critical' }>): void {
  const E = r.E;
  const vs = o.vars;
  if (!Array.isArray(vs) || vs.length < 1) return void r.add(field, `${label(o)}: vars debe nombrar las variables de f`);
  const fv = varsOf(r, field, o, o.f);
  if (!fv) return;
  const names = uniq([...vs, ...fv]);
  const grad = (pt: number[]): number => Math.max(...vs.map((v) => Math.abs(E.nPartial(o.f, names, pt, [v]))));
  const scaleAt = (pt: number[]): number => 1 + Math.max(...vs.map((v) => Math.abs(E.nPartial(o.f, names, pt.map((x, i) => (i === names.indexOf(v) ? x + 0.5 : x)), [v]))));
  const check = (coords: number[], where: string): void => {
    if (coords.length !== vs.length) return void r.add(field, `${label(o)}: ${where} tiene ${coords.length} coordenada(s) y f tiene ${vs.length} variable(s)`);
    const pt = names.map((n) => {
      const i = vs.indexOf(n);
      return i >= 0 ? coords[i]! : 1;
    });
    const g = grad(pt);
    if (!Number.isFinite(g)) return void r.add(field, `${label(o)}: f no es derivable en ${where}`);
    if (g > 1e-5 * scaleAt(pt) + 1e-7) r.add(field, `${label(o)}: ${where} NO es punto crítico (el gradiente vale ${round(g)})`);
  };
  const entry = (s: string): number => scalar(E, s);
  const resolved: SimpleAnswer | MultiAnswer = a.kind === 'multi' && o.part !== undefined ? a.parts[o.part]!.answer : a;
  if (resolved.kind === 'multi') {
    // cada parte es una coordenada (number) o un punto (tuple)
    const coords: number[] = [];
    for (const p of resolved.parts) {
      if (p.answer.kind === 'number') coords.push(p.answer.value);
      else if (p.answer.kind === 'tuple') coords.push(...p.answer.values.map(entry));
      else return void r.add(field, `${label(o)}: las partes de la respuesta deben ser «number» o «tuple»`);
    }
    return check(coords, 'el punto formado por las partes');
  }
  if (resolved.kind === 'tuple') return check(resolved.values.map(entry), 'el punto de la respuesta');
  if (resolved.kind === 'set') {
    const s = resolved as SetAnswer;
    if (vs.length !== 1) return void r.add(field, `${label(o)}: un conjunto de valores solo sirve para una variable (f′ = 0)`);
    s.values.forEach((v, i) => check([entry(v)], `el valor ${i + 1} («${v}»)`));
    return;
  }
  if (resolved.kind === 'number') {
    if (vs.length !== 1) return void r.add(field, `${label(o)}: un solo número no define un punto de ${vs.length} variables`);
    return check([resolved.value], 'el valor de la respuesta');
  }
  r.add(field, `${label(o)} solo aplica a respuestas «tuple», «set», «number» o «multi» (la respuesta es «${resolved.kind}»)`);
}

/* -------------------------------------------------------------------------- */
/*  on-curve                                                                   */
/* -------------------------------------------------------------------------- */

function checkOnCurve(r: Reporter, field: string, a: SimpleAnswer, o: Extract<Oracle, { kind: 'on-curve' }>): void {
  const E = r.E;
  const pl = needKind(r, field, o, a, ['plot']);
  if (!pl) return;
  const names = o.vars ?? ['x', 'y'];
  const F = tryCompile(r, field, o, o.expr, names);
  if (!F) return;
  const check = (x: number, y: number, where: string): void => {
    const v = F(x, y);
    if (!Number.isFinite(v)) return void r.add(field, `${label(o)}: «${short(o.expr, 30)}» no está definida en ${where}`);
    const scale = 1 + Math.abs(F(x + 0.5, y)) + Math.abs(F(x, y + 0.5));
    if (Math.abs(v) > 1e-6 * (Number.isFinite(scale) ? scale : 1)) r.add(field, `${label(o)}: ${where} NO satisface «${short(o.expr, 30)}» = 0 (vale ${round(v)})`);
  };
  if (pl.mode === 'points') {
    (pl.points ?? []).forEach((p, i) => check(p[0], p[1], `el punto ${i + 1} (${p[0]}, ${p[1]})`));
    return;
  }
  const g = tryCompile(r, field, o, pl.expr ?? '0', ['x']);
  if (!g) return;
  let used = 0;
  for (let x = pl.x[0]; x <= pl.x[1] && used < 12; x += (pl.x[1] - pl.x[0]) / 23.1) {
    const y = g(x);
    if (!Number.isFinite(y)) continue;
    used++;
    check(x, y, `la curva en x = ${round(x)}`);
  }
  void E;
  void REL;
  void ABS;
}
