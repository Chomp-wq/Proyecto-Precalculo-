/**
 * Series de Taylor y de Maclaurin: construir la serie de una función a partir de sus derivadas
 * en el centro, cₙ = f⁽ⁿ⁾(a) / n!.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, factorial } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';

const VARIANTS = ['polinomio', 'tabla-derivadas', 'coeficiente', 'termino-general'] as const;
type Variant = (typeof VARIANTS)[number];

const fr = (n: number, d = 1): Frac => Frac.of(n, d);

/* -------------------------------------------------------------------------- */
/*  Centros                                                                    */
/* -------------------------------------------------------------------------- */

interface Center {
  /** Valor del centro en LaTeX y en sintaxis del motor. */
  tex: string;
  ex: string;
  /** `x - a` en LaTeX y `(x - a)` en el motor. */
  base: string;
  baseEx: string;
  zero: boolean;
}

function cInt(a: number): Center {
  return {
    tex: `${a}`,
    ex: `${a}`,
    base: a === 0 ? 'x' : `x ${fmt.signed(-a)}`,
    baseEx: a === 0 ? 'x' : `(x ${a > 0 ? '-' : '+'} ${Math.abs(a)})`,
    zero: a === 0,
  };
}

function cPi(mult: Frac): Center {
  const tex = mult.equals(1) ? r`\pi` : r`\frac{\pi}{${mult.d}}`;
  const exs = mult.equals(1) ? 'pi' : `pi/${mult.d}`;
  return { tex, ex: exs, base: `x - ${tex}`, baseEx: `(x - ${exs})`, zero: false };
}

/** (x − a)ⁿ para `fmt.terms` ('' si n = 0). */
const powTexC = (c: Center, n: number): string => (n === 0 ? '' : c.zero ? (n === 1 ? 'x' : `x^{${n}}`) : n === 1 ? `(${c.base})` : `${bp(c)}^{${n}}`);
/** (x − a)ⁿ para `ex.terms`. */
const powExC = (c: Center, n: number): string => (n === 0 ? '' : c.zero ? (n === 1 ? 'x' : `x^${n}`) : n === 1 ? c.baseEx : `${c.baseEx}^${n}`);

/* -------------------------------------------------------------------------- */
/*  Familias de funciones con derivadas conocidas                              */
/* -------------------------------------------------------------------------- */

interface Gen {
  /** Primer índice para el que vale la fórmula. */
  from: number;
  /** f⁽ⁿ⁾(a) y cₙ en LaTeX; cₙ en el motor. */
  dn: string;
  cTex: string;
  cEx: string;
}

interface Fam {
  id: string;
  tex: string;
  ex: string;
  center: Center;
  /** f⁽ⁿ⁾(x) en LaTeX. */
  dTex: (n: number) => string;
  /** f⁽ⁿ⁾(a) exacto. */
  dAt: (n: number) => Frac;
  gen?: Gen;
}

const sfrac = (c: number, den: string): string => `${c < 0 ? '-' : ''}\\frac{${Math.abs(c)}}{${den}}`;
const kPowTex = (k: number, e: string): string => (k === 1 ? '' : k === -1 ? `(-1)^{${e}}` : k > 0 ? `${k}^{${e}}` : `(${k})^{${e}}`);

function famExp(k: Frac, general = false): Fam {
  const e = r`e^{${fmt.coef(k, 'x')}}`;
  const ki = k.n;
  return {
    id: 'exp',
    tex: e,
    ex: `e^(${ex.coef(k, 'x')})`,
    center: cInt(0),
    dTex: (n) => fmt.coef(k.pow(n), e),
    dAt: (n) => k.pow(n),
    gen: general
      ? {
          from: 0,
          dn: kPowTex(ki, 'n') || '1',
          cTex: r`\frac{${kPowTex(ki, 'n') || '1'}}{n!}`,
          cEx: `(${ki})^n/n!`,
        }
      : undefined,
  };
}

function famTrig(fn: 'sin' | 'cos', k: Frac, center: Center, S: number, C: number): Fam {
  const argTex = k.equals(1) ? ' x' : `(${fmt.coef(k, 'x')})`;
  const cyc: [number, 'sin' | 'cos'][] = fn === 'sin' ? [[1, 'sin'], [1, 'cos'], [-1, 'sin'], [-1, 'cos']] : [[1, 'cos'], [-1, 'sin'], [-1, 'cos'], [1, 'sin']];
  const name = (g: 'sin' | 'cos'): string => (g === 'sin' ? r`\sen${argTex}` : r`\cos${argTex}`);
  return {
    id: fn,
    tex: name(fn),
    ex: `${fn}(${ex.coef(k, 'x')})`,
    center,
    dTex: (n) => {
      const [s, g] = cyc[n % 4]!;
      return fmt.coef(k.pow(n).mul(s), name(g));
    },
    dAt: (n) => {
      const [s, g] = cyc[n % 4]!;
      return k.pow(n).mul(s).mul(g === 'sin' ? S : C);
    },
  };
}

