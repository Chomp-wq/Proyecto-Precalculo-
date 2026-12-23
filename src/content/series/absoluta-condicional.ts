/**
 * Convergencia absoluta y condicional: clasificar una serie con signos variables.
 * (Se usan solo las pruebas ya vistas: serie p, geométrica, comparación, serie alternante y divergencia.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng, ChoiceAnswer } from '@/core/types';
import { F, convDiv, sumTex } from './_series-b';

const VARIANTS = ['clasifica', 'valores-p', 'afirmaciones'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: clasificar                                                     */
/* -------------------------------------------------------------------------- */

type Cls = 'abs' | 'cond' | 'div';

interface Fam {
  lvl: 1 | 2 | 3;
  cls: Cls;
  make: (rng: Rng) => {
    /** Término a_n completo (con su signo) en LaTeX. */
    a: string;
    n0: number;
    /** |a_n| en LaTeX. */
    abs: string;
    /** Por qué Σ|a_n| converge o diverge (RichText). */
    absWhy: string;
    /** Por qué la serie con signos converge (solo cond). */
    altWhy?: string;
    /** Por qué la serie diverge (solo div). */
    divWhy?: string;
  };
}

const pSer = (p: string, conv: boolean): string =>
  conv
    ? r`$\sum |a_n|$ es una serie $p$ con $p = ${p} > 1$: **converge**.`
    : r`$\sum |a_n|$ es una serie $p$ con $p = ${p} \le 1$: **diverge**.`;

const nFor = (k: number): number => {
  let n = 1;
  while (n * (n + 1) < k) n++;
  return n;
};

/** Fracción c/d coprima con c < d (razón menor que 1) o c > d. */
function ratio(rng: Rng, small: boolean): { c: number; d: number } {
  for (let i = 0; i < 100; i++) {
    const x = rng.int(1, 6);
    const y = rng.int(2, 7);
    if (x === y || gcd(x, y) !== 1) continue;
    if (small ? x < y : x > y) return { c: x, d: y };
  }
  return small ? { c: 2, d: 3 } : { c: 3, d: 2 };
}

