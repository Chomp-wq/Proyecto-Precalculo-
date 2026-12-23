/**
 * Derivar e integrar series de potencias término a término: nuevas series, intervalo de la nueva
 * serie y sumas exactas de series numéricas.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';
import { baseTex, fr, geoTerms, pConverges, termsEx, termsTex, type PTerm } from './_series-potencias-a';

const VARIANTS = ['derivar', 'integrar', 'intervalo-nueva', 'suma-exacta'] as const;
type Variant = (typeof VARIANTS)[number];

const xk = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);
const xkEx = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^${k}`);

/* -------------------------------------------------------------------------- */
/*  Serie de partida: g(x) = a / (1 − b x^m) = Σ a bⁿ x^(m n)                   */
/* -------------------------------------------------------------------------- */

interface Geo {
  a: number;
  b: number;
  m: number;
}

const gTex = (g: Geo): string => r`\frac{${g.a}}{${fmt.terms([[1, ''], [-g.b, xk(g.m)]])}}`;

function pickGeo(rng: Rng, level: Level, mode: 'deriv' | 'integ'): Geo {
  if (mode === 'deriv') {
    if (level === 1) return { a: rng.int(1, 3), b: rng.pick([1, -1, 2]), m: 1 };
    if (level === 2) return { a: rng.intNZ(-4, 4), b: rng.intNZ(-3, 3), m: 1 };
    return { a: rng.intNZ(-4, 4), b: rng.pick([1, -1, 2, -2, 3]), m: rng.pick([1, 2, 2]) };
  }
  if (level === 1) return { a: rng.int(1, 3), b: rng.pick([1, -1]), m: 1 };
  if (level === 2) return { a: rng.intNZ(-4, 4), b: rng.intNZ(-3, 3), m: 1 };
  return rng.bool(0.5) ? { a: rng.intNZ(-4, 4), b: rng.sign(), m: 2 } : { a: rng.intNZ(-4, 4), b: rng.intNZ(-4, 4), m: 1 };
}

/** Términos de la serie de g: n = 0 … count − 1. */
const gTerms = (g: Geo, count: number): PTerm[] => geoTerms(fr(g.a), fr(g.b), 0, g.m, count);

/* -------------------------------------------------------------------------- */
/*  Variante 1: derivar término a término                                      */
/* -------------------------------------------------------------------------- */