function famLn1(k: number, general = false): Fam {
  const arg = fmt.terms([[1, ''], [k, 'x']]);
  const coef = (n: number): number => (n % 2 === 1 ? 1 : -1) * Number(factorial(n - 1)) * k ** n;
  return {
    id: 'ln1',
    tex: r`\ln(${arg})`,
    ex: `ln(${ex.terms([[1, ''], [k, 'x']])})`,
    center: cInt(0),
    dTex: (n) => (n === 0 ? r`\ln(${arg})` : sfrac(coef(n), n === 1 ? `${arg}` : `(${arg})^{${n}}`)),
    dAt: (n) => (n === 0 ? fr(0) : fr(coef(n))),
    gen: general
      ? k < 0
        ? {
            // Con k < 0: (-1)^(n-1) k^n = -|k|^n.
            from: 1,
            dn: r`-(n-1)!\,${kPowTex(-k, 'n')}`.replace(/\\,$/, ''),
            cTex: r`-\frac{${kPowTex(-k, 'n') || '1'}}{n}`,
            cEx: k === -1 ? '-1/n' : `-(${-k})^n/n`,
          }
        : {
            from: 1,
            dn: r`(-1)^{n-1}(n-1)!\,${kPowTex(k, 'n')}`.replace(/\\,$/, ''),
            cTex: r`\frac{(-1)^{n-1}${kPowTex(k, 'n')}}{n}`,
            cEx: k === 1 ? '(-1)^(n-1)/n' : `(-1)^(n-1)*(${k})^n/n`,
          }
      : undefined,
  };
}

function famGeo(k: number): Fam {
  const den = fmt.terms([[1, ''], [-k, 'x']]);
  const coef = (n: number): number => Number(factorial(n)) * k ** n;
  return {
    id: 'geo',
    tex: r`\frac{1}{${den}}`,
    ex: `1/(${ex.terms([[1, ''], [-k, 'x']])})`,
    center: cInt(0),
    dTex: (n) => (n === 0 ? r`\frac{1}{${den}}` : sfrac(coef(n), `(${den})^{${n + 1}}`)),
    dAt: (n) => fr(coef(n)),
    gen: { from: 0, dn: r`n!\,${kPowTex(k, 'n')}`, cTex: kPowTex(k, 'n'), cEx: `(${k})^n` },
  };
}

function famLnX(general = false): Fam {
  const coef = (n: number): number => (n % 2 === 1 ? 1 : -1) * Number(factorial(n - 1));
  return {
    id: 'lnx',
    tex: r`\ln x`,
    ex: 'ln(x)',
    center: cInt(1),
    dTex: (n) => (n === 0 ? r`\ln x` : sfrac(coef(n), n === 1 ? 'x' : `x^{${n}}`)),
    dAt: (n) => (n === 0 ? fr(0) : fr(coef(n))),
    gen: general ? { from: 1, dn: r`(-1)^{n-1}(n-1)!`, cTex: r`\frac{(-1)^{n-1}}{n}`, cEx: '(-1)^(n-1)/n' } : undefined,
  };
}

function famInvX(a: number, general = false): Fam {
  return {
    id: 'invx',
    tex: r`\frac{1}{x}`,
    ex: '1/x',
    center: cInt(a),
    dTex: (n) => (n === 0 ? r`\frac{1}{x}` : sfrac((n % 2 === 0 ? 1 : -1) * Number(factorial(n)), `x^{${n + 1}}`)),
    dAt: (n) => fr((n % 2 === 0 ? 1 : -1) * Number(factorial(n)), 1).div(fr(a).pow(n + 1)),
    gen: general
      ? {
          from: 0,
          dn: r`\frac{(-1)^{n}\,n!}{${a < 0 ? `(${a})` : a}^{n+1}}`,
          cTex: r`\frac{(-1)^{n}}{${a < 0 ? `(${a})` : a}^{n+1}}`,
          cEx: `(-1)^n/(${a})^(n+1)`,
        }
      : undefined,
  };
}

interface PowKind {
  p: number;
  q: number;
  tex: string;
  roots: number[];
}

