/**
 * Series alternantes: prueba de la serie alternante (b_n decreciente y → 0) y cota del error de una suma parcial.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, fr, fracAns, convDiv, sumTex } from './_series-b';

const VARIANTS = ['prueba', 'monotonia', 'cota-error', 'terminos'] as const;
type Variant = (typeof VARIANTS)[number];

/** Sumas parciales de Σ (-1)^{n+1}/n, para la figura de la lección. */
const PARTIAL: number[] = (() => {
  const out: number[] = [];
  let s = 0;
  for (let n = 1; n <= 9; n++) {
    s += (n % 2 === 1 ? 1 : -1) / n;
    out.push(s);
  }
  return out;
})();

/* -------------------------------------------------------------------------- */
/*  Variante 1: aplicar la prueba (límite de b_n y conclusión)                  */
/* -------------------------------------------------------------------------- */

interface BFam {
  lvl: 1 | 2 | 3;
  /** ¿Converge la serie alternante? (⇔ b_n → 0 y es decreciente). */
  conv: boolean;
  make: (rng: Rng) => {
    /** b_n en LaTeX y en sintaxis del motor. */
    tex: string;
    ex: string;
    /** Límite de b_n. */
    lim: ReturnType<typeof ans.num>;
    limTex: string;
    /** Cómo se obtiene el límite (RichText). */
    limWhy: string;
    /** Por qué b_n es decreciente (solo si converge). */
    decWhy?: string;
    /** El límite numérico en el infinito converge demasiado lento para el oráculo (ln n, √n). */
    noOracle?: boolean;
    /** Primer índice de la serie (por defecto 1); se usa 2 cuando b_1 = 0 (ln n / n). */
    n0?: number;
  };
}

/** Menor N ≥ 1 con n(n+1) ≥ k (b_{n+1} ≤ b_n para n/(n²+k)). */
const nFor = (k: number): number => {
  let n = 1;
  while (n * (n + 1) < k) n++;
  return n;
};

