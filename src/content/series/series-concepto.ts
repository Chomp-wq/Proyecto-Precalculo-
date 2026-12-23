/**
 * Series y sumas parciales: calcular sumas parciales, hallar su fórmula y sumar series telescópicas
 * (con fracciones parciales y con diferencias bₙ − bₙ₊₁).
 */
import { defineTopic, r, ans, step, fmt, graph, table, evaluate, Frac, Poly } from '@/content/kit';
import type { ExprAnswer, Level, Oracle, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';

const VARIANTS = ['suma-parcial', 'formula-parcial', 'telescopica-fracciones', 'telescopica-diferencia'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (n: number, d = 1): Frac => Frac.of(n, d);
const sumF = (xs: Frac[]): Frac => xs.reduce((a, b) => a.add(b), F(0));

/** Suma escrita con signos: `\frac{1}{2} - \frac{1}{6} + \frac{1}{12}`. */
function signedSum(xs: Frac[]): string {
  return xs.map((x, i) => (i === 0 ? fmt.num(x) : `${x.sign() < 0 ? '-' : '+'} ${fmt.num(x.abs())}`)).join(' ');
}

/** `(n + p)` o `n` cuando p = 0. */
const lin = (p: number, v = 'n'): string => (p === 0 ? v : `(${v} + ${p})`);

/** Factor `\frac{1}{k}` (vacío si k = 1). */
const invK = (k: number): string => (k === 1 ? '' : r`\frac{1}{${k}}`);

/** Coeficiente por una expresión: sin paréntesis si no hay coeficiente. */
const wrap = (lead: string, inner: string): string => (lead === '' ? inner : `${lead}\\left(${inner}\\right)`);

/** `n` o `n + g`. */
const np = (g: number): string => (g === 0 ? 'n' : `n + ${g}`);

/** Fracción `w / den` con w racional, en LaTeX: `\frac{1}{2(N + 1)}`. */
const fracOver = (w: Frac, den: string): string => (w.d === 1 ? r`\frac{${w.n}}{${den}}` : r`\frac{${w.n}}{${w.d}(${den})}`);

const NOTE_SUM = r`Si la serie converge, escribe su suma (como entero, fracción simplificada o valor exacto); si diverge a infinito, escribe $\infty$ o $-\infty$ (en el teclado, «inf» o «-inf»).`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: suma parcial numérica                                          */
/* -------------------------------------------------------------------------- */

interface Term {
  tex: string;
  expr: string;
  val: (n: number) => Frac;
}

const TERMS: Term[] = [
  { tex: r`\frac{1}{n(n+1)}`, expr: '1/(n*(n+1))', val: (n) => F(1, n * (n + 1)) },
  { tex: r`\frac{1}{2^{n}}`, expr: '1/2^n', val: (n) => F(1, 2 ** n) },
  { tex: r`\frac{n}{2^{n}}`, expr: 'n/2^n', val: (n) => F(n, 2 ** n) },
  { tex: r`\frac{1}{n^{2}}`, expr: '1/n^2', val: (n) => F(1, n * n) },
  { tex: r`\frac{(-1)^{n+1}}{n}`, expr: '(-1)^(n+1)/n', val: (n) => F(n % 2 === 1 ? 1 : -1, n) },
  { tex: r`\frac{1}{(2n-1)(2n+1)}`, expr: '1/((2*n-1)*(2*n+1))', val: (n) => F(1, (2 * n - 1) * (2 * n + 1)) },
  { tex: r`\frac{2n-1}{3^{n}}`, expr: '(2*n-1)/3^n', val: (n) => F(2 * n - 1, 3 ** n) },
  { tex: r`\frac{2n+1}{n^{2}(n+1)^{2}}`, expr: '(2*n+1)/(n^2*(n+1)^2)', val: (n) => F(2 * n + 1, n * n * (n + 1) * (n + 1)) },
];

function sumaParcial(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? [0, 1, 3] : level === 2 ? [2, 4, 5, 6, 0] : [2, 4, 5, 6, 7, 3];
  const t = TERMS[rng.pick(pool)]!;
  const N = level === 1 ? 3 : level === 2 ? rng.int(4, 5) : 5;
  const vals = Array.from({ length: N }, (_, i) => t.val(i + 1));
  const S = sumF(vals);
  return {
    variant: 'suma-parcial',
    statement: r`Para la serie $\displaystyle\sum_{n=1}^{\infty} ${t.tex}$, calcula la suma parcial $S_{${N}}$ (la suma de sus primeros $${N}$ términos). Escribe la respuesta como entero o fracción simplificada.`,
    answer: ans.frac(S),
    oracle: { kind: 'sum', term: t.expr, from: 1, to: N },
    seconds: level === 1 ? 70 : 120,
    hints: [
      r`La suma parcial $S_{${N}}$ es $a_1 + a_2 + \cdots + a_{${N}}$: sustituye $n = 1, 2, \ldots, ${N}$ en el término general y suma.`,
      r`Calcula cada término como fracción simplificada y súmalos con un denominador común.`,
    ],
    solution: [
      step(
        r`La suma parcial $S_{${N}}$ suma los primeros $${N}$ términos. Evalúa el término general en $n = 1, 2, \ldots, ${N}$.`,
        vals.map((v, i) => r`a_{${i + 1}} = ${fmt.num(v)}`).join(',\\; '),
        { prompt: r`¿Cuánto vale $a_{${N}}$?`, answer: ans.frac(vals[N - 1]!) },
      ),
      step(r`Suma los términos (usa un denominador común).`, r`S_{${N}} = ${signedSum(vals)}`),
      step(r`Simplifica.`, r`S_{${N}} = ${fmt.num(S)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: fórmula de la suma parcial                                     */
/* -------------------------------------------------------------------------- */

interface FormulaCase {
  termTex: string;
  expr: string;
  tex: string;
  /** Valor de S₃ en LaTeX (con el cálculo a partir de la fórmula) y como respuesta. */
  s3Tex: string;
  s3: SimpleAnswer;
  /** Suma directa de los tres primeros términos (control interno). */
  direct3: number;
  steps: SolutionStep[];
}

function checkFormula(c: FormulaCase): void {
  for (const n of [3, 6]) {
    const got = evaluate(c.expr, { N: n });
    if (!Number.isFinite(got)) throw new Error(`fórmula de S_N no evaluable: ${c.expr}`);
  }
  if (Math.abs(evaluate(c.expr, { N: 3 }) - c.direct3) > 1e-9) throw new Error(`fórmula de S_N incorrecta: ${c.expr}`);
}

function formulaParcial(rng: Rng, level: Level): Problem {
  const kind = level === 1 ? rng.pick(['n1', 'dos', 'ln']) : level === 2 ? rng.pick(['gen1', 'gen1', 'sqrt', 'n1']) : 'gen2';
  let fc: FormulaCase;
  if (kind === 'n1') {
    fc = {
      termTex: r`\frac{1}{n(n+1)}`,
      expr: '1 - 1/(N+1)',
      tex: r`1 - \frac{1}{N + 1}`,
      s3Tex: r`1 - \frac{1}{4} = \frac{3}{4}`,
      s3: ans.frac(3, 4),
      direct3: 0.75,
      steps: [
        step(
          r`Descompón el término en fracciones parciales: $\frac{1}{n(n+1)} = \frac{1}{n} - \frac{1}{n+1}$.`,
          r`a_n = \frac{1}{n} - \frac{1}{n+1}`,
        ),
        step(
          r`Escribe la suma parcial: cada fracción negativa se cancela con la positiva del término siguiente (suma telescópica).`,
          r`S_N = \left(1 - \frac{1}{2}\right) + \left(\frac{1}{2} - \frac{1}{3}\right) + \cdots + \left(\frac{1}{N} - \frac{1}{N+1}\right)`,
        ),
        step(r`Solo sobreviven el primer sumando y el último.`, r`S_N = 1 - \frac{1}{N + 1}`),
      ],
    };
  } else if (kind === 'dos') {
    fc = {
      termTex: r`\left(\frac{1}{2^{n}} - \frac{1}{2^{n+1}}\right)`,
      expr: '1/2 - 1/2^(N+1)',
      tex: r`\frac{1}{2} - \frac{1}{2^{N+1}}`,
      s3Tex: r`\frac{1}{2} - \frac{1}{16} = \frac{7}{16}`,
      s3: ans.frac(7, 16),
      direct3: 0.5 - 1 / 16,
      steps: [
        step(
          r`El término ya es una diferencia $b_n - b_{n+1}$ con $b_n = \frac{1}{2^{n}}$. Al sumar de $n = 1$ a $N$, cada $-b_{n+1}$ se cancela con el $+b_{n+1}$ del término siguiente.`,
          r`S_N = \left(\frac{1}{2} - \frac{1}{4}\right) + \left(\frac{1}{4} - \frac{1}{8}\right) + \cdots + \left(\frac{1}{2^{N}} - \frac{1}{2^{N+1}}\right)`,
        ),
        step(r`Solo sobreviven $b_1 = \frac{1}{2}$ y $-b_{N+1}$.`, r`S_N = \frac{1}{2} - \frac{1}{2^{N+1}}`),
      ],
    };
  } else if (kind === 'ln') {
    fc = {
      termTex: r`\ln\left(\frac{n+1}{n}\right)`,
      expr: 'ln(N+1)',
      tex: r`\ln(N + 1)`,
      s3Tex: r`\ln 4`,
      s3: ans.exact('ln(4)'),
      direct3: Math.log(4),
      steps: [
        step(
          r`Con la propiedad del logaritmo de un cociente, el término es una diferencia: $\ln\frac{n+1}{n} = \ln(n+1) - \ln n$.`,
          r`a_n = \ln(n+1) - \ln n`,
        ),
        step(
          r`Suma de $n = 1$ a $N$: cada $\ln(n+1)$ se cancela con el $-\ln(n+1)$ del término siguiente.`,
          r`S_N = (\ln 2 - \ln 1) + (\ln 3 - \ln 2) + \cdots + (\ln(N+1) - \ln N)`,
        ),
        step(r`Sobreviven $\ln(N+1)$ y $-\ln 1 = 0$.`, r`S_N = \ln(N+1)`),
      ],
    };
  } else if (kind === 'sqrt') {
    fc = {
      termTex: r`\left(\sqrt{n+1} - \sqrt{n}\right)`,
      expr: 'sqrt(N+1) - 1',
      tex: r`\sqrt{N + 1} - 1`,
      s3Tex: r`\sqrt{4} - 1 = 1`,
      s3: ans.num(1),
      direct3: 1,
      steps: [
        step(
          r`El término ya es una diferencia de raíces consecutivas. Suma de $n = 1$ a $N$.`,
          r`S_N = (\sqrt{2} - \sqrt{1}) + (\sqrt{3} - \sqrt{2}) + \cdots + (\sqrt{N+1} - \sqrt{N})`,
        ),
        step(r`Cada raíz intermedia aparece una vez con signo $+$ y otra con signo $-$, así que se cancela. Sobreviven la última y la primera.`, r`S_N = \sqrt{N + 1} - \sqrt{1} = \sqrt{N + 1} - 1`),
      ],
    };
  } else {
    const k = kind === 'gen1' ? 1 : 2;
    const p = kind === 'gen1' ? rng.int(1, 2) : rng.int(0, 2);
    const c = kind === 'gen1' ? rng.int(1, 3) : rng.int(1, 4);
    const w = F(c, k);
    const head = sumF(Array.from({ length: k }, (_, j) => F(1, 1 + p + j)));
    const C = w.mul(head);
    const tails = Array.from({ length: k }, (_, j) => `(${w.toExpr()})/(N + ${p + j + 1})`);
    const expr = `${C.toExpr()} - ${tails.join(' - ')}`;
    const tex = `${fmt.num(C)} - ${Array.from({ length: k }, (_, j) => fracOver(w, `N + ${p + j + 1}`)).join(' - ')}`;
    const s3 = sumF([1, 2, 3].map((n) => F(c, (n + p) * (n + p + k))));
    const factored = `${lin(p)}(n + ${p + k})`;
    const lead = w.equals(F(1)) ? '' : fmt.num(w);
    fc = {
      termTex: r`\frac{${c}}{${factored}}`,
      expr,
      tex,
      s3Tex: r`${fmt.num(s3)}`,
      s3: ans.frac(s3),
      direct3: s3.toNumber(),
      steps: [
        step(
          r`Descompón en fracciones parciales: la diferencia entre los dos factores del denominador es $${k}$, así que $\frac{1}{${factored}} = ${wrap(invK(k), r`\frac{1}{${np(p)}} - \frac{1}{n + ${p + k}}`)}$.`,
          r`a_n = ${wrap(lead, r`\frac{1}{${np(p)}} - \frac{1}{n + ${p + k}}`)}`,
          { prompt: r`¿Cuánto vale el coeficiente que multiplica al paréntesis (como entero o fracción simplificada)?`, answer: ans.frac(w) },
        ),
        step(
          r`Suma de $n = 1$ a $N$. Cada fracción negativa $\frac{1}{n + ${p + k}}$ se cancela con la positiva que aparece ${k} ${k === 1 ? 'término' : 'términos'} después: ${k === 1 ? 'se cancelan todas menos la primera positiva y la última negativa' : `sobreviven las ${k} primeras positivas y las ${k} últimas negativas`}.`,
          r`S_N = ${tex}`,
        ),
      ],
    };
  }
  checkFormula(fc);
  const answer: ExprAnswer = ans.expr(fc.expr, { vars: ['N'], domain: { N: [1, 30] } });
  const check = step(
    r`Comprueba con $N = 3$: la fórmula debe dar la suma de los tres primeros términos.`,
    r`S_{3} = ${fc.s3Tex}`,
    { prompt: r`Con tu fórmula, ¿cuánto vale $S_{3}$?`, answer: fc.s3 as SimpleAnswer },
  );
  return {
    variant: 'formula-parcial',
    statement: r`Halla una fórmula para la suma parcial $S_N = \displaystyle\sum_{n=1}^{N} ${fc.termTex}$ en términos de $N$.`,
    answer,
    answerLatex: fc.tex,
    seconds: level === 1 ? 90 : 150,
    hints: [
      r`Reescribe el término como una diferencia de dos expresiones (fracciones parciales, propiedades del logaritmo...) para que al sumar los términos se cancelen entre sí.`,
      r`Escribe los primeros términos de la suma y los últimos, y mira cuáles no se cancelan.`,
    ],
    solution: [...fc.steps, check],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: serie telescópica con fracciones parciales                     */
/* -------------------------------------------------------------------------- */

function telescopicaFracciones(rng: Rng, level: Level): Problem {
  let k = 1, p = 0, m = 1, c = 1;
  if (level === 1) {
    k = 1; p = 0; m = rng.int(1, 2); c = rng.int(1, 5);
  } else if (level === 2) {
    k = rng.int(1, 2); p = rng.int(0, 1); m = rng.int(1, 2); c = rng.int(1, 4);
  } else {
    k = rng.int(2, 3); p = rng.int(0, 2); m = rng.int(1, 3); c = rng.int(1, 6);
  }
  const s = m + p;
  const w = F(c, k);
  const lead = w.equals(F(1)) ? '' : fmt.num(w);
  const headVals = Array.from({ length: k }, (_, j) => F(1, s + j));
  const headTex = headVals.map((v) => fmt.num(v)).join(' + ');
  const S = w.mul(sumF(headVals));
  const expanded = level === 3 && rng.bool(0.6);
  const poly = Poly.of(1, 2 * p + k, p * (p + k));
  const den = expanded ? poly.toLatex('n') : `${lin(p)}(n + ${p + k})`;
  const factoredTex = `${lin(p)}(n + ${p + k})`;
  const steps: SolutionStep[] = [];
  if (expanded) {
    steps.push(
      step(
        r`Factoriza el denominador: busca dos números que sumen $${2 * p + k}$ y multipliquen $${p * (p + k)}$.`,
        r`${poly.toLatex('n')} = ${factoredTex}`,
        { prompt: r`Al factorizar $${poly.toLatex('n')}$ quedan dos factores lineales. ¿Cuánto vale el mayor menos el menor?`, answer: ans.num(k) },
      ),
    );
  }
  steps.push(
    step(
      r`Descompón en fracciones parciales. La diferencia entre los dos números del denominador es $${k}$, así que $\frac{1}{${factoredTex}} = ${wrap(invK(k), r`\frac{1}{${np(p)}} - \frac{1}{n + ${p + k}}`)}$.`,
      r`a_n = ${wrap(lead, r`\frac{1}{${np(p)}} - \frac{1}{n + ${p + k}}`)}`,
      expanded ? undefined : { prompt: r`¿Cuánto vale el coeficiente que multiplica al paréntesis (como entero o fracción simplificada)?`, answer: ans.frac(w) },
    ),
    step(
      r`Escribe la suma parcial $S_N$ desde $n = ${m}$. Cada fracción negativa se cancela con la positiva que aparece ${k} ${k === 1 ? 'término' : 'términos'} después; sobreviven ${k === 1 ? 'la primera positiva y la última negativa' : `las ${k} primeras positivas y las ${k} últimas negativas`}.`,
      r`S_N = ${wrap(lead, `${headTex} - ${Array.from({ length: k }, (_, j) => r`\frac{1}{N + ${p + j + 1}}`).join(' - ')}`)}`,
    ),
    step(
      r`Cuando $N \to \infty$, las fracciones $\frac{1}{N + \cdots}$ tienden a $0$. La suma de la serie es el límite de $S_N$.`,
      r`S = ${wrap(lead, headTex)} = ${fmt.num(S)}`,
      k >= 2 ? { prompt: r`¿Cuánto vale $${headTex}$?`, answer: ans.frac(sumF(headVals)) } : undefined,
    ),
  );
  return {
    variant: 'telescopica-fracciones',
    statement: r`Calcula la suma de la serie $\displaystyle\sum_{n=${m}}^{\infty} \frac{${c}}{${den}}$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: ans.frac(S),
    oracle: { kind: 'sum', term: `${c}/((n+${p})*(n+${p + k}))`, from: m, to: 'inf' },
    seconds: level === 1 ? 100 : 180,
    hints: [
      r`Factoriza el denominador y usa fracciones parciales para escribir cada término como una diferencia de dos fracciones.`,
      r`Escribe los primeros términos de $S_N$ y los últimos: casi todos se cancelan. Después haz $N \to \infty$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: serie telescópica como diferencia b_n − b_{n+1}                */
/* -------------------------------------------------------------------------- */

function telescopicaDiferencia(rng: Rng, level: Level): Problem {
  const kinds: ('racional' | 'raiz-inversa' | 'ln' | 'raiz' | 'arctan')[] =
    level === 1 ? ['racional'] : level === 2 ? ['racional', 'raiz-inversa', 'racional'] : ['ln', 'raiz', 'arctan', 'racional', 'ln', 'raiz-inversa'];
  const kind = rng.pick(kinds);
  const intro = NOTE_SUM;

  if (kind === 'racional') {
    const alpha = level === 1 ? 0 : rng.int(1, 3);
    let beta = 1, gamma = 1;
    for (let i = 0; i < 50; i++) {
      beta = level === 1 ? rng.int(1, 6) : rng.intNZ(-3, 5);
      gamma = rng.int(1, 3);
      if (beta !== alpha * gamma) break;
    }
    const num0 = Poly.of(alpha, beta);
    const num1 = Poly.of(alpha, alpha + beta);
    const bTex = (nn: Poly, dd: Poly): string => r`\frac{${nn.toLatex('n')}}{${dd.toLatex('n')}}`;
    const b1 = F(alpha + beta, 1 + gamma);
    const S = b1.sub(alpha);
    const termTex = `${bTex(num0, Poly.of(1, gamma))} - ${bTex(num1, Poly.of(1, gamma + 1))}`;
    // Para el oráculo: la diferencia simplificada (β − αγ)/((n+γ)(n+γ+1)), numéricamente estable.
    const termExpr = `(${beta - alpha * gamma})/((n+${gamma})*(n+${gamma + 1}))`;
    return {
      variant: 'telescopica-diferencia',
      statement: r`Determina si la serie $\displaystyle\sum_{n=1}^{\infty} \left(${termTex}\right)$ converge y, si es así, halla su suma. ${intro}`,
      answer: ans.frac(S),
      oracle: { kind: 'sum', term: termExpr, from: 1, to: 'inf' },
      seconds: 120,
      hints: [
        r`Reconoce la forma $b_n - b_{n+1}$: el segundo sumando es el primero con $n$ sustituido por $n + 1$.`,
        r`Una serie $\sum (b_n - b_{n+1})$ tiene $S_N = b_1 - b_{N+1}$. Calcula $b_1$ y el límite de $b_n$.`,
      ],
      solution: [
        step(
          r`Reconoce una suma telescópica: el término es $b_n - b_{n+1}$ con $b_n = ${bTex(num0, Poly.of(1, gamma))}$.`,
          r`a_n = b_n - b_{n+1}`,
        ),
        step(
          r`Al sumar de $n = 1$ a $N$, el $-b_{n+1}$ de cada término se cancela con el $+b_n$ del término siguiente (que es justo $b_{n+1}$). Solo sobreviven el primero y el último.`,
          r`S_N = b_1 - b_{N+1}, \qquad b_1 = ${fmt.num(b1)}`,
          { prompt: r`¿Cuánto vale $b_1$?`, answer: ans.frac(b1) },
        ),
        step(
          r`Calcula el límite de $b_{N+1}$ (cociente de polinomios del mismo grado${alpha === 0 ? ', o de grado menor' : ''}).`,
          r`\lim_{N \to \infty} b_{N+1} = ${alpha}`,
        ),
        step(
          r`La suma es el límite de $S_N$: $b_1$ menos ese límite. La serie **converge**.`,
          r`S = ${fmt.num(b1)} - ${alpha} = ${fmt.num(S)}`,
        ),
      ],
    };
  }

  if (kind === 'raiz-inversa') {
    const g = rng.pick([0, 3, 8]);
    const root = Math.sqrt(1 + g);
    const S = F(1, root);
    const inner = (off: number): string => r`\frac{1}{\sqrt{${np(off)}}}`;
    return {
      variant: 'telescopica-diferencia',
      statement: r`Determina si la serie $\displaystyle\sum_{n=1}^{\infty} \left(${inner(g)} - ${inner(g + 1)}\right)$ converge y, si es así, halla su suma. ${intro}`,
      answer: ans.frac(S),
      oracle: { kind: 'sum', term: `1/sqrt(n+${g}) - 1/sqrt(n+${g + 1})`, from: 1, to: 'inf' },
      seconds: 110,
      hints: [
        r`Es de la forma $b_n - b_{n+1}$ con $b_n = ${inner(g)}$. Calcula $b_1$ y el límite de $b_n$.`,
        r`$S_N = b_1 - b_{N+1}$; el límite de $\frac{1}{\sqrt{N + \cdots}}$ cuando $N \to \infty$ es $0$.`,
      ],
      solution: [
        step(r`Reconoce una suma telescópica con $b_n = ${inner(g)}$: el segundo sumando es el primero con $n + 1$ en lugar de $n$.`, r`a_n = b_n - b_{n+1}`),
        step(r`Al sumar, se cancelan todos los términos intermedios.`, r`S_N = b_1 - b_{N+1}, \qquad b_1 = \frac{1}{\sqrt{${1 + g}}} = ${fmt.num(S)}`, { prompt: r`¿Cuánto vale $b_1$?`, answer: ans.frac(S) }),
        step(r`Como $b_{N+1} \to 0$ cuando $N \to \infty$, la suma es el límite de $S_N$. La serie **converge**.`, r`S = ${fmt.num(S)} - 0 = ${fmt.num(S)}`),
      ],
    };
  }

  if (kind === 'ln') {
    const g = rng.int(0, 3);
    const up = rng.bool();
    const inner = r`\frac{${g === 0 ? 'n + 1' : `n + ${g + 1}`}}{${g === 0 ? 'n' : `n + ${g}`}}`;
    const innerInv = r`\frac{${g === 0 ? 'n' : `n + ${g}`}}{${g === 0 ? 'n + 1' : `n + ${g + 1}`}}`;
    const tex = up ? r`\ln\left(${inner}\right)` : r`\ln\left(${innerInv}\right)`;
    return {
      variant: 'telescopica-diferencia',
      statement: r`Determina si la serie $\displaystyle\sum_{n=1}^{\infty} ${tex}$ converge y, si es así, halla su suma. ${intro}`,
      answer: ans.special(up ? 'inf' : '-inf'),
      oracle: { kind: 'limit', f: up ? `ln(n + ${g + 1}) - ln(${1 + g})` : `ln(${1 + g}) - ln(n + ${g + 1})`, var: 'n', at: 'inf' },
      seconds: 120,
      hints: [
        r`Usa $\ln\frac{a}{b} = \ln a - \ln b$ para escribir el término como una diferencia.`,
        r`Calcula $S_N$ cancelando términos y estudia su límite cuando $N \to \infty$.`,
      ],
      solution: [
        step(
          r`Con la propiedad del logaritmo de un cociente, el término es una diferencia.`,
          up ? r`a_n = \ln(n + ${g + 1}) - \ln(${np(g)})` : r`a_n = \ln(${np(g)}) - \ln(n + ${g + 1})`,
        ),
        step(
          r`Al sumar de $n = 1$ a $N$ se cancelan los términos intermedios; sobreviven el primero y el último.`,
          up
            ? r`S_N = \ln(N + ${g + 1}) - \ln ${1 + g}`
            : r`S_N = \ln ${1 + g} - \ln(N + ${g + 1})`,
          { prompt: r`¿Cuánto vale $${np(g)}$ cuando $n = 1$? Ese es el número que queda en el término fijo.`, answer: ans.num(1 + g) },
        ),
        step(
          up
            ? r`Como $\ln(N + ${g + 1}) \to \infty$, las sumas parciales crecen sin límite: la serie **diverge** a $\infty$ (aunque sus términos tienden a $0$).`
            : r`Como $-\ln(N + ${g + 1}) \to -\infty$, las sumas parciales decrecen sin límite: la serie **diverge** a $-\infty$ (aunque sus términos tienden a $0$).`,
          r`\lim_{N \to \infty} S_N = ${up ? r`\infty` : r`-\infty`}`,
        ),
      ],
    };
  }

  if (kind === 'raiz') {
    const g = rng.int(0, 3);
    const up = rng.bool();
    const a = g === 0 ? 'n' : `n + ${g}`;
    const b = `n + ${g + 1}`;
    const tex = up ? r`\sqrt{${b}} - \sqrt{${a}}` : r`\sqrt{${a}} - \sqrt{${b}}`;
    return {
      variant: 'telescopica-diferencia',
      statement: r`Determina si la serie $\displaystyle\sum_{n=1}^{\infty} \left(${tex}\right)$ converge y, si es así, halla su suma. ${intro}`,
      answer: ans.special(up ? 'inf' : '-inf'),
      oracle: { kind: 'limit', f: up ? `sqrt(n + ${g + 1}) - sqrt(${1 + g})` : `sqrt(${1 + g}) - sqrt(n + ${g + 1})`, var: 'n', at: 'inf' },
      seconds: 100,
      hints: [
        r`El término ya es una diferencia. Escribe $S_N$ y cancela los términos intermedios.`,
        r`Mira a dónde tiende la raíz que sobrevive al final cuando $N \to \infty$.`,
      ],
      solution: [
        step(r`El término es una diferencia de raíces consecutivas. Suma de $n = 1$ a $N$: cada raíz intermedia aparece con $+$ y con $-$.`, up ? r`S_N = \sqrt{N + ${g + 1}} - \sqrt{${1 + g}}` : r`S_N = \sqrt{${1 + g}} - \sqrt{N + ${g + 1}}`),
        step(
          r`Estudia el límite de $S_N$: la raíz que sobrevive crece sin límite.`,
          r`\lim_{N \to \infty} S_N = ${up ? r`\infty` : r`-\infty`}`,
          { prompt: r`¿Cuánto vale $${np(g)}$ cuando $n = 1$? Ese es el número que queda dentro de la raíz fija.`, answer: ans.num(1 + g) },
        ),
        step(up ? r`La serie **diverge** a $\infty$, aunque sus términos $\sqrt{n+1} - \sqrt{n}$ tienden a $0$.` : r`La serie **diverge** a $-\infty$, aunque sus términos tienden a $0$.`),
      ],
    };
  }

  // arctan
  const pos = rng.bool();
  const S = pos ? 'pi/4' : '-pi/4';
  const tex = pos ? r`\arctan(n + 1) - \arctan n` : r`\arctan n - \arctan(n + 1)`;
  const oracle: Oracle = { kind: 'sum', term: pos ? 'atan(n+1) - atan(n)' : 'atan(n) - atan(n+1)', from: 1, to: 'inf' };
  return {
    variant: 'telescopica-diferencia',
    statement: r`Determina si la serie $\displaystyle\sum_{n=1}^{\infty} \left(${tex}\right)$ converge y, si es así, halla su suma (valor exacto). ${intro}`,
    answer: ans.exact(S),
    oracle,
    seconds: 130,
    hints: [
      r`Es una suma telescópica: $S_N$ solo conserva el primer y el último término. Recuerda que $\arctan 1 = \frac{\pi}{4}$.`,
      r`Cuando $N \to \infty$, $\arctan(N + 1) \to \frac{\pi}{2}$.`,
    ],
    solution: [
      step(
        r`Suma de $n = 1$ a $N$: se cancelan los términos intermedios.`,
        pos ? r`S_N = \arctan(N + 1) - \arctan 1 = \arctan(N + 1) - \frac{\pi}{4}` : r`S_N = \arctan 1 - \arctan(N + 1) = \frac{\pi}{4} - \arctan(N + 1)`,
        { prompt: r`¿Cuánto vale $\arctan 1$?`, answer: ans.exact('pi/4') },
      ),
      step(
        r`Como $\arctan(N + 1) \to \frac{\pi}{2}$ cuando $N \to \infty$, el límite de $S_N$ existe: la serie **converge**.`,
        pos ? r`S = \frac{\pi}{2} - \frac{\pi}{4} = \frac{\pi}{4}` : r`S = \frac{\pi}{4} - \frac{\pi}{2} = -\frac{\pi}{4}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const PARTIAL_POINTS = Array.from({ length: 10 }, (_, i) => ({ x: i + 1, y: `1 - 1/2^${i + 1}`, color: 'azul' as const }));
const TEL_POINTS = Array.from({ length: 12 }, (_, i) => ({ x: i + 1, y: `c*(1/(1 + p) - 1/(${i + 1} + p + 1))`, color: 'azul' as const }));

export default defineTopic({
  id: 'series/series-concepto',

  lesson: {
    intro: r`Una **serie** es la suma de todos los términos de una sucesión: $\sum a_n = a_1 + a_2 + a_3 + \cdots$. No puedes sumar infinitos números uno por uno, así que sumas los primeros $N$ (la **suma parcial** $S_N$) y miras hacia dónde van esas sumas. Si se acercan a un número $S$, la serie **converge** y su suma es $S$; si no, **diverge**.`,

    visual: {
      text: r`Cada punto \azul{azul} es una suma parcial $\azul{S_N}$: lo que llevas acumulado después de $N$ términos. En la serie $\frac{1}{2} + \frac{1}{4} + \frac{1}{8} + \cdots$ los puntos suben, cada vez menos, y se acercan a la recta \verde{verde}: ese valor \verde{$S = 1$} es la suma de la serie.

$$\azul{S_N} = a_1 + a_2 + \cdots + a_N \qquad \verde{S} = \lim_{N \to \infty} \azul{S_N}$$

En la tabla se ve una serie **telescópica**: cada $a_n$ se escribe como diferencia de dos fracciones que se cancelan con las vecinas, y por eso $S_N$ queda con solo dos términos.`,
      figures: [
        {
          figure: graph({
            x: [0, 11],
            y: [0, 1.2],
            points: PARTIAL_POINTS,
            hlines: [{ at: 1, color: 'verde', label: r`S = 1` }],
            xLabel: 'N',
            alt: 'Diez puntos azules, las sumas parciales de la serie un medio más un cuarto más un octavo y así sucesivamente, que suben hacia una recta verde horizontal en uno sin cruzarla.',
          }),
          caption: r`Las sumas parciales $S_N = 1 - \frac{1}{2^{N}}$ se acercan a \verde{$1$}: la serie converge y vale $1$.`,
        },
        {
          figure: table({
            headers: [r`$N$`, r`$a_N = \frac{1}{N(N+1)}$`, r`$S_N = 1 - \frac{1}{N+1}$`],
            rows: [
              [r`$1$`, r`$\frac{1}{2}$`, r`$\frac{1}{2}$`],
              [r`$2$`, r`$\frac{1}{6}$`, r`$\frac{2}{3}$`],
              [r`$3$`, r`$\frac{1}{12}$`, r`$\frac{3}{4}$`],
              [r`$4$`, r`$\frac{1}{20}$`, r`$\frac{4}{5}$`],
              [r`$5$`, r`$\frac{1}{30}$`, r`$\frac{5}{6}$`],
            ],
            alt: 'Tabla con N de uno a cinco, el término general uno entre N por N más uno y la suma parcial, que vale N entre N más uno.',
          }),
          caption: r`Los términos $a_N$ se hacen pequeños y las sumas $S_N = \frac{N}{N+1}$ se acercan a $1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una serie es una suma que nunca termina. Sumas el primer término, luego el segundo, luego el tercero, y sigue y sigue. ' +
        'Como no puedes sumar para siempre, haces esto: te detienes después de cierto número de términos y miras cuánto llevas. A eso se le llama suma parcial. ' +
        'Si al detenerte cada vez más tarde la suma se va acercando a un número, ese número es el valor de la serie, y decimos que converge. Si la suma crece sin freno o no se asienta, la serie diverge. ' +
        'Hay un caso muy bonito: las series telescópicas. Imagina un telescopio plegable. Si cada término se escribe como una resta, y la mitad de la resta de un término cancela la mitad del siguiente, al sumar casi todo desaparece y solo quedan el primer pedazo y el último. ' +
        'Para series con fracciones, primero las separas con fracciones parciales. Después escribes la suma parcial, cancelas, y por último dejas que el número de términos crezca.',
      mnemonic: 'Suma parcial: me detengo y cuento. Serie telescópica: se cancela todo menos los extremos.',
      selfTalk: '¿Qué diferencia hay entre el límite de los términos de una serie y la suma de la serie? Explica con un ejemplo, como la mitad, más un cuarto, más un octavo.',
    },

    reading: {
      text: r`**Definición.** Dada una sucesión $(a_n)$, la **suma parcial** de orden $N$ es $S_N = \sum_{n=1}^{N} a_n = a_1 + \cdots + a_N$. La **serie** $\sum_{n=1}^{\infty} a_n$ **converge** si existe y es finito el límite $S = \lim_{N \to \infty} S_N$; entonces $S$ es su **suma**. Si el límite no existe o es infinito, la serie **diverge**.

**Series telescópicas.** Si $a_n = b_n - b_{n+1}$, entonces $S_N = b_1 - b_{N+1}$ y
$$\sum_{n=1}^{\infty} (b_n - b_{n+1}) = b_1 - \lim_{N \to \infty} b_{N+1},$$
siempre que ese límite exista. Si $b_{N+1}$ tiende a $\pm\infty$, la serie diverge.

**Procedimiento.**

1. Escribe el término como diferencia: con fracciones parciales, $\frac{1}{(n+p)(n+p+k)} = \frac{1}{k}\left(\frac{1}{n+p} - \frac{1}{n+p+k}\right)$; con logaritmos, $\ln\frac{n+1}{n} = \ln(n+1) - \ln n$.
2. Suma de $n = 1$ a $N$ y cancela: quedan los primeros y los últimos términos que no encuentran pareja.
3. Calcula el límite de $S_N$ cuando $N \to \infty$.

**Notas.**

- La suma de una serie es el límite de las sumas parciales, **no** el límite de los términos.
- Si la serie empieza en $n = m$, la primera suma parcial es $S_m = a_m$.
- Una serie telescópica puede divergir aunque sus términos tiendan a $0$, por ejemplo $\sum \ln\frac{n+1}{n}$.`,
      terms: [
        { term: 'Serie', def: r`Suma infinita de los términos de una sucesión, $\sum a_n$.` },
        { term: 'Suma parcial', def: r`Suma de los primeros $N$ términos, $S_N = a_1 + \cdots + a_N$.` },
        { term: 'Serie telescópica', def: r`Serie cuyo término es $b_n - b_{n+1}$, de modo que casi todos los términos de $S_N$ se cancelan.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora la serie telescópica $\sum_{n=1}^{\infty} \frac{c}{(n+p)(n+p+1)}$, cuya suma parcial es $S_N = c\left(\frac{1}{1+p} - \frac{1}{N+p+1}\right)$. Antes de mover los deslizadores, **predice** a dónde se asentarán los puntos. 1) Con $c = 1$ y $p = 0$, ¿a qué valor se acercan las sumas parciales? 2) Cambia $p$ a $3$: ¿sube o baja la suma de la serie? 3) Duplica $c$: ¿qué le pasa a la suma? 4) Encuentra con el lector una fórmula para la suma $S$ en términos de $c$ y $p$.`,
      explore: {
        params: [
          { name: 'c', label: 'c', min: 1, max: 5, step: 1, value: 1 },
          { name: 'p', label: 'p', min: 0, max: 4, step: 1, value: 0 },
        ],
        graph: graph({
          x: [0, 13],
          y: [0, 5.5],
          points: TEL_POINTS,
          hlines: [{ at: 'c/(1 + p)', color: 'verde', label: 'S' }],
          xLabel: 'N',
          alt: 'Doce puntos azules, las sumas parciales, que suben y se acercan a una recta verde horizontal que marca la suma de la serie.',
        }),
        readouts: [
          { label: r`Suma de la serie $S = \frac{c}{1 + p}$`, expr: 'c/(1 + p)', decimals: 3 },
          { label: r`Suma parcial $S_{10}$`, expr: 'c*(1/(1 + p) - 1/(10 + p + 1))', decimals: 3 },
        ],
        prompt: r`Los puntos \azul{azules} son $S_N$ y la recta \verde{verde} es la suma $S$. ¿Cuánto falta para llegar a \verde{$S$} cuando $N = 10$?`,
      },
    },

    formulas: [
      r`S_N = a_1 + a_2 + \cdots + a_N, \qquad \sum_{n=1}^{\infty} a_n = \lim_{N \to \infty} S_N`,
      r`\sum_{n=1}^{\infty} (b_n - b_{n+1}) = b_1 - \lim_{N \to \infty} b_{N+1}`,
      r`\frac{1}{n(n+k)} = \frac{1}{k}\left(\frac{1}{n} - \frac{1}{n+k}\right)`,
    ],

    mistakes: [
      {
        wrong: r`$\sum_{n=1}^{\infty} \frac{1}{2^{n}} = \lim_{n \to \infty} \frac{1}{2^{n}} = 0$`,
        right: r`$\sum_{n=1}^{\infty} \frac{1}{2^{n}} = \lim_{N \to \infty} S_N = 1$`,
        why: r`La suma de la serie es el límite de las **sumas parciales** $S_N$, no el límite de los términos $a_n$. Los términos tienden a $0$ y aun así la suma vale $1$.`,
      },
      {
        wrong: r`$\sum_{n=1}^{\infty} \left(\frac{1}{n} - \frac{1}{n+1}\right) = 0$, porque todo se cancela.`,
        right: r`$S_N = 1 - \frac{1}{N+1}$, así que la suma vale $1$.`,
        why: r`No se cancela todo: el primer término $\frac{1}{1}$ no tiene con qué cancelarse al principio, y el último $-\frac{1}{N+1}$ queda al final. Escribe siempre $S_N$ antes de pasar al límite.`,
      },
      {
        wrong: r`$\sum_{n=1}^{\infty} \frac{1}{n(n+2)} = 1 - \frac{1}{N+2} \to 1$`,
        right: r`$\sum_{n=1}^{\infty} \frac{1}{n(n+2)} = \frac{1}{2}\left(1 + \frac{1}{2}\right) = \frac{3}{4}$`,
        why: r`Falta el factor $\frac{1}{2}$ de las fracciones parciales, y cuando los factores difieren en $2$ sobreviven **dos** fracciones al principio ($1$ y $\frac{1}{2}$) y dos al final.`,
      },
    ],

    realWorld: r`Las series permiten dar sentido a procesos con infinitos pasos: la distancia total que recorre una pelota que rebota, el valor presente de una renta perpetua o la paradoja de Zenón sobre alcanzar una meta recorriendo mitades.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'formula-parcial':
        return formulaParcial(rng, level);
      case 'telescopica-fracciones':
        return telescopicaFracciones(rng, level);
      case 'telescopica-diferencia':
        return telescopicaDiferencia(rng, level);
      default:
        return sumaParcial(rng, level);
    }
  },
});
