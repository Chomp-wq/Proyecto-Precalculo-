/**
 * Función inversa: hallar f⁻¹ de una función uno a uno, evaluarla sin la fórmula completa
 * y verificarla con la composición.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Poly, Frac, gcd, evaluate } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import {
  type Fn,
  affEx,
  affTex,
  compose,
  lin,
  polyFn,
  recipAff,
  sqrtAff,
} from './_transformaciones-b';

const VARIANTS = ['hallar', 'evaluar', 'verificar', 'procedimiento'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** (a x + b) / c */
function fracLin(a: number, b: number, c: number): Fn {
  return {
    tex: (arg) => r`\frac{${affTex(a, b, arg)}}{${c}}`,
    ex: (arg) => `(${affEx(a, b, arg)})/${c}`,
    ev: (v) => Frac.of(a).mul(v).add(b).div(c),
  };
}

/** (a x + b) / (c x + d) */
function mobius(a: number, b: number, c: number, d: number): Fn {
  return {
    tex: (arg) => r`\frac{${affTex(a, b, arg)}}{${affTex(c, d, arg)}}`,
    ex: (arg) => `(${affEx(a, b, arg)})/(${affEx(c, d, arg)})`,
    ev(v) {
      const den = Frac.of(c).mul(v).add(d);
      return den.isZero() ? null : Frac.of(a).mul(v).add(b).div(den);
    },
  };
}

/** «Resta b» / «Suma |b|» para pasar b del lado derecho al izquierdo. */
const moveText = (b: number): string => (b > 0 ? `Resta $${b}$ en ambos lados` : `Suma $${-b}$ en ambos lados`);

/** «Suma h» / «Resta |h|» para deshacer un `y - h`. */
const undoText = (h: number): string => (h > 0 ? `Suma $${h}$ en ambos lados` : `Resta $${-h}$ en ambos lados`);

/** Fracción num/den con den > 0 (cambia los signos si hace falta). Devuelve LaTeX y sintaxis del motor. */
function normFrac(num: Poly, den: number): { tex: string; ex: string } {
  let n = num;
  let d = den;
  if (d < 0) {
    n = n.neg();
    d = -d;
  }
  return d === 1 ? { tex: n.toLatex(), ex: n.toExpr() } : { tex: r`\frac{${n.toLatex()}}{${d}}`, ex: `(${n.toExpr()})/${d}` };
}

const XS = [-7.5, -4.3, -2, -0.7, 0.4, 1.5, 3, 5.5, 9, 13];

/** Comprueba numéricamente que g = f⁻¹: f(g(x)) = x en `gSamples` y g(f(x)) = x en `fSamples`. */
function assertInverse(f: Fn, gEx: string, gSamples: number[], fSamples: number[]): void {
  const fEx = f.ex('x');
  let n1 = 0;
  for (const x of gSamples) {
    const gv = evaluate(gEx, { x });
    if (!Number.isFinite(gv)) continue;
    const fv = evaluate(fEx, { x: gv });
    if (!Number.isFinite(fv)) continue;
    if (Math.abs(fv - x) > 1e-7 * (1 + Math.abs(x))) throw new Error(`f(g(x)) ≠ x: f = ${fEx}, g = ${gEx}, x = ${x}`);
    n1++;
  }
  let n2 = 0;
  for (const x of fSamples) {
    const fv = evaluate(fEx, { x });
    if (!Number.isFinite(fv)) continue;
    const gv = evaluate(gEx, { x: fv });
    if (!Number.isFinite(gv)) continue;
    if (Math.abs(gv - x) > 1e-7 * (1 + Math.abs(x))) throw new Error(`g(f(x)) ≠ x: f = ${fEx}, g = ${gEx}, x = ${x}`);
    n2++;
  }
  if (n1 < 3 || n2 < 3) throw new Error(`Pocos puntos para verificar la inversa (${fEx} / ${gEx})`);
}

/* -------------------------------------------------------------------------- */
/*  Casos de «hallar la inversa»                                               */
/* -------------------------------------------------------------------------- */

interface InvCase {
  f: Fn;
  /** Dominio de f (LaTeX) si hace falta decirlo. */
  domain?: string;
  gTex: string;
  gEx: string;
  /** Nota sobre el dominio de la inversa (texto). */
  gDomain?: string;
  /** LaTeX de «x = f(y)». */
  swap: string;
  /** Pasos para despejar y (desde `x = f(y)`). */
  steps: SolutionStep[];
  gSamples: number[];
  fSamples: number[];
  /** Texto breve para el último paso de comprobación. */
  checkNote?: string;
}

const POS = [0.25, 0.5, 1, 2, 3.7, 5, 8, 12];

function caseLin(rng: Rng, level: Level): InvCase {
  const a = rng.pick(level === 1 ? [2, 3, 4, 5] : [2, 3, 4, -2, -3, -4]);
  const b = rng.intNZ(-8, 8);
  const f = lin(a, b);
  const g = normFrac(a > 0 ? Poly.of(1, -b) : Poly.of(-1, b), Math.abs(a));
  return {
    f,
    gTex: g.tex,
    gEx: g.ex,
    swap: r`x = ${f.tex('y')}`,
    steps: [
      step(
        r`${moveText(b)} para que $y$ quede acompañada solo de su coeficiente.`,
        r`${fmt.linear(1, -b)} = ${fmt.coef(a, 'y')}`,
        { prompt: r`¿Cuánto vale $${fmt.coef(a, 'y')}$ en términos de $x$?`, answer: ans.expr(ex.linear(1, -b)) },
      ),
      step(r`Divide entre $${a}$ para despejar $y$.`, r`y = ${g.tex}`),
    ],
    gSamples: XS,
    fSamples: XS,
  };
}

