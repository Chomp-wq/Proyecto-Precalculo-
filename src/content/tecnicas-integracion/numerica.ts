/**
 * Integración aproximada: regla del punto medio, del trapecio y de Simpson, y cotas de error.
 * Todos los cálculos son exactos (Frac); solo se redondea cuando el enunciado lo pide.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Figure, Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';

const VARIANTS = ['punto-medio', 'trapecio', 'simpson', 'cota-error'] as const;
type Variant = (typeof VARIANTS)[number];
type Rule = 'punto-medio' | 'trapecio' | 'simpson';

const F = (n: number, d = 1): Frac => Frac.of(n, d);
const num = (x: Frac): string => fmt.num(x);
const par = (x: Frac): string => fmt.paren(x);

function terminating(f: Frac): boolean {
  let d = f.d;
  let twos = 0;
  let fives = 0;
  while (d % 2 === 0) { d /= 2; twos += 1; }
  while (d % 5 === 0) { d /= 5; fives += 1; }
  // Decimal exacto y corto (a lo más 4 cifras); si no, se pide como fracción.
  return d === 1 && Math.max(twos, fives) <= 4;
}

const NOTE_EXACT = 'Escribe el resultado como entero, decimal exacto o fracción simplificada.';

/** Respuesta numérica de un valor exacto: decimal exacto si termina; fracción si no; o redondeada. */
function numAnswer(v: Frac, round: number | null): SimpleAnswer {
  if (round !== null) return ans.rounded(v.toNumber(), round);
  return terminating(v) ? ans.num(v.toNumber()) : ans.frac(v);
}

/** Une los términos de una suma respetando el signo (nada de `+ -`). */
const joinSum = (terms: string[]): string =>
  terms.reduce((acc, t) => (t.startsWith('-') ? `${acc} - ${t.slice(1)}` : `${acc} + ${t}`));

/** Pasos de la suma con pesos: `f_0 + 2 f_1 + …` con los valores sustituidos. */
function weightedSum(weights: number[], values: Frac[]): string {
  return joinSum(weights.map((w, i) => (w === 1 ? num(values[i]!) : r`${w}\cdot ${par(values[i]!)}`)));
}

/* -------------------------------------------------------------------------- */
/*  Funciones con valores racionales                                           */
/* -------------------------------------------------------------------------- */

interface Fn {
  tex: string;
  at: (x: Frac) => Frac;
}

const polyFn = (P: Poly): Fn => ({ tex: P.toLatex('x').match(/[+-]/g) && P.toLatex('x').replace(/^-/, "").match(/[+-]/) ? r`\left(${P.toLatex('x')}\right)` : P.toLatex('x'), at: (x) => P.eval(x) });
const recip: Fn = { tex: r`\frac{1}{x}`, at: (x) => F(1).div(x) };
const lorentz: Fn = { tex: r`\frac{1}{1 + x^{2}}`, at: (x) => F(1).div(F(1).add(x.mul(x))) };

function chooseFn(rng: Rng, level: Level): { f: Fn; lo: number; L: number; ns: number[]; round: number | null } {
  if (level === 1) {
    const a = rng.int(1, 3);
    const c = rng.int(0, 4);
    return { f: polyFn(Poly.of(a, 0, c)), lo: 0, L: rng.pick([2, 4]), ns: [4], round: null };
  }
  if (level === 2) {
    const k = rng.int(0, 2);
    if (k === 0) return { f: polyFn(Poly.of(rng.int(1, 3), rng.int(0, 3), rng.int(0, 4))), lo: rng.int(0, 1), L: 4, ns: [4], round: null };
    if (k === 1) return { f: polyFn(Poly.of(1, rng.int(0, 2), rng.int(0, 3), rng.int(0, 3))), lo: 0, L: rng.pick([2, 3]), ns: [4, 6], round: null };
    return { f: polyFn(Poly.of(rng.int(1, 2), 0, rng.int(-2, 0), rng.int(1, 5))), lo: 0, L: 2, ns: [4], round: null };
  }
  const k = rng.int(0, 2);
  if (k === 0) return { f: recip, lo: rng.int(1, 2), L: rng.pick([1, 2, 3, 4]), ns: [4], round: 4 };
  if (k === 1) return { f: lorentz, lo: rng.int(0, 1), L: rng.pick([1, 2, 3]), ns: [4, 6], round: 4 };
  return { f: polyFn(Poly.of(1, 0, 0, rng.int(1, 3))), lo: rng.int(0, 1), L: 3, ns: [6], round: null };
}

interface Setup {
  f: Fn;
  lo: Frac;
  hi: Frac;
  n: number;
  dx: Frac;
  round: number | null;
}

function makeSetup(rng: Rng, level: Level, rule: Rule): Setup {
  const { f, lo, L, ns, round } = chooseFn(rng, level);
  let n = rng.pick(ns);
  if (rule === 'simpson' && n % 2 !== 0) n += 1;
  // Para el punto medio, n = 3 es válido y variado.
  if (rule === 'punto-medio' && level === 2 && L === 3 && rng.bool(0.4)) n = 3;
  return { f, lo: F(lo), hi: F(lo + L), n, dx: F(L, n), round };
}

