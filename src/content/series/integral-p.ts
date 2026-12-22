/**
 * Prueba de la integral, series p y estimación del residuo (cota del error con integrales).
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';

const VARIANTS = ['serie-p', 'prueba-integral', 'cota-error', 'terminos-necesarios'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** `\frac{n}{d}` o el entero. */
const ft = (x: Frac): string => fmt.num(x);

/** Potencia `n^{p}` con p fraccionario escrito como fracción. */
const nPow = (p: Frac, base = 'n'): string => (p.equals(1) ? base : `${base}^{${ft(p)}}`);

const CONCL = [r`La serie converge`, r`La serie diverge`, r`La prueba no se puede aplicar`];
const P_OPTS = [r`Converge`, r`Diverge`, r`No se puede decidir con el criterio de la serie p`];

/* -------------------------------------------------------------------------- */
/*  Variante 1: series p                                                       */
/* -------------------------------------------------------------------------- */

interface PTemplate {
  /** Numerador y denominador del término (sin constante). */
  num: string;
  den: string;
  /** Exponente p (el término es c/n^p). */
  p: Frac;
  /** Cadena de igualdades que lleva el término a 1/n^p (con c = 1). */
  chain: string;
  /** Pregunta intermedia sobre las leyes de exponentes. */
  ask?: { prompt: string; answer: SimpleAnswer };
}

const P1: PTemplate[] = [
  { num: '1', den: 'n^{2}', p: F(2), chain: 'n^{2}' },
  { num: '1', den: 'n^{3}', p: F(3), chain: 'n^{3}' },
  { num: '1', den: 'n^{4}', p: F(4), chain: 'n^{4}' },
  { num: '1', den: 'n', p: F(1), chain: 'n' },
  { num: '1', den: r`\sqrt{n}`, p: F(1, 2), chain: r`\sqrt{n} = n^{\frac{1}{2}}` },
  { num: '1', den: r`n\sqrt{n}`, p: F(3, 2), chain: r`n\sqrt{n} = n^{1}\cdot n^{\frac{1}{2}} = n^{\frac{3}{2}}`.replace('n^{1}\\cdot ', 'n\\cdot ') },
];

const P2: PTemplate[] = [
  { num: '1', den: r`\sqrt[3]{n}`, p: F(1, 3), chain: r`\sqrt[3]{n} = n^{\frac{1}{3}}` },
  { num: '1', den: r`\sqrt[3]{n^{2}}`, p: F(2, 3), chain: r`\sqrt[3]{n^{2}} = n^{\frac{2}{3}}` },
  { num: '1', den: r`\sqrt[3]{n^{4}}`, p: F(4, 3), chain: r`\sqrt[3]{n^{4}} = n^{\frac{4}{3}}` },
  { num: '1', den: r`\sqrt[4]{n^{5}}`, p: F(5, 4), chain: r`\sqrt[4]{n^{5}} = n^{\frac{5}{4}}` },
  { num: '1', den: r`\sqrt[4]{n^{3}}`, p: F(3, 4), chain: r`\sqrt[4]{n^{3}} = n^{\frac{3}{4}}` },
  { num: '1', den: r`\sqrt{n^{3}}`, p: F(3, 2), chain: r`\sqrt{n^{3}} = n^{\frac{3}{2}}` },
  { num: '1', den: r`n\sqrt[3]{n}`, p: F(4, 3), chain: r`n\sqrt[3]{n} = n\cdot n^{\frac{1}{3}} = n^{\frac{4}{3}}`, ask: { prompt: r`¿Cuánto vale $1 + \frac{1}{3}$?`, answer: ans.frac(4, 3) } },
  { num: '1', den: r`n^{2}\sqrt{n}`, p: F(5, 2), chain: r`n^{2}\sqrt{n} = n^{2}\cdot n^{\frac{1}{2}} = n^{\frac{5}{2}}`, ask: { prompt: r`¿Cuánto vale $2 + \frac{1}{2}$?`, answer: ans.frac(5, 2) } },
  { num: '1', den: 'n^{1.1}', p: F(11, 10), chain: 'n^{1.1}' },
  { num: '1', den: 'n^{0.9}', p: F(9, 10), chain: 'n^{0.9}' },
];

const P3: PTemplate[] = [
  { num: r`\sqrt{n}`, den: 'n^{2}', p: F(3, 2), chain: r`\frac{\sqrt{n}}{n^{2}} = \frac{n^{\frac{1}{2}}}{n^{2}} = \frac{1}{n^{2 - \frac{1}{2}}} = \frac{1}{n^{\frac{3}{2}}}`, ask: { prompt: r`¿Cuánto vale $2 - \frac{1}{2}$?`, answer: ans.frac(3, 2) } },
  { num: r`\sqrt[3]{n}`, den: 'n^{2}', p: F(5, 3), chain: r`\frac{\sqrt[3]{n}}{n^{2}} = \frac{n^{\frac{1}{3}}}{n^{2}} = \frac{1}{n^{2 - \frac{1}{3}}} = \frac{1}{n^{\frac{5}{3}}}`, ask: { prompt: r`¿Cuánto vale $2 - \frac{1}{3}$?`, answer: ans.frac(5, 3) } },
  { num: r`\sqrt{n}`, den: 'n', p: F(1, 2), chain: r`\frac{\sqrt{n}}{n} = \frac{n^{\frac{1}{2}}}{n} = \frac{1}{n^{1 - \frac{1}{2}}} = \frac{1}{n^{\frac{1}{2}}}`, ask: { prompt: r`¿Cuánto vale $1 - \frac{1}{2}$?`, answer: ans.frac(1, 2) } },
  { num: 'n', den: r`\sqrt{n^{3}}`, p: F(1, 2), chain: r`\frac{n}{\sqrt{n^{3}}} = \frac{n}{n^{\frac{3}{2}}} = \frac{1}{n^{\frac{3}{2} - 1}} = \frac{1}{n^{\frac{1}{2}}}`, ask: { prompt: r`¿Cuánto vale $\frac{3}{2} - 1$?`, answer: ans.frac(1, 2) } },
  { num: 'n', den: r`n^{2}\sqrt{n}`, p: F(3, 2), chain: r`\frac{n}{n^{2}\sqrt{n}} = \frac{n}{n^{\frac{5}{2}}} = \frac{1}{n^{\frac{5}{2} - 1}} = \frac{1}{n^{\frac{3}{2}}}`, ask: { prompt: r`¿Cuánto vale $\frac{5}{2} - 1$?`, answer: ans.frac(3, 2) } },
  { num: 'n^{2}', den: r`n^{3}\sqrt[3]{n}`, p: F(4, 3), chain: r`\frac{n^{2}}{n^{3}\sqrt[3]{n}} = \frac{n^{2}}{n^{\frac{10}{3}}} = \frac{1}{n^{\frac{10}{3} - 2}} = \frac{1}{n^{\frac{4}{3}}}`, ask: { prompt: r`¿Cuánto vale $\frac{10}{3} - 2$?`, answer: ans.frac(4, 3) } },
  { num: r`\sqrt{n}`, den: r`n\sqrt[3]{n}`, p: F(5, 6), chain: r`\frac{\sqrt{n}}{n\sqrt[3]{n}} = \frac{n^{\frac{1}{2}}}{n^{\frac{4}{3}}} = \frac{1}{n^{\frac{4}{3} - \frac{1}{2}}} = \frac{1}{n^{\frac{5}{6}}}`, ask: { prompt: r`¿Cuánto vale $\frac{4}{3} - \frac{1}{2}$?`, answer: ans.frac(5, 6) } },
];

