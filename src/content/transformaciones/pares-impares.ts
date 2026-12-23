/**
 * Funciones pares e impares: decidirlo con álgebra (f(−x)) y con la simetría de la gráfica.
 */
import { defineTopic, r, ans, step, fmt, graph, table, evaluate, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { polyFn } from './_transformaciones-a';

const VARIANTS = ['clasificar', 'desde-grafica', 'valor-simetrico', 'completar-simetria'] as const;
type Variant = (typeof VARIANTS)[number];

type Cls = 'par' | 'impar' | 'ninguna';
const CLS_TEXT: Record<Cls, string> = { par: 'Par', impar: 'Impar', ninguna: 'Ni par ni impar' };

const numAns = (v: Frac): SimpleAnswer => (v.isInt() ? ans.num(v.toNumber()) : ans.frac(v));
const ABS = r`\left|x\right|`;

/* -------------------------------------------------------------------------- */
/*  Funciones candidatas                                                       */
/* -------------------------------------------------------------------------- */

interface FT {
  /** f(x) en LaTeX. */
  tex: string;
  cls: Cls;
  /** f(−x) con la sustitución hecha pero sin simplificar. */
  sub: string;
  /** f(−x) simplificado. */
  simp: string;
  /** f(x) desarrollado, si `tex` está factorizado. */
  expanded?: string;
  /** Para «ninguna» por dominio: explicación. */
  reason?: string;
  /** Valor exacto de f en un entero (null si no está definida). */
  at?: (x: number) => Frac | null;
  /** Pregunta guiada del primer paso. */
  ask: { prompt: string; answer: SimpleAnswer };
  /** Pista específica. */
  tip: string;
}

const NEG_X = Poly.of(-1, 0);
const isZeroPoly = (p: Poly): boolean => p.isZero();

function polyCls(p: Poly): Cls {
  const q = p.compose(NEG_X);
  if (isZeroPoly(q.sub(p))) return 'par';
  if (isZeroPoly(q.add(p))) return 'impar';
  return 'ninguna';
}

function polyFT(p: Poly, opts: { tex?: string; sub?: string } = {}): FT {
  const q = p.compose(NEG_X);
  const x1 = 2;
  return {
    tex: opts.tex ?? p.toLatex('x'),
    cls: polyCls(p),
    sub: opts.sub ?? polyFn(p).texAt('-x'),
    simp: q.toLatex('x'),
    expanded: opts.tex ? p.toLatex('x') : undefined,
    at: (x) => p.eval(x),
    ask: { prompt: r`¿Cuánto vale $f(${-x1})$?`, answer: numAns(p.eval(-x1)) },
    tip: r`Para un polinomio, mira los exponentes: los pares no cambian al sustituir $x$ por $-x$ y los impares cambian de signo.`,
  };
}

/** Polinomio con términos en los grados dados y coeficientes enteros no nulos. */
function polyOfDegrees(rng: Rng, degrees: number[]): Poly {
  let p = Poly.constant(0);
  for (const d of degrees) p = p.add(Poly.monomial(rng.intNZ(-5, 5), d));
  return p;
}

function monomialFT(rng: Rng, cls: Cls, level: Level): FT {
  const evenDeg = level === 1 ? [0, 2, 4] : [0, 2, 4, 6];
  const oddDeg = level === 1 ? [1, 3, 5] : [1, 3, 5, 7];
  for (let i = 0; i < 100; i++) {
    let degrees: number[];
    if (cls === 'par') degrees = rng.pickN(evenDeg, rng.int(2, 3));
    else if (cls === 'impar') degrees = rng.pickN(oddDeg, rng.int(1, 2) + (level > 1 ? 1 : 0));
    else degrees = [...rng.pickN(evenDeg, rng.int(1, 2)), ...rng.pickN(oddDeg, 1)];
    degrees.sort((a, b) => b - a);
    const p = polyOfDegrees(rng, degrees);
    if (polyCls(p) === cls && p.degree >= 1) return polyFT(p);
  }
  return polyFT(Poly.of(1, 0, -4));
}

/** Producto de factores lineales (y a veces x): conviene desarrollarlo para ver la paridad. */
function factoredFT(rng: Rng): FT {
  const a = rng.int(1, 5);
  const b = rng.int(1, 5);
  const kind = rng.int(0, 3);
  let factors: Poly[];
  if (kind === 0) factors = [Poly.of(1, -a), Poly.of(1, a)]; // (x − a)(x + a): par
  else if (kind === 1) factors = [Poly.of(1, 0), Poly.of(1, -a), Poly.of(1, a)]; // x(x − a)(x + a): impar
  else if (kind === 2) factors = [Poly.of(1, -a), Poly.of(1, b + (b === a ? 1 : 0))]; // (x − a)(x + b): ninguna
  else factors = [Poly.of(1, 0), Poly.of(1, -a)]; // x(x − a): ninguna
  const p = factors.reduce((acc, f) => acc.mul(f), Poly.constant(1));
  // Con la sustitución, cada factor (x + c) pasa a (-x + c): se muestra sin simplificar.
  const subShow = (f: Poly): string => {
    if (f.degree === 1 && f.coef(0).isZero()) return '(-x)';
    return `(${fmt.terms([[-1, 'x'], [f.coef(0), '']])})`;
  };
  return polyFT(p, { tex: factors.map((f) => (f.degree === 1 && f.coef(0).isZero() ? 'x' : `(${f.toLatex('x')})`)).join(''), sub: factors.map(subShow).join('') });
}

function absFT(rng: Rng): FT {
  const a = rng.intNZ(-4, 4);
  const b = rng.intNZ(-4, 4);
  const c = rng.intNZ(-5, 5);
  const t = rng.int(0, 6);
  const xabs = r`x${ABS}`;
  const nxabs = r`(-x)\left|-x\right|`;
  const ask2 = (v: Frac): FT['ask'] => ({ prompt: r`¿Cuánto vale $f(-2)$?`, answer: numAns(v) });
  const mk = (fn: (x: number) => number, rest: Omit<FT, 'at' | 'ask'>): FT => ({
    ...rest,
    at: (x) => Frac.of(fn(x)),
    ask: ask2(Frac.of(fn(-2))),
  });
  switch (t) {
    case 0: // par: a|x| + b x²
      return mk((x) => a * Math.abs(x) + b * x * x, {
        tex: fmt.terms([[a, ABS], [b, 'x^{2}']]),
        cls: 'par',
        sub: fmt.terms([[a, r`\left|-x\right|`], [b, '(-x)^{2}']]),
        simp: fmt.terms([[a, ABS], [b, 'x^{2}']]),
        tip: r`Recuerda que $|-x| = |x|$ y que $(-x)^2 = x^2$.`,
      });
    case 1: // par: a|x| + c
      return mk((x) => a * Math.abs(x) + c, {
        tex: fmt.terms([[a, ABS], [c, '']]),
        cls: 'par',
        sub: fmt.terms([[a, r`\left|-x\right|`], [c, '']]),
        simp: fmt.terms([[a, ABS], [c, '']]),
        tip: r`Recuerda que $|-x| = |x|$.`,
      });
    case 2: // impar: a x|x|
      return mk((x) => a * x * Math.abs(x), {
        tex: fmt.coef(a, xabs),
        cls: 'impar',
        sub: fmt.coef(a, nxabs),
        simp: fmt.coef(-a, xabs),
        tip: r`Al sustituir, $|-x| = |x|$ pero el factor $x$ cambia de signo.`,
      });
    case 3: // impar: x|x| + b x
      return mk((x) => x * Math.abs(x) + b * x, {
        tex: fmt.terms([[1, xabs], [b, 'x']]),
        cls: 'impar',
        sub: fmt.terms([[1, nxabs], [b, '(-x)']]),
        simp: fmt.terms([[-1, xabs], [-b, 'x']]),
        tip: r`Al sustituir, $|-x| = |x|$ pero cada factor $x$ cambia de signo.`,
      });
    case 4: // ninguna: a|x| + b x
      return mk((x) => a * Math.abs(x) + b * x, {
        tex: fmt.terms([[a, ABS], [b, 'x']]),
        cls: 'ninguna',
        sub: fmt.terms([[a, r`\left|-x\right|`], [b, '(-x)']]),
        simp: fmt.terms([[a, ABS], [-b, 'x']]),
        tip: r`Un término es par ($|x|$) y el otro es impar ($x$): mézclalos y la función suele no ser ni una cosa ni la otra.`,
      });
    case 5: // ninguna: x|x| + c
      return mk((x) => x * Math.abs(x) + c, {
        tex: fmt.terms([[1, xabs], [c, '']]),
        cls: 'ninguna',
        sub: fmt.terms([[1, nxabs], [c, '']]),
        simp: fmt.terms([[-1, xabs], [c, '']]),
        tip: r`Compara $f(-x)$ con $f(x)$ y también con $-f(x)$: ¿qué pasa con la constante?`,
      });
    default: // ninguna: |x − c|
      return mk((x) => Math.abs(x - c), {
        tex: r`\left|${fmt.terms([[1, 'x'], [-c, '']])}\right|`,
        cls: 'ninguna',
        sub: r`\left|${fmt.terms([[-1, 'x'], [-c, '']])}\right|`,
        simp: r`\left|${fmt.terms([[1, 'x'], [c, '']])}\right|`,
        tip: r`Compara $|-x - c|$ con $|x - c|$: ¿son iguales para todo $x$?`,
      });
  }
}

function rationalFT(rng: Rng): FT {
  const a = rng.int(1, 5);
  const s = rng.int(1, 5);
  const t = rng.int(0, 5);
  const x1 = rng.pick([2, 3]);
  const fracAt = (fn: (x: number) => Frac | null) => fn;
  switch (t) {
    case 0: {
      const fn = (x: number): Frac | null => Frac.of(x, x * x + a);
      return {
        tex: r`\frac{x}{x^{2} + ${a}}`,
        cls: 'impar',
        sub: r`\frac{-x}{(-x)^{2} + ${a}}`,
        simp: r`-\frac{x}{x^{2} + ${a}}`,
        at: fracAt(fn),
        ask: { prompt: r`¿Cuánto vale $f(${-x1})$?`, answer: numAns(fn(-x1)!) },
        tip: r`En el numerador $x$ cambia de signo; en el denominador $(-x)^2 = x^2$ no cambia.`,
      };
    }
    case 1: {
      const b = rng.int(1, 5);
      const fn = (x: number): Frac | null => Frac.of(s, x * x + b);
      return {
        tex: r`\frac{${s}}{x^{2} + ${b}}`,
        cls: 'par',
        sub: r`\frac{${s}}{(-x)^{2} + ${b}}`,
        simp: r`\frac{${s}}{x^{2} + ${b}}`,
        at: fn,
        ask: { prompt: r`¿Cuánto vale $f(${-x1})$?`, answer: numAns(fn(-x1)!) },
        tip: r`Aquí $x$ solo aparece elevada al cuadrado: ¿cambia algo al poner $-x$?`,
      };
    }
    case 2: {
      const fn = (x: number): Frac | null => Frac.of(x * x, x * x + a);
      return {
        tex: r`\frac{x^{2}}{x^{2} + ${a}}`,
        cls: 'par',
        sub: r`\frac{(-x)^{2}}{(-x)^{2} + ${a}}`,
        simp: r`\frac{x^{2}}{x^{2} + ${a}}`,
        at: fn,
        ask: { prompt: r`¿Cuánto vale $f(${-x1})$?`, answer: numAns(fn(-x1)!) },
        tip: r`Aquí $x$ solo aparece elevada al cuadrado: ¿cambia algo al poner $-x$?`,
      };
    }
    case 3: {
      const fn = (x: number): Frac | null => (x === 0 ? null : Frac.of(s, x));
      return {
        tex: r`\frac{${s}}{x}`,
        cls: 'impar',
        sub: r`\frac{${s}}{-x}`,
        simp: r`-\frac{${s}}{x}`,
        at: fn,
        ask: { prompt: r`¿Cuánto vale $f(${-x1})$?`, answer: numAns(fn(-x1)!) },
        tip: r`El dominio ($x \neq 0$) es simétrico. ¿Qué le pasa al cociente cuando el denominador cambia de signo?`,
      };
    }
    case 4: {
      // x/(x − a): el dominio no es simétrico y el álgebra tampoco cuadra.
      const fn = (x: number): Frac | null => (x === a ? null : Frac.of(x, x - a));
      return {
        tex: r`\frac{x}{x - ${a}}`,
        cls: 'ninguna',
        sub: r`\frac{-x}{-x - ${a}}`,
        simp: r`\frac{x}{x + ${a}}`,
        reason: r`El dominio no es simétrico: $x = ${a}$ está excluido pero $x = ${-a}$ sí está en el dominio. Una función par o impar necesita que, si $x$ está en el dominio, $-x$ también.`,
        at: fn,
        ask: { prompt: r`¿Qué valor de $x$ no está en el dominio?`, answer: ans.num(a) },
        tip: r`Fíjate también en el dominio: ¿es simétrico respecto a $0$?`,
      };
    }
    default: {
      const fn = (x: number): Frac | null => (x === -a ? null : Frac.of(1, x + a));
      return {
        tex: r`\frac{1}{x + ${a}}`,
        cls: 'ninguna',
        sub: r`\frac{1}{-x + ${a}}`,
        simp: r`\frac{1}{-x + ${a}}`,
        reason: r`El dominio no es simétrico: $x = ${-a}$ está excluido pero $x = ${a}$ sí está en el dominio. Una función par o impar necesita que, si $x$ está en el dominio, $-x$ también.`,
        at: fn,
        ask: { prompt: r`¿Qué valor de $x$ no está en el dominio?`, answer: ans.num(-a) },
        tip: r`Fíjate también en el dominio: ¿es simétrico respecto a $0$?`,
      };
    }
  }
}

function radicalFT(rng: Rng): FT {
  const a = rng.int(1, 6);
  const t = rng.int(0, 3);
  const sqAsk = { prompt: r`¿A qué es igual $(-x)^2$?`, answer: ans.expr('x^2') };
  switch (t) {
    case 0:
      return {
        tex: r`\sqrt{x^{2} + ${a}}`,
        cls: 'par',
        sub: r`\sqrt{(-x)^{2} + ${a}}`,
        simp: r`\sqrt{x^{2} + ${a}}`,
        ask: sqAsk,
        tip: r`Dentro de la raíz, $x$ solo aparece al cuadrado.`,
      };
    case 1:
      return {
        tex: r`x\sqrt{x^{2} + ${a}}`,
        cls: 'impar',
        sub: r`(-x)\sqrt{(-x)^{2} + ${a}}`,
        simp: r`-x\sqrt{x^{2} + ${a}}`,
        ask: sqAsk,
        tip: r`El factor $x$ cambia de signo; la raíz, que solo tiene $x^2$, no cambia.`,
      };
    case 2:
      return {
        tex: r`\sqrt{x + ${a}}`,
        cls: 'ninguna',
        sub: r`\sqrt{-x + ${a}}`,
        simp: r`\sqrt{-x + ${a}}`,
        reason: r`El dominio es $[${-a}, \infty)$, que no es simétrico respecto a $0$: por ejemplo $x = ${a + 1}$ está en el dominio pero $-${a + 1}$ no. Una función par o impar necesita que, si $x$ está en el dominio, $-x$ también.`,
        ask: { prompt: r`¿Cuál es el menor valor de $x$ que está en el dominio?`, answer: ans.num(-a) },
        tip: r`Fíjate también en el dominio: ¿es simétrico respecto a $0$?`,
      };
    default:
      return {
        tex: r`\sqrt{${a} - x}`,
        cls: 'ninguna',
        sub: r`\sqrt{${a} - (-x)}`,
        simp: r`\sqrt{${a} + x}`,
        reason: r`El dominio es $(-\infty, ${a}]$, que no es simétrico respecto a $0$: por ejemplo $x = -${a + 1}$ está en el dominio pero $${a + 1}$ no. Una función par o impar necesita que, si $x$ está en el dominio, $-x$ también.`,
        ask: { prompt: r`¿Cuál es el mayor valor de $x$ que está en el dominio?`, answer: ans.num(a) },
        tip: r`Fíjate también en el dominio: ¿es simétrico respecto a $0$?`,
      };
  }
}

function pickFT(rng: Rng, level: Level): FT {
  const cls = rng.pick<Cls>(['par', 'impar', 'ninguna']);
  if (level === 1) return monomialFT(rng, cls, 1);
  if (level === 2) {
    const u = rng.next();
    if (u < 0.35) return monomialFT(rng, cls, 2);
    return u < 0.7 ? absFT(rng) : rationalFT(rng);
  }
  const u = rng.next();
  if (u < 0.3) return factoredFT(rng);
  if (u < 0.55) return radicalFT(rng);
  if (u < 0.8) return rationalFT(rng);
  return rng.bool() ? absFT(rng) : monomialFT(rng, cls, 2);
}

/** Valores de f en x0 y −x0 para un contraejemplo (solo si f está definida en ambos y no hay coincidencia). */
function counterexample(ft: FT): { x0: number; v1: Frac; v2: Frac } | null {
  if (!ft.at) return null;
  for (const x0 of [1, 2, 3, 4]) {
    const v1 = ft.at(x0);
    const v2 = ft.at(-x0);
    if (v1 && v2 && !v1.equals(v2) && !v2.equals(v1.neg())) return { x0, v1, v2 };
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: clasificar con álgebra                                         */
/* -------------------------------------------------------------------------- */

function clasificar(rng: Rng, level: Level): Problem {
  const ft = pickFT(rng, level);
  const f = ft.tex;
  const negF = ft.expanded ? `-\\left(${ft.expanded}\\right)` : `-\\left(${f}\\right)`;
  const solution: SolutionStep[] = [
    step(r`Para decidir, calcula $f(-x)$: sustituye **cada** $x$ por $-x$ (con paréntesis).`, r`f(-x) = ${ft.sub}`, ft.ask),
    step(
      r`Simplifica con $(-x)^n = x^n$ si $n$ es par, $(-x)^n = -x^n$ si $n$ es impar, y $|-x| = |x|$.`,
      ft.expanded ? r`f(-x) = ${ft.simp}, \qquad f(x) = ${f} = ${ft.expanded}` : r`f(-x) = ${ft.simp}`,
    ),
  ];
  if (ft.cls === 'par') {
    solution.push(step(r`Es igual a $f(x)$ para todo $x$ del dominio (que es simétrico). Entonces **$f$ es par**: su gráfica es simétrica respecto al eje $y$.`, r`f(-x) = f(x)`));
  } else if (ft.cls === 'impar') {
    solution.push(step(r`Es igual a $-f(x)$ para todo $x$ del dominio (que es simétrico): $-f(x) = ${negF}$. Entonces **$f$ es impar**: su gráfica es simétrica respecto al origen.`, r`f(-x) = -f(x)`));
  } else if (ft.reason) {
    solution.push(step(r`${ft.reason} Por tanto, **$f$ no es par ni impar**.`));
  } else {
    const c = counterexample(ft);
    solution.push(
      step(
        c
          ? r`Con $x = ${c.x0}$: $f(${c.x0}) = ${fmt.num(c.v1)}$ y $f(${-c.x0}) = ${fmt.num(c.v2)}$. Como $f(-${c.x0}) \neq f(${c.x0})$, no es par; y como $f(-${c.x0}) \neq -f(${c.x0})$, no es impar. Entonces **$f$ no es par ni impar**.`
          : r`$f(-x)$ no coincide ni con $f(x)$ ni con $-f(x)$. Entonces **$f$ no es par ni impar**.`,
        r`f(-x) \neq f(x) \quad \text{y} \quad f(-x) \neq -f(x)`,
      ),
    );
  }

  return {
    variant: 'clasificar',
    statement: r`¿La función $f(x) = ${f}$ es par, impar o ninguna de las dos?`,
    answer: ans.choice(['Par', 'Impar', 'Ni par ni impar'], ft.cls === 'par' ? 0 : ft.cls === 'impar' ? 1 : 2, { fixedOrder: true }),
    seconds: level === 1 ? 40 : 70,
    hints: [
      r`Calcula $f(-x)$ y compáralo con $f(x)$ (par: son iguales) y con $-f(x)$ (impar: son iguales).`,
      ft.tip,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reconocer la simetría en una gráfica                           */
/* -------------------------------------------------------------------------- */

interface GShape {
  ex: string;
  cls: Cls;
}

function graphShapes(rng: Rng): GShape[] {
  const c = rng.int(1, 4);
  const d = rng.int(1, 3);
  const h = rng.pick([-2, -1, 1, 2]);
  return [
    { ex: `x^2/2 - ${c}`, cls: 'par' },
    { ex: `abs(x) - ${c}`, cls: 'par' },
    { ex: 'x^4/4 - x^2', cls: 'par' },
    { ex: `8/(x^2 + 4) - ${d}`, cls: 'par' },
    { ex: 'x^3/2 - x', cls: 'impar' },
    { ex: 'x*abs(x)/2', cls: 'impar' },
    { ex: '8*x/(x^2 + 4)', cls: 'impar' },
    { ex: 'x^3/8', cls: 'impar' },
    { ex: `(x - ${h})^2 - ${c}`, cls: 'ninguna' },
    { ex: `abs(x + ${h}) - ${c}`, cls: 'ninguna' },
    { ex: `x^3/2 - x + ${d}`, cls: 'ninguna' },
    { ex: 'sqrt(x + 2)', cls: 'ninguna' },
    { ex: 'x^2/2 + x - 1', cls: 'ninguna' },
  ];
}

function desdeGrafica(rng: Rng, level: Level): Problem {
  const cls = rng.pick<Cls>(level === 1 ? ['par', 'impar', 'par', 'impar', 'ninguna'] : ['par', 'impar', 'ninguna']);
  for (let attempt = 0; attempt < 100; attempt++) {
    const shape = rng.pick(graphShapes(rng).filter((s) => s.cls === cls));
    const flip = rng.bool();
    const ex = flip ? `-(${shape.ex})` : shape.ex;
    let p = 0;
    let q = 0;
    for (const cand of rng.shuffle([2, 1, 3])) {
      const v = evaluate(ex, { x: cand });
      const w = evaluate(ex, { x: -cand });
      if (!Number.isFinite(v) || Math.abs(v - Math.round(v)) > 1e-9 || Math.abs(v) > 5 || cand === 0) continue;
      if (cls === 'ninguna') {
        if (!Number.isFinite(w)) continue;
        if (Math.abs(w - v) < 1e-9 || Math.abs(w + v) < 1e-9) continue;
      }
      p = cand;
      q = Math.round(v);
      break;
    }
    if (p === 0) continue;
    const fig = graph({
      x: [-6, 6],
      y: [-6, 6],
      equalAspect: true,
      fns: [{ expr: ex, color: 'azul' }],
      alt:
        cls === 'par'
          ? `Curva azul simétrica respecto al eje vertical: la mitad izquierda es el reflejo de la derecha; pasa por el punto ${p} coma ${q} y por el punto menos ${p} coma ${q}.`
          : cls === 'impar'
            ? `Curva azul simétrica respecto al origen: al girarla media vuelta alrededor del origen coincide consigo misma; pasa por el punto ${p} coma ${q} y por el punto menos ${p} coma ${-q}.`
            : `Curva azul sin simetría respecto al eje vertical ni respecto al origen; pasa por el punto ${p} coma ${q}.`,
    });
    const last =
      cls === 'par'
        ? step(r`En la gráfica sí aparece $(${-p}, ${q})$ y la curva coincide con su reflejo respecto al eje $y$. Entonces **$f$ es par**.`)
        : cls === 'impar'
          ? step(r`En la gráfica sí aparece $(${-p}, ${-q})$ y la curva coincide consigo misma al girarla media vuelta alrededor del origen. Entonces **$f$ es impar**.`)
          : step(r`En $x = ${-p}$ la gráfica no pasa por $(${-p}, ${q})$ ni por $(${-p}, ${-q})$, y la curva no coincide con su reflejo ni con su giro. Entonces **$f$ no es par ni impar**.`);
    return {
      variant: 'desde-grafica',
      statement: r`La figura muestra la gráfica de una función $f$. ¿Es par, impar o ninguna de las dos?`,
      figure: fig,
      answer: ans.choice(['Par', 'Impar', 'Ni par ni impar'], cls === 'par' ? 0 : cls === 'impar' ? 1 : 2, { fixedOrder: true }),
      seconds: 35,
      hints: [
        r`Una función par tiene simetría respecto al eje $y$ (como un espejo vertical); una impar, respecto al origen (coincide al girarla media vuelta).`,
        r`Toma un punto de la gráfica, como $(${p}, ${q})$, y busca en el lado opuesto los puntos $(${-p}, ${q})$ y $(${-p}, ${-q})$.`,
      ],
      solution: [
        step(
          r`Toma un punto de la gráfica, por ejemplo $(${p}, ${q})$. Si $f$ fuera par, su reflejo respecto al eje $y$ también estaría en la gráfica.`,
          r`(${p}, ${q}) \longrightarrow (${-p}, ${q})`,
          { prompt: r`La gráfica pasa por $(${p}, ${q})$. Si $f$ fuera par, ¿por qué otro punto tendría que pasar?`, answer: ans.tuple([-p, q]) },
        ),
        step(r`Si $f$ fuera impar, tendría que estar el punto opuesto respecto al origen.`, r`(${p}, ${q}) \longrightarrow (${-p}, ${-q})`),
        last,
      ],
    };
  }
  throw new Error('pares-impares: no se pudo generar una gráfica');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: usar la simetría para calcular valores                         */
/* -------------------------------------------------------------------------- */

function valorSimetrico(rng: Rng, level: Level): Problem {
  const rule = (c: 'par' | 'impar'): string => (c === 'par' ? r`f(-x) = f(x)` : r`f(-x) = -f(x)`);
  if (level === 1) {
    const c = rng.pick<'par' | 'impar'>(['par', 'impar']);
    const a = rng.int(1, 6);
    const b = rng.intNZ(-9, 9, [1, -1]);
    const sign = c === 'par' ? 1 : -1;
    const reverse = rng.bool();
    const [known, unknown] = reverse ? [-a, a] : [a, -a];
    const kv = reverse ? sign * b : b;
    const ans_ = sign * kv;
    return {
      variant: 'valor-simetrico',
      statement: r`La función $f$ es ${c}. Si $f(${known}) = ${kv}$, ¿cuánto vale $f(${unknown})$?`,
      answer: ans.num(ans_),
      oracle: { kind: 'value', expr: c === 'par' ? `(${kv})` : `-(${kv})` },
      seconds: 25,
      hints: [c === 'par' ? r`En una función par, $f(-x) = f(x)$: valores opuestos de $x$ dan la misma salida.` : r`En una función impar, $f(-x) = -f(x)$: valores opuestos de $x$ dan salidas opuestas.`],
      solution: [
        step(r`Como $f$ es ${c}, se cumple ${'$' + rule(c) + '$'} para todo $x$. Aquí $x$ y $-x$ son $${known}$ y $${unknown}$.`, rule(c)),
        step(
          c === 'par' ? r`Los dos valores son iguales.` : r`Los dos valores son opuestos: cambia el signo.`,
          c === 'par'
            ? r`f(${unknown}) = f(${known}) = ${kv}`
            : kv > 0
              ? r`f(${unknown}) = -f(${known}) = -${kv}`
              : r`f(${unknown}) = -f(${known}) = -(${kv}) = ${ans_}`,
        ),
      ],
    };
  }

  if (level === 2) {
    const c = rng.pick<'par' | 'impar'>(['par', 'impar']);
    const [a1, a2] = rng.distinctInts(2, 1, 5);
    const p = rng.intNZ(-8, 8);
    const q = rng.intNZ(-8, 8);
    const sign = c === 'par' ? 1 : -1;
    // f(a1) = p y f(−a2) = q. Se pide una combinación de f(−a1) y f(a2).
    const m = rng.pick([1, 2, 3]);
    const op = rng.pick<'+' | '-'>(['+', '-']);
    const fNeg1 = sign * p; // f(−a1)
    const fA2 = sign * q; // f(a2)
    const value = op === '+' ? fNeg1 + m * fA2 : fNeg1 - m * fA2;
    const mText = m === 1 ? '' : `${m}`;
    return {
      variant: 'valor-simetrico',
      statement: r`La función $f$ es ${c}, con $f(${a1}) = ${p}$ y $f(${-a2}) = ${q}$. Calcula $f(${-a1}) ${op} ${mText}f(${a2})$.`,
      answer: ans.num(value),
      oracle: { kind: 'value', expr: `${c === 'par' ? `(${p})` : `-(${p})`} ${op} ${m}*${c === 'par' ? `(${q})` : `-(${q})`}` },
      seconds: 50,
      hints: [
        c === 'par' ? r`Como $f$ es par, $f(-x) = f(x)$ para cada valor de $x$.` : r`Como $f$ es impar, $f(-x) = -f(x)$ para cada valor de $x$.`,
        r`Cada dato te sirve para el valor opuesto: $f(${a1})$ da $f(${-a1})$, y $f(${-a2})$ da $f(${a2})$.`,
      ],
      solution: [
        step(
          r`Usa ${'$' + rule(c) + '$'} para pasar de cada dato al valor que piden: $f(${-a1})$ sale de $f(${a1})$.`,
          r`f(${-a1}) = ${c === 'par' ? '' : '-'}f(${a1}) = ${fNeg1}`,
          { prompt: r`¿Cuánto vale $f(${-a1})$?`, answer: ans.num(fNeg1) },
        ),
        step(r`Igual con $f(${a2})$, que sale de $f(${-a2}) = ${q}$.`, r`f(${a2}) = ${c === 'par' ? '' : '-'}f(${-a2}) = ${fA2}`),
        step(
          r`Sustituye ambos valores en la expresión.`,
          r`f(${-a1}) ${op} ${mText}f(${a2}) = ${fNeg1} ${op} ${m === 1 ? fmt.paren(fA2) : `${m} \\cdot ${fmt.paren(fA2)}`} = ${value}`,
        ),
      ],
    };
  }

  // Nivel 3: f par y g impar.
  const a = rng.int(1, 5);
  const p = rng.intNZ(-7, 7);
  const q = rng.intNZ(-7, 7, [1, -1]);
  const op = rng.pick<'+' | '*' | '/'>(['+', '*', '/']);
  // f par: f(−a) = p; g impar: g(−a) = −q.
  const fv = p;
  const gv = -q;
  let answer: SimpleAnswer;
  let ask: string;
  let oracleExpr: string;
  let concl: string;
  if (op === '+') {
    ask = r`(f + g)(${-a})`;
    answer = ans.num(fv + gv);
    oracleExpr = `(${p}) + (-(${q}))`;
    concl = r`f(${-a}) + g(${-a}) = ${fv} ${fmt.signed(gv)} = ${fv + gv}`;
  } else if (op === '*') {
    ask = r`(f \cdot g)(${-a})`;
    answer = ans.num(fv * gv);
    oracleExpr = `(${p})*(-(${q}))`;
    concl = r`f(${-a}) \cdot g(${-a}) = ${fmt.paren(fv)} \cdot ${fmt.paren(gv)} = ${fv * gv}`;
  } else {
    ask = r`\left(\frac{f}{g}\right)(${-a})`;
    const fr = Frac.of(fv, gv);
    answer = numAns(fr);
    oracleExpr = `(${p})/(-(${q}))`;
    concl = r`\frac{f(${-a})}{g(${-a})} = \frac{${fv}}{${gv}} = ${fmt.num(fr)}`;
  }
  return {
    variant: 'valor-simetrico',
    statement: r`La función $f$ es par y la función $g$ es impar. Se sabe que $f(${a}) = ${p}$ y $g(${a}) = ${q}$. Calcula $${ask}$${op === '/' ? '. Escribe el resultado como entero o fracción simplificada' : ''}.`,
    answer,
    oracle: { kind: 'value', expr: oracleExpr },
    seconds: 70,
    hints: [
      r`$f$ es par: $f(-x) = f(x)$. $g$ es impar: $g(-x) = -g(x)$.`,
      r`Primero calcula $f(${-a})$ y $g(${-a})$ por separado; después combínalos como indica la operación.`,
    ],
    solution: [
      step(r`Como $f$ es par, $f(${-a}) = f(${a})$.`, r`f(${-a}) = f(${a}) = ${p}`, { prompt: r`¿Cuánto vale $f(${-a})$?`, answer: ans.num(fv) }),
      step(r`Como $g$ es impar, $g(${-a}) = -g(${a})$.`, r`g(${-a}) = -g(${a}) = ${gv}`, { prompt: r`¿Cuánto vale $g(${-a})$?`, answer: ans.num(gv) }),
      step(r`Combina los dos valores.`, concl),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: completar una gráfica con simetría                             */
/* -------------------------------------------------------------------------- */

function completarSimetria(rng: Rng, level: Level): Problem {
  const c = rng.pick<'par' | 'impar'>(['par', 'impar']);
  const count = level === 1 ? 1 : level === 2 ? 2 : 3;
  let given: [number, number][] = [];
  let target: [number, number][] = [];
  for (let attempt = 0; attempt < 200; attempt++) {
    given = [];
    for (let i = 0; i < count; i++) given.push([rng.intNZ(-5, 5), rng.intNZ(-5, 5)]);
    target = given.map(([x, y]) => (c === 'par' ? [-x, y] : [-x, -y]));
    const all = [...given, ...target].map(([x, y]) => `${x},${y}`);
    if (new Set(all).size === all.length) break;
  }
  const win = { x: [-6, 6] as [number, number], y: [-6, 6] as [number, number] };
  const bg = graph({
    x: win.x,
    y: win.y,
    equalAspect: true,
    points: given.map(([x, y]) => ({ x, y, color: 'azul' as const })),
    alt: `Plano cartesiano con ${count === 1 ? 'un punto azul' : `${count} puntos azules`} marcados: ${given.map(([x, y]) => `${x} coma ${y}`).join('; ')}.`,
  });
  const list = given.map(([x, y]) => fmt.point(x, y)).join(r`,\ `);
  const rl = c === 'par' ? r`(a, b) \to (-a, b)` : r`(a, b) \to (-a, -b)`;
  return {
    variant: 'completar-simetria',
    statement:
      given.length === 1
        ? r`La función $f$ es ${c}. El punto azul $${list}$ está en su gráfica. Marca el punto que también debe estar en la gráfica por la simetría.`
        : r`La función $f$ es ${c}. Los puntos azules $${list}$ están en su gráfica. Marca los puntos que también deben estar en la gráfica por la simetría.`,
    answer: ans.plotPoints(target, { ...win, background: bg }),
    seconds: 40,
    hints: [
      c === 'par' ? r`Una función par es simétrica respecto al eje $y$: el reflejo de $(a, b)$ es $(-a, b)$.` : r`Una función impar es simétrica respecto al origen: el opuesto de $(a, b)$ es $(-a, -b)$.`,
    ],
    solution: [
      step(
        c === 'par' ? r`En una función par, $f(-a) = f(a)$: el punto simétrico respecto al eje $y$ conserva la altura y cambia el signo de $x$.` : r`En una función impar, $f(-a) = -f(a)$: el punto simétrico respecto al origen cambia el signo de $x$ y de $y$.`,
        rl,
        { prompt: r`Para $${fmt.point(given[0][0], given[0][1])}$, ¿qué punto le corresponde?`, answer: ans.tuple([target[0][0], target[0][1]]) },
      ),
      step(given.length === 1 ? r`Aplica la regla al punto dado.` : r`Aplica la regla a cada punto dado.`, given.map(([x, y], i) => `${fmt.point(x, y)} \\to ${fmt.point(target[i][0], target[i][1])}`).join(r`,\quad `)),
      step(r`Marca ${target.length === 1 ? 'ese punto' : 'esos puntos'} en la cuadrícula.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/pares-impares',

  lesson: {
    intro: r`Una función es **par** si es simétrica respecto al eje $y$ y **impar** si es simétrica respecto al origen. Se comprueba con álgebra: sustituye $x$ por $-x$ y mira qué pasa. Si no cambia nada, es par; si cambia el signo de toda la función, es impar; en cualquier otro caso, no es ninguna de las dos.`,

    visual: {
      text: r`Observa las dos primeras figuras. En la función par (\azul{curva azul}) cada punto tiene un gemelo \rojo{rojo} al otro lado del eje $y$, a la misma altura: $(a, b)$ y $(-a, b)$. Es como un espejo vertical. En la función impar los gemelos están en lados opuestos y a alturas opuestas: $(a, b)$ y $(-a, -b)$. Esto equivale a girar la gráfica media vuelta alrededor del origen.

La tabla resume la prueba algebraica: calcula $f(-x)$ y compárala con $f(x)$. Si es igual, la función es \verde{par}; si es el opuesto, \verde{impar}; si no coincide con ninguna, es ninguna de las dos.`,
      figures: [
        {
          figure: graph({
            x: [-6, 6],
            y: [-3, 7],
            fns: [{ expr: 'x^2/2 - 2', color: 'azul', label: r`f` }],
            points: [
              { x: 2, y: 0, color: 'rojo', label: r`(2, 0)` },
              { x: -2, y: 0, color: 'rojo', label: r`(-2, 0)` },
              { x: 4, y: 6, color: 'rojo', label: r`(4, 6)` },
              { x: -4, y: 6, color: 'rojo', label: r`(-4, 6)` },
            ],
            alt: `Parábola azul simétrica respecto al eje vertical, con puntos rojos en menos dos coma cero, dos coma cero, menos cuatro coma seis y cuatro coma seis.`,
          }),
          caption: r`Función par: $f(x) = \frac{x^2}{2} - 2$. Los puntos \rojo{$(a, b)$ y $(-a, b)$} son reflejos respecto al eje $y$.`,
        },
        {
          figure: graph({
            x: [-6, 6],
            y: [-9, 9],
            fns: [{ expr: 'x^3/8', color: 'azul', label: r`g` }],
            points: [
              { x: 2, y: 1, color: 'rojo', label: r`(2, 1)` },
              { x: -2, y: -1, color: 'rojo', label: r`(-2, -1)` },
              { x: 4, y: 8, color: 'rojo', label: r`(4, 8)` },
              { x: -4, y: -8, color: 'rojo', label: r`(-4, -8)` },
            ],
            alt: `Curva azul cúbica que pasa por el origen, simétrica respecto al origen, con puntos rojos en dos coma uno, menos dos coma menos uno, cuatro coma ocho y menos cuatro coma menos ocho.`,
          }),
          caption: r`Función impar: $g(x) = \frac{x^3}{8}$. Los puntos \rojo{$(a, b)$ y $(-a, -b)$} están opuestos respecto al origen.`,
        },
        {
          figure: table({
            headers: [r`$f(x)$`, r`$f(-x)$`, 'Conclusión'],
            rows: [
              [r`$x^2 - 3$`, r`$(-x)^2 - 3 = x^2 - 3 = f(x)$`, 'Par'],
              [r`$x^3 - x$`, r`$(-x)^3 - (-x) = -x^3 + x = -f(x)$`, 'Impar'],
              [r`$x^2 + x$`, r`$(-x)^2 + (-x) = x^2 - x$, que no es $f(x)$ ni $-f(x)$`, 'Ninguna'],
            ],
            alt: 'Tabla con tres funciones. La primera, equis al cuadrado menos tres, es par. La segunda, equis al cubo menos equis, es impar. La tercera, equis al cuadrado más equis, no es par ni impar.',
          }),
          caption: r`La prueba algebraica: sustituye $x$ por $-x$ y compara con $f(x)$ y con $-f(x)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un espejo. Una función par es como una mariposa: si doblas la hoja por el eje vertical, las dos mitades coinciden. Lo que pasa en la equis tres es lo mismo que pasa en la menos tres. ' +
        'Una función impar es distinta: si giras la gráfica media vuelta alrededor del origen, queda igual. Lo que pasa en menos tres es lo contrario de lo que pasa en tres. ' +
        'Para comprobarlo con álgebra, cambia cada equis por menos equis. Si el resultado es exactamente la misma función, es par. Si es la misma función con todos los signos cambiados, es impar. Y si no es ninguna de las dos cosas, la función no tiene esa simetría. ' +
        'Un truco: los exponentes pares no notan el signo, y los exponentes impares sí. Pero ojo con los números sueltos: una constante rompe la simetría impar. Y revisa que el dominio sea simétrico.',
      mnemonic: 'Par: igual. Impar: opuesto. Ni una ni otra: ninguna.',
      selfTalk: 'Explica con tus palabras cómo decides si una función es par, impar o ninguna de las dos, sin mirar la gráfica.',
    },

    reading: {
      text: r`**Definición.** Sea $f$ una función cuyo dominio es simétrico respecto a $0$ (si $x$ está en el dominio, $-x$ también). Entonces:

- $f$ es **par** si $f(-x) = f(x)$ para todo $x$ del dominio. Su gráfica es simétrica respecto al eje $y$.
- $f$ es **impar** si $f(-x) = -f(x)$ para todo $x$ del dominio. Su gráfica es simétrica respecto al origen.

**Procedimiento.**

1. Comprueba que el dominio sea simétrico; si no lo es, $f$ no es par ni impar.
2. Calcula $f(-x)$: sustituye cada $x$ por $-x$ (con paréntesis) y simplifica.
3. Compara: si $f(-x) = f(x)$, es par; si $f(-x) = -f(x)$, es impar; si ninguna se cumple para todo $x$, no es ninguna de las dos.

**Notas.**

- En un polinomio: si todos los exponentes son pares (la constante cuenta como exponente $0$), es par; si todos son impares, es impar; si hay de ambas clases, no es ninguna de las dos.
- $f(x) = x^n$ es par si $n$ es par e impar si $n$ es impar. Además, $|x|$ es par.
- Producto: par·par y impar·impar son pares; par·impar es impar. La suma de dos funciones pares es par, y la de dos impares es impar.
- La única función que es par e impar a la vez es $f(x) = 0$.
- Si $f$ es impar y $0$ está en su dominio, entonces $f(0) = 0$.`,
      terms: [
        { term: 'Función par', def: r`Función con $f(-x) = f(x)$ para todo $x$ del dominio; simétrica respecto al eje $y$.` },
        { term: 'Función impar', def: r`Función con $f(-x) = -f(x)$ para todo $x$ del dominio; simétrica respecto al origen.` },
        { term: 'Dominio simétrico', def: r`Dominio en el que, si $x$ pertenece a él, $-x$ también pertenece.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores, la curva azul es $f(x) = ax^2 + bx$ y la curva \naranja{naranja} punteada es $f(-x)$. **Predice** antes de mover y comprueba: 1) Pon $b = 0$ con $a = 1$: ¿qué relación hay entre las dos curvas y qué clase de función es $f$? 2) Pon $a = 0$ con $b = 1$: ¿ahora cómo se relaciona la curva naranja con la azul? 3) Pon $a = 1$ y $b = 1$: ¿coinciden las curvas o son reflejos una de otra? Mira las lecturas de $f(1)$ y $f(-1)$: ¿cuándo son iguales y cuándo son opuestas? ¿Qué función da ambas condiciones?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0, max: 2, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: -2, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-8, 8],
          fns: [
            { expr: 'a*x^2 + b*x', color: 'azul', label: r`f(x)` },
            { expr: 'a*x^2 - b*x', color: 'naranja', dashed: true, label: r`f(-x)` },
          ],
          points: [
            { x: 1, y: 'a + b', color: 'azul' },
            { x: -1, y: 'a - b', color: 'naranja' },
          ],
          alt: `Gráfica azul de f de x igual a a por x al cuadrado más b por x y gráfica naranja punteada de f de menos x, con puntos marcados en x igual a uno y x igual a menos uno.`,
        }),
        readouts: [
          { label: r`$f(1)$`, expr: 'a + b', decimals: 1 },
          { label: r`$f(-1)$`, expr: 'a - b', decimals: 1 },
        ],
        prompt: r`La curva \azul{azul} es $f(x) = ax^2 + bx$; la \naranja{naranja}, $f(-x)$. Cuando se encimen, $f$ es par; cuando una sea el reflejo de la otra respecto al eje $x$, $f$ es impar.`,
      },
    },

    formulas: [
      r`f \text{ par: } f(-x) = f(x)`,
      r`f \text{ impar: } f(-x) = -f(x)`,
      r`(-x)^n = \begin{cases} x^n & n \text{ par} \\ -x^n & n \text{ impar} \end{cases}`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = x^2 + x$ es par porque tiene $x^2$.`,
        right: r`$f(-x) = x^2 - x$, que no es $f(x)$ ni $-f(x)$: no es ni par ni impar.`,
        why: r`La paridad se decide con **toda** la función. Un solo término de la otra clase ($x$) basta para destruir la simetría.`,
      },
      {
        wrong: r`$f(x) = x^3 + 1$ es impar porque $x^3$ es impar.`,
        right: r`$f(-x) = -x^3 + 1$, y $-f(x) = -x^3 - 1$: no son iguales, así que no es impar.`,
        why: r`Una constante es un término par (exponente $0$) y rompe la simetría impar. Para ser impar, **todos** los términos deben cambiar de signo.`,
      },
      {
        wrong: r`$f(x) = -x^2$ es impar porque tiene un signo menos.`,
        right: r`$f(-x) = -(-x)^2 = -x^2 = f(x)$: es par.`,
        why: r`El signo menos de adelante no cambia la paridad. Lo que importa es qué ocurre al sustituir $x$ por $-x$: con exponente par no cambia nada.`,
      },
    ],

    realWorld: r`Las simetrías simplifican cálculos: el coseno es par y el seno es impar, y eso permite estudiar ondas y señales solo en la mitad positiva del eje; en física, la energía potencial de un resorte, $\frac{1}{2}kx^2$, es par porque estirar y comprimir cuestan lo mismo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'valor-simetrico':
        return valorSimetrico(rng, level);
      case 'completar-simetria':
        return completarSimetria(rng, level);
      default:
        return clasificar(rng, level);
    }
  },
});
