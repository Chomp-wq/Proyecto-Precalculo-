/**
 * Sustitución trigonométrica: integrales con √(a² − x²), √(x² + a²) y √(x² − a²).
 * x = a·sen θ, x = a·tan θ y x = a·sec θ (esta última con x > a).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, antiTraps, sumEx, sumTex, type Term } from './_tecnicas-integracion-a';

const VARIANTS = ['con-seno', 'con-tangente', 'con-secante', 'elegir-sustitucion'] as const;
type Variant = (typeof VARIANTS)[number];
type Kind = 'sen' | 'tan' | 'sec';

interface Fam {
  /** Integrando en LaTeX / motor, según a. */
  tex: (a: number) => string;
  ex: (a: number) => string;
  /** Integral en θ después de sustituir (LaTeX). */
  sub: (a: number) => string;
  /** Por qué se integra así. */
  how: string;
  /** Resultado en θ (sin +C). */
  res: (a: number) => string;
  /** Términos de la respuesta en x. */
  terms: (a: number) => Term[];
}

const a2Of = (a: number): number => a * a;

/** Radical de cada tipo. */
const RAD: Record<Kind, { tex: (a: number) => string; ex: (a: number) => string; radicand: (a: number) => string }> = {
  sen: { tex: (a) => r`\sqrt{${a2Of(a)} - x^{2}}`, ex: (a) => `sqrt(${a2Of(a)} - x^2)`, radicand: (a) => `${a2Of(a)} - x^{2}` },
  tan: { tex: (a) => r`\sqrt{x^{2} + ${a2Of(a)}}`, ex: (a) => `sqrt(x^2 + ${a2Of(a)})`, radicand: (a) => `x^{2} + ${a2Of(a)}` },
  sec: { tex: (a) => r`\sqrt{x^{2} - ${a2Of(a)}}`, ex: (a) => `sqrt(x^2 - ${a2Of(a)})`, radicand: (a) => `x^{2} - ${a2Of(a)}` },
};

/** Potencia 3/2 del radicando. */
const P32 = (k: Kind, a: number): { tex: string; ex: string } => ({
  tex: r`\left(${RAD[k].radicand(a)}\right)^{\frac{3}{2}}`,
  ex: `(${RAD[k].radicand(a).replace(/\^\{2\}/g, '^2')})^(3/2)`,
});

const t = (c: Frac | number, tex: string, ex: string): Term => ({ c, tex, ex });

const LN_TH = r`\ln\left|\sec\theta + \tan\theta\right|`;

const SEN: Record<string, Fam> = {
  S1: {
    tex: (a) => RAD.sen.tex(a),
    ex: (a) => RAD.sen.ex(a),
    sub: (a) => r`${a2Of(a)}\int \cos^{2}\theta\,\dd\theta`,
    how: r`Usa $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$ y $\sen 2\theta = 2\sen\theta\cos\theta$.`,
    res: (a) => fmt.coef(F(a2Of(a), 2), r`\left(\theta + \sen\theta\cos\theta\right)`),
    terms: (a) => [t(F(1, 2), r`x${RAD.sen.tex(a)}`, `x*${RAD.sen.ex(a)}`), t(F(a2Of(a), 2), r`\arcsen\frac{x}{${a}}`, `asin(x/${a})`)],
  },
  S3: {
    tex: (a) => r`\frac{1}{${P32('sen', a).tex}}`,
    ex: (a) => `1/${P32('sen', a).ex}`,
    sub: (a) => r`\frac{1}{${a2Of(a)}}\int \sec^{2}\theta\,\dd\theta`,
    how: r`Recuerda que $\int \sec^{2}\theta\,\dd\theta = \tan\theta$.`,
    res: (a) => r`\frac{1}{${a2Of(a)}}\tan\theta`,
    terms: (a) => [t(1, r`\frac{x}{${a2Of(a)}${RAD.sen.tex(a)}}`, `x/(${a2Of(a)}*${RAD.sen.ex(a)})`)],
  },
  S4: {
    tex: (a) => r`\frac{x^{2}}{${RAD.sen.tex(a)}}`,
    ex: (a) => `x^2/${RAD.sen.ex(a)}`,
    sub: (a) => r`${a2Of(a)}\int \sen^{2}\theta\,\dd\theta`,
    how: r`Usa $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$ y $\sen 2\theta = 2\sen\theta\cos\theta$.`,
    res: (a) => fmt.coef(F(a2Of(a), 2), r`\left(\theta - \sen\theta\cos\theta\right)`),
    terms: (a) => [t(F(a2Of(a), 2), r`\arcsen\frac{x}{${a}}`, `asin(x/${a})`), t(F(-1, 2), r`x${RAD.sen.tex(a)}`, `x*${RAD.sen.ex(a)}`)],
  },
  S5: {
    tex: (a) => r`\frac{${RAD.sen.tex(a)}}{x^{2}}`,
    ex: (a) => `${RAD.sen.ex(a)}/x^2`,
    sub: () => r`\int \cot^{2}\theta\,\dd\theta`,
    how: r`Usa $\cot^{2}\theta = \csc^{2}\theta - 1$: así $\int \cot^{2}\theta\,\dd\theta = -\cot\theta - \theta$.`,
    res: () => r`-\cot\theta - \theta`,
    terms: (a) => [t(-1, r`\frac{${RAD.sen.tex(a)}}{x}`, `${RAD.sen.ex(a)}/x`), t(-1, r`\arcsen\frac{x}{${a}}`, `asin(x/${a})`)],
  },
  S6: {
    tex: (a) => r`\frac{1}{x^{2}${RAD.sen.tex(a)}}`,
    ex: (a) => `1/(x^2*${RAD.sen.ex(a)})`,
    sub: (a) => r`\frac{1}{${a2Of(a)}}\int \csc^{2}\theta\,\dd\theta`,
    how: r`Recuerda que $\int \csc^{2}\theta\,\dd\theta = -\cot\theta$.`,
    res: (a) => r`-\frac{1}{${a2Of(a)}}\cot\theta`,
    terms: (a) => [t(-1, r`\frac{${RAD.sen.tex(a)}}{${a2Of(a)}x}`, `${RAD.sen.ex(a)}/(${a2Of(a)}*x)`)],
  },
};