function seriesP(rng: Rng, level: Level): Problem {
  const t = rng.pick(level === 1 ? P1 : level === 2 ? [...P2, ...P1.slice(3)] : [...P3, ...P2]);
  const useC = level === 3 && t.num === '1' && rng.bool(0.6);
  const c = useC ? rng.int(2, 5) : 1;
  const numTex = t.num === '1' ? `${c}` : t.num;
  const term = r`\frac{${numTex}}{${t.den}}`;
  const conv = t.p.cmp(1) > 0;
  const simple = t.chain === t.den; // el denominador ya es n^p (o n)
  const pTex = ft(t.p);
  const steps: SolutionStep[] = [];
  if (!simple || t.num !== '1') {
    steps.push(
      step(
        t.num === '1'
          ? r`Reescribe el denominador con exponentes fraccionarios ($\sqrt[k]{n^{m}} = n^{m/k}$) y junta las potencias de $n$ (suma de exponentes al multiplicar).`
          : r`Escribe cada raíz como potencia ($\sqrt[k]{n^{m}} = n^{m/k}$) y usa $\frac{n^{a}}{n^{b}} = \frac{1}{n^{b-a}}$ para dejar una sola potencia en el denominador.`,
        t.num === '1' ? r`${t.chain}` : r`${t.chain}`,
        t.ask,
      ),
    );
  }
  steps.push(
    step(
      r`La serie es $${c === 1 ? '' : `${c}\\cdot `}\sum_{n=1}^{\infty} \frac{1}{${nPow(t.p)}}$ (el factor constante no cambia si converge): es una serie $p$ con $p = ${pTex}$.`,
      r`p = ${pTex}`,
    ),
    step(
      conv
        ? r`La serie $p$ $\sum \frac{1}{n^{p}}$ converge si $p > 1$. Aquí $${pTex} > 1$, así que la serie **converge**.`
        : p1(t.p)
          ? r`Con $p = 1$ es la serie armónica, que **diverge**.`
          : r`La serie $p$ converge si $p > 1$ y diverge si $p \le 1$. Aquí $${pTex} \le 1$, así que la serie **diverge**.`,
      conv ? r`p = ${pTex} > 1 \;\Rightarrow\; \text{converge}` : r`p = ${pTex} \le 1 \;\Rightarrow\; \text{diverge}`,
      steps.length === 0
        ? { prompt: r`¿Es $${pTex}$ mayor que $1$?`, answer: ans.choice([r`Sí`, r`No`, r`Es igual a $1$`], t.p.cmp(1) > 0 ? 0 : t.p.equals(1) ? 2 : 1, { fixedOrder: true }) }
        : undefined,
    ),
  );
  return {
    variant: 'serie-p',
    statement: r`Para la serie $\displaystyle\sum_{n=1}^{\infty} ${term}$, escribe el término como $\frac{${c === 1 ? '1' : c}}{n^{p}}$, halla $p$ (entero o fracción simplificada) y decide si la serie converge o diverge.`,
    answer: ans.multi([
      [r`Exponente $p$`, ans.frac(t.p)],
      [r`La serie`, ans.choice(P_OPTS, conv ? 0 : 1, { fixedOrder: true })],
    ]),
    oracle: { kind: 'value', expr: `(${t.p.n})/(${t.p.d})`, part: 0 },
    seconds: level === 1 ? 70 : 120,
    hints: [
      r`Lleva el término a la forma $\frac{c}{n^{p}}$ usando las leyes de los exponentes ($\sqrt[k]{n^{m}} = n^{m/k}$).`,
      r`La serie $\sum \frac{1}{n^{p}}$ converge si y solo si $p > 1$.`,
    ],
    solution: steps,
  };
}

const p1 = (p: Frac): boolean => p.equals(1);

/* -------------------------------------------------------------------------- */
/*  Variante 2: aplicar la prueba de la integral                               */
/* -------------------------------------------------------------------------- */

interface IntCase {
  term: string;
  m: number;
  fExpr: string;
  /** Texto y matemática de la verificación de hipótesis. */
  hypText: string;
  hypMath: string;
  /** Pasos de la integral impropia. */
  intText: string;
  intMath: string;
  intAsk?: { prompt: string; answer: SimpleAnswer };
  value: SimpleAnswer;
  valueTex: string;
  converges: boolean;
}

const lin = (a: number, b: number, v = 'x'): string => Poly.of(a, b).toLatex(v);