function caseCubo(rng: Rng, level: Level): InvCase {
  const a = level === 1 ? 1 : rng.pick([1, -1, 2, -2]);
  const b = rng.intNZ(-8, 8);
  const f = polyFn(Poly.of(a, 0, 0, b));
  const arg = normFrac(a > 0 ? Poly.of(1, -b) : Poly.of(-1, b), Math.abs(a));
  const cube = (inner: string): string => r`\sqrt[3]{${inner}}`;
  return {
    f,
    gTex: cube(arg.tex),
    gEx: `root(3, ${arg.ex})`,
    swap: r`x = ${f.tex('y')}`,
    steps:
      a === 1
        ? [
            step(
              r`${moveText(b)} para dejar sola la potencia $y^{3}$.`,
              r`y^{3} = ${arg.tex}`,
              { prompt: r`¿Cuánto vale $y^{3}$ en términos de $x$?`, answer: ans.expr(arg.ex) },
            ),
            step(r`Saca la raíz cúbica en ambos lados (la raíz cúbica existe para cualquier número real).`, r`y = ${cube(arg.tex)}`),
          ]
        : [
            step(r`${moveText(b)}.`, r`${fmt.linear(1, -b)} = ${fmt.coef(a, 'y^{3}')}`),
            step(
              a === -1 ? r`Multiplica por $-1$ para dejar sola la potencia $y^{3}$.` : r`Divide entre $${a}$ para dejar sola la potencia $y^{3}$.`,
              r`y^{3} = ${arg.tex}`,
              { prompt: r`¿Cuánto vale $y^{3}$ en términos de $x$?`, answer: ans.expr(arg.ex) },
            ),
            step(r`Saca la raíz cúbica en ambos lados (la raíz cúbica existe para cualquier número real).`, r`y = ${cube(arg.tex)}`),
          ],
    gSamples: XS,
    fSamples: XS,
  };
}

function caseFracLin(rng: Rng): InvCase {
  let a = 2;
  let b = 1;
  let c = 3;
  for (let i = 0; i < 100; i++) {
    a = rng.pick([2, 3, 4, 5, -2, -3]);
    c = rng.pick([2, 3, 4, 5]);
    b = rng.intNZ(-7, 7);
    if (Math.abs(a) === c) continue;
    if (gcd(gcd(Math.abs(a), Math.abs(b)), c) !== 1) continue;
    break;
  }
  const f = fracLin(a, b, c);
  const g = normFrac(Poly.of(c, -b), a);
  return {
    f,
    gTex: g.tex,
    gEx: g.ex,
    swap: r`x = ${f.tex('y')}`,
    steps: [
      step(r`Multiplica ambos lados por $${c}$ para quitar el denominador.`, r`${fmt.coef(c, 'x')} = ${affTex(a, b, 'y')}`),
      step(
        r`${moveText(b)}.`,
        r`${fmt.terms([[c, 'x'], [-b, '']])} = ${fmt.coef(a, 'y')}`,
        { prompt: r`¿Cuánto vale $${fmt.coef(a, 'y')}$ en términos de $x$?`, answer: ans.expr(ex.terms([[c, 'x'], [-b, '']])) },
      ),
      step(r`Divide entre $${a}$ para despejar $y$.`, r`y = ${g.tex}`),
    ],
    gSamples: XS,
    fSamples: XS,
  };
}

function caseRaizSimple(rng: Rng): InvCase {
  const h = rng.intNZ(-5, 6);
  const f = sqrtAff(1, -h);
  const gTex = fmt.terms([[1, 'x^{2}'], [h, '']]);
  const gEx = ex.terms([[1, 'x^2'], [h, '']]);
  return {
    f,
    domain: r`x \geq ${h}`,
    gTex,
    gEx,
    gDomain: r`x \geq 0`,
    swap: r`x = ${f.tex('y')}`,
    steps: [
      step(
        r`Eleva al cuadrado ambos lados para quitar la raíz. Esto es válido porque $x$ es el valor de una raíz, así que $x \geq 0$.`,
        r`x^{2} = ${fmt.linear(1, -h, 'y')}`,
        { prompt: r`Al elevar al cuadrado los dos lados de $x = ${f.tex('y')}$, ¿cuánto vale $x^{2}$ en términos de $y$?`, answer: ans.expr(ex.linear(1, -h, 'y'), { vars: ['y'] }) },
      ),
      step(r`Despeja $y$.`, r`y = ${gTex}`),
    ],
    gSamples: POS,
    fSamples: [h, h + 0.5, h + 1, h + 2, h + 4, h + 7, h + 12],
    checkNote: r`para $x \geq 0$`,
  };
}

function caseRaizAfin(rng: Rng): InvCase {
  const a = rng.pick([2, 3, 4]);
  const b = rng.intNZ(-6, 6);
  const f = sqrtAff(a, b);
  const g = normFrac(Poly.of(1, 0, -b), a);
  const lim = Frac.of(-b, a);
  return {
    f,
    domain: r`x \geq ${fmt.num(lim)}`,
    gTex: g.tex,
    gEx: g.ex,
    gDomain: r`x \geq 0`,
    swap: r`x = ${f.tex('y')}`,
    steps: [
      step(
        r`Eleva al cuadrado ambos lados (válido porque $x \geq 0$).`,
        r`x^{2} = ${fmt.linear(a, b, 'y')}`,
      ),
      step(
        r`${moveText(b)}.`,
        r`${fmt.terms([[1, 'x^{2}'], [-b, '']])} = ${fmt.coef(a, 'y')}`,
        { prompt: r`¿Cuánto vale $${fmt.coef(a, 'y')}$ en términos de $x$?`, answer: ans.expr(ex.terms([[1, 'x^2'], [-b, '']])) },
      ),
      step(r`Divide entre $${a}$ para despejar $y$.`, r`y = ${g.tex}`),
    ],
    gSamples: POS,
    fSamples: [lim.toNumber(), lim.toNumber() + 0.5, lim.toNumber() + 1, lim.toNumber() + 3, lim.toNumber() + 6, lim.toNumber() + 10],
    checkNote: r`para $x \geq 0$`,
  };
}