const nodes = (s: Setup): Frac[] => Array.from({ length: s.n + 1 }, (_, i) => s.lo.add(s.dx.mul(i)));
const mids = (s: Setup): Frac[] => Array.from({ length: s.n }, (_, i) => s.lo.add(s.dx.mul(F(2 * i + 1, 2))));

function simpsonWeights(n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2));
}
function trapWeights(n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? 1 : 2));
}

const sumOf = (w: number[], v: Frac[]): Frac => v.reduce((acc, x, i) => acc.add(x.mul(w[i]!)), F(0));

/** Tabla de nodos y valores como figura. */
function valuesTable(xs: Frac[], fs: Frac[], withIndex = false): Figure {
  const headers = [r`$x$`, ...xs.map((x) => `$${num(x)}$`)];
  const rows = [[r`$f(x)$`, ...fs.map((v) => `$${num(v)}$`)]];
  void withIndex;
  return table({ headers, rows, alt: `Tabla con los valores de f en ${xs.length} puntos igualmente espaciados.` });
}

/** Expresión del motor para el oráculo de un valor: pura aritmética con los números ya evaluados. */
const arith = (c: Frac, w: number[], v: Frac[]): string => `(${c.toExpr()})*(${w.map((wi, i) => `${wi}*(${v[i]!.toExpr()})`).join(' + ')})`;

/* -------------------------------------------------------------------------- */
/*  Reglas con función                                                         */
/* -------------------------------------------------------------------------- */

function ruleNames(rule: Rule): { name: string; sym: string } {
  return rule === 'trapecio'
    ? { name: 'del trapecio', sym: 'T' }
    : rule === 'simpson'
      ? { name: 'de Simpson', sym: 'S' }
      : { name: 'del punto medio', sym: 'M' };
}

function formatNote(round: number | null): string {
  return round === null ? NOTE_EXACT : `Redondea el resultado a ${round === 4 ? 'cuatro' : 'tres'} decimales.`;
}

function ruleWithFunction(rng: Rng, level: Level, rule: Rule): Problem {
  const s = makeSetup(rng, level, rule);
  const { name, sym } = ruleNames(rule);
  const xs = nodes(s);
  const ms = mids(s);
  const pts = rule === 'punto-medio' ? ms : xs;
  const fv = pts.map((x) => s.f.at(x));
  const w = rule === 'simpson' ? simpsonWeights(s.n) : rule === 'trapecio' ? trapWeights(s.n) : Array(s.n).fill(1);
  const coef = rule === 'trapecio' ? s.dx.div(2) : rule === 'simpson' ? s.dx.div(3) : s.dx;
  const isR = s.round !== null;
  const fvN = fv.map((q) => q.toNumber());
  const totalN = fvN.reduce((acc, q, i) => acc + w[i]! * q, 0);
  const total = isR ? F(0) : sumOf(w, fv);
  const value = isR ? F(0) : coef.mul(total);
  const valueN = coef.toNumber() * totalN;
  const shown = (q: Frac): string => (isR ? fmt.dec(q.toNumber(), 5) : num(q));
  const wsum = isR ? joinSum(w.map((wi, i) => (wi === 1 ? fmt.dec(fvN[i]!, 5) : r`${wi}\cdot ${fmt.dec(fvN[i]!, 5)}`))) : weightedSum(w, fv);
  const lo = num(s.lo);
  const hi = num(s.hi);
  const coefTex = rule === 'trapecio' ? r`\frac{\Delta x}{2}` : rule === 'simpson' ? r`\frac{\Delta x}{3}` : r`\Delta x`;
  const formula =
    rule === 'trapecio'
      ? r`T_{n} = \frac{\Delta x}{2}\left[f(x_0) + 2f(x_1) + \cdots + 2f(x_{n-1}) + f(x_n)\right]`
      : rule === 'simpson'
        ? r`S_{n} = \frac{\Delta x}{3}\left[f(x_0) + 4f(x_1) + 2f(x_2) + \cdots + 4f(x_{n-1}) + f(x_n)\right]`
        : r`M_{n} = \Delta x\left[f(m_1) + f(m_2) + \cdots + f(m_n)\right]`;
  const useSteps: SolutionStep[] = [];
  const dxText = r`El ancho de cada subintervalo es $\Delta x = \frac{b - a}{n} = \frac{${hi} - ${par(s.lo)}}{${s.n}} = ${num(s.dx)}$.`;
  useSteps.push(
    step(dxText, r`\Delta x = \frac{${hi} - ${par(s.lo)}}{${s.n}} = ${num(s.dx)}`, { prompt: r`¿Cuánto vale $\Delta x$?`, answer: numAnswer(s.dx, null) }),
  );
  if (rule === 'punto-medio') {
    useSteps.push(
      step(
        r`Los puntos medios son los centros de los subintervalos: $m_i = a + \left(i - \frac{1}{2}\right)\Delta x$. Evalúa $f$ en cada uno.`,
        ms.map((m, i) => r`f\left(${num(m)}\right) = ${shown(fv[i]!)}`).join(r`, \quad `),
        { prompt: r`¿Cuánto vale el primer punto medio $m_1$?`, answer: numAnswer(ms[0]!, null) },
        valuesTable(ms, fv),
      ),
    );
  } else {
    useSteps.push(
      step(
        r`Los nodos son $x_i = a + i\,\Delta x$, de $x_0 = ${lo}$ a $x_{${s.n}} = ${hi}$. Evalúa $f$ en cada nodo.`,
        xs.map((x, i) => r`f\left(${num(x)}\right) = ${shown(fv[i]!)}`).join(r`, \quad `),
        undefined,
        valuesTable(xs, fv),
      ),
    );
  }
  useSteps.push(
    step(
      rule === 'trapecio'
        ? r`Aplica la regla del trapecio: los extremos pesan $1$ y los nodos interiores pesan $2$.`
        : rule === 'simpson'
          ? r`Aplica la regla de Simpson: los pesos son $1, 4, 2, 4, \dots, 4, 1$ (con $n$ par).`
          : r`Aplica la regla del punto medio: suma los valores en los puntos medios y multiplica por $\Delta x$.`,
      r`${sym}_{${s.n}} = ${num(coef)}\left[${wsum}\right]`,
      { prompt: isR ? r`¿Cuánto vale la suma entre corchetes? (redondea a 4 decimales)` : r`¿Cuánto vale la suma entre corchetes?`, answer: isR ? ans.rounded(totalN, 4) : numAnswer(total, null) },
    ),
  );
  useSteps.push(
    step(
      round(s.round, valueN),
      r`${sym}_{${s.n}} = ${num(coef)}\cdot ${isR ? fmt.dec(totalN, 5) : par(total)} = ${!isR ? num(value) : r`${fmt.dec(valueN, s.round!)}\ (\text{aprox.})`}`,
    ),
  );
  return {
    variant: rule,
    statement: r`Usa la regla ${name} con $n = ${s.n}$ subintervalos para aproximar

$$\int_{${lo}}^{${hi}} ${s.f.tex}\,\dd x.$$

${formatNote(s.round)}`,
    answer: isR ? ans.rounded(valueN, s.round!) : numAnswer(value, null),
    oracle: { kind: 'value', expr: arith(coef, w, fv) },
    calc: s.round !== null,
    seconds: s.round !== null ? 200 : 140,
    hints: [
      r`Primero calcula $\Delta x = \frac{b - a}{n}$ y los ${rule === 'punto-medio' ? 'puntos medios de cada subintervalo' : 'nodos $x_0, x_1, \\dots, x_n$'}.`,
      `$${formula}$`,
    ],
    solution: [step(r`La fórmula ${rule === 'punto-medio' ? '' : 'con $n$ subintervalos '}es:`, formula), ...useSteps],
    answerLatex: isR ? fmt.dec(valueN, s.round!) : num(value),
  };
}