const BFAMS: BFam[] = [
  {
    lvl: 1,
    conv: true,
    make: (rng) => {
      const a = rng.pick([1, 2, 3]);
      const k = rng.int(1, 6);
      const den = `${a === 1 ? '' : a}n + ${k}`;
      return {
        tex: fr('1', den),
        ex: `1/(${a}n + ${k})`,
        lim: ans.num(0),
        limTex: '0',
        limWhy: r`El denominador $${den}$ crece sin límite, así que $b_n \to 0$.`,
        decWhy: r`Al aumentar $n$ el denominador $${den}$ aumenta, y una fracción con numerador fijo y denominador mayor es menor: $b_{n+1} < b_n$ para todo $n$.`,
      };
    },
  },
  {
    lvl: 1,
    conv: true,
    make: () => ({
      tex: fr('1', r`\sqrt{n}`),
      ex: '1/sqrt(n)',
      lim: ans.num(0),
      limTex: '0',
      limWhy: r`$\sqrt{n}$ crece sin límite, así que $b_n \to 0$.`,
      decWhy: r`Como $\sqrt{n}$ aumenta con $n$, $\frac{1}{\sqrt{n}}$ disminuye: $b_{n+1} < b_n$ para todo $n$.`,
    }),
  },
  {
    lvl: 2,
    conv: true,
    make: (rng) => {
      const k = rng.int(3, 14);
      const N = nFor(k);
      return {
        tex: fr('n', `n^{2} + ${k}`),
        ex: `n/(n^2 + ${k})`,
        lim: ans.num(0),
        limTex: '0',
        limWhy: r`Divide numerador y denominador entre $n^{2}$: $b_n = \frac{1/n}{1 + ${k}/n^{2}} \to 0$, porque $\frac{1}{n} \to 0$ y $\frac{${k}}{n^{2}} \to 0$.`,
        decWhy: r`Al desarrollar, $b_{n+1} \le b_n$ equivale a $${k} \le n(n+1)$, y eso se cumple para todo $n \ge ${N}$ (pues $${N}\cdot ${N + 1} = ${N * (N + 1)} \ge ${k}$ y $n(n+1)$ crece). Basta que $b_n$ sea decreciente a partir de cierto $n$.`,
      };
    },
  },
  {
    lvl: 3,
    conv: true,
    make: () => ({
      tex: fr(r`\ln n`, 'n'),
      ex: 'ln(n)/n',
      lim: ans.num(0),
      limTex: '0',
      limWhy: r`Es de la forma $\frac{\infty}{\infty}$; por l'Hôpital, $\lim \frac{\ln x}{x} = \lim \frac{1}{x} = 0$.`,
      decWhy: r`Con $f(x) = \frac{\ln x}{x}$, $f'(x) = \frac{1 - \ln x}{x^{2}} < 0$ cuando $x > e$. Así $b_n$ es decreciente para $n \ge 3$, y eso basta.`,
      n0: 2,
    }),
  },
  {
    lvl: 3,
    conv: true,
    make: (rng) => {
      const c = rng.int(2, 3);
      return {
        tex: fr('n', `${c}^{n}`),
        ex: `n/${c}^n`,
        lim: ans.num(0),
        limTex: '0',
        limWhy: r`Una exponencial de base $${c} > 1$ crece mucho más rápido que $n$ (por l'Hôpital, $\lim \frac{x}{${c}^{x}} = 0$), así que $b_n \to 0$.`,
        decWhy: r`El cociente $\frac{b_{n+1}}{b_n} = \frac{n+1}{${c}\,n}$ es menor o igual que $1$ para $n \ge 1$ (porque $n + 1 \le 2n \le ${c}n$), así que $b_{n+1} \le b_n$.`,
      };
    },
  },
  {
    lvl: 3,
    conv: true,
    make: () => ({
      tex: fr('1', r`\ln(n+1)`),
      ex: '1/ln(n + 1)',
      lim: ans.num(0),
      limTex: '0',
      limWhy: r`$\ln(n+1) \to \infty$, así que $b_n \to 0$.`,
      decWhy: r`Como $\ln(n+1)$ aumenta con $n$, su inverso disminuye: $b_{n+1} < b_n$ para todo $n$.`,
      noOracle: true,
    }),
  },
  /* --- divergen: b_n no tiende a 0 --- */
  {
    lvl: 1,
    conv: false,
    make: (rng) => {
      const k = rng.int(1, 5);
      return {
        tex: fr('n', `n + ${k}`),
        ex: `n/(n + ${k})`,
        lim: ans.num(1),
        limTex: '1',
        limWhy: r`Divide numerador y denominador entre $n$: $b_n = \frac{1}{1 + ${k}/n} \to 1$, porque $\frac{${k}}{n} \to 0$.`,
      };
    },
  },
  {
    lvl: 2,
    conv: false,
    make: (rng) => {
      let a = rng.int(1, 5);
      let c = rng.int(2, 5);
      for (let i = 0; i < 30 && a === c; i++) c = rng.int(2, 5);
      if (a === c) a = c + 1;
      const b = rng.int(1, 5);
      const d = rng.int(1, 5);
      const L = F(a, c);
      return {
        tex: fr(`${a === 1 ? '' : a}n + ${b}`, `${c}n + ${d}`),
        ex: `(${a}n + ${b})/(${c}n + ${d})`,
        lim: fracAns(L),
        limTex: fmt.num(L),
        limWhy: r`Divide numerador y denominador entre $n$: $b_n = \frac{${a} + ${b}/n}{${c} + ${d}/n} \to \frac{${a}}{${c}}${L.n === a && L.d === c ? '' : ` = ${fmt.num(L)}`}$.`,
      };
    },
  },
  {
    lvl: 3,
    conv: false,
    make: (rng) => {
      const k = rng.int(1, 4);
      return {
        tex: fr(r`\sqrt{n}`, r`\sqrt{n} + ${k}`),
        ex: `sqrt(n)/(sqrt(n) + ${k})`,
        lim: ans.num(1),
        limTex: '1',
        limWhy: r`Divide numerador y denominador entre $\sqrt{n}$: $b_n = \frac{1}{1 + ${k}/\sqrt{n}} \to 1$.`,
        noOracle: true,
      };
    },
  },
  {
    lvl: 3,
    conv: false,
    make: () => ({
      tex: r`\left(1 + \frac{1}{n}\right)^{n}`,
      ex: '(1 + 1/n)^n',
      lim: ans.exact('e'),
      limTex: 'e',
      limWhy: r`Es el límite que define al número $e$: $\left(1 + \frac{1}{n}\right)^{n} \to e \approx 2.718$.`,
    }),
  },
];