const POWS: PowKind[] = [
  { p: 1, q: 2, tex: r`\sqrt{x}`, roots: [1, 2] },
  { p: -1, q: 2, tex: r`\frac{1}{\sqrt{x}}`, roots: [1, 2] },
  { p: 3, q: 2, tex: r`x\sqrt{x}`, roots: [1, 2] },
  { p: 1, q: 3, tex: r`\sqrt[3]{x}`, roots: [1, 2] },
  { p: 2, q: 3, tex: r`\sqrt[3]{x^{2}}`, roots: [1, 2] },
];

function famPow(kind: PowKind, s: number): Fam {
  const alpha = fr(kind.p, kind.q);
  const a = s ** kind.q;
  const ff = (n: number): Frac => {
    let v = fr(1);
    for (let j = 0; j < n; j++) v = v.mul(alpha.sub(j));
    return v;
  };
  return {
    id: 'pow',
    tex: kind.tex,
    ex: `x^(${kind.p}/${kind.q})`,
    center: cInt(a),
    dTex: (n) => (n === 0 ? kind.tex : fmt.coef(ff(n), `x^{${fmt.num(alpha.sub(n))}}`)),
    dAt: (n) => ff(n).mul(fr(s).pow(kind.p - kind.q * n)),
  };
}

/* -------------------------------------------------------------------------- */
/*  Elección de la función según el nivel                                      */
/* -------------------------------------------------------------------------- */

interface Pick {
  fam: Fam;
  /** Grado del polinomio de Taylor que se pide. */
  N: number;
}

function pickFam(rng: Rng, level: Level, general = false): Pick {
  if (general) {
    const kind = rng.pick(level === 1 ? ['exp', 'geo', 'ln1'] : ['exp', 'ln1', 'lnx', 'invx', 'invx']);
    switch (kind) {
      case 'exp':
        return { fam: famExp(fr(rng.pick([2, 3, -1, -2, -3, 4])), true), N: 4 };
      case 'geo':
        return { fam: famGeo(rng.pick([2, 3, -2, -3, 4])), N: 4 };
      case 'ln1':
        return { fam: famLn1(rng.pick([1, -1, 2, -2, 3]), true), N: 4 };
      case 'lnx':
        return { fam: famLnX(true), N: 4 };
      default:
        return { fam: famInvX(rng.pick([2, 3, -2, -3, 4]), true), N: 4 };
    }
  }
  if (level === 1) {
    const kind = rng.pick(['exp', 'ln1', 'cos', 'sin', 'geo']);
    switch (kind) {
      case 'exp':
        return { fam: famExp(fr(rng.pick([1, -1, 2, 3]))), N: 3 };
      case 'ln1':
        return { fam: famLn1(rng.pick([1, -1, 2])), N: 3 };
      case 'cos':
        return { fam: famTrig('cos', fr(rng.pick([1, 2])), cInt(0), 0, 1), N: 4 };
      case 'sin':
        return { fam: famTrig('sin', fr(rng.pick([1, 2])), cInt(0), 0, 1), N: 3 };
      default:
        return { fam: famGeo(rng.pick([2, 3, -1, -2])), N: 3 };
    }
  }
  if (level === 2) {
    const kind = rng.pick(['exp', 'ln1', 'cos', 'sin', 'lnx', 'invx', 'sqrt']);
    switch (kind) {
      case 'exp':
        return { fam: famExp(fr(rng.pick([2, 3, -2, -3, 1, -1]))), N: 4 };
      case 'ln1':
        return { fam: famLn1(rng.pick([1, -1, 2, -2, 3])), N: 4 };
      case 'cos':
        return { fam: famTrig('cos', fr(rng.pick([1, 2, 3])), cInt(0), 0, 1), N: 4 };
      case 'sin':
        return { fam: famTrig('sin', fr(rng.pick([1, 2, 3])), cInt(0), 0, 1), N: 5 };
      case 'lnx':
        return { fam: famLnX(), N: 4 };
      case 'invx':
        return { fam: famInvX(rng.pick([1, 2, 3, -1, -2, 4])), N: 3 };
      default:
        return { fam: famPow(POWS[0]!, rng.pick([1, 2])), N: 3 };
    }
  }
  const kind = rng.pick(['pow', 'pow', 'pow', 'trig', 'trig', 'expf', 'invx']);
  switch (kind) {
    case 'pow': {
      const pk = rng.pick(POWS);
      return { fam: famPow(pk, rng.pick(pk.roots)), N: 4 };
    }
    case 'trig': {
      const fn = rng.pick(['sin', 'cos'] as const);
      const at = rng.pick([fr(1, 2), fr(1)]);
      const S = at.equals(1) ? 0 : 1;
      const C = at.equals(1) ? -1 : 0;
      return { fam: famTrig(fn, fr(1), cPi(at), S, C), N: 4 };
    }
    case 'expf':
      return { fam: famExp(fr(rng.pick([1, -1, 3, -3]), 2)), N: 4 };
    default:
      return { fam: famInvX(rng.pick([2, 3, 4, -2, -3]), false), N: 4 };
  }
}

