/**
 * Formas indeterminadas 0·∞, ∞ − ∞, 1^∞, 0⁰ e ∞⁰.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Oracle, Problem, Rng } from '@/core/types';

const VARIANTS = ['producto', 'diferencia', 'potencia', 'reconocer-forma'] as const;
type Variant = (typeof VARIANTS)[number];

type Form = 'prod' | 'dif' | 'uno' | 'cero0' | 'inf0';
const FORMS: Form[] = ['prod', 'dif', 'uno', 'cero0', 'inf0'];
const FORM_OPTIONS = [r`$0 \cdot \infty$`, r`$\infty - \infty$`, r`$1^{\infty}$`, r`$0^{0}$`, r`$\infty^{0}$`];
const formAnswer = (f: Form) => ans.choice(FORM_OPTIONS, FORMS.indexOf(f));

type Value = { kind: 'frac'; v: Frac } | { kind: 'inf'; neg: boolean } | { kind: 'exp'; k: Frac };

interface Spec {
  form: Form;
  /** Expresión dentro del límite (LaTeX). */
  tex: string;
  /** Expresión para el oráculo (sintaxis del motor). */
  exF: string;
  at: number | 'inf';
  atTex: string;
  side?: 'left' | 'right';
  value: Value;
  /** Por qué tiene esa forma. */
  why: string;
  /** Pasos de resolución posteriores al reconocimiento de la forma. */
  steps: Problem['solution'];
  hints: [string, string];
}

/** n/d sin denominadores triviales. */
const over = (n: string, d: number): string => (d === 1 ? n : d === -1 ? (n.startsWith('-') ? n.slice(1) : `-${n}`) : r`\frac{${n}}{${d}}`);
const pw = (e: number): string => (e === 1 ? 'x' : `x^{${e}}`);
const ax = (a: number): string => fmt.coef(a, 'x');
const exAx = (a: number): string => (a === 1 ? 'x' : a === -1 ? '-x' : `${a}x`);
const lim = (s: { atTex: string }, q: string): string => r`\lim_{x \to ${s.atTex}} ${q}`;
const frX = (a: number): string => r`\frac{${a}}{x}`;

/** 1 ± a/x en LaTeX. */
const onePlusFrac = (a: number): string => (a > 0 ? r`1 + \frac{${a}}{x}` : r`1 - \frac{${-a}}{x}`);

/** e^{k} sin exponente 1 explícito. */
const expTex = (k: Frac): string => ((k.n === 1 && k.d === 1) ? 'e' : r`e^{${fmt.num(k)}}`);

function valueTex(v: Value): string {
  if (v.kind === 'inf') return v.neg ? r`-\infty` : r`\infty`;
  if (v.kind === 'frac') return fmt.num(v.v);
  return v.k.isZero() ? '1' : expTex(v.k);
}

function valueAnswer(v: Value) {
  if (v.kind === 'inf') return ans.special(v.neg ? '-inf' : 'inf');
  if (v.kind === 'frac') return v.v.isZero() ? ans.num(0) : v.v.d === 1 ? ans.num(v.v.n) : ans.frac(v.v);
  return v.k.isZero() ? ans.num(1) : ans.exact((v.k.n === 1 && v.k.d === 1) ? 'e' : `e^(${v.k.toExpr()})`);
}

function formStep(s: Spec): Problem['solution'][number] {
  return step(s.why, undefined, { prompt: r`¿Qué forma indeterminada tiene este límite?`, answer: formAnswer(s.form) });
}

/* -------------------------------------------------------------------------- */
/*  0 · ∞                                                                      */
/* -------------------------------------------------------------------------- */

type Maker = (rng: Rng, level: Level) => Spec;

const approach0 = (a: number, g: string): string =>
  r`Cuando $x \to \infty$, $\frac{${a}}{x} \to 0$, así que $${g}\to 0$ mientras que $x \to \infty$: es $0 \cdot \infty$.`;