function caseRaizDesplazada(rng: Rng): InvCase {
  const h = rng.intNZ(-4, 5);
  const k = rng.intNZ(-4, 4);
  const f = compose(lin(1, k), sqrtAff(1, -h));
  const gTex = fmt.terms([[1, `(${fmt.linear(1, -k)})^{2}`], [h, '']]);
  const gEx = ex.terms([[1, `(${ex.linear(1, -k)})^2`], [h, '']]);
  return {
    f,
    domain: r`x \geq ${h}`,
    gTex,
    gEx,
    gDomain: r`x \geq ${k}`,
    swap: r`x = ${f.tex('y')}`,
    steps: [
      step(
        r`Aísla la raíz: ${moveText(k).toLowerCase()}.`,
        r`${fmt.linear(1, -k)} = \sqrt{${fmt.linear(1, -h, 'y')}}`,
        { prompt: r`¿Cuánto vale la raíz $\sqrt{${fmt.linear(1, -h, 'y')}}$ en términos de $x$?`, answer: ans.expr(ex.linear(1, -k)) },
      ),
      step(
        r`Eleva al cuadrado ambos lados (válido porque $x ${fmt.signed(-k)} \geq 0$).`,
        r`(${fmt.linear(1, -k)})^{2} = ${fmt.linear(1, -h, 'y')}`,
      ),
      step(r`Despeja $y$.`, r`y = ${gTex}`),
    ],
    gSamples: [k, k + 0.5, k + 1, k + 2, k + 4, k + 7],
    fSamples: [h, h + 0.5, h + 1, h + 2, h + 4, h + 7, h + 12],
    checkNote: r`para $x \geq ${k}$`,
  };
}

function caseRecip(rng: Rng): InvCase {
  const b = rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
  const f = recipAff(1, 1, b);
  const gTex = r`\frac{1}{x} ${fmt.signed(-b)}`;
  const gEx = `1/x ${b > 0 ? '-' : '+'} ${Math.abs(b)}`;
  return {
    f,
    gTex,
    gEx,
    swap: r`x = ${f.tex('y')}`,
    steps: [
      step(r`Multiplica ambos lados por $${fmt.linear(1, b, 'y')}$ para quitar el denominador.`, r`x\,(${fmt.linear(1, b, 'y')}) = 1`),
      step(
        r`Divide entre $x$ (se puede: en $x = \frac{1}{y ${fmt.signed(b)}}$ el valor de $x$ nunca es cero) e invierte.`,
        r`${fmt.linear(1, b, 'y')} = \frac{1}{x}`,
        { prompt: r`¿Cuánto vale $${fmt.linear(1, b, 'y')}$ en términos de $x$?`, answer: ans.expr('1/x') },
      ),
      step(r`${moveText(b)} para despejar $y$.`, r`y = ${gTex}`),
    ],
    gSamples: XS,
    fSamples: XS,
  };
}

function caseRecipDesplazada(rng: Rng): InvCase {
  const c = rng.pick([2, 3, 4, -2, -3]);
  const h = rng.intNZ(-4, 4);
  const k = rng.intNZ(-4, 4);
  const f = compose(lin(1, k), recipAff(c, 1, -h));
  const gTex = r`\frac{${c}}{${fmt.linear(1, -k)}} ${fmt.signed(h)}`;
  const gEx = `(${c})/(${ex.linear(1, -k)}) ${h < 0 ? '-' : '+'} ${Math.abs(h)}`;
  return {
    f,
    gTex,
    gEx,
    swap: r`x = ${f.tex('y')}`,
    steps: [
      step(r`Aísla la fracción: ${moveText(k).toLowerCase()}.`, r`${fmt.linear(1, -k)} = \frac{${c}}{${fmt.linear(1, -h, 'y')}}`),
      step(
        r`Intercambia el denominador $${fmt.linear(1, -h, 'y')}$ con el lado izquierdo (multiplica por el denominador y divide entre $${fmt.linear(1, -k)}$).`,
        r`${fmt.linear(1, -h, 'y')} = \frac{${c}}{${fmt.linear(1, -k)}}`,
        { prompt: r`¿Cuánto vale $${fmt.linear(1, -h, 'y')}$ en términos de $x$?`, answer: ans.expr(`(${c})/(${ex.linear(1, -k)})`) },
      ),
      step(r`${undoText(h)} para despejar $y$.`, r`y = ${gTex}`),
    ],
    gSamples: XS,
    fSamples: XS,
  };
}

function caseMobius(rng: Rng): InvCase {
  let a = 2;
  let b = 1;
  let c = 1;
  let d = -3;
  for (let i = 0; i < 200; i++) {
    a = rng.pick([1, 2, 3, -1, -2]);
    b = rng.intNZ(-5, 5);
    c = rng.pick([1, 2]);
    d = rng.intNZ(-4, 4);
    if (a * d - b * c === 0) continue;
    if (a === -d) continue; // la función sería su propia inversa
    break;
  }
  const f = mobius(a, b, c, d);
  const numTex = fmt.terms([[-d, 'x'], [b, '']]);
  const denTex = fmt.terms([[c, 'x'], [-a, '']]);
  const gTex = r`\frac{${numTex}}{${denTex}}`;
  const gEx = `(${ex.terms([[-d, 'x'], [b, '']])})/(${ex.terms([[c, 'x'], [-a, '']])})`;
  return {
    f,
    gTex,
    gEx,
    swap: r`x = ${f.tex('y')}`,
    steps: [
      step(r`Multiplica ambos lados por el denominador.`, r`x\,(${affTex(c, d, 'y')}) = ${affTex(a, b, 'y')}`),
      step(
        r`Distribuye $x$.`,
        r`${fmt.terms([[c, 'xy'], [d, 'x']])} = ${fmt.terms([[a, 'y'], [b, '']])}`,
      ),
      step(
        r`Reúne en el lado izquierdo los términos con $y$ y en el derecho los demás.`,
        r`${fmt.terms([[c, 'xy'], [-a, 'y']])} = ${fmt.terms([[-d, 'x'], [b, '']])}`,
      ),
      step(
        r`Factoriza $y$ en el lado izquierdo.`,
        r`y\,(${denTex}) = ${numTex}`,
        { prompt: r`¿Qué expresión multiplica a $y$ después de factorizar?`, answer: ans.expr(ex.terms([[c, 'x'], [-a, '']])) },
      ),
      step(r`Divide entre ese factor para despejar $y$.`, r`y = ${gTex}`),
    ],
    gSamples: XS,
    fSamples: XS,
  };
}

