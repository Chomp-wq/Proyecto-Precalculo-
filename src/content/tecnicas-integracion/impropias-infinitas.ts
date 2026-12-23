/**
 * Integrales impropias en intervalos infinitos (tipo 1): se definen con un límite,
 * se calculan con una antiderivada y se decide si convergen o divergen.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';

const VARIANTS = ['potencia', 'exponencial-partes', 'racional', 'doble-infinito'] as const;
type Variant = (typeof VARIANTS)[number];

const NOTE = 'Si converge, escribe su valor exacto. Si diverge, escribe inf (o -inf); si no existe, escribe dne.';

interface Inst {
  /** Integrando en LaTeX. */
  fTex: string;
  /** Integrando en sintaxis del motor. */
  fEx: string;
  /** Extremos en LaTeX y para el oráculo. */
  loTex: string;
  hiTex: string;
  lo: number | string;
  hi: number | string;
  answer: SimpleAnswer;
  answerLatex: string;
  steps: SolutionStep[];
  hints: string[];
  /** Oráculo alternativo (misma integral tras un cambio de variable) cuando la cola decae muy despacio. */
  oF?: string;
  oLo?: number | string;
  seconds: number;
}

const limitUp = (loTex: string): SolutionStep =>
  step(
    r`Una integral impropia con un extremo infinito se define con un límite: cambia $\infty$ por $t$ y haz $t \to \infty$.`,
    r`\int_{${loTex}}^{\infty} f(x)\,\dd x = \lim_{t\to\infty}\int_{${loTex}}^{t} f(x)\,\dd x`,
  );

/** Quita coeficientes 1, denominadores 1 y exponentes 1 explícitos que deja una plantilla genérica. */
function tidy(s: string): string {
  return s
    .replace(/\\frac\{([^{}]*)\}\{1\}/g, '$1')
    .replace(/([A-Za-z])\^\{1\}(?!\d)/g, '$1')
    .replace(/(?<![\d.])1(?=[a-zA-Z])/g, '');
}

const tidyStep = (s: SolutionStep): SolutionStep => ({
  ...s,
  text: tidy(s.text),
  math: s.math === undefined ? undefined : tidy(s.math),
  ask: s.ask === undefined ? undefined : { ...s.ask, prompt: tidy(s.ask.prompt) },
});

const cf = (c: number): string => (c === 1 ? '' : r`\frac{1}{${c}}`);
const cfd = (c: number): string => (c === 1 ? '' : r`\frac{1}{${c}}\cdot`);
const frx = (v: string, c: number): string => (c === 1 ? ` ${v}` : r`\frac{${v}}{${c}}`);

function finish(variant: Variant, raw: Inst): Problem {
  const i: Inst = { ...raw, steps: raw.steps.map(tidyStep), hints: raw.hints.map(tidy) };
  return {
    variant,
    statement: r`Evalúa la integral impropia, o indica que diverge.

$$\int_{${i.loTex}}^{${i.hiTex}} ${i.fTex}\,\dd x$$

${NOTE}`,
    answer: i.answer,
    oracle: { kind: 'integral', f: i.oF ?? i.fEx, a: i.oLo ?? i.lo, b: i.hi },
    solution: i.steps,
    hints: i.hints,
    seconds: i.seconds,
    answerLatex: i.answerLatex,
  };
}

/* -------------------------------------------------------------------------- */
/*  Potencias: ∫ 1/x^p                                                         */
/* -------------------------------------------------------------------------- */

function powTex(m: number, k: number): string {
  if (k === 1) return m === 1 ? r`\frac{1}{x}` : r`\frac{1}{x^{${m}}}`;
  const root = k === 2 ? r`\sqrt{` : r`\sqrt[${k}]{`;
  return m === 1 ? r`\frac{1}{${root}x}}` : r`\frac{1}{${root}x^{${m}}}}`;
}

function potencia(rng: Rng, level: Level): Problem {
  let m: number;
  let k: number;
  let s: number;
  const diverges = rng.bool(level === 1 ? 0.35 : 0.4);
  if (level === 1) {
    k = 1;
    m = diverges ? 1 : rng.pick([2, 3]);
    s = diverges ? 1 : rng.pick([1, 1, 2]);
  } else if (level === 2) {
    if (rng.bool(0.5)) {
      k = 1;
      m = diverges ? 1 : rng.pick([2, 3, 4, 5]);
      s = rng.pick([1, 2, 3, 4, 5]);
    } else {
      k = 2;
      m = diverges ? 1 : 3;
      s = rng.pick([2, 3]);
    }
  } else {
    k = rng.pick([2, 3]);
    if (diverges) m = rng.pick(k === 2 ? [1] : [1, 2]);
    else m = k === 2 ? rng.pick([3, 5]) : rng.pick([4, 5]);
    s = rng.pick([2, 3]);
  }
  const a = s ** k;
  const p = Frac.of(m, k);
  const e1 = Frac.of(k - m, k); // 1 − p
  const conv = m > k;
  const fTex = powTex(m, k);
  const fEx = `x^(-${m}/${k})`;
  const expTex = fmt.num(e1);
  const Ftex = e1.d === 1 ? r`\frac{x^{${expTex}}}{${expTex}}` : r`\frac{x^{${expTex}}}{${expTex}}`;
  const steps: SolutionStep[] = [
    limitUp(String(a)),
    step(
      r`Escribe el integrando como potencia, $x^{-p}$ con $p = ${fmt.num(p)}$, e intégrala con la regla de la potencia ($p \ne 1$)${m === k ? r` o, si $p = 1$, con $\ln$` : ''}.`,
      m === k
        ? r`\int \frac{1}{x}\,\dd x = \ln|x|`
        : r`\int x^{-${fmt.num(p)}}\,\dd x = ${Ftex}`,
      m === k ? undefined : { prompt: r`Si escribes el integrando como $x^{-p}$, ¿cuánto vale el exponente $1 - p$ de la antiderivada?`, answer: ans.frac(e1) },
    ),
  ];
  let answer: SimpleAnswer;
  let latex: string;
  if (m === k) {
    steps.push(
      step(
        r`Evalúa entre $${a}$ y $t$.`,
        r`\lim_{t\to\infty}\Big[\ln t - \ln ${a}\Big]`,
      ),
      step(
        r`Cuando $t \to \infty$, $\ln t \to \infty$: el límite no es finito y la integral **diverge**.`,
        r`\int_{${a}}^{\infty} ${fTex}\,\dd x = \infty`,
        { prompt: r`¿La integral converge? Escribe el valor si converge, o inf si diverge.`, answer: ans.special('inf') },
      ),
    );
    answer = ans.special('inf');
    latex = r`\infty`;
  } else if (!conv) {
    steps.push(
      step(
        r`Evalúa entre $${a}$ y $t$. Como $1 - p = ${expTex} > 0$, la potencia de $t$ crece sin cota.`,
        r`\lim_{t\to\infty}\left[\frac{t^{${expTex}}}{${expTex}} - \frac{${a}^{${expTex}}}{${expTex}}\right]`,
      ),
      step(
        r`Con exponente positivo, $t^{${expTex}} \to \infty$: la integral **diverge**. Con $p \le 1$ la integral de $\frac{1}{x^{p}}$ siempre diverge.`,
        r`\int_{${a}}^{\infty} ${fTex}\,\dd x = \infty`,
        { prompt: r`¿Cuál es el signo del exponente $1 - p$? Escribe 1 si es positivo y -1 si es negativo.`, answer: ans.num(1) },
      ),
    );
    answer = ans.special('inf');
    latex = r`\infty`;
  } else {
    const value = Frac.of(k, (m - k) * s ** (m - k));
    const aPow = Frac.of(1, s ** (m - k));
    steps.push(
      step(
        r`Evalúa entre $${a}$ y $t$. Como $1 - p = ${expTex} < 0$, el término en $t$ tiende a $0$.`,
        r`\lim_{t\to\infty}\left[\frac{t^{${expTex}}}{${expTex}} - \frac{${a}^{${expTex}}}{${expTex}}\right] = 0 - \frac{${a}^{${expTex}}}{${expTex}}`,
      ),
      step(
        r`Calcula $${a}^{${expTex}}$ y divide entre el valor absoluto del exponente (el signo menos de la resta y el del exponente se cancelan).`,
        r`${a}^{${expTex}} = ${fmt.num(aPow)}, \qquad ${fmt.num(aPow)} \div ${fmt.num(e1.neg())} = ${fmt.num(value)}`,
        { prompt: r`¿Cuánto vale $${a}^{${expTex}}$?`, answer: ans.frac(aPow) },
      ),
      step(r`La integral **converge**.`, r`\int_{${a}}^{\infty} ${fTex}\,\dd x = ${fmt.num(value)}`),
    );
    answer = ans.frac(value);
    latex = fmt.num(value);
  }
  return finish('potencia', {
    fTex,
    fEx,
    oF: k > 1 && conv ? `${k}*x^(${k - 1 - m})` : undefined,
    oLo: k > 1 && conv ? s : undefined,
    loTex: String(a),
    hiTex: r`\infty`,
    lo: a,
    hi: 'inf',
    answer,
    answerLatex: latex,
    steps,
    hints: [
      r`Reemplaza $\infty$ por $t$, integra con la regla de la potencia y toma $t \to \infty$.`,
      r`Recuerda: $\int_{a}^{\infty} \frac{1}{x^{p}}\,\dd x$ converge si $p > 1$ y diverge si $p \le 1$. Aquí $p = ${fmt.num(p)}$.`,
    ],
    seconds: level === 3 ? 150 : 100,
  });
}