const TAN: Record<string, Fam> = {
  T1: {
    tex: (a) => r`\frac{1}{${RAD.tan.tex(a)}}`,
    ex: (a) => `1/${RAD.tan.ex(a)}`,
    sub: () => r`\int \sec\theta\,\dd\theta`,
    how: r`Usa la integral conocida $\int \sec\theta\,\dd\theta = \ln\left|\sec\theta + \tan\theta\right|$.`,
    res: () => LN_TH,
    terms: (a) => [t(1, r`\ln\left(x + ${RAD.tan.tex(a)}\right)`, `ln(x + ${RAD.tan.ex(a)})`)],
  },
  T2: {
    tex: (a) => RAD.tan.tex(a),
    ex: (a) => RAD.tan.ex(a),
    sub: (a) => r`${a2Of(a)}\int \sec^{3}\theta\,\dd\theta`,
    how: r`Usa la fórmula (que sale por partes) $\int \sec^{3}\theta\,\dd\theta = \frac{1}{2}\left(\sec\theta\tan\theta + \ln\left|\sec\theta + \tan\theta\right|\right)$.`,
    res: (a) => fmt.coef(F(a2Of(a), 2), r`\left(\sec\theta\tan\theta + ${LN_TH}\right)`),
    terms: (a) => [t(F(1, 2), r`x${RAD.tan.tex(a)}`, `x*${RAD.tan.ex(a)}`), t(F(a2Of(a), 2), r`\ln\left(x + ${RAD.tan.tex(a)}\right)`, `ln(x + ${RAD.tan.ex(a)})`)],
  },
  T3: {
    tex: (a) => r`\frac{1}{${P32('tan', a).tex}}`,
    ex: (a) => `1/${P32('tan', a).ex}`,
    sub: (a) => r`\frac{1}{${a2Of(a)}}\int \cos\theta\,\dd\theta`,
    how: r`Aquí $\frac{\sec^{2}\theta}{\sec^{3}\theta} = \cos\theta$, que se integra directo.`,
    res: (a) => r`\frac{1}{${a2Of(a)}}\sen\theta`,
    terms: (a) => [t(1, r`\frac{x}{${a2Of(a)}${RAD.tan.tex(a)}}`, `x/(${a2Of(a)}*${RAD.tan.ex(a)})`)],
  },
  T4: {
    tex: (a) => r`\frac{x^{2}}{${RAD.tan.tex(a)}}`,
    ex: (a) => `x^2/${RAD.tan.ex(a)}`,
    sub: (a) => r`${a2Of(a)}\int \tan^{2}\theta\sec\theta\,\dd\theta = ${a2Of(a)}\int \left(\sec^{3}\theta - \sec\theta\right)\dd\theta`,
    how: r`Con $\tan^{2} = \sec^{2} - 1$ queda $\int\sec^{3}\theta - \int\sec\theta$; usa las dos fórmulas conocidas.`,
    res: (a) => fmt.coef(F(a2Of(a), 2), r`\left(\sec\theta\tan\theta - ${LN_TH}\right)`),
    terms: (a) => [t(F(1, 2), r`x${RAD.tan.tex(a)}`, `x*${RAD.tan.ex(a)}`), t(F(-a2Of(a), 2), r`\ln\left(x + ${RAD.tan.tex(a)}\right)`, `ln(x + ${RAD.tan.ex(a)})`)],
  },
  T5: {
    tex: (a) => r`\frac{${RAD.tan.tex(a)}}{x^{2}}`,
    ex: (a) => `${RAD.tan.ex(a)}/x^2`,
    sub: () => r`\int \frac{\sec^{3}\theta}{\tan^{2}\theta}\,\dd\theta = \int \left(\sec\theta + \csc\theta\cot\theta\right)\dd\theta`,
    how: r`Escribe $\frac{\sec^{3}\theta}{\tan^{2}\theta} = \frac{1}{\cos\theta\,\sen^{2}\theta} = \sec\theta + \csc\theta\cot\theta$ y recuerda que $\int \csc\theta\cot\theta\,\dd\theta = -\csc\theta$.`,
    res: () => r`${LN_TH} - \csc\theta`,
    terms: (a) => [t(1, r`\ln\left(x + ${RAD.tan.tex(a)}\right)`, `ln(x + ${RAD.tan.ex(a)})`), t(-1, r`\frac{${RAD.tan.tex(a)}}{x}`, `${RAD.tan.ex(a)}/x`)],
  },
  T6: {
    tex: (a) => r`\frac{1}{x^{2}${RAD.tan.tex(a)}}`,
    ex: (a) => `1/(x^2*${RAD.tan.ex(a)})`,
    sub: (a) => r`\frac{1}{${a2Of(a)}}\int \frac{\cos\theta}{\sen^{2}\theta}\,\dd\theta`,
    how: r`Aquí $\frac{\sec\theta}{\tan^{2}\theta} = \frac{\cos\theta}{\sen^{2}\theta}$, que es $\csc\theta\cot\theta$ y se integra a $-\csc\theta$.`,
    res: (a) => r`-\frac{1}{${a2Of(a)}}\csc\theta`,
    terms: (a) => [t(-1, r`\frac{${RAD.tan.tex(a)}}{${a2Of(a)}x}`, `${RAD.tan.ex(a)}/(${a2Of(a)}*x)`)],
  },
};