function prodInf(
  rng: Rng,
  level: Level,
  inner: (a: number) => string, // LaTeX de la función de a/x (p. ej. \sen(a/x))
  innerEx: (a: number) => string,
  numPrime: (a: number) => string,
  quotient: (a: number) => string,
  lastText: string,
  zeroGen: string,
): Spec {
  const a = level === 1 ? rng.pick([2, 3, 4]) : rng.pick([-5, -4, -3, -2, -1, 2, 3, 4, 5]);
  return {
    form: 'prod',
    tex: r`x\,${inner(a)}`,
    exF: `x*${innerEx(a)}`,
    at: 'inf',
    atTex: r`\infty`,
    value: { kind: 'frac', v: Frac.of(a) },
    why: approach0(a, zeroGen.replace('#', String(a))),
    steps: [
      step(r`Escribe el producto como un cociente poniendo $x$ en el denominador como $\frac{1}{x}$. Ahora es de la forma $\frac{0}{0}$.`, r`${lim({ atTex: r`\infty` }, r`x\,${inner(a)}`)} = ${lim({ atTex: r`\infty` }, r`\frac{${inner(a)}}{\frac{1}{x}}`)}`),
      step(
        r`Aplica L’Hôpital: deriva el numerador y el denominador por separado. Recuerda que $\left(\frac{${a}}{x}\right)' = \frac{${-a}}{x^{2}}$ y $\left(\frac{1}{x}\right)' = \frac{-1}{x^{2}}$.`,
        r`\frac{${numPrime(a)}}{\frac{-1}{x^{2}}} = ${quotient(a)}`,
      ),
      step(lastText.replace(/#/g, String(a)), r`${lim({ atTex: r`\infty` }, quotient(a))} = ${a}`),
    ],
    hints: [
      r`Es $0 \cdot \infty$. Reescribe el producto como cociente: pasa $x$ al denominador como $\frac{1}{x}$.`,
      r`Después de reescribirlo es $\frac{0}{0}$: aplica L’Hôpital y simplifica antes de sustituir.`,
    ],
  };
}

const prodSen: Maker = (rng, level) =>
  prodInf(
    rng,
    level,
    (a) => r`\sen\left(\frac{${a}}{x}\right)`,
    (a) => `sin(${a}/x)`,
    (a) => r`\cos\left(\frac{${a}}{x}\right) \cdot \frac{${-a}}{x^{2}}`,
    (a) => r`${fmt.coef(a, r`\cos\left(\frac{${a}}{x}\right)`)}`,
    r`Cuando $x \to \infty$, $\frac{#}{x} \to 0$ y $\cos 0 = 1$: el límite es $#$.`,
    r`\sen\left(\frac{#}{x}\right)`,
  );

const prodExp: Maker = (rng, level) =>
  prodInf(
    rng,
    level,
    (a) => r`\left(e^{${frX(a)}} - 1\right)`,
    (a) => `(e^(${a}/x) - 1)`,
    (a) => r`e^{${frX(a)}} \cdot \frac{${-a}}{x^{2}}`,
    (a) => r`${fmt.coef(a, r`e^{${frX(a)}}`)}`,
    r`Cuando $x \to \infty$, $\frac{#}{x} \to 0$ y $e^{0} = 1$: el límite es $#$.`,
    r`\left(e^{\frac{#}{x}} - 1\right)`,
  );

const prodLn: Maker = (rng, level) =>
  prodInf(
    rng,
    level,
    (a) => r`\ln\left(${onePlusFrac(a)}\right)`,
    (a) => `ln(1 + ${a}/x)`,
    (a) => r`\frac{1}{${onePlusFrac(a)}} \cdot \frac{${-a}}{x^{2}}`,
    (a) => r`\frac{${a}}{${onePlusFrac(a)}}`,
    r`Cuando $x \to \infty$, $\frac{#}{x} \to 0$, así que el denominador tiende a $1$: el límite es $#$.`,
    r`\ln\left(1 + \frac{#}{x}\right)`,
  );

const prodLogPot: Maker = (rng, level) => {
  const n = level === 1 ? 1 : rng.int(1, 3);
  const nTex = pw(n);
  const res = n === 1 ? '-x' : r`-\frac{x^{${n}}}{${n}}`;
  return {
    form: 'prod',
    tex: r`${nTex} \ln x`,
    exF: `x^${n}*ln(x)`,
    at: 0,
    atTex: r`0^{+}`,
    side: 'right',
    value: { kind: 'frac', v: Frac.ZERO },
    why: r`Cuando $x \to 0^{+}$, $${nTex} \to 0$ y $\ln x \to -\infty$: es $0 \cdot \infty$.`,
    steps: [
      step(r`Escribe $${nTex}\ln x = \frac{\ln x}{1 / ${nTex}}$. Ahora es de la forma $\frac{-\infty}{\infty}$.`, r`\lim_{x \to 0^{+}} ${nTex}\ln x = \lim_{x \to 0^{+}} \frac{\ln x}{\frac{1}{${nTex}}}`),
      step(
        r`Aplica L’Hôpital: $(\ln x)' = \frac{1}{x}$ y $\left(\frac{1}{${nTex}}\right)' = -\frac{${n}}{x^{${n + 1}}}$. Divide y simplifica.`,
        r`\frac{\frac{1}{x}}{-\frac{${n}}{x^{${n + 1}}}} = ${res}`,
      ),
      step(r`Cuando $x \to 0^{+}$, $${res}$ tiende a $0$.`, r`\lim_{x \to 0^{+}} \left(${res}\right) = 0`),
    ],
    hints: [
      r`El producto es $0 \cdot \infty$. Pon la potencia de $x$ en el denominador como $\frac{1}{${nTex}}$ para obtener una fracción.`,
      r`Con $\ln x$ en el numerador, derivar lo vuelve $\frac{1}{x}$: la potencia gana y el límite es $0$.`,
    ],
  };
};

const prodPotExp: Maker = (rng, level) => {
  const n = level === 1 ? 1 : rng.int(1, 2);
  const a = level === 1 ? rng.int(1, 2) : rng.int(1, 3);
  const e = r`e^{${ax(a)}}`;
  const nTex = pw(n);
  const steps: Problem['solution'] = [
    step(r`Pasa la exponencial al denominador: $${nTex} e^{-${ax(a)}} = \frac{${nTex}}{${e}}$. Ahora es de la forma $\frac{\infty}{\infty}$.`, r`${lim({ atTex: r`\infty` }, r`${nTex}e^{-${ax(a)}}`)} = ${lim({ atTex: r`\infty` }, r`\frac{${nTex}}{${e}}`)}`),
    n === 1
      ? step(r`Aplica L’Hôpital: $(x)' = 1$ y $(${e})' = ${fmt.coef(a, e)}$.`, r`\lim_{x \to \infty} \frac{1}{${fmt.coef(a, e)}}`)
      : step(r`Aplica L’Hôpital dos veces: primero $\frac{2x}{${fmt.coef(a, e)}}$, que sigue siendo $\frac{\infty}{\infty}$, y luego $\frac{2}{${fmt.coef(a * a, e)}}$.`, r`\lim_{x \to \infty} \frac{x^{2}}{${e}} = \lim_{x \to \infty} \frac{2x}{${fmt.coef(a, e)}} = \lim_{x \to \infty} \frac{2}{${fmt.coef(a * a, e)}}`),
    step(r`El denominador crece sin límite y el numerador es constante: el cociente tiende a $0$.`, r`${lim({ atTex: r`\infty` }, n === 1 ? r`\frac{1}{${fmt.coef(a, e)}}` : r`\frac{2}{${fmt.coef(a * a, e)}}`)} = 0`),
  ];
  return {
    form: 'prod',
    tex: r`${nTex} e^{-${ax(a)}}`,
    exF: `x^${n}*e^(-${exAx(a)})`,
    at: 'inf',
    atTex: r`\infty`,
    value: { kind: 'frac', v: Frac.ZERO },
    why: r`Cuando $x \to \infty$, $${nTex} \to \infty$ y $e^{-${ax(a)}} \to 0$: es $0 \cdot \infty$.`,
    steps,
    hints: [
      r`Es $0 \cdot \infty$. Escribe $e^{-${ax(a)}} = \frac{1}{${e}}$ y forma el cociente $\frac{${nTex}}{${e}}$.`,
      r`Ahora es $\frac{\infty}{\infty}$: deriva numerador y denominador (las veces que haga falta).`,
    ],
  };
};

/* -------------------------------------------------------------------------- */
/*  ∞ − ∞                                                                      */
/* -------------------------------------------------------------------------- */

const difRaiz: Maker = (rng, level) => {
  const a = level === 1 ? rng.int(1, 4) : rng.intNZ(-5, 5);
  const rad = Poly.of(1, a, 0).toLatex('x');
  const sq = r`\sqrt{${rad}}`;
  const half = Frac.of(-a, 2);
  return {
    form: 'dif',
    tex: r`x - ${sq}`,
    exF: `(-(${a})*x)/(x + sqrt(x^2 + (${a})*x))`,
    at: 'inf',
    atTex: r`\infty`,
    value: { kind: 'frac', v: half },
    why: r`Cuando $x \to \infty$, $x \to \infty$ y $${sq} \to \infty$: es $\infty - \infty$.`,
    steps: [
      step(
        r`No hay un cociente que derivar. Multiplica y divide por el **conjugado** $x + ${sq}$ para que la resta se vuelva una diferencia de cuadrados.`,
        r`x - ${sq} = \frac{x^{2} - \left(${rad}\right)}{x + ${sq}} = \frac{${fmt.coef(-a, 'x')}}{x + ${sq}}`,
      ),
      step(
        r`Divide numerador y denominador entre $x$ (con $x > 0$, $\sqrt{x^{2}} = x$ y se puede meter $x$ dentro de la raíz).`,
        r`\frac{${fmt.coef(-a, 'x')}}{x + ${sq}} = \frac{${-a}}{1 + \sqrt{${onePlusFrac(a)}}}`,
      ),
      step(r`Cuando $x \to \infty$, $\frac{${a}}{x} \to 0$, así que la raíz tiende a $1$ y el denominador a $2$.`, r`${lim({ atTex: r`\infty` }, r`\frac{${-a}}{1 + \sqrt{${onePlusFrac(a)}}}`)} = ${a % 2 === 0 ? fmt.num(half) : r`\frac{${-a}}{2}`}`),
    ],
    hints: [
      r`Es $\infty - \infty$. Multiplica y divide por el conjugado $x + ${sq}$.`,
      r`Tras el conjugado queda un cociente: divide arriba y abajo entre $x$ y evalúa.`,
    ],
  };
};

const difExp: Maker = (rng, level) => {
  const a = level === 2 ? rng.int(1, 3) : rng.intNZ(-3, 3);
  const e = r`e^{${ax(a)}}`;
  const value = Frac.of(a, 2);
  const nn = fmt.terms([[1, e], [-1, ''], [-a, 'x']]);
  return {
    form: 'dif',
    tex: a > 0 ? r`\frac{1}{x} - \frac{${a}}{${e} - 1}` : r`\frac{1}{x} + \frac{${-a}}{${e} - 1}`,
    exF: `1/x - (${a})/(e^(${exAx(a)}) - 1)`,
    at: 0,
    atTex: '0',
    value: { kind: 'frac', v: value },
    why: r`Cuando $x \to 0$, $\frac{1}{x}$ y $\frac{${a}}{${e} - 1}$ divergen (el segundo denominador tiende a $0$): es $\infty - \infty$.`,
    steps: [
      step(r`Combina las dos fracciones en una sola con denominador común $x\left(${e} - 1\right)$. Ahora es de la forma $\frac{0}{0}$.`, r`\frac{1}{x} - \frac{${a}}{${e} - 1} = \frac{${nn}}{x\left(${e} - 1\right)}`),
      step(
        r`Aplica L’Hôpital: deriva el numerador y el denominador (en el denominador, con la regla del producto). Sigue siendo $\frac{0}{0}$.`,
        r`\frac{${fmt.terms([[a, e], [-a, '']])}}{${fmt.terms([[1, e], [-1, ''], [a, `x${e}`]])}}`,
      ),
      step(r`Aplica L’Hôpital otra vez.`, r`\frac{${fmt.coef(a * a, e)}}{${fmt.terms([[2 * a, e], [a * a, `x${e}`]])}}`),
      step(r`Sustituye $x = 0$: $e^{0} = 1$ y el término con $x$ desaparece.`, r`\frac{${a * a}}{${2 * a}} = ${fmt.num(value)}`),
    ],
    hints: [
      r`Es $\infty - \infty$. Suma las fracciones con un denominador común para obtener un solo cociente.`,
      r`El cociente es $\frac{0}{0}$: aplica L’Hôpital hasta que el denominador ya no se anule.`,
    ],
  };
};

const difExpPot: Maker = (rng, level) => {
  const n = level === 1 ? 2 : rng.int(2, 4);
  const a = level === 1 ? 1 : rng.int(1, 2);
  const e = r`e^{${ax(a)}}`;
  const fact = [1, 1, 2, 6, 24][n]!;
  const positive = rng.bool();
  const nTex = pw(n);
  const cE = Frac.of(a ** n, fact);
  const coefE = cE.d === 1 ? fmt.coef(cE.n, e) : r`\frac{${fmt.coef(cE.n, e)}}{${cE.d}}`;
  const first = positive ? r`${e} - ${nTex}` : r`${nTex} - ${e}`;
  return {
    form: 'dif',
    tex: first,
    exF: positive ? `e^(${exAx(a)}) - x^${n}` : `x^${n} - e^(${exAx(a)})`,
    at: 'inf',
    atTex: r`\infty`,
    value: { kind: 'inf', neg: !positive },
    why: r`Cuando $x \to \infty$, tanto $${e}$ como $${nTex}$ tienden a $\infty$: es $\infty - \infty$.`,
    steps: [
      step(r`Factoriza la potencia para comparar los dos términos.`, r`${first} = ${positive ? '' : '-'}${nTex}\left(\frac{${e}}{${nTex}} - 1\right)`),
      step(r`Calcula $\lim \frac{${e}}{${nTex}}$, que es $\frac{\infty}{\infty}$: aplica L’Hôpital ${n} veces. Queda una constante positiva por $e^{${ax(a)}}$, que tiende a $\infty$.`, r`\lim_{x \to \infty} \frac{${e}}{${nTex}} = \lim_{x \to \infty} ${coefE} = \infty`),
      step(
        r`El paréntesis tiende a $\infty - 1 = \infty$ y $${nTex}$ también tiende a $\infty$: ${positive ? 'el producto tiende a $\\infty$' : 'con el signo menos, el límite es $-\\infty$'}.`,
        r`${lim({ atTex: r`\infty` }, first)} = ${positive ? r`\infty` : r`-\infty`}`,
      ),
    ],
    hints: [
      r`Es $\infty - \infty$: ¿cuál de los dos términos crece más rápido? Factoriza el $${nTex}$ para compararlos.`,
      r`La exponencial le gana a cualquier potencia: $\frac{${e}}{${nTex}} \to \infty$ (L’Hôpital repetido).`,
    ],
  };
};

/* -------------------------------------------------------------------------- */
/*  1^∞, 0^0, ∞^0                                                              */
/* -------------------------------------------------------------------------- */

/** Estructura común: ln y, cociente, L’Hôpital y regreso con e. */
function powerSteps(s: {
  yTex: string;
  atTex: string;
  lnForm: string; // ln y = …
  quot: string; // cociente
  deriv: string; // tras L'Hôpital
  last: string; // texto de evaluación
  k: Frac;
  extra?: Problem['solution'];
}): Problem['solution'] {
  const L = s as { atTex: string };
  return [
    step(r`Toma logaritmo natural para bajar el exponente: si $y = ${s.yTex}$, entonces $\ln y$ es un producto (o cociente) más fácil de tratar.`, r`\ln y = ${s.lnForm}`),
    step(r`Escríbelo como cociente. Así queda $\frac{0}{0}$ o $\frac{\infty}{\infty}$ y se puede usar L’Hôpital.`, r`\lim \ln y = ${lim(L, s.quot)}`),
    step(r`Aplica L’Hôpital y evalúa.`, r`${lim(L, s.quot)} = ${lim(L, s.deriv)} = ${fmt.num(s.k)}`, {
      prompt: r`Si $y$ es la expresión del límite, ¿cuánto vale $\lim \ln y$?`,
      answer: s.k.isZero() ? ans.num(0) : s.k.d === 1 ? ans.num(s.k.n) : ans.frac(s.k),
    }),
    step(
      r`Como $\ln y \to ${fmt.num(s.k)}$, entonces $y = e^{\ln y} \to ${expTex(s.k)}$ (¡no te quedes en el logaritmo!).`,
      r`\lim y = ${expTex(s.k)}${s.k.isZero() ? ' = 1' : ''}`,
    ),
    ...(s.extra ?? []),
  ];
}

const powUno1: Maker = (rng, level) => {
  const a = level === 1 ? rng.int(1, 3) : rng.intNZ(-4, 4);
  const b = level === 1 ? rng.int(1, 3) : rng.intNZ(-3, 3);
  const k = Frac.of(a * b);
  const base = onePlusFrac(a);
  const expo = fmt.coef(b, 'x');
  return {
    form: 'uno',
    tex: r`\left(${base}\right)^{${expo}}`,
    exF: `(1 + (${a})/x)^((${b})*x)`,
    at: 'inf',
    atTex: r`\infty`,
    value: { kind: 'exp', k },
    why: r`Cuando $x \to \infty$, la base $${base}$ tiende a $1$ y el exponente $${expo}$ tiende a ${b > 0 ? r`$\infty$` : r`$-\infty$`}: es $1^{\infty}$.`,
    steps: powerSteps({
      yTex: r`\left(${base}\right)^{${expo}}`,
      atTex: r`\infty`,
      lnForm: r`${expo}\,\ln\left(${base}\right)`,
      quot: r`${b === 1 ? '' : b === -1 ? '-' : b}\frac{\ln\left(${base}\right)}{\frac{1}{x}}`,
      deriv: b === 1 ? r`\frac{${a}}{${base}}` : b === -1 ? r`-\frac{${a}}{${base}}` : r`${b}\cdot\frac{${a}}{${base}}`,
      k,
      last: '',
    }),
    hints: [
      r`Es $1^{\infty}$. Llama $y$ a la expresión y calcula primero el límite de $\ln y = ${expo}\ln\left(${base}\right)$.`,
      r`Escribe $\ln y$ como cociente con $\frac{1}{x}$ en el denominador y aplica L’Hôpital; al final regresa con $e$.`,
    ],
  };
};

const powUno2: Maker = (rng, level) => {
  const a = level === 1 ? rng.int(1, 3) : rng.intNZ(-4, 4);
  const b = level === 1 ? rng.int(1, 3) : rng.intNZ(-3, 3);
  const k = Frac.of(a * b);
  const base = fmt.terms([[1, ''], [a, 'x']]);
  return {
    form: 'uno',
    tex: r`\left(${base}\right)^{\frac{${b}}{x}}`,
    exF: `(1 + (${a})*x)^((${b})/x)`,
    at: 0,
    atTex: '0',
    value: { kind: 'exp', k },
    why: r`Cuando $x \to 0$, la base $${base}$ tiende a $1$ y el exponente $\frac{${b}}{x}$ diverge: es $1^{\infty}$.`,
    steps: powerSteps({
      yTex: r`\left(${base}\right)^{\frac{${b}}{x}}`,
      atTex: '0',
      lnForm: r`\frac{${b}}{x}\ln\left(${base}\right)`,
      quot: r`\frac{${fmt.coef(b, r`\ln\left(${base}\right)`)}}{x}`,
      deriv: b === 1 ? r`\frac{${a}}{${base}}` : b === -1 ? r`-\frac{${a}}{${base}}` : r`${b}\cdot\frac{${a}}{${base}}`,
      k,
      last: '',
    }),
    hints: [
      r`Es $1^{\infty}$. Calcula primero el límite de $\ln y = \frac{${b}}{x}\ln\left(${base}\right)$.`,
      r`Ese $\ln y$ es $\frac{0}{0}$ en $x = 0$: aplica L’Hôpital y luego regresa con $e$.`,
    ],
  };
};

const powCos: Maker = (rng) => {
  const a = rng.int(1, 3);
  const k = Frac.of(-a * a, 2);
  const c = r`\cos(${ax(a)})`;
  return {
    form: 'uno',
    tex: r`\left(${c}\right)^{\frac{1}{x^{2}}}`,
    exF: `cos(${exAx(a)})^(1/x^2)`,
    at: 0,
    atTex: '0',
    value: { kind: 'exp', k },
    why: r`Cuando $x \to 0$, $${c} \to 1$ y el exponente $\frac{1}{x^{2}} \to \infty$: es $1^{\infty}$.`,
    steps: [
      step(r`Toma logaritmo natural: si $y = \left(${c}\right)^{1/x^{2}}$, entonces $\ln y$ es un cociente con forma $\frac{0}{0}$.`, r`\ln y = \frac{\ln\left(${c}\right)}{x^{2}}`),
      step(r`Aplica L’Hôpital: $\left(\ln ${c}\right)' = ${fmt.coef(-a, r`\tan(${ax(a)})`)}$. Sigue siendo $\frac{0}{0}$.`, r`\lim_{x \to 0} \frac{\ln\left(${c}\right)}{x^{2}} = \lim_{x \to 0} \frac{${fmt.coef(-a, r`\tan(${ax(a)})`)}}{2x}`),
      step(r`Aplica L’Hôpital otra vez: $(\tan(${ax(a)}))' = ${fmt.coef(a, r`\sec^{2}(${ax(a)})`)}$, y $\sec 0 = 1$.`, r`\lim_{x \to 0} \frac{${fmt.coef(-a * a, r`\sec^{2}(${ax(a)})`)}}{2} = ${fmt.num(k)}`, {
        prompt: r`Si $y$ es la expresión del límite, ¿cuánto vale $\lim \ln y$?`,
        answer: ans.frac(k),
      }),
      step(r`Como $\ln y \to ${fmt.num(k)}$, el límite pedido es $${expTex(k)}$.`, r`\lim y = ${expTex(k)}`),
    ],
    hints: [
      r`Es $1^{\infty}$. Toma $\ln y = \frac{\ln(${c})}{x^{2}}$, que es $\frac{0}{0}$.`,
      r`Necesitas L’Hôpital dos veces. Al final regresa con $e$ elevado al resultado.`,
    ],
  };
};

const powExpMix: Maker = (rng, level) => {
  let a = 1;
  let b = 1;
  for (let i = 0; i < 100; i++) {
    a = rng.intNZ(-3, 3);
    b = rng.intNZ(-3, 3);
    if (a + b !== 0 && (level !== 2 || (a > 0 && b > 0))) break;
  }
  const k = Frac.of(a + b);
  const e = r`e^{${ax(a)}}`;
  const base = fmt.terms([[1, e], [b, 'x']]);
  return {
    form: 'uno',
    tex: r`\left(${base}\right)^{\frac{1}{x}}`,
    exF: `(e^(${exAx(a)}) + (${b})*x)^(1/x)`,
    at: 0,
    atTex: '0',
    value: { kind: 'exp', k },
    why: r`Cuando $x \to 0$, la base $${base}$ tiende a $e^{0} + 0 = 1$ y el exponente $\frac{1}{x}$ diverge: es $1^{\infty}$.`,
    steps: [
      step(r`Toma logaritmo natural: $\ln y = \frac{\ln\left(${base}\right)}{x}$, de la forma $\frac{0}{0}$.`, r`\ln y = \frac{\ln\left(${base}\right)}{x}`),
      step(r`Aplica L’Hôpital: la derivada de $\ln\left(${base}\right)$ es el cociente $\frac{${fmt.terms([[a, e], [b, '']])}}{${base}}$.`, r`\lim_{x \to 0} \frac{${fmt.terms([[a, e], [b, '']])}}{${base}}`),
      step(r`Sustituye $x = 0$: el numerador vale $${a} + ${fmt.paren(b)} = ${a + b}$ y el denominador $1$.`, r`\lim \ln y = ${a + b}`, { prompt: r`Si $y$ es la expresión del límite, ¿cuánto vale $\lim \ln y$?`, answer: ans.num(a + b) }),
      step(r`Regresa con $e$: $y = e^{\ln y}$.`, r`\lim y = ${expTex(k)}`),
    ],
    hints: [
      r`Es $1^{\infty}$. Toma $\ln y = \frac{\ln(${base})}{x}$, de la forma $\frac{0}{0}$.`,
      r`Al derivar el logaritmo queda "derivada de adentro entre lo de adentro". Sustituye $x = 0$ y regresa con $e$.`,
    ],
  };
};

const powXx: Maker = (rng, level) => {
  const a = level === 1 ? rng.int(1, 3) : rng.int(1, 5);
  const expo = fmt.coef(a, 'x');
  return {
    form: 'cero0',
    tex: r`x^{${expo}}`,
    exF: `x^(${exAx(a)})`,
    at: 0,
    atTex: r`0^{+}`,
    side: 'right',
    value: { kind: 'exp', k: Frac.ZERO },
    why: r`Cuando $x \to 0^{+}$, la base $x \to 0$ y el exponente $${expo} \to 0$: es $0^{0}$.`,
    steps: [
      step(r`Toma logaritmo natural: si $y = x^{${expo}}$, entonces $\ln y = ${expo}\ln x$, de la forma $0 \cdot (-\infty)$.`, r`\ln y = ${a === 1 ? '' : a}\,x\ln x`),
      step(r`Escríbelo como cociente, $\frac{\ln x}{1/x}$, que es $\frac{-\infty}{\infty}$, y aplica L’Hôpital: $\frac{1/x}{-1/x^{2}} = -x$.`, r`\lim_{x \to 0^{+}} \ln y = ${a === 1 ? '' : a}\lim_{x \to 0^{+}} \frac{\ln x}{\frac{1}{x}} = ${a === 1 ? '' : a}\lim_{x \to 0^{+}} (-x) = 0`, {
        prompt: r`Si $y$ es la expresión del límite, ¿cuánto vale $\lim \ln y$?`,
        answer: ans.num(0),
      }),
      step(r`Como $\ln y \to 0$, entonces $y = e^{\ln y} \to e^{0} = 1$.`, r`\lim_{x \to 0^{+}} x^{${expo}} = 1`),
    ],
    hints: [
      r`Es $0^{0}$. Toma logaritmo: $\ln y = ${expo}\ln x$.`,
      r`Escribe $x\ln x$ como $\frac{\ln x}{1/x}$ y aplica L’Hôpital; el resultado es $0$ y $e^{0} = 1$.`,
    ],
  };
};

const powInf0: Maker = (rng, level) => {
  const a = level === 1 ? rng.int(1, 3) : rng.int(1, 5);
  const expo = r`\frac{${a}}{x}`;
  return {
    form: 'inf0',
    tex: r`x^{${expo}}`,
    exF: `x^(${a}/x)`,
    at: 'inf',
    atTex: r`\infty`,
    value: { kind: 'exp', k: Frac.ZERO },
    why: r`Cuando $x \to \infty$, la base $x \to \infty$ y el exponente $\frac{${a}}{x} \to 0$: es $\infty^{0}$.`,
    steps: [
      step(r`Toma logaritmo natural: si $y = x^{${expo}}$, entonces $\ln y = \frac{${fmt.coef(a, r`\ln x`)}}{x}$, de la forma $\frac{\infty}{\infty}$.`, r`\ln y = \frac{${fmt.coef(a, r`\ln x`)}}{x}`),
      step(r`Aplica L’Hôpital: la derivada de $${fmt.coef(a, r`\ln x`)}$ es $\frac{${a}}{x}$ y la de $x$ es $1$.`, r`\lim_{x \to \infty} \frac{${fmt.coef(a, r`\ln x`)}}{x} = \lim_{x \to \infty} \frac{${a}}{x} = 0`, { prompt: r`Si $y$ es la expresión del límite, ¿cuánto vale $\lim \ln y$?`, answer: ans.num(0) }),
      step(r`Como $\ln y \to 0$, entonces $y = e^{\ln y} \to e^{0} = 1$.`, r`\lim_{x \to \infty} x^{${expo}} = 1`),
    ],
    hints: [
      r`Es $\infty^{0}$. Toma logaritmo natural: $\ln y = \frac{${fmt.coef(a, r`\ln x`)}}{x}$.`,
      r`Ese cociente es $\frac{\infty}{\infty}$: L’Hôpital da $\frac{${a}}{x} \to 0$; luego $e^{0} = 1$.`,
    ],
  };
};

/* -------------------------------------------------------------------------- */
/*  Selección por nivel                                                        */
/* -------------------------------------------------------------------------- */

const PROD: Record<Level, Maker[]> = {
  1: [prodLogPot, prodPotExp, prodSen],
  2: [prodSen, prodExp, prodLn, prodLogPot, prodPotExp],
  3: [prodExp, prodLn, prodLogPot, prodPotExp, prodSen],
};
const DIF: Record<Level, Maker[]> = {
  1: [difRaiz, difExpPot],
  2: [difRaiz, difExpPot, difExp],
  3: [difRaiz, difExp, difExpPot],
};
const POT: Record<Level, Maker[]> = {
  1: [powUno1, powUno2, powXx, powInf0],
  2: [powUno1, powUno2, powExpMix, powXx, powInf0],
  3: [powUno1, powUno2, powCos, powExpMix, powXx, powInf0],
};

function limitOracle(s: Spec, part?: number): Oracle {
  const o: Oracle = { kind: 'limit', f: s.exF, at: s.at, ...(s.side ? { side: s.side } : {}) };
  return part === undefined ? o : { ...o, part };
}

function tail(v: Value): string {
  if (v.kind === 'frac') return v.v.isZero() || v.v.d === 1 ? 'Escribe el valor como entero o fracción.' : 'Escribe el valor como fracción simplificada.';
  if (v.kind === 'inf') return 'Si el límite es infinito, escribe inf o -inf.';
  return v.k.isZero() ? 'Escribe el valor exacto.' : 'Escribe el valor exacto, por ejemplo e^(3) o e^(-1/2).';
}

function trapsFor(s: Spec): Problem['traps'] {
  if (s.value.kind !== 'exp' || s.value.k.isZero()) return undefined;
  return [
    {
      answer: s.value.k.toExpr(),
      message: r`Ese es el límite de $\ln y$, no el de $y$. Falta regresar con la exponencial: $y = e^{\ln y}$.`,
    },
  ];
}

function seconds(s: Spec, level: Level): number {
  return 60 + s.steps.length * 25 + (level - 1) * 15;
}

function build(s: Spec, variant: string, level: Level): Problem {
  return {
    variant,
    statement: r`Calcula $${lim(s, s.tex)}$. ${tail(s.value)}`,
    answer: valueAnswer(s.value),
    oracle: limitOracle(s),
    seconds: seconds(s, level),
    hints: s.hints,
    solution: [formStep(s), ...s.steps],
    traps: trapsFor(s),
  };
}

function reconocer(rng: Rng, level: Level): Problem {
  const pool = [...PROD[level], ...DIF[level], ...POT[level]];
  const s = rng.pick(pool)(rng, level);
  return {
    variant: 'reconocer-forma',
    statement: r`Considera $${lim(s, s.tex)}$. Indica su forma indeterminada y calcula su valor. ${tail(s.value)}`,
    answer: ans.multi([
      [r`Forma`, formAnswer(s.form)],
      [r`Valor del límite`, valueAnswer(s.value)],
    ]),
    oracle: limitOracle(s, 1),
    seconds: seconds(s, level) + 20,
    hints: [r`Mira qué hacen la base y el exponente (o cada término) cuando $x$ tiende al valor dado.`, ...s.hints.slice(0, 1)] as string[],
    solution: [formStep(s), ...s.steps],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/formas-indeterminadas',

  lesson: {
    intro: r`L’Hôpital resuelve $\frac{0}{0}$ y $\frac{\infty}{\infty}$. Pero hay otras formas indeterminadas: $0\cdot\infty$, $\infty-\infty$, $1^{\infty}$, $0^{0}$ e $\infty^{0}$. La estrategia es siempre la misma: **transformarlas** (con un cociente, una resta de fracciones, un conjugado o un logaritmo) hasta obtener $\frac{0}{0}$ o $\frac{\infty}{\infty}$.`,

    visual: {
      text: r`Un producto como \azul{$x$}$\cdot$\naranja{$\sen\left(\frac{2}{x}\right)$} es $\infty\cdot 0$ cuando $x \to \infty$: no se sabe quién gana. La gráfica muestra que la curva \verde{verde} se acerca a la recta \rojo{$y = 2$}.

$$\lim_{x\to\infty} \azul{x}\,\naranja{\sen\left(\tfrac{2}{x}\right)} = \lim_{x\to\infty}\frac{\naranja{\sen(2/x)}}{\azul{1/x}} \;\overset{L'H}{=}\; \lim_{x\to\infty} 2\cos\left(\tfrac{2}{x}\right) = \rojo{2}$$

En la segunda figura, $\left(1 + \frac{1}{x}\right)^{x}$ es $1^{\infty}$: la base se acerca a $1$ pero el exponente crece. Sube hacia el número \rojo{$e$}. Con logaritmos: $\ln y = x\ln\left(1+\frac{1}{x}\right) \to 1$, y entonces $y \to e$.`,
      figures: [
        {
          figure: graph({
            x: [0.2, 30],
            y: [-0.5, 3],
            fns: [{ expr: 'x*sin(2/x)', color: 'verde', label: r`x\,\sen\left(\frac{2}{x}\right)` }],
            hlines: [{ at: 2, color: 'rojo', dashed: true, label: r`y = 2` }],
            alt: 'Curva verde de x por seno de dos entre x que crece desde cero y se acerca por debajo a la recta horizontal punteada y igual a dos.',
          }),
          caption: r`\verde{$x\,\sen(2/x)$} se acerca a \rojo{$2$} cuando $x \to \infty$.`,
        },
        {
          figure: graph({
            x: [0.2, 30],
            y: [1, 3.2],
            fns: [{ expr: '(1 + 1/x)^x', color: 'azul', label: r`\left(1+\frac{1}{x}\right)^{x}` }],
            hlines: [{ at: 2.718281828, color: 'rojo', dashed: true, label: 'y = e' }],
            alt: 'Curva azul de uno más uno entre x elevado a x que crece y se acerca por debajo a la recta punteada y igual a e, aproximadamente dos punto siete.',
          }),
          caption: r`\azul{$\left(1+\frac{1}{x}\right)^{x}$} sube hacia \rojo{$e \approx 2.718$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Ya sabes que cuando un límite da cero entre cero o infinito entre infinito, puedes usar la regla de L’Hôpital. Pero existen otras formas dudosas: cero por infinito, infinito menos infinito, uno elevado a infinito, cero elevado a cero e infinito elevado a cero. ' +
        'La idea es convertirlas en una de las dos formas que ya sabes manejar. ' +
        'Si tienes un producto de cero por infinito, pasa uno de los factores al denominador como su inverso. Así obtienes un cociente. ' +
        'Si tienes una resta de infinitos, junta todo en una sola fracción con un denominador común, o multiplica por el conjugado cuando haya raíces. ' +
        'Y si tienes una potencia con forma uno elevado a infinito, cero elevado a cero o infinito elevado a cero, usa logaritmos. Llama y a la expresión, toma logaritmo natural para bajar el exponente, calcula ese límite con L’Hôpital, y al final regresa con la exponencial. ' +
        'Este último paso es el que más se olvida: si el logaritmo tiende a un número, la respuesta no es ese número, sino e elevado a ese número.',
      mnemonic: 'Producto, resta, potencia: cociente, fracción común, logaritmo. Y si usaste logaritmo, regresa con e.',
      selfTalk: 'Dime con tus palabras: ¿qué transformación aplicas a un producto, a una resta y a una potencia indeterminada, y por qué al final hay que elevar e?',
    },

    reading: {
      text: r`Las formas $0\cdot\infty$, $\infty-\infty$, $1^{\infty}$, $0^{0}$ e $\infty^{0}$ **no tienen valor por sí solas**. Se resuelven transformándolas.

**Producto $0\cdot\infty$.** Si $f \to 0$ y $g \to \infty$, escribe
$$f\,g = \frac{f}{1/g} \quad (\tfrac{0}{0}) \qquad \text{o} \qquad f\,g = \frac{g}{1/f} \quad (\tfrac{\infty}{\infty}),$$
y aplica L’Hôpital.

**Diferencia $\infty-\infty$.** Combina en una sola fracción (denominador común), factoriza el término dominante o multiplica por el conjugado cuando hay raíces; luego se obtiene $\frac{0}{0}$ o $\frac{\infty}{\infty}$.

**Potencias $1^{\infty}$, $0^{0}$, $\infty^{0}$.** Sea $y = f(x)^{g(x)}$. Entonces $\ln y = g(x)\ln f(x)$, que es de la forma $0\cdot\infty$. Si $\lim \ln y = L$ (finito), entonces
$$\lim y = e^{L}.$$
Si $\lim \ln y = \infty$, entonces $\lim y = \infty$; si $\lim \ln y = -\infty$, entonces $\lim y = 0$.

**Límites que conviene recordar.** $\left(1+\frac{a}{x}\right)^{bx} \to e^{ab}$ cuando $x\to\infty$, y, si $n > 0$, $x^{n}\ln x \to 0$ cuando $x \to 0^{+}$.`,
      terms: [
        { term: 'Forma indeterminada', def: r`Expresión cuyo límite no se decide sólo por el comportamiento de sus partes: $0\cdot\infty$, $\infty-\infty$, $1^{\infty}$, $0^{0}$, $\infty^{0}$ (además de $\frac{0}{0}$ y $\frac{\infty}{\infty}$).` },
        { term: 'Logaritmo natural de la expresión', def: r`Para $y = f^{g}$, $\ln y = g\ln f$ convierte la potencia en un producto; al final se regresa con $y = e^{\ln y}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Observa $\left(1+\frac{a}{x}\right)^{bx}$ (curva azul) y la recta \rojo{$y = e^{ab}$}. Mueve $a$ y $b$. Antes de cada cambio, **predice** a qué altura se estabiliza la curva y comprueba con la recta punteada. Prueba $a = 1$, $b = 1$ (da $e$) y luego $a = 2$, $b = 1$. ¿Qué pasa si $b = -1$? ¿Qué relación notas entre $a$, $b$ y la altura?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 3, step: 1, value: 1 },
          { name: 'b', label: 'b', min: -1, max: 1, step: 2, value: 1 },
        ],
        graph: graph({
          x: [4, 40],
          y: [0, 22],
          fns: [{ expr: '(1 + a/x)^(b*x)', color: 'azul', label: r`\left(1+\frac{a}{x}\right)^{bx}` }],
          hlines: [{ at: 'e^(a*b)', color: 'rojo', dashed: true, label: r`y = e^{ab}` }],
          alt: 'Curva azul de uno más a entre x elevado a b por x, que se aproxima a una recta horizontal punteada roja a la altura e elevado a a por b.',
        }),
        readouts: [
          { label: r`Exponente $ab$`, expr: 'a*b', decimals: 0 },
          { label: r`Límite $e^{ab}$`, expr: 'e^(a*b)', decimals: 3 },
          { label: r`Valor de la curva en $x = 40$`, expr: '(1 + a/40)^(b*40)', decimals: 3 },
        ],
        prompt: r`La curva se acerca a la recta punteada: el límite es $e^{ab}$.`,
      },
    },

    formulas: [
      r`f\,g = \dfrac{f}{1/g} \quad (0\cdot\infty \to \tfrac{0}{0})`,
      r`y = f^{g} \;\Rightarrow\; \ln y = g\ln f, \qquad \lim y = e^{\lim \ln y}`,
      r`\lim_{x\to\infty}\left(1+\frac{a}{x}\right)^{bx} = e^{ab}`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{x\to\infty}\left(1+\frac{1}{x}\right)^{x} = 1^{\infty} = 1$`,
        right: r`$\lim_{x\to\infty}\left(1+\frac{1}{x}\right)^{x} = e$`,
        why: r`$1^{\infty}$ es indeterminada: la base se acerca a $1$ pero el exponente crece, y los dos efectos compiten. Con logaritmos: $\ln y \to 1$ y $y \to e$.`,
      },
      {
        wrong: r`«$\ln y \to 3$, así que el límite es $3$»`,
        right: r`$\ln y \to 3$, así que $y \to e^{3}$`,
        why: r`Calculaste el límite del logaritmo, no el de $y$. Hay que regresar con la exponencial: $y = e^{\ln y}$.`,
      },
      {
        wrong: r`$\lim_{x\to\infty}\left(x - \sqrt{x^{2}+4x}\right) = \infty - \infty = 0$`,
        right: r`$\lim_{x\to\infty}\left(x - \sqrt{x^{2}+4x}\right) = -2$`,
        why: r`$\infty - \infty$ no es $0$: depende de qué tan parecidos sean los dos términos. Se transforma (aquí, con el conjugado) y se evalúa.`,
      },
    ],

    realWorld: r`La fórmula del interés compuesto continuo viene de $\left(1+\frac{r}{n}\right)^{nt} \to e^{rt}$ cuando $n \to \infty$, una forma $1^{\infty}$. Así surge el número $e$ en finanzas y en crecimiento de poblaciones.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'diferencia':
        return build(rng.pick(DIF[level])(rng, level), 'diferencia', level);
      case 'potencia':
        return build(rng.pick(POT[level])(rng, level), 'potencia', level);
      case 'reconocer-forma':
        return reconocer(rng, level);
      default:
        return build(rng.pick(PROD[level])(rng, level), 'producto', level);
    }
  },
});
