/**
 * Integrales impropias con discontinuidades (tipo 2): el integrando no está acotado
 * en un extremo o en un punto interior. Se definen con límites y se decide la
 * convergencia, también con el criterio de comparación.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';

const VARIANTS = ['potencia-cero', 'extremo-raiz', 'interior', 'comparacion'] as const;
type Variant = (typeof VARIANTS)[number];

const NOTE = 'Si converge, escribe su valor exacto. Si diverge, escribe inf (o -inf); si no existe, escribe dne.';

interface Inst {
  fTex: string;
  fEx: string;
  loTex: string;
  hiTex: string;
  lo: number | string;
  hi: number | string;
  answer: SimpleAnswer;
  answerLatex: string;
  steps: SolutionStep[];
  hints: string[];
  seconds: number;
  /** Oráculo alternativo (misma integral tras un cambio de variable). */
  oF?: string;
  oLo?: number | string;
  oHi?: number | string;
  /** Oráculo completo alternativo. */
  oracle?: Oracle;
}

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

function finish(variant: Variant, raw: Inst): Problem {
  const i: Inst = { ...raw, steps: raw.steps.map(tidyStep), hints: raw.hints.map(tidy) };
  return {
    variant,
    statement: r`Evalúa la integral impropia, o indica que diverge.

$$\int_{${i.loTex}}^{${i.hiTex}} ${i.fTex}\,\dd x$$

${NOTE}`,
    answer: i.answer,
    oracle: i.oracle ?? { kind: 'integral', f: i.oF ?? i.fEx, a: i.oLo ?? i.lo, b: i.oHi ?? i.hi },
    solution: i.steps,
    hints: i.hints,
    seconds: i.seconds,
    answerLatex: i.answerLatex,
  };
}

/** `1/x^(m/k)` en LaTeX, con `u` como radicando (por omisión `x`). */
function powTex(m: number, k: number, u = 'x'): string {
  if (k === 1) return m === 1 ? r`\frac{1}{${u}}` : u === 'x' ? r`\frac{1}{x^{${m}}}` : r`\frac{1}{\left(${u}\right)^{${m}}}`;
  const root = k === 2 ? r`\sqrt{` : r`\sqrt[${k}]{`;
  const inner = m === 1 ? u : u === 'x' ? r`x^{${m}}` : r`\left(${u}\right)^{${m}}`;
  return r`\frac{1}{${root}${inner}}}`;
}

const shift = (a: number): string => (a === 0 ? 'x' : `x - ${a}`);
const shiftEx = (a: number): string => (a === 0 ? 'x' : `(x - ${a})`);

/* -------------------------------------------------------------------------- */
/*  Potencias en 0: ∫₀ᵇ 1/x^p                                                  */
/* -------------------------------------------------------------------------- */

function potenciaCero(rng: Rng, level: Level): Problem {
  let m: number;
  let k: number;
  let s: number;
  const diverges = rng.bool(0.4);
  if (level === 1) {
    k = diverges ? 1 : 2;
    m = diverges ? rng.pick([1, 2]) : 1;
    s = rng.pick([1, 2, 3, 4, 5]);
  } else if (level === 2) {
    k = diverges ? rng.pick([1, 2]) : rng.pick([2, 3]);
    m = diverges ? (k === 1 ? rng.pick([1, 2, 3]) : 3) : k === 2 ? 1 : rng.pick([1, 2]);
    s = rng.pick([1, 2, 3]);
  } else {
    k = rng.pick([2, 3, 4]);
    if (diverges) m = rng.pick([k, k + 1]);
    else m = rng.int(1, k - 1);
    s = rng.pick([2, 3]);
  }
  const a = level === 3 && rng.bool(0.5) ? rng.int(1, 4) : 0;
  const bLen = s ** k;
  const b = a + bLen;
  const p = Frac.of(m, k);
  const e1 = Frac.of(k - m, k);
  const conv = m < k;
  const base = shift(a);
  const fTex = powTex(m, k, base);
  const fEx = `${shiftEx(a)}^(-${m}/${k})`;
  const expTex = fmt.num(e1);
  const bs = a === 0 ? 'x' : r`\left(x - ${a}\right)`;
  const ts = a === 0 ? 't' : r`\left(t - ${a}\right)`;
  const Ftex = r`\frac{${bs}^{${expTex}}}{${expTex}}`;
  const baseTex = a === 0 ? 'x' : `\\left(x - ${a}\\right)`;
  void baseTex;
  const t = a === 0 ? 't' : `t - ${a}`;
  const singular = `x = ${a}`;
  const steps: SolutionStep[] = [
    step(
      r`El integrando no está acotado en $${singular}$ (el extremo ${a === 0 ? 'izquierdo' : 'izquierdo'}): es una integral impropia de **tipo 2**. Se define con un límite desde la derecha: cambia $${a}$ por $t$ y haz $t \to ${a}^{+}$.`,
      r`\int_{${a}}^{${b}} f(x)\,\dd x = \lim_{t\to ${a}^{+}}\int_{t}^{${b}} f(x)\,\dd x`,
    ),
  ];
  let answer: SimpleAnswer;
  let latex: string;
  if (m === k) {
    steps.push(
      step(
        r`Aquí $p = 1$: la antiderivada es un logaritmo.`,
        r`\int \frac{\dd x}{${base}} = \ln\left|${base}\right|`,
      ),
      step(
        r`Evalúa entre $t$ y $${b}$. Cuando $t \to ${a}^{+}$, $\ln(${t}) \to -\infty$, así que $-\ln(${t}) \to +\infty$.`,
        r`\lim_{t\to ${a}^{+}}\Big[\ln ${bLen} - \ln(${t})\Big] = \infty`,
        { prompt: r`¿A qué tiende $\ln(${t})$ cuando $t \to ${a}^{+}$? Escribe -inf o inf.`, answer: ans.special('-inf') },
      ),
      step(r`La integral **diverge**.`, r`\int_{${a}}^{${b}} ${fTex}\,\dd x = \infty`),
    );
    answer = ans.special('inf');
    latex = r`\infty`;
  } else if (!conv) {
    steps.push(
      step(
        r`Escribe $${fTex}$ como $${bs}^{-${fmt.num(p)}}$ e intégrala con la regla de la potencia. Como $1 - p = ${expTex}$ es **negativo**, la antiderivada tiene el exponente negativo.`,
        r`\int ${bs}^{-${fmt.num(p)}}\dd x = ${Ftex}`,
        { prompt: r`Si escribes el integrando como $${bs}^{-p}$, ¿cuánto vale el exponente $1 - p$?`, answer: ans.frac(e1) },
      ),
      step(
        r`Evalúa entre $t$ y $${b}$. Cuando $t \to ${a}^{+}$, el término $${ts}^{${expTex}}$ tiene exponente negativo y **crece sin cota**.`,
        r`\lim_{t\to ${a}^{+}}\left[\frac{${bLen}^{${expTex}}}{${expTex}} - \frac{${ts}^{${expTex}}}{${expTex}}\right] = \infty`,
      ),
      step(
        r`El término que se resta, $-\frac{(\cdot)^{1-p}}{1-p}$, es positivo y crece sin cota: la integral **diverge**. Con $p \ge 1$, $\int_{0}^{b} \frac{\dd x}{x^{p}}$ siempre diverge.`,
        r`\int_{${a}}^{${b}} ${fTex}\,\dd x = \infty`,
      ),
    );
    answer = ans.special('inf');
    latex = r`\infty`;
  } else {
    const value = Frac.of(k * s ** (k - m), k - m);
    steps.push(
      step(
        r`Escribe $${fTex}$ como $${bs}^{-${fmt.num(p)}}$ e intégrala con la regla de la potencia. Como $1 - p = ${expTex} > 0$, el exponente es positivo.`,
        r`\int ${bs}^{-${fmt.num(p)}}\dd x = ${Ftex}`,
        { prompt: r`Si escribes el integrando como $${bs}^{-p}$, ¿cuánto vale el exponente $1 - p$?`, answer: ans.frac(e1) },
      ),
      step(
        r`Evalúa entre $t$ y $${b}$. Cuando $t \to ${a}^{+}$, el término $${ts}^{${expTex}}$ tiende a $0$ (exponente positivo).`,
        r`\lim_{t\to ${a}^{+}}\left[\frac{${bLen}^{${expTex}}}{${expTex}} - \frac{${ts}^{${expTex}}}{${expTex}}\right] = \frac{${bLen}^{${expTex}}}{${expTex}} - 0`,
      ),
      step(
        r`Calcula $${bLen}^{${expTex}}$ (es una raíz exacta) y divide entre el exponente.`,
        r`${bLen}^{${expTex}} = ${s ** (k - m)}, \qquad ${s ** (k - m)} \div ${expTex} = ${fmt.num(value)}`,
        { prompt: r`¿Cuánto vale $${bLen}^{${expTex}}$?`, answer: ans.num(s ** (k - m)) },
      ),
      step(r`La integral **converge**.`, r`\int_{${a}}^{${b}} ${fTex}\,\dd x = ${fmt.num(value)}`),
    );
    answer = ans.frac(value);
    latex = fmt.num(value);
  }
  return finish('potencia-cero', {
    fTex,
    fEx,
    loTex: String(a),
    hiTex: String(b),
    lo: a,
    hi: b,
    oF: conv ? `${k}*x^(${k - m - 1})` : undefined,
    oLo: conv ? 0 : undefined,
    oHi: conv ? s : undefined,
    answer,
    answerLatex: latex,
    steps,
    hints: [
      r`El integrando no está acotado en $x = ${a}$: reemplaza ese extremo por $t$ y toma $t \to ${a}^{+}$.`,
      r`Recuerda: $\int_{0}^{b} \frac{\dd x}{x^{p}}$ converge si $p < 1$ y diverge si $p \ge 1$. Aquí $p = ${fmt.num(p)}$.`,
    ],
    seconds: level === 3 ? 150 : 100,
  });
}