const SEC: Record<string, Fam> = {
  U1: {
    tex: (a) => r`\frac{1}{${RAD.sec.tex(a)}}`,
    ex: (a) => `1/${RAD.sec.ex(a)}`,
    sub: () => r`\int \sec\theta\,\dd\theta`,
    how: r`Usa la integral conocida $\int \sec\theta\,\dd\theta = \ln\left|\sec\theta + \tan\theta\right|$.`,
    res: () => LN_TH,
    terms: (a) => [t(1, r`\ln\left(x + ${RAD.sec.tex(a)}\right)`, `ln(x + ${RAD.sec.ex(a)})`)],
  },
  U2: {
    tex: (a) => r`\frac{${RAD.sec.tex(a)}}{x}`,
    ex: (a) => `${RAD.sec.ex(a)}/x`,
    sub: (a) => r`${a}\int \tan^{2}\theta\,\dd\theta`,
    how: r`Usa $\tan^{2}\theta = \sec^{2}\theta - 1$: así $\int \tan^{2}\theta\,\dd\theta = \tan\theta - \theta$.`,
    res: (a) => r`${a}\left(\tan\theta - \theta\right)`,
    terms: (a) => [t(1, RAD.sec.tex(a), RAD.sec.ex(a)), t(-a, r`\arccos\frac{${a}}{x}`, `acos(${a}/x)`)],
  },
  U3: {
    tex: (a) => r`\frac{1}{x^{2}${RAD.sec.tex(a)}}`,
    ex: (a) => `1/(x^2*${RAD.sec.ex(a)})`,
    sub: (a) => r`\frac{1}{${a2Of(a)}}\int \cos\theta\,\dd\theta`,
    how: r`Aquí $\frac{\sec\theta\tan\theta}{\sec^{2}\theta\tan\theta} = \cos\theta$, que se integra directo.`,
    res: (a) => r`\frac{1}{${a2Of(a)}}\sen\theta`,
    terms: (a) => [t(1, r`\frac{${RAD.sec.tex(a)}}{${a2Of(a)}x}`, `${RAD.sec.ex(a)}/(${a2Of(a)}*x)`)],
  },
  U4: {
    tex: (a) => RAD.sec.tex(a),
    ex: (a) => RAD.sec.ex(a),
    sub: (a) => r`${a2Of(a)}\int \tan^{2}\theta\sec\theta\,\dd\theta = ${a2Of(a)}\int \left(\sec^{3}\theta - \sec\theta\right)\dd\theta`,
    how: r`Con $\tan^{2} = \sec^{2} - 1$ queda $\int\sec^{3}\theta - \int\sec\theta$; usa las dos fórmulas conocidas.`,
    res: (a) => fmt.coef(F(a2Of(a), 2), r`\left(\sec\theta\tan\theta - ${LN_TH}\right)`),
    terms: (a) => [t(F(1, 2), r`x${RAD.sec.tex(a)}`, `x*${RAD.sec.ex(a)}`), t(F(-a2Of(a), 2), r`\ln\left(x + ${RAD.sec.tex(a)}\right)`, `ln(x + ${RAD.sec.ex(a)})`)],
  },
  U5: {
    tex: (a) => r`\frac{1}{${P32('sec', a).tex}}`,
    ex: (a) => `1/${P32('sec', a).ex}`,
    sub: (a) => r`\frac{1}{${a2Of(a)}}\int \frac{\cos\theta}{\sen^{2}\theta}\,\dd\theta`,
    how: r`Aquí $\frac{\sec\theta}{\tan^{2}\theta} = \frac{\cos\theta}{\sen^{2}\theta} = \csc\theta\cot\theta$, que se integra a $-\csc\theta$.`,
    res: (a) => r`-\frac{1}{${a2Of(a)}}\csc\theta`,
    terms: (a) => [t(-1, r`\frac{x}{${a2Of(a)}${RAD.sec.tex(a)}}`, `x/(${a2Of(a)}*${RAD.sec.ex(a)})`)],
  },
};

