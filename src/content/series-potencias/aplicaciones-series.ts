/**
 * Límites e integrales con series: límites de forma 0/0 con series de Maclaurin, aproximación de integrales
 * definidas integrando término a término y cuántos términos hacen falta para una precisión dada.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  F, arrayTerms, baseEx, baseTex, fact, numAns, seriesArray, seriesTerms, termsTex,
  type BaseKey,
} from './_series-potencias-b';

const VARIANTS = ['limite', 'cociente', 'integral-aprox', 'terminos-necesarios'] as const;
type Variant = (typeof VARIANTS)[number];

const monoTex = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);
const monoEx = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^${k}`);
const LIM = r`\lim_{x \to 0}`;

/* -------------------------------------------------------------------------- */
/*  Numeradores que se cancelan                                                */
/* -------------------------------------------------------------------------- */

type Piece = { c: Frac; fn: { key: BaseKey; a: Frac } } | { c: Frac; k: number };

interface Num {
  pieces: Piece[];
  /** Grado de la primera potencia que sobrevive. */
  p0: number;
  /** Coeficiente de esa potencia. */
  lead: Frac;
  tex: string;
  ex: string;
}

const isFn = (p: Piece): p is { c: Frac; fn: { key: BaseKey; a: Frac } } => 'fn' in p;

const D_MAX = 7;

function build(pieces: Piece[]): Num {
  const arr: Frac[] = Array.from({ length: D_MAX + 1 }, () => Frac.ZERO);
  for (const p of pieces) {
    if (isFn(p)) {
      const s = seriesArray(p.fn.key, p.fn.a, 1, D_MAX);
      s.forEach((c, k) => {
        arr[k] = arr[k].add(c.mul(p.c));
      });
    } else arr[p.k] = arr[p.k].add(p.c);
  }
  const p0 = arr.findIndex((c) => !c.isZero());
  if (p0 < 0) throw new Error('numerador nulo');
  return {
    pieces,
    p0,
    lead: arr[p0],
    tex: fmt.terms(pieces.map((p) => [p.c, isFn(p) ? baseTex(p.fn.key, p.fn.a, 1) : monoTex(p.k)] as const)),
    ex: ex.terms(pieces.map((p) => [p.c, isFn(p) ? baseEx(p.fn.key, p.fn.a, 1) : monoEx(p.k)] as const)),
  };
}

const fn = (key: BaseKey, a: Frac, c: Frac | number = 1): Piece => ({ c: F(c), fn: { key, a } });
const mono = (k: number, c: Frac | number): Piece => ({ c: F(c), k });

/** Plantillas de numeradores con parámetro `a` (todas se anulan en 0). */
const TEMPLATES: Record<string, (a: Frac) => Piece[]> = {
  // grado 1 (no hay cancelación, pero hay que reconocer la serie)
  sen1: (a) => [fn('sen', a)],
  exp1: (a) => [fn('exp', a), mono(0, -1)],
  ln1: (a) => [fn('ln', a)],
  atan1: (a) => [fn('atan', a)],
  // grado 2
  exp2: (a) => [fn('exp', a), mono(0, -1), mono(1, a.neg())],
  cos2: (a) => [fn('cos', a), mono(0, -1)],
  onecos2: (a) => [mono(0, 1), fn('cos', a, -1)],
  ln2: (a) => [fn('ln', a), mono(1, a.neg())],
  // grado 3
  sen3: (a) => [fn('sen', a), mono(1, a.neg())],
  atan3: (a) => [fn('atan', a), mono(1, a.neg())],
  sinh3: (a) => [fn('exp', a), fn('exp', a.neg(), -1), mono(1, a.mul(-2))],
  exp3: () => [fn('exp', F(1)), mono(0, -1), mono(1, -1), mono(2, F(-1, 2))],
  ln3: () => [fn('ln', F(1)), mono(1, -1), mono(2, F(1, 2))],
  // grado 4 y 5
  cos4: (a) => [fn('cos', a), mono(0, -1), mono(2, a.mul(a).div(2))],
  sen5: () => [fn('sen', F(1)), mono(1, -1), mono(3, F(1, 6))],
};

const BY_DEGREE: Record<number, string[]> = {
  1: ['sen1', 'exp1', 'ln1', 'atan1'],
  2: ['exp2', 'cos2', 'onecos2', 'ln2'],
  3: ['sen3', 'atan3', 'sinh3', 'exp3', 'ln3'],
  4: ['cos4'],
  5: ['sen5'],
};