function prueba(rng: Rng, level: Level): Problem {
  const wantConv = rng.bool(0.55);
  const pool = BFAMS.filter((f) => f.conv === wantConv && (level === 1 ? f.lvl === 1 : level === 2 ? f.lvl <= 2 : f.lvl >= 2));
  const fam = rng.pick(pool);
  const b = fam.make(rng);
  const sign = rng.pick(['n+1', 'n']);
  const conv = fam.conv;

  const steps = [
    step(r`Escribe la serie como $\sum (-1)^{${sign}} b_n$ e identifica $b_n$, la parte positiva de cada término (sin el signo).`, r`b_n = ${b.tex}`),
    step(r`Calcula el límite de $b_n$. ${b.limWhy}`, r`\lim_{n\to\infty} b_n = ${b.limTex}`, {
      prompt: r`¿Cuánto vale $\lim_{n\to\infty} b_n$?`,
      answer: b.lim,
    }),
  ];
  if (conv) {
    steps.push(
      step(r`Como $\lim b_n = 0$, falta ver que $b_n$ sea decreciente (al menos desde cierto $n$). ${b.decWhy}`),
      step(r`Se cumplen las dos hipótesis de la prueba de la serie alternante ($b_n$ positiva, decreciente y con límite $0$): la serie **converge**.`),
    );
  } else {
    steps.push(
      step(
        r`Como $\lim b_n = ${b.limTex} \ne 0$, los términos $(-1)^{${sign}} b_n$ no tienden a $0$: sus valores absolutos se acercan a $${b.limTex}$. La prueba de la serie alternante exige $b_n \to 0$, así que no aplica; en cambio, la prueba de la divergencia sí: la serie **diverge**.`,
      ),
    );
  }

  return {
    variant: 'prueba',
    statement: r`Considera la serie $${sumTex(r`(-1)^{${sign}}\,${b.tex}`, b.n0 ?? 1)}$. Halla $\lim_{n\to\infty} b_n$, donde $b_n$ es la parte positiva de cada término, y decide si la serie converge o diverge.`,
    answer: ans.multi([
      [r`$\lim_{n\to\infty} b_n =$`, b.lim],
      [r`La serie`, convDiv(conv)],
    ]),
    oracle: b.noOracle ? undefined : { kind: 'limit', f: b.ex, var: 'n', at: 'inf', part: 0 },
    seconds: level === 1 ? 70 : level === 2 ? 100 : 140,
    hints: [
      r`La prueba de la serie alternante pide dos cosas de $b_n$: que $b_n \to 0$ y que sea decreciente. Empieza por el límite.`,
      conv
        ? r`Si el límite es $0$, comprueba que $b_n$ disminuye al crecer $n$ (aunque sea solo a partir de cierto $n$).`
        : r`Si $b_n$ no tiende a $0$, los términos de la serie tampoco tienden a $0$: ¿qué dice entonces la prueba de la divergencia?`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ¿desde qué n es decreciente b_n?                               */
/* -------------------------------------------------------------------------- */

function monotonia(rng: Rng, level: Level): Problem {
  const useExp = level >= 2 && rng.bool(level === 2 ? 0.4 : 0.6);
  if (!useExp) {
    let k = 6;
    let N = 2;
    for (let i = 0; i < 100; i++) {
      k = level === 1 ? rng.int(3, 12) : rng.int(8, 60);
      N = nFor(k);
      if (N >= 2) break;
    }
    const b = fr('n', `n^{2} + ${k}`);
    return {
      variant: 'monotonia',
      statement: r`Para aplicar la prueba de la serie alternante a $${sumTex(r`(-1)^{n+1}\,${b}`)}$ hay que comprobar que $b_n = ${b}$ es decreciente. Halla el menor entero $N \ge 1$ tal que $b_{n+1} \le b_n$ para todo $n \ge N$.`,
      answer: ans.num(N),
      seconds: 120,
      hints: [
        r`Plantea $b_{n+1} \le b_n$, pasa los denominadores multiplicando (son positivos) y simplifica: queda una desigualdad sencilla en $n$.`,
        r`Prueba valores de $n$ hasta que la desigualdad empiece a cumplirse: el lado que crece lo hace con $n$, así que ya no se vuelve a romper.`,
      ],
      traps: N > 1 ? [{ answer: String(N - 1), message: r`Con $n = ${N - 1}$ la desigualdad $${k} \le n(n+1)$ aún no se cumple: $${N - 1}\cdot ${N} = ${(N - 1) * N} < ${k}$.` }] : undefined,
      solution: [
        step(r`Plantea la desigualdad con los dos términos consecutivos.`, r`\frac{n+1}{(n+1)^{2} + ${k}} \le \frac{n}{n^{2} + ${k}}`),
        step(
          r`Los denominadores son positivos: multiplica en cruz y desarrolla.`,
          r`(n+1)(n^{2} + ${k}) \le n\left((n+1)^{2} + ${k}\right) \iff n^{3} + n^{2} + ${k}n + ${k} \le n^{3} + 2n^{2} + n + ${k}n`,
        ),
        step(
          r`Cancela lo común: queda una condición sencilla.`,
          r`${k} \le n^{2} + n = n(n+1)`,
          { prompt: r`¿Cuánto vale $n(n+1)$ cuando $n = ${N - 1}$?`, answer: ans.num((N - 1) * N) },
        ),
        step(
          r`El producto $n(n+1)$ crece con $n$. Para $n = ${N - 1}$ vale $${(N - 1) * N}$, que es menor que $${k}$; para $n = ${N}$ vale $${N * (N + 1)} \ge ${k}$. Entonces $b_n$ es decreciente desde $N = ${N}$.`,
          r`N = ${N}`,
        ),
      ],
    };
  }
  // b_n = n^j / c^n:  b_{n+1} ≤ b_n  ⇔  (n+1)^j ≤ c·n^j
  let j = 2;
  let c = 2;
  let N = 3;
  for (let i = 0; i < 100; i++) {
    j = rng.int(2, level === 3 ? 4 : 3);
    c = rng.int(2, 3);
    N = 1;
    while ((N + 1) ** j > c * N ** j) N++;
    if (N >= 2) break;
  }
  const b = fr(`n^{${j}}`, `${c}^{n}`);
  const lhs = (N - 1 + 1) ** j; // (n+1)^j en n = N-1
  const rhsPrev = c * (N - 1) ** j;
  return {
    variant: 'monotonia',
    statement: r`Para aplicar la prueba de la serie alternante a $${sumTex(r`(-1)^{n+1}\,${b}`)}$ hay que comprobar que $b_n = ${b}$ es decreciente. Halla el menor entero $N \ge 1$ tal que $b_{n+1} \le b_n$ para todo $n \ge N$.`,
    answer: ans.num(N),
    seconds: 130,
    hints: [
      r`Calcula el cociente $\frac{b_{n+1}}{b_n}$ y pide que sea menor o igual que $1$.`,
      r`Te queda una desigualdad entre $(n+1)^{${j}}$ y $${c}\,n^{${j}}$. Prueba con $n = 1, 2, 3, \ldots$ hasta que se cumpla; $\left(1 + \frac{1}{n}\right)^{${j}}$ disminuye al crecer $n$, así que ya no se rompe.`,
    ],
    traps: [{ answer: String(N - 1), message: r`Con $n = ${N - 1}$ aún se tiene $(n+1)^{${j}} = ${lhs} > ${rhsPrev} = ${c}\,n^{${j}}$: $b_n$ todavía no decrece.` }],
    solution: [
      step(
        r`Divide $b_{n+1}$ entre $b_n$ y simplifica; $b_{n+1} \le b_n$ equivale a que el cociente sea $\le 1$ (los términos son positivos).`,
        r`\frac{b_{n+1}}{b_n} = \frac{(n+1)^{${j}}}{${c}^{n+1}} \cdot \frac{${c}^{n}}{n^{${j}}} = \frac{(n+1)^{${j}}}{${c}\,n^{${j}}} \le 1 \iff (n+1)^{${j}} \le ${c}\,n^{${j}}`,
      ),
      step(
        r`Prueba valores de $n$. Para $n = ${N - 1}$: $(n+1)^{${j}} = ${lhs}$ y $${c}\,n^{${j}} = ${rhsPrev}$.`,
        r`${lhs} > ${rhsPrev} \quad (\text{no se cumple})`,
        { prompt: r`¿Cuánto vale $(n+1)^{${j}}$ cuando $n = ${N - 1}$?`, answer: ans.num(lhs) },
      ),
      step(
        r`Para $n = ${N}$: $(n+1)^{${j}} = ${(N + 1) ** j}$ y $${c}\,n^{${j}} = ${c * N ** j}$, y ahora sí se cumple. Como $\left(1 + \frac{1}{n}\right)^{${j}}$ disminuye al crecer $n$, la desigualdad sigue cumpliéndose para todo $n \ge ${N}$.`,
        r`${(N + 1) ** j} \le ${c * N ** j} \quad (\text{se cumple}) \;\Rightarrow\; N = ${N}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 3 y 4: error de una suma parcial                                 */
/* -------------------------------------------------------------------------- */

interface DenFam {
  lvl: 1 | 2 | 3;
  /** Denominador d(m) de b_m = 1/d(m): número, LaTeX y sintaxis del motor. `m` es un átomo (dígitos o `(N+1)`). */
  num: (m: number) => number;
  tex: (m: string, raw: string) => string;
  ex: (m: number) => string;
  /** b_n en LaTeX para el enunciado. */
  bTex: string;
}

const isNum = (m: string): boolean => /^\d+$/.test(m);

const DENS: DenFam[] = [
  { lvl: 1, num: (m) => m ** 2, tex: (m) => `${m}^{2}`, ex: (m) => `${m}^2`, bTex: fr('1', 'n^{2}') },
  { lvl: 1, num: (m) => m ** 3, tex: (m) => `${m}^{3}`, ex: (m) => `${m}^3`, bTex: fr('1', 'n^{3}') },
  { lvl: 1, num: (m) => 2 * m + 1, tex: (m) => (isNum(m) ? `2\\cdot ${m} + 1` : `2${m} + 1`), ex: (m) => `2*${m} + 1`, bTex: fr('1', '2n + 1') },
  { lvl: 2, num: (m) => m ** 2 + 1, tex: (m) => `${m}^{2} + 1`, ex: (m) => `${m}^2 + 1`, bTex: fr('1', 'n^{2} + 1') },
  { lvl: 2, num: (m) => 3 * m - 1, tex: (m) => (isNum(m) ? `3\\cdot ${m} - 1` : `3${m} - 1`), ex: (m) => `3*${m} - 1`, bTex: fr('1', '3n - 1') },
  { lvl: 3, num: (m) => m * 2 ** m, tex: (m, raw) => `${m}\\cdot 2^{${raw}}`, ex: (m) => `${m}*2^${m}`, bTex: fr('1', r`n\cdot 2^{n}`) },
  { lvl: 3, num: (m) => [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800][m]!, tex: (m) => `${m}!`, ex: (m) => `${m}!`, bTex: fr('1', 'n!') },
];

const par = (m: string): string => (isNum(m) ? m : `(${m})`);

function pickDen(rng: Rng, level: Level): DenFam {
  return rng.pick(DENS.filter((d) => (level === 1 ? d.lvl === 1 : level === 2 ? d.lvl <= 2 : d.lvl >= 2)));
}

function cotaError(rng: Rng, level: Level): Problem {
  const d = pickDen(rng, level);
  const N = level === 1 ? rng.int(2, 5) : level === 2 ? rng.int(3, 8) : rng.int(3, 7);
  const den = d.num(N + 1);
  const sumN = fmt.num(N);

  return {
    variant: 'cota-error',
    statement: r`La serie alternante $${sumTex(r`(-1)^{n+1}\,${d.bTex}`)}$ converge por la prueba de la serie alternante. Se aproxima su suma $S$ con la suma parcial $S_{${sumN}}$ (los primeros $${sumN}$ términos). Según esa prueba, ¿qué cota garantiza el error $|S - S_{${sumN}}|$? Escribe la cota como fracción simplificada.`,
    answer: ans.frac(1, den),
    oracle: { kind: 'value', expr: `1/(${d.ex(N + 1)})` },
    seconds: 70,
    hints: [
      r`La prueba dice que el error al detenerte después de $N$ términos es, en valor absoluto, a lo más el primer término que no sumaste.`,
      r`El primer término que no sumaste es $b_{${N + 1}}$: sustituye $n = ${N + 1}$ en $b_n$.`,
    ],
    traps: [
      { answer: Frac.of(1, d.num(N)).toExpr(), message: r`Esa es $b_{${N}}$, el **último** término que sí sumaste. La cota es el primero que **no** sumaste: $b_{${N + 1}}$.` },
    ],
    solution: [
      step(
        r`Las hipótesis se cumplen ($b_n = ${d.bTex}$ es positiva, decreciente y tiende a $0$), así que se puede acotar el error: $|S - S_N| \le b_{N+1}$, el primer término omitido.`,
        r`|S - S_{${sumN}}| \le b_{${sumN} + 1} = b_{${N + 1}}`,
        { prompt: r`¿Qué valor de $n$ hay que sustituir en $b_n$ para la cota?`, answer: ans.num(N + 1) },
      ),
      step(r`Sustituye $n = ${N + 1}$ en $b_n$.`, r`b_{${N + 1}} = \frac{1}{${d.tex(String(N + 1), String(N + 1))}} = \frac{1}{${den}}`),
      step(r`Por lo tanto, el error de la aproximación es a lo más $\frac{1}{${den}}$.`, r`|S - S_{${sumN}}| \le \frac{1}{${den}}`),
    ],
  };
}

function terminos(rng: Rng, level: Level): Problem {
  let d = pickDen(rng, level);
  let inv = 100;
  let m = 3;
  for (let i = 0; i < 300; i++) {
    d = pickDen(rng, level);
    inv = rng.pick(level === 1 ? [10, 20, 50, 100] : level === 2 ? [50, 100, 200, 500] : [100, 500, 1000, 5000, 10000]);
    m = 2;
    while (m < 200 && d.num(m) <= inv) m++;
    // m es el menor índice con b_m < 1/inv; el número de términos que se suman es N = m − 1.
    if (d.num(m) > inv && m - 1 >= 2 && m - 1 <= 45) break;
  }
  const N = m - 1;
  const tolTex = fmt.num(1 / inv);

  return {
    variant: 'terminos',
    statement: r`La serie alternante $${sumTex(r`(-1)^{n+1}\,${d.bTex}`)}$ converge. Se aproxima su suma con la suma parcial $S_N$ de los primeros $N$ términos. Con la cota del error de la prueba de la serie alternante, ¿cuál es el menor $N$ que garantiza un error menor que $${tolTex}$?`,
    answer: ans.num(N),
    seconds: 120,
    hints: [
      r`El error cumple $|S - S_N| \le b_{N+1}$. Pide que $b_{N+1} < ${tolTex}$.`,
      r`Con $b_n = \frac{1}{\text{denominador}}$, la condición $b_{N+1} < ${tolTex}$ equivale a que el denominador en $n = N+1$ supere $${inv}$. Busca el primer $n$ en que eso pasa; ese es $N + 1$.`,
    ],
    traps: [
      { answer: String(m), message: r`$${m}$ es el valor de $N + 1$, el índice del primer término omitido. El número de términos que sumas es una unidad menos: $N = ${m} - 1$.` },
    ],
    solution: [
      step(
        r`El error de $S_N$ es a lo más el primer término omitido, $b_{N+1}$. Para garantizar error menor que $${tolTex}$ basta con $b_{N+1} < ${tolTex}$.`,
        r`b_{N+1} = \frac{1}{${d.tex('(N+1)', 'N+1')}} < \frac{1}{${inv}}`,
      ),
      step(
        r`Como los dos lados son positivos, invertir cambia el sentido de la desigualdad: el denominador debe superar $${inv}$.`,
        r`${d.tex(par('N+1'), 'N+1')} > ${inv}`,
      ),
      step(
        r`Prueba valores de $N+1$: con $${m - 1}$ el denominador vale $${d.num(m - 1)}$, que no supera $${inv}$; con $${m}$ vale $${d.num(m)}$, que sí lo supera.`,
        r`${d.tex(String(m - 1), String(m - 1))} = ${d.num(m - 1)} \le ${inv}, \qquad ${d.tex(String(m), String(m))} = ${d.num(m)} > ${inv}`,
        { prompt: r`¿Cuál es el menor valor de $N + 1$ que cumple la desigualdad?`, answer: ans.num(m) },
      ),
      step(r`Entonces $N + 1 = ${m}$, es decir, hay que sumar al menos $N = ${N}$ términos.`, r`N = ${m} - 1 = ${N}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series/alternantes',

  lesson: {
    intro: r`Una **serie alternante** cambia de signo en cada término: $\sum (-1)^{n+1} b_n$ con $b_n > 0$. Aunque $\sum b_n$ pueda divergir, la alternancia hace que los términos se cancelen parcialmente, y la serie converge si $b_n$ **decrece y tiende a $0$**. Además, al detenerte en una suma parcial, el error es menor que el primer término que dejaste fuera.`,

    visual: {
      text: r`Cada punto es una suma parcial de $1 - \frac{1}{2} + \frac{1}{3} - \frac{1}{4} + \cdots$. Los puntos \rojo{rojos} (sumas con un número impar de términos) quedan por **arriba** del valor final y bajan; los \azul{azules} (número par) quedan por **abajo** y suben. La recta \verde{verde} es la suma de la serie: siempre queda atrapada entre dos sumas parciales consecutivas, así que el error es menor que el salto siguiente, $b_{N+1}$.

La tabla compara tres series: solo la primera y la tercera cumplen las dos condiciones ($b_n \to 0$ y decreciente).`,
      figures: [
        {
          figure: graph({
            x: [0, 10],
            y: [0.4, 1.1],
            hlines: [{ at: Math.log(2), color: 'verde', label: r`S = \ln 2 \approx 0.693` }],
            segments: PARTIAL.slice(0, -1).map((s, i) => ({ from: [i + 1, s] as [number, number], to: [i + 2, PARTIAL[i + 1]!] as [number, number], color: 'gris' as const, dashed: true })),
            points: PARTIAL.map((s, i) => ({
              x: i + 1,
              y: s,
              color: (i % 2 === 0 ? 'rojo' : 'azul') as 'rojo' | 'azul',
              label: i < 2 ? `S_{${i + 1}}` : undefined,
            })),
            xLabel: 'N',
            alt: `Nueve sumas parciales de la serie alternante uno menos un medio más un tercio, y así sucesivamente. Los puntos rojos de índice impar quedan arriba y descienden; los azules de índice par quedan abajo y ascienden; ambos se acercan a una recta verde en cero coma seis nueve tres.`,
          }),
          caption: r`Las sumas \rojo{impares} bajan y las \azul{pares} suben hacia la suma \verde{$S$}: el error nunca supera el siguiente término.`,
        },
        {
          figure: table({
            headers: [r`Serie`, r`¿$b_n \to 0$?`, r`¿$b_n$ decrece?`, r`Conclusión`],
            rows: [
              [r`$\sum (-1)^{n+1} \frac{1}{n}$`, 'sí', 'sí', 'converge'],
              [r`$\sum (-1)^{n+1} \frac{n}{n+1}$`, r`no ($b_n \to 1$)`, '—', 'diverge (divergencia)'],
              [r`$\sum (-1)^{n} \frac{\ln n}{n}$`, 'sí', r`sí, desde $n \ge 3$`, 'converge'],
            ],
            alt: `Tabla de tres series alternantes. Uno entre n converge; n entre n más uno diverge porque su término no tiende a cero; logaritmo de n entre n converge porque decrece desde n igual a tres.`,
          }),
          caption: r`Para concluir convergencia hacen falta las dos condiciones; si $b_n \not\to 0$, la serie diverge.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas sobre una recta dando pasos cada vez más cortos: uno hacia adelante, el siguiente hacia atrás, otra vez hacia adelante, y así sucesivamente. Si cada paso es más corto que el anterior y los pasos se acercan a cero, no puedes irte lejos: terminas acercándote a un punto fijo. Esa es la prueba de la serie alternante. Te pide dos cosas sobre el tamaño de los términos, sin contar el signo: que vayan disminuyendo, y que tiendan a cero. Si se cumplen las dos, la serie converge. Si los pasos no se acercan a cero, la serie diverge, porque seguirías rebotando sin parar. Y hay un regalo: si te detienes después de cierto número de pasos, el error que cometes es menor que el tamaño del siguiente paso, el que no diste. Así puedes saber cuántos términos necesitas para la precisión que quieres.',
      mnemonic: 'Pasos que se acortan y tienden a cero: la serie llega a un punto; el error es el próximo paso.',
      selfTalk: 'Explica en voz alta por qué, si los pasos alternados se acortan hasta cero, la suma queda atrapada y por qué el error es menor que el primer paso omitido.',
    },

    reading: {
      text: r`**Prueba de la serie alternante.** Sea $b_n > 0$ y considera $\sum_{n=1}^{\infty} (-1)^{n+1} b_n$ (o $\sum (-1)^{n} b_n$). Si

1. $b_{n+1} \le b_n$ para todo $n \ge N$ (la sucesión es decreciente, al menos desde cierto $N$), y
2. $\lim_{n\to\infty} b_n = 0$,

entonces la serie converge.

**Estimación del error.** Si $S$ es la suma y $S_N$ la suma de los primeros $N$ términos, bajo esas hipótesis

$$|S - S_N| \le b_{N+1}.$$

**Procedimiento.**

1. Identifica $b_n$ (el término sin el factor $(-1)^n$).
2. Calcula $\lim b_n$. Si no es $0$, la serie **diverge** por la prueba de la divergencia.
3. Si es $0$, comprueba que $b_n$ es decreciente: con $b_{n+1} \le b_n$ directamente, con el cociente $\frac{b_{n+1}}{b_n} \le 1$ o con $f'(x) \le 0$.
4. Concluye convergencia. Para el error, usa $b_{N+1}$.

**Notas.** Si $b_n$ no es decreciente, la prueba no concluye (no equivale a divergencia). Que la serie alternante converja no significa que $\sum b_n$ lo haga: por ejemplo, $\sum \frac{(-1)^{n+1}}{n}$ converge, pero $\sum \frac{1}{n}$ diverge.`,
      terms: [
        { term: 'Serie alternante', def: r`Serie cuyos términos alternan de signo: $\sum (-1)^{n} b_n$ con $b_n > 0$.` },
        { term: 'Suma parcial', def: r`$S_N$, la suma de los primeros $N$ términos de la serie.` },
        { term: 'Cota del error', def: r`En una serie alternante que cumple la prueba, $|S - S_N| \le b_{N+1}$, el primer término omitido.` },
      ],
    },

    kinesthetic: {
      activity: r`Con el deslizador $a$ cambia $b_n = \frac{1}{n^{a}}$ y observa los puntos: ¿decrecen? ¿hacia dónde van? Luego **predice** y comprueba con la lectura de la cota: para $N = 5$, la cota del error es $b_{6} = \frac{1}{6^{a}}$. Encuentra el menor $a$ del deslizador para el que esa cota ya es menor que $0.001$. Después, por tu cuenta, suma a mano los primeros cinco términos de $1 - \frac{1}{4} + \frac{1}{9} - \frac{1}{16} + \frac{1}{25}$ y di entre qué dos valores queda la suma de toda la serie sabiendo que el error es menor que $b_{6}$.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.5, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [0, 8],
          y: [0, 1.1],
          fns: [{ expr: '1/x^a', color: 'azul', domain: [1, 8], dashed: true }],
          points: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ x: n, y: `1/${n}^a`, color: 'azul' as const })),
          xLabel: 'n',
          alt: `Puntos azules que representan b sub n igual a uno entre n elevado a a, para n de uno a siete, sobre una curva punteada que baja hacia cero. Entre mayor es a, más rápido bajan.`,
        }),
        readouts: [
          { label: r`Cota del error con $N = 5$: $b_{6}$`, expr: '1/6^a', decimals: 5 },
          { label: r`Cota con $N = 9$: $b_{10}$`, expr: '1/10^a', decimals: 5 },
        ],
        prompt: r`Mientras $a > 0$ los puntos \azul{azules} decrecen hacia $0$: la serie cumple la prueba. Entre mayor sea $a$, más pequeña es la cota del error.`,
      },
    },

    formulas: [
      r`\sum (-1)^{n+1} b_n \text{ converge si } b_{n+1} \le b_n \text{ y } \lim_{n\to\infty} b_n = 0`,
      r`|S - S_N| \le b_{N+1}`,
    ],

    mistakes: [
      {
        wrong: r`«$\sum (-1)^{n+1}\frac{n}{n+1}$ alterna de signo, así que converge».`,
        right: r`$b_n = \frac{n}{n+1} \to 1 \ne 0$, así que la serie **diverge**.`,
        why: r`Alternar el signo no basta: hace falta que $b_n \to 0$. Si los términos no tienden a $0$, la serie diverge por la prueba de la divergencia.`,
      },
      {
        wrong: r`«$b_n$ no es decreciente, así que la serie alternante diverge».`,
        right: r`Si falla una hipótesis, la prueba **no concluye**: hay que usar otra.`,
        why: r`El teorema da una condición suficiente: si se cumple, converge; si no se cumple, no se puede afirmar nada con ella (y la serie podría converger o divergir).`,
      },
      {
        wrong: r`«El error de $S_{5}$ es a lo más $b_{5}$».`,
        right: r`El error de $S_{5}$ es a lo más $b_{6}$.`,
        why: r`$S_5$ ya incluye $b_5$. La cota es el primer término que **no** sumaste, $b_{N+1}$.`,
      },
    ],

    realWorld: r`Calculadoras y programas aproximan constantes como $\ln 2$ o $\pi$ con series alternantes; la cota $b_{N+1}$ les dice cuántos términos sumar para garantizar los decimales que muestran.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'monotonia':
        return monotonia(rng, level);
      case 'cota-error':
        return cotaError(rng, level);
      case 'terminos':
        return terminos(rng, level);
      default:
        return prueba(rng, level);
    }
  },
});