/* -------------------------------------------------------------------------- */
/*  Discontinuidad en un extremo: raíces, arcoseno, logaritmo                  */
/* -------------------------------------------------------------------------- */

function extremoRaiz(rng: Rng, level: Level): Problem {
  type Kind = 'rootL' | 'rootR' | 'arcsen' | 'xRoot' | 'ln' | 'logDiv' | 'sqDiv' | 'tan';
  const kinds: Kind[] = level === 1 ? ['rootL', 'rootL', 'rootR', 'logDiv'] : level === 2 ? ['rootR', 'arcsen', 'xRoot', 'sqDiv', 'logDiv'] : ['ln', 'xRoot', 'arcsen', 'tan', 'ln'];
  const kind = rng.pick(kinds);
  let i: Inst;
  if (kind === 'rootL' || kind === 'rootR') {
    const s = rng.pick([1, 2, 3, 4]);
    const left = kind === 'rootL';
    const c = rng.pick([1, 2, 3, 4, 5]);
    const lo = left ? c : c - s * s;
    const hi = left ? c + s * s : c;
    const g = left ? `x - ${c}` : `${c} - x`;
    const u = left ? 'x - ' + c : c + ' - x';
    void u;
    const ge = left ? `x - ${c}` : `${c} - x`;
    const singTex = left ? String(lo) : String(hi);
    i = {
      fTex: r`\frac{1}{\sqrt{${g}}}`,
      fEx: `1/sqrt(${ge})`,
      oracle: { kind: 'integral', f: '2', a: 0, b: s }, // tras u = √(x − c): el integrando se vuelve 2
      loTex: String(lo),
      hiTex: String(hi),
      lo,
      hi,
      answer: ans.num(2 * s),
      answerLatex: String(2 * s),
      steps: [
        step(
          r`El integrando no está acotado en $x = ${singTex}$, un extremo del intervalo: la integral es impropia de **tipo 2**. Se reemplaza ese extremo por $t$ y se toma el límite ${left ? r`$t \to ${lo}^{+}$` : r`$t \to ${hi}^{-}$`}.`,
          left
            ? r`\int_{${lo}}^{${hi}} f(x)\,\dd x = \lim_{t\to ${lo}^{+}}\int_{t}^{${hi}} f(x)\,\dd x`
            : r`\int_{${lo}}^{${hi}} f(x)\,\dd x = \lim_{t\to ${hi}^{-}}\int_{${lo}}^{t} f(x)\,\dd x`,
        ),
        step(
          left ? r`Sustituye $u = x - ${c}$ ($\dd u = \dd x$): es $\int u^{-1/2}\,\dd u = 2\sqrt{u}$.` : r`Sustituye $u = ${c} - x$ ($\dd u = -\dd x$): es $-\int u^{-1/2}\,\dd u = -2\sqrt{u}$.`,
          left ? r`\int \frac{\dd x}{\sqrt{${g}}} = 2\sqrt{${g}}` : r`\int \frac{\dd x}{\sqrt{${g}}} = -2\sqrt{${g}}`,
          { prompt: r`Si $u = ${g}$, ¿cuánto vale $\dd u$ en términos de $\dd x$? Escribe el coeficiente de $\dd x$.`, answer: ans.num(left ? 1 : -1) },
        ),
        step(
          left
            ? r`Evalúa entre $t$ y $${hi}$. Cuando $t \to ${lo}^{+}$, $\sqrt{t - ${c}} \to 0$.`
            : r`Evalúa entre $${lo}$ y $t$. Cuando $t \to ${hi}^{-}$, $\sqrt{${c} - t} \to 0$.`,
          left
            ? r`\lim_{t\to ${lo}^{+}}\Big[2\sqrt{${hi - c}} - 2\sqrt{t - ${c}}\Big] = 2\cdot ${s} - 0`
            : r`\lim_{t\to ${hi}^{-}}\Big[-2\sqrt{${c} - t} + 2\sqrt{${c - lo}}\Big] = 0 + 2\cdot ${s}`,
        ),
        step(r`La integral **converge**.`, r`\int_{${lo}}^{${hi}} \frac{\dd x}{\sqrt{${g}}} = ${2 * s}`),
      ],
      hints: [r`El problema está en $x = ${singTex}$: reemplázalo por $t$ y toma el límite lateral.`, r`La antiderivada de $\frac{1}{\sqrt{u}}$ es $2\sqrt{u}$.`],
      seconds: 110,
    };
  } else if (kind === 'arcsen') {
    const a = rng.pick([1, 2, 3, 4, 5]);
    const ar = a === 1 ? 'x' : `\\frac{x}{${a}}`;
    i = {
      fTex: r`\frac{1}{\sqrt{${a * a} - x^{2}}}`,
      fEx: `1/sqrt(${a * a} - x^2)`,
      oracle: { kind: 'integral', f: '1', a: 0, b: 'pi/2' }, // tras x = a sen θ
      loTex: '0',
      hiTex: String(a),
      lo: 0,
      hi: a,
      oF: undefined,
      answer: ans.exact('pi/2'),
      answerLatex: r`\frac{\pi}{2}`,
      steps: [
        step(
          r`El integrando no está acotado en $x = ${a}$ (ahí $${a * a} - x^{2} = 0$): integral impropia de **tipo 2**. Reemplaza el extremo $${a}$ por $t$ y haz $t \to ${a}^{-}$.`,
          r`\int_{0}^{${a}} f(x)\,\dd x = \lim_{t\to ${a}^{-}}\int_{0}^{t} f(x)\,\dd x`,
        ),
        step(
          r`Reconoce la forma $\frac{1}{\sqrt{a^{2} - x^{2}}}$ con $a = ${a}$: su antiderivada es $\operatorname{arcsen}\frac{x}{a}$.`,
          r`\int \frac{\dd x}{\sqrt{${a * a} - x^{2}}} = \operatorname{arcsen}${ar === 'x' ? ' x' : ar}`,
        ),
        step(
          r`Evalúa entre $0$ y $t$. Cuando $t \to ${a}^{-}$, $\frac{t}{${a}} \to 1$ y $\operatorname{arcsen} 1 = \frac{\pi}{2}$.`,
          r`\lim_{t\to ${a}^{-}}\left[\operatorname{arcsen}${a === 1 ? ' t' : r`\frac{t}{${a}}`} - \operatorname{arcsen} 0\right] = \frac{\pi}{2} - 0`,
          { prompt: r`¿Cuánto vale $\operatorname{arcsen} 1$? (escribe π como pi)`, answer: ans.exact('pi/2') },
        ),
        step(r`La integral **converge**.`, r`\int_{0}^{${a}} \frac{\dd x}{\sqrt{${a * a} - x^{2}}} = \frac{\pi}{2}`),
      ],
      hints: [r`Reconoce la derivada del arcoseno: $\frac{1}{\sqrt{a^{2} - x^{2}}}$.`, r`El resultado no depende de $a$: al evaluar en el límite, el argumento del arcoseno llega a $1$.`],
      seconds: 120,
    };
  } else if (kind === 'xRoot') {
    const a = rng.pick([1, 2, 3, 4, 5]);
    i = {
      fTex: r`\frac{x}{\sqrt{${a * a} - x^{2}}}`,
      fEx: `x/sqrt(${a * a} - x^2)`,
      oracle: { kind: 'integral', f: `${a}*sin(x)`, a: 0, b: 'pi/2' }, // tras x = a sen θ
      loTex: '0',
      hiTex: String(a),
      lo: 0,
      hi: a,
      answer: ans.num(a),
      answerLatex: String(a),
      steps: [
        step(
          r`El integrando no está acotado en $x = ${a}$ (el denominador se anula): integral impropia de **tipo 2**. Haz $t \to ${a}^{-}$.`,
          r`\int_{0}^{${a}} f(x)\,\dd x = \lim_{t\to ${a}^{-}}\int_{0}^{t} f(x)\,\dd x`,
        ),
        step(
          r`Sustituye $u = ${a * a} - x^{2}$: $\dd u = -2x\,\dd x$, así que $x\,\dd x = -\frac{1}{2}\dd u$.`,
          r`\int \frac{x\,\dd x}{\sqrt{${a * a} - x^{2}}} = -\frac{1}{2}\int u^{-1/2}\,\dd u = -\sqrt{u} = -\sqrt{${a * a} - x^{2}}`,
          { prompt: r`Si $u = ${a * a} - x^{2}$ y $x\,\dd x = k\,\dd u$, ¿cuánto vale $k$?`, answer: ans.frac(-1, 2) },
        ),
        step(
          r`Evalúa entre $0$ y $t$. Cuando $t \to ${a}^{-}$, $\sqrt{${a * a} - t^{2}} \to 0$.`,
          r`\lim_{t\to ${a}^{-}}\Big[-\sqrt{${a * a} - t^{2}} + \sqrt{${a * a}}\Big] = 0 + ${a}`,
        ),
        step(r`La integral **converge**. (Aunque el integrando se dispara en $x = ${a}$, el área sigue siendo finita.)`, r`\int_{0}^{${a}} \frac{x\,\dd x}{\sqrt{${a * a} - x^{2}}} = ${a}`),
      ],
      hints: [r`El numerador $x$ es (salvo una constante) la derivada de $${a * a} - x^{2}$: sustituye $u = ${a * a} - x^{2}$.`, r`Evalúa con límite lateral en $x = ${a}$.`],
      seconds: 130,
    };
  } else if (kind === 'ln') {
    const lnDen = rng.pick([[2, 1], [3, 1], [3, 2]] as const);
    const [k, m] = lnDen;
    const val = Frac.of(-(k * k), (k - m) * (k - m));
    const q = Frac.of(k - m, k);
    const qTex = fmt.num(q);
    const fTex = r`${powTex(m, k)}\ln x`;
    i = {
      fTex: r`\frac{\ln x}{${k === 2 ? r`\sqrt{x}` : r`\sqrt[${k}]{x${m === 1 ? '' : `^{${m}}`}}`}}`,
      fEx: `ln(x)/x^(${m}/${k})`,
      oracle: { kind: 'value', expr: val.toExpr() },
      loTex: '0',
      hiTex: '1',
      lo: 0,
      hi: 1,
      answer: ans.frac(val),
      answerLatex: fmt.num(val),
      steps: [
        step(
          r`El integrando no está acotado en $x = 0$ (ahí $\ln x \to -\infty$ y el denominador $\to 0$): integral impropia de **tipo 2**. Haz $t \to 0^{+}$.`,
          r`\int_{0}^{1} f(x)\,\dd x = \lim_{t\to 0^{+}}\int_{t}^{1} f(x)\,\dd x`,
        ),
        step(
          r`Integra por partes: $u = \ln x$ (su derivada es sencilla) y $\dd v = x^{-${fmt.num(Frac.of(m, k))}}\,\dd x$, con $v = \frac{x^{${qTex}}}{${qTex}}$.`,
          r`\int x^{-${fmt.num(Frac.of(m, k))}}\ln x\,\dd x = \frac{x^{${qTex}}\ln x}{${qTex}} - \frac{x^{${qTex}}}{${qTex}^{\,2}}`.replace(`${qTex}^{\\,2}`, `\\left(${qTex}\\right)^{2}`),
          { prompt: r`Si $u = \ln x$, ¿cuánto vale $\dd u$ en términos de $x$ (coeficiente de $\dd x$)?`, answer: ans.expr('1/x') },
        ),
        step(
          r`Evalúa entre $t$ y $1$. En $x = 1$, $\ln 1 = 0$. Cuando $t \to 0^{+}$, $t^{${qTex}}\ln t \to 0$ (la potencia positiva gana al logaritmo; se ve con L'Hôpital) y $t^{${qTex}} \to 0$.`,
          r`\lim_{t\to 0^{+}}\left[\left(0 - \frac{1}{\left(${qTex}\right)^{2}}\right) - \left(\frac{t^{${qTex}}\ln t}{${qTex}} - \frac{t^{${qTex}}}{\left(${qTex}\right)^{2}}\right)\right] = -\frac{1}{\left(${qTex}\right)^{2}} - 0`,
        ),
        step(r`La integral **converge** (es negativa porque $\ln x < 0$ en $(0, 1)$).`, r`\int_{0}^{1} ${fTex.length > 0 ? r`\frac{\ln x}{${k === 2 ? r`\sqrt{x}` : r`\sqrt[${k}]{x${m === 1 ? '' : `^{${m}}`}}`}}` : ''}\,\dd x = ${fmt.num(val)}`),
      ],
      hints: [r`Elige $u = \ln x$ y $\dd v = x^{-${fmt.num(Frac.of(m, k))}}\,\dd x$.`, r`En $x = 1$ el logaritmo se anula; en $0^{+}$, $t^{q}\ln t \to 0$ si $q > 0$.`],
      seconds: 220,
    };
  } else if (kind === 'logDiv' || kind === 'sqDiv') {
    const c = rng.pick([0, 1, 2, 3]);
    const len = rng.pick([1, 2, 3, 4]);
    const sq = kind === 'sqDiv';
    const g = c === 0 ? 'x' : `x - ${c}`;
    const g2 = c === 0 ? 'x^{2}' : r`\left(${g}\right)^{2}`;
    i = {
      fTex: sq ? r`\frac{1}{${g2}}` : r`\frac{1}{${g}}`,
      fEx: sq ? `1/(${g})^2` : `1/(${g})`,
      loTex: String(c),
      hiTex: String(c + len),
      lo: c,
      hi: c + len,
      answer: ans.special('inf'),
      answerLatex: r`\infty`,
      steps: [
        step(
          r`El integrando no está acotado en $x = ${c}$: integral impropia de **tipo 2**. Haz $t \to ${c}^{+}$.`,
          r`\int_{${c}}^{${c + len}} f(x)\,\dd x = \lim_{t\to ${c}^{+}}\int_{t}^{${c + len}} f(x)\,\dd x`,
        ),
        sq
          ? step(r`Integra: $\int \frac{\dd x}{${g2}} = -\frac{1}{${g}}$.`, r`\lim_{t\to ${c}^{+}}\left[-\frac{1}{${len}} + \frac{1}{${c === 0 ? 't' : `t - ${c}`}}\right]`)
          : step(r`Integra: es un logaritmo.`, r`\lim_{t\to ${c}^{+}}\Big[\ln ${len} - \ln\left(${c === 0 ? 't' : `t - ${c}`}\right)\Big]`),
        step(
          sq
            ? r`Cuando $t \to ${c}^{+}$, $\frac{1}{${c === 0 ? 't' : `t - ${c}`}} \to +\infty$: la integral **diverge**.`
            : r`Cuando $t \to ${c}^{+}$, $\ln(${c === 0 ? 't' : `t - ${c}`}) \to -\infty$, así que $-\ln(\cdot) \to +\infty$: la integral **diverge**.`,
          r`\int_{${c}}^{${c + len}} ${sq ? r`\frac{\dd x}{${g2}}` : r`\frac{\dd x}{${g}}`} = \infty`,
          { prompt: r`¿Converge o diverge? Escribe inf si diverge.`, answer: ans.special('inf') },
        ),
      ],
      hints: [r`El problema está en $x = ${c}$: usa un límite lateral.`, sq ? r`Con exponente $2 \ge 1$ la integral diverge.` : r`Es la familia $\frac{1}{x^{p}}$ con $p = 1$: diverge.`],
      seconds: 100,
    };
  } else {
    i = {
      fTex: r`\tan x`,
      fEx: 'tan(x)',
      loTex: '0',
      hiTex: r`\frac{\pi}{2}`,
      lo: 0,
      hi: 'pi/2',
      answer: ans.special('inf'),
      answerLatex: r`\infty`,
      steps: [
        step(
          r`$\tan x$ no está acotada en $x = \frac{\pi}{2}$ (ahí $\cos x = 0$): integral impropia de **tipo 2**. Haz $t \to \frac{\pi}{2}^{-}$.`,
          r`\int_{0}^{\pi/2} \tan x\,\dd x = \lim_{t\to\pi/2^{-}}\int_{0}^{t} \tan x\,\dd x`,
        ),
        step(
          r`Integra con $u = \cos x$: $\int \tan x\,\dd x = -\ln\left|\cos x\right|$.`,
          r`\lim_{t\to\pi/2^{-}}\Big[-\ln\left(\cos t\right) + \ln\left(\cos 0\right)\Big] = \lim_{t\to\pi/2^{-}}-\ln\left(\cos t\right)`,
          { prompt: r`¿Cuánto vale $\cos 0$?`, answer: ans.num(1) },
        ),
        step(
          r`Cuando $t \to \frac{\pi}{2}^{-}$, $\cos t \to 0^{+}$, así que $\ln(\cos t) \to -\infty$ y $-\ln(\cos t) \to +\infty$: la integral **diverge**.`,
          r`\int_{0}^{\pi/2} \tan x\,\dd x = \infty`,
        ),
      ],
      hints: [r`$\tan x = \frac{\sen x}{\cos x}$ y el denominador se anula en $\frac{\pi}{2}$.`, r`Con $u = \cos x$ se obtiene un logaritmo.`],
      seconds: 130,
    };
  }
  return finish('extremo-raiz', i);
}

