/**
 * Expresiones racionales — valores excluidos y simplificación.
 * Se pide siempre numerador y denominador por separado: así copiar el enunciado nunca es una respuesta válida.
 */
import { defineTopic, r, ans, step, fmt, graph, numberline, table, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Lin,
  type Prod,
  FORMAT_NOTE,
  distinctLins,
  exclTex,
  fractionAnswer,
  fractionOracles,
  fracTex,
  isX,
  linExpr,
  linRoot,
  linTex,
  prod,
  prodExpr,
  prodPoly,
  prodTex,
  rootsOf,
  sameLin,
} from './_racionales-alg';

const VARIANTS = ['valores-excluidos', 'simplificar-factorizada', 'simplificar-expandida', 'simplificar-restricciones'] as const;
type Variant = (typeof VARIANTS)[number];

/** Factores en el orden dado; los de `common` van en verde. */
function colored(k: number, order: Lin[], common: Lin[]): string {
  if (order.length === 0) return `${k}`;
  const parts = order.map((f) => {
    const t = isX(f) ? 'x' : `(${linTex(f)})`;
    return common.some((g) => sameLin(g, f)) ? r`\verde{${t}}` : t;
  });
  if (order.length === 1 && k === 1) {
    const f = order[0];
    const t = linTex(f);
    return common.some((g) => sameLin(g, f)) ? r`\verde{${t}}` : t;
  }
  const lead = k === 1 ? '' : k === -1 ? '-' : `${k}`;
  return lead + parts.join('');
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: valores excluidos                                              */
/* -------------------------------------------------------------------------- */

function excluded(rng: Rng, level: Level): Problem {
  let num: Poly = Poly.of(1, 2);
  let den: Prod = prod(1, [{ a: 1, b: -3 }]);
  let shownDen = '';
  let numShared: Lin | null = null;
  let noReal = false;
  let givenFactored = false;

  if (level === 1) {
    const numPick = rng.bool(0.5);
    if (rng.bool(0.4)) {
      const [f] = distinctLins(rng, 1, { aMax: 3, bMax: 8 });
      den = prod(1, [f]);
      shownDen = linTex(f);
    } else {
      const fs = distinctLins(rng, 2, { aMax: 1, bMax: 7 });
      den = prod(1, fs);
      shownDen = prodTex(den);
      givenFactored = true;
    }
    if (numPick) num = Poly.constant(rng.int(1, 9));
    else {
      const [g] = distinctLins(rng, 1, { aMax: 1, bMax: 7, zero: true }, den.fs);
      num = Poly.of(g.a, g.b);
    }
  } else if (level === 2) {
    const kind = rng.pick(['cuadratica', 'cuadratica', 'con-x', 'diferencia']);
    if (kind === 'cuadratica') den = prod(1, distinctLins(rng, 2, { aMax: 1, bMax: 8 }));
    else if (kind === 'con-x') {
      const [f] = distinctLins(rng, 1, { aMax: 1, bMax: 8 });
      den = prod(1, [{ a: 1, b: 0 }, f]);
    } else {
      const c = rng.int(2, 9);
      den = prod(1, [{ a: 1, b: c }, { a: 1, b: -c }]);
    }
    shownDen = prodPoly(den).toLatex('x');
    if (rng.bool(0.4)) num = Poly.constant(rng.int(1, 9));
    else {
      const [g] = distinctLins(rng, 1, { aMax: 1, bMax: 7, zero: true }, den.fs);
      num = Poly.of(g.a, g.b);
    }
  } else {
    const kind = rng.pick(['no-lineal', 'no-lineal', 'cubica', 'sin-real', 'con-constante']);
    if (kind === 'no-lineal') den = prod(1, distinctLins(rng, 2, { aMax: 3, bMax: 6 }));
    else if (kind === 'cubica') {
      // Cúbica con factor x (se saca como factor común) y dos factores lineales más.
      den = prod(1, [{ a: 1, b: 0 }, ...distinctLins(rng, 2, { aMax: 1, bMax: 5 })]);
    }
    else if (kind === 'con-constante') den = prod(rng.pick([2, 3, 4, 5]), distinctLins(rng, 2, { aMax: 1, bMax: 7 }));
    else {
      noReal = true;
      den = prod(1, [], Poly.of(1, 0, rng.int(1, 9)));
    }
    shownDen = prodPoly(den).toLatex('x');
    if (!noReal && rng.bool(0.45)) {
      // El numerador comparte un factor con el denominador: tras cancelar, ese valor sigue excluido.
      numShared = rng.pick(den.fs);
      const other = rng.bool(0.5) ? distinctLins(rng, 1, { aMax: 2, bMax: 6 }, den.fs) : [];
      num = prodPoly(prod(rng.pick([1, 1, 2, 3]), [numShared, ...other]));
    } else if (rng.bool(0.5)) num = Poly.constant(rng.int(1, 9));
    else {
      const [g] = distinctLins(rng, 1, { aMax: 2, bMax: 6, zero: true }, den.fs);
      num = Poly.of(g.a, g.b);
    }
  }

  const denPoly = prodPoly(den);
  const values = noReal ? [] : rootsOf(den.fs);
  const numTexS = num.toLatex('x');
  const expr = `(${num.toExpr('x')})/(${prodExpr(den)})`;
  const whole = fracTex(numTexS, shownDen);
  const needsFactoring = !givenFactored && den.fs.length >= 2;

  const steps: SolutionStep[] = [];
  steps.push(
    step(
      r`Una fracción no está definida cuando su denominador vale $0$. Por eso iguala a cero el denominador de la expresión.`,
      noReal ? r`${denPoly.toLatex('x')} = 0` : r`${prodPoly(den).toLatex('x')} = 0`,
    ),
  );
  if (noReal) {
    steps.push(
      step(
        r`Despeja: un cuadrado nunca es negativo, así que $x^{2} = ${-denPoly.coef(0).toNumber()}$ no tiene solución real.`,
        r`x^{2} + ${denPoly.coef(0).toNumber()} \geq ${denPoly.coef(0).toNumber()} > 0`,
        { prompt: r`¿Cuál es el menor valor que puede tomar $${denPoly.toLatex('x')}$?`, answer: ans.num(denPoly.coef(0).toNumber()) },
      ),
      step(r`El denominador nunca vale cero, así que la expresión está definida para todo número real: no hay valores excluidos.`),
    );
  } else {
    if (needsFactoring) {
      steps.push(
        step(
          r`Factoriza el denominador para poder igualar cada factor a cero.`,
          r`${denPoly.toLatex('x')} = ${prodTex(den)}`,
          { prompt: r`Factoriza por completo $${denPoly.toLatex('x')}$.`, answer: ans.expr(prodExpr(den), { form: 'factored' }) },
        ),
      );
    }
    const facs = den.fs
      .filter((f, i) => den.fs.findIndex((g) => sameLin(g, f)) === i)
      .sort((f, g) => linRoot(f).cmp(linRoot(g)));
    const lines = facs
      .map((f) => (isX(f) ? r`x = 0` : r`${linTex(f)} = 0 \;\Rightarrow\; x = ${fmt.num(linRoot(f))}`))
      .join(r` \qquad `);
    const single = facs.length === 1;
    steps.push(
      step(
        single
          ? r`Iguala el factor a cero y despeja $x$.`
          : r`Un producto vale $0$ solo si algún factor vale $0$: iguala cada factor a cero y despeja $x$.`,
        lines,
        needsFactoring
          ? undefined
          : single
            ? { prompt: r`¿Qué valor de $x$ anula el denominador?`, answer: ans.frac(linRoot(facs[0])) }
            : { prompt: r`¿Qué valores de $x$ anulan el denominador? Escribe todos.`, answer: ans.set(values, { label: 'x' }) },
      ),
    );
    steps.push(
      step(
        r`Esos valores hacen cero el denominador, así que quedan excluidos.${numShared ? r` Aunque el factor $${linTex(numShared)}$ también está en el numerador y podría cancelarse, el valor $x = ${fmt.num(linRoot(numShared))}$ sigue excluido: la expresión original nunca estuvo definida ahí.` : ''}`,
        r`${exclTex(values)}`,
      ),
    );
  }

  return {
    variant: 'valores-excluidos',
    statement: r`¿Para qué valores de $x$ **no** está definida la expresión $${whole}$? Escribe todos; si no hay ninguno, elige «No tiene solución».`,
    answer: noReal ? ans.noSolution({ label: 'x' }) : ans.set(values, { label: 'x' }),
    oracle: { kind: 'roots', lhs: prodExpr(den), rhs: '0' },
    seconds: level === 1 ? 45 : level === 2 ? 70 : 100,
    hints: noReal
      ? [r`Iguala el denominador a cero e intenta despejar $x$. ¿Puede un cuadrado ser negativo?`]
      : [
          r`Los valores excluidos son los que hacen $0$ el **denominador**, no el numerador.`,
          needsFactoring
            ? r`Factoriza el denominador, iguala cada factor a $0$ y despeja.`
            : r`Iguala a $0$ cada factor del denominador y despeja $x$.`,
        ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes de simplificación                                                */
/* -------------------------------------------------------------------------- */

interface SimpCfg {
  aMax: number;
  bMax: number;
  zero: boolean;
  g: number[];
  p: number[];
  q: number[];
  maxDeg: number;
  consts: 'none' | 'content' | 'full';
  expanded?: boolean;
}

interface SimpCase {
  G: Lin[];
  P: Lin[];
  Q: Lin[];
  m: number;
  sn: number;
  td: number;
  N: Prod;
  D: Prod;
}

const PAIRS: [number, number][] = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
  [1, 4],
  [3, 4],
  [4, 3],
];

function cfgFor(level: Level, style: 'factorizada' | 'expandida'): SimpCfg {
  if (style === 'factorizada') {
    if (level === 1) return { aMax: 1, bMax: 6, zero: false, g: [1], p: [1], q: [1], maxDeg: 3, consts: 'none' };
    if (level === 2) return { aMax: 2, bMax: 7, zero: true, g: [1, 1, 2], p: [1, 2], q: [1, 2], maxDeg: 4, consts: 'content' };
    return { aMax: 3, bMax: 6, zero: true, g: [1, 2], p: [1, 2], q: [1, 2], maxDeg: 4, consts: 'full' };
  }
  if (level === 1) return { aMax: 1, bMax: 5, zero: false, g: [1], p: [1], q: [1], maxDeg: 2, consts: 'none', expanded: true };
  if (level === 2) return { aMax: 1, bMax: 6, zero: true, g: [1], p: [1, 1, 2], q: [1, 1, 2], maxDeg: 3, consts: 'content', expanded: true };
  return { aMax: 2, bMax: 5, zero: true, g: [1, 1, 2], p: [1, 1, 2], q: [1, 1, 2], maxDeg: 3, consts: 'full', expanded: true };
}

function makeCase(rng: Rng, cfg: SimpCfg): SimpCase {
  let g = 1;
  let p = 1;
  let q = 1;
  for (let i = 0; i < 100; i++) {
    g = rng.pick(cfg.g);
    p = rng.pick(cfg.p);
    q = rng.pick(cfg.q);
    if (g + p <= cfg.maxDeg && g + q <= cfg.maxDeg) break;
    g = 1;
    p = 1;
    q = 1;
  }
  // Si algún polinomio expandido sería cúbico, debe tener el factor x (se saca como factor común).
  const cubic = cfg.expanded && (g + p === 3 || g + q === 3);
  const X: Lin = { a: 1, b: 0 };
  const rest = distinctLins(rng, g + p + q - (cubic ? 1 : 0), { aMax: cfg.aMax, bMax: cfg.bMax, zero: cfg.zero }, cubic ? [X] : []);
  const all = cubic ? [X, ...rest] : rest;
  const G = all.slice(0, g);
  const P = all.slice(g, g + p);
  const Q = all.slice(g + p);
  let m = 1;
  let sn = 1;
  let td = 1;
  if (cfg.consts !== 'none') m = rng.pick([1, 2, 2, 3, 4]);
  if (cfg.consts === 'full') {
    if (rng.bool(0.75)) [sn, td] = rng.pick(PAIRS);
    if (rng.bool(0.35)) sn = -sn;
    if (sn === 1 && td === 1 && m === 1) m = rng.pick([2, 3]);
  }
  return { G, P, Q, m, sn, td, N: prod(m * sn, [...G, ...P]), D: prod(m * td, [...G, ...Q]) };
}

/** Pasos comunes de la solución de una simplificación; `ordN`/`ordD` son los órdenes de los factores mostrados. */
function simplifySteps(rng: Rng, c: SimpCase, style: 'factorizada' | 'expandida', withExcluded: boolean): SolutionStep[] {
  const steps: SolutionStep[] = [];
  const nPoly = prodPoly(c.N);
  const dPoly = prodPoly(c.D);
  const ordN = rng.shuffle([...c.G, ...c.P]);
  const ordD = rng.shuffle([...c.G, ...c.Q]);
  const hasNumeric = c.m !== 1 || c.sn !== 1 || c.td !== 1;
  const values = rootsOf([...c.G, ...c.Q]);
  const reducedN = prod(c.sn, c.P);
  const reducedD = prod(c.td, c.Q);

  if (style === 'expandida') {
    steps.push(
      step(
        r`Factoriza el numerador por completo. Si hay un factor numérico común, sácalo primero.`,
        r`${nPoly.toLatex('x')} = ${prodTex(c.N)}`,
        { prompt: r`Factoriza por completo $${nPoly.toLatex('x')}$.`, answer: ans.expr(prodExpr(c.N), { form: 'factored' }) },
      ),
      step(
        r`Haz lo mismo con el denominador.`,
        r`${dPoly.toLatex('x')} = ${prodTex(c.D)}`,
        { prompt: r`Factoriza por completo $${dPoly.toLatex('x')}$.`, answer: ans.expr(prodExpr(c.D), { form: 'factored' }) },
      ),
    );
  }

  const gTex = c.G.map((f) => (isX(f) ? 'x' : `(${linTex(f)})`)).join(r`\text{ y }`);
  steps.push(
    step(
      style === 'expandida'
        ? r`Ahora localiza los factores que se repiten arriba y abajo (en verde): ${c.G.length === 1 ? 'es' : 'son'} $${gTex}$.`
        : r`Localiza los factores que se repiten arriba y abajo (en verde): ${c.G.length === 1 ? 'es' : 'son'} $${gTex}$. Solo se pueden cancelar **factores**, no términos sueltos.`,
      fracTex(colored(c.N.k, ordN, c.G), colored(c.D.k, ordD, c.G)),
    ),
  );

  if (withExcluded) {
    steps.push(
      step(
        r`Antes de cancelar, anota los valores excluidos: salen de los factores del denominador **original**, incluido el que vas a cancelar.`,
        r`${exclTex(values)}`,
        { prompt: r`¿Qué valores de $x$ anulan el denominador original? Escribe todos.`, answer: ans.set(values, { label: 'x' }) },
      ),
    );
  }

  steps.push(
    step(
      hasNumeric
        ? r`Cancela los factores comunes (cada uno dividido entre sí mismo da $1$) y reduce también los coeficientes numéricos.`
        : r`Cancela los factores comunes: cada uno dividido entre sí mismo da $1$.`,
      fracTex(prodTex(reducedN), prodTex(reducedD)),
      c.P.length + c.Q.length >= 3 || hasNumeric
        ? { prompt: r`¿Cuál es el numerador después de cancelar?`, answer: ans.expr(prodExpr(reducedN), { form: 'algebraic' }) }
        : undefined,
    ),
  );
  steps.push(
    step(
      withExcluded
        ? r`El resultado es la expresión simplificada, válida para ${exclTex(values) ? `$${exclTex(values)}$` : ''}.`
        : r`Esta es la expresión simplificada${c.G.length ? r` (equivale a la original para $${exclTex(values)}$)` : ''}.`,
      fracTex(prodTex(reducedN), prodTex(reducedD)),
    ),
  );
  return steps;
}

function showExpr(c: SimpCase, order: { n: Lin[]; d: Lin[] }, style: 'factorizada' | 'expandida'): string {
  if (style === 'factorizada') return fracTex(colored(c.N.k, order.n, []), colored(c.D.k, order.d, []));
  return fracTex(prodPoly(c.N).toLatex('x'), prodPoly(c.D).toLatex('x'));
}

function simplify(rng: Rng, level: Level, style: 'factorizada' | 'expandida'): Problem {
  const c = makeCase(rng, cfgFor(level, style));
  const ord = { n: rng.shuffle([...c.G, ...c.P]), d: rng.shuffle([...c.G, ...c.Q]) };
  const fa = fractionAnswer(prodPoly(c.N), prodPoly(c.D));
  if (!fa.n.equals(prodPoly(prod(c.sn, c.P))) || !fa.d.equals(prodPoly(prod(c.td, c.Q)))) throw new Error('dominio-simplificar: la reducción no coincide con el diseño');
  const orig = `(${prodExpr(c.N)})/(${prodExpr(c.D)})`;

  return {
    variant: style === 'factorizada' ? 'simplificar-factorizada' : 'simplificar-expandida',
    statement: r`Simplifica $${showExpr(c, ord, style)}$. ${FORMAT_NOTE}`,
    answer: fa.answer,
    answerLatex: fa.latex,
    oracle: fractionOracles(orig, fa.nExpr, fa.dExpr),
    seconds: (style === 'factorizada' ? 50 : 90) + 25 * (level - 1),
    hints:
      style === 'factorizada'
        ? [
            r`Busca los factores que aparecen **iguales** en el numerador y en el denominador.`,
            c.m !== 1 || c.sn !== 1 || c.td !== 1
              ? r`También se simplifican los números: divide los coeficientes entre su máximo común divisor.`
              : r`Cada factor repetido arriba y abajo se cancela; lo que queda es la respuesta.`,
          ]
        : [
            r`Factoriza primero el numerador y el denominador (empieza por el factor común numérico, si lo hay).`,
            r`Cuando todo esté factorizado, cancela los factores iguales de arriba y de abajo.`,
          ],
    solution: simplifySteps(rng, c, style, false),
  };
}

function withRestrictions(rng: Rng, level: Level): Problem {
  const style = rng.bool(0.5) ? 'factorizada' : 'expandida';
  const c = makeCase(rng, cfgFor(level, style));
  const ord = { n: rng.shuffle([...c.G, ...c.P]), d: rng.shuffle([...c.G, ...c.Q]) };
  const fa = fractionAnswer(prodPoly(c.N), prodPoly(c.D));
  if (!fa.n.equals(prodPoly(prod(c.sn, c.P))) || !fa.d.equals(prodPoly(prod(c.td, c.Q)))) throw new Error('dominio-simplificar: la reducción no coincide con el diseño');
  const values = rootsOf([...c.G, ...c.Q]);
  const orig = `(${prodExpr(c.N)})/(${prodExpr(c.D)})`;

  return {
    variant: 'simplificar-restricciones',
    statement: r`Simplifica $${showExpr(c, ord, style)}$ y halla los valores de $x$ que están excluidos en la expresión **original**. ${FORMAT_NOTE}`,
    answer: {
      kind: 'multi',
      parts: [
        ...(fa.answer.kind === 'multi' ? fa.answer.parts : []),
        { label: r`Valores excluidos de $x$:`, answer: ans.set(values) },
      ],
    },
    answerLatex: r`${fa.latex}, \quad ${exclTex(values)}`,
    oracle: [...fractionOracles(orig, fa.nExpr, fa.dExpr), { kind: 'roots', lhs: prodExpr(c.D), rhs: '0', part: 2 }],
    seconds: 110 + 25 * (level - 1),
    hints: [
      r`Los valores excluidos se buscan en el denominador **antes** de cancelar nada: aunque un factor se cancele, su valor sigue prohibido.`,
      r`Para simplificar, factoriza, cancela los factores comunes y reduce los coeficientes numéricos.`,
    ],
    solution: simplifySteps(rng, c, style, true),
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'racionales-alg/dominio-simplificar',

  lesson: {
    intro: r`Una **expresión racional** es un cociente de dos polinomios, como $\frac{x^2 - x - 6}{x^2 - 9}$. Como no se puede dividir entre cero, ciertos valores de $x$ quedan **excluidos**: los que hacen cero el denominador. Simplificarla es factorizar numerador y denominador y cancelar los **factores** que se repiten, igual que $\frac{6}{10} = \frac{2 \cdot 3}{2 \cdot 5} = \frac{3}{5}$.`,

    visual: {
      text: r`Factoriza la expresión: $\frac{x^2 - x - 6}{x^2 - 9} = \frac{(x+2)\verde{(x-3)}}{\verde{(x-3)}(x+3)}$. El factor \verde{$(x-3)$} se repite arriba y abajo, así que se cancela y queda $\frac{x+2}{x+3}$.

La curva \azul{azul} es la gráfica de $\frac{x+2}{x+3}$. Fíjate en lo que marca el color \rojo{rojo}: la recta punteada en $x=-3$ es un valor excluido (el denominador vale $0$ y la gráfica no llega a cruzarla) y el punto hueco en $x = 3$ es el valor excluido del factor que cancelaste: la expresión original no existe ahí, aunque la simplificada sí daría $\frac{5}{6}$.

En la recta numérica de abajo se ven juntos los dos valores prohibidos, $-3$ y $3$.`,
      figures: [
        {
          figure: graph({
            x: [-8, 8],
            y: [-6, 6],
            fns: [{ expr: '(x+2)/(x+3)', color: 'azul' }],
            vlines: [{ at: -3, color: 'rojo', dashed: true, label: r`x = -3` }],
            points: [{ x: 3, y: '5/6', color: 'rojo', open: true, label: r`\left(3, \tfrac{5}{6}\right)` }],
            alt: 'Gráfica azul de la función equis más dos entre equis más tres, con una recta vertical punteada roja en equis igual a menos tres y un punto hueco rojo en equis igual a tres, altura cinco sextos.',
          }),
          caption: r`La expresión original y $\frac{x+2}{x+3}$ coinciden en todas partes salvo en el \rojo{hueco} de $x = 3$; en $x=-3$ ninguna está definida.`,
        },
        {
          figure: numberline({
            range: [-6, 6],
            points: [
              { x: -3, label: r`-3`, open: true, color: 'rojo' },
              { x: 3, label: r`3`, open: true, color: 'rojo' },
            ],
            alt: 'Recta numérica de menos seis a seis con dos puntos huecos rojos en menos tres y en tres.',
          }),
          caption: r`Valores excluidos de $\frac{x^2 - x - 6}{x^2 - 9}$: los que anulan $x^2 - 9 = (x-3)(x+3)$.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$\frac{x^2 - x - 6}{x^2 - 9}$`, r`$\frac{x+2}{x+3}$`],
            rows: [
              ['$0$', r`$\frac{2}{3}$`, r`$\frac{2}{3}$`],
              ['$1$', r`$\frac{3}{4}$`, r`$\frac{3}{4}$`],
              ['$2$', r`$\frac{4}{5}$`, r`$\frac{4}{5}$`],
              ['$3$', 'no definida', r`$\frac{5}{6}$`],
              ['$4$', r`$\frac{6}{7}$`, r`$\frac{6}{7}$`],
            ],
            alt: 'Tabla que compara los valores de la expresión original y de la simplificada: son iguales para equis igual a cero, uno, dos y cuatro, pero en equis igual a tres la original no está definida.',
          }),
          caption: r`Las dos expresiones dan lo mismo mientras $x \neq 3$ y $x \neq -3$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una expresión racional es una fracción cuyo numerador y cuyo denominador son polinomios. Y como en cualquier fracción, hay una regla de oro: el denominador nunca puede valer cero. ' +
        'Por eso, lo primero es buscar los valores de equis que vuelven cero al denominador. Esos valores quedan prohibidos. Para encontrarlos, factoriza el denominador, iguala cada factor a cero y despeja. ' +
        'Después viene simplificar. Factoriza el numerador y el denominador, y busca factores idénticos arriba y abajo. Cada factor repetido se puede tachar, porque un factor entre sí mismo es igual a uno. ' +
        'Pero ten cuidado: se tachan factores, nunca sumandos. Equis más tres entre equis más cinco no se simplifica, porque el tres y el cinco no multiplican, solo suman. ' +
        'Y un detalle final: aunque tachaste un factor, el valor que lo anulaba sigue prohibido, porque la expresión original nunca estuvo definida ahí.',
      mnemonic: 'Factoriza, tacha solo factores, y recuerda lo prohibido.',
      selfTalk: '¿Por qué puedes tachar un factor pero no un sumando? Explícalo con tus palabras y con un ejemplo.',
    },

    reading: {
      text: r`**Definición.** Una *expresión racional* es un cociente $\frac{P(x)}{Q(x)}$ de dos polinomios, con $Q$ distinto del polinomio cero. Está definida para todo número real $x$ salvo los **valores excluidos**, que son las soluciones de $Q(x) = 0$.

**Propiedad fundamental.** Si $C \neq 0$, entonces
$$\frac{A \cdot C}{B \cdot C} = \frac{A}{B}.$$
Se pueden cancelar **factores** comunes, no términos de una suma.

**Procedimiento para hallar los valores excluidos.**

1. Iguala a cero el denominador original.
2. Factoriza e iguala cada factor a cero.
3. Resuelve cada ecuación; las soluciones son los valores excluidos.

**Procedimiento para simplificar.**

1. Factoriza por completo numerador y denominador (empieza por el factor común numérico).
2. Cancela los factores que aparecen en ambos, y reduce los coeficientes numéricos.
3. Escribe el resultado e indica los valores excluidos si el problema lo pide.

**Notas.**

- Los valores excluidos se determinan con el denominador **original**: un factor cancelado sigue excluido.
- Si $Q(x) = x^2 + 4$, no hay valores excluidos: $x^2 + 4 \geq 4 > 0$ para todo $x$.
- Una expresión simplificada es equivalente a la original solo en los valores no excluidos.`,
      terms: [
        { term: 'Expresión racional', def: r`Cociente de dos polinomios, $\frac{P(x)}{Q(x)}$.` },
        { term: 'Valor excluido', def: r`Valor de $x$ que hace cero el denominador; la expresión no está definida ahí.` },
        { term: 'Factor común', def: r`Factor que aparece en el numerador y en el denominador y se puede cancelar.` },
      ],
    },

    kinesthetic: {
      activity: r`Con el deslizador $a$ mueves el factor $(x - a)$ que se repite en $\frac{(x-a)(x+2)}{(x-a)(x-3)}$. **Predice** primero: ¿la gráfica cambiará al mover $a$? Luego recórrelo de $-4$ a $2$ y observa la curva azul, el hueco rojo y las lecturas. Anota qué se mueve y qué no. Después responde: ¿qué valores quedan excluidos para $a = 1$? ¿Y para $a = -2$ (donde el hueco queda sobre el eje)?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -4, max: 2, step: 1, value: 1 }],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          fns: [{ expr: '(x+2)/(x-3)', color: 'azul' }],
          vlines: [{ at: 3, color: 'morado', dashed: true }],
          points: [{ x: 'a', y: '(a+2)/(a-3)', color: 'rojo', open: true }],
          alt: 'Gráfica azul de equis más dos entre equis menos tres con una asíntota vertical punteada en equis igual a tres y un punto hueco rojo que se mueve según el deslizador.',
        }),
        readouts: [
          { label: r`Valor excluido que sale del factor cancelado ($x = a$)`, expr: 'a', decimals: 0 },
          { label: r`Altura del hueco, $\frac{a+2}{a-3}$`, expr: '(a+2)/(a-3)', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} es la expresión simplificada y no cambia. El hueco \rojo{rojo} se mueve con $a$: marca el valor excluido del factor que cancelaste. La recta \morado{morada} en $x = 3$ es el otro valor excluido.`,
      },
    },

    formulas: [
      r`\frac{A \cdot C}{B \cdot C} = \frac{A}{B}, \quad C \neq 0`,
      r`\text{Valores excluidos: } Q(x) = 0`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{x + 3}{x + 5} = \frac{3}{5}$`,
        right: r`$\frac{x + 3}{x + 5}$ ya está simplificada.`,
        why: r`Solo se cancelan **factores** (cosas que se multiplican). Aquí $x$ es un sumando, no un factor: no se puede tachar. Si dudas, sustituye $x = 1$: $\frac{4}{6} \neq \frac{3}{5}$.`,
      },
      {
        wrong: r`$\frac{x^2 - 9}{x - 3} = x + 3$ (sin más)`,
        right: r`$\frac{x^2 - 9}{x - 3} = x + 3, \quad x \neq 3$`,
        why: r`El factor $(x - 3)$ que cancelaste sigue siendo un valor excluido: la expresión original no está definida en $x = 3$.`,
      },
      {
        wrong: r`Para $\frac{x + 2}{x - 4}$: «$x \neq -2$»`,
        right: r`$x \neq 4$`,
        why: r`Los valores excluidos salen del **denominador**, no del numerador: $x - 4 = 0$ da $x = 4$.`,
      },
    ],

    realWorld: r`El costo promedio por pieza, $\frac{C(x)}{x}$, y las fórmulas de rapidez como distancia entre tiempo son expresiones racionales: simplificarlas muestra su comportamiento y los valores donde dejan de tener sentido.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['valores-excluidos', 'simplificar-factorizada', 'simplificar-expandida'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'valores-excluidos':
        return excluded(rng, level);
      case 'simplificar-expandida':
        return simplify(rng, level, 'expandida');
      case 'simplificar-restricciones':
        return withRestrictions(rng, level);
      default:
        return simplify(rng, level, 'factorizada');
    }
  },
});