/** Plantillas con parámetro libre (a puede variar) o fijo. */
const FIXED = new Set(['exp3', 'ln3', 'sen5']);

function pickTemplate(rng: Rng, p: number, level: Level): { name: string; a: Frac } {
  const name = rng.pick(BY_DEGREE[p]);
  let a: Frac;
  if (FIXED.has(name)) a = F(1);
  else if (name === 'cos4') a = F(rng.pick([1, 2]));
  else if (level === 1 && p > 1) a = F(1);
  else if (level === 1) a = F(rng.pick([2, 3, -2, 3]));
  else if (level === 2) a = F(rng.pick([1, 2, -2, 3, -1, 3]));
  else a = rng.pick([F(2), F(-2), F(3), F(-3), F(1, 2), F(-1, 2), F(-1), F(1), F(3, 2)]);
  return { name, a };
}

/** Series (hasta el grado p) de cada función de un numerador, para el paso 1 de la solución. */
function seriesLines(num: Num): string {
  const lines: string[] = [];
  for (const p of num.pieces) {
    if (!isFn(p)) continue;
    const arr = seriesArray(p.fn.key, p.fn.a, 1, num.p0);
    lines.push(r`${baseTex(p.fn.key, p.fn.a, 1)} &= ${termsTex(arrayTerms(arr))} + \cdots`);
  }
  return r`\begin{aligned} ${lines.join(' \\\\ ')} \end{aligned}`;
}