/* -------------------------------------------------------------------------- */
/*  Discontinuidad interior                                                    */
/* -------------------------------------------------------------------------- */

function interior(rng: Rng, level: Level): Problem {
  type Kind = 'abs' | 'abs2' | 'sqInv' | 'inv' | 'sqShift';
  const kinds: Kind[] = level === 1 ? ['sqInv', 'inv', 'abs'] : level === 2 ? ['abs', 'sqInv', 'sqShift', 'inv'] : ['abs2', 'sqShift', 'abs', 'inv'];
  const kind = rng.pick(kinds);
  const splitText = (c: number): string =>
    r`La función no está acotada en $x = ${c}$, un punto **interior** del intervalo. No se puede aplicar el Teorema Fundamental directamente: separa la integral en ese punto, y cada mitad es impropia de tipo 2. La integral converge solo si **ambas** mitades convergen.`;
  let i: Inst;
  if (kind === 'sqInv' || kind === 'sqShift') {
    const c = kind === 'sqInv' ? 0 : rng.pick([1, 2, 3]);
    const lo = c - rng.pick([1, 2]);
    const hi = c + rng.pick([1, 2, 3]);
    const g = c === 0 ? 'x' : `x - ${c}`;
    const g2 = c === 0 ? 'x^{2}' : r`\left(${g}\right)^{2}`;
    const ge = c === 0 ? 'x' : `(x - ${c})`;
    const F = (v: number): string => `-\\frac{1}{${v === 0 ? '' : ''}${g}}`;
    void F;
    i = {
      fTex: r`\frac{1}{${g2}}`,
      fEx: `1/${ge}^2`,
      loTex: String(lo),
      hiTex: String(hi),
      lo,
      hi,
      answer: ans.special('inf'),
      answerLatex: r`\infty`,
      steps: [
        step(splitText(c), r`\int_{${lo}}^{${hi}} \frac{\dd x}{${g2}} = \int_{${lo}}^{${c}} \frac{\dd x}{${g2}} + \int_{${c}}^{${hi}} \frac{\dd x}{${g2}}`),
        step(
          r`Estudia la mitad derecha. Su antiderivada es $-\frac{1}{${g}}$ y, con $t \to ${c}^{+}$, $\frac{1}{${c === 0 ? 't' : `t - ${c}`}} \to +\infty$.`,
          r`\int_{${c}}^{${hi}} \frac{\dd x}{${g2}} = \lim_{t\to ${c}^{+}}\left[-\frac{1}{${hi - c}} + \frac{1}{${c === 0 ? 't' : `t - ${c}`}}\right] = \infty`,
          { prompt: r`¿Converge la mitad derecha? Escribe inf si diverge.`, answer: ans.special('inf') },
        ),
        step(
          r`Una mitad diverge, así que la integral completa **diverge**. Atención: si aplicaras el Teorema Fundamental "a ciegas" obtendrías $\left[-\frac{1}{${g}}\right]_{${lo}}^{${hi}}$, un número **negativo**, pero la integral de una función positiva no puede ser negativa.`,
          r`\int_{${lo}}^{${hi}} \frac{\dd x}{${g2}} = \infty`,
        ),
      ],
      hints: [r`Separa en $x = ${c}$, donde el integrando no está acotado.`, r`Con $\frac{1}{x^{2}}$ ($p = 2 \ge 1$) cada mitad diverge.`],
      seconds: 130,
    };
  } else if (kind === 'inv') {
    const a = rng.pick([1, 2, 3]);
    const b = rng.pick([1, 2, 3, 4]);
    i = {
      fTex: r`\frac{1}{x}`,
      fEx: '1/x',
      loTex: String(-a),
      hiTex: String(b),
      lo: -a,
      hi: b,
      answer: ans.special('dne'),
      answerLatex: r`\text{diverge}`,
      steps: [
        step(splitText(0), r`\int_{${-a}}^{${b}} \frac{\dd x}{x} = \int_{${-a}}^{0} \frac{\dd x}{x} + \int_{0}^{${b}} \frac{\dd x}{x}`),
        step(
          r`La mitad derecha: $\int_{0}^{${b}} \frac{\dd x}{x} = \lim_{t\to 0^{+}}\left[\ln ${b} - \ln t\right] = \infty$. Es la familia $\frac{1}{x^{p}}$ con $p = 1$.`,
          r`\int_{0}^{${b}} \frac{\dd x}{x} = \infty`,
          { prompt: r`¿Converge la mitad derecha? Escribe inf si diverge.`, answer: ans.special('inf') },
        ),
        step(
          r`La mitad izquierda también diverge (a $-\infty$). Con una mitad divergente la integral **no converge**; no se puede "compensar" $\infty - \infty$. Con el Teorema Fundamental a ciegas saldría $\ln${b === a ? ' 1' : ''}$ ${b === a ? '= 0' : ''}$, un valor falso.`.replace(' $ ', ' ').replace('$ $', '$'),
          r`\int_{${-a}}^{${b}} \frac{\dd x}{x}\ \text{no existe}`,
        ),
      ],
      hints: [r`El integrando no está acotado en $x = 0$, que está dentro del intervalo.`, r`Separa en $0$ y revisa las dos mitades.`],
      seconds: 130,
    };
    i.steps[2] = step(
      r`La mitad izquierda diverge a $-\infty$. Con una mitad divergente la integral **no converge**, y como una mitad va a $+\infty$ y la otra a $-\infty$, no existe: no se pueden "compensar" los infinitos.`,
      r`\int_{${-a}}^{${b}} \frac{\dd x}{x}\ \text{no existe}`,
    );
  } else if (kind === 'abs') {
    const s1 = rng.pick([1, 2, 3]);
    const s2 = rng.pick([1, 2, 3, 4]);
    const lo = -(s1 * s1);
    const hi = s2 * s2;
    i = {
      fTex: r`\frac{1}{\sqrt{|x|}}`,
      fEx: '1/sqrt(abs(x))',
      oracle: { kind: 'value', expr: `${2 * (s1 + s2)}` },
      loTex: String(lo),
      hiTex: String(hi),
      lo,
      hi,
      answer: ans.num(2 * (s1 + s2)),
      answerLatex: String(2 * (s1 + s2)),
      steps: [
        step(splitText(0), r`\int_{${lo}}^{${hi}} \frac{\dd x}{\sqrt{|x|}} = \int_{${lo}}^{0} \frac{\dd x}{\sqrt{-x}} + \int_{0}^{${hi}} \frac{\dd x}{\sqrt{x}}`),
        step(
          r`Mitad derecha: $\int_{0}^{${hi}} x^{-1/2}\,\dd x = \left[2\sqrt{x}\right]_{0}^{${hi}} = 2\sqrt{${hi}}$ (el límite en $0^{+}$ de $2\sqrt{t}$ es $0$): **converge**.`,
          r`\int_{0}^{${hi}} \frac{\dd x}{\sqrt{x}} = 2\cdot ${s2} = ${2 * s2}`,
          { prompt: r`¿Cuánto vale $\int_{0}^{${hi}} \frac{\dd x}{\sqrt{x}}$?`, answer: ans.num(2 * s2) },
        ),
        step(
          r`Mitad izquierda: con $u = -x$ ($\dd u = -\dd x$) es la misma integral sobre $[0, ${s1 * s1}]$ (el integrando es **par**).`,
          r`\int_{${lo}}^{0} \frac{\dd x}{\sqrt{-x}} = \int_{0}^{${s1 * s1}} \frac{\dd u}{\sqrt{u}} = 2\sqrt{${s1 * s1}} = ${2 * s1}`,
        ),
        step(r`Las dos mitades convergen: se suman.`, r`\int_{${lo}}^{${hi}} \frac{\dd x}{\sqrt{|x|}} = ${2 * s1} + ${2 * s2} = ${2 * (s1 + s2)}`),
      ],
      hints: [r`El integrando no está acotado en $x = 0$: separa la integral allí.`, r`$\int_{0}^{b} x^{-1/2}\,\dd x = 2\sqrt{b}$; en la mitad negativa, el integrando es par.`],
      seconds: 150,
    };
  } else {
    const s1 = rng.pick([1, 2, 3]);
    const s2 = rng.pick([1, 2, 3]);
    const c = s1 * s1;
    const hi = c + s2 * s2;
    i = {
      fTex: r`\frac{1}{\sqrt{|x - ${c}|}}`,
      fEx: `1/sqrt(abs(x - ${c}))`,
      oracle: { kind: 'value', expr: `${2 * (s1 + s2)}` },
      loTex: '0',
      hiTex: String(hi),
      lo: 0,
      hi,
      answer: ans.num(2 * (s1 + s2)),
      answerLatex: String(2 * (s1 + s2)),
      steps: [
        step(splitText(c), r`\int_{0}^{${hi}} \frac{\dd x}{\sqrt{|x - ${c}|}} = \int_{0}^{${c}} \frac{\dd x}{\sqrt{${c} - x}} + \int_{${c}}^{${hi}} \frac{\dd x}{\sqrt{x - ${c}}}`),
        step(
          r`Mitad derecha: con $u = x - ${c}$, $\int_{${c}}^{${hi}} \frac{\dd x}{\sqrt{x - ${c}}} = \left[2\sqrt{x - ${c}}\right]_{${c}}^{${hi}} = 2\sqrt{${hi - c}}$.`,
          r`\int_{${c}}^{${hi}} \frac{\dd x}{\sqrt{x - ${c}}} = 2\cdot ${s2} = ${2 * s2}`,
          { prompt: r`¿Cuánto vale la mitad derecha?`, answer: ans.num(2 * s2) },
        ),
        step(
          r`Mitad izquierda: con $u = ${c} - x$ ($\dd u = -\dd x$), $\int_{0}^{${c}} \frac{\dd x}{\sqrt{${c} - x}} = \left[-2\sqrt{${c} - x}\right]_{0}^{${c}} = 2\sqrt{${c}}$.`,
          r`\int_{0}^{${c}} \frac{\dd x}{\sqrt{${c} - x}} = 2\cdot ${s1} = ${2 * s1}`,
        ),
        step(r`Las dos mitades convergen: se suman.`, r`\int_{0}^{${hi}} \frac{\dd x}{\sqrt{|x - ${c}|}} = ${2 * s1} + ${2 * s2} = ${2 * (s1 + s2)}`),
      ],
      hints: [r`El integrando no está acotado en $x = ${c}$, que está entre $0$ y $${hi}$: separa allí.`, r`En cada mitad el valor absoluto se abre con el signo correcto.`],
      seconds: 170,
    };
  }
  return finish('interior', i);
}