const FAMS: Fam[] = [
  /* --- absolutamente convergentes --- */
  {
    lvl: 1,
    cls: 'abs',
    make: (rng) => {
      const p = rng.pick([2, 3]);
      return { a: r`\frac{(-1)^{n}}{n^{${p}}}`, n0: 1, abs: r`\frac{1}{n^{${p}}}`, absWhy: pSer(String(p), true) };
    },
  },
  {
    lvl: 1,
    cls: 'abs',
    make: (rng) => {
      const { c, d } = ratio(rng, true);
      return {
        a: r`\left(-\frac{${c}}{${d}}\right)^{n}`,
        n0: 1,
        abs: r`\left(\frac{${c}}{${d}}\right)^{n}`,
        absWhy: r`$\sum |a_n| = \sum \left(\frac{${c}}{${d}}\right)^{n}$ es geométrica con $r = \frac{${c}}{${d}}$ y $|r| < 1$: **converge**.`,
      };
    },
  },
  {
    lvl: 2,
    cls: 'abs',
    make: (rng) => {
      const k = rng.int(1, 8);
      return {
        a: r`\frac{(-1)^{n}}{n^{2} + ${k}}`,
        n0: 1,
        abs: r`\frac{1}{n^{2} + ${k}}`,
        absWhy: r`Como $\frac{1}{n^{2} + ${k}} \le \frac{1}{n^{2}}$ y $\sum \frac{1}{n^{2}}$ converge (serie $p$, $p = 2$), por comparación directa $\sum |a_n|$ **converge**.`,
      };
    },
  },
  {
    lvl: 2,
    cls: 'abs',
    make: () => ({
      a: r`\frac{(-1)^{n}}{n\sqrt{n}}`,
      n0: 1,
      abs: r`\frac{1}{n\sqrt{n}}`,
      absWhy: r`Como $n\sqrt{n} = n^{3/2}$, $\sum |a_n|$ es una serie $p$ con $p = \frac{3}{2} > 1$: **converge**.`,
    }),
  },
  {
    lvl: 3,
    cls: 'abs',
    make: () => ({
      a: r`\frac{(-1)^{n}(n+1)}{n^{3}}`,
      n0: 1,
      abs: r`\frac{n+1}{n^{3}}`,
      absWhy: r`Para $n \ge 1$, $n + 1 \le 2n$, así que $\frac{n+1}{n^{3}} \le \frac{2n}{n^{3}} = \frac{2}{n^{2}}$, y $\sum \frac{2}{n^{2}}$ converge (serie $p$ con $p = 2$). Por comparación directa, $\sum |a_n|$ **converge**.`,
    }),
  },
  {
    lvl: 3,
    cls: 'abs',
    make: () => ({
      a: r`\frac{(-1)^{n}\ln n}{n^{2}}`,
      n0: 2,
      abs: r`\frac{\ln n}{n^{2}}`,
      absWhy: r`Compara en el límite con $b_n = \frac{1}{n^{3/2}}$ (serie $p$ con $p = \frac{3}{2}$, que converge): $\frac{|a_n|}{b_n} = \frac{\ln n}{\sqrt{n}} \to 0$ (por l'Hôpital). Con $L = 0$ y $\sum b_n$ convergente, $\sum |a_n|$ **converge**.`,
    }),
  },
  /* --- condicionalmente convergentes --- */
  {
    lvl: 1,
    cls: 'cond',
    make: (rng) => {
      const alt = rng.pick(['n+1', 'n']);
      return {
        a: r`\frac{(-1)^{${alt}}}{n}`,
        n0: 1,
        abs: r`\frac{1}{n}`,
        absWhy: r`$\sum |a_n| = \sum \frac{1}{n}$ es la serie armónica (serie $p$ con $p = 1$): **diverge**.`,
        altWhy: r`Aquí $b_n = \frac{1}{n}$ es positiva, decreciente y tiende a $0$: por la prueba de la serie alternante, la serie **converge**.`,
      };
    },
  },
  {
    lvl: 1,
    cls: 'cond',
    make: () => ({
      a: r`\frac{(-1)^{n}}{\sqrt{n}}`,
      n0: 1,
      abs: r`\frac{1}{\sqrt{n}}`,
      absWhy: r`Como $\frac{1}{\sqrt{n}} = \frac{1}{n^{1/2}}$, $\sum |a_n|$ es una serie $p$ con $p = \frac{1}{2} \le 1$: **diverge**.`,
      altWhy: r`Aquí $b_n = \frac{1}{\sqrt{n}}$ es positiva, decreciente y tiende a $0$: por la prueba de la serie alternante, la serie **converge**.`,
    }),
  },
  {
    lvl: 2,
    cls: 'cond',
    make: (rng) => {
      const a = rng.int(2, 4);
      const k = rng.int(1, 5);
      return {
        a: r`\frac{(-1)^{n}}{${a}n + ${k}}`,
        n0: 1,
        abs: r`\frac{1}{${a}n + ${k}}`,
        absWhy: r`Compara en el límite con $b_n = \frac{1}{n}$: $\frac{|a_n|}{b_n} = \frac{n}{${a}n + ${k}} \to \frac{1}{${a}}$, positivo y finito. Como $\sum \frac{1}{n}$ diverge, $\sum |a_n|$ **diverge**.`,
        altWhy: r`Aquí $b_n = \frac{1}{${a}n + ${k}}$ es positiva y decreciente (el denominador crece) y tiende a $0$: por la prueba de la serie alternante, la serie **converge**.`,
      };
    },
  },
  {
    lvl: 2,
    cls: 'cond',
    make: (rng) => {
      const k = rng.int(2, 12);
      const N = nFor(k);
      return {
        a: r`\frac{(-1)^{n}\,n}{n^{2} + ${k}}`,
        n0: 1,
        abs: r`\frac{n}{n^{2} + ${k}}`,
        absWhy: r`Compara en el límite con $b_n = \frac{1}{n}$: $\frac{|a_n|}{b_n} = \frac{n^{2}}{n^{2} + ${k}} \to 1$. Como $\sum \frac{1}{n}$ diverge, $\sum |a_n|$ **diverge**.`,
        altWhy: r`Aquí $b_n = \frac{n}{n^{2} + ${k}} \to 0$, y $b_{n+1} \le b_n$ equivale a $${k} \le n(n+1)$, que se cumple desde $n \ge ${N}$: es decreciente a partir de ahí. Por la prueba de la serie alternante, la serie **converge**.`,
      };
    },
  },
  {
    lvl: 3,
    cls: 'cond',
    make: () => ({
      a: r`\frac{(-1)^{n}\ln n}{n}`,
      n0: 2,
      abs: r`\frac{\ln n}{n}`,
      absWhy: r`Para $n \ge 3$, $\ln n > 1$, así que $\frac{\ln n}{n} > \frac{1}{n}$ y $\sum \frac{1}{n}$ diverge. Por comparación directa, $\sum |a_n|$ **diverge**.`,
      altWhy: r`Aquí $b_n = \frac{\ln n}{n} \to 0$ (l'Hôpital) y es decreciente desde $n \ge 3$ (pues $\left(\frac{\ln x}{x}\right)' = \frac{1 - \ln x}{x^{2}} < 0$ si $x > e$). Por la prueba de la serie alternante, la serie **converge**.`,
    }),
  },
  {
    lvl: 3,
    cls: 'cond',
    make: () => ({
      a: r`\frac{(-1)^{n}}{\sqrt[3]{n}}`,
      n0: 1,
      abs: r`\frac{1}{\sqrt[3]{n}}`,
      absWhy: r`Como $\frac{1}{\sqrt[3]{n}} = \frac{1}{n^{1/3}}$, $\sum |a_n|$ es una serie $p$ con $p = \frac{1}{3} \le 1$: **diverge**.`,
      altWhy: r`Aquí $b_n = \frac{1}{\sqrt[3]{n}}$ es positiva, decreciente y tiende a $0$: por la prueba de la serie alternante, la serie **converge**.`,
    }),
  },
  {
    lvl: 3,
    cls: 'cond',
    make: () => ({
      a: r`\frac{(-1)^{n}\sqrt{n}}{n + 1}`,
      n0: 1,
      abs: r`\frac{\sqrt{n}}{n + 1}`,
      absWhy: r`Compara en el límite con $b_n = \frac{1}{\sqrt{n}}$ (serie $p$ con $p = \frac{1}{2}$, que diverge): $\frac{|a_n|}{b_n} = \frac{n}{n + 1} \to 1$. Entonces $\sum |a_n|$ **diverge**.`,
      altWhy: r`Aquí $b_n = \frac{\sqrt{n}}{n + 1} \to 0$ y es decreciente para $n \ge 1$ (con $f(x) = \frac{\sqrt{x}}{x + 1}$, $f'(x) = \frac{1 - x}{2\sqrt{x}\,(x + 1)^{2}} \le 0$ si $x \ge 1$). Por la prueba de la serie alternante, la serie **converge**.`,
    }),
  },
  /* --- divergentes --- */
  {
    lvl: 1,
    cls: 'div',
    make: (rng) => {
      const k = rng.int(1, 5);
      return {
        a: r`\frac{(-1)^{n}\,n}{n + ${k}}`,
        n0: 1,
        abs: r`\frac{n}{n + ${k}}`,
        absWhy: r`Como $|a_n| = \frac{n}{n + ${k}} \to 1 \ne 0$, los términos de $\sum |a_n|$ no tienden a $0$: **diverge**.`,
        divWhy: r`$|a_n| \to 1$, así que $a_n$ no tiende a $0$ (sus valores se acercan a $1$ y a $-1$ alternadamente). Por la prueba de la divergencia, la serie **diverge**.`,
      };
    },
  },
  {
    lvl: 2,
    cls: 'div',
    make: (rng) => {
      const { c, d } = ratio(rng, false);
      return {
        a: r`\left(-\frac{${c}}{${d}}\right)^{n}`,
        n0: 1,
        abs: r`\left(\frac{${c}}{${d}}\right)^{n}`,
        absWhy: r`$\sum |a_n| = \sum \left(\frac{${c}}{${d}}\right)^{n}$ es geométrica con $r = \frac{${c}}{${d}} > 1$: **diverge**.`,
        divWhy: r`La serie es geométrica con razón $r = -\frac{${c}}{${d}}$ y $|r| = \frac{${c}}{${d}} > 1$, así que $|a_n| \to \infty$ y $a_n$ no tiende a $0$: la serie **diverge**.`,
      };
    },
  },
  {
    lvl: 2,
    cls: 'div',
    make: (rng) => {
      let a = rng.int(1, 5);
      let c = rng.int(2, 6);
      for (let i = 0; i < 30 && a === c; i++) c = rng.int(2, 6);
      if (a === c) a = c + 1;
      const b = rng.int(1, 5);
      const L = Frac.of(a, c);
      return {
        a: r`(-1)^{n}\,\frac{${a === 1 ? '' : a}n + ${b}}{${c}n}`,
        n0: 1,
        abs: r`\frac{${a === 1 ? '' : a}n + ${b}}{${c}n}`,
        absWhy: r`Como $|a_n| = \frac{${a === 1 ? '' : a}n + ${b}}{${c}n} \to ${fmt.num(L)} \ne 0$, los términos de $\sum |a_n|$ no tienden a $0$: **diverge**.`,
        divWhy: r`$|a_n| \to ${fmt.num(L)} \ne 0$, así que $a_n$ no tiende a $0$. Por la prueba de la divergencia, la serie **diverge**.`,
      };
    },
  },
  {
    lvl: 3,
    cls: 'div',
    make: () => ({
      a: r`(-1)^{n}\left(1 + \frac{1}{n}\right)^{n}`,
      n0: 1,
      abs: r`\left(1 + \frac{1}{n}\right)^{n}`,
      absWhy: r`Como $|a_n| = \left(1 + \frac{1}{n}\right)^{n} \to e \ne 0$, los términos de $\sum |a_n|$ no tienden a $0$: **diverge**.`,
      divWhy: r`$|a_n| \to e \approx 2.718$, así que $a_n$ no tiende a $0$. Por la prueba de la divergencia, la serie **diverge**.`,
    }),
  },
  {
    lvl: 3,
    cls: 'div',
    make: () => ({
      a: r`\frac{(-1)^{n}\,2^{n}}{n}`,
      n0: 1,
      abs: r`\frac{2^{n}}{n}`,
      absWhy: r`Como $|a_n| = \frac{2^{n}}{n} \to \infty$ (la exponencial crece más rápido que $n$), los términos de $\sum |a_n|$ no tienden a $0$: **diverge**.`,
      divWhy: r`$|a_n| \to \infty$, así que $a_n$ no tiende a $0$. Por la prueba de la divergencia, la serie **diverge**.`,
    }),
  },
];