function intCase(rng: Rng, level: Level): IntCase {
  const pools: Record<number, string[]> = {
    1: ['A2', 'B', 'C', 'J', 'J'],
    2: ['A', 'B', 'C', 'D', 'E', 'F', 'F'],
    3: ['D', 'F', 'G', 'H', 'I', 'E', 'G'],
  };
  const kind = rng.pick(pools[level]!);
  switch (kind) {
    case 'A2':
    case 'A': {
      const q = kind === 'A2' ? 2 : rng.pick([2, 3]);
      const a = rng.int(1, 3);
      const b = rng.int(1, 4);
      const coef = (q - 1) * a;
      const den = coef * (a + b) ** (q - 1);
      const L = lin(a, b);
      const denX = `${coef === 1 ? '' : coef}(${L})${q - 1 === 1 ? '' : `^{${q - 1}}`}`;
      const denX1 = q - 1 === 1 && coef === 1 ? L : denX;
      return {
        term: r`\frac{1}{(${lin(a, b, 'n')})^{${q}}}`,
        m: 1,
        fExpr: `1/(${a}*x+${b})^${q}`,
        hypText: r`Sea $f(x) = \frac{1}{(${L})^{${q}}}$, con $f(n) = a_n$. En $[1, \infty)$ es continua y positiva (el denominador es positivo) y decreciente, porque su derivada es negativa.`,
        hypMath: r`f'(x) = -\frac{${q * a}}{(${L})^{${q + 1}}} < 0`,
        intText: r`Calcula la integral impropia como límite. Una antiderivada es $-\frac{1}{${denX1}}$ (regla de la potencia).`,
        intMath: r`\int_{1}^{\infty} \frac{dx}{(${L})^{${q}}} = \lim_{t \to \infty} \left[-\frac{1}{${denX1}}\right]_{1}^{t} = 0 + \frac{1}{${den}}`,
        intAsk: { prompt: r`¿Cuánto vale el denominador $${denX1}$ de la antiderivada en $x = 1$?`, answer: ans.num(den) },
        value: ans.frac(1, den),
        valueTex: r`\frac{1}{${den}}`,
        converges: true,
      };
    }
    case 'B': {
      const a = rng.int(1, 3);
      const b = rng.int(1, 4);
      const L = lin(a, b);
      return {
        term: r`\frac{1}{${lin(a, b, 'n')}}`,
        m: 1,
        fExpr: `1/(${a}*x+${b})`,
        hypText: r`Sea $f(x) = \frac{1}{${L}}$, con $f(n) = a_n$. En $[1, \infty)$ es continua y positiva y decreciente, porque su derivada es negativa.`,
        hypMath: r`f'(x) = -\frac{${a}}{(${L})^{2}} < 0`,
        intText: r`Calcula la integral impropia como límite.${a === 1 ? '' : ' Al integrar aparece el factor $\\frac{1}{' + a + '}$ (cambio de variable lineal).'} El logaritmo crece sin límite.`,
        intMath: r`\int_{1}^{\infty} \frac{dx}{${L}} = \lim_{t \to \infty} \left[${a === 1 ? '' : r`\frac{1}{${a}}`}\ln\left|${L}\right|\right]_{1}^{t} = \infty`,
        intAsk: { prompt: r`¿Cuánto vale $\lim_{t \to \infty} \ln(${lin(a, b, 't')})$? (escribe inf si crece sin límite)`, answer: ans.special('inf') },
        value: ans.special('inf'),
        valueTex: r`\infty`,
        converges: false,
      };
    }
    case 'C': {
      const k = rng.int(1, 3);
      const kk = k === 1 ? '' : `${k}`;
      const val = k === 1 ? 'e^(-1)' : `e^(-${k})/${k}`;
      const anti = k === 1 ? 'e^{-x}' : r`\frac{1}{${k}}e^{-${kk}x}`;
      return {
        term: r`e^{-${kk}n}`,
        m: 1,
        fExpr: `exp(-${k}*x)`,
        hypText: r`Sea $f(x) = e^{-${kk}x}$, con $f(n) = a_n$. Es continua y positiva en $[1, \infty)$ y decreciente, porque su derivada es negativa.`,
        hypMath: r`f'(x) = -${kk}e^{-${kk}x} < 0`,
        intText: r`Calcula la integral impropia como límite; una antiderivada de $e^{-${kk}x}$ es $-${anti}$.`,
        intMath: r`\int_{1}^{\infty} e^{-${kk}x}\,dx = \lim_{t \to \infty} \left[-${anti}\right]_{1}^{t} = 0 + ${k === 1 ? 'e^{-1}' : r`\frac{e^{-${k}}}{${k}}`}`,
        intAsk: { prompt: r`¿A dónde tiende $e^{-${kk}t}$ cuando $t \to \infty$?`, answer: ans.num(0) },
        value: ans.exact(val),
        valueTex: k === 1 ? 'e^{-1}' : r`\frac{e^{-${k}}}{${k}}`,
        converges: true,
      };
    }
    case 'J': {
      const opts = [
        { p: F(2), term: r`\frac{1}{n^{2}}`, anti: r`-\frac{1}{x}`, at1: r`-1`, val: F(1) },
        { p: F(3), term: r`\frac{1}{n^{3}}`, anti: r`-\frac{1}{2x^{2}}`, at1: r`-\frac{1}{2}`, val: F(1, 2) },
        { p: F(4), term: r`\frac{1}{n^{4}}`, anti: r`-\frac{1}{3x^{3}}`, at1: r`-\frac{1}{3}`, val: F(1, 3) },
        { p: F(3, 2), term: r`\frac{1}{n\sqrt{n}}`, anti: r`-\frac{2}{\sqrt{x}}`, at1: r`-2`, val: F(2) },
        { p: F(1, 2), term: r`\frac{1}{\sqrt{n}}`, anti: r`2\sqrt{x}`, at1: r`2`, val: null },
      ];
      const o = rng.pick(opts);
      const p = o.p;
      const conv = o.val !== null;
      const pm1 = p.sub(1);
      return {
        term: o.term,
        m: 1,
        fExpr: `x^(-(${p.n}/${p.d}))`,
        hypText: r`Sea $f(x) = x^{-${ft(p)}}$, con $f(n) = a_n$. Es continua y positiva en $[1, \infty)$ y decreciente porque su derivada es negativa.`,
        hypMath: r`f'(x) = -${ft(p)}\,x^{-${ft(p.add(1))}} < 0`,
        intText: conv
          ? r`Una antiderivada de $x^{-${ft(p)}}$ es $${o.anti}$ (regla de la potencia), y tiende a $0$ cuando $x \to \infty$: solo cuenta el valor en $x = 1$.`
          : r`Una antiderivada de $x^{-${ft(p)}}$ es $${o.anti}$ (regla de la potencia), y crece sin límite cuando $x \to \infty$.`,
        intMath: conv
          ? r`\int_{1}^{\infty} x^{-${ft(p)}}\,dx = \lim_{t \to \infty} \left[${o.anti}\right]_{1}^{t} = 0 - \left(${o.at1}\right) = ${ft(o.val!)}`
          : r`\int_{1}^{\infty} x^{-${ft(p)}}\,dx = \lim_{t \to \infty} \left[2\sqrt{x}\right]_{1}^{t} = \lim_{t \to \infty} \left(2\sqrt{t} - 2\right) = \infty`,
        intAsk: conv ? { prompt: r`¿Cuánto vale $p - 1 = ${ft(p)} - 1$?`, answer: ans.frac(pm1) } : { prompt: r`¿A dónde tiende $\sqrt{t}$ cuando $t \to \infty$? (escribe inf si crece sin límite)`, answer: ans.special('inf') },
        value: conv ? ans.frac(o.val!) : ans.special('inf'),
        valueTex: conv ? ft(o.val!) : r`\infty`,
        converges: conv,
      };
    }
    case 'D': {
      const c = rng.int(1, 3);
      const cc = c === 1 ? '' : `${c}`;
      const val = c === 1 ? 'e^(-1)/2' : `e^(-${c})/${2 * c}`;
      return {
        term: r`n\,e^{-${cc}n^{2}}`,
        m: 1,
        fExpr: `x*exp(-${c}*x^2)`,
        hypText: r`Sea $f(x) = x\,e^{-${cc}x^{2}}$, con $f(n) = a_n$. Es continua y positiva en $[1, \infty)$. Decrece porque $f'(x) = e^{-${cc}x^{2}}\left(1 - ${2 * c}x^{2}\right)$ y, para $x \ge 1$, $${2 * c}x^{2} \ge ${2 * c} > 1$.`,
        hypMath: r`f'(x) = e^{-${cc}x^{2}}\left(1 - ${2 * c}x^{2}\right) < 0 \quad (x \ge 1)`,
        intText: r`Sustituye $u = ${cc}x^{2}$, $du = ${2 * c}x\,dx$, así que $x\,dx = \frac{du}{${2 * c}}$; una antiderivada es $-\frac{1}{${2 * c}}e^{-${cc}x^{2}}$.`,
        intMath: r`\int_{1}^{\infty} x\,e^{-${cc}x^{2}}\,dx = \lim_{t \to \infty} \left[-\frac{1}{${2 * c}}e^{-${cc}x^{2}}\right]_{1}^{t} = \frac{e^{-${c}}}{${2 * c}}`,
        intAsk: { prompt: r`¿Cuánto vale la derivada interna $\frac{d}{dx}\left(${cc}x^{2}\right)$ en $x = 1$?`, answer: ans.num(2 * c) },
        value: ans.exact(val),
        valueTex: c === 1 ? r`\frac{e^{-1}}{2}` : r`\frac{e^{-${c}}}{${2 * c}}`,
        converges: true,
      };
    }
    case 'E':
      return {
        term: r`\frac{1}{n^{2} + 1}`,
        m: 1,
        fExpr: '1/(x^2+1)',
        hypText: r`Sea $f(x) = \frac{1}{x^{2} + 1}$, con $f(n) = a_n$. Es continua y positiva en $[1, \infty)$ y decreciente porque su derivada es negativa.`,
        hypMath: r`f'(x) = -\frac{2x}{(x^{2} + 1)^{2}} < 0 \quad (x \ge 1)`,
        intText: r`Una antiderivada de $\frac{1}{x^{2} + 1}$ es $\arctan x$. Evalúa el límite: $\arctan t \to \frac{\pi}{2}$ y $\arctan 1 = \frac{\pi}{4}$.`,
        intMath: r`\int_{1}^{\infty} \frac{dx}{x^{2} + 1} = \lim_{t \to \infty} \left[\arctan x\right]_{1}^{t} = \frac{\pi}{2} - \frac{\pi}{4} = \frac{\pi}{4}`,
        intAsk: { prompt: r`¿Cuánto vale $\arctan 1$?`, answer: ans.exact('pi/4') },
        value: ans.exact('pi/4'),
        valueTex: r`\frac{\pi}{4}`,
        converges: true,
      };
    case 'F': {
      const k = rng.pick(level === 2 ? [1, 4] : [4, 9]);
      const m = Math.round(Math.sqrt(k));
      return {
        term: r`\frac{n}{n^{2} + ${k}}`,
        m,
        fExpr: `x/(x^2+${k})`,
        hypText: r`Sea $f(x) = \frac{x}{x^{2} + ${k}}$, con $f(n) = a_n$. Es continua y positiva en $[${m}, \infty)$. Decrece porque $f'(x) = \frac{${k} - x^{2}}{(x^{2} + ${k})^{2}}$ y, para $x \ge ${m}$, $x^{2} \ge ${k}$, así que $f'(x) \le 0$.`,
        hypMath: r`f'(x) = \frac{${k} - x^{2}}{(x^{2} + ${k})^{2}} \le 0 \quad (x \ge ${m})`,
        intText: r`Con $u = x^{2} + ${k}$, $du = 2x\,dx$, una antiderivada es $\frac{1}{2}\ln(x^{2} + ${k})$, que crece sin límite.`,
        intMath: r`\int_{${m}}^{\infty} \frac{x\,dx}{x^{2} + ${k}} = \lim_{t \to \infty} \left[\frac{1}{2}\ln(x^{2} + ${k})\right]_{${m}}^{t} = \infty`,
        intAsk: { prompt: r`¿Cuánto vale $\lim_{t \to \infty} \ln(t^{2} + ${k})$? (escribe inf si crece sin límite)`, answer: ans.special('inf') },
        value: ans.special('inf'),
        valueTex: r`\infty`,
        converges: false,
      };
    }
    case 'G': {
      const p = rng.pick([1, 2, 2, 3]);
      const lnPow = p === 1 ? r`\ln n` : r`(\ln n)^{${p}}`;
      const lnPowX = p === 1 ? r`\ln x` : r`(\ln x)^{${p}}`;
      const conv = p > 1;
      const valueTex = p === 2 ? r`\frac{1}{\ln 2}` : r`\frac{1}{2(\ln 2)^{2}}`;
      return {
        term: r`\frac{1}{n${lnPow}}`,
        m: 2,
        fExpr: `1/(x*ln(x)^${p})`,
        hypText: r`Sea $f(x) = \frac{1}{x${lnPowX}}$, con $f(n) = a_n$. En $[2, \infty)$ es continua y positiva ($\ln x \ge \ln 2 > 0$) y decreciente, porque su denominador $x${lnPowX}$ es positivo y creciente.`,
        hypMath: r`x${lnPowX} \text{ crece} \;\Rightarrow\; f(x) = \frac{1}{x${lnPowX}} \text{ decrece}`,
        intText: conv
          ? r`Sustituye $u = \ln x$, $du = \frac{dx}{x}$: la integral queda $\int u^{-${p}}\,du = \frac{u^{${1 - p}}}{${1 - p}}$, y $u = \ln t \to \infty$ hace $u^{${1 - p}} \to 0$.`
          : r`Sustituye $u = \ln x$, $du = \frac{dx}{x}$: la integral queda $\int \frac{du}{u} = \ln|u|$, que crece sin límite cuando $u = \ln t \to \infty$.`,
        intMath: conv
          ? r`\int_{2}^{\infty} \frac{dx}{x${lnPowX}} = \lim_{t \to \infty} \left[\frac{(\ln x)^{${1 - p}}}{${1 - p}}\right]_{2}^{t} = ${valueTex}`
          : r`\int_{2}^{\infty} \frac{dx}{x\ln x} = \lim_{t \to \infty} \left[\ln(\ln x)\right]_{2}^{t} = \infty`,
        intAsk: conv ? { prompt: r`¿Cuánto vale $p - 1$ si el exponente de $\ln x$ en el denominador es $p = ${p}$?`, answer: ans.num(p - 1) } : { prompt: r`¿Cuánto vale $\lim_{t \to \infty} \ln(\ln t)$? (escribe inf si crece sin límite)`, answer: ans.special('inf') },
        value: conv ? ans.exact(p === 2 ? '1/ln(2)' : '1/(2*ln(2)^2)') : ans.special('inf'),
        valueTex: conv ? valueTex : r`\infty`,
        converges: conv,
      };
    }
    case 'H':
      return {
        term: r`n^{2}e^{-n^{3}}`,
        m: 1,
        fExpr: 'x^2*exp(-x^3)',
        hypText: r`Sea $f(x) = x^{2}e^{-x^{3}}$, con $f(n) = a_n$. Es continua y positiva en $[1, \infty)$. Decrece porque $f'(x) = x\,e^{-x^{3}}(2 - 3x^{3})$ y, para $x \ge 1$, $3x^{3} \ge 3 > 2$.`,
        hypMath: r`f'(x) = x\,e^{-x^{3}}\left(2 - 3x^{3}\right) < 0 \quad (x \ge 1)`,
        intText: r`Sustituye $u = x^{3}$, $du = 3x^{2}\,dx$; una antiderivada es $-\frac{1}{3}e^{-x^{3}}$.`,
        intMath: r`\int_{1}^{\infty} x^{2}e^{-x^{3}}\,dx = \lim_{t \to \infty} \left[-\frac{1}{3}e^{-x^{3}}\right]_{1}^{t} = \frac{e^{-1}}{3}`,
        intAsk: { prompt: r`¿Cuánto vale la derivada interna $\frac{d}{dx}\left(x^{3}\right)$ en $x = 1$?`, answer: ans.num(3) },
        value: ans.exact('e^(-1)/3'),
        valueTex: r`\frac{e^{-1}}{3}`,
        converges: true,
      };
    default: // I
      return {
        term: r`\frac{\ln n}{n^{2}}`,
        m: 2,
        fExpr: 'ln(x)/x^2',
        hypText: r`Sea $f(x) = \frac{\ln x}{x^{2}}$, con $f(n) = a_n$. Es continua y positiva en $[2, \infty)$. Decrece cuando $f'(x) = \frac{1 - 2\ln x}{x^{3}} < 0$, es decir, para $\ln x > \frac{1}{2}$; como $\ln 2 \approx 0.69 > 0.5$, se cumple en $[2, \infty)$.`,
        hypMath: r`f'(x) = \frac{1 - 2\ln x}{x^{3}} < 0 \quad (x \ge 2)`,
        intText: r`Integra por partes con $u = \ln x$, $dv = x^{-2}dx$: una antiderivada es $-\frac{\ln x + 1}{x}$. Como $\frac{\ln t + 1}{t} \to 0$ (L'Hôpital), queda el valor en $x = 2$.`,
        intMath: r`\int_{2}^{\infty} \frac{\ln x}{x^{2}}\,dx = \lim_{t \to \infty} \left[-\frac{\ln x + 1}{x}\right]_{2}^{t} = \frac{\ln 2 + 1}{2}`,
        intAsk: { prompt: r`¿A dónde tiende $\frac{\ln t + 1}{t}$ cuando $t \to \infty$?`, answer: ans.num(0) },
        value: ans.exact('(ln(2)+1)/2'),
        valueTex: r`\frac{\ln 2 + 1}{2}`,
        converges: true,
      };
  }
}