/* -------------------------------------------------------------------------- */
/*  Criterio de comparación (opción múltiple: se evalúa el razonamiento)       */
/* -------------------------------------------------------------------------- */

const OPT_CONV = 'El criterio garantiza que la integral **converge**.';
const OPT_DIV = 'El criterio garantiza que la integral **diverge**.';
const OPT_NONE = 'Con esta $g$ el criterio no garantiza ni convergencia ni divergencia.';

function comparacion(rng: Rng, level: Level): Problem {
  // h acotada por 1: arriba (≤ 1) o abajo (≥ 1) en (0, 1].
  const below = [
    { tex: r`e^{-x}`, why: r`$0 < e^{-x} \le 1$` },
    { tex: r`\frac{1}{1 + x}`, why: r`$0 < \frac{1}{1 + x} \le 1$` },
    { tex: r`\frac{1}{1 + x^{2}}`, why: r`$0 < \frac{1}{1 + x^{2}} \le 1$` },
    { tex: r`\cos x`, why: r`$0 < \cos x \le 1$` },
  ];
  const above = [
    { tex: r`e^{x}`, why: r`$e^{x} \ge 1$` },
    { tex: r`1 + x`, why: r`$1 + x \ge 1$` },
    { tex: r`1 + x^{2}`, why: r`$1 + x^{2} \ge 1$` },
    { tex: r`2 + \cos x`, why: r`$2 + \cos x \ge 1$` },
  ];
  const isBelow = rng.bool();
  const h = rng.pick(isBelow ? below : above);
  const ps: Frac[] =
    level === 1
      ? [Frac.of(1, 2), Frac.of(1, 1), Frac.of(3, 2)]
      : level === 2
        ? [Frac.of(1, 3), Frac.of(2, 3), Frac.of(3, 4), Frac.of(1, 1), Frac.of(3, 2), Frac.of(2, 1)]
        : [Frac.of(1, 3), Frac.of(2, 3), Frac.of(3, 4), Frac.of(4, 5), Frac.of(1, 1), Frac.of(5, 4), Frac.of(3, 2), Frac.of(2, 1)];
  const p = rng.pick(ps);
  const gConv = p.cmp(Frac.of(1, 1)) < 0;
  const pTex = (q: Frac): string => (q.d === 1 ? (q.n === 1 ? r`x` : r`x^{${q.n}}`) : r`x^{${fmt.num(q)}}`);
  const gTex = r`\frac{1}{${pTex(p)}}`;
  const fTex = r`\frac{${h.tex}}{${pTex(p)}}`;
  const rel = isBelow ? r`\le` : r`\ge`;
  let correct: string;
  let why: string;
  if (isBelow && gConv) {
    correct = OPT_CONV;
    why = r`Como $0 < f(x) \le g(x)$ y $\int_{0}^{1} g$ converge ($p = ${fmt.num(p)} < 1$), por comparación $\int_{0}^{1} f$ **converge**.`;
  } else if (!isBelow && !gConv) {
    correct = OPT_DIV;
    why = r`Como $f(x) \ge g(x) > 0$ y $\int_{0}^{1} g$ diverge ($p = ${fmt.num(p)} \ge 1$), por comparación $\int_{0}^{1} f$ **diverge**.`;
  } else if (isBelow) {
    correct = OPT_NONE;
    why = r`$f \le g$ pero $\int_{0}^{1} g$ **diverge** ($p = ${fmt.num(p)} \ge 1$). Ser menor que algo que diverge no dice nada: $f$ podría converger o divergir.`;
  } else {
    correct = OPT_NONE;
    why = r`$f \ge g$ pero $\int_{0}^{1} g$ **converge** ($p = ${fmt.num(p)} < 1$). Ser mayor que algo que converge no dice nada: $f$ podría converger o divergir.`;
  }
  const options = [OPT_CONV, OPT_DIV, OPT_NONE];
  const steps: SolutionStep[] = [
    step(
      r`Compara con $g(x) = ${gTex}$. Como ${h.why} en $(0, 1]$, se cumple $f(x) ${rel} g(x)$.`,
      r`0 < ${isBelow ? 'f(x)' : 'g(x)'} \le ${isBelow ? 'g(x)' : 'f(x)'}`.replace('0 < g(x) \\le f(x)', '0 < g(x) \\le f(x)'),
    ),
    step(
      r`Decide qué hace $\int_{0}^{1} g$: es la familia $\frac{1}{x^{p}}$ con $p = ${fmt.num(p)}$, que **${gConv ? 'converge' : 'diverge'}** en $0$ (converge si $p < 1$, diverge si $p \ge 1$).`,
      r`\int_{0}^{1} ${gTex}\,\dd x\ \text{${gConv ? 'converge' : 'diverge'}}`,
      { prompt: r`Verdadero o falso: $\int_{0}^{1} ${gTex}\,\dd x$ converge.`, answer: ans.trueFalse(gConv) },
    ),
    step(why),
  ];
  return {
    variant: 'comparacion',
    statement: r`Considera $f(x) = ${fTex}$ en $(0, 1]$, que no está acotada en $x = 0$. Para $0 < x \le 1$ se cumple $f(x) ${rel} g(x)$, con $g(x) = ${gTex}$. Usando únicamente esta comparación con $g$, ¿qué garantiza el criterio de comparación sobre $\int_{0}^{1} f(x)\,\dd x$?`,
    answer: ans.choice(options, options.indexOf(correct)),
    seconds: 80,
    hints: [
      r`Primero decide si $\int_{0}^{1} \frac{\dd x}{x^{p}}$ converge o diverge con $p = ${fmt.num(p)}$.`,
      r`El criterio solo concluye en dos casos: menor que algo que converge, o mayor que algo que diverge.`,
    ],
    solution: steps.map(tidyStep),
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/impropias-discontinuas',

  lesson: {
    intro: r`Una integral también es **impropia** cuando el integrando se dispara (no está acotado) en un extremo del intervalo o en un punto interior. Ejemplo: $\int_{0}^{4} \frac{\dd x}{\sqrt{x}}$ no es una integral ordinaria porque $\frac{1}{\sqrt{x}}$ no está definida en $0$. Se define con un límite lateral: $\int_{0}^{4} \frac{\dd x}{\sqrt{x}} = \lim_{t\to 0^{+}}\int_{t}^{4} \frac{\dd x}{\sqrt{x}}$. La familia clave es $\int_{0}^{b} \frac{\dd x}{x^{p}}$: converge si $p < 1$ y diverge si $p \ge 1$ (justo al revés que en el infinito).`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = \frac{1}{\sqrt{x}}$: se dispara hacia arriba al acercarse a $x = 0$. Aun así, el área \azul{sombreada} entre $0$ y $4$ es finita: $\int_{0}^{4} \frac{\dd x}{\sqrt{x}} = \left[2\sqrt{x}\right]_{0}^{4} = 4$. En cambio, \rojo{$\frac{1}{x}$} se dispara tan rápido que su área junto a $0$ crece sin cota. Cuando el punto problemático está **dentro** del intervalo, se parte la integral allí y cada mitad debe converger.`,
      figures: [
        {
          figure: graph({
            x: [-0.3, 4.5],
            y: [-0.3, 6],
            fns: [{ expr: '1/sqrt(x)', color: 'azul' }],
            areas: [{ expr: '1/sqrt(x)', from: 0.03, to: 4, color: 'azul' }],
            alt: `Gráfica de uno entre raíz de x, que se dispara hacia arriba cerca de x igual a cero y decrece hacia la derecha. El área bajo la curva entre cero y cuatro está sombreada y es finita.`,
          }),
          caption: r`\azul{$\frac{1}{\sqrt{x}}$} se dispara en $0$, pero el área hasta $x = 4$ es finita ($4$).`,
        },
        {
          figure: graph({
            x: [-0.3, 4.5],
            y: [-0.3, 6],
            fns: [
              { expr: '1/x', color: 'rojo' },
              { expr: '1/sqrt(x)', color: 'azul' },
            ],
            alt: `Dos curvas que se disparan cerca de x igual a cero: uno entre x en rojo, que sube más rápido, y uno entre raíz de x en azul. A la derecha de x igual a uno, la roja queda por debajo de la azul.`,
          }),
          caption: r`Cerca de $0$, \rojo{$\frac{1}{x}$} sube más rápido que \azul{$\frac{1}{\sqrt{x}}$}: su área diverge.`,
        },
        {
          figure: table({
            headers: [r`Integral`, r`Resultado`, r`Conclusión`],
            rows: [
              [r`$\int_{0}^{b} \frac{\dd x}{x^{p}}$, $p < 1$`, r`$\frac{b^{1-p}}{1-p}$`, r`\azul{converge}`],
              [r`$\int_{0}^{b} \frac{\dd x}{x^{p}}$, $p \ge 1$`, r`$\infty$`, r`\rojo{diverge}`],
              [r`$\int_{-a}^{b} \frac{\dd x}{x^{2}}$`, r`$\infty$`, r`\rojo{diverge}`],
              [r`$\int_{0}^{1} \ln x\,\dd x$`, r`$-1$`, r`\azul{converge}`],
            ],
            alt: `Tabla con cuatro integrales impropias con discontinuidad, su resultado y si convergen o divergen.`,
          }),
          caption: r`Cuatro casos de referencia.`,
        },
      ],
    },

    auditory: {
      script:
        'A veces la función se dispara justo en el borde del intervalo. Por ejemplo, uno entre raíz de equis, desde cero hasta cuatro. En cero la función no está definida, pero el área puede ser finita. Para calcularla no integras desde cero: integras desde un número te, un poquito mayor que cero, y luego dejas que te se acerque a cero por la derecha. ' +
        'Para uno entre equis a la p, desde cero hasta b, la regla es al revés que en el infinito: converge si p es menor que uno, y diverge si p es uno o mayor. Con raíz cuadrada, p es un medio, así que converge. Con uno entre equis, diverge. ' +
        'Si el problema está dentro del intervalo, por ejemplo uno entre equis al cuadrado desde menos uno hasta uno, no puedes aplicar el teorema fundamental sin cuidado. Partes la integral en el punto problemático, y cada mitad debe converger. Si una diverge, toda la integral diverge, aunque el resultado a ciegas parezca un número normal.',
      mnemonic: 'En el infinito, p mayor que uno converge. En cero, p menor que uno converge. Si el problema está adentro, se parte en dos.',
      selfTalk: '¿Dónde se dispara el integrando? Si es un extremo, límite lateral; si está adentro, parto en dos y reviso las dos mitades.',
    },

    reading: {
      text: r`**Definición.** Sea $f$ continua en $[a, b)$ y no acotada cerca de $b$. Se define

$$\int_{a}^{b} f(x)\,\dd x = \lim_{t\to b^{-}}\int_{a}^{t} f(x)\,\dd x,$$

y de forma análoga si $f$ no está acotada cerca de $a$ ($\lim_{t\to a^{+}}\int_{t}^{b}$). Si el límite existe y es finito, la integral **converge**; si no, **diverge**. Si $f$ no está acotada en un punto interior $c$, se separa:

$$\int_{a}^{b} f(x)\,\dd x = \int_{a}^{c} f(x)\,\dd x + \int_{c}^{b} f(x)\,\dd x,$$

y converge solo si **ambas** convergen.

**Procedimiento.**

1. Localiza dónde no está acotado el integrando (denominadores que se anulan, $\ln 0$, $\tan\frac{\pi}{2}$…).
2. Reemplaza ese punto por $t$ (límite lateral); si está dentro, separa primero.
3. Calcula la antiderivada y evalúa.
4. Toma el límite.

**Familia $p$.** $\int_{0}^{b} \frac{\dd x}{x^{p}}$ converge si $p < 1$ (vale $\frac{b^{1-p}}{1-p}$) y diverge si $p \ge 1$.

**Criterio de comparación.** Si $0 \le f(x) \le g(x)$ cerca del punto problemático:

- si $\int g$ converge, entonces $\int f$ converge;
- si $\int f$ diverge, entonces $\int g$ diverge.

(Equivalentemente, si $f \ge g \ge 0$ y $\int g$ diverge, $\int f$ diverge). En los otros dos casos la comparación **no concluye**.

**Notas.**

- Un integrando con $\frac{1}{\sqrt{x}}$ o $\ln x$ en $0$ puede dar un área finita.
- **No** apliques el Teorema Fundamental a ciegas si hay una discontinuidad interior: $\int_{-1}^{1} \frac{\dd x}{x^{2}}$ **no** es $-2$, diverge.`,
      terms: [
        { term: 'Integral impropia de tipo 2', def: r`Integral cuyo integrando no está acotado en algún punto del intervalo.` },
        { term: 'Límite lateral', def: r`Límite cuando $t$ se acerca al punto problemático solo por un lado.` },
        { term: 'Criterio de comparación', def: r`Permite decidir la convergencia de una integral comparándola con otra conocida.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $p$ y observa $f(x) = x^{-p}$ en $(0, 1]$. **Predice** antes de mirar: ¿con $p = 0.8$ el área de $0.001$ a $1$ será grande o chica? Anota el área desde $0.001$ hasta $1$ para $p = 0.2, 0.5, 0.8, 1.1, 1.4$. Para $p < 1$, al acercar el extremo izquierdo a $0$ el área tiende a $\frac{1}{1-p}$ (más despacio si $p$ está cerca de $1$); para $p > 1$ crece sin límite. Después imagina cambiar $0.001$ por $10^{-9}$: ¿en qué casos el área casi no cambia?`,
      explore: {
        params: [{ name: 'p', label: 'p', min: 0.2, max: 2, step: 0.3, value: 0.5 }],
        graph: graph({
          x: [0, 1.2],
          y: [-0.3, 8],
          fns: [{ expr: 'x^(-p)', color: 'azul' }],
          areas: [{ expr: 'x^(-p)', from: 0.02, to: 1, color: 'azul' }],
          alt: `Gráfica de x elevado a menos p en el intervalo de cero a uno, con el área sombreada de 0.02 a 1. Cerca de cero se dispara hacia arriba y cambia al mover p.`,
        }),
        readouts: [
          { label: r`Área de $0.001$ a $1$`, expr: '(1 - 0.001^(1 - p))/(1 - p)', decimals: 3 },
          { label: r`$\frac{1}{1-p}$ (límite si $p < 1$)`, expr: '1/(1 - p)', decimals: 3 },
        ],
        prompt: r`¿Para qué valores de $p$ el área de $0.001$ a $1$ se parece al límite $\frac{1}{1-p}$? ¿Y para cuáles es mucho mayor?`,
      },
    },

    formulas: [
      r`\int_{a}^{b} f(x)\,\dd x = \lim_{t\to b^{-}}\int_{a}^{t} f(x)\,\dd x \quad (f \text{ no acotada en } b)`,
      r`\int_{0}^{b} \frac{\dd x}{x^{p}} = \begin{cases}\dfrac{b^{1-p}}{1-p} & p < 1 \\ \text{diverge} & p \ge 1\end{cases}`,
      r`\int_{a}^{b} f = \int_{a}^{c} f + \int_{c}^{b} f \quad (f \text{ no acotada en } c \in (a, b))`,
      r`0 \le f \le g:\ \int g \text{ converge} \Rightarrow \int f \text{ converge}; \quad \int f \text{ diverge} \Rightarrow \int g \text{ diverge}`,
    ],

    mistakes: [
      {
        wrong: r`$\int_{-1}^{1} \frac{\dd x}{x^{2}} = \left[-\frac{1}{x}\right]_{-1}^{1} = -1 - 1 = -2$`,
        right: r`La integral **diverge**: $\frac{1}{x^{2}}$ no está acotada en $x = 0$ y $\int_{0}^{1} \frac{\dd x}{x^{2}} = \infty$`,
        why: r`El Teorema Fundamental exige que el integrando sea continuo en todo el intervalo. Además, el integrando es positivo: no puede dar un valor negativo.`,
      },
      {
        wrong: r`$\int_{0}^{1} \frac{\dd x}{x} = \ln 1 - \ln 0 = 0$ (o "no se puede calcular")`,
        right: r`$\lim_{t\to 0^{+}}\left[\ln 1 - \ln t\right] = \infty$: diverge`,
        why: r`Nunca evalúes en el punto problemático. Usa $t$ y el límite: $\ln t \to -\infty$.`,
      },
      {
        wrong: r`Como $\frac{e^{-x}}{x} \le \frac{1}{x}$, converge (o diverge) por comparación`,
        right: r`Con $f \le g$ y $\int g$ **divergente**, la comparación no concluye nada`,
        why: r`El criterio solo funciona en dos direcciones: $f$ menor que algo que converge, o $f$ mayor que algo que diverge.`,
      },
    ],

    realWorld: r`En física, el potencial de una carga puntual o la energía cerca de una singularidad llevan a integrales con integrando no acotado; saber si son finitas decide si el modelo tiene sentido. También en probabilidad, algunas densidades se disparan en un extremo y siguen siendo válidas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'extremo-raiz':
        return extremoRaiz(rng, level);
      case 'interior':
        return interior(rng, level);
      case 'comparacion':
        return comparacion(rng, level);
      default:
        return potenciaCero(rng, level);
    }
  },
});