const FAMS: Record<Kind, Record<string, Fam>> = { sen: SEN, tan: TAN, sec: SEC };

const POOL: Record<Kind, Record<Level, string[]>> = {
  sen: { 1: ['S1', 'S3'], 2: ['S1', 'S3', 'S4', 'S6'], 3: ['S4', 'S5', 'S6', 'S3', 'S1'] },
  tan: { 1: ['T1', 'T3'], 2: ['T1', 'T2', 'T3', 'T6'], 3: ['T2', 'T4', 'T5', 'T6'] },
  sec: { 1: ['U1', 'U2'], 2: ['U1', 'U2', 'U3', 'U5'], 3: ['U2', 'U4', 'U5', 'U3'] },
};

const A_POOL: Record<Level, number[]> = { 1: [2, 3], 2: [2, 3, 4, 5], 3: [3, 4, 5, 6] };

/** Familias con x² en el denominador: el integrando no está definido en x = 0, así que se trabaja con x > 0. */
const POSITIVE_ONLY = new Set(['S5', 'S6', 'T5', 'T6']);

const domainOf = (k: Kind, a: number, id = ''): Record<string, [number, number]> =>
  k === 'sen' ? { x: [POSITIVE_ONLY.has(id) ? 0.3 : -a + 0.3, a - 0.3] } : k === 'tan' ? { x: [0.3, 5] } : { x: [a + 0.5, a + 8] };

const LEAD = [
  (f: string) => r`Calcula $\displaystyle\int ${f}\,\dd x$.`,
  (f: string) => r`Halla $\displaystyle\int ${f}\,\dd x$.`,
  (f: string) => r`Resuelve la integral $\displaystyle\int ${f}\,\dd x$.`,
];

function trapFor(terms: Term[], a: number): { terms: Term[]; message: string } {
  if (terms.length > 1) {
    const last = terms.length - 1;
    return {
      terms: terms.map((x, i) => (i === last ? { ...x, c: Frac.from(x.c).neg() } : x)),
      message: r`Revisa el signo del último término al regresar a $x$: depende de la identidad que usaste en $\theta$.`,
    };
  }
  return {
    terms: terms.map((x) => ({ ...x, c: Frac.from(x.c).mul(a * a) })),
    message: r`Cuida el factor constante: al sustituir $x = a\,(\ldots)$ aparece $a^{2}$ o $a^{3}$ en el denominador, y hay que llevarlo hasta el final.`,
  };
}

