/**
 * Límites al infinito y asíntotas horizontales.
 * Funciones racionales y con radicales cuando x → +∞ o x → −∞.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { infName, infTex } from './_limites-b';

const VARIANTS = ['racional', 'radical', 'ambos-extremos', 'diferencia-raices'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** `\lim_{x \to \infty}` o `\lim_{x \to -\infty}`. */
const limTex = (side: 1 | -1): string => (side > 0 ? r`\lim_{x \to \infty}` : r`\lim_{x \to -\infty}`);

const FORMAT_NOTE = r`Si el límite es infinito, escribe $\infty$ o $-\infty$ (en el teclado, «inf» o «-inf»); si es una fracción, simplifícala.`;

/** Potencia `x^e` en LaTeX (`x`, `x^{2}`). */
const xPow = (e: number): string => (e === 1 ? 'x' : `x^{${e}}`);

/** Une términos con signo: `3 - \frac{1}{x} + \frac{5}{x^{2}}`. */
function joinSigned(parts: { neg: boolean; body: string }[]): string {
  return parts
    .map((p, i) => (i === 0 ? (p.neg ? `-${p.body}` : p.body) : `${p.neg ? '-' : '+'} ${p.body}`))
    .join(' ')
    .replace(/ {2,}/g, ' ');
}

/**
 * El polinomio dividido entre x^m, término por término, en LaTeX.
 */
function dividedTex(p: Poly, m: number): string {
  const parts: { neg: boolean; body: string }[] = [];
  for (let j = p.degree; j >= 0; j--) {
    const c = p.coef(j);
    if (c.isZero()) continue;
    const abs = c.abs();
    const e = j - m;
    let body: string;
    if (e === 0) body = fmt.num(abs);
    else if (e > 0) body = `${abs.equals(1) ? '' : fmt.num(abs)}${xPow(e)}`;
    else body = r`\frac{${fmt.num(abs)}}{${xPow(-e)}}`;
    parts.push({ neg: c.sign() < 0, body });
  }
  return joinSigned(parts);
}

/** `\frac{a}{b}` sin denominador 1. */
const quotTex = (a: number, b: number): string => (b === 1 ? `${a}` : r`\frac{${a}}{${b}}`);

/** Une expresiones con « = » sin repetir las consecutivas iguales. */
function chain(...parts: string[]): string {
  const out: string[] = [];
  for (const p of parts) if (out[out.length - 1] !== p) out.push(p);
  return out.join(' = ');
}

const polyExpr = (p: Poly): string => `(${p.toExpr('x')})`;