function derivar(rng: Rng, level: Level): Problem {
  const g = pickGeo(rng, level, 'deriv');
  const shown = gTerms(g, 5);
  const dTerms: PTerm[] = shown.slice(1).map((t, i) => ({ c: t.c.mul(g.m * (i + 1)), deg: t.deg - 1 }));
  const closedTex = r`\frac{${fmt.coef(g.a * g.b * g.m, xk(g.m - 1))}}{\left(${fmt.terms([[1, ''], [-g.b, xk(g.m)]])}\right)^{2}}`;
  const closedEx = `(${g.a * g.b * g.m}${g.m === 1 ? '' : `*x^${g.m - 1}`})/(1 - (${g.b})*x^${g.m})^2`;
  const third = dTerms[2]!;
  return {
    variant: 'derivar',
    statement: r`La serie de $g(x) = ${gTex(g)}$ es $${termsTex(shown)}$. Deriva la serie término a término y escribe los primeros cuatro términos distintos de cero de la serie de $g'(x)$, sin los puntos suspensivos.`,
    answer: ans.expr(termsEx(dTerms), { form: 'expanded' }),
    oracle: { kind: 'taylor', f: closedEx, at: 0, degree: 4 * g.m - 1 },
    seconds: 80,
    hints: [
      r`Deriva cada término con la regla de la potencia: la derivada de $c\,x^{k}$ es $k\,c\,x^{k-1}$.`,
      r`El primer término es una constante, así que su derivada es $0$ y desaparece: los cuatro términos que buscas vienen de los términos $2$.º al $5$.º de la serie original.`,
    ],
    solution: [
      step(
        r`Deriva cada término de la serie de $g$ por separado. La derivada de $c\,x^{k}$ es $k\,c\,x^{k-1}$; el término constante se anula.`,
        r`\frac{d}{dx}\left[${termsTex(shown, 0, false)}\right]`,
      ),
      step(
        r`Calcula cada derivada. Por ejemplo, el término de $${xk(third.deg + 1)}$ se convierte en $${fmt.coef(third.c, xk(third.deg))}$.`,
        r`${dTerms.map((t) => fmt.terms([[t.c, xk(t.deg)]])).join(', \\quad ')}`,
        { prompt: r`¿Cuál es el coeficiente del término de $${xk(third.deg)}$ en la derivada?`, answer: ans.frac(third.c) },
      ),
      step(
        r`Suma los términos. Esta es la serie de $g'(x)$, que además converge en el mismo radio que la serie original.`,
        r`g'(x) = ${termsTex(dTerms)}`,
      ),
      step(
        r`Comprobación: derivar la función directamente da $g'(x) = ${closedTex}$, que es la suma de esta serie.`,
        r`g'(x) = ${closedTex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: integrar término a término                                     */
/* -------------------------------------------------------------------------- */

/** F(x) = ∫₀ˣ g, en LaTeX y en sintaxis del motor. */
function antiderivative(g: Geo): { tex: string; ex: string } {
  if (g.m === 1) {
    const q = Frac.of(-g.a, g.b);
    const arg = fmt.terms([[1, ''], [-g.b, 'x']]);
    return {
      tex: fmt.coef(q, r`\ln\left(${arg}\right)`),
      ex: `(${q.toExpr()})*ln(${ex.terms([[1, ''], [-g.b, 'x']])})`,
    };
  }
  if (g.b === -1) return { tex: fmt.coef(g.a, r`\arctan x`), ex: `(${g.a})*atan(x)` };
  return { tex: fmt.coef(Frac.of(g.a, 2), r`\ln\frac{1+x}{1-x}`), ex: `(${Frac.of(g.a, 2).toExpr()})*ln((1+x)/(1-x))` };
}

function integrar(rng: Rng, level: Level): Problem {
  const g = pickGeo(rng, level, 'integ');
  const shown = gTerms(g, 4);
  const iTerms: PTerm[] = shown.map((t) => ({ c: t.c.div(t.deg + 1), deg: t.deg + 1 }));
  const F = antiderivative(g);
  const second = iTerms[1]!;
  const formulaStep = r`\int_{0}^{x} c\,t^{k}\,dt = \frac{c}{k+1}\,x^{k+1}`;
  return {
    variant: 'integrar',
    statement: r`La serie de $g(x) = ${gTex(g)}$ es $${termsTex(shown)}$. Integra término a término para obtener la serie de $F(x) = \int_{0}^{x} g(t)\,dt$ y escribe sus primeros cuatro términos, sin los puntos suspensivos.`,
    answer: ans.expr(termsEx(iTerms), { form: 'expanded' }),
    oracle: { kind: 'taylor', f: F.ex, at: 0, degree: 3 * g.m + 1 },
    seconds: 90,
    hints: [
      r`Integra cada término con la regla de la potencia: $\int c\,t^{k}\,dt = \frac{c}{k+1}\,t^{k+1}$.`,
      r`Como la integral va de $0$ a $x$, no aparece constante: cada término queda de la forma $\frac{c}{k+1}\,x^{k+1}$.`,
    ],
    solution: [
      step(
        r`Integra cada término de $0$ a $x$ con la regla de la potencia.`,
        formulaStep,
      ),
      step(
        r`Aplícala a cada término. Por ejemplo, el término $${fmt.coef(shown[1]!.c, xk(shown[1]!.deg))}$ se convierte en $${fmt.coef(second.c, xk(second.deg))}$ (se divide entre $${second.deg}$, el nuevo exponente).`,
        r`${iTerms.map((t) => fmt.terms([[t.c, xk(t.deg)]])).join(', \\quad ')}`,
        { prompt: r`¿Cuál es el coeficiente del término de $${xk(second.deg)}$?`, answer: ans.frac(second.c) },
      ),
      step(
        r`Suma los términos. Como la integral empieza en $0$, la constante de integración es $0$.`,
        r`F(x) = ${termsTex(iTerms)}`,
      ),
      step(
        r`Esta es la serie de la función $F(x) = ${F.tex}$, la antiderivada de $g$ con $F(0) = 0$, válida dentro del radio de convergencia.`,
        r`F(x) = ${F.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: intervalo de convergencia de la serie derivada o integrada     */
/* -------------------------------------------------------------------------- */

const SIG = (s: 1 | -1): string => (s === -1 ? r`(-1)^{n}` : '');
const frac = (num: string[], den: string[]): string => {
  const top = num.filter(Boolean).join(' ') || '1';
  return den.length ? r`\frac{${top}}{${den.join(' ')}}` : top;
};
const nPow = (p: number): string => (p <= 0 ? '' : p === 1 ? 'n' : `n^{${p}}`);

interface OrigSeries {
  a: number;
  sigma: 1 | -1;
  b: number;
  p: number;
}

const origFrom = (s: OrigSeries): number => (s.p === 0 ? 0 : 1);
const base = (s: OrigSeries, e: string): string => `${s.a === 0 ? 'x' : `(${baseTex(s.a)})`}^{${e}}`;

const origTex = (s: OrigSeries): string =>
  r`\sum_{n=${origFrom(s)}}^{\infty} ${frac([SIG(s.sigma), base(s, 'n')], [`${s.b}^{n}`, nPow(s.p)].filter(Boolean))}`;

const derivTex = (s: OrigSeries): string =>
  r`\sum_{n=1}^{\infty} ${frac([SIG(s.sigma), base(s, 'n-1')], [`${s.b}^{n}`, nPow(s.p - 1)].filter(Boolean))}`;

const integTex = (s: OrigSeries): string =>
  r`\sum_{n=${origFrom(s)}}^{\infty} ${frac([SIG(s.sigma), base(s, 'n+1')], [`${s.b}^{n}`, nPow(s.p), '(n+1)'].filter(Boolean))}`;

/** cₙ de la serie original, con el índice dado como texto (sintaxis del motor). */
const cEx = (s: OrigSeries, n: string): string =>
  `${s.sigma === -1 ? `(-1)^(${n})*` : ''}(1/${s.b})^(${n})${s.p === 0 ? '' : `/(${n})^${s.p}`}`;

const intTex = (lo: Frac, hi: Frac, lc: boolean, hc: boolean): string => fmt.interval(lo, hi, lc, hc);

function reasonFor(eps: 1 | -1, q: number, comparable: boolean): string {
  const cmp = comparable ? ' (por comparación en el límite)' : '';
  if (q <= 0) return r`sus términos no tienden a $0$: **diverge** por la prueba de la divergencia`;
  if (eps === 1) {
    return q <= 1
      ? r`se parece a la serie armónica ($p = ${q} \le 1$)${cmp}: **diverge**`
      : r`se parece a una serie $p$ con $p = ${q} > 1$${cmp}: **converge**`;
  }
  return q <= 1
    ? r`es alternante y sus términos decrecen hasta $0$: **converge** por la prueba de la serie alternante`
    : r`converge absolutamente, porque la serie de valores absolutos se parece a una serie $p$ con $p = ${q} > 1$${cmp}`;
}

function endSeries(eps: 1 | -1, q: number, from: number, integral: boolean, p: number): string {
  const head = r`\sum_{n=${from}}^{\infty}`;
  const s = eps === -1 ? r`(-1)^{n}` : '';
  if (!integral) {
    const den = nPow(q);
    return den ? r`${head} \frac{${s || '1'}}{${den}}` : r`${head} ${s || '1'}`;
  }
  const den = [nPow(p), p > 0 ? '(n+1)' : 'n+1'].filter(Boolean).join(' ');
  return r`${head} \frac{${s || '1'}}{${den}}`;
}

function intervaloNueva(rng: Rng, level: Level): Problem {
  const integral = rng.bool();
  const s: OrigSeries = {
    a: level === 1 ? 0 : rng.int(-3, 3),
    sigma: level === 1 ? 1 : rng.sign(),
    b: rng.int(2, level === 1 ? 5 : 6),
    p: integral ? rng.pick(level === 3 ? [0, 1, 2] : [0, 1]) : rng.pick(level === 1 ? [2, 2, 3] : level === 2 ? [1, 2, 3] : [1, 2, 3, 4]),
  };
  const R = fr(s.b);
  const lo = fr(s.a).sub(R);
  const hi = fr(s.a).add(R);
  const q = integral ? s.p + 1 : s.p - 1;
  const rightEps = s.sigma;
  const leftEps = (-s.sigma) as 1 | -1;
  const origL = pConverges(leftEps, s.p);
  const origR = pConverges(rightEps, s.p);
  const newL = pConverges(leftEps, q);
  const newR = pConverges(rightEps, q);
  const fromNew = integral ? origFrom(s) : 1;
  const comparable = integral && s.p > 0;
  const coef = integral
    ? `(${cEx(s, '(n-1)')})/(n)`
    : `(n+1)*(${cEx(s, '(n+1)')})`;
  const from = integral ? origFrom(s) + 1 : 0;
  const opName = integral ? 'integrar' : 'derivar';
  const endText = (z: 1 | -1): ReturnType<typeof step> => {
    const eps = (s.sigma * z) as 1 | -1;
    const x = z === 1 ? hi : lo;
    const conv = z === 1 ? newR : newL;
    return step(
      r`En $x = ${fmt.num(x)}$ se tiene $x - ${fmt.paren(s.a)} = ${z === 1 ? '' : '-'}${s.b}$. Sustituye: salvo un factor constante distinto de $0$, queda la serie numérica de abajo, que ${reasonFor(eps, q, comparable)}. ${conv ? 'Este extremo **se incluye**.' : 'Este extremo **se excluye**.'}`,
      endSeries(eps, q, fromNew, integral, s.p),
    );
  };
  return {
    variant: 'intervalo-nueva',
    statement: r`La serie $${origTex(s)}$ tiene intervalo de convergencia $${intTex(lo, hi, origL, origR)}$. Se ${integral ? 'integra' : 'deriva'} término a término. Halla el intervalo de convergencia de la serie que resulta. Escríbelo en notación de intervalos.`,
    answer: ans.interval(ex.interval(lo, hi, newL, newR)),
    oracle: { kind: 'power-series', coef, center: s.a, from },
    seconds: 130,
    hints: [
      r`Al ${opName} una serie de potencias el radio no cambia, así que el intervalo abierto $(a - R,\ a + R)$ sigue siendo el mismo. Lo que puede cambiar es qué pasa en los extremos.`,
      r`Escribe la nueva serie y sustituye cada extremo: decide con la prueba de la divergencia, una serie $p$ o la prueba de la serie alternante.`,
    ],
    solution: [
      step(
        r`Al ${integral ? 'integrar' : 'derivar'} término a término, el radio de convergencia **no cambia**: sigue siendo $R = ${s.b}$, con centro $a = ${s.a}$. El intervalo abierto es el mismo.`,
        fmt.interval(lo, hi),
        { prompt: r`¿Cuánto vale el radio de convergencia de la nueva serie?`, answer: ans.num(s.b) },
      ),
      step(
        r`Escribe la nueva serie (${integral ? 'integrando cada término: la potencia sube de $n$ a $n+1$ y se divide entre $n+1$' : 'derivando cada término: la potencia baja de $n$ a $n-1$ y el $n$ que baja cancela una potencia del denominador'}).`,
        integral ? integTex(s) : derivTex(s),
      ),
      endText(1),
      endText(-1),
      step(
        r`Reúne el intervalo abierto con los extremos que sí convergen.${origL !== newL || origR !== newR ? ' Observa que los extremos cambiaron respecto a la serie original.' : ' En este caso los extremos se comportan igual que en la serie original.'}`,
        intTex(lo, hi, newL, newR),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: suma exacta de una serie numérica                              */
/* -------------------------------------------------------------------------- */

const bigGeo = r`\frac{1}{1-x} = \sum_{n=0}^{\infty} x^{n}, \quad |x| < 1`;

interface SumSpec {
  term: string;
  from: number;
  termEx: string;
  answer: SimpleAnswer;
  answerLatex: string;
  steps: ReturnType<typeof step>[];
}

function sumaExacta(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? ['A', 'B'] : level === 2 ? ['A', 'B', 'A', 'B'] : ['C', 'D', 'E', 'C', 'D', 'A', 'B'];
  const kind = rng.pick(kinds);
  const sigma: 1 | -1 = level === 1 || kind === 'E' ? 1 : rng.sign();
  const b = kind === 'E' ? 3 : rng.int(2, level === 1 ? 5 : 7);
  const u = fr(sigma, b);
  const sg = sigma === -1 ? r`(-1)^{n}` : '';
  const sgEx = sigma === -1 ? '(-1)^n*' : '';
  const uStr = fmt.num(u);
  const uAsk = { prompt: r`¿Qué valor de $x$ hay que sustituir para que $x^{n}$ coincida con $\left(${sigma === -1 ? '-' : ''}\frac{1}{${b}}\right)^{n}$?`, answer: ans.frac(u) };
  let spec: SumSpec;
  if (kind === 'A') {
    const val = u.div(fr(1).sub(u).pow(2));
    spec = {
      term: frac([sg, 'n'], [`${b}^{n}`]),
      from: 1,
      termEx: `${sgEx}n/${b}^n`,
      answer: ans.frac(val),
      answerLatex: fmt.num(val),
      steps: [
        step(r`Parte de la serie geométrica, válida para $|x| < 1$.`, bigGeo),
        step(r`Deriva ambos lados término a término (el término constante $1$ desaparece).`, r`\frac{1}{(1-x)^{2}} = \sum_{n=1}^{\infty} n\,x^{n-1}`),
        step(r`Multiplica por $x$ para que el exponente sea $n$, como en la serie que quieres sumar.`, r`\frac{x}{(1-x)^{2}} = \sum_{n=1}^{\infty} n\,x^{n}`),
        step(r`La serie del enunciado es esta con $x = ${uStr}$ (y $|x| < 1$, así que la igualdad es válida).`, r`x = ${uStr}`, uAsk),
        step(r`Sustituye $x = ${uStr}$ en $\frac{x}{(1-x)^{2}}$.`, r`\frac{${fmt.paren(u)}}{\left(1 - ${fmt.paren(u)}\right)^{2}} = ${fmt.num(val)}`),
      ],
    };
  } else if (kind === 'B') {
    const q = fr(b, b - sigma);
    spec = {
      term: frac([sg], [`n\\,${b}^{n}`]),
      from: 1,
      termEx: `${sgEx}1/(n*${b}^n)`,
      answer: ans.exact(`ln(${q.toExpr()})`),
      answerLatex: r`\ln ${q.isInt() ? fmt.num(q) : `\\left(${fmt.num(q)}\\right)`}`,
      steps: [
        step(r`Parte de la serie geométrica, válida para $|x| < 1$.`, bigGeo),
        step(r`Integra de $0$ a $x$ término a término. El lado izquierdo es $-\ln(1-x)$.`, r`-\ln(1-x) = \sum_{n=0}^{\infty} \frac{x^{n+1}}{n+1} = \sum_{n=1}^{\infty} \frac{x^{n}}{n}`),
        step(r`La serie del enunciado es esta con $x = ${uStr}$.`, r`x = ${uStr}`, uAsk),
        step(r`Sustituye: $-\ln(1 - ${fmt.paren(u)}) = \ln\frac{1}{1 - ${fmt.paren(u)}}$. Como $1 - ${fmt.paren(u)} = ${fmt.num(fr(1).sub(u))}$, el inverso es $${fmt.num(q)}$.`, r`\sum_{n=1}^{\infty} \frac{${sg ? '(-1)^{n}' : '1'}}{n\,${b}^{n}} = \ln ${q.isInt() ? fmt.num(q) : `\\left(${fmt.num(q)}\\right)`}`),
      ],
    };
  } else if (kind === 'C') {
    const val = u.mul(u).mul(2).div(fr(1).sub(u).pow(3));
    spec = {
      term: frac([sg, 'n(n-1)'], [`${b}^{n}`]),
      from: 2,
      termEx: `${sgEx}n*(n-1)/${b}^n`,
      answer: ans.frac(val),
      answerLatex: fmt.num(val),
      steps: [
        step(r`Parte de la serie geométrica, válida para $|x| < 1$.`, bigGeo),
        step(r`Deriva dos veces término a término. Cada derivada baja el exponente y los términos $n = 0$ y $n = 1$ se anulan en la segunda.`, r`\frac{2}{(1-x)^{3}} = \sum_{n=2}^{\infty} n(n-1)\,x^{n-2}`),
        step(r`Multiplica por $x^{2}$ para que el exponente sea $n$.`, r`\frac{2x^{2}}{(1-x)^{3}} = \sum_{n=2}^{\infty} n(n-1)\,x^{n}`),
        step(r`La serie del enunciado es esta con $x = ${uStr}$.`, r`x = ${uStr}`, uAsk),
        step(r`Sustituye $x = ${uStr}$.`, r`\frac{2\left(${uStr}\right)^{2}}{\left(1 - ${fmt.paren(u)}\right)^{3}} = ${fmt.num(val)}`),
      ],
    };
  } else if (kind === 'D') {
    const q = fr(b, b - sigma);
    const coef = fr(sigma * b);
    spec = {
      term: frac([sg], [`(n+1)\\,${b}^{n}`]),
      from: 0,
      termEx: `${sgEx}1/((n+1)*${b}^n)`,
      answer: ans.exact(`(${coef.toExpr()})*ln(${q.toExpr()})`),
      answerLatex: `${fmt.coef(coef, r`\ln ${q.isInt() ? fmt.num(q) : `\\left(${fmt.num(q)}\\right)`}`)}`,
      steps: [
        step(r`Parte de la serie geométrica, válida para $|x| < 1$, e intégrala de $0$ a $x$.`, r`-\ln(1-x) = \sum_{n=0}^{\infty} \frac{x^{n+1}}{n+1}`),
        step(r`Divide entre $x$ (con $x \neq 0$) para que el exponente sea $n$, como en la serie del enunciado.`, r`\frac{-\ln(1-x)}{x} = \sum_{n=0}^{\infty} \frac{x^{n}}{n+1}`),
        step(r`La serie del enunciado es esta con $x = ${uStr}$.`, r`x = ${uStr}`, uAsk),
        step(r`Sustituye. Dividir entre $${fmt.paren(u)}$ equivale a multiplicar por $${fmt.num(coef)}$, y $\frac{1}{1 - ${fmt.paren(u)}} = ${fmt.num(q)}$.`, r`\frac{-\ln\left(1 - ${fmt.paren(u)}\right)}{${fmt.paren(u)}} = ${fmt.coef(coef, r`\ln ${q.isInt() ? fmt.num(q) : `\\left(${fmt.num(q)}\\right)`}`)}`),
      ],
    };
  } else {
    spec = {
      term: r`\frac{(-1)^{n}}{(2n+1)\,3^{n}}`,
      from: 0,
      termEx: `(-1)^n/((2*n+1)*3^n)`,
      answer: ans.exact('pi*sqrt(3)/6'),
      answerLatex: r`\frac{\pi\sqrt{3}}{6}`,
      steps: [
        step(r`Parte de la serie geométrica con $x = -t^{2}$ (válida si $t^{2} < 1$) e intégrala de $0$ a $x$.`, r`\frac{1}{1+t^{2}} = \sum_{n=0}^{\infty} (-1)^{n} t^{2n} \;\Longrightarrow\; \arctan x = \sum_{n=0}^{\infty} \frac{(-1)^{n}\,x^{2n+1}}{2n+1}`),
        step(r`Divide entre $x$ para que quede $x^{2n}$.`, r`\frac{\arctan x}{x} = \sum_{n=0}^{\infty} \frac{(-1)^{n}}{2n+1}\,(x^{2})^{n}`),
        step(r`Para que $(x^{2})^{n}$ sea $\frac{1}{3^{n}}$ necesitas $x^{2} = \frac{1}{3}$, es decir, $x = \frac{1}{\sqrt{3}}$ (con $|x| < 1$).`, r`x = \frac{1}{\sqrt{3}}`, { prompt: r`¿Cuánto vale $x^{2}$?`, answer: ans.frac(1, 3) }),
        step(r`Sustituye y usa $\arctan\frac{1}{\sqrt{3}} = \frac{\pi}{6}$ (el ángulo cuya tangente es $\frac{1}{\sqrt{3}}$).`, r`\sum_{n=0}^{\infty} \frac{(-1)^{n}}{(2n+1)\,3^{n}} = \frac{\arctan\frac{1}{\sqrt{3}}}{\frac{1}{\sqrt{3}}} = \sqrt{3}\cdot\frac{\pi}{6} = \frac{\pi\sqrt{3}}{6}`),
      ],
    };
  }
  return {
    variant: 'suma-exacta',
    statement: r`Usa la serie geométrica $${bigGeo}$ y derívala o intégrala término a término para hallar el valor exacto de $\displaystyle\sum_{n=${spec.from}}^{\infty} ${spec.term}$.${spec.answer.kind === 'number' && spec.answer.fraction ? ' Escribe la respuesta como fracción simplificada.' : ' Escribe el valor exacto.'}`,
    answer: spec.answer,
    answerLatex: spec.answerLatex,
    oracle: { kind: 'sum', term: spec.termEx, from: spec.from, to: 'inf' },
    seconds: 150,
    hints: [
      r`Identifica qué operación sobre $\sum x^{n}$ produce el factor extra de tu serie: un $n$ en el numerador viene de derivar; un $n$ (o $n+1$) en el denominador viene de integrar.`,
      r`Ajusta la potencia de $x$ (multiplicando o dividiendo por $x$) hasta que el exponente sea $n$ y luego sustituye el valor de $x$.`,
    ],
    solution: spec.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const SL = (n: number): string => `1 + ${Array.from({ length: n }, (_, i) => `${i + 2}*x^${i + 1}`).join(' + ')}`;

export default defineTopic({
  id: 'series-potencias/derivar-integrar-series',

  lesson: {
    intro: r`Dentro de su intervalo de convergencia, una serie de potencias se deriva y se integra **término a término**, como si fuera un polinomio. El radio de convergencia no cambia, aunque los extremos sí pueden cambiar. Así, a partir de una serie conocida salen otras: derivando $\frac{1}{1-x}$ se obtiene $\frac{1}{(1-x)^{2}}$, e integrándola se obtiene $-\ln(1-x)$.`,

    visual: {
      text: r`En la primera gráfica, la curva \azul{azul} es $g(x) = \frac{1}{1-x}$ y la \naranja{naranja} es su derivada $\frac{1}{(1-x)^{2}}$. Derivar término a término la suma parcial $1 + x + x^{2} + x^{3} + x^{4} + x^{5}$ da el polinomio \verde{verde} $1 + 2x + 3x^{2} + 4x^{3} + 5x^{4}$, que se pega a la curva naranja dentro de $|x| < 1$. En la segunda gráfica, integrar la serie de $\frac{1}{1-x}$ da $x + \frac{x^{2}}{2} + \frac{x^{3}}{3} + \cdots$, que se pega a $-\ln(1-x)$ (curva \azul{azul}).

La regla es la de un polinomio: al derivar, el exponente \rojo{baja} y multiplica; al integrar, el exponente \rojo{sube} y divide.

$$\frac{d}{dx}\,c\,x^{\rojo{n}} = \rojo{n}\,c\,x^{\rojo{n}-1} \qquad \int c\,x^{\rojo{n}}\,dx = \frac{c\,x^{\rojo{n}+1}}{\rojo{n}+1}$$`,
      figures: [
        {
          figure: graph({
            x: [-1.5, 1.2],
            y: [-1, 8],
            fns: [
              { expr: '1/(1-x)', color: 'azul' },
              { expr: '1/(1-x)^2', color: 'naranja' },
              { expr: SL(4), color: 'verde' },
            ],
            vlines: [{ at: 1, color: 'rojo', dashed: true }],
            alt: `Curva azul de uno entre uno menos equis, curva naranja de uno entre uno menos equis al cuadrado, que crece más rápido hacia la asíntota en uno, y un polinomio verde de grado cuatro que sigue de cerca a la naranja cerca del origen.`,
          }),
          caption: r`Derivar la serie de la curva \azul{azul} término a término da el polinomio \verde{verde}, que aproxima a la derivada \naranja{naranja}.`,
        },
        {
          figure: graph({
            x: [-1.5, 1.2],
            y: [-2, 4],
            fns: [
              { expr: '-ln(1-x)', color: 'azul' },
              { expr: 'x + x^2/2 + x^3/3 + x^4/4', color: 'verde' },
              { expr: 'x + x^2/2 + x^3/3 + x^4/4 + x^5/5 + x^6/6 + x^7/7 + x^8/8', color: 'naranja' },
            ],
            vlines: [{ at: 1, color: 'rojo', dashed: true }],
            alt: `Curva azul de menos logaritmo natural de uno menos equis, y dos polinomios, verde de grado cuatro y naranja de grado ocho, que se acercan más a la curva dentro del intervalo de menos uno a uno.`,
          }),
          caption: r`Integrar la serie de $\frac{1}{1-x}$ da $-\ln(1-x)$: más términos (\naranja{naranja}) se pegan mejor a la curva \azul{azul}.`,
        },
      ],
    },

    auditory: {
      script:
        'Una serie de potencias se comporta, dentro de su intervalo de convergencia, como un polinomio larguísimo, y eso significa que puedes derivarla e integrarla término por término. ' +
        'Para derivar, haces lo de siempre con cada potencia: el exponente baja y multiplica, y el exponente nuevo es uno menos. El primer término, el que es una constante, se vuelve cero y desaparece. ' +
        'Para integrar, haces lo contrario: el exponente sube una unidad y divides entre el exponente nuevo. ' +
        'Por ejemplo, la serie de uno entre uno menos equis es uno, más equis, más equis al cuadrado, y así sigue. Si la derivas, obtienes uno, más dos equis, más tres equis al cuadrado, y eso es la serie de uno entre uno menos equis, todo al cuadrado. ' +
        'Un detalle importante: el radio de convergencia se queda igual, pero los extremos del intervalo pueden cambiar. Derivar suele hacerte perder extremos; integrar puede hacerte ganarlos. Por eso, después de derivar o integrar, vuelve a revisar los dos bordes.',
      mnemonic: 'Derivar: el exponente baja y multiplica. Integrar: sube y divide. El radio no cambia; los bordes, revísalos otra vez.',
      selfTalk: '¿Qué le pasa al radio de convergencia cuando derivas una serie? ¿Y qué puede pasar en los extremos del intervalo?',
    },

    reading: {
      text: r`**Teorema.** Sea $f(x) = \sum_{n=0}^{\infty} c_n (x-a)^n$ con radio de convergencia $R > 0$. Entonces $f$ es derivable e integrable en $(a-R,\ a+R)$ y se puede operar término a término:

$$f'(x) = \sum_{n=1}^{\infty} n\,c_n\,(x-a)^{n-1}, \qquad \int f(x)\,dx = C + \sum_{n=0}^{\infty} \frac{c_n}{n+1}\,(x-a)^{n+1}.$$

Ambas series tienen el mismo radio $R$ que la original.

**Procedimiento** para obtener la serie de una función nueva:

1. Reconoce la relación con una serie conocida (por ejemplo, $\frac{1}{(1-x)^{2}}$ es la derivada de $\frac{1}{1-x}$; $\ln(1+x)$ es la integral de $\frac{1}{1+x}$).
2. Deriva o integra la serie conocida término a término, y ajusta el índice de la suma.
3. Al integrar, determina la constante $C$ evaluando en el centro $x = a$ (la integral de $0$ a $x$ tiene $C = 0$).
4. El intervalo abierto es el mismo; revisa los extremos con las pruebas de convergencia.

**Notas.** Al derivar, el término constante desaparece y la suma empieza en $n = 1$. La convergencia en un extremo puede perderse al derivar (por ejemplo $\sum \frac{x^{n}}{n}$ converge en $x = -1$, pero su derivada $\sum x^{n-1}$ no) y puede ganarse al integrar. Resultados que salen así: $-\ln(1-x) = \sum_{n=1}^{\infty} \frac{x^{n}}{n}$ para $|x| < 1$, y $\arctan x = \sum_{n=0}^{\infty} \frac{(-1)^{n} x^{2n+1}}{2n+1}$ para $|x| \le 1$.`,
      terms: [
        { term: 'Derivar término a término', def: r`Derivar cada potencia $c_n(x-a)^n$ por separado: $n\,c_n(x-a)^{n-1}$.` },
        { term: 'Integrar término a término', def: r`Integrar cada potencia por separado: $\frac{c_n}{n+1}(x-a)^{n+1}$, más una constante.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $b$: la serie de $g(x) = \frac{1}{1-bx}$ tiene radio $\frac{1}{b}$. **Predice** primero: ¿qué coeficiente tendrá $x^{3}$ en la serie de $g'(x)$ cuando $b = 1.5$? Luego comprueba con las lecturas. Después: 1) mueve $b$ y observa si el polinomio verde (la derivada de la suma parcial) copia a la curva naranja, y en qué intervalo; 2) comprueba que las rayas rojas (el radio) son las mismas para $g$ y para $g'$; 3) escribe la regla que relaciona el coeficiente de $x^{3}$ en $g'$ con el de $x^{4}$ en $g$.`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.5, max: 1.5, step: 0.25, value: 1 }],
        graph: graph({
          x: [-2.5, 2.5],
          y: [-3, 8],
          fns: [
            { expr: '1/(1-b*x)', color: 'azul' },
            { expr: 'b/(1-b*x)^2', color: 'naranja' },
            { expr: 'b*(1 + 2*b*x + 3*(b*x)^2 + 4*(b*x)^3 + 5*(b*x)^4)', color: 'verde' },
          ],
          vlines: [
            { at: '1/b', color: 'rojo', dashed: true },
            { at: '-1/b', color: 'rojo', dashed: true },
          ],
          alt: `Curva azul con asíntota, su derivada en naranja, un polinomio verde que aproxima a la derivada cerca del origen y dos rayas rojas simétricas que marcan el radio de convergencia.`,
        }),
        readouts: [
          { label: r`Coeficiente de $x^{3}$ en la serie de $g$`, expr: 'b^3', decimals: 3 },
          { label: r`Coeficiente de $x^{3}$ en la serie de $g'$`, expr: '4*b^4', decimals: 3 },
          { label: r`Radio de convergencia (de ambas)`, expr: '1/b', decimals: 2 },
        ],
        prompt: r`El polinomio \verde{verde} es la derivada de la suma parcial de la serie de la curva \azul{azul}; se parece a la curva \naranja{naranja} solo entre las rayas rojas.`,
      },
    },

    formulas: [
      r`\frac{d}{dx}\sum_{n=0}^{\infty} c_n (x-a)^n = \sum_{n=1}^{\infty} n\,c_n (x-a)^{n-1}`,
      r`\int \sum_{n=0}^{\infty} c_n (x-a)^n\,dx = C + \sum_{n=0}^{\infty} \frac{c_n}{n+1}(x-a)^{n+1}`,
      r`-\ln(1-x) = \sum_{n=1}^{\infty} \frac{x^{n}}{n}, \quad |x| < 1`,
      r`\arctan x = \sum_{n=0}^{\infty} \frac{(-1)^{n}\,x^{2n+1}}{2n+1}, \quad |x| \le 1`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{d}{dx}\sum_{n=0}^{\infty} x^{n} = \sum_{n=0}^{\infty} n\,x^{n-1}$`,
        right: r`$\dfrac{d}{dx}\sum_{n=0}^{\infty} x^{n} = \sum_{n=1}^{\infty} n\,x^{n-1}$`,
        why: r`El primer término $x^{0} = 1$ es constante y su derivada es $0$. La suma empieza en $n = 1$ (o, si prefieres empezar en $0$, hay que reindexar con $n+1$).`,
      },
      {
        wrong: r`$\int \sum_{n=0}^{\infty} x^{n}\,dx = \sum_{n=0}^{\infty} x^{n+1}$`,
        right: r`$\int \sum_{n=0}^{\infty} x^{n}\,dx = C + \sum_{n=0}^{\infty} \frac{x^{n+1}}{n+1}$`,
        why: r`Al integrar, el exponente sube una unidad **y** se divide entre el exponente nuevo; además hay una constante de integración.`,
      },
      {
        wrong: r`$\sum \frac{x^{n}}{n}$ converge en $[-1, 1)$; entonces su derivada también converge en $[-1, 1)$.`,
        right: r`La derivada es $\sum x^{n-1}$, que converge solo en $(-1, 1)$.`,
        why: r`El radio no cambia, pero los extremos hay que revisarlos de nuevo con la serie nueva: en $x = -1$ queda $\sum (-1)^{n-1}$, que diverge.`,
      },
    ],

    realWorld: r`Derivar e integrar series es la forma de obtener las series de funciones como $\ln(1+x)$ y $\arctan x$, de calcular integrales de funciones sin antiderivada elemental (como $e^{-x^{2}}$) y de resolver ecuaciones diferenciales con series de potencias.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'integrar':
        return integrar(rng, level);
      case 'intervalo-nueva':
        return intervaloNueva(rng, level);
      case 'suma-exacta':
        return sumaExacta(rng, level);
      default:
        return derivar(rng, level);
    }
  },
});