function conSustitucion(kind: Kind, rng: Rng, level: Level): Problem {
  const id = rng.pick(POOL[kind][level]);
  const fam = FAMS[kind][id];
  const a = rng.pick(A_POOL[level]);
  const a2 = a * a;
  const dom = domainOf(kind, a, id);
  const terms = fam.terms(a);
  const answerEx = sumEx(terms);
  const integrand = fam.tex(a);
  const rad = RAD[kind];
  const sub = { sen: r`x = ${a}\sen\theta`, tan: r`x = ${a}\tan\theta`, sec: r`x = ${a}\sec\theta` }[kind];
  const dx = { sen: r`\dd x = ${a}\cos\theta\,\dd\theta`, tan: r`\dd x = ${a}\sec^{2}\theta\,\dd\theta`, sec: r`\dd x = ${a}\sec\theta\tan\theta\,\dd\theta` }[kind];
  const radSimplified = {
    sen: r`\sqrt{${a2} - ${a2}\sen^{2}\theta} = \sqrt{${a2}\left(1 - \sen^{2}\theta\right)} = ${a}\cos\theta`,
    tan: r`\sqrt{${a2}\tan^{2}\theta + ${a2}} = \sqrt{${a2}\left(\tan^{2}\theta + 1\right)} = ${a}\sec\theta`,
    sec: r`\sqrt{${a2}\sec^{2}\theta - ${a2}} = \sqrt{${a2}\left(\sec^{2}\theta - 1\right)} = ${a}\tan\theta`,
  }[kind];
  const range = {
    sen: r`(con $-\frac{\pi}{2} < \theta < \frac{\pi}{2}$, así que $\cos\theta > 0$)`,
    tan: r`(con $-\frac{\pi}{2} < \theta < \frac{\pi}{2}$, así que $\sec\theta > 0$)`,
    sec: r`(como $x > ${a}$, $0 < \theta < \frac{\pi}{2}$ y $\tan\theta > 0$)`,
  }[kind];
  const radAsk = { sen: `${a}*cos(t)`, tan: `${a}*sec(t)`, sec: `${a}*tan(t)` }[kind];
  const trig = { sen: r`\cos\theta`, tan: r`\sec\theta`, sec: r`\tan\theta` }[kind];
  const trigAsk = {
    sen: `sqrt(${a2} - x^2)/${a}`,
    tan: `sqrt(x^2 + ${a2})/${a}`,
    sec: `sqrt(x^2 - ${a2})/${a}`,
  }[kind];
  const triangle = {
    sen: r`\sen\theta = \frac{x}{${a}},\quad \cos\theta = \frac{${rad.tex(a)}}{${a}},\quad \theta = \arcsen\frac{x}{${a}}`,
    tan: r`\tan\theta = \frac{x}{${a}},\quad \sec\theta = \frac{${rad.tex(a)}}{${a}},\quad \sen\theta = \frac{x}{${rad.tex(a)}}`,
    sec: r`\sec\theta = \frac{x}{${a}},\quad \tan\theta = \frac{${rad.tex(a)}}{${a}},\quad \sen\theta = \frac{${rad.tex(a)}}{x}`,
  }[kind];
  const hasLn = terms.some((x) => x.ex.startsWith('ln'));

  const solution = [
    step(
      r`El integrando contiene $${rad.tex(a)}$, de la forma ${kind === 'sen' ? r`$\sqrt{a^{2} - x^{2}}$` : kind === 'tan' ? r`$\sqrt{x^{2} + a^{2}}$` : r`$\sqrt{x^{2} - a^{2}}$`} con $a = ${a}$. Esa forma pide la **sustitución trigonométrica** $${sub}$.`,
      r`${sub},\qquad ${dx},\qquad ${rad.tex(a)} = ${radSimplified}`,
      { prompt: r`Con $${sub}$, ¿cuánto vale $${rad.tex(a)}$ en términos de $\theta$? (en tu respuesta, escribe $t$ en lugar de $\theta$)`, answer: ans.expr(radAsk, { vars: ['t'] }) },
    ),
    step(
      r`Sustituye en la integral ${range}: el radical desaparece y queda una integral trigonométrica.`,
      r`\int ${integrand}\,\dd x = ${fam.sub(a)}`,
    ),
    step(
      r`Integra en $\theta$. ${fam.how}`,
      r`\int ${integrand}\,\dd x = ${fam.res(a)} + C`,
    ),
    step(
      r`Regresa a $x$ con el triángulo rectángulo de $${sub}$ (los lados salen del teorema de Pitágoras).${hasLn ? r` Los términos constantes como $-\ln ` + a + r`$ se absorben en $C$.` : ''}`,
      r`${triangle}`,
      { prompt: r`Con $${sub}$, ¿cuánto vale $${trig}$ en términos de $x$?`, answer: ans.expr(trigAsk, { vars: ['x'], domain: dom }) },
    ),
    step(r`Sustituye y simplifica.`, r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`),
  ];
  const tr = trapFor(terms, a);
  return {
    variant: `con-${kind === 'sen' ? 'seno' : kind === 'tan' ? 'tangente' : 'secante'}`,
    statement: rng.pick(LEAD)(integrand) + (kind === 'sec'
        ? r` Considera $x > ${a}$.`
        : kind === 'sen'
          ? POSITIVE_ONLY.has(id)
            ? r` Considera $0 < x < ${a}$.`
            : r` Considera $-${a} < x < ${a}$.`
          : POSITIVE_ONLY.has(id)
            ? r` Considera $x > 0$.`
            : ''),
    answer: ans.antiderivative(answerEx, { domain: dom }),
    oracle: { kind: 'antiderivative', f: fam.ex(a) },
    seconds: level === 1 ? 140 : level === 2 ? 190 : 260,
    hints: [
      r`El radical $${rad.tex(a)}$ sugiere la sustitución $${sub}$: así el radicando se convierte en un cuadrado perfecto.`,
      r`Con esa sustitución, $${dx}$. Sustituye todo, integra en $\theta$ y regresa a $x$ con un triángulo rectángulo.`,
    ],
    solution,
    traps: antiTraps(answerEx, [{ expr: sumEx(tr.terms), message: tr.message }], dom),
  };
}

/* -------------------------------------------------------------------------- */
/*  Elegir la sustitución                                                       */
/* -------------------------------------------------------------------------- */

function elegirSustitucion(rng: Rng, level: Level): Problem {
  const kind = rng.pick<Kind>(['sen', 'tan', 'sec']);
  const id = rng.pick(POOL[kind][level]);
  const fam = FAMS[kind][id];
  const a = rng.pick(A_POOL[level]);
  const a2 = a * a;
  const integrand = fam.tex(a);
  const options = [
    r`$x = ${a}\sen\theta$`,
    r`$x = ${a}\tan\theta$`,
    r`$x = ${a}\sec\theta$`,
    r`$u = ${RAD[kind].radicand(a)}$ (una sustitución simple, sin trigonometría)`,
  ];
  const correct = kind === 'sen' ? 0 : kind === 'tan' ? 1 : 2;
  const form = kind === 'sen' ? r`$\sqrt{a^{2} - x^{2}}$` : kind === 'tan' ? r`$\sqrt{x^{2} + a^{2}}$` : r`$\sqrt{x^{2} - a^{2}}$`;
  const why = {
    sen: r`$${a2} - ${a2}\sen^{2}\theta = ${a2}\cos^{2}\theta$`,
    tan: r`$${a2}\tan^{2}\theta + ${a2} = ${a2}\sec^{2}\theta$`,
    sec: r`$${a2}\sec^{2}\theta - ${a2} = ${a2}\tan^{2}\theta$`,
  }[kind];
  return {
    variant: 'elegir-sustitucion',
    statement: r`Para calcular $\displaystyle\int ${integrand}\,\dd x$, ¿qué sustitución elimina el radical?`,
    answer: ans.choice(options, correct),
    seconds: 40,
    hints: [r`Identifica la forma del radicando: $a^{2} - x^{2}$, $x^{2} + a^{2}$ o $x^{2} - a^{2}$ con $a = ${a}$.`],
    solution: [
      step(r`El radical tiene la forma ${form} con $a = ${a}$.`),
      step(
        r`Esa forma se convierte en un cuadrado perfecto con la sustitución $x = ${a}${kind === 'sen' ? r`\sen` : kind === 'tan' ? r`\tan` : r`\sec`}\theta$, porque ${why}.`,
      ),
      step(r`La sustitución $u = ${RAD[kind].radicand(a)}$ no sirve aquí: no hay un factor que sea la derivada del radicando.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/sustitucion-trigonometrica',

  lesson: {
    intro: r`Cuando una integral contiene $\sqrt{a^{2} - x^{2}}$, $\sqrt{x^{2} + a^{2}}$ o $\sqrt{x^{2} - a^{2}}$, una sustitución trigonométrica convierte el radicando en un cuadrado perfecto y el radical desaparece. Cada forma tiene su sustitución: $x = a\sen\theta$, $x = a\tan\theta$ y $x = a\sec\theta$. Al final se regresa a $x$ con un triángulo rectángulo.`,

    visual: {
      text: r`En los tres triángulos, \azul{$a$} es siempre azul, \verde{$x$} verde y el radical \naranja{naranja}. Así se ve de dónde sale cada sustitución: en el primero \azul{$a$} es la hipotenusa y $\sen\theta = \verde{x}/\azul{a}$; en el segundo \azul{$a$} y \verde{$x$} son catetos y $\tan\theta = \verde{x}/\azul{a}$; en el tercero \verde{$x$} es la hipotenusa y $\sec\theta = \verde{x}/\azul{a}$. El tercer lado siempre es el radical, por Pitágoras.`,
      figures: [
        {
          figure: graph({
            x: [-0.2, 1.1], y: [-0.2, 0.8], axes: false, grid: false, equalAspect: true,
            segments: [
              { from: [0, 0], to: [0.8, 0], color: 'naranja', label: r`\sqrt{a^{2}-x^{2}}` },
              { from: [0.8, 0], to: [0.8, 0.6], color: 'verde', label: r`x` },
              { from: [0, 0], to: [0.8, 0.6], color: 'azul', label: r`a` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 0.2, from: 0, to: 'atan(0.75)', color: 'rojo', label: r`\theta` }],
            alt: 'Triángulo rectángulo con hipotenusa a en azul, cateto vertical x en verde y cateto horizontal raíz de a cuadrada menos x cuadrada en naranja; el ángulo theta está en el vértice izquierdo.',
          }),
          caption: r`$x = a\sen\theta$: \naranja{$\sqrt{a^{2} - x^{2}} = a\cos\theta$}`,
        },
        {
          figure: graph({
            x: [-0.2, 1.3], y: [-0.2, 0.9], axes: false, grid: false, equalAspect: true,
            segments: [
              { from: [0, 0], to: [1, 0], color: 'azul', label: r`a` },
              { from: [1, 0], to: [1, 0.7], color: 'verde', label: r`x` },
              { from: [0, 0], to: [1, 0.7], color: 'naranja', label: r`\sqrt{x^{2}+a^{2}}` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 0.25, from: 0, to: 'atan(0.7)', color: 'rojo', label: r`\theta` }],
            alt: 'Triángulo rectángulo con cateto horizontal a en azul, cateto vertical x en verde e hipotenusa raíz de x cuadrada más a cuadrada en naranja; el ángulo theta está en el vértice izquierdo.',
          }),
          caption: r`$x = a\tan\theta$: \naranja{$\sqrt{x^{2} + a^{2}} = a\sec\theta$}`,
        },
        {
          figure: graph({
            x: [-0.2, 1.3], y: [-0.2, 0.9], axes: false, grid: false, equalAspect: true,
            segments: [
              { from: [0, 0], to: [0.8, 0], color: 'azul', label: r`a` },
              { from: [0.8, 0], to: [0.8, 0.6], color: 'naranja', label: r`\sqrt{x^{2}-a^{2}}` },
              { from: [0, 0], to: [0.8, 0.6], color: 'verde', label: r`x` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 0.2, from: 0, to: 'atan(0.75)', color: 'rojo', label: r`\theta` }],
            alt: 'Triángulo rectángulo con cateto horizontal a en azul, cateto vertical raíz de x cuadrada menos a cuadrada en naranja e hipotenusa x en verde; el ángulo theta está en el vértice izquierdo.',
          }),
          caption: r`$x = a\sec\theta$: \naranja{$\sqrt{x^{2} - a^{2}} = a\tan\theta$} (con $x > a$)`,
        },
        {
          figure: table({
            headers: [r`Radical`, r`Sustitución`, r`Identidad`, r`Resultado`],
            rows: [
              [r`$\sqrt{a^{2} - x^{2}}$`, r`$x = a\sen\theta$`, r`$1 - \sen^{2} = \cos^{2}$`, r`$a\cos\theta$`],
              [r`$\sqrt{x^{2} + a^{2}}$`, r`$x = a\tan\theta$`, r`$\tan^{2} + 1 = \sec^{2}$`, r`$a\sec\theta$`],
              [r`$\sqrt{x^{2} - a^{2}}$`, r`$x = a\sec\theta$`, r`$\sec^{2} - 1 = \tan^{2}$`, r`$a\tan\theta$`],
            ],
            alt: 'Tabla con los tres radicales, su sustitución trigonométrica, la identidad usada y lo que vale el radical.',
          }),
          caption: r`Cada radical, su sustitución y su identidad.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay tres radicales que se resuelven con sustitución trigonométrica, y cada uno tiene su pareja. ' +
        'Si el radical es la raíz de a cuadrada menos equis cuadrada, sustituyes equis igual a a por seno de theta. El radicando se vuelve a cuadrada por coseno cuadrada, y la raíz es simplemente a por coseno. ' +
        'Si el radical es la raíz de equis cuadrada más a cuadrada, sustituyes equis igual a por tangente de theta. El radicando se vuelve a cuadrada por secante cuadrada, y la raíz es a por secante. ' +
        'Y si es la raíz de equis cuadrada menos a cuadrada, sustituyes equis igual a por secante de theta, con equis mayor que a. La raíz es a por tangente. ' +
        'No olvides el diferencial: al cambiar equis, también cambia el diferencial de equis. ' +
        'Integras en theta y, para volver a equis, dibujas un triángulo rectángulo con el ángulo theta; llenas dos lados con la sustitución y el tercero sale con Pitágoras. ' +
        'Truco: el seno va con a menos equis, la tangente con la suma, la secante con equis menos a.',
      mnemonic: 'Resta con a primero: seno. Suma: tangente. Resta con x primero: secante.',
      selfTalk: '¿Cómo le explicarías en voz alta por qué, al sustituir equis igual a por tangente de theta, la raíz de equis cuadrada más a cuadrada se convierte en a por secante de theta?',
    },

    reading: {
      text: r`**Objetivo.** Calcular integrales con $\sqrt{a^{2} - x^{2}}$, $\sqrt{x^{2} + a^{2}}$ o $\sqrt{x^{2} - a^{2}}$, con $a > 0$.

**Procedimiento.**

1. Elige la sustitución según el radical (tabla). Calcula $\dd x$ y simplifica el radical.
2. Sustituye todo en la integral e intégrala en $\theta$.
3. Regresa a $x$ con un triángulo rectángulo donde $x$ es el lado que corresponde a la sustitución.

**Rangos de $\theta$ (para que el signo del radical sea correcto).**

- $x = a\sen\theta$, $-\frac{\pi}{2} \leq \theta \leq \frac{\pi}{2}$, y entonces $\sqrt{a^{2} - x^{2}} = a\cos\theta \geq 0$.
- $x = a\tan\theta$, $-\frac{\pi}{2} < \theta < \frac{\pi}{2}$, y entonces $\sqrt{x^{2} + a^{2}} = a\sec\theta > 0$.
- $x = a\sec\theta$, $0 \leq \theta < \frac{\pi}{2}$ (cuando $x \geq a$), y entonces $\sqrt{x^{2} - a^{2}} = a\tan\theta \geq 0$.

**Resultados útiles.**

$$\int \sqrt{a^{2} - x^{2}}\,\dd x = \frac{x}{2}\sqrt{a^{2} - x^{2}} + \frac{a^{2}}{2}\arcsen\frac{x}{a} + C,$$
$$\int \frac{\dd x}{\sqrt{x^{2} \pm a^{2}}} = \ln\left(x + \sqrt{x^{2} \pm a^{2}}\right) + C \qquad (\text{con } x > a \text{ en el caso del signo menos}).$$

**Notas.**

- Las constantes como $-\ln a$ que aparecen al regresar a $x$ se absorben en $C$.
- La forma $\left(a^{2} - x^{2}\right)^{3/2}$ también pide $x = a\sen\theta$, porque es $\left(\sqrt{a^{2} - x^{2}}\right)^{3}$.
- Si el integrando se resuelve con una sustitución simple (por ejemplo $\int \frac{x}{\sqrt{a^{2} - x^{2}}}\,\dd x$), usa esa: es más corta.`,
      terms: [
        { term: 'Sustitución trigonométrica', def: r`Cambio $x = a\sen\theta$, $a\tan\theta$ o $a\sec\theta$ que convierte el radicando en un cuadrado perfecto.` },
        { term: 'Triángulo de referencia', def: r`Triángulo rectángulo que sirve para expresar las funciones trigonométricas de $\theta$ en términos de $x$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $b$ y observa el área \azul{azul} bajo el semicírculo $y = \sqrt{1 - x^{2}}$ entre $0$ y $b$. **Predice**: ¿cuánto vale el área cuando $b = 1$ (un cuarto del círculo unitario)? Compara con la fórmula $\frac{1}{2}\left(b\sqrt{1 - b^{2}} + \arcsen b\right)$: es justo el resultado de la sustitución $x = \sen\theta$ con $a = 1$. Después, en papel, dibuja el triángulo para $x = 3\tan\theta$ y escribe $\sen\theta$, $\cos\theta$ y $\sec\theta$ en términos de $x$.`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.1, max: 1, step: 0.05, value: 0.6 }],
        graph: graph({
          x: [-0.1, 1.2], y: [-0.1, 1.2], equalAspect: true,
          fns: [{ expr: 'sqrt(1-x^2)', color: 'azul', label: r`\sqrt{1-x^{2}}`, domain: [0, 1] }],
          areas: [{ expr: 'sqrt(1-x^2)', from: 0, to: 'b', color: 'azul' }],
          vlines: [{ at: 'b', color: 'rojo', dashed: true }],
          alt: 'Cuarto de circunferencia unitaria en el primer cuadrante con el área bajo la curva sombreada en azul entre cero y b.',
        }),
        readouts: [
          { label: r`Área $= \frac{1}{2}\left(b\sqrt{1-b^{2}} + \arcsen b\right)$`, expr: '0.5*(b*sqrt(1-b^2) + asin(b))', decimals: 3 },
          { label: r`$\theta = \arcsen b$ (en radianes)`, expr: 'asin(b)', decimals: 3 },
        ],
        prompt: r`Para $b = 1$ el área es $\frac{\pi}{4} \approx 0.785$.`,
      },
    },

    formulas: [
      r`\sqrt{a^{2} - x^{2}}:\ x = a\sen\theta,\ \dd x = a\cos\theta\,\dd\theta`,
      r`\sqrt{x^{2} + a^{2}}:\ x = a\tan\theta,\ \dd x = a\sec^{2}\theta\,\dd\theta`,
      r`\sqrt{x^{2} - a^{2}}:\ x = a\sec\theta,\ \dd x = a\sec\theta\tan\theta\,\dd\theta`,
      r`\int \sec\theta\,\dd\theta = \ln\left|\sec\theta + \tan\theta\right| + C`,
    ],

    mistakes: [
      {
        wrong: r`$\sqrt{9 - x^{2}} = 3 - x$ o $\sqrt{9 - x^{2}} = 3\sen\theta$`,
        right: r`$\sqrt{9 - 9\sen^{2}\theta} = 3\cos\theta$`,
        why: r`La raíz no se reparte sobre una resta. Primero sustituye $x$, factoriza $9$ y usa $1 - \sen^{2}\theta = \cos^{2}\theta$.`,
      },
      {
        wrong: r`Olvidar $\dd x$: $\int \sqrt{9 - x^{2}}\,\dd x = \int 3\cos\theta\,\dd\theta$`,
        right: r`$\int \sqrt{9 - x^{2}}\,\dd x = \int 3\cos\theta\cdot 3\cos\theta\,\dd\theta = 9\int \cos^{2}\theta\,\dd\theta$`,
        why: r`Al cambiar $x$ por $3\sen\theta$, también cambia el diferencial: $\dd x = 3\cos\theta\,\dd\theta$.`,
      },
      {
        wrong: r`Dejar el resultado en $\theta$: $\ \frac{9}{2}\left(\theta + \sen\theta\cos\theta\right) + C$`,
        right: r`$\frac{9}{2}\arcsen\frac{x}{3} + \frac{x}{2}\sqrt{9 - x^{2}} + C$`,
        why: r`La integral original está en $x$, así que la respuesta debe estar en $x$. Usa el triángulo para traducir $\sen\theta$ y $\cos\theta$.`,
      },
    ],

    realWorld: r`El área de un círculo o de una elipse, la longitud de un arco de parábola y el potencial de una carga con distribución continua se calculan con integrales que requieren sustituciones trigonométricas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'con-tangente':
        return conSustitucion('tan', rng, level);
      case 'con-secante':
        return conSustitucion('sec', rng, level);
      case 'elegir-sustitucion':
        return elegirSustitucion(rng, level);
      default:
        return conSustitucion('sen', rng, level);
    }
  },
});