/** Respuesta numérica exacta de un límite finito. */
function finiteAnswer(v: Frac): SimpleAnswer {
  return v.isZero() ? ans.num(0) : ans.frac(v.n, v.d);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: función racional                                               */
/* -------------------------------------------------------------------------- */

type Rel = 'igual' | 'menor' | 'mayor';

function randPoly(rng: Rng, deg: number, lead: number, spread: number): Poly {
  const coefs = [lead];
  for (let i = 0; i < deg; i++) coefs.push(rng.bool(0.2) ? 0 : rng.int(-spread, spread));
  // Al menos un término de grado menor distinto de 0 (para que el polinomio no sea un monomio).
  if (deg > 0 && coefs.slice(1).every((c) => c === 0)) coefs[deg] = rng.intNZ(-spread, spread);
  return Poly.of(...coefs);
}

function racional(rng: Rng, level: Level): Problem {
  const rel: Rel = rng.pick(level === 1 ? ['igual', 'igual', 'igual', 'menor', 'mayor'] : ['igual', 'igual', 'menor', 'mayor', 'mayor']);
  let m = rng.int(1, level === 1 ? 2 : 3);
  let n = m;
  if (rel === 'menor') {
    if (m === 1) m = 2;
    n = rng.int(1, m - 1);
  } else if (rel === 'mayor') {
    n = Math.min(m + rng.int(1, level === 1 ? 1 : 2), 4);
    if (n === m) m = n - 1;
  }

  // Coeficientes principales.
  let an = 1;
  let bm = 1;
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      bm = rng.pick([1, 2, 3]);
      an = rng.intNZ(-4, 4) * (rel === 'igual' ? bm : 1);
    } else if (level === 2) {
      bm = rng.int(1, 6) * rng.sign();
      an = rng.intNZ(-9, 9);
    } else {
      const q = rng.int(2, 5);
      const p = rng.intNZ(-7, 7);
      const t = rng.int(1, 3);
      bm = q * t * rng.sign();
      an = p * t;
      if (rel === 'igual' && gcd(Math.abs(p), q) !== 1) continue;
    }
    if (rel === 'igual' && an === bm) continue;
    break;
  }
  if (rel === 'igual' && an === bm) an = 2 * bm;

  const N = randPoly(rng, n, an, level === 1 ? 5 : 9);
  const D = randPoly(rng, m, bm, level === 1 ? 5 : 9);
  const side: 1 | -1 = level === 1 ? 1 : rng.pick([1, -1]);
  const ratio = Frac.of(an, bm);
  const d = n - m;
  const sign = ratio.sign() * (side < 0 && d % 2 !== 0 ? -1 : 1);

  const lim = limTex(side);
  const answer: SimpleAnswer = rel === 'igual' ? finiteAnswer(ratio) : rel === 'menor' ? ans.num(0) : ans.special(infName(sign));
  const result = rel === 'igual' ? fmt.num(ratio) : rel === 'menor' ? '0' : infTex(sign);
  const xTop = xPow(m);

  const steps: SolutionStep[] = [
    step(
      r`Si sustituyes $x$ por un número enorme, arriba y abajo crece sin límite: es una forma $\frac{\infty}{\infty}$ (o $\frac{\pm\infty}{\pm\infty}$), indeterminada. Divide el numerador y el denominador entre la mayor potencia de $x$ del denominador, $${xTop}$.`,
      r`f(x) = \frac{${dividedTex(N, m)}}{${dividedTex(D, m)}}`,
      { prompt: r`¿Cuál es la mayor potencia de $x$ del denominador? Escribe el exponente.`, answer: ans.num(m) },
    ),
  ];
  if (rel === 'mayor') {
    steps.push(
      step(
        r`Cuando $|x|$ crece, todo término con $x$ en el denominador tiende a $0$. En el denominador solo queda $${fmt.num(bm)}$. En el numerador el término que domina es $${fmt.terms([[an, xPow(d)]])}$, que crece sin límite en valor absoluto. Así, $f(x)$ se comporta como un múltiplo de $${xPow(d)}$.`,
        bm === 1
          ? r`f(x) \approx ${fmt.terms([[an, xPow(d)]])}`
          : r`f(x) \approx \frac{${fmt.terms([[an, xPow(d)]])}}{${fmt.num(bm)}} = ${fmt.terms([[ratio, xPow(d)]])}`,
        { prompt: r`Cuando $|x|$ es muy grande, la fracción se comporta como $k\,${xPow(d)}$. ¿Cuánto vale $k$?`, answer: finiteAnswer(ratio) },
      ),
      step(
        side > 0
          ? r`Con $x \to \infty$, $${xPow(d)}$ es positivo y crece sin límite; el signo lo da $${fmt.num(ratio)}$, que es ${ratio.sign() > 0 ? 'positivo' : 'negativo'}.`
          : d % 2 === 0
            ? r`Con $x \to -\infty$, $${xPow(d)}$ es positivo (potencia par de un negativo) y crece sin límite; el signo lo da $${fmt.num(ratio)}$, que es ${ratio.sign() > 0 ? 'positivo' : 'negativo'}.`
            : r`Con $x \to -\infty$, $${xPow(d)}$ es negativo (potencia impar de un negativo) y su valor absoluto crece sin límite; multiplicado por $${fmt.num(ratio)}$, que es ${ratio.sign() > 0 ? 'positivo' : 'negativo'}, el resultado es ${sign > 0 ? 'positivo' : 'negativo'}.`,
        r`${lim} f(x) = ${result}`,
      ),
    );
  } else {
    steps.push(
      step(
        rel === 'igual'
          ? r`Usa que $\frac{1}{x^{k}} \to 0$ cuando $x \to ${side > 0 ? r`\infty` : r`-\infty`}$ si $k > 0$: todos los términos con $x$ en el denominador desaparecen. Queda el cociente de los coeficientes principales.`
          : r`Usa que $\frac{1}{x^{k}} \to 0$ cuando $x \to ${side > 0 ? r`\infty` : r`-\infty`}$ si $k > 0$: todos los términos del numerador tienden a $0$, mientras que el denominador tiende a $${fmt.num(bm)}$, que no es cero.`,
        chain(`${lim} f(x)`, rel === 'igual' ? quotTex(an, bm) : quotTex(0, bm), result),
        {
          prompt: r`¿A qué valor tiende el numerador ya dividido?`,
          answer: rel === 'igual' ? ans.num(an) : ans.num(0),
        },
      ),
    );
    steps.push(
      step(
        rel === 'igual'
          ? r`El límite es el cociente de los coeficientes principales, y no depende de si $x \to \infty$ o $x \to -\infty$: la recta $y = ${fmt.num(ratio)}$ es una asíntota horizontal.`
          : r`El grado del numerador es menor que el del denominador, así que el límite es $0$ y la recta $y = 0$ es una asíntota horizontal.`,
        r`${lim} f(x) = ${result}`,
      ),
    );
  }

  return {
    variant: 'racional',
    statement: r`Calcula $${lim} \dfrac{${N.toLatex()}}{${D.toLatex()}}$. ${FORMAT_NOTE}`,
    answer,
    oracle: { kind: 'limit', f: `${polyExpr(N)}/${polyExpr(D)}`, at: side > 0 ? 'inf' : '-inf' },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: [
      r`Divide el numerador y el denominador entre la mayor potencia de $x$ que aparece en el denominador, y recuerda que $\frac{1}{x^{k}} \to 0$ cuando $|x|$ crece.`,
      r`Compara los grados: si el del numerador es menor, el límite es $0$; si son iguales, es el cociente de los coeficientes principales; si el del numerador es mayor, el límite es infinito y su signo depende del signo de los coeficientes${side < 0 ? ' y de la paridad de la diferencia de grados, porque $x$ es negativo' : ''}.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Radicales: cociente con raíz                                               */
/* -------------------------------------------------------------------------- */

interface RadSpec {
  form: 'num' | 'den';
  A: number;
  s: number | null; // raíz exacta de A si es cuadrado perfecto
  rad: Poly; // A x² + b x + c
  lin: Poly; // p x + q
  p: number;
}

function radSpec(rng: Rng, level: Level, allowIrrational: boolean): RadSpec {
  for (let i = 0; i < 300; i++) {
    const form: 'num' | 'den' = rng.bool(0.5) ? 'num' : 'den';
    const irrational = allowIrrational && form === 'num' && rng.bool(0.5);
    const s = rng.int(2, level === 1 ? 4 : 5);
    const A = irrational ? rng.pick([2, 3, 5, 6, 7]) : s * s;
    const b = level === 1 ? (rng.bool(0.4) ? 0 : rng.int(-3, 3)) : rng.int(-5, 5);
    const c = rng.int(1, 9);
    if (b * b >= 4 * A * c) continue; // el radicando es positivo para todo x
    const p = level === 1 ? rng.int(1, 4) : rng.intNZ(-6, 6);
    if (form === 'num' && p === -1) continue; // evita un denominador −1
    const q = rng.intNZ(-6, 6);
    if (form === 'den' && Math.abs(p) === s) continue; // evita el resultado ±1
    return { form, A, s: irrational ? null : s, rad: Poly.of(A, b, c), lin: Poly.of(p, q), p };
  }
  throw new Error('radSpec: no se pudo generar');
}

/** Valor del límite cuando x → ±∞ para el cociente con radical. */
function radLimit(spec: RadSpec, side: 1 | -1): { answer: SimpleAnswer; tex: string; value: number } {
  const { form, A, s, p } = spec;
  if (s !== null) {
    const v = form === 'num' ? Frac.of(s, p) : Frac.of(p, s);
    const w = side > 0 ? v : v.neg();
    return { answer: finiteAnswer(w), tex: fmt.num(w), value: w.toNumber() };
  }
  // Solo el radical en el numerador puede ser irracional: √A / p.
  const neg = (p < 0) !== (side < 0);
  const mag = ex.sqrtFrac(A, p * p);
  const expr = `${neg ? '-' : ''}${mag}`;
  return { answer: ans.exact(expr), tex: `${neg ? '-' : ''}${fmt.sqrtFrac(A, p * p)}`, value: (neg ? -1 : 1) * Math.sqrt(A) / Math.abs(p) };
}

const radFnExpr = (spec: RadSpec): string =>
  spec.form === 'num' ? `sqrt(${spec.rad.toExpr()})/(${spec.lin.toExpr()})` : `(${spec.lin.toExpr()})/sqrt(${spec.rad.toExpr()})`;

const radFnTex = (spec: RadSpec): string =>
  spec.form === 'num'
    ? r`\frac{\sqrt{${spec.rad.toLatex()}}}{${spec.lin.toLatex()}}`
    : r`\frac{${spec.lin.toLatex()}}{\sqrt{${spec.rad.toLatex()}}}`;

/** Pasos para x → ±∞ en un cociente con radical. */
function radSteps(spec: RadSpec, side: 1 | -1, askPart: boolean): SolutionStep[] {
  const { form, A, s, rad, lin, p } = spec;
  const lim = limTex(side);
  const out = radLimit(spec, side);
  const radDiv = dividedTex(rad, 2);
  const linDiv = dividedTex(lin, 1);
  const sg = side > 0 ? '' : '-';
  const root = r`\sqrt{${radDiv}}`;
  const why =
    side > 0
      ? r`Como $x \to \infty$, $x$ es positivo y $x = \sqrt{x^{2}}$; por eso $\dfrac{\sqrt{\cdots}}{x} = \sqrt{\dfrac{\cdots}{x^{2}}}$.`
      : r`Como $x \to -\infty$, $x$ es **negativo** y $x = -\sqrt{x^{2}}$ (porque $\sqrt{x^{2}} = |x| = -x$); por eso $\dfrac{\sqrt{\cdots}}{x} = -\sqrt{\dfrac{\cdots}{x^{2}}}$.`;
  const rewritten =
    form === 'num'
      ? r`f(x) = \frac{${sg}${root}}{${linDiv}}`
      : r`f(x) = \frac{${linDiv}}{${sg}${root}}`;
  const rootLimit = s !== null ? `${s}` : r`\sqrt{${A}}`;
  const limitTex =
    form === 'num'
      ? r`${lim} f(x) = ${chain(p === 1 ? `${sg}${rootLimit}` : r`\frac{${sg}${rootLimit}}{${fmt.num(p)}}`, out.tex)}`
      : r`${lim} f(x) = ${chain(r`\frac{${fmt.num(p)}}{${sg}${rootLimit}}`, out.tex)}`;

  return [
    step(
      r`Arriba y abajo crece sin límite (forma $\frac{\infty}{\infty}$). Divide numerador y denominador entre $x$, la potencia de $x$ que domina el denominador. ${why}`,
      rewritten,
      askPart
        ? { prompt: r`¿Cuánto vale $\sqrt{${A}}$${s === null ? ' (déjalo con raíz)' : ''}?`, answer: s !== null ? ans.num(s) : ans.exact(`sqrt(${A})`) }
        : undefined,
    ),
    step(
      r`Los términos con $x$ en el denominador tienden a $0$: dentro del radical queda solo $${A}$ y en la expresión lineal queda $${fmt.num(p)}$.`,
      limitTex,
      { prompt: r`¿A qué valor tiende la expresión lineal ya dividida entre $x$ (la parte sin radical)?`, answer: ans.num(p) },
    ),
    step(
      side > 0
        ? r`El resultado es positivo o negativo según el signo de $${fmt.num(p)}$. La recta $y = ${out.tex}$ es una asíntota horizontal a la derecha.`
        : r`Con $x \to -\infty$ el signo se invierte respecto a $x \to \infty$ por el radical. La recta $y = ${out.tex}$ es una asíntota horizontal a la izquierda.`,
    ),
  ];
}

function radical(rng: Rng, level: Level): Problem {
  const spec = radSpec(rng, level, level >= 2);
  const side: 1 | -1 = level === 1 ? 1 : rng.pick([1, -1]);
  const out = radLimit(spec, side);
  return {
    variant: 'radical',
    statement:
      spec.s === null
        ? r`Calcula $${limTex(side)} ${radFnTex(spec)}$. Escribe el valor exacto (con raíz si hace falta).`
        : r`Calcula $${limTex(side)} ${radFnTex(spec)}$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: out.answer,
    oracle: { kind: 'limit', f: radFnExpr(spec), at: side > 0 ? 'inf' : '-inf' },
    seconds: level === 1 ? 80 : 110,
    hints: [
      r`Divide numerador y denominador entre $x$. Para meter $x$ dentro de la raíz usa $x = \sqrt{x^{2}}$ si $x > 0$ y $x = -\sqrt{x^{2}}$ si $x < 0$.`,
      side > 0
        ? r`Cuando $x \to \infty$ los términos como $\frac{1}{x}$ y $\frac{1}{x^{2}}$ tienden a $0$.`
        : r`Cuidado: con $x \to -\infty$, $x$ es negativo, así que $\sqrt{x^{2}} = -x$ y el signo del resultado cambia.`,
    ],
    solution: radSteps(spec, side, false),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: los dos extremos                                               */
/* -------------------------------------------------------------------------- */

function ambosExtremos(rng: Rng, level: Level): Problem {
  const useRadical = level === 1 ? true : rng.bool(0.55);
  if (useRadical) {
    const spec = radSpec(rng, level, level === 3);
    const plus = radLimit(spec, 1);
    const minus = radLimit(spec, -1);
    return {
      variant: 'ambos-extremos',
      statement: r`Calcula los dos límites de $f(x) = ${radFnTex(spec)}$ en los extremos. ${spec.s === null ? 'Escribe valores exactos.' : 'Escribe cada respuesta como entero o fracción simplificada.'}`,
      answer: ans.multi([
        [r`$\lim_{x \to \infty} f(x) =$`, plus.answer],
        [r`$\lim_{x \to -\infty} f(x) =$`, minus.answer],
      ]),
      answerLatex: r`\lim_{x \to \infty} f(x) = ${plus.tex};\quad \lim_{x \to -\infty} f(x) = ${minus.tex}`,
      oracle: [
        { kind: 'limit', f: radFnExpr(spec), at: 'inf', part: 0 },
        { kind: 'limit', f: radFnExpr(spec), at: '-inf', part: 1 },
      ],
      seconds: 130,
      hints: [
        r`Calcula primero el límite con $x \to \infty$. Para $x \to -\infty$ repite el proceso, pero recuerda que ahora $x < 0$ y $\sqrt{x^{2}} = -x$.`,
        r`Los dos resultados tienen el mismo valor absoluto y signos opuestos: la gráfica tiene dos asíntotas horizontales.`,
      ],
      solution: [
        ...radSteps(spec, 1, true).slice(0, 2),
        ...radSteps(spec, -1, false).slice(0, 2),
        step(
          r`La gráfica tiene dos asíntotas horizontales distintas, una a cada lado.`,
          r`y = ${plus.tex} \quad \text{y} \quad y = ${minus.tex}`,
        ),
      ],
    };
  }

  // Racional con diferencia de grados impar: los extremos son infinitos con signos opuestos.
  const m = rng.int(1, level === 2 ? 1 : 2);
  const n = m + (m === 1 && level === 3 && rng.bool(0.4) ? 3 : 1);
  const bm = rng.int(1, 4) * rng.sign();
  const an = rng.intNZ(-6, 6);
  const N = randPoly(rng, n, an, 6);
  const D = randPoly(rng, m, bm, 6);
  const d = n - m;
  const ratio = Frac.of(an, bm);
  const sPlus = ratio.sign();
  const sMinus = ratio.sign() * (d % 2 === 0 ? 1 : -1);
  const dom = fmt.terms([[ratio, xPow(d)]]);

  return {
    variant: 'ambos-extremos',
    statement: r`Describe el comportamiento en los extremos de $f(x) = \dfrac{${N.toLatex()}}{${D.toLatex()}}$. ${FORMAT_NOTE}`,
    answer: ans.multi([
      [r`$\lim_{x \to \infty} f(x) =$`, ans.special(infName(sPlus))],
      [r`$\lim_{x \to -\infty} f(x) =$`, ans.special(infName(sMinus))],
    ]),
    answerLatex: r`\lim_{x \to \infty} f(x) = ${infTex(sPlus)};\quad \lim_{x \to -\infty} f(x) = ${infTex(sMinus)}`,
    oracle: [
      { kind: 'limit', f: `${polyExpr(N)}/${polyExpr(D)}`, at: 'inf', part: 0 },
      { kind: 'limit', f: `${polyExpr(N)}/${polyExpr(D)}`, at: '-inf', part: 1 },
    ],
    seconds: 100,
    hints: [
      r`El grado del numerador es mayor que el del denominador, así que no hay asíntota horizontal: los dos límites son infinitos.`,
      r`Cerca de los extremos $f$ se parece a su término dominante, un múltiplo de $${xPow(d)}$. ¿Qué signo tiene $${xPow(d)}$ cuando $x$ es positivo enorme? ¿Y cuando es negativo enorme?`,
    ],
    solution: [
      step(
        r`El numerador tiene grado $${n}$ y el denominador grado $${m}$. Divide entre $${xPow(m)}$: el denominador tiende a $${fmt.num(bm)}$ y el numerador crece sin límite, así que los dos límites son infinitos.`,
        r`f(x) = \frac{${dividedTex(N, m)}}{${dividedTex(D, m)}} \approx ${dom}`,
        { prompt: r`¿Cuál es el grado del numerador?`, answer: ans.num(n) },
      ),
      step(
        r`Con $x \to \infty$, $x$ es positivo, así que el término dominante $${dom}$ es ${sPlus > 0 ? 'positivo' : 'negativo'} y crece en valor absoluto sin límite.`,
        r`\lim_{x \to \infty} f(x) = ${infTex(sPlus)}`,
      ),
      step(
        d % 2 === 0
          ? r`Con $x \to -\infty$, $x$ es negativo, pero $${xPow(d)}$ es una potencia par y queda positivo: el término dominante $${dom}$ es ${sMinus > 0 ? 'positivo' : 'negativo'}, igual que a la derecha.`
          : r`Con $x \to -\infty$, $x$ es negativo y $${xPow(d)}$ es una potencia impar, así que queda negativo: el término dominante $${dom}$ es ${sMinus > 0 ? 'positivo' : 'negativo'}, con el signo contrario al de la derecha.`,
        r`\lim_{x \to -\infty} f(x) = ${infTex(sMinus)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: diferencia de raíces (conjugado)                               */
/* -------------------------------------------------------------------------- */

function diferenciaRaices(rng: Rng, level: Level): Problem {
  const lvl = level === 1 ? 2 : level;
  let a = 1;
  let b = 2;
  let c = 1;
  for (let i = 0; i < 100; i++) {
    a = lvl === 2 ? 1 : rng.pick([2, 3]);
    b = lvl === 2 ? 2 * rng.intNZ(-4, 4) : rng.intNZ(-9, 9);
    c = rng.int(-5, 5);
    // Evita que el límite sea 0 o ±1 trivial y que el radicando se vuelva negativo para x grande.
    if (Math.abs(b) === 2 * a) continue;
    break;
  }
  const flip = rng.bool(0.4); // a x − √(…)
  const sg = flip ? -1 : 1;
  const rad = Poly.of(a * a, b, c);
  const ax = fmt.coef(a, 'x');
  const radTex = rad.toLatex();
  const value = Frac.of(sg * b, 2 * a);
  const numPoly = Poly.of(sg * b, sg * c);
  const fnTex = flip ? r`${ax} - \sqrt{${radTex}}` : r`\sqrt{${radTex}} - ${ax}`;
  const fnExpr = flip ? `${ex.coef(a, 'x')} - sqrt(${rad.toExpr()})` : `sqrt(${rad.toExpr()}) - ${ex.coef(a, 'x')}`;
  const conj = r`\sqrt{${radTex}} + ${ax}`;
  const first = flip ? r`(${ax} - \sqrt{${radTex}})(${conj})` : r`(\sqrt{${radTex}} - ${ax})(${conj})`;

  return {
    variant: 'diferencia-raices',
    statement: r`Calcula $\lim_{x \to \infty} \left(${fnTex}\right)$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: finiteAnswer(value),
    oracle: { kind: 'limit', f: fnExpr, at: 'inf' },
    seconds: 150,
    hints: [
      r`Sustituir da $\infty - \infty$, que es indeterminado. Multiplica y divide por el conjugado, $${conj}$, para usar $(u - v)(u + v) = u^{2} - v^{2}$.`,
      r`Tras simplificar el numerador queda un polinomio de grado $1$; divide numerador y denominador entre $x$.`,
    ],
    solution: [
      step(
        r`Los dos términos crecen sin límite y se restan: es la forma $\infty - \infty$. Multiplica y divide por el conjugado para convertir la diferencia en un cociente.`,
        r`f(x) = \frac{${first}}{${conj}}`,
      ),
      step(
        r`En el numerador usa $(u - v)(u + v) = u^{2} - v^{2}$: el cuadrado de la raíz es el radicando y el cuadrado de $${ax}$ es $${fmt.coef(a * a, 'x^{2}')}$, así que los términos en $x^{2}$ se cancelan.`,
        r`f(x) = \frac{${numPoly.toLatex()}}{${conj}}`,
        { prompt: r`¿Cuál es el coeficiente de $x$ en el numerador (con signo)?`, answer: ans.num(sg * b) },
      ),
      step(
        r`Divide numerador y denominador entre $x$ (con $x > 0$, $\sqrt{\cdots}/x = \sqrt{\cdots/x^{2}}$) y deja que los términos con $x$ en el denominador tiendan a $0$.`,
        r`f(x) = \frac{${dividedTex(numPoly, 1)}}{\sqrt{${dividedTex(rad, 2)}} + ${fmt.num(a)}} \longrightarrow \frac{${fmt.num(sg * b)}}{\sqrt{${a * a}} + ${fmt.num(a)}}`,
        { prompt: r`¿A qué valor tiende el denominador ya dividido?`, answer: ans.num(2 * a) },
      ),
      step(r`Simplifica: la raíz de $${a * a}$ es $${a}$, así que el denominador es $${2 * a}$.`, r`\lim_{x \to \infty} f(x) = ${chain(r`\frac{${fmt.num(sg * b)}}{${2 * a}}`, fmt.num(value))}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/al-infinito',

  lesson: {
    intro: r`El límite al infinito pregunta qué le pasa a $f(x)$ cuando $x$ se hace enorme, positivo ($x \to \infty$) o negativo ($x \to -\infty$). Si $f(x)$ se acerca a un número $L$, la recta $y = L$ es una **asíntota horizontal**. En una función racional basta comparar los términos de mayor potencia; con radicales hay que cuidar el signo de $x$ al meterlo o sacarlo de la raíz.`,

    visual: {
      text: r`En la primera gráfica, $f(x) = \dfrac{2x^{2} + 1}{x^{2} + 1}$ se pega a la recta \verde{punteada verde} $y = \verde{2}$ tanto a la derecha como a la izquierda: $\lim_{x \to \pm\infty} f(x) = \verde{2}$, el cociente de los coeficientes principales.

La segunda gráfica muestra algo distinto: $g(x) = \dfrac{3x}{\sqrt{x^{2} + 1}}$ tiene \verde{una asíntota en $y = 3$} por la derecha y \rojo{otra en $y = -3$} por la izquierda. La raíz cuadrada siempre es positiva, pero $x$ cambia de signo: por eso los dos lados no coinciden.

La tabla resume qué ocurre al comparar el grado $n$ del numerador con el grado $m$ del denominador.`,
      figures: [
        {
          figure: graph({
            x: [-10, 10],
            y: [-1, 3],
            fns: [{ expr: '(2x^2+1)/(x^2+1)', color: 'azul' }],
            hlines: [{ at: 2, color: 'verde', dashed: true, label: r`y = 2` }],
            alt: `Curva azul simétrica que sube desde uno en el origen y se acerca a la recta horizontal punteada verde y igual a dos, tanto a la derecha como a la izquierda.`,
          }),
          caption: r`Los dos extremos se acercan a \verde{$y = 2$}: $\lim_{x \to \infty} f = \lim_{x \to -\infty} f = 2$.`,
        },
        {
          figure: graph({
            x: [-10, 10],
            y: [-4, 4],
            fns: [{ expr: '3x/sqrt(x^2+1)', color: 'azul' }],
            hlines: [
              { at: 3, color: 'verde', dashed: true, label: r`y = 3` },
              { at: -3, color: 'rojo', dashed: true, label: r`y = -3` },
            ],
            alt: `Curva azul con forma de ese que pasa por el origen. A la derecha se acerca a la recta punteada verde y igual a tres; a la izquierda, a la recta punteada roja y igual a menos tres.`,
          }),
          caption: r`A la derecha tiende a \verde{$3$}; a la izquierda, a \rojo{$-3$}.`,
        },
        {
          figure: table({
            headers: [r`Grados`, r`$\lim_{x \to \pm\infty}$ de numerador entre denominador`],
            rows: [
              [r`$n < m$`, r`$0$ (asíntota $y = 0$)`],
              [r`$n = m$`, r`$\dfrac{a_n}{b_m}$ (asíntota $y = \dfrac{a_n}{b_m}$)`],
              [r`$n > m$`, r`$\infty$ o $-\infty$ (sin asíntota horizontal)`],
            ],
            alt: 'Tabla de tres filas. Si el grado del numerador es menor que el del denominador, el límite es cero. Si son iguales, es el cociente de los coeficientes principales. Si el del numerador es mayor, el límite es infinito.',
          }),
          caption: r`$a_n$ y $b_m$ son los coeficientes de las potencias más altas.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que te alejas caminando por la recta numérica, cada vez más lejos, hacia el infinito, y que miras qué altura tiene la gráfica en cada paso. Si la altura se va acercando a un número, ese número es el límite, y la recta horizontal a esa altura es una asíntota. ' +
        'En una fracción de polinomios, lo que manda son los términos más grandes, porque cuando equis es enorme, los demás casi no pesan. ' +
        'Si el polinomio de arriba es de menor grado que el de abajo, la fracción se hace diminuta y el límite es cero. Si tienen el mismo grado, el límite es el cociente de los coeficientes de los términos más altos. Y si arriba es de mayor grado, la fracción crece sin tope. ' +
        'Con raíces ten cuidado: la raíz cuadrada de equis al cuadrado es el valor absoluto de equis. Si equis va hacia menos infinito, es menos equis, y el signo cambia.',
      mnemonic: 'Los términos más grandes mandan; y la raíz de equis al cuadrado es el valor absoluto.',
      selfTalk: '¿Por qué, al calcular el límite de una fracción de polinomios en el infinito, solo importan los términos de mayor grado? Explícalo con un ejemplo.',
    },

    reading: {
      text: r`**Definición.** Se escribe $\lim_{x \to \infty} f(x) = L$ si $f(x)$ se acerca a $L$ tanto como se quiera tomando $x$ suficientemente grande. Análogamente para $x \to -\infty$. Si alguno de estos límites vale $L$, la recta $y = L$ es una **asíntota horizontal** de la gráfica.

**Resultado base.** Para todo $r > 0$ (con $x^{r}$ definido), $\lim_{x \to \pm\infty} \dfrac{1}{x^{r}} = 0$.

**Procedimiento** para un cociente de expresiones algebraicas:

1. Identifica la mayor potencia de $x$ del denominador (en un radical, $\sqrt{x^{2}}$ cuenta como $|x|$).
2. Divide numerador y denominador entre esa potencia.
3. Aplica $\frac{1}{x^{r}} \to 0$ y las leyes de los límites.

**Funciones racionales.** Si el numerador tiene grado $n$ y coeficiente principal $a_n$, y el denominador grado $m$ y coeficiente principal $b_m$: el límite es $0$ si $n < m$; es $\frac{a_n}{b_m}$ si $n = m$; y es $\infty$ o $-\infty$ si $n > m$ (el signo depende de $\frac{a_n}{b_m}$ y, si $x \to -\infty$, de la paridad de $n - m$).

**Notas.**

- $\sqrt{x^{2}} = |x|$: es $x$ si $x > 0$ y $-x$ si $x < 0$. Con $x \to -\infty$ hay que dividir entre $-\sqrt{x^{2}}$ al meter $x$ en la raíz.
- Las formas $\frac{\infty}{\infty}$ e $\infty - \infty$ son indeterminadas: no valen $1$ ni $0$ por sí solas. La diferencia de raíces se resuelve multiplicando por el conjugado.`,
      terms: [
        { term: 'Asíntota horizontal', def: r`Recta $y = L$ tal que $\lim_{x \to \infty} f(x) = L$ o $\lim_{x \to -\infty} f(x) = L$.` },
        { term: 'Forma indeterminada', def: r`Expresión como $\frac{\infty}{\infty}$ o $\infty - \infty$ cuyo valor no se puede decidir sin transformar la función.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora $f(x) = \dfrac{a x^{2} + 1}{b x^{2} + 3}$. Antes de mover cada deslizador, **predice** a qué recta horizontal se pegará la curva. 1) Pon $a = 2$ y $b = 1$, y luego $b = 2$: ¿cómo cambia la asíntota? 2) Consigue la asíntota $y = 1$ y después $y = \frac{1}{2}$ (con $b = 2$). 3) Pon $a = 0$: ¿qué asíntota queda y por qué (compara los grados)? Revisa en las lecturas que el valor de $f(100)$ ya está cerca de $\frac{a}{b}$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 2 },
          { name: 'b', label: 'b', min: 1, max: 3, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-10, 10],
          y: [-4, 4],
          fns: [{ expr: '(a*x^2+1)/(b*x^2+3)', color: 'azul' }],
          hlines: [{ at: 'a/b', color: 'verde', dashed: true }],
          alt: `Gráfica de a por equis al cuadrado más uno, entre b por equis al cuadrado más tres, con una recta horizontal punteada verde a la altura a entre b, a la que la curva se acerca en los dos extremos.`,
        }),
        readouts: [
          { label: r`Asíntota horizontal $y = \dfrac{a}{b}$`, expr: 'a/b', decimals: 2 },
          { label: r`$f(100)$`, expr: '(a*10000+1)/(b*10000+3)', decimals: 3 },
        ],
        prompt: r`Observa que la curva se acerca a la recta \verde{punteada} por ambos lados, y que la asíntota solo depende de $a$ y $b$, los coeficientes de $x^{2}$.`,
      },
    },

    formulas: [
      r`\lim_{x \to \pm\infty} \frac{1}{x^{r}} = 0 \quad (r > 0)`,
      r`\lim_{x \to \pm\infty} \frac{a_n x^{n} + \cdots}{b_m x^{m} + \cdots} = \frac{a_n}{b_m} \quad (n = m)`,
      r`\sqrt{x^{2}} = |x|`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{x \to -\infty} \dfrac{\sqrt{x^{2} + 1}}{x} = 1$`,
        right: r`$\lim_{x \to -\infty} \dfrac{\sqrt{x^{2} + 1}}{x} = -1$`,
        why: r`Con $x < 0$, $\sqrt{x^{2}} = |x| = -x$, así que el cociente es negativo. Antes de simplificar $\sqrt{x^{2}}$ con $x$, pregúntate si $x$ es positivo o negativo.`,
      },
      {
        wrong: r`$\lim_{x \to \infty} \dfrac{3x + 1}{x + 5} = \dfrac{\infty}{\infty} = 1$`,
        right: r`$\lim_{x \to \infty} \dfrac{3x + 1}{x + 5} = \lim_{x \to \infty} \dfrac{3 + \frac{1}{x}}{1 + \frac{5}{x}} = 3$`,
        why: r`$\frac{\infty}{\infty}$ es una forma indeterminada, no vale $1$. Divide entre la mayor potencia de $x$ del denominador para ver cuál de los dos crece más rápido.`,
      },
      {
        wrong: r`$\lim_{x \to \infty} \left(\sqrt{x^{2} + x} - x\right) = \infty - \infty = 0$`,
        right: r`$\lim_{x \to \infty} \left(\sqrt{x^{2} + x} - x\right) = \dfrac{1}{2}$`,
        why: r`$\infty - \infty$ también es indeterminada. Multiplica por el conjugado $\sqrt{x^{2} + x} + x$ para obtener $\dfrac{x}{\sqrt{x^{2} + x} + x}$ y divide entre $x$.`,
      },
    ],

    realWorld: r`Un modelo de población $P(t) = \dfrac{1000\,t}{t + 10}$ tiende a $1000$ cuando $t \to \infty$: el límite al infinito es la capacidad máxima que predice el modelo, y su asíntota horizontal $y = 1000$ nunca se rebasa.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] = level === 1 ? ['racional', 'radical', 'ambos-extremos'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'radical':
        return radical(rng, level);
      case 'ambos-extremos':
        return ambosExtremos(rng, level);
      case 'diferencia-raices':
        return diferenciaRaices(rng, level);
      default:
        return racional(rng, level);
    }
  },
});