function pruebaIntegral(rng: Rng, level: Level): Problem {
  const c = intCase(rng, level);
  const a = c.m;
  const conv = c.converges;
  const oracle: Oracle = { kind: 'integral', f: c.fExpr, var: 'x', a, b: 'inf', part: 0 };
  return {
    variant: 'prueba-integral',
    statement: r`Aplica la prueba de la integral a $\displaystyle\sum_{n=${a}}^{\infty} ${c.term}$: calcula $\displaystyle\int_{${a}}^{\infty} f(x)\,dx$ con $f(n) = a_n$ (valor exacto; escribe «inf» si diverge) y concluye.`,
    answer: ans.multi([
      [r`$\displaystyle\int_{${a}}^{\infty} f(x)\,dx$`, c.value],
      [r`Conclusión`, ans.choice(CONCL, conv ? 0 : 1, { fixedOrder: true })],
    ]),
    oracle,
    seconds: level === 1 ? 120 : 200,
    hints: [
      r`Define $f(x)$ sustituyendo $n$ por $x$ y comprueba que es positiva, continua y decreciente en $[${a}, \infty)$.`,
      r`Calcula $\int_{${a}}^{\infty} f(x)\,dx = \lim_{t \to \infty} \int_{${a}}^{t} f(x)\,dx$. La serie y la integral convergen o divergen juntas.`,
    ],
    solution: [
      step(c.hypText + r` Estas son las hipótesis de la prueba de la integral.`, c.hypMath),
      step(c.intText, c.intMath, c.intAsk),
      step(
        conv
          ? r`La integral impropia **converge** (vale $${c.valueTex}$), así que, por la prueba de la integral, la serie **converge**. (La suma de la serie no es $${c.valueTex}$: la integral solo indica si converge.)`
          : r`La integral impropia **diverge**, así que, por la prueba de la integral, la serie **diverge**.`,
        conv ? r`\int_{${a}}^{\infty} f(x)\,dx = ${c.valueTex} < \infty \;\Rightarrow\; \sum a_n \text{ converge}` : r`\int_{${a}}^{\infty} f(x)\,dx = \infty \;\Rightarrow\; \sum a_n \text{ diverge}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cota del error                                                 */
/* -------------------------------------------------------------------------- */

interface ErrCase {
  term: string;
  fTex: string;
  hyp: string;
  /** Integral ∫_k^∞ f como respuesta, función de k. */
  upper: (k: number) => SimpleAnswer;
  upperTex: (k: number) => string;
  upperExpr: (k: number) => string;
  /** Expresión de f para el oráculo. */
  fExpr: string;
  /** Antiderivada y su evaluación. */
  anti: string;
  askFor: (N: number) => { prompt: string; answer: SimpleAnswer };
  Ns: number[];
}

function errCase(rng: Rng, level: Level): ErrCase {
  const kind = rng.pick(level === 1 ? ['p2', 'p3'] : level === 2 ? ['p4', 'r', 'e', 'd', 'p3'] : ['p2', 'p3', 'e', 'u', 'p4']);
  switch (kind) {
    case 'p2':
    case 'p3':
    case 'p4': {
      const p = kind === 'p2' ? 2 : kind === 'p3' ? 3 : 4;
      const coefTex = p === 2 ? '' : `${p - 1}`;
      return {
        term: `\\frac{1}{n^{${p}}}`,
        fTex: `\\frac{1}{x^{${p}}}`,
        hyp: r`$f(x) = \frac{1}{x^{${p}}}$ es positiva, continua y decreciente en $[1, \infty)$.`,
        upper: (k) => ans.frac(1, (p - 1) * k ** (p - 1)),
        upperTex: (k) => r`\frac{1}{${(p - 1) * k ** (p - 1)}}`,
        upperExpr: (k) => `1/${(p - 1) * k ** (p - 1)}`,
        fExpr: `1/x^${p}`,
        anti: p === 2 ? r`\int_{N}^{\infty} \frac{dx}{x^{2}} = \lim_{t \to \infty} \left[-\frac{1}{x}\right]_{N}^{t} = \frac{1}{N}` : r`\int_{N}^{\infty} \frac{dx}{x^{${p}}} = \lim_{t \to \infty} \left[-\frac{1}{${coefTex}x^{${p - 1}}}\right]_{N}^{t} = \frac{1}{${coefTex}N^{${p - 1}}}`,
        askFor: (N) => p === 2 ? { prompt: r`¿A dónde tiende $\frac{1}{t}$ cuando $t \to \infty$?`, answer: ans.num(0) } : { prompt: r`¿Cuánto vale $${coefTex === '' ? '' : coefTex + '\\cdot '}${N}${p - 1 === 1 ? '' : `^{${p - 1}}`}$?`, answer: ans.num((p - 1) * N ** (p - 1)) },
        Ns: p === 2 ? [5, 10, 20, 25, 50, 100] : p === 3 ? [4, 5, 10, 20, 50] : [2, 3, 5, 10],
      };
    }
    case 'r':
      return {
        term: r`\frac{1}{n\sqrt{n}}`,
        fTex: r`\frac{1}{x^{3/2}}`,
        hyp: r`$f(x) = x^{-3/2}$ es positiva, continua y decreciente en $[1, \infty)$.`,
        upper: (k) => ans.frac(2, Math.round(Math.sqrt(k))),
        upperTex: (k) => r`\frac{2}{${Math.round(Math.sqrt(k))}}`,
        upperExpr: (k) => `2/sqrt(${k})`,
        fExpr: 'x^(-3/2)',
        anti: r`\int_{N}^{\infty} x^{-3/2}\,dx = \lim_{t \to \infty} \left[-2x^{-1/2}\right]_{N}^{t} = \frac{2}{\sqrt{N}}`,
        askFor: (N) => ({ prompt: r`¿Cuánto vale $\sqrt{${N}}$?`, answer: ans.num(Math.round(Math.sqrt(N))) }),
        Ns: [4, 9, 16, 25, 36, 49, 100],
      };
    case 'e':
      return {
        term: r`e^{-n}`,
        fTex: r`e^{-x}`,
        hyp: r`$f(x) = e^{-x}$ es positiva, continua y decreciente en $[1, \infty)$.`,
        upper: (k) => ans.exact(`e^(-${k})`),
        upperTex: (k) => `e^{-${k}}`,
        upperExpr: (k) => `exp(-${k})`,
        fExpr: 'exp(-x)',
        anti: r`\int_{N}^{\infty} e^{-x}\,dx = \lim_{t \to \infty} \left[-e^{-x}\right]_{N}^{t} = e^{-N}`,
        askFor: () => ({ prompt: r`¿A dónde tiende $e^{-t}$ cuando $t \to \infty$?`, answer: ans.num(0) }),
        Ns: [2, 3, 4, 5, 6, 8, 10],
      };
    case 'd':
      return {
        term: r`n\,e^{-n^{2}}`,
        fTex: r`x\,e^{-x^{2}}`,
        hyp: r`$f(x) = x\,e^{-x^{2}}$ es positiva y continua, y decreciente en $[1, \infty)$ porque $f'(x) = e^{-x^{2}}(1 - 2x^{2}) < 0$ para $x \ge 1$.`,
        upper: (k) => ans.exact(`e^(-${k * k})/2`),
        upperTex: (k) => r`\frac{e^{-${k * k}}}{2}`,
        upperExpr: (k) => `exp(-${k * k})/2`,
        fExpr: 'x*exp(-x^2)',
        anti: r`\int_{N}^{\infty} x\,e^{-x^{2}}\,dx = \lim_{t \to \infty} \left[-\frac{1}{2}e^{-x^{2}}\right]_{N}^{t} = \frac{e^{-N^{2}}}{2}`,
        askFor: (N) => ({ prompt: r`¿Cuánto vale $${N}^{2}$?`, answer: ans.num(N * N) }),
        Ns: [2, 3, 4],
      };
    default: // u
      return {
        term: r`\frac{1}{n^{2} + 1}`,
        fTex: r`\frac{1}{x^{2} + 1}`,
        hyp: r`$f(x) = \frac{1}{x^{2} + 1}$ es positiva, continua y decreciente en $[1, \infty)$.`,
        upper: (k) => ans.exact(`pi/2 - atan(${k})`),
        upperTex: (k) => r`\frac{\pi}{2} - \arctan ${k}`,
        upperExpr: (k) => `pi/2 - atan(${k})`,
        fExpr: '1/(x^2+1)',
        anti: r`\int_{N}^{\infty} \frac{dx}{x^{2} + 1} = \lim_{t \to \infty} \left[\arctan x\right]_{N}^{t} = \frac{\pi}{2} - \arctan N`,
        askFor: () => ({ prompt: r`¿A dónde tiende $\arctan t$ cuando $t \to \infty$? (valor exacto)`, answer: ans.exact('pi/2') }),
        Ns: [2, 3, 5, 10],
      };
  }
}

function cotaError(rng: Rng, level: Level): Problem {
  const c = errCase(rng, level);
  const N = rng.pick(c.Ns);
  const two = level === 3;
  const ask = c.askFor(N);
  const upper = c.upper(N);
  const lowerStep = two
    ? step(
        r`Del mismo modo, $R_{N} \ge \int_{N+1}^{\infty} f(x)\,dx$: es la integral empezando un paso después. Con $N = ${N}$ la cota inferior es la integral desde $${N + 1}$.`,
        r`\int_{${N + 1}}^{\infty} f(x)\,dx \le R_{${N}} \le \int_{${N}}^{\infty} f(x)\,dx`,
      )
    : undefined;
  const oracle: Oracle | Oracle[] = two
    ? [
        { kind: 'integral', f: c.fExpr, var: 'x', a: N + 1, b: 'inf', part: 0 },
        { kind: 'integral', f: c.fExpr, var: 'x', a: N, b: 'inf', part: 1 },
      ]
    : { kind: 'integral', f: c.fExpr, var: 'x', a: N, b: 'inf' };
  return {
    variant: 'cota-error',
    statement: two
      ? r`Se aproxima la suma $S$ de la serie $\displaystyle\sum_{n=1}^{\infty} ${c.term}$ con la suma parcial $S_{${N}}$. Con la prueba de la integral, halla una cota inferior y una superior (valores exactos) para el error $R_{${N}} = S - S_{${N}}$.`
      : r`Se aproxima la suma $S$ de la serie $\displaystyle\sum_{n=1}^{\infty} ${c.term}$ con la suma parcial $S_{${N}}$. Usa la prueba de la integral para hallar una cota superior (valor exacto) del error $R_{${N}} = S - S_{${N}}$.`,
    answer: two
      ? ans.multi([
          [r`Cota inferior de $R_{${N}}$`, c.upper(N + 1)],
          [r`Cota superior de $R_{${N}}$`, upper],
        ])
      : upper,
    oracle,
    seconds: level === 1 ? 100 : 160,
    hints: [
      r`Si $f$ es positiva, continua y decreciente, el error de $S_N$ cumple $R_N \le \int_{N}^{\infty} f(x)\,dx$.`,
      r`Calcula la integral impropia de $f$ desde $N = ${N}$ hasta $\infty$.`,
    ],
    solution: [
      step(
        r`Con $f(n) = a_n$: ${c.hyp} Por eso vale la acotación del residuo de la prueba de la integral.`,
        r`R_{${N}} = \sum_{n=${N + 1}}^{\infty} a_n \le \int_{${N}}^{\infty} f(x)\,dx`,
      ),
      step(r`Calcula la integral impropia como límite.`, c.anti, ask),
      step(r`Sustituye $N = ${N}$.`, r`R_{${N}} \le ${c.upperTex(N)}`),
      ...(lowerStep ? [lowerStep, step(r`Sustituye $N + 1 = ${N + 1}$ en la misma fórmula.`, r`${c.upperTex(N + 1)} \le R_{${N}} \le ${c.upperTex(N)}`)] : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿cuántos términos hacen falta?                                 */
/* -------------------------------------------------------------------------- */

function terminos(rng: Rng, level: Level): Problem {
  const kind = rng.pick(level === 1 ? ['p2'] : level === 2 ? ['p2', 'p3', 'e'] : ['p3', 'e', 'r', 'ln']);
  let term = '';
  let fTex = '';
  let boundTex = '';
  let bound: (N: number) => number;
  let eps = 0.01;
  let solveSteps: SolutionStep[] = [];
  let hyp = '';
  const decimal = (x: number): string => String(x);
  if (kind === 'p2') {
    const e = rng.pick([0.1, 0.05, 0.02, 0.01, 0.005, 0.001]);
    eps = e;
    term = r`\frac{1}{n^{2}}`;
    fTex = r`\frac{1}{x^{2}}`;
    hyp = r`$f(x) = \frac{1}{x^{2}}$ es positiva, continua y decreciente en $[1, \infty)$.`;
    boundTex = r`\int_{N}^{\infty} \frac{dx}{x^{2}} = \frac{1}{N}`;
    bound = (N) => 1 / N;
    const nMin = Math.round(1 / e);
    solveSteps = [
      step(r`Resuelve $\frac{1}{N} \le ${decimal(e)}$. Como $N > 0$, invierte ambos lados (la desigualdad cambia de sentido).`, r`N \ge \frac{1}{${decimal(e)}} = ${nMin}`, {
        prompt: r`¿Cuánto vale $\frac{1}{${decimal(e)}}$?`,
        answer: ans.num(nMin),
      }),
    ];
  } else if (kind === 'p3') {
    const e = rng.pick([0.02, 0.005, 0.002, 0.0005]);
    eps = e;
    term = r`\frac{1}{n^{3}}`;
    fTex = r`\frac{1}{x^{3}}`;
    hyp = r`$f(x) = \frac{1}{x^{3}}$ es positiva, continua y decreciente en $[1, \infty)$.`;
    boundTex = r`\int_{N}^{\infty} \frac{dx}{x^{3}} = \frac{1}{2N^{2}}`;
    bound = (N) => 1 / (2 * N * N);
    const sq = 1 / (2 * e);
    solveSteps = [
      step(
        r`Resuelve $\frac{1}{2N^{2}} \le ${decimal(e)}$: despeja $N^{2}$ y saca raíz cuadrada (con $N > 0$).`,
        r`N^{2} \ge \frac{1}{2\cdot ${decimal(e)}} = ${Math.round(sq)} \;\Rightarrow\; N \ge \sqrt{${Math.round(sq)}} ${Number.isInteger(Math.sqrt(Math.round(sq))) ? `= ${Math.sqrt(Math.round(sq))}` : `\\approx ${Math.sqrt(sq).toFixed(2)}`}`,
        { prompt: r`¿Cuánto vale $\frac{1}{2\cdot ${decimal(e)}}$?`, answer: ans.num(Math.round(sq)) },
      ),
    ];
  } else if (kind === 'e') {
    const k = rng.int(2, 4);
    const e = 1 / 10 ** k;
    eps = e;
    term = r`e^{-n}`;
    fTex = r`e^{-x}`;
    hyp = r`$f(x) = e^{-x}$ es positiva, continua y decreciente en $[1, \infty)$.`;
    boundTex = r`\int_{N}^{\infty} e^{-x}\,dx = e^{-N}`;
    bound = (N) => Math.exp(-N);
    const lnv = k * Math.log(10);
    solveSteps = [
      step(
        r`Resuelve $e^{-N} \le ${decimal(e)}$: aplica $\ln$ y cambia de sentido al multiplicar por $-1$.`,
        r`-N \le \ln ${decimal(e)} \;\Rightarrow\; N \ge -\ln ${decimal(e)} = \ln ${10 ** k} \approx ${lnv.toFixed(2)}`,
        { prompt: r`¿Cuánto vale $\ln ${10 ** k}$ redondeado a dos decimales?`, answer: ans.num(Number(lnv.toFixed(2)), { tol: 0.006 }) },
      ),
    ];
  } else if (kind === 'r') {
    const e = rng.pick([0.2, 0.1, 0.05, 0.04]);
    eps = e;
    term = r`\frac{1}{n\sqrt{n}}`;
    fTex = r`x^{-3/2}`;
    hyp = r`$f(x) = x^{-3/2}$ es positiva, continua y decreciente en $[1, \infty)$.`;
    boundTex = r`\int_{N}^{\infty} x^{-3/2}\,dx = \frac{2}{\sqrt{N}}`;
    bound = (N) => 2 / Math.sqrt(N);
    const nn = 4 / (e * e);
    solveSteps = [
      step(
        r`Resuelve $\frac{2}{\sqrt{N}} \le ${decimal(e)}$: despeja $\sqrt{N}$ y eleva al cuadrado.`,
        r`\sqrt{N} \ge \frac{2}{${decimal(e)}} \;\Rightarrow\; N \ge \left(\frac{2}{${decimal(e)}}\right)^{2} = ${Math.round(nn)}`,
        { prompt: r`¿Cuánto vale $\frac{2}{${decimal(e)}}$?`, answer: ans.num(Math.round(2 / e)) },
      ),
    ];
  } else {
    const e = rng.pick([0.5, 0.25, 0.2]);
    eps = e;
    term = r`\frac{1}{n(\ln n)^{2}}`;
    fTex = r`\frac{1}{x(\ln x)^{2}}`;
    hyp = r`$f(x) = \frac{1}{x(\ln x)^{2}}$ es positiva, continua y decreciente en $[2, \infty)$.`;
    boundTex = r`\int_{N}^{\infty} \frac{dx}{x(\ln x)^{2}} = \frac{1}{\ln N}`;
    bound = (N) => 1 / Math.log(N);
    const exps = 1 / e;
    solveSteps = [
      step(
        r`Resuelve $\frac{1}{\ln N} \le ${decimal(e)}$ (con $\ln N > 0$): invierte y aplica la exponencial.`,
        r`\ln N \ge \frac{1}{${decimal(e)}} = ${Math.round(exps)} \;\Rightarrow\; N \ge e^{${Math.round(exps)}} \approx ${Math.exp(exps).toFixed(2)}`,
        { prompt: r`¿Cuánto vale $\frac{1}{${decimal(e)}}$?`, answer: ans.num(Math.round(exps)) },
      ),
    ];
  }
  // N mínimo por búsqueda directa (comprobación independiente de la fórmula).
  const start = kind === 'ln' ? 2 : 1;
  let nMin = start;
  while (bound(nMin) > eps + 1e-12) nMin++;
  const prev = nMin - 1;
  if (prev >= start && bound(prev) <= eps + 1e-12) throw new Error('terminos: N mínimo mal calculado');
  return {
    variant: 'terminos-necesarios',
    statement: r`Se aproxima la suma de la serie $\displaystyle\sum_{n=${kind === 'ln' ? 2 : 1}}^{\infty} ${term}$ con la suma parcial $S_N$. Usando $R_N \le \int_{N}^{\infty} f(x)\,dx$, halla el menor entero $N$ para el que la cota garantiza un error $R_N \le ${decimal(eps)}$.`,
    answer: ans.num(nMin),
    seconds: 150,
    hints: [
      r`Calcula $\int_{N}^{\infty} f(x)\,dx$ en términos de $N$ y resuelve la desigualdad $\int_{N}^{\infty} f(x)\,dx \le ${decimal(eps)}$.`,
      r`Como $N$ es entero, redondea hacia arriba la solución de la desigualdad.`,
    ],
    solution: [
      step(r`${hyp} Entonces $R_N \le \int_{N}^{\infty} f(x)\,dx$. Calcula esa integral.`, boundTex),
      ...solveSteps,
      step(r`Como $N$ debe ser entero y cumplir $N \ge$ ese valor, el menor es el entero que sigue (o el mismo, si ya es entero).`, r`N = ${nMin}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const RECT_DIV = Array.from({ length: 6 }, (_, i) => ({ expr: `1/${i + 1}`, from: i + 1, to: i + 2, color: 'rojo' as const }));
const RECT_CONV = Array.from({ length: 6 }, (_, i) => ({ expr: `1/${(i + 2) ** 2}`, from: i + 1, to: i + 2, color: 'verde' as const }));

export default defineTopic({
  id: 'series/integral-p',

  lesson: {
    intro: r`La **prueba de la integral** compara una serie con el área bajo una curva: si $f$ es positiva, continua y decreciente y $f(n) = a_n$, entonces $\sum a_n$ y $\int f(x)\,dx$ convergen o divergen **juntas**. Con ella se demuestra que la **serie $p$**, $\sum \frac{1}{n^{p}}$, converge si $p > 1$ y diverge si $p \le 1$, y también permite acotar el error de aproximar una serie con una suma parcial.`,

    visual: {
      text: r`Cada rectángulo tiene ancho $1$ y altura $a_n = f(n)$, así que su área es $a_n$. Con $f(x) = \frac{1}{x}$ los rectángulos \rojo{rojos} sobresalen por encima de la curva \azul{azul}: la suma de sus áreas es **mayor** que el área bajo la curva, que es infinita, y por eso $\sum \frac{1}{n}$ diverge. Con $f(x) = \frac{1}{x^{2}}$ los rectángulos \verde{verdes} quedan **debajo** de la curva \azul{azul}: su suma es menor que el área finita $\int_{1}^{\infty} \frac{dx}{x^{2}} = 1$, así que la serie converge.

$$\int_{1}^{\infty} f(x)\,dx \text{ converge} \iff \sum_{n=1}^{\infty} f(n) \text{ converge}$$`,
      figures: [
        {
          figure: graph({
            x: [0, 8],
            y: [0, 1.2],
            fns: [{ expr: '1/x', color: 'azul' }],
            areas: RECT_DIV,
            alt: 'Gráfica de uno entre x, decreciente. Seis rectángulos rojos de ancho uno y altura igual al valor de la función en el extremo izquierdo sobresalen por encima de la curva.',
          }),
          caption: r`\rojo{Rectángulos} de altura $f(n)$ por encima de \azul{$\frac{1}{x}$}: suman más que el área infinita, la serie diverge.`,
        },
        {
          figure: graph({
            x: [0, 8],
            y: [0, 1.2],
            fns: [{ expr: '1/x^2', color: 'azul' }],
            areas: RECT_CONV,
            alt: 'Gráfica de uno entre x al cuadrado. Seis rectángulos verdes de ancho uno y altura igual al valor de la función en el extremo derecho quedan por debajo de la curva.',
          }),
          caption: r`\verde{Rectángulos} de altura $f(n+1)$ por debajo de \azul{$\frac{1}{x^{2}}$}: suman menos que el área finita, la serie converge.`,
        },
      ],
    },

    auditory: {
      script:
        'Esta prueba compara una suma con un área. Imagina que cada término de la serie es la altura de un rectángulo de ancho uno, puestos uno junto a otro. La suma de la serie es el área total de esos rectángulos. ' +
        'Ahora dibuja una curva suave que pase por las alturas, que sea positiva y que vaya bajando. Si el área debajo de la curva, hasta el infinito, es finita, los rectángulos caben debajo y la serie converge. Si esa área es infinita, los rectángulos la cubren y la serie diverge. ' +
        'Antes de usar la prueba, revisa que la función sea positiva, continua y decreciente. ' +
        'De aquí sale el resultado más famoso: la serie con uno entre n elevado a una potencia p converge cuando p es mayor que uno, y diverge cuando p es uno o menos. La serie armónica, con p igual a uno, justo diverge. ' +
        'Y atención: la integral te dice si converge, pero su valor no es la suma de la serie.',
      mnemonic: 'Función positiva, continua y decreciente; integral y serie van juntas. Serie p: converge si p es mayor que uno.',
      selfTalk: '¿La función es positiva, continua y decreciente desde donde empieza la serie? Entonces calculo la integral impropia: si converge, la serie converge; si diverge, la serie diverge.',
    },

    reading: {
      text: r`**Prueba de la integral.** Sea $f$ una función positiva, continua y decreciente en $[m, \infty)$, con $a_n = f(n)$ para $n \ge m$. Entonces $\sum_{n=m}^{\infty} a_n$ converge si y solo si $\int_{m}^{\infty} f(x)\,dx$ converge. Se puede aplicar cuando las hipótesis valen **a partir de algún $m$**; comprobar la monotonía suele hacerse con $f'(x) < 0$.

**Serie $p$.** $\sum_{n=1}^{\infty} \frac{1}{n^{p}}$ converge si $p > 1$ y diverge si $p \le 1$. Para $p = 1$ es la serie armónica. Para $p > 0$ se obtiene con $f(x) = x^{-p}$: $\int_{1}^{\infty} x^{-p}\,dx = \frac{1}{p-1}$ si $p > 1$, e infinita si $p \le 1$. Si $p \le 0$, los términos no tienden a $0$ y diverge por la prueba de la divergencia.

**Estimación del residuo.** Si la serie converge a $S$ y $R_N = S - S_N = \sum_{n=N+1}^{\infty} a_n$, entonces
$$\int_{N+1}^{\infty} f(x)\,dx \le R_N \le \int_{N}^{\infty} f(x)\,dx.$$
Así se acota el error de $S_N$ y se halla cuántos términos hacen falta para una precisión dada.

**Procedimiento.**

1. Define $f(x)$ con $f(n) = a_n$ y verifica positividad, continuidad y decrecimiento.
2. Calcula $\int_{m}^{\infty} f(x)\,dx = \lim_{t \to \infty} \int_{m}^{t} f(x)\,dx$.
3. Concluye: integral convergente implica serie convergente; integral divergente implica serie divergente.

**Notas.** La integral y la serie convergen juntas, pero **no tienen el mismo valor**. Un término constante $c \ne 0$ en $\sum \frac{c}{n^{p}}$ no cambia la convergencia.`,
      terms: [
        { term: 'Serie p', def: r`Serie $\sum \frac{1}{n^{p}}$; converge si $p > 1$ y diverge si $p \le 1$.` },
        { term: 'Residuo', def: r`Error $R_N = S - S_N$ de aproximar la suma $S$ con la suma parcial $S_N$.` },
        { term: 'Serie armónica', def: r`La serie $\sum \frac{1}{n}$ (serie $p$ con $p = 1$): diverge.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora $f(x) = \frac{1}{x^{p}}$ en $[1, \infty)$ con el deslizador de $p$. 1) Empieza con $p = 2$ y mira el valor de la integral $\int_{1}^{\infty} x^{-p}\,dx = \frac{1}{p-1}$. 2) Baja $p$ hacia $1$ (por ejemplo $1.25$): ¿qué le pasa al valor de la integral? ¿Qué te dice sobre $p = 1$? 3) Sube $p$ a $4$: ¿qué pasa con la cota del error con $N = 10$? 4) Escribe en tu cuaderno por qué la curva con $p$ grande baja más rápido y qué implica para el área.`,
      explore: {
        params: [{ name: 'p', label: 'p', min: 1.25, max: 4, step: 0.25, value: 2 }],
        graph: graph({
          x: [1, 10],
          y: [0, 1.2],
          fns: [{ expr: 'x^(-p)', color: 'azul' }],
          alt: 'Curva azul uno entre x elevado a p desde x igual a uno, decreciente, que se acerca al eje horizontal.',
        }),
        readouts: [
          { label: r`Integral $\int_{1}^{\infty} x^{-p}\,dx = \frac{1}{p-1}$`, expr: '1/(p - 1)', decimals: 3 },
          { label: r`Cota del error con $N = 10$: $\frac{1}{(p-1)\,10^{p-1}}$`, expr: '1/((p - 1)*10^(p - 1))', decimals: 5 },
        ],
        prompt: r`La curva \azul{azul} es $\frac{1}{x^{p}}$. ¿Qué pasa con el área bajo ella cuando $p$ se acerca a $1$ por la derecha?`,
      },
    },

    formulas: [
      r`\sum_{n=1}^{\infty} \frac{1}{n^{p}} \text{ converge} \iff p > 1`,
      r`\int_{1}^{\infty} \frac{dx}{x^{p}} = \frac{1}{p-1} \quad (p > 1)`,
      r`\int_{N+1}^{\infty} f(x)\,dx \le R_N \le \int_{N}^{\infty} f(x)\,dx`,
    ],

    mistakes: [
      {
        wrong: r`$\sum_{n=1}^{\infty} \frac{1}{n^{2}} = \int_{1}^{\infty} \frac{dx}{x^{2}} = 1$`,
        right: r`La integral vale $1$, pero $\sum \frac{1}{n^{2}} = \frac{\pi^{2}}{6} \ne 1$.`,
        why: r`La prueba de la integral solo dice si la serie **converge**; el valor de la integral no es la suma de la serie.`,
      },
      {
        wrong: r`$\sum \frac{1}{n^{0.9}}$ converge porque $0.9 < 1$ hace que los términos decrezcan.`,
        right: r`Diverge: $p = 0.9 \le 1$.`,
        why: r`La serie $p$ converge solo si $p > 1$. Los términos tienden a $0$, pero no lo bastante rápido.`,
      },
      {
        wrong: r`Aplicar la prueba de la integral a $\sum \frac{\sen n}{n^{2}}$ con $f(x) = \frac{\sen x}{x^{2}}$.`,
        right: r`No se puede: $f$ no es positiva ni decreciente.`,
        why: r`Hay que comprobar las tres hipótesis (positiva, continua, decreciente). Si alguna falla en todo $[m, \infty)$, la prueba no aplica.`,
      },
    ],

    realWorld: r`Permite saber cuántos términos de una serie hay que sumar para obtener una precisión dada: se usa para calcular constantes como $\zeta(2)$ y $\zeta(3)$ y para decidir si una suma infinita de costos o energías es finita.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'prueba-integral':
        return pruebaIntegral(rng, level);
      case 'cota-error':
        return cotaError(rng, level);
      case 'terminos-necesarios':
        return terminos(rng, level);
      default:
        return seriesP(rng, level);
    }
  },
});