function round(dec: number | null, v: number): string {
  return dec === null
    ? r`Multiplica y simplifica.`
    : r`Multiplica y redondea a ${dec === 4 ? 'cuatro' : 'tres'} decimales: $${fmt.dec(v, dec)}$.`;
}

/* -------------------------------------------------------------------------- */
/*  Reglas con tabla de datos (trapecio y Simpson)                             */
/* -------------------------------------------------------------------------- */

function ruleWithTable(rng: Rng, level: Level, rule: 'trapecio' | 'simpson'): Problem {
  const n = level === 1 ? 4 : rng.pick([4, 6]);
  const dx = level === 1 ? F(rng.pick([1, 2])) : level === 2 ? rng.pick([F(1, 2), F(1), F(3, 2), F(2)]) : rng.pick([F(1, 2), F(3, 4), F(1)]);
  const lo = F(rng.int(0, 4));
  const tenths = level === 3;
  const vals: Frac[] = [];
  let cur = rng.int(2, 9);
  for (let i = 0; i <= n; i++) {
    vals.push(tenths ? F(cur * 10 + rng.int(0, 9), 10) : F(cur));
    cur = Math.max(1, cur + rng.int(-3, 3) + (rng.bool(0.3) ? 1 : 0));
  }
  const xs = Array.from({ length: n + 1 }, (_, i) => lo.add(dx.mul(i)));
  const w = rule === 'simpson' ? simpsonWeights(n) : trapWeights(n);
  const coef = rule === 'trapecio' ? dx.div(2) : dx.div(3);
  const total = sumOf(w, vals);
  const value = coef.mul(total);
  const roundDec = tenths && !terminating(value) ? 3 : null;
  const sym = rule === 'trapecio' ? 'T' : 'S';
  const hi = xs[n]!;
  const formula =
    rule === 'trapecio'
      ? r`T_{n} = \frac{\Delta x}{2}\left[f(x_0) + 2f(x_1) + \cdots + 2f(x_{n-1}) + f(x_n)\right]`
      : r`S_{n} = \frac{\Delta x}{3}\left[f(x_0) + 4f(x_1) + 2f(x_2) + \cdots + 4f(x_{n-1}) + f(x_n)\right]`;
  const total1 = sumOf(w, vals);
  return {
    variant: rule,
    figure: valuesTable(xs, vals),
    statement: r`La tabla muestra los valores de una función $f$ en ${n + 1} puntos igualmente espaciados. Usa la regla ${rule === 'trapecio' ? 'del trapecio' : `de Simpson (con $n = ${n}$)`} para aproximar $\int_{${num(lo)}}^{${num(hi)}} f(x)\,\dd x$.

${formatNote(roundDec)}`,
    answer: numAnswer(value, roundDec),
    oracle: { kind: 'value', expr: arith(coef, w, vals) },
    calc: tenths,
    seconds: 130,
    hints: [r`Cuenta los subintervalos: hay ${n + 1} valores, así que $n = ${n}$. El ancho $\Delta x$ es la distancia entre dos valores consecutivos de $x$.`, `$${formula}$`],
    solution: [
      step(
        r`Hay ${n + 1} nodos, así que $n = ${n}$ subintervalos, de ancho $\Delta x = ${num(dx)}$ (la distancia entre dos $x$ consecutivos).`,
        r`\Delta x = ${num(dx)}, \qquad n = ${n}`,
        { prompt: r`¿Cuántos subintervalos hay?`, answer: ans.num(n) },
      ),
      step(
        rule === 'trapecio'
          ? r`Los extremos pesan $1$ y los nodos interiores pesan $2$.`
          : r`Los pesos de Simpson son $1, 4, 2, 4, \dots, 4, 1$: alternan $4$ y $2$ en los nodos interiores.`,
        r`${sym}_{${n}} = ${num(coef)}\left[${weightedSum(w, vals)}\right]`,
        { prompt: r`¿Cuánto vale la suma entre corchetes?`, answer: numAnswer(total1, null) },
      ),
      step(round(roundDec, value.toNumber()), r`${sym}_{${n}} = ${num(coef)}\cdot ${par(total1)} = ${roundDec === null ? num(value) : r`${fmt.dec(value.toNumber(), roundDec)}\ (\text{aprox.})`}`),
    ],
    answerLatex: roundDec === null ? num(value) : fmt.dec(value.toNumber(), roundDec),
  };
}