const CLASSES = ['Absolutamente convergente', 'Condicionalmente convergente', 'Divergente', 'No se puede decidir con estas pruebas'];
const CLS_INDEX: Record<Cls, number> = { abs: 0, cond: 1, div: 2 };

function clasifica(rng: Rng, level: Level): Problem {
  const cls = rng.pick<Cls>(['abs', 'cond', 'cond', 'div']);
  const pool = FAMS.filter((f) => f.cls === cls && (level === 1 ? f.lvl === 1 : level === 2 ? f.lvl <= 2 : f.lvl >= 2));
  const f = rng.pick(pool).make(rng);
  const absConv = cls === 'abs';
  const conv = cls !== 'div';

  const steps = [
    step(
      r`Primero estudia la serie de valores absolutos: quita los signos de $a_n$. ${f.absWhy}`,
      r`\sum |a_n| = ${sumTex(f.abs, f.n0)}`,
      { prompt: r`¿Converge $\sum |a_n|$?`, answer: convDiv(absConv) },
    ),
  ];
  if (cls === 'abs') {
    steps.push(step(r`Como $\sum |a_n|$ converge, la serie es **absolutamente convergente** (y, por eso, también converge).`));
  } else if (cls === 'cond') {
    steps.push(
      step(r`Como $\sum |a_n|$ diverge, la serie **no** es absolutamente convergente. Falta saber si converge con sus signos: revisa la prueba de la serie alternante. ${f.altWhy}`, undefined, {
        prompt: r`¿Converge la serie original $\sum a_n$ (con signos)?`,
        answer: convDiv(true),
      }),
      step(r`Converge, pero no absolutamente: la serie es **condicionalmente convergente**.`),
    );
  } else {
    steps.push(
      step(r`Si $\sum |a_n|$ diverge, aún falta ver la serie con signos. ${f.divWhy}`, undefined, {
        prompt: r`¿Converge la serie original $\sum a_n$ (con signos)?`,
        answer: convDiv(conv),
      }),
      step(r`Como la serie diverge, no es absoluta ni condicionalmente convergente: es **divergente**.`),
    );
  }

  return {
    variant: 'clasifica',
    statement: r`Clasifica la serie $${sumTex(f.a, f.n0)}$ como absolutamente convergente, condicionalmente convergente o divergente.`,
    answer: ans.choice(CLASSES, CLS_INDEX[cls], { fixedOrder: true }),
    seconds: level === 1 ? 80 : level === 2 ? 110 : 150,
    hints: [
      r`Empieza por $\sum |a_n|$: es una serie de términos positivos; usa la serie $p$, la geométrica o una comparación.`,
      r`Si $\sum |a_n|$ diverge, mira la serie con signos: ¿los términos tienden a $0$? Si es así, prueba la serie alternante.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ¿para qué valores de p converge condicionalmente?              */
/* -------------------------------------------------------------------------- */

function valoresP(rng: Rng, level: Level): Problem {
  // |a_n| se comporta como 1/n^e con e = m p − s: cond ⇔ 0 < e ≤ 1 ⇔ s/m < p ≤ (s+1)/m.
  let m = 1;
  let s = 0;
  let aTex: string;
  let eTex: string;
  if (level < 3) {
    for (let i = 0; i < 50; i++) {
      m = level === 1 ? rng.int(1, 3) : rng.int(2, 4);
      const d = rng.pick(level === 1 ? [-2, -1, 1, 2] : [-3, -2, -1, 1, 2]);
      s = -d;
      if (m !== 0) break;
    }
    eTex = fmt.linear(m, -s, 'p');
    aTex = r`\frac{(-1)^{n}}{n^{${eTex}}}`;
  } else {
    m = rng.int(2, 3);
    s = rng.int(1, 3);
    eTex = fmt.linear(m, -s, 'p');
    aTex = r`\frac{(-1)^{n}\,${s === 1 ? 'n' : `n^{${s}}`}}{\left(n^{${m}} + 1\right)^{p}}`;
  }
  const lo = F(s, m);
  const hi = F(s + 1, m);
  const sTex = s === 1 ? 'n' : `n^{${s}}`;

  return {
    variant: 'valores-p',
    statement: r`Sea $p$ un número real. ¿Para qué valores de $p$ la serie $${sumTex(aTex)}$ converge **condicionalmente**? Escribe tu respuesta con notación de intervalos.`,
    answer: ans.interval(ex.interval(lo, hi, false, true)),
    seconds: level === 1 ? 110 : 150,
    hints: [
      level < 3
        ? r`$|a_n| = \frac{1}{n^{${eTex}}}$ es una serie $p$ con exponente $${eTex}$. Converge si ese exponente es mayor que $1$.`
        : r`Para $n$ grande, $|a_n|$ se comporta como $\frac{1}{n^{${eTex}}}$ (potencia del denominador menos la del numerador).`,
      r`La serie condicional pide dos cosas: que **no** converja absolutamente y que **sí** converja con signos (términos $\to 0$ y decrecientes: exponente positivo).`,
    ],
    solution: [
      step(
        level < 3
          ? r`$\sum |a_n|$ es una serie $p$ cuyo exponente es $${eTex}$.`
          : r`Para $n$ grande, $|a_n| = \frac{${sTex}}{(n^{${m}} + 1)^{p}}$ se parece a $\frac{${sTex}}{\left(n^{${m}}\right)^{p}} = \frac{${sTex}}{n^{${m}p}} = \frac{1}{n^{${eTex}}}$; comparando en el límite con esa serie $p$, $\sum |a_n|$ se comporta igual.`,
        r`\sum |a_n| \;\sim\; \sum \frac{1}{n^{${eTex}}}`,
      ),
      step(
        r`Converge absolutamente cuando el exponente es mayor que $1$. Por lo tanto **no** converge absolutamente cuando el exponente es menor o igual que $1$.`,
        r`${eTex} \le 1 \iff p \le ${fmt.num(hi)}`,
      ),
      step(
        r`La serie con signos converge (prueba de la serie alternante) cuando $|a_n| \to 0$ y es decreciente, es decir, cuando el exponente es positivo. Si el exponente es $0$ o negativo, $|a_n|$ no tiende a $0$ y la serie diverge.`,
        r`${eTex} > 0 \iff p > ${fmt.num(lo)}`,
        { prompt: r`¿Para qué valor de $p$ el exponente $${eTex}$ es igual a $0$?`, answer: ans.frac(lo) },
      ),
      step(
        r`Condicional significa: converge con signos pero no absolutamente. Se juntan las dos condiciones.`,
        r`${fmt.num(lo)} < p \le ${fmt.num(hi)} \;\Rightarrow\; p \in ${fmt.interval(lo, hi, false, true)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: afirmaciones                                                   */
/* -------------------------------------------------------------------------- */

interface Claim {
  text: string;
  /** Por qué es verdadera o falsa. */
  why: string;
}

const TRUE_CLAIMS: Claim[] = [
  { text: r`Si $\sum |a_n|$ converge, entonces $\sum a_n$ converge.`, why: r`Es el teorema de la convergencia absoluta: una serie absolutamente convergente converge.` },
  { text: r`Si $\sum a_n$ diverge, entonces $\sum |a_n|$ diverge.`, why: r`Es el contrapositivo del teorema anterior: si $\sum |a_n|$ convergiera, $\sum a_n$ convergería.` },
  { text: r`La serie $\sum \frac{(-1)^{n+1}}{n}$ converge condicionalmente.`, why: r`Converge por la prueba de la serie alternante, y $\sum \frac{1}{n}$ (la serie de valores absolutos) diverge.` },
  { text: r`La serie $\sum \frac{(-1)^{n}}{n^{2}}$ converge absolutamente.`, why: r`$\sum \frac{1}{n^{2}}$ es una serie $p$ con $p = 2 > 1$: converge.` },
  { text: r`Si $\sum a_n$ converge condicionalmente, entonces $a_n \to 0$ y $\sum |a_n|$ diverge.`, why: r`Converge, así que $a_n \to 0$; y no converge absolutamente, así que $\sum |a_n|$ diverge.` },
  { text: r`Si $a_n$ no tiende a $0$, la serie $\sum a_n$ no converge absolutamente.`, why: r`Si $a_n \not\to 0$, tampoco $|a_n| \to 0$, y $\sum |a_n|$ diverge por la prueba de la divergencia.` },
];

const FALSE_CLAIMS: Claim[] = [
  { text: r`Si $\sum a_n$ converge, entonces $\sum |a_n|$ converge.`, why: r`Falso: $\sum \frac{(-1)^{n+1}}{n}$ converge pero $\sum \frac{1}{n}$ diverge.` },
  { text: r`Si $\sum |a_n|$ diverge, entonces $\sum a_n$ diverge.`, why: r`Falso: $\sum \frac{(-1)^{n+1}}{n}$ converge aunque $\sum \frac{1}{n}$ diverge (convergencia condicional).` },
  { text: r`La serie $\sum \frac{(-1)^{n+1}}{n}$ converge absolutamente.`, why: r`Falso: la serie de valores absolutos es la armónica, que diverge. Converge solo condicionalmente.` },
  { text: r`La serie $\sum \frac{(-1)^{n}}{n^{2}}$ converge condicionalmente.`, why: r`Falso: $\sum \frac{1}{n^{2}}$ converge, así que es absolutamente convergente.` },
  { text: r`Si $\sum a_n$ converge condicionalmente, entonces $\sum |a_n|$ converge.`, why: r`Falso: por definición, en la convergencia condicional $\sum |a_n|$ diverge.` },
  { text: r`Toda serie alternante cuyos términos tienden a $0$ converge absolutamente.`, why: r`Falso: $\sum \frac{(-1)^{n+1}}{n}$ es alternante con términos $\to 0$ y no converge absolutamente.` },
  { text: r`Si $a_n \to 0$, entonces $\sum a_n$ converge absolutamente.`, why: r`Falso: $a_n = \frac{1}{n} \to 0$, pero $\sum \frac{1}{n}$ diverge.` },
  { text: r`Una serie condicionalmente convergente diverge.`, why: r`Falso: «condicionalmente convergente» significa que converge, pero no absolutamente.` },
];

function afirmaciones(rng: Rng): Problem {
  const askTrue = rng.bool(0.6);
  // Se evitan pares contradictorios literales en las mismas opciones (T y F de la misma idea).
  const mains = askTrue ? TRUE_CLAIMS : FALSE_CLAIMS;
  const others = askTrue ? FALSE_CLAIMS : TRUE_CLAIMS;
  const correct = rng.pick(mains);
  const wrong = rng.pickN(others, 3);
  const options = [correct.text, ...wrong.map((c) => c.text)];
  const choice: ChoiceAnswer = ans.choice(options, 0);

  return {
    variant: 'afirmaciones',
    statement: askTrue
      ? r`¿Cuál de las siguientes afirmaciones sobre convergencia absoluta y condicional es **verdadera**?`
      : r`¿Cuál de las siguientes afirmaciones sobre convergencia absoluta y condicional es **falsa**?`,
    answer: choice,
    seconds: 70,
    hints: [
      r`Recuerda el teorema: $\sum |a_n|$ converge $\Rightarrow$ $\sum a_n$ converge. El recíproco no es cierto.`,
      r`Un buen contraejemplo para casi todas es la serie alternante $\sum \frac{(-1)^{n+1}}{n}$: converge, pero no absolutamente.`,
    ],
    solution: askTrue
      ? [
          step(r`La afirmación verdadera es: «${correct.text}»`, undefined, undefined),
          step(correct.why),
          step(`Las otras son falsas:\n\n${wrong.map((c) => `- «${c.text}» ${c.why}`).join('\n')}`),
        ]
      : [
          step(r`La afirmación falsa es: «${correct.text}»`, undefined, undefined),
          step(correct.why),
          step(`Las otras tres son verdaderas:\n\n${wrong.map((c) => `- «${c.text}» ${c.why}`).join('\n')}`),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series/absoluta-condicional',

  lesson: {
    intro: r`Cuando una serie tiene términos positivos y negativos, conviene hacer dos preguntas: ¿converge la serie **sin signos**, $\sum |a_n|$? Si sí, es **absolutamente convergente** y, de seguro, converge. Si no, puede converger todavía gracias a la cancelación de los signos (**condicionalmente**) o divergir. Clasificar bien ayuda a saber qué tan «sólida» es la convergencia.`,

    visual: {
      text: r`La figura muestra sumas parciales de dos series con los mismos tamaños $\frac{1}{n}$. Los puntos \rojo{rojos} son la suma **sin signos** ($1 + \frac{1}{2} + \frac{1}{3} + \cdots$): sube sin parar, porque la serie armónica diverge. Los puntos \azul{azules} son la suma **con signos alternados**: se estabiliza cerca de la recta \verde{verde} ($\ln 2 \approx 0.693$).

Esta serie converge **solo** porque los signos cancelan; sin ellos diverge. Eso es la convergencia condicional. La tabla resume cómo clasificar.`,
      figures: [
        {
          figure: graph({
            x: [0, 13],
            y: [0, 3.4],
            hlines: [{ at: Math.log(2), color: 'verde', dashed: true }],
            points: Array.from({ length: 12 }, (_, i) => {
              const n = i + 1;
              const pos = Array.from({ length: n }, (_, k) => `1/${k + 1}`).join(' + ');
              const alt = Array.from({ length: n }, (_, k) => `${k % 2 === 0 ? '+' : '-'} 1/${k + 1}`).join(' ');
              return [
                { x: n, y: pos, color: 'rojo' as const },
                { x: n, y: alt, color: 'azul' as const },
              ];
            }).flat(),
            xLabel: 'N',
            alt: `Sumas parciales de dos series. Los puntos rojos, de la serie sin signos de uno entre n, suben sin detenerse hasta pasar de tres. Los puntos azules, de la serie con signos alternados, se estabilizan cerca de cero punto seis nueve tres, marcado con una recta verde punteada.`,
          }),
          caption: r`Sin signos (\rojo{rojo}) la suma crece sin límite; con signos alternados (\azul{azul}) se estabiliza cerca de \verde{$\ln 2$}.`,
        },
        {
          figure: table({
            headers: [r`$\sum |a_n|$`, r`$\sum a_n$`, r`Clasificación`],
            rows: [
              ['converge', 'converge (siempre)', 'absolutamente convergente'],
              ['diverge', 'converge', 'condicionalmente convergente'],
              ['diverge', 'diverge', 'divergente'],
            ],
            alt: `Tabla con tres filas. Si la serie de valores absolutos converge, la serie converge y es absolutamente convergente. Si la de valores absolutos diverge pero la serie converge, es condicionalmente convergente. Si ambas divergen, es divergente.`,
          }),
          caption: r`Siempre empieza por $\sum |a_n|$; solo si diverge investiga la serie con signos.`,
        },
      ],
    },

    auditory: {
      script:
        'Tienes una serie con términos positivos y negativos. Hay dos preguntas distintas. La primera: ¿qué pasa si ignoras los signos y sumas el tamaño de todos los términos? Si esa suma es finita, decimos que la serie converge absolutamente, y entonces converge de seguro: los signos solo pueden ayudar. La segunda pregunta la haces solo si la primera falla: ¿converge la serie con sus signos? Si converge, pero la suma de los tamaños se va al infinito, la convergencia es condicional: depende de que los signos se cancelen. El ejemplo más famoso es la serie alternante de uno entre n. Con signos converge, pero sin signos es la serie armónica y diverge. Y si ni con signos converge, simplemente diverge. Para clasificar, primero estudia los tamaños. Si divergen, usa la prueba de la serie alternante o la prueba de la divergencia.',
      mnemonic: 'Primero sin signos: si converge, absoluta; si no, mira con signos: condicional o divergente.',
      selfTalk: 'Explica en voz alta la diferencia entre converger absolutamente y converger condicionalmente, usando la serie alternante de uno entre n como ejemplo.',
    },

    reading: {
      text: r`**Definiciones.** Una serie $\sum a_n$ es

- **absolutamente convergente** si $\sum |a_n|$ converge;
- **condicionalmente convergente** si $\sum a_n$ converge pero $\sum |a_n|$ diverge.

**Teorema.** Si $\sum |a_n|$ converge, entonces $\sum a_n$ converge. (El recíproco es falso.)

**Procedimiento de clasificación.**

1. Estudia $\sum |a_n|$, una serie de términos no negativos, con la serie $p$, la geométrica o las pruebas de comparación. Si converge: **absolutamente convergente**.
2. Si $\sum |a_n|$ diverge, estudia $\sum a_n$ con sus signos. Si $a_n \not\to 0$, la serie **diverge**. Si es alternante con $b_n$ decreciente y $b_n \to 0$, converge: **condicionalmente convergente**.
3. Si ninguna prueba decide la convergencia con signos, hace falta otro criterio.

**Notas.** Para la serie $\sum \frac{(-1)^{n}}{n^{p}}$: es absolutamente convergente si $p > 1$, condicionalmente convergente si $0 < p \le 1$ y divergente si $p \le 0$. En una serie absolutamente convergente se pueden reordenar los términos sin cambiar la suma; en una condicionalmente convergente, no.`,
      terms: [
        { term: 'Convergencia absoluta', def: r`$\sum a_n$ es absolutamente convergente si $\sum |a_n|$ converge; entonces $\sum a_n$ converge.` },
        { term: 'Convergencia condicional', def: r`$\sum a_n$ converge, pero $\sum |a_n|$ diverge.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $p$ y compara las sumas **sin signos**, $\sum \frac{1}{n^{p}}$, y **con signos alternados**, $\sum \frac{(-1)^{n+1}}{n^{p}}$, con $6$ y con $12$ términos. **Predice** primero: para $p = 2$, ¿cuál de las dos sumas será mayor? ¿Y cuál cambiará más al pasar de $6$ a $12$ términos cuando $p = 1$? Después comprueba con las lecturas y, usando lo que sabes de la serie $p$, anota con qué valores de $p$ converge la serie sin signos y con cuáles solo converge la serie con signos.`,
      explore: {
        params: [{ name: 'p', label: 'p', min: 0.5, max: 3, step: 0.5, value: 1 }],
        graph: graph({
          x: [0, 9],
          y: [0, 1.1],
          fns: [{ expr: '1/x^p', color: 'azul', domain: [1, 8], dashed: true }],
          points: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ x: n, y: `1/${n}^p`, color: 'azul' as const })),
          xLabel: 'n',
          alt: `Puntos azules que representan el tamaño de cada término, uno entre n elevado a p, para n de uno a ocho, sobre una curva punteada decreciente.`,
        }),
        readouts: [
          { label: r`Suma de $6$ términos sin signos`, expr: Array.from({ length: 6 }, (_, k) => `1/${k + 1}^p`).join(' + '), decimals: 3 },
          { label: r`Suma de $12$ términos sin signos`, expr: Array.from({ length: 12 }, (_, k) => `1/${k + 1}^p`).join(' + '), decimals: 3 },
          {
            label: r`Suma de $6$ términos con signos`,
            expr: Array.from({ length: 6 }, (_, k) => `${k % 2 === 0 ? '+' : '-'} 1/${k + 1}^p`).join(' '),
            decimals: 3,
          },
          {
            label: r`Suma de $12$ términos con signos`,
            expr: Array.from({ length: 12 }, (_, k) => `${k % 2 === 0 ? '+' : '-'} 1/${k + 1}^p`).join(' '),
            decimals: 3,
          },
        ],
        prompt: r`Para $p \le 1$ la suma **sin signos** sigue creciendo al añadir términos, pero la **con signos** se estabiliza: convergencia condicional. Para $p > 1$ las dos se estabilizan, aunque en valores distintos: convergencia absoluta.`,
      },
    },

    formulas: [
      r`\sum |a_n| \text{ converge} \;\Rightarrow\; \sum a_n \text{ converge}`,
      r`\sum \frac{(-1)^{n}}{n^{p}}: \quad p > 1 \text{ absoluta},\quad 0 < p \le 1 \text{ condicional},\quad p \le 0 \text{ diverge}`,
    ],

    mistakes: [
      {
        wrong: r`«$\sum \frac{(-1)^{n+1}}{n}$ converge por la prueba de la serie alternante, así que converge absolutamente».`,
        right: r`Converge, pero solo condicionalmente.`,
        why: r`La convergencia absoluta se decide con $\sum |a_n| = \sum \frac{1}{n}$, que diverge. La prueba de la serie alternante solo dice que la serie con signos converge.`,
      },
      {
        wrong: r`«$\sum |a_n|$ diverge, así que $\sum a_n$ diverge».`,
        right: r`Si $\sum |a_n|$ diverge, $\sum a_n$ todavía puede converger (condicionalmente).`,
        why: r`El teorema solo funciona en un sentido: absoluta $\Rightarrow$ convergente. Que fallen los valores absolutos no prueba divergencia; revisa la serie con signos.`,
      },
      {
        wrong: r`«Para saber si $\sum \frac{(-1)^{n}}{n^{2}}$ converge absolutamente uso la prueba de la serie alternante».`,
        right: r`Estudio $\sum \frac{1}{n^{2}}$ con la serie $p$.`,
        why: r`La convergencia absoluta se estudia en $\sum |a_n|$, que ya no tiene signos; ahí se usan serie $p$, geométrica y comparación.`,
      },
    ],

    realWorld: r`La diferencia importa al sumar infinitos términos: en una serie absolutamente convergente el orden de los sumandos no cambia el resultado, mientras que en una condicional un reordenamiento puede dar cualquier valor.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'valores-p':
        return valoresP(rng, level);
      case 'afirmaciones':
        return afirmaciones(rng);
      default:
        return clasifica(rng, level);
    }
  },
});