function invCase(rng: Rng, level: Level): InvCase {
  let kind: string;
  if (level === 1) kind = rng.pick(['lin', 'lin', 'cubo']);
  else if (level === 2) kind = rng.pick(['lin', 'cubo', 'fraclin', 'raiz', 'recip']);
  else kind = rng.pick(['raiz-afin', 'raiz-desp', 'recip-desp', 'mobius', 'mobius']);
  switch (kind) {
    case 'cubo':
      return caseCubo(rng, level);
    case 'fraclin':
      return caseFracLin(rng);
    case 'raiz':
      return caseRaizSimple(rng);
    case 'recip':
      return caseRecip(rng);
    case 'raiz-afin':
      return caseRaizAfin(rng);
    case 'raiz-desp':
      return caseRaizDesplazada(rng);
    case 'recip-desp':
      return caseRecipDesplazada(rng);
    case 'mobius':
      return caseMobius(rng);
    default:
      return caseLin(rng, level);
  }
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar la inversa                                              */
/* -------------------------------------------------------------------------- */

function hallarProblem(rng: Rng, level: Level): Problem {
  const c = invCase(rng, level);
  assertInverse(c.f, c.gEx, c.gSamples, c.fSamples);
  const fTex = c.f.tex('x');
  const domPart = c.domain ? r`, \quad ${c.domain}` : '';
  return {
    variant: 'hallar',
    statement: r`La función $f(x) = ${fTex}${domPart}$ es uno a uno. Halla su función inversa $f^{-1}(x)$.`,
    answer: ans.expr(c.gEx),
    answerLatex: c.gTex,
    seconds: level === 1 ? 70 : level === 2 ? 110 : 170,
    hints: [
      r`Escribe $y = f(x)$, intercambia $x$ e $y$ y despeja $y$.`,
      c.domain
        ? r`Al quitar la raíz cuadrada, eleva al cuadrado ambos lados; recuerda que el valor de una raíz es siempre mayor o igual que cero.`
        : r`Despeja $y$ con operaciones inversas, en el orden contrario al que $f$ actúa sobre $x$.`,
    ],
    solution: [
      step(
        r`Reemplaza $f(x)$ por $y$ e **intercambia** las variables $x$ e $y$: la inversa lleva las salidas de $f$ de vuelta a las entradas.`,
        r`y = ${fTex} \;\Rightarrow\; ${c.swap}`,
      ),
      ...c.steps,
      step(
        r`Escribe el resultado como $f^{-1}(x)$.${c.gDomain ? r` Su dominio es el rango de $f$: $${c.gDomain}$.` : ''}`,
        r`f^{-1}(x) = ${c.gTex}`,
      ),
      step(
        r`Comprueba con la composición: $f\big(f^{-1}(x)\big)$ debe dar $x$${c.checkNote ? ` (${c.checkNote})` : ''}.`,
        r`f\big(f^{-1}(x)\big) = ${c.f.tex(r`\left(${c.gTex}\right)`)} = x`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: evaluar f⁻¹ en un valor                                        */
/* -------------------------------------------------------------------------- */

function evaluarProblem(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const xs = [...rng.distinctInts(5, -3, 8)].sort((p, q) => p - q);
    const ys = rng.distinctInts(5, -6, 12);
    const i = rng.int(0, 4);
    const k = ys[i];
    const a = xs[i];
    return {
      variant: 'evaluar',
      statement: r`La función uno a uno $f$ está dada por la tabla. Calcula $f^{-1}(${k})$.`,
      figure: table({
        headers: [r`$x$`, ...xs.map((v) => r`$${v}$`)],
        rows: [[r`$f(x)$`, ...ys.map((v) => r`$${v}$`)]],
        alt: `Tabla con cinco valores de equis y los valores correspondientes de efe de equis.`,
      }),
      answer: ans.num(a),
      seconds: 30,
      hints: [r`$f^{-1}(${k})$ es el valor de $x$ para el cual $f(x) = ${k}$. Busca $${k}$ en la fila de $f(x)$.`],
      solution: [
        step(
          r`$f^{-1}(${k}) = x$ significa que $f(x) = ${k}$. La inversa **intercambia** entradas y salidas.`,
          r`f^{-1}(${k}) = x \iff f(x) = ${k}`,
        ),
        step(
          r`Busca $${k}$ en la fila de $f(x)$: aparece debajo de $x = ${a}$, así que $f(${a}) = ${k}$.`,
          r`f(${a}) = ${k} \;\Rightarrow\; f^{-1}(${k}) = ${a}`,
        ),
      ],
    };
  }

  type K = 'lin' | 'cubo' | 'raiz' | 'recip' | 'mobius';
  const kind: K = level === 2 ? rng.pick<K>(['lin', 'cubo', 'raiz', 'lin']) : rng.pick<K>(['recip', 'mobius', 'mobius']);
  let f: Fn = lin(2, 1);
  let a0 = 1;
  let B = 3;
  let solve: SolutionStep;
  let plantea = '';

  if (kind === 'lin') {
    const a = rng.pick([2, 3, 4, -2, -3, 5]);
    const c = rng.intNZ(-9, 9);
    a0 = rng.intNZ(-6, 7);
    f = lin(a, c);
    B = a * a0 + c;
    solve = step(
      r`Resta $${c}$ y divide entre $${a}$.`,
      r`${fmt.coef(a, 'x')} = ${B - c} \;\Rightarrow\; x = ${a0}`,
      { prompt: r`¿Cuánto vale $${B} ${fmt.signed(-c)}$?`, answer: ans.num(B - c) },
    );
  } else if (kind === 'cubo') {
    const a = rng.pick([1, 2, -1, 3]);
    const c = rng.intNZ(-9, 9);
    a0 = rng.intNZ(-3, 3);
    f = polyFn(Poly.of(a, 0, 0, c));
    B = a * a0 ** 3 + c;
    solve = step(
      r`Aísla la potencia y saca la raíz cúbica.`,
      r`x^{3} = ${(B - c) / a} \;\Rightarrow\; x = ${a0}`,
      { prompt: r`¿Cuánto vale $x^{3}$?`, answer: ans.num((B - c) / a) },
    );
  } else if (kind === 'raiz') {
    const h = rng.intNZ(-6, 6);
    const k = rng.intNZ(-5, 5);
    const rt = rng.int(1, 5);
    a0 = rt * rt - h;
    f = compose(lin(1, k), sqrtAff(1, h));
    B = rt + k;
    solve = step(
      r`Aísla la raíz y eleva al cuadrado ambos lados.`,
      r`\sqrt{${fmt.linear(1, h)}} = ${rt} \;\Rightarrow\; ${fmt.linear(1, h)} = ${rt * rt} \;\Rightarrow\; x = ${a0}`,
      { prompt: r`¿Cuánto vale $${B} ${fmt.signed(-k)}$?`, answer: ans.num(rt) },
    );
  } else if (kind === 'recip') {
    const c = rng.pick([2, 3, 4, 6, -2, -3, -6]);
    const h = rng.intNZ(-4, 4);
    const k = rng.intNZ(-4, 4);
    const dv = rng.pick([1, 2, 3, -1, -2, -3, 6, -6].filter((d) => c % d === 0));
    a0 = h + dv;
    f = compose(lin(1, k), recipAff(c, 1, -h));
    B = c / dv + k;
    const q = B - k;
    solve = step(
      r`Aísla la fracción: ${moveText(k).toLowerCase()}; luego despeja $x$.`,
      r`\frac{${c}}{${fmt.linear(1, -h)}} = ${q} \;\Rightarrow\; ${fmt.linear(1, -h)} = ${Math.abs(q) === 1 ? dv : r`\frac{${c}}{${q}} = ${dv}`} \;\Rightarrow\; x = ${a0}`,
      { prompt: r`¿Cuánto vale $${B} ${fmt.signed(-k)}$?`, answer: ans.num(q) },
    );
  } else {
    // Möbius con valor entero.
    let a = 2;
    let b = 1;
    let c = 1;
    let d = -3;
    for (let i = 0; i < 500; i++) {
      a = rng.pick([1, 2, 3, -1, -2]);
      b = rng.intNZ(-5, 5);
      c = rng.pick([1, 2]);
      d = rng.intNZ(-4, 4);
      if (a * d - b * c === 0) continue;
      const x0 = rng.int(-5, 6);
      const den = c * x0 + d;
      if (den === 0 || (a * x0 + b) % den !== 0) continue;
      const val = (a * x0 + b) / den;
      if (Math.abs(val) > 12 || val === x0 || val === 0) continue;
      a0 = x0;
      B = val;
      break;
    }
    f = mobius(a, b, c, d);
    const coefX = a - B * c;
    plantea = r`${affTex(a, b, 'x')} = ${B}(${affTex(c, d, 'x')})`;
    solve = step(
      r`Multiplica por el denominador, reúne los términos con $x$ en un lado y factoriza.`,
      r`${plantea} \;\Rightarrow\; ${fmt.coef(coefX, 'x')} = ${B * d - b} \;\Rightarrow\; x = ${a0}`,
      { prompt: r`¿Cuánto vale el coeficiente que multiplica a $x$, $${a} - ${fmt.paren(B)}\cdot ${fmt.paren(c)}$?`, answer: ans.num(coefX) },
    );
  }

  return {
    variant: 'evaluar',
    statement: r`La función $f(x) = ${f.tex('x')}$ es uno a uno. Calcula $f^{-1}(${B})$ **sin** hallar la fórmula de $f^{-1}$.`,
    answer: ans.num(a0),
    oracle: { kind: 'roots', lhs: f.ex('x'), rhs: String(B) },
    seconds: level === 2 ? 70 : 120,
    hints: [
      r`$f^{-1}(${B})$ es el número $x$ tal que $f(x) = ${B}$. Plantea esa ecuación y resuélvela.`,
      r`No necesitas la fórmula de la inversa: basta resolver $f(x) = ${B}$.`,
    ],
    solution: [
      step(r`Por definición, $f^{-1}(${B})$ es el valor de $x$ que $f$ envía a $${B}$.`, r`f^{-1}(${B}) = x \iff f(x) = ${B}`),
      step(r`Plantea la ecuación $f(x) = ${B}$.`, r`${f.tex('x')} = ${B}`),
      solve,
      step(
        r`Comprueba: $f(${a0})$ debe dar $${B}$.`,
        r`f(${a0}) = ${f.tex(String(a0))} = ${B}`,
      ),
      step(r`Por lo tanto $f^{-1}(${B}) = ${a0}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: verificar una inversa                                          */
/* -------------------------------------------------------------------------- */

function verificarProblem(rng: Rng, level: Level): Problem {
  // f(x) = (p/q) x + n.
  let p = 2;
  let q = 1;
  let n = 1;
  for (let i = 0; i < 100; i++) {
    p = rng.pick(level === 1 ? [2, 3, 4, 5] : [2, 3, 4, 5, -2, -3, -4]);
    q = level === 3 ? rng.pick([2, 3, 4]) : 1;
    n = rng.intNZ(-6, 6);
    if (gcd(Math.abs(p), q) !== 1) continue;
    if (level === 3 && gcd(Math.abs(n), q) !== 1) continue;
    break;
  }
  const fPoly = Poly.of(Frac.of(p, q), n);
  const fFn: Fn = q === 1 ? lin(p, n) : fracLin(p, n * q, q);
  const fTex = fFn.tex('x');

  /** Candidatas a inversa: g(x) = num / den. La primera es la verdadera. */
  type Cand = { num: Poly; den: number };
  const good: Cand = { num: Poly.of(q, -n * q), den: p };
  const wrongs: Cand[] = [
    { num: Poly.of(q, n * q), den: p }, // signo del término independiente
    { num: Poly.of(q, -n * q), den: -p }, // signo del denominador
  ];
  if (q === 1) wrongs.push({ num: Poly.of(p, -n * q), den: q }); // usa la pendiente de f sin invertirla
  const isGood = rng.bool(0.4);
  const cand = isGood ? good : rng.pick(wrongs);
  const gNorm = normFrac(cand.num, cand.den);
  const A = cand.num.coef(1).toNumber();
  const B = cand.num.coef(0).toNumber();
  const gFn: Fn = {
    tex: () => gNorm.tex,
    ex: (arg) => `(${affEx(A, B, arg)})/(${cand.den})`,
    ev: () => null,
  };
  const gPoly = cand.num.scale(Frac.of(1, cand.den));
  const fg = fPoly.compose(gPoly);
  const gf = gPoly.compose(fPoly);
  const trulyInverse = fg.equals(Poly.x()) && gf.equals(Poly.x());
  if (trulyInverse !== isGood) throw new Error('Candidata mal clasificada en verificar inversa');
  const withBoth = level === 3;

  const parts: [string, SimpleAnswer][] = [[r`$f(g(x)) =$`, ans.expr(fg.toExpr(), { form: 'simplified' })]];
  if (withBoth) parts.push([r`$g(f(x)) =$`, ans.expr(gf.toExpr(), { form: 'simplified' })]);
  parts.push([r`¿$g$ es la inversa de $f$?`, ans.choice([r`Sí, $g$ es la inversa de $f$.`, r`No, porque la composición no da $x$.`, r`No, porque $f$ no es uno a uno.`], isGood ? 0 : 1, { fixedOrder: true })]);
  const oracle: Oracle[] = [{ kind: 'equiv', expr: fFn.ex(gFn.ex('x')), part: 0 }];
  if (withBoth) oracle.push({ kind: 'equiv', expr: gFn.ex(fFn.ex('x')), part: 1 });

  const gInF = fFn.tex(r`\left(${gNorm.tex}\right)`);
  const steps: SolutionStep[] = [
    step(
      r`$f(g(x))$ significa sustituir $g(x)$ en cada $x$ de $f$. Escribe $g(x)$ entre paréntesis.`,
      r`f(g(x)) = ${gInF}`,
    ),
    step(
      r`Simplifica: el factor que multiplica a $g$ se cancela con su denominador y se reducen los términos semejantes.`,
      r`f(g(x)) = ${fg.toLatex()}`,
      { prompt: r`¿Cuánto vale $f(g(x))$?`, answer: ans.expr(fg.toExpr(), { form: 'simplified' }) },
    ),
  ];
  if (withBoth) {
    steps.push(step(r`Ahora el otro orden: sustituye $f(x)$ en $g$ y simplifica.`, r`g(f(x)) = ${gf.toLatex()}`));
  }
  steps.push(
    isGood
      ? step(r`${withBoth ? 'Las dos composiciones dan' : 'La composición da'} $x$, así que $g$ **sí es** la inversa de $f$.`)
      : step(
          r`La composición no da $x$ (dio $${fg.toLatex()}$), así que $g$ **no es** la inversa de $f$. Un error típico es no deshacer bien la suma o la multiplicación al despejar.`,
        ),
  );

  return {
    variant: 'verificar',
    statement: r`Sean $f(x) = ${fTex}$ y $g(x) = ${gNorm.tex}$. Calcula ${withBoth ? r`$f(g(x))$ y $g(f(x))$` : r`$f(g(x))$`} y decide si $g$ es la inversa de $f$.`,
    answer: ans.multi(parts),
    oracle,
    seconds: withBoth ? 180 : 120,
    hints: [
      r`Sustituye $g(x)$ dentro de $f$ y simplifica. Si $g$ es la inversa, el resultado debe ser exactamente $x$.`,
      r`Si el resultado no es $x$, $g$ no es la inversa de $f$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ordenar el procedimiento                                       */
/* -------------------------------------------------------------------------- */

function procedimientoProblem(rng: Rng, level: Level): Problem {
  const c = rng.bool(0.65) || level === 1 ? caseLin(rng, 2) : caseCubo(rng, 2);
  assertInverse(c.f, c.gEx, c.gSamples, c.fSamples);
  const fTex = c.f.tex('x');
  const items = [
    r`Escribe $y = ${fTex}$.`,
    r`Intercambia las variables: $${c.swap}$.`,
    r`Despeja $y$ en términos de $x$: $y = ${c.gTex}$.`,
    r`Escribe el resultado como $f^{-1}(x) = ${c.gTex}$.`,
    r`Comprueba que $f(f^{-1}(x)) = x$ y que $f^{-1}(f(x)) = x$.`,
  ];
  return {
    variant: 'procedimiento',
    statement: r`Para hallar la inversa de $f(x) = ${fTex}$ se siguen estos pasos, que están desordenados. Ordénalos del primero al último.`,
    answer: ans.order(items),
    seconds: 60,
    hints: [
      r`El procedimiento empieza cambiando $f(x)$ por $y$ y termina verificando con la composición.`,
      r`El intercambio de $x$ e $y$ va antes de despejar.`,
    ],
    solution: [
      step(r`Primero escribe la función como una ecuación en $x$ e $y$.`, r`y = ${fTex}`),
      step(
        r`Intercambia $x$ e $y$: así la inversa lleva las salidas de $f$ de vuelta a sus entradas.`,
        c.swap,
        { prompt: r`¿Qué ecuación resulta al intercambiar $x$ e $y$? Escribe el lado derecho de $x = \dots$ (con la variable $y$).`, answer: ans.expr(c.f.ex('y'), { vars: ['y'] }) },
      ),
      step(r`Despeja $y$ en términos de $x$ y escribe el resultado como $f^{-1}(x)$.`, r`f^{-1}(x) = ${c.gTex}`),
      step(r`Por último comprueba con las dos composiciones: ambas deben dar $x$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/inversa',

  lesson: {
    intro: r`La **función inversa** $f^{-1}$ deshace lo que hace $f$: si $f$ lleva $a$ en $b$, entonces $f^{-1}$ lleva $b$ de vuelta a $a$. Solo existe cuando $f$ es uno a uno. Para hallarla se intercambian $x$ e $y$ y se despeja $y$; para comprobarla, se componen: $f(f^{-1}(x)) = x$ y $f^{-1}(f(x)) = x$.`,

    visual: {
      text: r`Con $f(x) = \azul{2x + 1}$, la primera tabla muestra cómo la inversa **intercambia** entradas y salidas: $f$ lleva $1$ en $3$, y $f^{-1}$ lleva $3$ en $1$. En la gráfica, la recta \azul{azul} es $f$ y la recta \verde{verde} es su inversa $f^{-1}(x) = \verde{\tfrac{x - 1}{2}}$. Los puntos \rojo{rojos} son $(1, 3)$ en $f$ y $(3, 1)$ en $f^{-1}$: las coordenadas se intercambian.

Las dos gráficas son **simétricas respecto a la recta punteada $y = x$**: si doblas la hoja por esa recta, una cae sobre la otra.`,
      figures: [
        {
          figure: table({
            headers: [r`$x$`, r`$0$`, r`$1$`, r`$2$`, r`$3$`],
            rows: [
              [r`$f(x) = 2x + 1$`, r`$\azul{1}$`, r`$\azul{3}$`, r`$\azul{5}$`, r`$\azul{7}$`],
              [r`$x$ (entrada de $f^{-1}$)`, r`$\verde{1}$`, r`$\verde{3}$`, r`$\verde{5}$`, r`$\verde{7}$`],
              [r`$f^{-1}(x)$`, r`$\verde{0}$`, r`$\verde{1}$`, r`$\verde{2}$`, r`$\verde{3}$`],
            ],
            alt: `Tabla. La primera fila muestra los valores de efe de equis para equis igual a cero, uno, dos y tres: uno, tres, cinco y siete. Las otras dos filas muestran que la inversa recibe esos valores uno, tres, cinco y siete y devuelve cero, uno, dos y tres.`,
          }),
          caption: r`La inversa recibe las salidas \azul{1, 3, 5, 7} de $f$ y devuelve las entradas \verde{0, 1, 2, 3}.`,
        },
        {
          figure: graph({
            x: [-3, 8],
            y: [-3, 8],
            equalAspect: true,
            fns: [
              { expr: '2x+1', color: 'azul', label: r`f` },
              { expr: '(x-1)/2', color: 'verde', label: r`f^{-1}` },
              { expr: 'x', color: 'gris', dashed: true, label: r`y = x` },
            ],
            points: [
              { x: 1, y: 3, color: 'rojo', label: r`(1, 3)` },
              { x: 3, y: 1, color: 'rojo', label: r`(3, 1)` },
            ],
            alt: `Tres rectas en un plano con ejes de igual escala: la azul, f de equis igual a dos equis más uno; la verde, su inversa, y la punteada gris, y igual a equis. Dos puntos rojos, uno coma tres y tres coma uno, son simétricos respecto a la recta punteada.`,
          }),
          caption: r`\azul{$f$} y \verde{$f^{-1}$} son simétricas respecto a $y = x$; los puntos \rojo{$(1, 3)$ y $(3, 1)$} tienen coordenadas intercambiadas.`,
        },
      ],
    },

    auditory: {
      script:
        'La función inversa es el botón de deshacer. Si efe toma un número y lo transforma, la inversa toma el resultado y te devuelve el número original. ' +
        'Por ejemplo, si efe duplica y suma uno, la inversa resta uno y divide entre dos: deshace los pasos en orden contrario. ' +
        'Para encontrarla hay una receta. Uno: escribe y igual a efe de equis. Dos: intercambia equis y ye. Tres: despeja ye. Esa ye es la inversa. ' +
        'Ahora, una condición importante: solo puedes deshacer una función si no hay dos entradas con la misma salida, es decir, si es uno a uno. ' +
        'Y se comprueba componiendo: si aplicas efe y después la inversa, tienes que regresar a equis. Y al revés también. ' +
        'Una última pista: las gráficas de una función y de su inversa son como un reflejo, y el espejo es la recta ye igual a equis. ' +
        'Cuidado: la inversa no es uno entre efe de equis. El menos uno de arriba no es un exponente.',
      mnemonic: 'Intercambia equis y ye, despeja ye, y comprueba componiendo.',
      selfTalk: 'Explica con tus palabras por qué, para hallar la inversa, intercambiamos equis y ye, y por qué la inversa no es uno entre efe de equis.',
    },

    reading: {
      text: r`**Definición.** Sea $f$ una función uno a uno con dominio $A$ y rango $B$. Su **inversa** $f^{-1}$ es la función con dominio $B$ y rango $A$ tal que
$$f^{-1}(b) = a \iff f(a) = b.$$
Equivalentemente, $f^{-1}(f(x)) = x$ para todo $x$ en $A$ y $f\big(f^{-1}(x)\big) = x$ para todo $x$ en $B$.

**Procedimiento para hallar $f^{-1}$.**

1. Escribe $y = f(x)$.
2. Intercambia $x$ e $y$: $x = f(y)$.
3. Despeja $y$ en términos de $x$.
4. Escribe $f^{-1}(x) = y$ e indica su dominio (el rango de $f$).
5. Verifica con la composición: $f(f^{-1}(x)) = x$ y $f^{-1}(f(x)) = x$.

**Notas.**

- $f^{-1}(x)$ **no** es $\dfrac{1}{f(x)}$: el $-1$ indica la función inversa, no un exponente.
- Solo las funciones uno a uno tienen inversa. Si $f$ no lo es, se restringe el dominio (por ejemplo, $x^2$ con $x \geq 0$).
- Para calcular $f^{-1}(b)$ basta resolver $f(x) = b$; no hace falta hallar toda la fórmula.
- Las gráficas de $f$ y $f^{-1}$ son simétricas respecto a la recta $y = x$.
- Al quitar una raíz cuadrada en el paso 3 se elevan al cuadrado ambos lados: recuerda que la raíz es siempre $\geq 0$, y de ahí sale el dominio de la inversa.`,
      terms: [
        { term: 'Función inversa', def: r`La función $f^{-1}$ que satisface $f^{-1}(f(x)) = x$ y $f(f^{-1}(x)) = x$; existe si $f$ es uno a uno.` },
        { term: 'Composición de verificación', def: r`Comprobar que $f \circ f^{-1}$ y $f^{-1} \circ f$ dan la función identidad $x$.` },
        { term: 'Recta $y = x$', def: r`Eje de simetría entre las gráficas de $f$ y de $f^{-1}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $b$ para cambiar la recta azul $f(x) = ax + b$. La recta verde es su inversa y la punteada es $y = x$. **Predice** antes de mover: si aumentas $a$, ¿la verde se vuelve más empinada o más plana? Luego: 1) elige $a = 2$ y $b = 1$ y comprueba que los puntos rojos $(1, a + b)$ y $(a + b, 1)$ son simétricos respecto a la punteada; 2) busca $a$ y $b$ para los que $f$ y $f^{-1}$ coincidan: ¿hay alguna pareja que no dé $y = x$ con estos deslizadores? Explica por qué; 3) calcula a mano $f^{-1}(5)$ para $a = 2$, $b = 1$ y compáralo con la gráfica.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 3, step: 0.5, value: 2 },
          { name: 'b', label: 'b', min: -3, max: 3, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          fns: [
            { expr: 'a*x+b', color: 'azul', label: r`f` },
            { expr: '(x-b)/a', color: 'verde', label: r`f^{-1}` },
            { expr: 'x', color: 'gris', dashed: true },
          ],
          points: [
            { x: 1, y: 'a+b', color: 'rojo' },
            { x: 'a+b', y: 1, color: 'rojo' },
          ],
          alt: `Una recta azul f de equis igual a a equis más b, su inversa en verde y la recta punteada y igual a equis. Dos puntos rojos con coordenadas intercambiadas son simétricos respecto a la recta punteada.`,
        }),
        readouts: [
          { label: r`$f(1) = a + b$`, expr: 'a+b', decimals: 1 },
          { label: r`$f^{-1}(0) = -b/a$`, expr: '-b/a', decimals: 2 },
        ],
        prompt: r`Los puntos \rojo{rojos} $(1,\ f(1))$ y $(f(1),\ 1)$ están en \azul{$f$} y en \verde{$f^{-1}$}: se reflejan en la recta $y = x$.`,
      },
    },

    formulas: [
      r`f^{-1}(f(x)) = x \quad\text{y}\quad f\big(f^{-1}(x)\big) = x`,
      r`f(a) = b \iff f^{-1}(b) = a`,
      r`f^{-1}(x) \neq \frac{1}{f(x)}`,
    ],

    mistakes: [
      {
        wrong: r`Para $f(x) = 2x + 1$: $f^{-1}(x) = \dfrac{1}{2x + 1}$.`,
        right: r`$f^{-1}(x) = \dfrac{x - 1}{2}$.`,
        why: r`El $-1$ en $f^{-1}$ no es un exponente: no significa «uno entre $f$». La inversa se halla intercambiando $x$ e $y$ y despejando.`,
      },
      {
        wrong: r`Para $f(x) = 3x - 6$: $f^{-1}(x) = \dfrac{x - 6}{3}$.`,
        right: r`$f^{-1}(x) = \dfrac{x + 6}{3}$.`,
        why: r`Al despejar hay que deshacer la resta con una suma. Comprueba siempre con la composición: $f\left(\frac{x-6}{3}\right) = x - 12 \neq x$.`,
      },
      {
        wrong: r`«$f(x) = x^2$ tiene inversa $\sqrt{x}$».`,
        right: r`Solo con el dominio restringido $x \geq 0$: la inversa de $x^2$, $x \geq 0$, es $\sqrt{x}$.`,
        why: r`$x^2$ no es uno a uno en $\mathbb{R}$ ($f(-2) = f(2)$), así que no tiene inversa. Al restringir el dominio a $x \geq 0$ sí la tiene.`,
      },
    ],

    realWorld: r`Convertir grados Celsius a Fahrenheit y de regreso, descifrar un mensaje cifrado o pasar de un precio con impuesto al precio base son aplicaciones de la función inversa.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'evaluar':
        return evaluarProblem(rng, level);
      case 'verificar':
        return verificarProblem(rng, level);
      case 'procedimiento':
        return procedimientoProblem(rng, level);
      default:
        return hallarProblem(rng, level);
    }
  },
});
