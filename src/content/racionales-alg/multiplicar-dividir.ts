/**
 * Expresiones racionales — multiplicar y dividir.
 * Se factoriza, se cancela entre fracciones distintas y se pide numerador y denominador del resultado.
 */
import { defineTopic, r, ans, step, gcd, graph, numberline, table } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Lin,
  type Prod,
  FORMAT_NOTE,
  coloredFactors,
  distinctLins,
  exclTex,
  fractionAnswer,
  fractionOracles,
  fracTex,
  prod,
  prodExpr,
  prodPoly,
  prodTex,
  rootsOf,
} from './_racionales-alg';

const VARIANTS = ['multiplicar', 'dividir', 'expandido', 'dividir-restricciones'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Diseño de un caso                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Producto (A/B)·(U/V). Se cancelan `s` (entre A y V) y `t` (entre U y B);
 * `a`, `b`, `u`, `v` son los factores que sobreviven en A, B, U y V.
 */
interface MulCfg {
  aMax: number;
  bMax: number;
  zero: boolean;
  nS: number[];
  nT: number[];
  sizes: number[];
  maxPer: number;
  ks: number[];
}

interface MulCase {
  s: Lin[];
  t: Lin[];
  a: Lin[];
  b: Lin[];
  u: Lin[];
  v: Lin[];
  A: Prod;
  B: Prod;
  U: Prod;
  V: Prod;
  ord: { A: Lin[]; B: Lin[]; U: Lin[]; V: Lin[] };
}

function cfgFor(level: Level, expanded: boolean): MulCfg {
  if (!expanded) {
    if (level === 1) return { aMax: 1, bMax: 6, zero: false, nS: [1], nT: [0, 1], sizes: [0, 1], maxPer: 2, ks: [1] };
    if (level === 2) return { aMax: 2, bMax: 6, zero: true, nS: [1, 1, 2], nT: [0, 1], sizes: [0, 1, 1, 2], maxPer: 3, ks: [1, 1, 2, 3, 4, 6] };
    return { aMax: 3, bMax: 6, zero: true, nS: [1, 2], nT: [0, 1], sizes: [0, 1, 1, 2], maxPer: 3, ks: [1, 2, 3, 4, 6, -1, -2, -3] };
  }
  if (level === 1) return { aMax: 1, bMax: 5, zero: false, nS: [1], nT: [0, 1], sizes: [0, 1], maxPer: 2, ks: [1] };
  if (level === 2) return { aMax: 1, bMax: 6, zero: true, nS: [1], nT: [0, 1], sizes: [0, 1], maxPer: 2, ks: [1, 1, 2, 3] };
  return { aMax: 2, bMax: 5, zero: true, nS: [1], nT: [0, 1], sizes: [0, 1], maxPer: 2, ks: [1, 2, 3, -1, -2, -3] };
}

function makeCase(rng: Rng, cfg: MulCfg): MulCase {
  let nS = 1;
  let nT = 0;
  let [na, nb, nu, nv] = [1, 1, 1, 0];
  for (let i = 0; i < 400; i++) {
    nS = rng.pick(cfg.nS);
    nT = rng.pick(cfg.nT);
    [na, nb, nu, nv] = [rng.pick(cfg.sizes), rng.pick(cfg.sizes), rng.pick(cfg.sizes), rng.pick(cfg.sizes)];
    const sizeA = nS + na;
    const sizeB = nT + nb;
    const sizeU = nT + nu;
    const sizeV = nS + nv;
    const ok =
      sizeA >= 1 && sizeB >= 1 && sizeU >= 1 && sizeV >= 1 &&
      Math.max(sizeA, sizeB, sizeU, sizeV) <= cfg.maxPer &&
      na + nu >= 1 && nb + nv >= 1 &&
      nS + nT + na + nb + nu + nv <= 6;
    if (ok) break;
    nS = 1;
    nT = 0;
    [na, nb, nu, nv] = [1, 1, 1, 0];
  }
  const all = distinctLins(rng, nS + nT + na + nb + nu + nv, { aMax: cfg.aMax, bMax: cfg.bMax, zero: cfg.zero });
  let i = 0;
  const take = (n: number): Lin[] => {
    const out = all.slice(i, i + n);
    i += n;
    return out;
  };
  const s = take(nS);
  const t = take(nT);
  const a = take(na);
  const b = take(nb);
  const u = take(nu);
  const v = take(nv);
  const k = (): number => rng.pick(cfg.ks);
  const A = prod(k(), [...a, ...s]);
  const B = prod(k(), [...b, ...t]);
  const U = prod(k(), [...u, ...t]);
  const V = prod(k(), [...v, ...s]);
  return {
    s, t, a, b, u, v, A, B, U, V,
    ord: {
      A: rng.shuffle([...a, ...s]),
      B: rng.shuffle([...b, ...t]),
      U: rng.shuffle([...u, ...t]),
      V: rng.shuffle([...v, ...s]),
    },
  };
}

const groups = (c: MulCase) => [
  { lins: c.s, color: 'verde' },
  { lins: c.t, color: 'naranja' },
];

/** Fracción mostrada con factores pintados. */
function paintedFrac(top: Prod, topOrd: Lin[], bot: Prod, botOrd: Lin[], c: MulCase): string {
  return fracTex(coloredFactors(top.k, topOrd, groups(c)), coloredFactors(bot.k, botOrd, groups(c)));
}

/* -------------------------------------------------------------------------- */
/*  Generación                                                                 */
/* -------------------------------------------------------------------------- */

function build(rng: Rng, level: Level, op: 'mul' | 'div', expanded: boolean, restricted: boolean): Problem {
  const c = makeCase(rng, cfgFor(level, expanded));
  const { A, B, U, V } = c;

  // Resultado de (A/B)·(U/V).
  const numP = prodPoly(A).mul(prodPoly(U));
  const denP = prodPoly(B).mul(prodPoly(V));
  const fa = fractionAnswer(numP, denP);
  const sn0 = A.k * U.k;
  const td0 = B.k * V.k;
  const g = gcd(Math.abs(sn0), Math.abs(td0));
  const sgn = td0 < 0 ? -1 : 1;
  const sn = (sn0 / g) * sgn;
  const td = (td0 / g) * sgn;
  const resN = prod(sn, [...c.a, ...c.u]);
  const resD = prod(td, [...c.b, ...c.v]);
  if (!fa.n.equals(prodPoly(resN)) || !fa.d.equals(prodPoly(resD))) throw new Error('multiplicar-dividir: la reducción no coincide con el diseño');

  const show = (p: Prod, ord: Lin[]): string => (expanded ? prodPoly(p).toLatex('x') : coloredFactors(p.k, ord));
  const first = fracTex(show(A, c.ord.A), show(B, c.ord.B));
  const second = op === 'mul' ? fracTex(show(U, c.ord.U), show(V, c.ord.V)) : fracTex(show(V, c.ord.V), show(U, c.ord.U));
  const symbol = op === 'mul' ? r`\cdot` : r`\div`;

  const fx = (p: Prod): string => `(${prodExpr(p)})`;
  const orig = op === 'mul' ? `(${fx(A)}/${fx(B)})*(${fx(U)}/${fx(V)})` : `(${fx(A)}/${fx(B)})/(${fx(V)}/${fx(U)})`;

  const values = rootsOf([...B.fs, ...U.fs, ...V.fs]);

  const steps: SolutionStep[] = [];
  const hasNumeric = [A.k, B.k, U.k, V.k].some((x) => x !== 1);

  // Con polinomios expandidos, lo primero es factorizar (se muestran en el orden del enunciado).
  const fac = (p: Prod, ord: Lin[]): string => coloredFactors(p.k, ord);
  if (expanded) {
    const firstF = fracTex(fac(A, c.ord.A), fac(B, c.ord.B));
    const secondF = op === 'mul' ? fracTex(fac(U, c.ord.U), fac(V, c.ord.V)) : fracTex(fac(V, c.ord.V), fac(U, c.ord.U));
    const biggest = [A, B, U, V].reduce((p, q) => (prodPoly(q).degree > prodPoly(p).degree ? q : p));
    steps.push(
      step(
        r`Factoriza por completo cada numerador y cada denominador (si hay un factor numérico común, sácalo primero).`,
        r`${firstF} ${symbol} ${secondF}`,
        { prompt: r`Factoriza por completo $${prodPoly(biggest).toLatex('x')}$.`, answer: ans.expr(prodExpr(biggest), { form: 'factored' }) },
      ),
    );
  }
  if (restricted) {
    steps.push(
      step(
        r`Antes de operar, halla los valores excluidos. No pueden anular un denominador ($${prodTex(B)}$ ni $${prodTex(U)}$) y, como se divide entre $\frac{${prodTex(V)}}{${prodTex(U)}}$, tampoco puede valer $0$ ese divisor: su numerador $${prodTex(V)}$ no puede ser $0$.`,
        r`${exclTex(values)}`,
        { prompt: r`¿Qué valores de $x$ quedan excluidos? Escribe todos.`, answer: ans.set(values, { label: 'x' }) },
      ),
    );
  }
  if (op === 'div') {
    steps.push(
      step(
        r`Dividir entre una fracción es multiplicar por su **recíproco**: voltea la segunda fracción y cambia $\div$ por $\cdot$.`,
        r`${fracTex(fac(A, c.ord.A), fac(B, c.ord.B))} \cdot ${fracTex(fac(U, c.ord.U), fac(V, c.ord.V))}`,
        { prompt: r`Escribe el recíproco de $${fracTex(fac(V, c.ord.V), fac(U, c.ord.U))}$.`, answer: ans.expr(`(${prodExpr(U)})/(${prodExpr(V)})`, { form: 'algebraic' }) },
      ),
    );
  }
  const cancelTop = (p: Prod, ord: Lin[]): string => coloredFactors(p.k, ord, groups(c));
  const mulForm = `${fracTex(cancelTop(A, c.ord.A), cancelTop(B, c.ord.B))} \\cdot ${fracTex(cancelTop(U, c.ord.U), cancelTop(V, c.ord.V))}`;
  steps.push(
    step(
      r`Busca los factores iguales: uno arriba y otro abajo, **aunque estén en fracciones distintas**, se cancelan.${c.s.length + c.t.length > 0 ? ' Los verdes se cancelan entre sí' + (c.t.length ? ' y los naranjas también' : '') + '.' : ''}`,
      mulForm,
    ),
  );
  steps.push(
    step(
      hasNumeric
        ? r`Multiplica lo que queda (numerador con numerador y denominador con denominador) y reduce los coeficientes numéricos.`
        : r`Multiplica lo que queda: numerador con numerador y denominador con denominador.`,
      fracTex(prodTex(resN), prodTex(resD)),
      { prompt: r`¿Cuál es el numerador del resultado?`, answer: ans.expr(prodExpr(resN), { form: 'algebraic' }) },
    ),
  );
  steps.push(
    step(
      restricted
        ? r`El resultado es válido para ${exclTex(values) ? `$${exclTex(values)}$` : 'todo $x$'}: los valores excluidos se toman de la expresión original.`
        : r`Este es el resultado simplificado: ya no hay factores comunes.`,
      fa.latex,
    ),
  );

  const instruction = restricted
    ? r`Calcula y simplifica $${first} ${symbol} ${second}$ y halla los valores de $x$ que no se permiten en la expresión original. ${FORMAT_NOTE}`
    : r`${op === 'mul' ? 'Multiplica' : 'Divide'} y simplifica $${first} ${symbol} ${second}$. ${FORMAT_NOTE}`;

  const oracles = fractionOracles(orig, fa.nExpr, fa.dExpr);
  const answer = restricted
    ? {
        kind: 'multi' as const,
        parts: [
          ...(fa.answer.kind === 'multi' ? fa.answer.parts : []),
          { label: r`Valores excluidos de $x$:`, answer: ans.set(values) },
        ],
      }
    : fa.answer;
  if (restricted) oracles.push({ kind: 'roots', lhs: `${fx(B)}*${fx(U)}*${fx(V)}`, rhs: '0', part: 2 });

  return {
    variant: restricted ? 'dividir-restricciones' : expanded ? 'expandido' : op === 'mul' ? 'multiplicar' : 'dividir',
    statement: instruction,
    answer,
    answerLatex: restricted ? r`${fa.latex}, \quad ${exclTex(values)}` : fa.latex,
    oracle: oracles,
    seconds: 70 + 25 * (level - 1) + (expanded ? 40 : 0) + (restricted ? 30 : 0),
    hints: [
      op === 'div'
        ? r`Para dividir, multiplica por el recíproco de la segunda fracción.`
        : r`Factoriza todo lo que se pueda y busca factores iguales, uno arriba y otro abajo.`,
      expanded
        ? r`Si un polinomio tiene un factor numérico común, sácalo antes de factorizar el resto.`
        : r`Cancela antes de multiplicar: así los números se mantienen pequeños.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'racionales-alg/multiplicar-dividir',

  lesson: {
    intro: r`Las fracciones algebraicas se multiplican y se dividen igual que las numéricas: $\frac{a}{b} \cdot \frac{c}{d} = \frac{ac}{bd}$ y dividir es multiplicar por el recíproco. La clave es **factorizar primero**: así los factores repetidos, aunque estén en fracciones distintas, se cancelan y el resultado queda simplificado sin esfuerzo.`,

    visual: {
      text: r`Sigue el ejemplo de la tabla: $\frac{x^2 - x - 6}{x^2 + 4x + 3} \cdot \frac{x+1}{x-3}$. Al factorizar, el factor \verde{$(x-3)$} queda arriba en la primera fracción y abajo en la segunda; el factor \naranja{$(x+1)$} queda abajo en la primera y arriba en la segunda. Cada pareja del mismo color se cancela, aunque esté en fracciones distintas, porque al multiplicar todo queda en una sola fracción.

En la recta numérica ves el otro lado de la historia: los valores excluidos. En $\frac{x+3}{x-1} \div \frac{x-2}{x+4}$ se excluyen $x = 1$ y $x = -4$ (denominadores) y también el \rojo{$x = 2$}, porque ahí el divisor vale $0$ y no se puede dividir entre cero.`,
      figures: [
        {
          figure: table({
            headers: ['Paso', 'Expresión'],
            rows: [
              ['Original', r`$\frac{x^2 - x - 6}{x^2 + 4x + 3} \cdot \frac{x+1}{x-3}$`],
              ['Factoriza', r`$\frac{\verde{(x-3)}(x+2)}{\naranja{(x+1)}(x+3)} \cdot \frac{\naranja{(x+1)}}{\verde{(x-3)}}$`],
              ['Cancela parejas', r`$\frac{x+2}{x+3}$`],
              ['Excluidos', r`$x \neq -3,\ x \neq -1,\ x \neq 3$`],
            ],
            alt: 'Tabla con el ejemplo resuelto: la expresión original, su factorización con los factores repetidos en verde y naranja, el resultado después de cancelar y los valores excluidos.',
          }),
          caption: r`Las parejas \verde{verde} y \naranja{naranja} se cancelan; el resultado es $\frac{x+2}{x+3}$.`,
        },
        {
          figure: numberline({
            range: [-6, 5],
            points: [
              { x: -4, label: r`-4`, open: true, color: 'rojo' },
              { x: 1, label: r`1`, open: true, color: 'rojo' },
              { x: 2, label: r`2`, open: true, color: 'rojo' },
            ],
            alt: 'Recta numérica con tres puntos huecos rojos en menos cuatro, uno y dos: los valores excluidos.',
          }),
          caption: r`Excluidos en $\frac{x+3}{x-1} \div \frac{x-2}{x+4}$: $-4$ y $1$ (denominadores) y \rojo{$2$} (el divisor vale $0$).`,
        },
      ],
    },

    auditory: {
      script:
        'Multiplicar fracciones algebraicas es igual que multiplicar fracciones de toda la vida: numerador por numerador, denominador por denominador. Pero hay un truco que ahorra mucho trabajo: no multipliques todavía. Primero factoriza cada numerador y cada denominador. ' +
        'Una vez factorizado, busca parejas: un factor arriba y el mismo factor abajo. Da igual si están en la misma fracción o en fracciones distintas, porque al multiplicar todo se junta en una sola. Cada pareja se cancela. ' +
        'Para dividir, el paso extra es voltear. Dividir entre una fracción es lo mismo que multiplicar por su recíproco. Así que voltea la segunda fracción, y ya tienes una multiplicación. ' +
        'Y ojo con lo prohibido: ningún denominador puede valer cero, y cuando divides, el divisor completo tampoco puede valer cero. ' +
        'Al final, revisa que no queden factores repetidos arriba y abajo.',
      mnemonic: 'Factoriza, voltea la segunda si divides, cancela parejas y multiplica lo que queda.',
      selfTalk: 'Explica con tus palabras por qué un factor del numerador de la primera fracción se puede cancelar con uno del denominador de la segunda.',
    },

    reading: {
      text: r`**Definición.** Para expresiones racionales $\frac{A}{B}$ y $\frac{C}{D}$ (con $B \neq 0$ y $D \neq 0$):

$$\frac{A}{B} \cdot \frac{C}{D} = \frac{A \cdot C}{B \cdot D}, \qquad \frac{A}{B} \div \frac{C}{D} = \frac{A}{B} \cdot \frac{D}{C} \quad (C \neq 0).$$

**Procedimiento.**

1. Si es una división, cambia $\div$ por $\cdot$ y escribe la segunda fracción al revés.
2. Factoriza por completo todos los numeradores y denominadores (primero el factor común numérico).
3. Cancela cada factor que aparezca en un numerador y en un denominador, aunque estén en fracciones distintas.
4. Multiplica lo que queda y reduce los coeficientes numéricos.
5. Comprueba que el numerador y el denominador no tengan factores comunes.

**Notas.**

- Se cancelan **factores**, no términos de una suma.
- Los valores excluidos se determinan con la expresión **original**: los que anulan algún denominador y, en una división, los que anulan el numerador del divisor.
- El resultado simplificado es equivalente a la expresión original solo para los valores no excluidos.`,
      terms: [
        { term: 'Recíproco', def: r`El recíproco de $\frac{C}{D}$ es $\frac{D}{C}$ (con $C \neq 0$).` },
        { term: 'Cancelar', def: r`Dividir entre sí mismo un factor que aparece arriba y abajo; da $1$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica ves el producto $\frac{x-a}{x+2} \cdot \frac{x+2}{x-b}$, que se simplifica a $\frac{x-a}{x-b}$. **Predice** qué pasará, luego mueve $a$ y $b$: 1) pon $a = 3$ y $b = 1$ y localiza la asíntota punteada y el hueco rojo; 2) deja $b$ fijo y mueve $a$: ¿qué se mueve y qué no? 3) busca un valor de $a$ y de $b$ para que la curva sea una recta horizontal. ¿Qué factor se cancela entonces por completo? Al final, anota por qué el hueco queda siempre en $x = -2$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: 3 },
          { name: 'b', label: 'b', min: 0, max: 5, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-6, 6],
          fns: [{ expr: '(x-a)/(x-b)', color: 'azul' }],
          vlines: [{ at: 'b', color: 'morado', dashed: true }],
          points: [{ x: -2, y: '(-2-a)/(-2-b)', color: 'rojo', open: true }],
          alt: 'Gráfica azul de equis menos a entre equis menos b, con una asíntota vertical punteada morada en equis igual a b y un punto hueco rojo en equis igual a menos dos.',
        }),
        readouts: [
          { label: r`Altura del hueco en $x = -2$`, expr: '(-2-a)/(-2-b)', decimals: 2 },
          { label: r`Valor de $a - b$`, expr: 'a-b', decimals: 0 },
        ],
        prompt: r`La curva \azul{azul} es el producto ya simplificado. La recta \morado{morada} marca $x = b$. El hueco \rojo{rojo} está en $x = -2$: ahí se canceló el factor $(x+2)$.`,
      },
    },

    formulas: [
      r`\frac{A}{B} \cdot \frac{C}{D} = \frac{A \cdot C}{B \cdot D}`,
      r`\frac{A}{B} \div \frac{C}{D} = \frac{A}{B} \cdot \frac{D}{C}, \quad C \neq 0`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{a}{b} \div \frac{c}{d} = \frac{b}{a} \cdot \frac{c}{d}$`,
        right: r`$\frac{a}{b} \div \frac{c}{d} = \frac{a}{b} \cdot \frac{d}{c}$`,
        why: r`Solo se voltea la segunda fracción (el divisor). La primera se queda igual.`,
      },
      {
        wrong: r`$\frac{x + 2}{x} \cdot \frac{3}{x + 5} = \frac{2 \cdot 3}{5}$`,
        right: r`$\frac{x + 2}{x} \cdot \frac{3}{x + 5} = \frac{3(x + 2)}{x(x + 5)}$`,
        why: r`Se cancelaron sumandos ($x$) y no factores. Solo se cancela lo que está multiplicando: factoriza y compara factores completos.`,
      },
      {
        wrong: r`$\frac{x}{x+1} \div \frac{x-2}{x+3}$: «excluidos $x \neq -1$ y $x \neq -3$»`,
        right: r`Excluidos: $x \neq -1,\ x \neq -3$ y también $x \neq 2$.`,
        why: r`Si $x = 2$, el divisor $\frac{x-2}{x+3}$ vale $0$ y no se puede dividir entre $0$. En una división, el numerador del divisor también se excluye.`,
      },
    ],

    realWorld: r`Al combinar fórmulas físicas (por ejemplo, rapidez = distancia / tiempo) con otras razones, aparecen productos y cocientes de fracciones algebraicas que conviene simplificar antes de sustituir valores.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['multiplicar', 'dividir'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'dividir':
        return build(rng, level, 'div', false, false);
      case 'expandido':
        return build(rng, level, rng.bool() ? 'mul' : 'div', true, false);
      case 'dividir-restricciones':
        return build(rng, level, 'div', rng.bool(0.4), true);
      default:
        return build(rng, level, 'mul', false, false);
    }
  },
});