/* -------------------------------------------------------------------------- */
/*  Cota del error                                                             */
/* -------------------------------------------------------------------------- */

interface BoundSetup {
  rule: Rule;
  L: number;
  /** Polinomio f (para calcular K). */
  P: Poly;
  /** Cota K de |f''| (trapecio, punto medio) o |f⁗| (Simpson). */
  K: number;
  order: 2 | 4;
}

function boundFor(b: BoundSetup, n: number): Frac {
  const L = F(b.L);
  const K = F(b.K);
  if (b.rule === 'simpson') return K.mul(L.pow(5)).div(F(180).mul(F(n).pow(4)));
  const den = b.rule === 'trapecio' ? 12 : 24;
  return K.mul(L.pow(3)).div(F(den).mul(F(n).pow(2)));
}

function makeBound(rng: Rng, rule: Rule): BoundSetup {
  const L = rng.pick([1, 2, 3]);
  if (rule === 'simpson') {
    const c = rng.int(1, 3);
    const P = Poly.of(c, rng.int(0, 3), rng.int(-2, 3), rng.int(-3, 3), rng.int(0, 4));
    return { rule, L, P, K: 24 * c, order: 4 };
  }
  const c = rng.int(1, 3);
  const d = rng.int(0, 3);
  const P = Poly.of(c, d, rng.int(-3, 3), rng.int(0, 4));
  return { rule, L, P, K: 6 * c * L + 2 * d, order: 2 };
}

function formulaBound(rule: Rule): { tex: string; sym: string; name: string } {
  return rule === 'trapecio'
    ? { tex: r`\left|E_T\right| \le \frac{K(b - a)^{3}}{12n^{2}}`, sym: 'E_T', name: 'del trapecio' }
    : rule === 'punto-medio'
      ? { tex: r`\left|E_M\right| \le \frac{K(b - a)^{3}}{24n^{2}}`, sym: 'E_M', name: 'del punto medio' }
      : { tex: r`\left|E_S\right| \le \frac{K(b - a)^{5}}{180n^{4}}`, sym: 'E_S', name: 'de Simpson' };
}