/* -------------------------------------------------------------------------- */
/*  Utilidades de presentación                                                 */
/* -------------------------------------------------------------------------- */

const dLabel = (n: number, at: string): string =>
  n === 0 ? `f(${at})` : n === 1 ? `f'(${at})` : n === 2 ? `f''(${at})` : n === 3 ? `f'''(${at})` : `f^{(${n})}(${at})`;

/** Tabla de derivadas f⁽ⁿ⁾(x), n = 0 … N. */
const derivTable = (f: Fam, N: number): string =>
  r`\begin{aligned} ${Array.from({ length: N + 1 }, (_, n) => `${dLabel(n, 'x')} &= ${f.dTex(n)}`).join(' \\\\ ')} \end{aligned}`;

/** Valores f⁽ⁿ⁾(a), n = 0 … N. */
const valueTable = (f: Fam, N: number): string =>
  r`\begin{aligned} ${Array.from({ length: N + 1 }, (_, n) => `${dLabel(n, f.center.tex)} &= ${fmt.num(f.dAt(n))}`).join(' \\\\ ')} \end{aligned}`;

const coefAt = (f: Fam, n: number): Frac => f.dAt(n).div(Number(factorial(n)));
const bp = (c: Center): string => (c.zero ? 'x' : `(${c.base})`);
const lineLead = (f: Fam): string => (f.center.zero ? 'Maclaurin' : 'Taylor');
const ctrWord = (f: Fam): string => (f.center.zero ? '' : r` centrada en $a = ${f.center.tex}$`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: polinomio de Taylor                                            */
/* -------------------------------------------------------------------------- */

function polinomio(rng: Rng, level: Level): Problem {
  const { fam: f, N } = pickFam(rng, level);
  const c = f.center;
  const cs = Array.from({ length: N + 1 }, (_, n) => coefAt(f, n));
  const terms = cs.map((v, n) => [v, powTexC(c, n)] as [Frac, string]);
  const termsEx = cs.map((v, n) => [v, powExC(c, n)] as [Frac, string]);
  const poly = fmt.terms(terms);
  const askN = 2;
  return {
    variant: 'polinomio',
    statement: c.zero
      ? r`Halla los términos de la serie de Maclaurin de $f(x) = ${f.tex}$ hasta el de grado $${N}$ (el polinomio de Maclaurin de grado $${N}$).`
      : r`Halla los términos de la serie de Taylor de $f(x) = ${f.tex}$ centrada en $a = ${c.tex}$ hasta el de grado $${N}$ (el polinomio de Taylor de grado $${N}$, escrito en potencias de $(${c.base})$).`,
    answer: ans.expr(ex.terms(termsEx), c.zero ? { form: 'expanded' } : {}),
    oracle: { kind: 'taylor', f: f.ex, at: c.ex, degree: N },
    seconds: 150,
    calc: false,
    hints: [
      r`Calcula $f$, $f'$, $f''$, … hasta la derivada de orden $${N}$, evalúalas en $a = ${c.tex}$ y divide cada resultado entre $n!$.`,
      r`El término de grado $n$ es $\frac{f^{(n)}(${c.tex})}{n!}\,${bp(c)}^{n}$.`,
    ],
    solution: [
      step(
        r`El coeficiente de $${bp(c)}^{n}$ en la serie de ${lineLead(f)} es $c_n = \frac{f^{(n)}(a)}{n!}$ con $a = ${c.tex}$. Necesitas las derivadas hasta el orden $${N}$.`,
        r`c_n = \frac{f^{(n)}(${c.tex})}{n!}`,
      ),
      step(r`Deriva $f$ repetidamente.`, derivTable(f, N)),
      step(
        r`Evalúa cada derivada en $x = ${c.tex}$.`,
        valueTable(f, N),
        { prompt: r`¿Cuánto vale $f''(${c.tex})$?`, answer: ans.frac(f.dAt(askN)) },
      ),
      step(
        r`Divide cada valor entre $n!$ para obtener los coeficientes $c_n$.`,
        r`${cs.map((v, n) => `c_{${n}} = ${fmt.num(v)}`).join(', \\quad ')}`,
        { prompt: r`¿Cuánto vale $c_{${N}} = \frac{f^{(${N})}(${c.tex})}{${N}!}$?`, answer: ans.frac(cs[N]!) },
      ),
      step(
        r`Escribe el polinomio $\sum_{n=0}^{${N}} c_n ${bp(c)}^{n}$, omitiendo los términos con coeficiente $0$.`,
        r`T_{${N}}(x) = ${poly}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: tabla de derivadas en el centro                                */
/* -------------------------------------------------------------------------- */

function tablaDerivadas(rng: Rng, level: Level): Problem {
  const { fam: f } = pickFam(rng, level);
  const c = f.center;
  const orders = [1, 2, 3];
  const maxN = orders[2]!;
  return {
    variant: 'tabla-derivadas',
    statement: r`Sea $f(x) = ${f.tex}$. Calcula las derivadas de $f$ en el centro $a = ${c.tex}$ que necesitas para construir su serie de Taylor.`,
    answer: ans.multi(orders.map((n) => [r`$${dLabel(n, c.tex)} =$`, ans.frac(f.dAt(n))] as [string, SimpleAnswer])),
    oracle: orders.map((n, i) => ({ kind: 'derivative' as const, f: f.ex, order: n, at: c.ex, part: i })),
    seconds: 120,
    hints: [
      r`Deriva $f$ varias veces antes de sustituir: primero la fórmula general de cada derivada y después el valor $x = ${c.tex}$.`,
      r`Escribe cada derivada en términos de la anterior; así detectas el patrón y evitas errores de signo.`,
    ],
    solution: [
      step(r`Deriva $f$ hasta el orden $${maxN}$, una vez tras otra.`, derivTable(f, maxN)),
      step(
        r`Sustituye $x = ${c.tex}$ en cada una.`,
        valueTable(f, maxN),
        { prompt: r`¿Cuánto vale $${dLabel(maxN, c.tex)}$?`, answer: ans.frac(f.dAt(maxN)) },
      ),
      step(
        r`Los valores pedidos son:`,
        r`${orders.map((n) => `${dLabel(n, c.tex)} = ${fmt.num(f.dAt(n))}`).join(', \\quad ')}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: un coeficiente                                                 */
/* -------------------------------------------------------------------------- */

function coeficiente(rng: Rng, level: Level): Problem {
  let pick = pickFam(rng, level);
  let k = level === 1 ? rng.int(2, 3) : level === 2 ? rng.int(3, 4) : rng.int(3, 4);
  for (let i = 0; i < 50 && pick.fam.dAt(k).isZero(); i++) {
    pick = pickFam(rng, level);
    k = level === 1 ? rng.int(2, 3) : level === 2 ? rng.int(3, 4) : rng.int(3, 4);
  }
  const f = pick.fam;
  const c = f.center;
  const ck = coefAt(f, k);
  const kf = Number(factorial(k));
  return {
    variant: 'coeficiente',
    statement: c.zero
      ? r`Halla el coeficiente de $x^{${k}}$ en la serie de Maclaurin de $f(x) = ${f.tex}$.`
      : r`Halla el coeficiente de $${bp(c)}^{${k}}$ en la serie de Taylor de $f(x) = ${f.tex}$ centrada en $a = ${c.tex}$. Escribe el resultado como entero o fracción simplificada.`,
    answer: ans.frac(ck),
    oracle: k <= 3 ? { kind: 'derivative', f: `(${f.ex})/${kf}`, order: k, at: c.ex } : undefined,
    seconds: 110,
    hints: [
      r`El coeficiente es $c_{${k}} = \frac{f^{(${k})}(${c.tex})}{${k}!}$: necesitas la derivada de orden $${k}$ en el centro.`,
      r`Deriva en cadena (cada derivada a partir de la anterior), evalúa en $x = ${c.tex}$ al final y divide entre $${k}! = ${kf}$.`,
    ],
    solution: [
      step(
        r`El coeficiente de $${bp(c)}^{${k}}$ es $c_{${k}} = \frac{f^{(${k})}(a)}{${k}!}$.`,
        r`c_{${k}} = \frac{f^{(${k})}(${c.tex})}{${k}!}`,
      ),
      step(r`Calcula las derivadas hasta el orden $${k}$.`, derivTable(f, k)),
      step(
        r`Evalúa la derivada de orden $${k}$ en $x = ${c.tex}$.`,
        r`${dLabel(k, c.tex)} = ${fmt.num(f.dAt(k))}`,
        { prompt: r`¿Cuánto vale $${dLabel(k, c.tex)}$?`, answer: ans.frac(f.dAt(k)) },
      ),
      step(
        r`Divide entre $${k}! = ${kf}$.`,
        r`c_{${k}} = \frac{${fmt.num(f.dAt(k))}}{${kf}} = ${fmt.num(ck)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: término general                                                */
/* -------------------------------------------------------------------------- */

function terminoGeneral(rng: Rng, level: Level): Problem {
  const { fam: f } = pickFam(rng, level, true);
  const g = f.gen!;
  const c = f.center;
  const show = 4;
  const nStart = g.from;
  const ns = Array.from({ length: show }, (_, i) => nStart + i);
  const nextN = nStart + show;
  return {
    variant: 'termino-general',
    statement: r`La serie de ${c.zero ? 'Maclaurin' : 'Taylor'} de $f(x) = ${f.tex}$${ctrWord(f)} es $\sum_{n=${g.from}}^{\infty} c_n\,${bp(c)}^{n}$. Calcula las primeras derivadas en ${c.zero ? '$0$' : `$${c.tex}$`}, descubre el patrón y escribe el coeficiente $c_n$ en función de $n$ (válido para $n \ge ${g.from}$).`,
    answer: ans.expr(g.cEx, { vars: ['n'] }),
    answerLatex: g.cTex,
    seconds: 180,
    hints: [
      r`Calcula $f'$, $f''$, $f'''$ y evalúalas en el centro. Fíjate cómo cambian el signo y el tamaño de un valor al siguiente.`,
      r`Cuando tengas la fórmula de $f^{(n)}(${c.tex})$, divide entre $n!$ y simplifica (por ejemplo, $\frac{n!}{n!} = 1$ y $\frac{(n-1)!}{n!} = \frac{1}{n}$).`,
    ],
    solution: [
      step(r`Deriva varias veces y evalúa en el centro $a = ${c.tex}$ para ver el patrón.`, derivTable(f, show)),
      step(
        r`Evalúa cada derivada en $x = ${c.tex}$ y busca la regla.`,
        r`${ns.map((n) => `${dLabel(n, c.tex)} = ${fmt.num(f.dAt(n))}`).join(', \\quad ')}`,
        { prompt: r`Siguiendo el patrón, ¿cuánto vale $${dLabel(nextN, c.tex)}$?`, answer: ans.frac(f.dAt(nextN)) },
      ),
      step(r`El patrón se escribe así para $n \ge ${g.from}$:`, r`f^{(n)}(${c.tex}) = ${g.dn}`),
      step(
        r`Divide entre $n!$ para obtener el coeficiente de la serie y simplifica.`,
        r`c_n = \frac{f^{(n)}(${c.tex})}{n!} = ${g.cTex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series-potencias/taylor-maclaurin',

  lesson: {
    intro: r`Si una función $f$ tiene derivadas de todos los órdenes en un punto $a$, puedes construir una serie de potencias que copia a $f$ en ese punto: la **serie de Taylor** $\sum \frac{f^{(n)}(a)}{n!}(x-a)^{n}$. Cada coeficiente sale de una derivada evaluada en el centro. Cuando $a = 0$ se llama serie de **Maclaurin**.`,

    visual: {
      text: r`Cada polinomio de Taylor se «pega» más a la función cerca del centro. En la gráfica, la curva \azul{azul} es $e^{x}$ y los polinomios con más términos (\verde{grado 1}, \naranja{grado 2}, \morado{grado 3}) se le parecen cada vez más alrededor de $x = 0$. Sus coeficientes salen de las derivadas en el centro; la tabla los calcula para $f(x) = \ln x$ con $a = 1$:

$$f^{(n)}(x) \;\longrightarrow\; \azul{f^{(n)}(1)} \;\longrightarrow\; \verde{c_n = \frac{f^{(n)}(1)}{n!}}$$

Así, $\ln x = \verde{1}\,(x-1) \;\verde{-\tfrac{1}{2}}\,(x-1)^{2} \;\verde{+\tfrac{1}{3}}\,(x-1)^{3} \;\verde{-\tfrac{1}{4}}\,(x-1)^{4} + \cdots$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-1, 12],
            fns: [
              { expr: 'e^x', color: 'azul', label: r`e^{x}` },
              { expr: '1 + x', color: 'verde' },
              { expr: '1 + x + x^2/2', color: 'naranja' },
              { expr: '1 + x + x^2/2 + x^3/6', color: 'morado' },
            ],
            points: [{ x: 0, y: 1, color: 'rojo' }],
            alt: `Curva azul de e a la equis y tres polinomios, una recta verde, una parábola naranja y una cúbica morada, que se parecen cada vez más a la curva alrededor del punto rojo en cero, uno.`,
          }),
          caption: r`Los polinomios de Taylor de $e^{x}$ en $a = 0$: cuantos más términos, mejor se pegan a la curva cerca del punto rojo.`,
        },
        {
          figure: table({
            headers: [r`$n$`, r`$f^{(n)}(x)$`, r`\azul{$f^{(n)}(1)$}`, r`\verde{$c_n = \frac{f^{(n)}(1)}{n!}$}`],
            rows: [
              [r`$0$`, r`$\ln x$`, r`\azul{$0$}`, r`\verde{$0$}`],
              [r`$1$`, r`$\frac{1}{x}$`, r`\azul{$1$}`, r`\verde{$1$}`],
              [r`$2$`, r`$-\frac{1}{x^{2}}$`, r`\azul{$-1$}`, r`\verde{$-\frac{1}{2}$}`],
              [r`$3$`, r`$\frac{2}{x^{3}}$`, r`\azul{$2$}`, r`\verde{$\frac{1}{3}$}`],
              [r`$4$`, r`$-\frac{6}{x^{4}}$`, r`\azul{$-6$}`, r`\verde{$-\frac{1}{4}$}`],
            ],
            alt: `Tabla de las derivadas de logaritmo natural de equis, sus valores en uno y los coeficientes de Taylor: cero, uno, menos un medio, un tercio y menos un cuarto.`,
          }),
          caption: r`Derivar, evaluar en el centro y dividir entre $n!$: así se obtiene cada coeficiente de $\ln x$ en $a = 1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una serie de Taylor es una receta para construir un polinomio infinito que se parece a una función justo en un punto. Eliges el punto, que llamamos centro. ' +
        'Primero haces que el polinomio valga lo mismo que la función en el centro. Luego, que tenga la misma pendiente. Luego, la misma curvatura, y así con cada derivada. ' +
        'Cada coeficiente sale de una derivada: calculas la derivada de orden ene, la evalúas en el centro, y la divides entre ene factorial. Ese factorial aparece porque al derivar ene veces la potencia ene de equis, el resultado es justamente ene factorial. ' +
        'Con la exponencial, todas las derivadas valen uno en cero, y por eso los coeficientes son uno entre ene factorial. ' +
        'Si el centro es cero, la serie se llama de Maclaurin. Si es otro número, escribes las potencias de equis menos el centro, no de equis a secas. ' +
        'Y recuerda: primero derivas, después evalúas en el centro, y al final divides entre el factorial.',
      mnemonic: 'Derivo, evalúo en el centro y divido entre el factorial.',
      selfTalk: '¿Por qué se divide entre ene factorial? Explica en voz alta cómo obtienes el coeficiente de equis al cuadrado a partir de la segunda derivada.',
    },

    reading: {
      text: r`**Definición.** Si $f$ tiene derivadas de todos los órdenes en $a$, su **serie de Taylor** centrada en $a$ es
$$\sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!}\,(x-a)^{n} = f(a) + f'(a)(x-a) + \frac{f''(a)}{2!}(x-a)^{2} + \frac{f'''(a)}{3!}(x-a)^{3} + \cdots$$
con $f^{(0)} = f$ y $0! = 1$. Si $a = 0$ se llama **serie de Maclaurin**.

**Procedimiento.**

1. Elige el centro $a$ (o úsalo si el enunciado lo da).
2. Calcula $f'$, $f''$, $f'''$, … derivando en cadena, hasta ver un patrón o llegar al grado pedido.
3. Evalúa cada derivada en $x = a$.
4. Calcula $c_n = \frac{f^{(n)}(a)}{n!}$.
5. Escribe la serie $\sum c_n (x-a)^{n}$ (o el polinomio con los términos hasta el grado pedido).

**Notas.** La suma de los primeros términos hasta el grado $N$ es el **polinomio de Taylor** de grado $N$. Los términos con coeficiente $0$ se omiten (por ejemplo, $\sen x$ solo tiene potencias impares). La serie de Taylor de $f$ no siempre converge a $f$: en cada caso hay que comprobarlo (el radio se calcula con la prueba de la razón; el error con la desigualdad de Taylor). Con $f(x) = e^{x}$ y $a = 0$ todas las derivadas valen $1$ en $0$ y resulta $\sum \frac{x^{n}}{n!}$.`,
      terms: [
        { term: 'Serie de Taylor', def: r`La serie $\sum \frac{f^{(n)}(a)}{n!}(x-a)^{n}$ construida con las derivadas de $f$ en el centro $a$.` },
        { term: 'Serie de Maclaurin', def: r`La serie de Taylor con centro $a = 0$.` },
        { term: 'Factorial', def: r`$n! = n(n-1)\cdots 2 \cdot 1$, con $0! = 1$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con el deslizador $a$ cambias el centro de los polinomios de Taylor de $e^{x}$ (la recta \verde{verde} y la cúbica \naranja{naranja}). **Predice** antes de mover: ¿en qué punto se tocan la curva y los polinomios? Luego comprueba: 1) con $a = 0$, ¿qué tan bien se pega la cúbica en $x = 2$?; 2) mueve el centro hasta $a = 1$ y vuelve a mirar: ¿cuál es ahora la zona donde la cúbica se pega mejor?; 3) arma en papel el polinomio de grado $3$ de $e^{x}$ en $a = 1$ y compruébalo con el coeficiente $\frac{e^{a}}{2}$ de $(x-a)^{2}$ que muestra la lectura.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 0 }],
        graph: graph({
          x: [-4, 4],
          y: [-2, 10],
          fns: [
            { expr: 'e^x', color: 'azul' },
            { expr: 'e^a*(1 + (x-a))', color: 'verde' },
            { expr: 'e^a*(1 + (x-a) + (x-a)^2/2 + (x-a)^3/6)', color: 'naranja' },
          ],
          points: [{ x: 'a', y: 'e^a', color: 'rojo' }],
          alt: `Curva azul de e a la equis, la recta tangente verde y un polinomio cúbico naranja, ambos tocando la curva en un punto rojo que se mueve con el centro a.`,
        }),
        readouts: [
          { label: r`$f(a) = e^{a}$`, expr: 'e^a', decimals: 3 },
          { label: r`Coeficiente de $(x-a)^{2}$: $\frac{e^{a}}{2!}$`, expr: 'e^a/2', decimals: 3 },
          { label: r`Coeficiente de $(x-a)^{3}$: $\frac{e^{a}}{3!}$`, expr: 'e^a/6', decimals: 3 },
        ],
        prompt: r`Los polinomios (\verde{verde} y \naranja{naranja}) tocan a la curva \azul{azul} en el centro y se separan de ella al alejarte.`,
      },
    },

    formulas: [
      r`\sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!}\,(x-a)^{n}`,
      r`c_n = \frac{f^{(n)}(a)}{n!}`,
      r`\text{Maclaurin } (a = 0):\quad \sum_{n=0}^{\infty} \frac{f^{(n)}(0)}{n!}\,x^{n}`,
      r`e^{x} = \sum_{n=0}^{\infty} \frac{x^{n}}{n!}`,
    ],

    mistakes: [
      {
        wrong: r`$e^{2x} = \sum_{n=0}^{\infty} 2^{n}x^{n}$`,
        right: r`$e^{2x} = \sum_{n=0}^{\infty} \frac{2^{n}x^{n}}{n!}$`,
        why: r`Se olvida dividir entre $n!$. Como $f^{(n)}(0) = 2^{n}$, el coeficiente es $\frac{f^{(n)}(0)}{n!} = \frac{2^{n}}{n!}$.`,
      },
      {
        wrong: r`Para $\ln x$ con $a = 1$: $c_{2} = \frac{f''(0)}{2!}$`,
        right: r`$c_{2} = \frac{f''(1)}{2!} = -\frac{1}{2}$`,
        why: r`Las derivadas se evalúan en el **centro** $a$, no siempre en $0$. Aquí $f''(0)$ ni siquiera existe, porque $\ln x$ no está definida en $0$.`,
      },
      {
        wrong: r`$\ln x = (x-1) - \dfrac{x^{2}}{2} + \dfrac{x^{3}}{3} - \cdots$`,
        right: r`$\ln x = (x-1) - \dfrac{(x-1)^{2}}{2} + \dfrac{(x-1)^{3}}{3} - \cdots$`,
        why: r`Con centro $a = 1$ las potencias son de $(x - 1)$, no de $x$. Escribe siempre la base $(x - a)$ en cada término.`,
      },
    ],

    realWorld: r`Las calculadoras y las computadoras evalúan funciones como $e^{x}$, $\sen x$ o $\ln x$ con polinomios de Taylor, porque un polinomio solo necesita sumas y productos. En física, $\sen\theta \approx \theta$ para ángulos pequeños sale del primer término de la serie de Taylor.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'tabla-derivadas':
        return tablaDerivadas(rng, level);
      case 'coeficiente':
        return coeficiente(rng, level);
      case 'termino-general':
        return terminoGeneral(rng, level === 3 ? 2 : level);
      default:
        return polinomio(rng, level);
    }
  },
});