/** Numerador con cada función sustituida por su serie. */
function substituted(num: Num, p: number): string {
  const items = num.pieces.map((pc) => {
    if (isFn(pc)) {
      const arr = seriesArray(pc.fn.key, pc.fn.a, 1, p);
      return [pc.c, r`\left(${termsTex(arrayTerms(arr))} + \cdots\right)`] as const;
    }
    return [pc.c, monoTex(pc.k)] as const;
  });
  return fmt.terms(items);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: límite con x^p en el denominador                               */
/* -------------------------------------------------------------------------- */

function limite(rng: Rng, level: Level): Problem {
  const degs = level === 1 ? [1, 2, 2, 3] : level === 2 ? [2, 3, 3, 4, 5] : [2, 3, 4, 5];
  for (let i = 0; i < 100; i++) {
    const p = rng.pick(degs);
    const { name, a } = pickTemplate(rng, p, level);
    let pieces = TEMPLATES[name](a);
    if (rng.bool(0.3) && p >= 2 && name !== 'cos4') pieces = pieces.map((pc) => ({ ...pc, c: pc.c.neg() }) as Piece);
    const num = build(pieces);
    if (num.p0 !== p) continue;
    const L = num.lead;
    const wrongFact = L.mul(fact(p));
    const traps: NonNullable<Problem['traps']> = [];
    if (!wrongFact.equals(L)) {
      traps.push({ answer: wrongFact.toExpr(), message: r`Parece que no dividiste entre el factorial: el coeficiente de $${monoTex(p)}$ en una serie de Maclaurin lleva $\frac{1}{${p}!}$ (o el factorial que corresponda al término).` });
    }
    if (!L.neg().equals(L)) {
      traps.push({ answer: L.neg().toExpr(), message: r`Revisa el signo: fíjate en los signos de los términos de las series y en el orden de la resta del numerador.` });
    }
    const steps: SolutionStep[] = [
      step(r`Al sustituir $x = 0$ el cociente es de la forma $\frac{0}{0}$. Escribe la serie de Maclaurin de cada función hasta el grado ${p}, el exponente del denominador.`, seriesLines(num)),
      step(
        r`Sustituye las series en el numerador. Los términos de grado menor que ${p} se cancelan.`,
        r`${num.tex} = ${substituted(num, p)} = ${termsTex([{ c: L, k: p }])} + \cdots`,
        { prompt: r`¿Cuál es la primera potencia de $x$ que no se cancela en el numerador?`, answer: ans.num(p) },
      ),
      step(
        r`Divide entre $${monoTex(p)}$: el primer término se queda sin $x$ y los demás conservan alguna potencia de $x$.`,
        r`\frac{${num.tex}}{${monoTex(p)}} = ${fmt.num(L)} + (\text{términos con } x)`,
      ),
      step(r`Cuando $x \to 0$ los términos con $x$ tienden a $0$; solo queda el coeficiente.`, r`${LIM} \frac{${num.tex}}{${monoTex(p)}} = ${fmt.num(L)}`),
    ];
    return {
      variant: 'limite',
      statement: r`Calcula $${LIM}\dfrac{${num.tex}}{${monoTex(p)}}$ usando series de Maclaurin. Escribe el resultado como entero o fracción simplificada.`,
      answer: numAns(L),
      oracle: { kind: 'limit', f: `(${num.ex})/${monoEx(p)}`, at: 0 },
      solution: steps,
      hints: [
        r`Reemplaza cada función por su serie de Maclaurin hasta el término de $${monoTex(p)}$. ¿Qué términos del numerador se cancelan?`,
        r`El primer término que sobrevive es un múltiplo de $${monoTex(p)}$; al dividir entre $${monoTex(p)}$ queda una constante más términos que tienden a $0$.`,
      ],
      traps,
      seconds: level === 1 ? 100 : level === 2 ? 150 : 200,
    };
  }
  throw new Error('limite: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cociente de dos funciones que se anulan                        */
/* -------------------------------------------------------------------------- */

function cociente(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const p = level === 1 ? 1 : level === 2 ? rng.pick([2, 2, 3]) : rng.pick([2, 3, 3]);
    const A = pickTemplate(rng, p, level);
    const B = pickTemplate(rng, p, level);
    if (A.name === B.name && A.a.equals(B.a)) continue;
    const N = build(TEMPLATES[A.name](A.a));
    const D = build(TEMPLATES[B.name](B.a));
    if (N.p0 !== p || D.p0 !== p) continue;
    const L = N.lead.div(D.lead);
    if (L.equals(1) || L.equals(-1)) continue;
    const invL = D.lead.div(N.lead);
    const traps: NonNullable<Problem['traps']> = [{ answer: invL.toExpr(), message: r`Invertiste el cociente: el límite es (coeficiente del numerador) entre (coeficiente del denominador).` }];
    const steps: SolutionStep[] = [
      step(r`Al sustituir $x = 0$ numerador y denominador valen $0$. Escribe la serie de cada función hasta el grado ${p}.`, r`\begin{aligned} ${seriesLinesPair(N, D)} \end{aligned}`),
      step(
        r`Sustituye y cancela en el numerador y en el denominador: la primera potencia que sobrevive es $${monoTex(p)}$ en ambos.`,
        r`\begin{aligned} ${N.tex} &= ${termsTex([{ c: N.lead, k: p }])} + \cdots \\ ${D.tex} &= ${termsTex([{ c: D.lead, k: p }])} + \cdots \end{aligned}`,
        { prompt: r`¿Cuál es el coeficiente de $${monoTex(p)}$ en el denominador?`, answer: numAns(D.lead) },
      ),
      step(
        r`Divide numerador y denominador entre $${monoTex(p)}$ y deja que $x \to 0$: solo importan los coeficientes líderes.`,
        r`${LIM} \frac{${termsTex([{ c: N.lead, k: p }])} + \cdots}{${termsTex([{ c: D.lead, k: p }])} + \cdots} = \frac{${fmt.paren(N.lead)}}{${fmt.paren(D.lead)}}${`\\frac{${fmt.paren(N.lead)}}{${fmt.paren(D.lead)}}` === fmt.num(L) ? "" : ` = ${fmt.num(L)}`}`,
      ),
    ];
    return {
      variant: 'cociente',
      statement: r`Calcula $${LIM}\dfrac{${N.tex}}{${D.tex}}$ usando series de Maclaurin. Escribe el resultado como entero o fracción simplificada.`,
      answer: numAns(L),
      ...(p === 1 ? { oracle: { kind: 'limit' as const, f: `(${N.ex})/(${D.ex})`, at: 0 } } : {}),
      solution: steps,
      hints: [
        r`Escribe las series de Maclaurin del numerador y del denominador por separado, hasta el grado ${p}.`,
        r`Si el numerador empieza con $c_{1}${monoTex(p)}$ y el denominador con $c_{2}${monoTex(p)}$, el límite es $\frac{c_{1}}{c_{2}}$.`,
      ],
      traps,
      seconds: level === 1 ? 120 : level === 2 ? 180 : 240,
    };
  }
  throw new Error('cociente: no se pudo generar');
}

function seriesLinesPair(N: Num, D: Num): string {
  const grab = (n: Num): string[] => {
    const out: string[] = [];
    for (const p of n.pieces) {
      if (!isFn(p)) continue;
      const arr = seriesArray(p.fn.key, p.fn.a, 1, n.p0);
      out.push(r`${baseTex(p.fn.key, p.fn.a, 1)} &= ${termsTex(arrayTerms(arr))} + \cdots`);
    }
    return out;
  };
  const seen = new Set<string>();
  return [...grab(N), ...grab(D)].filter((l) => (seen.has(l) ? false : (seen.add(l), true))).join(' \\\\ ');
}

/* -------------------------------------------------------------------------- */
/*  Integrales                                                                 */
/* -------------------------------------------------------------------------- */

interface Integrand {
  key: BaseKey;
  a: Frac;
  m: number;
  s: number;
  alt: boolean;
}

const INTEGRANDS: Integrand[] = [
  { key: 'exp', a: F(-1), m: 2, s: 0, alt: true },
  { key: 'exp', a: F(-1, 2), m: 2, s: 0, alt: true },
  { key: 'sen', a: F(1), m: 2, s: 0, alt: true },
  { key: 'cos', a: F(1), m: 2, s: 0, alt: true },
  { key: 'sen', a: F(1), m: 1, s: -1, alt: true },
  { key: 'atan', a: F(1), m: 1, s: -1, alt: true },
  { key: 'ln', a: F(1), m: 1, s: -1, alt: true },
  { key: 'atan', a: F(1), m: 2, s: 0, alt: true },
  { key: 'ln', a: F(1), m: 2, s: 0, alt: true },
  { key: 'exp', a: F(1), m: 2, s: 0, alt: false },
];

function integrandTex(g: Integrand): string {
  const f = baseTex(g.key, g.a, g.m);
  return g.s === -1 ? r`\frac{${f}}{x}` : f;
}

/** Términos (c·x^k) de la serie del integrando, primeros `count`. */
function integrandTerms(g: Integrand, count: number): { c: Frac; k: number }[] {
  return seriesTerms(g.key, g.a, g.m, count, g.s).map((t) => ({ c: t.c, k: t.k }));
}

/** Términos ya integrados de 0 a x: c/(k+1) · x^(k+1). */
const integrated = (ts: { c: Frac; k: number }[]): { c: Frac; k: number }[] => ts.map((t) => ({ c: t.c.div(t.k + 1), k: t.k + 1 }));

function integralAprox(rng: Rng, level: Level): Problem {
  const g = rng.pick(INTEGRANDS);
  const b = level === 1 ? F(1) : level === 2 ? rng.pick([F(1, 2), F(1), F(1, 3)]) : rng.pick([F(1, 2), F(2, 3), F(1), F(1, 3), F(3, 4)]);
  const dec = level === 3 ? 5 : 4;
  const ts = integrandTerms(g, 3);
  const its = integrated(ts);
  const vals = its.map((t) => t.c.mul(b.pow(t.k)));
  const S = vals.reduce((acc, v) => acc.add(v), Frac.ZERO);
  const fTex = integrandTex(g);
  const bTex = fmt.num(b);
  const evalLine = vals.map((v, j) => (j === 0 ? fmt.num(v) : fmt.signed(v))).join(' ');
  const bPow = (k: number): string => (b.equals(1) ? "" : k === 1 ? (b.isInt() ? fmt.num(b) : `\\left(${fmt.num(b)}\\right)`) : `\\left(${fmt.num(b)}\\right)^{${k}}`);
  const direct = its
    .map((t, j) => {
      const head = j === 0 ? fmt.num(t.c) : fmt.signed(t.c);
      return b.equals(1) ? head : `${head}\\cdot ${bPow(t.k)}`;
    })
    .join(" ");
  const secondVal = vals[1];
  return {
    variant: 'integral-aprox',
    statement: r`Aproxima la integral $\displaystyle\int_{0}^{${bTex}} ${fTex}\,\dd x$ con series: integra término a término los primeros tres términos distintos de cero de la serie de Maclaurin del integrando y suma el resultado. Redondea a ${dec} decimales.`,
    answer: ans.rounded(S.toNumber(), dec),
    oracle: { kind: 'value', expr: its.map((t) => `(${t.c.toExpr()})*${b.toNumber()}^${t.k}`).join('+'), at: {} },
    solution: [
      step(r`Escribe la serie de Maclaurin del integrando con sus primeros tres términos distintos de cero.`, r`${fTex} = ${termsTex(ts)} + \cdots`),
      step(
        r`Integra cada término: $\int c\,x^{k}\,\dd x = \frac{c\,x^{k+1}}{k+1}$.`,
        r`\int ${fTex}\,\dd x \approx ${termsTex(its)}`,
        { prompt: r`¿Cuál es el coeficiente del segundo término de la integral?`, answer: numAns(its[1].c) },
      ),
      step(r`Evalúa de $0$ a $${bTex}$: en $x = 0$ todos los términos valen $0$.`, r`${direct} = ${evalLine}`),
      step(r`Suma y redondea.`, r`\int_{0}^{${bTex}} ${fTex}\,\dd x \approx ${fmt.num(S)} \approx ${fmt.dec(S.toNumber(), dec)}`),
    ].map((s) => s),
    hints: [
      r`Primero escribe la serie de Maclaurin de $${fTex}$ (sustituye en una serie conocida) y quédate con tres términos.`,
      r`Integra cada potencia: $x^{k}$ se vuelve $\frac{x^{k+1}}{k+1}$. Después evalúa en $${bTex}$; el límite inferior $0$ aporta $0$.`,
    ],
    seconds: level === 1 ? 150 : 200,
    calc: true,
    ...(secondVal ? {} : {}),
  };
}

function terminosNecesarios(rng: Rng, level: Level): Problem {
  const alts = INTEGRANDS.filter((g) => g.alt);
  for (let i = 0; i < 300; i++) {
    const g = rng.pick(alts);
    const b = level === 1 ? F(1) : rng.pick([F(1, 2), F(1), F(1, 3), F(2, 3)]);
    const tolExp = level === 1 ? rng.pick([2, 3]) : level === 2 ? rng.pick([3, 4]) : rng.pick([4, 5]);
    const tol = 10 ** -tolExp;
    const N = 8;
    let ts: { c: Frac; k: number }[];
    let its: { c: Frac; k: number }[];
    try {
      ts = integrandTerms(g, N);
      its = integrated(ts);
    } catch {
      continue;
    }
    const mags = its.map((t) => Math.abs(t.c.toNumber()) * b.toNumber() ** t.k);
    // los términos deben decrecer para poder usar la estimación de series alternantes
    if (mags.slice(0, 10).some((m, j, arr) => j > 0 && m >= arr[j - 1])) continue;
    const n = mags.findIndex((m) => m < tol); // índice del primer término omitido = número de términos sumados
    if (n < 2 || n > 8) continue;
    if (Math.abs(mags[n] - tol) < tol * 1e-6) continue;
    const bTex = fmt.num(b);
    const fTex = integrandTex(g);
    const shown = Array.from({ length: n + 1 }, (_, j) => j).filter((j) => j >= Math.max(0, n - 2));
    const lines = shown.map((j) => {
      return r`\text{término } ${j + 1}: \quad ${fmtApprox(mags[j])} ${mags[j] < tol ? '<' : '\\ge'} ${fmtDec(tol)}`;
    });
    const traps: NonNullable<Problem['traps']> = [
      { answer: String(n + 1), message: r`El error de sumar $n$ términos es menor que el **primer término que no sumas**, el término $n + 1$. Si ese término ya es menor que la tolerancia, bastan $n$ términos.` },
    ];
    if (n - 1 >= 1) traps.push({ answer: String(n - 1), message: r`Con ${n - 1} términos, el primer término omitido (el ${n}) todavía es mayor o igual que $${fmtDec(tol)}$: aún no basta.` });
    return {
      variant: 'terminos-necesarios',
      statement: r`Se aproxima $\displaystyle\int_{0}^{${bTex}} ${fTex}\,\dd x$ integrando término a término la serie de Maclaurin del integrando. La serie resultante es alternante y sus términos decrecen en valor absoluto, así que el error es menor que el primer término omitido. ¿Cuántos términos distintos de cero hay que sumar, como mínimo, para garantizar un error menor que $${fmtDec(tol)}$?`,
      answer: ans.num(n),
      solution: [
        step(r`Escribe la serie del integrando y intégrala término a término.`, r`\int ${fTex}\,\dd x = ${termsTex(its.slice(0, 4))} + \cdots`),
        step(
          r`Evalúa en $x = ${bTex}$ y calcula el tamaño de cada término de la serie. Como es alternante y decreciente, el error de sumar $n$ términos es menor que el término $n + 1$.`,
          r`\begin{aligned} ${lines.join(' \\\\ ')} \end{aligned}`,
          { prompt: r`¿Cuánto vale el término 1 de la serie evaluada en $x = ${bTex}$? (en valor absoluto)`, answer: numAns(its[0].c.abs().mul(b.pow(its[0].k))) },
        ),
        step(r`El primer término menor que $${fmtDec(tol)}$ es el término ${n + 1}. Se queda fuera de la suma, así que se suman los $${n}$ términos anteriores.`, r`n = ${n}`),
      ],
      hints: [
        r`Evalúa los términos de la serie integrada en $x = ${bTex}$ y busca el primer término cuyo valor absoluto sea menor que $${fmtDec(tol)}$.`,
        r`Ese término ya no se suma: el número de términos que sí sumas es uno menos que su posición.`,
      ],
      traps,
      seconds: 150,
      calc: true,
    };
  }
  throw new Error('terminos-necesarios: no se pudo generar');
}

/** Decimal sin ceros sobrantes. */
function fmtDec(x: number): string {
  if (x >= 0.001) return x.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
  return x.toFixed(10).replace(/0+$/, '').replace(/\.$/, '');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series-potencias/aplicaciones-series',

  lesson: {
    intro: r`Una serie de Maclaurin convierte una función complicada en un polinomio, y con polinomios todo es más fácil. En un límite de la forma $\frac{0}{0}$ reemplazas cada función por su serie: los términos que se cancelan dejan ver el valor. Para una integral sin antiderivada elemental, como $\int e^{-x^{2}}\,\dd x$, integras la serie término a término y sumas los primeros términos.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $e^{x} - 1 - x$ y la curva \rojo{roja} es $\frac{x^{2}}{2}$. Cerca de $x = 0$ son casi idénticas, porque la serie de $e^{x}$ dice que $e^{x} - 1 - x = \frac{x^{2}}{2} + \frac{x^{3}}{6} + \cdots$. Por eso el cociente $\frac{e^{x} - 1 - x}{x^{2}}$ se acerca a $\frac{1}{2}$ cuando $x \to 0$.

En la segunda figura, el área \azul{azul} bajo $e^{-x^{2}}$ entre $0$ y $1$ es la integral que queremos. La curva \rojo{roja} es el polinomio $1 - x^{2} + \frac{x^{4}}{2}$ (los tres primeros términos de la serie). Su área se calcula fácil: $1 - \frac{1}{3} + \frac{1}{10} \approx 0.7667$, cercana al valor real $0.7468$.`,
      figures: [
        {
          figure: graph({
            x: [-1.5, 1.5],
            y: [-0.5, 3],
            fns: [
              { expr: 'e^x - 1 - x', color: 'azul', label: r`e^{x}-1-x` },
              { expr: 'x^2/2', color: 'rojo', label: r`\frac{x^{2}}{2}` },
            ],
            alt: 'La curva azul de e a la x menos uno menos x y la parábola roja x al cuadrado entre dos, casi superpuestas cerca del origen.',
          }),
          caption: r`Cerca de $0$, \azul{$e^{x}-1-x$} y \rojo{$\frac{x^{2}}{2}$} casi coinciden: su cociente tiende a $1$ y el cociente con $x^{2}$ tiende a $\frac{1}{2}$.`,
        },
        {
          figure: graph({
            x: [-0.3, 1.5],
            y: [-0.1, 1.3],
            fns: [
              { expr: 'e^(-x^2)', color: 'azul' },
              { expr: '1 - x^2 + x^4/2', color: 'rojo' },
            ],
            areas: [{ expr: 'e^(-x^2)', from: 0, to: 1, color: 'azul' }],
            alt: 'La curva azul de e a la menos x al cuadrado, con el área bajo ella entre cero y uno sombreada, y el polinomio rojo uno menos x al cuadrado más x a la cuarta entre dos, que la sigue de cerca entre cero y uno.',
          }),
          caption: r`El área \azul{azul} es $\int_{0}^{1} e^{-x^{2}}\dd x$. El polinomio \rojo{rojo} la imita entre $0$ y $1$, y su área sí se calcula con la regla de la potencia.`,
        },
      ],
    },

    auditory: {
      script:
        'Las series nos ayudan con dos tipos de problemas. El primero son los límites que dan cero entre cero. ' +
        'Imagina que quieres el límite, cuando equis tiende a cero, de e elevado a equis menos uno menos equis, todo entre equis al cuadrado. ' +
        'Sustituyes e elevado a equis por su serie: uno, más equis, más equis al cuadrado entre dos, y más términos. Al restar uno y equis, queda equis al cuadrado entre dos, más términos con potencias mayores. ' +
        'Divides entre equis al cuadrado, y queda un medio más términos que se hacen cero. Así el límite es un medio. ' +
        'La clave es escribir la serie hasta la potencia que aparece en el denominador. ' +
        'El segundo problema son las integrales sin antiderivada, como la de e elevado a menos equis al cuadrado. Escribes la serie del integrando, integras cada término con la regla de la potencia, y sumas los primeros. ' +
        'Si la serie es alternante, el error es menor que el primer término que dejaste fuera.',
      mnemonic: 'Serie hasta el grado del denominador; en integrales, integra término a término y vigila el primer término omitido.',
      selfTalk: 'Explica en voz alta por qué, al calcular un límite con series, basta escribir los términos hasta la potencia que aparece en el denominador.',
    },

    reading: {
      text: r`**Límites con series.** Sea $\frac{N(x)}{D(x)}$ con $N(0) = D(0) = 0$. Si las series de Maclaurin dan $N(x) = c_{1}x^{p} + \cdots$ y $D(x) = c_{2}x^{p} + \cdots$ con $c_{1}, c_{2} \ne 0$, entonces

$$\lim_{x \to 0} \frac{N(x)}{D(x)} = \frac{c_{1}}{c_{2}}.$$

Si el denominador es simplemente $x^{p}$, el límite es $c_{1}$ (si $N$ empieza en $x^{p}$), $0$ (si empieza en una potencia mayor que $p$) o no existe como número finito (si empieza en una potencia menor).

**Procedimiento.**

1. Comprueba que el límite es de la forma $\frac{0}{0}$.
2. Escribe las series de Maclaurin de las funciones hasta la potencia del denominador (o hasta que el numerador deje de cancelarse).
3. Simplifica el numerador: los términos de grado menor deben cancelarse.
4. Divide entre la potencia de $x$ más baja y haz $x \to 0$: los términos que conservan una $x$ tienden a $0$.

**Integrales con series.** Si $f(x) = \sum c_{n}x^{n}$ converge en $|x| < R$ y $|b| < R$, entonces

$$\int_{0}^{b} f(x)\,\dd x = \sum_{n=0}^{\infty} \frac{c_{n}\,b^{n+1}}{n+1}.$$

Para aproximar, suma los primeros términos. **Estimación del error.** Si la serie obtenida es alternante y sus términos decrecen en valor absoluto hacia $0$, el error de sumar $n$ términos es menor que el primer término omitido (el término $n + 1$). En otros casos se usa la desigualdad de Taylor.

**Notas.**

- Para integrar la serie de una función como $\frac{\sen x}{x}$, primero divide la serie entre $x$ y después intégrala.
- Escribe siempre la sustitución con paréntesis: $e^{-x^{2}}$ se obtiene cambiando $u$ por $-x^{2}$ en $e^{u}$.
- Es el mismo resultado que con la regla de L'Hôpital, pero sin derivar repetidamente.`,
      terms: [
        { term: 'Forma indeterminada 0/0', def: r`Límite de un cociente en el que numerador y denominador tienden a $0$.` },
        { term: 'Integración término a término', def: r`Integrar una serie de potencias integrando cada término; válida dentro del intervalo de convergencia.` },
        { term: 'Estimación de series alternantes', def: r`Si los términos decrecen a $0$ y alternan de signo, el error de una suma parcial es menor que el primer término omitido.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración de $\int_{0}^{b} e^{-x^{2}}\dd x$. El área \azul{azul} crece cuando mueves $b$. 1) **Predice**: si $b = 1$, ¿el valor aproximado con cuatro términos quedará por arriba o por debajo del valor real, $0.7468$? Compruébalo con la lectura. 2) Aumenta $b$ y mira cómo cambia el primer término omitido (la última lectura): ¿para qué valores de $b$ es menor que $0.001$? 3) Con lápiz, integra la serie de $e^{-x^{2}}$ término a término con $b = 0.5$ y suma los tres primeros términos; compáralos con la lectura de cuatro términos. ¿Cuánto cambió?`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.2, max: 1.5, step: 0.1, value: 1 }],
        graph: graph({
          x: [-0.3, 2],
          y: [-0.2, 1.3],
          fns: [
            { expr: 'e^(-x^2)', color: 'azul' },
            { expr: '1 - x^2 + x^4/2 - x^6/6 + x^8/24', color: 'rojo' },
          ],
          areas: [{ expr: 'e^(-x^2)', from: 0, to: 'b', color: 'azul' }],
          alt: 'La curva azul de e a la menos x al cuadrado con el área sombreada entre cero y b, y su polinomio de Taylor de grado ocho en rojo, que la sigue de cerca para valores pequeños de x.',
        }),
        readouts: [
          { label: r`Aproximación con 4 términos`, expr: 'b - b^3/3 + b^5/10 - b^7/42', decimals: 5 },
          { label: r`Primer término omitido ($\frac{b^{9}}{216}$)`, expr: 'b^9/216', decimals: 5 },
        ],
        prompt: r`Mueve $b$: el área \azul{azul} es la integral y el número de la primera lectura la aproxima. El error es menor que la segunda lectura.`,
      },
    },

    formulas: [
      r`\lim_{x \to 0} \frac{c\,x^{p} + \cdots}{x^{p}} = c`,
      r`\int_{0}^{b} \sum_{n} c_{n}x^{n}\,\dd x = \sum_{n} \frac{c_{n}\,b^{n+1}}{n+1}`,
      r`\text{Serie alternante decreciente: } |\text{error}| < |\text{primer término omitido}|`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{x \to 0}\frac{\sen x - x}{x^{3}}$: como $\sen x \approx x$, queda $\frac{x - x}{x^{3}} = 0$.`,
        right: r`$\sen x = x - \frac{x^{3}}{6} + \cdots$, así que el límite es $-\frac{1}{6}$.`,
        why: r`Se cortó la serie demasiado pronto. Con denominador $x^{3}$ hay que escribir la serie hasta $x^{3}$: el término que sobrevive a la resta es justamente el de $x^{3}$.`,
      },
      {
        wrong: r`$\int_{0}^{1} e^{-x^{2}}\dd x \approx \int_{0}^{1}\left(1 - x^{2} + \frac{x^{4}}{2}\right)\dd x = 1 - 1 + \frac{1}{2}$`,
        right: r`$= 1 - \frac{1}{3} + \frac{1}{10}$`,
        why: r`Al integrar $x^{k}$ hay que dividir entre $k + 1$. Olvidarlo equivale a evaluar el polinomio en $x = 1$ en lugar de integrarlo.`,
      },
      {
        wrong: r`«Sumé 3 términos, así que el error es menor que el tercer término.»`,
        right: r`El error es menor que el **cuarto** término, el primero que no sumaste.`,
        why: r`En una serie alternante decreciente, el resto después de $n$ términos está acotado por el término $n + 1$.`,
      },
    ],

    realWorld: r`Los programas de cálculo usan series para evaluar integrales sin antiderivada elemental, como la de la campana de Gauss $e^{-x^{2}}$ en estadística, y los físicos las usan para ver cómo se comporta una fórmula cuando una cantidad es muy pequeña.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'cociente':
        return cociente(rng, level);
      case 'integral-aprox':
        return integralAprox(rng, level);
      case 'terminos-necesarios':
        return terminosNecesarios(rng, level);
      default:
        return limite(rng, level);
    }
  },
});

/** Valor aproximado legible: decimal corto o notación científica con 3 cifras. */
function fmtApprox(x: number): string {
  if (x >= 0.01) return String(Number(x.toFixed(5)));
  const e = Math.floor(Math.log10(x));
  const m = Number((x / 10 ** e).toPrecision(3));
  return `${m}\\times 10^{${e}}`;
}