function cotaError(rng: Rng, level: Level): Problem {
  const rule: Rule = rng.pick(level === 1 ? ['trapecio', 'punto-medio'] : ['trapecio', 'punto-medio', 'simpson']) as Rule;
  const b = makeBound(rng, rule);
  const fm = formulaBound(rule);
  const kName = b.order === 2 ? r`\left|f''(x)\right|` : r`\left|f^{(4)}(x)\right|`;
  const givenK = level === 1;
  const askMin = level >= 2 && rng.bool(level === 2 ? 0.4 : 0.7);
  const L = b.L;
  const power = rule === 'simpson' ? 5 : 3;
  const den = rule === 'trapecio' ? 12 : rule === 'punto-medio' ? 24 : 180;
  const nPow = rule === 'simpson' ? 4 : 2;
  const deriv = b.order === 2 ? b.P.deriv().deriv() : b.P.deriv().deriv().deriv().deriv();

  // Elección de n (cota directa) o de ε (n mínimo).
  const n = rng.pick(rule === 'simpson' ? [2, 4, 6] : [2, 4, 5, 10]);
  let eps = F(1, 100);
  let nMin = 0;
  if (askMin) {
    const step_ = rule === 'simpson' ? 2 : 1;
    const cands: { e: Frac; m: number }[] = [];
    for (const e of [F(1, 10), F(5, 100), F(1, 100), F(5, 1000), F(1, 1000), F(5, 10000), F(1, 10000), F(1, 100000)]) {
      let m = step_;
      while (m < 3000 && boundFor(b, m).cmp(e) > 0) m += step_;
      if (m >= 4 && m <= 60 && !boundFor(b, m).equals(e)) cands.push({ e, m });
    }
    const pick = cands.length > 0 ? rng.pick(cands) : { e: F(1, 10), m: 0 };
    eps = pick.e;
    nMin = pick.m;
    if (nMin === 0) {
      nMin = step_;
      while (nMin < 3000 && boundFor(b, nMin).cmp(eps) > 0) nMin += step_;
    }
  }

  const funcTex = b.P.toLatex('x');
  const intro = givenK
    ? r`Se sabe que $${kName} \le ${b.K}$ para $0 \le x \le ${L}$.`
    : r`Sea $f(x) = ${funcTex}$ en el intervalo $[0, ${L}]$. Usa para $K$ el valor máximo de $${kName}$ en ese intervalo.`;
  const evenNote = rule === 'simpson' ? ' (par)' : '';
  const task = askMin
    ? r`¿Cuál es el menor valor${evenNote} de $n$ para el que la cota del error de la regla ${fm.name} es a lo más $${fmt.dec(eps.toNumber(), 6).replace(/0+$/, '')}$?`
    : r`Halla la cota del error $\left|${fm.sym}\right|$ de la regla ${fm.name} con $n = ${n}$. ${NOTE_EXACT}`;

  const answer: SimpleAnswer = askMin ? ans.num(nMin) : numAnswer(boundFor(b, n), null);
  const Ktex = givenK ? undefined : b.order === 2 ? r`f''(x) = ${deriv.toLatex('x')}` : r`f^{(4)}(x) = ${deriv.toLatex('x')}`;
  const steps: SolutionStep[] = [];
  if (!givenK) {
    steps.push(
      b.order === 2
        ? step(
            r`Deriva dos veces para obtener $f''$. Como los coeficientes de $f''$ son positivos, $f''$ crece en $[0, ${L}]$ y su máximo está en $x = ${L}$.`,
            r`${Ktex}, \qquad K = f''(${L}) = ${b.K}`,
            { prompt: r`¿Cuánto vale $K$, el máximo de $\left|f''\right|$ en $[0, ${L}]$?`, answer: ans.num(b.K) },
          )
        : step(
            r`Deriva cuatro veces: los términos de grado menor que $4$ desaparecen y queda una constante, así que el máximo es esa constante.`,
            r`${Ktex}, \qquad K = ${b.K}`,
            { prompt: r`¿Cuánto vale $K$, el máximo de $\left|f^{(4)}\right|$?`, answer: ans.num(b.K) },
          ),
    );
  } else {
    steps.push(step(r`Identifica los datos: $K = ${b.K}$, $b - a = ${L}$.`));
  }
  steps.push(step(r`La fórmula del error ${fm.name} es:`, fm.tex));
  if (!askMin) {
    const B = boundFor(b, n);
    steps.push(
      step(
        r`Sustituye $K = ${b.K}$, $b - a = ${L}$ y $n = ${n}$.`,
        r`\left|${fm.sym}\right| \le \frac{${b.K}\cdot ${L}^{${power}}}{${den}\cdot ${n}^{${nPow}}} = \frac{${b.K * L ** power}}{${den * n ** nPow}} = ${num(B)}`,
        { prompt: r`¿Cuánto vale el numerador $${b.K}\cdot ${L}^{${power}}$?`, answer: ans.num(b.K * L ** power) },
      ),
    );
  } else {
    const ratio = F(b.K * L ** power).div(F(den).mul(eps));
    const approx = Math.pow(ratio.toNumber(), 1 / nPow);
    steps.push(
      step(
        r`Exige que la cota sea menor o igual que $${fmt.dec(eps.toNumber(), 6).replace(/0+$/, '')}$ y despeja $n$.`,
        r`\frac{${b.K}\cdot ${L}^{${power}}}{${den}\,n^{${nPow}}} \le ${fmt.dec(eps.toNumber(), 6).replace(/0+$/, '')} \;\Rightarrow\; n^{${nPow}} \ge ${num(ratio)} \;\Rightarrow\; n \ge ${fmt.dec(approx, 2)}`,
        { prompt: r`¿Cuánto vale $\frac{${b.K}\cdot ${L}^{${power}}}{${den} \cdot ${fmt.dec(eps.toNumber(), 6).replace(/0+$/, '')}}$?`, answer: numAnswer(ratio, null) },
      ),
      step(
        rule === 'simpson'
          ? r`Simpson exige $n$ par: el menor entero par que cumple $n \ge ${fmt.dec(approx, 2)}$ es $n = ${nMin}$.`
          : r`El menor entero que cumple $n \ge ${fmt.dec(approx, 2)}$ es $n = ${nMin}$.`,
        r`n = ${nMin}`,
      ),
    );
  }

  return {
    variant: 'cota-error',
    statement: `${intro} ${task}`,
    answer,
    oracle: askMin ? undefined : { kind: 'value', expr: `${b.K}*${L}^${power}/(${den}*${n}^${nPow})` },
    seconds: askMin ? 180 : 120,
    hints: [`$${fm.tex}$`, askMin ? r`Despeja $n$ de la desigualdad: ${rule === 'simpson' ? 'saca raíz cuarta' : 'saca raíz cuadrada'} y toma el menor entero ${rule === 'simpson' ? 'par ' : ''}que la cumpla.` : r`Sustituye $K$, $b - a$ y $n$ en la fórmula y simplifica.`],
    solution: steps,
    answerLatex: askMin ? String(nMin) : num(boundFor(b, n)),
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/numerica',

  lesson: {
    intro: r`Muchas integrales no tienen una antiderivada que se pueda escribir con funciones conocidas, o solo conoces valores medidos de la función. Entonces se **aproxima** el área dividiendo $[a, b]$ en $n$ subintervalos de ancho $\Delta x = \frac{b - a}{n}$ y sustituyendo la curva por figuras fáciles: rectángulos (punto medio), trapecios o parábolas (Simpson). Además, una fórmula de error te dice cuántos subintervalos necesitas para lograr la precisión que quieres.`,

    visual: {
      text: r`Ambas figuras aproximan el área bajo la curva \azul{azul} $f(x) = 4x - x^{2}$ en $[0, 4]$ con $n = 4$. En la primera, los \naranja{trapecios} unen los puntos de la curva con cuerdas: como la curva es cóncava, las cuerdas quedan por debajo y el trapecio **subestima**. En la segunda, cada \verde{rectángulo} tiene la altura de la curva en el \verde{punto medio} de su subintervalo: la parte que sobra a un lado casi compensa la que falta al otro, y aquí **sobrestima** un poco.

$$T_4 = \frac{1}{2}\left[0 + 2\cdot 3 + 2\cdot 4 + 2\cdot 3 + 0\right] = 10, \qquad M_4 = 1\cdot\left[\tfrac{7}{4} + \tfrac{15}{4} + \tfrac{15}{4} + \tfrac{7}{4}\right] = 11$$

El área exacta es $\frac{32}{3} \approx 10.67$: queda entre las dos. La tabla resume las tres reglas y su error.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-0.5, 4.8],
            fns: [{ expr: '4x - x^2', color: 'azul' }],
            areas: [{ expr: '4x - x^2', from: 0, to: 4, color: 'azul' }],
            segments: [
              { from: [0, 0], to: [1, 3], color: 'naranja' },
              { from: [1, 3], to: [2, 4], color: 'naranja' },
              { from: [2, 4], to: [3, 3], color: 'naranja' },
              { from: [3, 3], to: [4, 0], color: 'naranja' },
              { from: [1, 0], to: [1, 3], color: 'gris', dashed: true },
              { from: [2, 0], to: [2, 4], color: 'gris', dashed: true },
              { from: [3, 0], to: [3, 3], color: 'gris', dashed: true },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo' },
              { x: 1, y: 3, color: 'rojo' },
              { x: 2, y: 4, color: 'rojo' },
              { x: 3, y: 3, color: 'rojo' },
              { x: 4, y: 0, color: 'rojo' },
            ],
            alt: `Parábola azul que abre hacia abajo entre x igual a cero y x igual a cuatro. Cuatro trapecios naranjas la aproximan uniendo los puntos cero coma cero, uno coma tres, dos coma cuatro, tres coma tres y cuatro coma cero con segmentos; los trapecios quedan por debajo de la curva.`,
          }),
          caption: r`Regla del trapecio: las cuerdas \naranja{naranja} unen los puntos de la curva. Con $f$ cóncava, $T_4 = 10$ queda por debajo del área $\frac{32}{3}$.`,
        },
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-0.5, 4.8],
            fns: [{ expr: '4x - x^2', color: 'azul' }],
            segments: [
              { from: [0, 1.75], to: [1, 1.75], color: 'verde' },
              { from: [1, 3.75], to: [2, 3.75], color: 'verde' },
              { from: [2, 3.75], to: [3, 3.75], color: 'verde' },
              { from: [3, 1.75], to: [4, 1.75], color: 'verde' },
              { from: [0, 0], to: [0, 1.75], color: 'gris', dashed: true },
              { from: [1, 0], to: [1, 3.75], color: 'gris', dashed: true },
              { from: [2, 0], to: [2, 3.75], color: 'gris', dashed: true },
              { from: [3, 0], to: [3, 3.75], color: 'gris', dashed: true },
              { from: [4, 0], to: [4, 1.75], color: 'gris', dashed: true },
            ],
            points: [
              { x: 0.5, y: 1.75, color: 'rojo' },
              { x: 1.5, y: 3.75, color: 'rojo' },
              { x: 2.5, y: 3.75, color: 'rojo' },
              { x: 3.5, y: 1.75, color: 'rojo' },
            ],
            alt: `La misma parábola azul con cuatro rectángulos verdes. La altura de cada rectángulo es el valor de la curva en el punto medio de su subintervalo, marcado con un punto rojo.`,
          }),
          caption: r`Regla del punto medio: la altura de cada \verde{rectángulo} es $f$ en el punto medio (puntos rojos). Aquí $M_4 = 11$.`,
        },
        {
          figure: table({
            headers: [r`Regla`, r`Fórmula`, r`Cota del error`],
            rows: [
              [r`\verde{Punto medio}`, r`$M_n = \Delta x\left[f(m_1) + \cdots + f(m_n)\right]$`, r`$\dfrac{K_2(b-a)^{3}}{24n^{2}}$`],
              [r`\naranja{Trapecio}`, r`$T_n = \frac{\Delta x}{2}\left[f(x_0) + 2f(x_1) + \cdots + f(x_n)\right]$`, r`$\dfrac{K_2(b-a)^{3}}{12n^{2}}$`],
              [r`\morado{Simpson} ($n$ par)`, r`$S_n = \frac{\Delta x}{3}\left[f(x_0) + 4f(x_1) + 2f(x_2) + \cdots + f(x_n)\right]$`, r`$\dfrac{K_4(b-a)^{5}}{180n^{4}}$`],
            ],
            alt: `Tabla de tres filas con las reglas del punto medio, del trapecio y de Simpson, su fórmula y su cota de error.`,
          }),
          caption: r`Aquí $\left|f''\right| \le K_2$ y $\left|f^{(4)}\right| \le K_4$ en $[a, b]$.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando no puedes encontrar la antiderivada, aproximas el área. Divides el intervalo en n tiras del mismo ancho, que llamamos delta equis. ' +
        'En el punto medio, cada tira se vuelve un rectángulo cuya altura es el valor de la función justo en el centro de la tira; sumas las alturas y las multiplicas por delta equis. ' +
        'En el trapecio, unes con una cuerda los valores de los extremos de cada tira. El resultado es delta equis entre dos, por la suma de todos los valores, pero los de adentro se cuentan dos veces, porque cada uno pertenece a dos trapecios. ' +
        'En Simpson usas parábolas y los pesos van uno, cuatro, dos, cuatro, dos, y así hasta cuatro y uno; el número de tiras tiene que ser par, y se multiplica por delta equis entre tres. ' +
        'Y lo mejor: el error se reduce muy rápido al aumentar n. En el trapecio y el punto medio baja como uno entre n al cuadrado; en Simpson, como uno entre n a la cuarta.',
      mnemonic: 'Trapecio: los de adentro cuentan doble. Simpson: uno, cuatro, dos, cuatro… y uno.',
      selfTalk: '¿Por qué en la regla del trapecio los valores interiores se multiplican por dos y los extremos no, y por qué Simpson necesita un número par de subintervalos?',
    },

    reading: {
      text: r`**Definición.** Sea $f$ continua en $[a, b]$, $n$ un entero positivo y $\Delta x = \frac{b - a}{n}$. Los nodos son $x_i = a + i\,\Delta x$ y los puntos medios son $m_i = \frac{x_{i-1} + x_i}{2}$. Se definen:

$$M_n = \Delta x\left[f(m_1) + \cdots + f(m_n)\right], \qquad T_n = \frac{\Delta x}{2}\left[f(x_0) + 2f(x_1) + \cdots + 2f(x_{n-1}) + f(x_n)\right],$$
$$S_n = \frac{\Delta x}{3}\left[f(x_0) + 4f(x_1) + 2f(x_2) + \cdots + 2f(x_{n-2}) + 4f(x_{n-1}) + f(x_n)\right] \quad (n \text{ par}).$$

**Procedimiento.**

1. Calcula $\Delta x = \frac{b - a}{n}$.
2. Obtén los nodos (o los puntos medios) y evalúa $f$ en ellos.
3. Multiplica cada valor por su peso: $1, 2, \dots, 2, 1$ en el trapecio; $1, 4, 2, \dots, 4, 1$ en Simpson; $1$ en el punto medio.
4. Suma y multiplica por el factor $\frac{\Delta x}{2}$, $\frac{\Delta x}{3}$ o $\Delta x$.

**Cota del error.** Si $\left|f''(x)\right| \le K_2$ y $\left|f^{(4)}(x)\right| \le K_4$ en $[a, b]$, entonces
$$\left|E_T\right| \le \frac{K_2(b-a)^{3}}{12n^{2}}, \qquad \left|E_M\right| \le \frac{K_2(b-a)^{3}}{24n^{2}}, \qquad \left|E_S\right| \le \frac{K_4(b-a)^{5}}{180n^{4}}.$$

**Notas.**

- Si $f$ es cóncava hacia arriba, $T_n$ sobrestima y $M_n$ subestima; si es cóncava hacia abajo, al revés.
- Simpson es exacta para polinomios de grado $\le 3$.
- Con $S_{2n} = \frac{T_n + 2M_n}{3}$ se obtiene Simpson a partir de las otras dos.
- Para hallar el menor $n$ con error $\le \varepsilon$, despeja $n$ en la cota y redondea hacia arriba (al siguiente par en Simpson).`,
      terms: [
        { term: 'Subintervalo', def: r`Cada uno de los $n$ trozos de igual ancho $\Delta x = \frac{b-a}{n}$ en que se divide $[a, b]$.` },
        { term: 'Nodo', def: r`Extremo $x_i = a + i\,\Delta x$ de un subintervalo.` },
        { term: 'Cota del error', def: r`Valor que el error de la aproximación no puede superar.` },
      ],
    },

    kinesthetic: {
      activity: r`Observa un solo subintervalo $[1, 1 + h]$ bajo $f(x) = 4x - x^{2}$. Mueve $h$ y compara el área exacta con la del trapecio (cuerda \naranja{naranja}) y con la del rectángulo de punto medio. **Predice**: si divides $h$ a la mitad, ¿por cuánto se divide el error del trapecio en ese subintervalo? Anota el error para $h = 2$, $h = 1$ y $h = 0.5$ y calcula los cocientes. Como al duplicar $n$ se duplica el número de subintervalos, ¿qué pasa con el error total? Compáralo con la cota $\frac{K_2(b-a)^{3}}{12n^{2}}$.`,
      explore: {
        params: [{ name: 'h', label: 'h', min: 0.25, max: 3, step: 0.25, value: 2 }],
        graph: graph({
          x: [0, 4.5],
          y: [-0.5, 4.8],
          fns: [{ expr: '4x - x^2', color: 'azul' }],
          segments: [
            { from: [1, 3], to: ['1 + h', '4*(1 + h) - (1 + h)^2'], color: 'naranja' },
            { from: [1, 0], to: [1, 3], color: 'gris', dashed: true },
            { from: ['1 + h', 0], to: ['1 + h', '4*(1 + h) - (1 + h)^2'], color: 'gris', dashed: true },
          ],
          points: [
            { x: 1, y: 3, color: 'rojo' },
            { x: '1 + h', y: '4*(1 + h) - (1 + h)^2', color: 'rojo' },
          ],
          alt: `La parábola azul, con una cuerda naranja entre los puntos de abscisa uno y uno más h. Al cambiar h, la cuerda se alarga o se acorta.`,
        }),
        readouts: [
          { label: r`Área exacta en $[1, 1+h]$`, expr: '2*((1+h)^2 - 1) - ((1+h)^3 - 1)/3', decimals: 4 },
          { label: r`Área del trapecio`, expr: '(h/2)*(3 + 4*(1+h) - (1+h)^2)', decimals: 4 },
          { label: r`Error del trapecio`, expr: 'h^3/6', decimals: 4 },
        ],
        prompt: r`Compara el error del trapecio ($h^{3}/6$ aquí) cuando $h$ pasa de $2$ a $1$ y de $1$ a $0.5$.`,
      },
    },

    formulas: [
      r`T_n = \frac{\Delta x}{2}\left[f(x_0) + 2f(x_1) + \cdots + 2f(x_{n-1}) + f(x_n)\right]`,
      r`M_n = \Delta x\left[f(m_1) + f(m_2) + \cdots + f(m_n)\right]`,
      r`S_n = \frac{\Delta x}{3}\left[f(x_0) + 4f(x_1) + 2f(x_2) + \cdots + 4f(x_{n-1}) + f(x_n)\right]`,
      r`\left|E_T\right| \le \frac{K_2(b-a)^{3}}{12n^{2}}, \quad \left|E_M\right| \le \frac{K_2(b-a)^{3}}{24n^{2}}, \quad \left|E_S\right| \le \frac{K_4(b-a)^{5}}{180n^{4}}`,
    ],

    mistakes: [
      {
        wrong: r`$T_n = \Delta x\left[f(x_0) + f(x_1) + \cdots + f(x_n)\right]$`,
        right: r`$T_n = \frac{\Delta x}{2}\left[f(x_0) + 2f(x_1) + \cdots + 2f(x_{n-1}) + f(x_n)\right]$`,
        why: r`Cada nodo interior pertenece a dos trapecios, así que se cuenta dos veces; solo los extremos se cuentan una vez. Y se multiplica por $\frac{\Delta x}{2}$.`,
      },
      {
        wrong: r`$S_4 = \frac{\Delta x}{3}\left[f_0 + 2f_1 + 4f_2 + 2f_3 + f_4\right]$`,
        right: r`$S_4 = \frac{\Delta x}{3}\left[f_0 + 4f_1 + 2f_2 + 4f_3 + f_4\right]$`,
        why: r`Los pesos de Simpson empiezan con $1$ y luego alternan $4, 2, 4, \dots$ empezando por $4$ en el primer nodo interior. Los nodos de lugar impar llevan $4$.`,
      },
      {
        wrong: r`$\Delta x = \frac{b - a}{n + 1}$ (o usar $n$ valores en lugar de $n + 1$ nodos)`,
        right: r`$\Delta x = \frac{b - a}{n}$, con $n + 1$ nodos $x_0, \dots, x_n$`,
        why: r`$n$ subintervalos tienen $n + 1$ extremos. Cuenta los subintervalos, no los puntos, para obtener $\Delta x$.`,
      },
    ],

    realWorld: r`Cuando un ingeniero solo tiene datos medidos (por ejemplo, la velocidad de un auto cada segundo), estima la distancia recorrida con la regla del trapecio o de Simpson; los programas de cálculo numérico hacen lo mismo con integrales que no tienen fórmula.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'trapecio':
        return rng.bool(level === 3 ? 0.4 : 0.5) && level < 4 ? ruleWithTable(rng, level, 'trapecio') : ruleWithFunction(rng, level, 'trapecio');
      case 'simpson':
        return rng.bool(0.5) ? ruleWithTable(rng, level, 'simpson') : ruleWithFunction(rng, level, 'simpson');
      case 'cota-error':
        return cotaError(rng, level);
      default:
        return ruleWithFunction(rng, level, 'punto-medio');
    }
  },
});