/* -------------------------------------------------------------------------- */
/*  Exponenciales y logaritmos (con partes)                                    */
/* -------------------------------------------------------------------------- */

function exponencialPartes(rng: Rng, level: Level): Problem {
  type Kind = 'exp0' | 'expA' | 'xexp' | 'lnx' | 'x2exp' | 'expDiv' | 'lnDiv';
  const kinds: Kind[] = level === 1 ? ['exp0', 'exp0', 'expDiv'] : level === 2 ? ['expA', 'xexp', 'xexp', 'expDiv', 'lnDiv'] : ['lnx', 'x2exp', 'xexp', 'lnDiv'];
  const kind = rng.pick(kinds);
  const k = rng.pick([1, 2, 3]);
  const kx = k === 1 ? 'x' : `${k}x`;
  let i: Inst;
  if (kind === 'exp0') {
    i = {
      fTex: r`e^{-${kx}}`,
      fEx: `exp(-${k}*x)`,
      loTex: '0',
      hiTex: r`\infty`,
      lo: 0,
      hi: 'inf',
      answer: ans.frac(1, k),
      answerLatex: fmt.num(Frac.of(1, k)),
      steps: [
        limitUp('0'),
        step(r`Integra: la antiderivada de $e^{-${kx}}$ es $-\frac{1}{${k}}e^{-${kx}}$ (la derivada interior es $-${k}$).`, r`\int e^{-${kx}}\,\dd x = -\frac{e^{-${kx}}}{${k}}`, { prompt: r`¿Cuánto vale la derivada de $-${kx}$ respecto de $x$?`, answer: ans.num(-k) }),
        step(
          r`Evalúa entre $0$ y $t$. Como $e^{-${k}t} \to 0$ cuando $t \to \infty$, solo queda el término del extremo $0$.`,
          r`\lim_{t\to\infty}\left[-\frac{e^{-${k}t}}{${k}} + \frac{e^{0}}{${k}}\right] = 0 + \frac{1}{${k}}`,
        ),
        step(r`La integral **converge**.`, r`\int_{0}^{\infty} e^{-${kx}}\,\dd x = \frac{1}{${k}}`),
      ].map((s) => s),
      hints: [r`Integra $e^{-${kx}}$ y evalúa en $t$ y en $0$.`, r`$e^{-${k === 1 ? "" : k}t} \to 0$ cuando $t \to \infty$.`],
      seconds: 100,
    };
    if (k === 1) {
      i.steps[1] = step(r`Integra: la antiderivada de $e^{-x}$ es $-e^{-x}$.`, r`\int e^{-x}\,\dd x = -e^{-x}`);
      i.steps[2] = step(
        r`Evalúa entre $0$ y $t$. Como $e^{-t} \to 0$ cuando $t \to \infty$, solo queda el término del extremo $0$.`,
        r`\lim_{t\to\infty}\left[-e^{-t} + e^{0}\right] = 0 + 1`,
      );
      i.steps[3] = step(r`La integral **converge**.`, r`\int_{0}^{\infty} e^{-x}\,\dd x = 1`);
      i.answerLatex = '1';
    }
  } else if (kind === 'expA') {
    const a = rng.pick([1, 2, 3]);
    const kk = rng.pick([2, 3, 4, 5]);
    const exTex = r`\frac{e^{-${kk * a}}}{${kk}}`;
    i = {
      fTex: r`e^{-${kk}x}`,
      fEx: `exp(-${kk}*x)`,
      loTex: String(a),
      hiTex: r`\infty`,
      lo: a,
      hi: 'inf',
      answer: ans.exact(`e^(-${kk * a})/${kk}`),
      answerLatex: exTex,
      steps: [
        limitUp(String(a)),
        step(r`Integra: $\int e^{-${kk}x}\,\dd x = -\frac{e^{-${kk}x}}{${kk}}$.`, r`\int_{${a}}^{t} e^{-${kk}x}\,\dd x = \left[-\frac{e^{-${kk}x}}{${kk}}\right]_{${a}}^{t}`),
        step(
          r`Evalúa. Como $e^{-${kk}t} \to 0$, solo queda el término del extremo $${a}$.`,
          r`\lim_{t\to\infty}\left[-\frac{e^{-${kk}t}}{${kk}} + \frac{e^{-${kk * a}}}{${kk}}\right] = ${exTex}`,
          { prompt: r`¿A qué valor tiende $e^{-${kk}t}$ cuando $t \to \infty$?`, answer: ans.num(0) },
        ),
        step(r`La integral **converge**.`, r`\int_{${a}}^{\infty} e^{-${kk}x}\,\dd x = ${exTex}`),
      ],
      hints: [r`Integra y evalúa en $t$ y en $${a}$.`, r`Deja el resultado exacto, con $e$.`],
      seconds: 110,
    };
  } else if (kind === 'xexp') {
    const kk = rng.pick([1, 2, 3, 4]);
    const kx2 = kk === 1 ? 'x' : `${kk}x`;
    const val = Frac.of(1, kk * kk);
    const vTex = kk === 1 ? r`-e^{-x}` : r`-\frac{e^{-${kx2}}}{${kk}}`;
    const Fx = kk === 1 ? r`-(x + 1)e^{-x}` : r`-\left(\frac{x}{${kk}} + \frac{1}{${kk * kk}}\right)e^{-${kx2}}`;
    i = {
      fTex: r`x\,e^{-${kx2}}`,
      fEx: `x*exp(-${kk}*x)`,
      loTex: '0',
      hiTex: r`\infty`,
      lo: 0,
      hi: 'inf',
      answer: ans.frac(val),
      answerLatex: fmt.num(val),
      steps: [
        limitUp('0'),
        step(
          r`Para $\int x\,e^{-${kx2}}\,\dd x$ usa **integración por partes**: $u = x$ (se simplifica al derivar) y $\dd v = e^{-${kx2}}\,\dd x$.`,
          r`u = x,\; \dd u = \dd x, \qquad \dd v = e^{-${kx2}}\,\dd x,\; v = ${vTex}`,
          { prompt: r`Si $u = x$, ¿cuánto vale $\dd u$ (coeficiente de $\dd x$)?`, answer: ans.num(1) },
        ),
        step(
          r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$ y termina la integral que queda.`,
          r`\int x\,e^{-${kx2}}\,\dd x = ${Fx}`,
        ),
        step(
          r`Evalúa entre $0$ y $t$. El término $t\,e^{-${kx2.replace('x', 't')}}$ tiende a $0$ (es $\frac{t}{e^{${kx2.replace('x', 't')}}}$ y la exponencial gana; por L'Hôpital, $\frac{1}{${kk}e^{${kx2.replace('x', 't')}}} \to 0$).`,
          r`\lim_{t\to\infty}\Big[F(t) - F(0)\Big] = 0 - \left(-\frac{1}{${kk * kk}}\right)`,
          { prompt: r`¿A qué valor tiende $t\,e^{-${kx2.replace('x', 't')}}$ cuando $t \to \infty$?`, answer: ans.num(0) },
        ),
        step(r`La integral **converge**.`, r`\int_{0}^{\infty} x\,e^{-${kx2}}\,\dd x = ${fmt.num(val)}`),
      ],
      hints: [r`Es un producto de $x$ con una exponencial: integra por partes con $u = x$.`, r`Los términos con $e^{-${kx2.replace('x', 't')}}$ tienden a $0$ cuando $t \to \infty$.`],
      seconds: 150,
    };
  } else if (kind === 'x2exp') {
    const kk = rng.pick([1, 2]);
    const kx2 = kk === 1 ? 'x' : `${kk}x`;
    const val = Frac.of(2, kk ** 3);
    const Fx = kk === 1 ? r`-\left(x^{2} + 2x + 2\right)e^{-x}` : r`-\left(\frac{x^{2}}{2} + \frac{x}{2} + \frac{1}{4}\right)e^{-2x}`;
    i = {
      fTex: r`x^{2}\,e^{-${kx2}}`,
      fEx: `x^2*exp(-${kk}*x)`,
      loTex: '0',
      hiTex: r`\infty`,
      lo: 0,
      hi: 'inf',
      answer: ans.frac(val),
      answerLatex: fmt.num(val),
      steps: [
        limitUp('0'),
        step(
          r`Integra por partes **dos veces**, siempre con $u$ igual a la potencia de $x$ y $\dd v$ la exponencial (cada vez baja el grado).`,
          r`\int x^{2}e^{-${kx2}}\,\dd x = ${Fx}`,
          { prompt: r`¿Cuánto vale $\dd u$ (coeficiente de $\dd x$) en la primera parte, con $u = x^{2}$?`, answer: ans.expr('2x') },
        ),
        step(
          r`Evalúa entre $0$ y $t$. Todos los términos con $e^{-${kx2.replace('x', 't')}}$ tienden a $0$ (la exponencial domina a cualquier polinomio), así que solo queda $-F(0)$.`,
          r`\lim_{t\to\infty}\Big[F(t) - F(0)\Big] = 0 - F(0) = ${fmt.num(val)}`,
        ),
        step(r`La integral **converge**.`, r`\int_{0}^{\infty} x^{2}e^{-${kx2}}\,\dd x = ${fmt.num(val)}`),
      ],
      hints: [r`Necesitas dos pasos de integración por partes.`, r`Cuando $t \to \infty$, $t^{2}e^{-${kx2.replace('x', 't')}} \to 0$.`],
      seconds: 200,
    };
  } else if (kind === 'lnx') {
    const p = rng.pick([2, 3]);
    const val = Frac.of(1, (p - 1) * (p - 1));
    const Fx = r`-\frac{\ln x}{${p - 1 === 1 ? '' : p - 1}x^{${p - 1}}} - \frac{1}{${(p - 1) * (p - 1) === 1 ? '' : (p - 1) * (p - 1)}x^{${p - 1}}}`.replace(/x\^\{1\}/g, 'x');
    i = {
      fTex: r`\frac{\ln x}{x^{${p}}}`,
      fEx: `ln(x)/x^${p}`,
      loTex: '1',
      hiTex: r`\infty`,
      lo: 1,
      hi: 'inf',
      answer: ans.frac(val),
      answerLatex: fmt.num(val),
      steps: [
        limitUp('1'),
        step(
          r`Para $\int \frac{\ln x}{x^{${p}}}\,\dd x$ usa **partes**: $u = \ln x$ (su derivada es más simple) y $\dd v = x^{-${p}}\,\dd x$.`,
          r`u = \ln x,\; \dd u = \frac{\dd x}{x}, \qquad \dd v = x^{-${p}}\,\dd x,\; v = -\frac{1}{${p - 1 === 1 ? '' : p - 1}x^{${p - 1}}}`.replace('x^{1}', 'x'),
          { prompt: r`Si $u = \ln x$, ¿cuánto vale $\dd u$ en términos de $x$ (coeficiente de $\dd x$)?`, answer: ans.expr('1/x') },
        ),
        step(r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$ y calcula la integral que queda.`, r`\int \frac{\ln x}{x^{${p}}}\,\dd x = ${Fx}`),
        step(
          r`Evalúa entre $1$ y $t$. Cuando $t \to \infty$ los dos términos tienden a $0$ ($\frac{\ln t}{t^{${p - 1}}} \to 0$ por L'Hôpital); en $x = 1$, $\ln 1 = 0$ y queda solo el segundo término.`,
          r`\lim_{t\to\infty}F(t) - F(1) = 0 - \left(-\frac{1}{${(p - 1) * (p - 1)}}\right)`,
          { prompt: r`¿Cuánto vale $\ln 1$?`, answer: ans.num(0) },
        ),
        step(r`La integral **converge**.`, r`\int_{1}^{\infty} \frac{\ln x}{x^{${p}}}\,\dd x = ${fmt.num(val)}`),
      ],
      hints: [r`Elige $u = \ln x$: el logaritmo no se integra fácil, pero su derivada es sencilla.`, r`$\frac{\ln t}{t^{${p - 1}}} \to 0$ cuando $t \to \infty$ (L'Hôpital).`],
      seconds: 200,
    };
  } else if (kind === 'expDiv') {
    const kk = rng.pick([1, 2]);
    const kx2 = kk === 1 ? 'x' : `${kk}x`;
    i = {
      fTex: r`e^{${kx2}}`,
      fEx: `exp(${kk}*x)`,
      loTex: '0',
      hiTex: r`\infty`,
      lo: 0,
      hi: 'inf',
      answer: ans.special('inf'),
      answerLatex: r`\infty`,
      steps: [
        limitUp('0'),
        step(
          r`Integra y evalúa entre $0$ y $t$.`,
          kk === 1 ? r`\lim_{t\to\infty}\left[e^{t} - 1\right]` : r`\lim_{t\to\infty}\left[\frac{e^{${kk}t} - 1}{${kk}}\right]`,
        ),
        step(
          r`La exponencial $e^{${kk === 1 ? '' : kk}t}$ crece sin cota: el límite es $\infty$ y la integral **diverge**. (Aquí el exponente es positivo; con exponente negativo sí convergería.)`,
          r`\int_{0}^{\infty} e^{${kx2}}\,\dd x = \infty`,
          { prompt: r`¿A qué tiende $e^{${kk === 1 ? '' : kk}t}$ cuando $t \to \infty$? Escribe inf o 0.`, answer: ans.special('inf') },
        ),
      ],
      hints: [r`Fíjate en el signo del exponente: ¿$e^{${kx2}}$ se acerca a $0$ o crece?`, r`Si el integrando no tiende a $0$ en el infinito, la integral no puede converger.`],
      seconds: 90,
    };
  } else {
    i = {
      fTex: r`\frac{\ln x}{x}`,
      fEx: 'ln(x)/x',
      loTex: '1',
      hiTex: r`\infty`,
      lo: 1,
      hi: 'inf',
      answer: ans.special('inf'),
      answerLatex: r`\infty`,
      steps: [
        limitUp('1'),
        step(
          r`Aquí no hace falta partes: con $u = \ln x$ se tiene $\dd u = \frac{\dd x}{x}$, y la integral se vuelve $\int u\,\dd u$.`,
          r`\int \frac{\ln x}{x}\,\dd x = \frac{(\ln x)^{2}}{2}`,
          { prompt: r`Si $u = \ln x$, ¿cuánto vale $\dd u$ en términos de $x$ (coeficiente de $\dd x$)?`, answer: ans.expr('1/x') },
        ),
        step(
          r`Evalúa entre $1$ y $t$. Como $\ln t \to \infty$, también $\frac{(\ln t)^{2}}{2} \to \infty$: la integral **diverge**, aunque $\frac{\ln x}{x}$ tiende a $0$.`,
          r`\lim_{t\to\infty}\left[\frac{(\ln t)^{2}}{2} - 0\right] = \infty`,
        ),
      ],
      hints: [r`Prueba la sustitución $u = \ln x$.`, r`Que el integrando tienda a $0$ no basta para que converja: depende de qué tan rápido.`],
      seconds: 120,
    };
  }
  return finish('exponencial-partes', i);
}

/* -------------------------------------------------------------------------- */
/*  Funciones racionales                                                       */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  type Kind = 'atan0' | 'atanA' | 'frac' | 'sust' | 'lnDiv1' | 'lnDiv2';
  const kinds: Kind[] = level === 1 ? ['atan0', 'atan0', 'lnDiv1'] : level === 2 ? ['atanA', 'frac', 'sust', 'lnDiv1'] : ['frac', 'frac', 'sust', 'lnDiv2'];
  const kind = rng.pick(kinds);
  let i: Inst;
  if (kind === 'atan0' || kind === 'atanA') {
    const c = rng.pick([1, 2, 3, 4, 5, 6, 7]);
    const a = kind === 'atan0' ? 0 : c;
    const den = fmt.quadratic(1, 0, c * c);
    const val = kind === 'atan0' ? r`\frac{\pi}{${2 * c === 2 ? 2 : 2 * c}}` : r`\frac{\pi}{${4 * c}}`;
    const ev = kind === 'atan0' ? `pi/${2 * c}` : `pi/${4 * c}`;
    i = {
      fTex: r`\frac{1}{${den}}`,
      fEx: `1/(x^2 + ${c * c})`,
      loTex: String(a),
      hiTex: r`\infty`,
      lo: a,
      hi: 'inf',
      answer: ans.exact(ev),
      answerLatex: val,
      steps: [
        limitUp(String(a)),
        step(
          r`El denominador es $x^{2} + ${c}^{2}$: la antiderivada es un arco tangente, $\int \frac{\dd x}{x^{2} + c^{2}} = \frac{1}{c}\arctan\frac{x}{c}$.`,
          r`\int \frac{\dd x}{${den}} = ${cf(c)}\arctan${c === 1 ? " x" : r`\frac{x}{${c}}`}`,
        ),
        step(
          r`Cuando $t \to \infty$, $\arctan${frx("t", c)} \to \frac{\pi}{2}$ (la gráfica del arco tangente tiene asíntota horizontal en $\frac{\pi}{2}$).`,
          kind === 'atan0'
            ? r`\lim_{t\to\infty}${cf(c)}\left[\arctan${frx("t", c)} - \arctan 0\right] = ${cf(c)}\left(\frac{\pi}{2} - 0\right)`
            : r`\lim_{t\to\infty}${cf(c)}\left[\arctan${frx("t", c)} - \arctan 1\right] = ${cf(c)}\left(\frac{\pi}{2} - \frac{\pi}{4}\right)`,
          { prompt: r`¿A qué valor tiende $\arctan${frx("t", c)}$ cuando $t \to \infty$? (escribe π como pi)`, answer: ans.exact('pi/2') },
        ),
        step(r`La integral **converge**.`, r`\int_{${a}}^{\infty} \frac{\dd x}{${den}} = ${val}`),
      ],
      hints: [r`Reconoce la forma $\frac{1}{x^{2} + c^{2}}$: su antiderivada es $\frac{1}{c}\arctan\frac{x}{c}$.`, r`Para el límite cuando $t \to \infty$, recuerda la asíntota horizontal de la gráfica del arco tangente.`],
      seconds: 130,
    };
    if (c === 1 && kind === 'atan0') i.steps[1] = step(r`El denominador es $x^{2} + 1$: su antiderivada es $\arctan x$.`, r`\int \frac{\dd x}{x^{2} + 1} = \arctan x`);
  } else if (kind === 'frac') {
    const m = level === 3 ? rng.pick([0, 1, 2]) : rng.pick([0, 1]);
    const d = rng.pick([1, 2, 3]);
    const n = m + d;
    const a = rng.pick([1, 2, 3, 4]);
    const R = Frac.of(a + n, a + m);
    const f1 = (c: number): string => (c === 0 ? 'x' : `x + ${c}`);
    const den = m === 0 ? r`x(x + ${n})` : r`(x + ${m})(x + ${n})`;
    const denEx = m === 0 ? `x*(x + ${n})` : `(x + ${m})*(x + ${n})`;
    const lead = d === 1 ? '' : r`\frac{1}{${d}}`;
    const exVal = d === 1 ? `ln(${R.toExpr()})` : `ln(${R.toExpr()})/${d}`;
    const lnTex = R.d === 1 ? r`\ln ${R.n}` : r`\ln\frac{${R.n}}{${R.d}}`;
    const valTex = d === 1 ? lnTex : r`\frac{1}{${d}}${lnTex}`;
    const num = d;
    i = {
      fTex: r`\frac{1}{${den}}`,
      fEx: `1/(${denEx})`,
      loTex: String(a),
      hiTex: r`\infty`,
      lo: a,
      hi: 'inf',
      answer: ans.exact(exVal),
      answerLatex: valTex,
      steps: [
        limitUp(String(a)),
        step(
          r`Descompón en fracciones parciales: $\frac{1}{${den}} = \frac{A}{${f1(m)}} + \frac{B}{${f1(n)}}$, con $A = \frac{1}{${d}}$ y $B = -\frac{1}{${d}}$.`,
          r`\frac{1}{${den}} = \frac{1}{${d}}\left(\frac{1}{${f1(m)}} - \frac{1}{${f1(n)}}\right)`.replace('\\frac{1}{1}\\left', '\\left'),
          { prompt: r`Si $\frac{1}{${den}} = \frac{A}{${f1(m)}} + \frac{B}{${f1(n)}}$, ¿cuánto vale $A$?`, answer: ans.frac(1, d) },
        ),
        step(
          r`Integra cada término y junta los logaritmos: $\ln|x + ${m}| - \ln|x + ${n}| = \ln\left|\frac{x + ${m}}{x + ${n}}\right|$.`.replace('|x + 0|', '|x|').replace('x + 0}', 'x}'),
          r`\int \frac{\dd x}{${den}} = ${lead}\ln\frac{${m === 0 ? 'x' : `x + ${m}`}}{x + ${n}}`,
        ),
        step(
          r`Evalúa entre $${a}$ y $t$. Cuando $t \to \infty$, $\frac{${m === 0 ? 't' : `t + ${m}`}}{t + ${n}} \to 1$ y $\ln 1 = 0$.`,
          r`\lim_{t\to\infty}${lead}\left[\ln\frac{${m === 0 ? 't' : `t + ${m}`}}{t + ${n}} - \ln\frac{${a + m}}{${a + n}}\right] = ${lead}\left[0 + \ln\frac{${a + n}}{${a + m}}\right]`,
          { prompt: r`¿A qué valor tiende $\frac{${m === 0 ? 't' : `t + ${m}`}}{t + ${n}}$ cuando $t \to \infty$?`, answer: ans.num(1) },
        ),
        step(r`La integral **converge**.`, r`\int_{${a}}^{\infty} \frac{\dd x}{${den}} = ${valTex}`),
      ],
      hints: [r`Descompón $\frac{1}{${den}}$ en fracciones parciales con dos factores lineales.`, r`Al evaluar en $t \to \infty$, el cociente dentro del logaritmo tiende a $1$.`],
      seconds: 200,
    };
    void num;
  } else if (kind === 'sust') {
    const c = rng.pick([1, 2, 3, 4, 5, 6, 7]);
    const val = Frac.of(1, 2 * c);
    i = {
      fTex: r`\frac{x}{\left(x^{2} + ${c}\right)^{2}}`,
      fEx: `x/(x^2 + ${c})^2`,
      loTex: '0',
      hiTex: r`\infty`,
      lo: 0,
      hi: 'inf',
      answer: ans.frac(val),
      answerLatex: fmt.num(val),
      steps: [
        limitUp('0'),
        step(
          r`Usa **sustitución**: $u = x^{2} + ${c}$, así que $\dd u = 2x\,\dd x$ y $x\,\dd x = \frac{1}{2}\dd u$.`,
          r`\int \frac{x\,\dd x}{\left(x^{2} + ${c}\right)^{2}} = \frac{1}{2}\int u^{-2}\,\dd u = -\frac{1}{2u} = -\frac{1}{2\left(x^{2} + ${c}\right)}`,
          { prompt: r`Si $u = x^{2} + ${c}$, ¿cuánto vale $\dd u$ (coeficiente de $\dd x$)?`, answer: ans.expr('2x') },
        ),
        step(
          r`Evalúa entre $0$ y $t$. Cuando $t \to \infty$, $\frac{1}{2(t^{2} + ${c})} \to 0$.`,
          r`\lim_{t\to\infty}\left[-\frac{1}{2\left(t^{2} + ${c}\right)} + \frac{1}{2\cdot ${c}}\right] = 0 + \frac{1}{${2 * c}}`,
        ),
        step(r`La integral **converge**.`, r`\int_{0}^{\infty} \frac{x\,\dd x}{\left(x^{2} + ${c}\right)^{2}} = ${fmt.num(val)}`),
      ],
      hints: [r`El numerador $x$ es, salvo una constante, la derivada de $x^{2} + ${c}$: sustituye $u = x^{2} + ${c}$.`, r`Al evaluar, $\frac{1}{2(t^{2} + ${c})} \to 0$.`],
      seconds: 150,
    };
  } else if (kind === 'lnDiv1') {
    const c = rng.pick([1, 2, 3]);
    const a = rng.pick([0, 1, 2]);
    i = {
      fTex: r`\frac{1}{x + ${c}}`,
      fEx: `1/(x + ${c})`,
      loTex: String(a),
      hiTex: r`\infty`,
      lo: a,
      hi: 'inf',
      answer: ans.special('inf'),
      answerLatex: r`\infty`,
      steps: [
        limitUp(String(a)),
        step(r`Integra: es un logaritmo.`, r`\int \frac{\dd x}{x + ${c}} = \ln|x + ${c}|`),
        step(
          r`Evalúa entre $${a}$ y $t$. Como $\ln(t + ${c}) \to \infty$, el límite no es finito: la integral **diverge**. (Aunque $\frac{1}{x + ${c}} \to 0$, tiende a $0$ demasiado despacio: es como $\frac{1}{x}$.)`,
          r`\lim_{t\to\infty}\Big[\ln(t + ${c}) - \ln ${a + c}\Big] = \infty`,
          { prompt: r`¿Converge o diverge? Escribe inf si diverge.`, answer: ans.special('inf') },
        ),
      ],
      hints: [r`La antiderivada de $\frac{1}{x + ${c}}$ es $\ln|x + ${c}|$.`, r`Compara con $\int \frac{\dd x}{x}$: $p = 1$ no basta para converger.`],
      seconds: 100,
    };
  } else {
    const c = rng.pick([1, 2, 3, 4]);
    i = {
      fTex: r`\frac{x}{x^{2} + ${c}}`,
      fEx: `x/(x^2 + ${c})`,
      loTex: '0',
      hiTex: r`\infty`,
      lo: 0,
      hi: 'inf',
      answer: ans.special('inf'),
      answerLatex: r`\infty`,
      steps: [
        limitUp('0'),
        step(
          r`Sustitución: $u = x^{2} + ${c}$, $\dd u = 2x\,\dd x$.`,
          r`\int \frac{x\,\dd x}{x^{2} + ${c}} = \frac{1}{2}\ln\left(x^{2} + ${c}\right)`,
          { prompt: r`Si $u = x^{2} + ${c}$, ¿cuánto vale $\dd u$ (coeficiente de $\dd x$)?`, answer: ans.expr('2x') },
        ),
        step(
          r`Evalúa entre $0$ y $t$. Como $\ln(t^{2} + ${c}) \to \infty$, la integral **diverge**.`,
          r`\lim_{t\to\infty}\frac{1}{2}\Big[\ln\left(t^{2} + ${c}\right) - \ln ${c}\Big] = \infty`,
        ),
      ],
      hints: [r`El numerador es (salvo una constante) la derivada del denominador: sustituye $u = x^{2} + ${c}$.`, r`El resultado es un logaritmo, y $\ln t \to \infty$.`],
      seconds: 120,
    };
  }
  return finish('racional', i);
}

/* -------------------------------------------------------------------------- */
/*  Ambos extremos infinitos y extremo inferior infinito                        */
/* -------------------------------------------------------------------------- */

function dobleInfinito(rng: Rng, level: Level): Problem {
  type Kind = 'atan' | 'abajo' | 'impar' | 'dneImpar' | 'cuadrado' | 'expDiv';
  const kinds: Kind[] = level === 1 ? ['atan', 'abajo'] : level === 2 ? ['atan', 'abajo', 'impar', 'dneImpar'] : ['cuadrado', 'impar', 'dneImpar', 'expDiv'];
  const kind = rng.pick(kinds);
  const splitStep = (f: string): SolutionStep =>
    step(
      r`Con los dos extremos infinitos, **separa** en un punto cualquiera (aquí $0$): la integral converge solo si **ambas** mitades convergen.`,
      r`\int_{-\infty}^{\infty} ${f}\,\dd x = \int_{-\infty}^{0} ${f}\,\dd x + \int_{0}^{\infty} ${f}\,\dd x`,
    );
  let i: Inst;
  if (kind === 'atan') {
    const c = rng.pick([1, 2, 3, 4]);
    const den = fmt.quadratic(1, 0, c * c);
    const val = c === 1 ? r`\pi` : r`\frac{\pi}{${c}}`;
    i = {
      fTex: r`\frac{1}{${den}}`,
      fEx: `1/(x^2 + ${c * c})`,
      loTex: r`-\infty`,
      hiTex: r`\infty`,
      lo: '-inf',
      hi: 'inf',
      answer: ans.exact(c === 1 ? 'pi' : `pi/${c}`),
      answerLatex: val,
      steps: [
        splitStep(r`\frac{1}{${den}}`),
        step(
          r`La antiderivada es $${cf(c)}\arctan${frx("x", c)}$. Como $\arctan$ vale $\frac{\pi}{2}$ en $+\infty$ y $-\frac{\pi}{2}$ en $-\infty$, cada mitad converge a $\frac{\pi}{${2 * c}}$.`,
          r`\int_{0}^{\infty} \frac{\dd x}{${den}} = ${cfd(c)}\frac{\pi}{2} = \frac{\pi}{${2 * c}}, \qquad \int_{-\infty}^{0} \frac{\dd x}{${den}} = \frac{\pi}{${2 * c}}`,
          { prompt: r`¿A qué valor tiende $\arctan x$ cuando $x \to -\infty$? (escribe π como pi)`, answer: ans.exact('-pi/2') },
        ),
        step(r`Las dos mitades convergen, así que se suman. (El integrando es par: las dos mitades son iguales.)`, r`\int_{-\infty}^{\infty} \frac{\dd x}{${den}} = \frac{\pi}{${2 * c}} + \frac{\pi}{${2 * c}} = ${val}`),
      ],
      hints: [r`Separa en $0$ y calcula cada mitad con $${cf(c)}\arctan${frx("x", c)}$.`, r`El integrando es par: basta calcular una mitad y duplicar.`],
      seconds: 130,
    };
  } else if (kind === 'abajo') {
    const k = rng.pick([1, 2, 3]);
    const a = rng.pick([0, 0, 1]);
    const kx = k === 1 ? 'x' : `${k}x`;
    const valTex = a === 0 ? fmt.num(Frac.of(1, k)) : k === 1 ? 'e' : r`\frac{e^{${k}}}{${k}}`;
    i = {
      fTex: r`e^{${kx}}`,
      fEx: `exp(${k}*x)`,
      loTex: r`-\infty`,
      hiTex: String(a),
      lo: '-inf',
      hi: a,
      answer: a === 0 ? ans.frac(1, k) : ans.exact(k === 1 ? 'e' : `e^(${k})/${k}`),
      answerLatex: valTex,
      steps: [
        step(
          r`Con el extremo **inferior** infinito, cambia $-\infty$ por $t$ y haz $t \to -\infty$.`,
          r`\int_{-\infty}^{${a}} e^{${kx}}\,\dd x = \lim_{t\to-\infty}\int_{t}^{${a}} e^{${kx}}\,\dd x`,
        ),
        step(r`Integra: $\int e^{${kx}}\,\dd x = ${k === 1 ? '' : r`\frac{1}{${k}}`}e^{${kx}}$.`, r`\lim_{t\to-\infty}${k === 1 ? '' : r`\frac{1}{${k}}`}\left[e^{${k * a === 0 ? '0' : k * a}} - e^{${k === 1 ? '' : k}t}\right]`.replace('e^{0}', '1')),
        step(
          r`Cuando $t \to -\infty$, $e^{${k === 1 ? '' : k}t} \to 0$ (el exponente se vuelve muy negativo).`,
          r`= ${k === 1 ? '' : r`\frac{1}{${k}}`}\left[e^{${k * a}} - 0\right] = ${valTex}`.replace('e^{0}', '1'),
          { prompt: r`¿A qué valor tiende $e^{${k === 1 ? '' : k}t}$ cuando $t \to -\infty$?`, answer: ans.num(0) },
        ),
        step(r`La integral **converge**.`, r`\int_{-\infty}^{${a}} e^{${kx}}\,\dd x = ${valTex}`),
      ],
      hints: [r`Reemplaza $-\infty$ por $t$ y haz $t \to -\infty$.`, r`$e^{kt} \to 0$ cuando $t \to -\infty$ si $k > 0$.`],
      seconds: 110,
    };
  } else if (kind === 'impar') {
    const c = rng.pick([1, 2, 3]);
    const cx = c === 1 ? 'x^{2}' : `${c}x^{2}`;
    i = {
      fTex: r`x\,e^{-${cx}}`,
      fEx: `x*exp(-${c}*x^2)`,
      loTex: r`-\infty`,
      hiTex: r`\infty`,
      lo: '-inf',
      hi: 'inf',
      answer: ans.num(0),
      answerLatex: '0',
      steps: [
        splitStep(r`x\,e^{-${cx}}`),
        step(
          r`Sustituye $u = -${cx}$, $\dd u = -${2 * c}x\,\dd x$: la antiderivada es $-\frac{1}{${2 * c}}e^{-${cx}}$.`,
          r`\int x\,e^{-${cx}}\,\dd x = -\frac{1}{${2 * c}}e^{-${cx}}`,
          { prompt: r`Si $u = -${cx}$, ¿cuánto vale $\dd u$ (coeficiente de $\dd x$)?`, answer: ans.expr(`-${2 * c}x`) },
        ),
        step(
          r`Evalúa cada mitad: $e^{-${cx.replace('x', 't')}} \to 0$ cuando $t \to \pm\infty$, así que cada mitad **converge**.`,
          r`\int_{0}^{\infty} = \frac{1}{${2 * c}}, \qquad \int_{-\infty}^{0} = -\frac{1}{${2 * c}}`,
        ),
        step(r`Las dos mitades convergen y se cancelan (el integrando es **impar**).`, r`\int_{-\infty}^{\infty} x\,e^{-${cx}}\,\dd x = \frac{1}{${2 * c}} - \frac{1}{${2 * c}} = 0`),
      ],
      hints: [r`Separa en $0$; en cada mitad usa la sustitución $u = -${cx}$.`, r`¿El integrando es par o impar? Eso anticipa el resultado, pero hay que comprobar que cada mitad converge.`],
      seconds: 160,
    };
  } else if (kind === 'dneImpar') {
    const c = rng.pick([1, 2, 3, 4]);
    i = {
      fTex: r`\frac{x}{x^{2} + ${c}}`,
      fEx: `x/(x^2 + ${c})`,
      loTex: r`-\infty`,
      hiTex: r`\infty`,
      lo: '-inf',
      hi: 'inf',
      answer: ans.special('dne'),
      answerLatex: r`\text{diverge}`,
      steps: [
        splitStep(r`\frac{x}{x^{2} + ${c}}`),
        step(
          r`Sustituye $u = x^{2} + ${c}$: la antiderivada es $\frac{1}{2}\ln\left(x^{2} + ${c}\right)$.`,
          r`\int_{0}^{\infty} \frac{x\,\dd x}{x^{2} + ${c}} = \lim_{t\to\infty}\frac{1}{2}\Big[\ln\left(t^{2} + ${c}\right) - \ln ${c}\Big] = \infty`,
          { prompt: r`Si $u = x^{2} + ${c}$, ¿cuánto vale $\dd u$ (coeficiente de $\dd x$)?`, answer: ans.expr('2x') },
        ),
        step(
          r`La mitad $\int_{0}^{\infty}$ **diverge**; por tanto la integral completa no converge (aunque el integrando sea impar, no se puede decir que "se cancela": $\infty - \infty$ no está definido). Como las dos mitades divergen en sentidos opuestos, **no existe**.`,
          r`\int_{-\infty}^{\infty} \frac{x\,\dd x}{x^{2} + ${c}}\ \text{no existe}`,
          { prompt: r`¿Converge la mitad $\int_{0}^{\infty}$? Escribe inf si diverge.`, answer: ans.special('inf') },
        ),
      ],
      hints: [r`Separa en $0$ y estudia cada mitad por separado.`, r`Si una mitad diverge, la integral completa diverge: no se pueden "cancelar" infinitos.`],
      seconds: 130,
    };
  } else if (kind === 'cuadrado') {
    const b = rng.pick([1, 2, 3]);
    const sq = rng.pick([1, 2, 3]);
    const poly = Poly.of(1, 2 * b, b * b + sq * sq);
    const val = sq === 1 ? r`\pi` : r`\frac{\pi}{${sq}}`;
    const shifted = b === 0 ? 'x' : `x + ${b}`;
    i = {
      fTex: r`\frac{1}{${poly.toLatex('x')}}`,
      fEx: `1/(${poly.toExpr('x')})`,
      loTex: r`-\infty`,
      hiTex: r`\infty`,
      lo: '-inf',
      hi: 'inf',
      answer: ans.exact(sq === 1 ? 'pi' : `pi/${sq}`),
      answerLatex: val,
      steps: [
        step(
          r`El denominador no se factoriza: **completa el cuadrado**.`,
          r`${poly.toLatex('x')} = \left(${shifted}\right)^{2} + ${sq * sq}`,
          { prompt: r`¿Qué número se suma tras completar el cuadrado (el término independiente de $\left(x + ${b}\right)^{2} + \square$)?`, answer: ans.num(sq * sq) },
        ),
        step(
          r`Con $u = ${shifted}$ la integral es de la forma $\frac{1}{u^{2} + ${sq}^{2}}$, y los extremos infinitos no cambian.`,
          r`\int_{-\infty}^{\infty} \frac{\dd x}{\left(${shifted}\right)^{2} + ${sq * sq}} = \int_{-\infty}^{\infty} \frac{\dd u}{u^{2} + ${sq * sq}}`,
        ),
        step(
          r`Es la integral de un arco tangente en toda la recta: cada mitad vale $\frac{\pi}{${2 * sq}}$.`,
          r`\left[${cf(sq)}\arctan${frx("u", sq)}\right]_{-\infty}^{\infty} = ${cf(sq)}\left(\frac{\pi}{2} + \frac{\pi}{2}\right) = ${val}`,
        ),
      ],
      hints: [r`Completa el cuadrado en el denominador: $x^{2} + ${2 * b}x + ${b * b + sq * sq}$.`, r`Una vez que tengas $u^{2} + c^{2}$, la integral en toda la recta de $\frac{1}{u^{2} + c^{2}}$ vale $\frac{\pi}{c}$.`],
      seconds: 180,
    };
  } else {
    const k = rng.pick([1, 2]);
    i = {
      fTex: r`e^{${k === 1 ? '' : k}x}`,
      fEx: `exp(${k}*x)`,
      loTex: r`-\infty`,
      hiTex: r`\infty`,
      lo: '-inf',
      hi: 'inf',
      answer: ans.special('inf'),
      answerLatex: r`\infty`,
      steps: [
        splitStep(r`e^{${k === 1 ? '' : k}x}`),
        step(
          r`La mitad $\int_{-\infty}^{0}$ converge (vale $\frac{1}{${k}}$), pero la mitad $\int_{0}^{\infty}$ no: $e^{${k === 1 ? '' : k}t} \to \infty$.`,
          r`\int_{0}^{\infty} e^{${k === 1 ? '' : k}x}\,\dd x = \lim_{t\to\infty}${k === 1 ? r`e^{t} - 1` : r`\frac{e^{${k}t} - 1}{${k}}`} = \infty`,
          { prompt: r`¿Converge la mitad $\int_{0}^{\infty}$? Escribe inf si diverge.`, answer: ans.special('inf') },
        ),
        step(
          r`Basta que una mitad diverja: la integral completa **diverge**, y como el integrando es positivo, lo hace a $\infty$.`,
          r`\int_{-\infty}^{\infty} e^{${k === 1 ? '' : k}x}\,\dd x = \infty`,
        ),
      ],
      hints: [r`Separa en $0$ y revisa las dos mitades.`, r`Una sola mitad divergente basta para que toda la integral diverja.`],
      seconds: 110,
    };
  }
  return finish('doble-infinito', i);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/impropias-infinitas',

  lesson: {
    intro: r`¿Puede una región que se extiende sin fin tener área finita? A veces sí. Una **integral impropia de tipo 1** tiene un extremo infinito, y se define como el límite de integrales ordinarias: $\int_{a}^{\infty} f(x)\,\dd x = \lim_{t\to\infty}\int_{a}^{t} f(x)\,\dd x$. Si el límite existe y es finito, la integral **converge**; si no, **diverge**. La familia clave es $\int_{1}^{\infty} \frac{\dd x}{x^{p}}$, que converge justo cuando $p > 1$.`,

    visual: {
      text: r`La gráfica \azul{azul} es $f(x) = \frac{1}{x^{2}}$. El área \azul{sombreada} desde $x = 1$ hasta $x = 8$ ya es $0.875$, y aunque la región se extiende sin fin, el área total se queda en $1$: $\int_{1}^{\infty} \frac{\dd x}{x^{2}} = \lim_{t\to\infty}\left(1 - \frac{1}{t}\right) = 1$. En cambio, \rojo{$\frac{1}{x}$} baja más despacio: su cola es tan gruesa que el área crece sin cota ($\ln t \to \infty$). El umbral entre una y otra es exactamente $p = 1$.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 9],
            y: [-0.2, 3],
            fns: [{ expr: '1/x^2', color: 'azul' }],
            areas: [{ expr: '1/x^2', from: 1, to: 8, color: 'azul' }],
            points: [{ x: 1, y: 1, color: 'rojo' }],
            alt: `Gráfica de uno entre x al cuadrado, decreciente, con el área bajo la curva sombreada desde x igual a uno hasta x igual a ocho. La curva se aplana pegada al eje horizontal.`,
          }),
          caption: r`\azul{$\frac{1}{x^{2}}$}: el área desde $1$ hasta el infinito es finita, vale $1$.`,
        },
        {
          figure: graph({
            x: [0, 9],
            y: [-0.2, 3],
            fns: [
              { expr: '1/x', color: 'rojo' },
              { expr: '1/x^2', color: 'azul' },
            ],
            alt: `Dos curvas decrecientes: uno entre x en rojo y uno entre x al cuadrado en azul. Para x mayor que uno la roja queda por encima de la azul y baja más despacio.`,
          }),
          caption: r`\rojo{$\frac{1}{x}$} queda por encima de \azul{$\frac{1}{x^{2}}$} para $x > 1$ y baja más despacio: su área sin fin **diverge**.`,
        },
        {
          figure: table({
            headers: [r`Integral`, r`Resultado`, r`Conclusión`],
            rows: [
              [r`$\int_{1}^{\infty} \frac{\dd x}{x^{p}}$, $p > 1$`, r`$\frac{1}{p - 1}$`, r`\azul{converge}`],
              [r`$\int_{1}^{\infty} \frac{\dd x}{x^{p}}$, $p \le 1$`, r`$\infty$`, r`\rojo{diverge}`],
              [r`$\int_{0}^{\infty} e^{-kx}\,\dd x$, $k > 0$`, r`$\frac{1}{k}$`, r`\azul{converge}`],
              [r`$\int_{-\infty}^{\infty} \frac{\dd x}{x^{2} + 1}$`, r`$\pi$`, r`\azul{converge}`],
            ],
            alt: `Tabla con cuatro integrales impropias, su resultado y si convergen o divergen.`,
          }),
          caption: r`Cuatro casos que conviene reconocer a primera vista.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que una región se extiende sin fin hacia la derecha. ¿Tendrá área infinita? No siempre. Para saberlo, no integras hasta el infinito: integras hasta un número te, calculas el área y luego dejas que te crezca sin parar. Si el área se acerca a un número, la integral converge; si crece sin límite, o no se decide, diverge. ' +
        'El ejemplo estrella es uno entre equis a la p, desde uno hasta infinito. Si p es mayor que uno, converge, y su valor es uno entre p menos uno. Si p es uno, o menor que uno, diverge. ' +
        'Con exponenciales con exponente negativo, como e a la menos equis, el término en te desaparece al crecer, y solo queda el valor en el extremo de abajo. ' +
        'Cuando los dos extremos son infinitos, partes la integral en un punto, por ejemplo el cero, y cada mitad debe converger por separado. Si una sola mitad diverge, toda la integral diverge, aunque el otro lado se vea que cancela.',
      mnemonic: 'Cambia el infinito por te, integra, y deja que te crezca. Doble infinito: se parte en dos, y las dos mitades deben converger.',
      selfTalk: '¿La antiderivada se acerca a un número cuando te crece, o se va al infinito? Si hay dos extremos infinitos, ¿convergen las dos mitades por separado?',
    },

    reading: {
      text: r`**Definición.** Sea $f$ continua. Se definen

$$\int_{a}^{\infty} f(x)\,\dd x = \lim_{t\to\infty}\int_{a}^{t} f(x)\,\dd x, \qquad \int_{-\infty}^{b} f(x)\,\dd x = \lim_{t\to-\infty}\int_{t}^{b} f(x)\,\dd x.$$

La integral **converge** si el límite existe y es finito; en otro caso **diverge**. Si ambos extremos son infinitos, se separa en un punto $c$ cualquiera:

$$\int_{-\infty}^{\infty} f(x)\,\dd x = \int_{-\infty}^{c} f(x)\,\dd x + \int_{c}^{\infty} f(x)\,\dd x,$$

y converge solo si **ambas** convergen.

**Procedimiento.**

1. Reemplaza el extremo infinito por $t$ y escribe el límite.
2. Calcula la antiderivada (sustitución, partes, fracciones parciales…).
3. Evalúa en $t$ y en el otro extremo.
4. Calcula el límite cuando $t \to \pm\infty$ (con L'Hôpital si hace falta).

**Familia $p$.** $\int_{1}^{\infty} \frac{\dd x}{x^{p}}$ converge si $p > 1$ (vale $\frac{1}{p-1}$) y diverge si $p \le 1$.

**Notas.**

- Que $f(x) \to 0$ **no** basta para que converja: $\frac{1}{x}$ tiende a $0$ y su integral diverge.
- $\lim_{t\to\infty} t^{n}e^{-kt} = 0$ para $k > 0$: la exponencial domina a cualquier polinomio.
- No se puede escribir $\int_{-\infty}^{\infty} f = \lim_{t\to\infty}\int_{-t}^{t} f$ para decidir convergencia: con $f$ impar ese límite da $0$ aunque cada mitad diverja.`,
      terms: [
        { term: 'Integral impropia', def: r`Integral con un extremo infinito (o integrando no acotado), definida como un límite.` },
        { term: 'Converge', def: r`El límite existe y es un número real.` },
        { term: 'Diverge', def: r`El límite es $\pm\infty$ o no existe.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $p$ y mira cómo cambia la gráfica de $f(x) = x^{-p}$. **Predice** antes de mirar: ¿con $p = 0.9$ el área de $1$ a $1000$ será mayor o menor que con $p = 1.3$? Anota el área de $1$ a $1000$ para $p = 0.5, 0.9, 1.3, 1.7, 2.1$: a partir de cierto $p$ el área deja de crecer y se estabiliza cerca de $\frac{1}{p-1}$. Después toma $p = 1.3$ y aumenta el extremo mentalmente a $10^{6}$: ¿cuánto cambia el área?`,
      explore: {
        params: [{ name: 'p', label: 'p', min: 0.5, max: 3.3, step: 0.4, value: 1.7 }],
        graph: graph({
          x: [0, 10],
          y: [-0.2, 3],
          fns: [{ expr: 'x^(-p)', color: 'azul' }],
          areas: [{ expr: 'x^(-p)', from: 1, to: 10, color: 'azul' }],
          alt: `Gráfica de x elevado a menos p para x mayor que cero, con el área desde uno hasta diez sombreada. Cambia al mover p.`,
        }),
        readouts: [
          { label: r`Área de $1$ a $1000$`, expr: '(1000^(1 - p) - 1)/(1 - p)', decimals: 3 },
          { label: r`$\frac{1}{p-1}$ (límite si $p > 1$)`, expr: '1/(p - 1)', decimals: 3 },
        ],
        prompt: r`¿Para qué valores de $p$ el área de $1$ a $1000$ se parece al límite $\frac{1}{p-1}$? ¿Y para cuáles es mucho mayor?`,
      },
    },

    formulas: [
      r`\int_{a}^{\infty} f(x)\,\dd x = \lim_{t\to\infty}\int_{a}^{t} f(x)\,\dd x`,
      r`\int_{1}^{\infty} \frac{\dd x}{x^{p}} = \begin{cases}\dfrac{1}{p-1} & p > 1 \\ \text{diverge} & p \le 1\end{cases}`,
      r`\int_{0}^{\infty} e^{-kx}\,\dd x = \frac{1}{k} \quad (k > 0)`,
      r`\int_{-\infty}^{\infty} \frac{\dd x}{x^{2} + c^{2}} = \frac{\pi}{c}`,
    ],

    mistakes: [
      {
        wrong: r`$\int_{1}^{\infty} \frac{\dd x}{x} = 0$ porque $\frac{1}{x} \to 0$`,
        right: r`$\int_{1}^{\infty} \frac{\dd x}{x} = \lim_{t\to\infty}\ln t = \infty$ (diverge)`,
        why: r`Que el integrando tienda a $0$ no basta: hay que ver el límite de la **integral**, no del integrando. Con $p = 1$ el área crece, aunque lentamente.`,
      },
      {
        wrong: r`$\int_{-\infty}^{\infty} \frac{x}{x^{2}+1}\,\dd x = 0$ porque el integrando es impar`,
        right: r`$\int_{0}^{\infty} \frac{x}{x^{2}+1}\,\dd x = \infty$, así que la integral completa **no existe**`,
        why: r`La simetría solo cancela si cada mitad converge. Con $\infty - \infty$ no se puede cancelar.`,
      },
      {
        wrong: r`$\int_{1}^{\infty} \frac{\dd x}{x^{2}} = \left[-\frac{1}{x}\right]_{1}^{\infty} = -\infty - (-1)$`,
        right: r`$\lim_{t\to\infty}\left(-\frac{1}{t} + 1\right) = 0 + 1 = 1$`,
        why: r`Nunca sustituyas $\infty$ como si fuera un número: usa $t$ y toma el límite. Aquí $-\frac{1}{t} \to 0$, no $-\infty$.`,
      },
    ],

    realWorld: r`En física, el trabajo para alejar un objeto de la Tierra "hasta el infinito" es una integral impropia convergente; por eso existe la velocidad de escape. En probabilidad, la densidad de una variable debe integrar $1$ en toda la recta: es una integral impropia.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'exponencial-partes':
        return exponencialPartes(rng, level);
      case 'racional':
        return racional(rng, level);
      case 'doble-infinito':
        return dobleInfinito(rng, level);
      default:
        return potencia(rng, level);
    }
  },
});
