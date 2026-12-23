/**
 * Suma y resta de polinomios: grado, coeficiente principal y reducción de términos semejantes.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { joinSigned, par, randPoly, shuffledTex } from './_polinomios-a';

const VARIANTS = ['grado-coef', 'suma', 'resta', 'combinada'] as const;
type Variant = (typeof VARIANTS)[number];

/** Cuerpo LaTeX de x^k. */
const body = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);
/** Nombre hablado del término de grado k. */
const ofTerm = (k: number): string => (k === 0 ? 'del término constante' : k === 1 ? 'de $x$' : `de $x^{${k}}$`);

interface Item {
  p: Poly;
  sign: 1 | -1;
}

/** Lado izquierdo en LaTeX: (A) + (B) - (C) … */
function statementTex(items: Item[]): string {
  return items.map((it, i) => (i === 0 ? par(it.p) : `${it.sign > 0 ? '+' : '-'} ${par(it.p)}`)).join(' ');
}

/** Lo mismo en sintaxis del motor. */
function statementExpr(items: Item[]): string {
  return items.map((it, i) => (i === 0 ? `(${it.p.toExpr()})` : `${it.sign > 0 ? '+' : '-'} (${it.p.toExpr()})`)).join(' ');
}

/** Pasos comunes de sumar y restar polinomios. */
function combineProblem(variant: Variant, items: Item[], seconds: number, hints: string[]): Problem {
  const total = items.reduce((acc, it) => acc.add(it.sign > 0 ? it.p : it.p.neg()), Poly.of(0));
  const hasMinus = items.some((it) => it.sign < 0);
  const maxDeg = Math.max(...items.map((it) => it.p.degree));

  // 1. Quitar paréntesis.
  const signed = items.map((it) => (it.sign > 0 ? it.p : it.p.neg()));
  const opened = joinSigned(signed.map((p) => p.toLatex()));
  const askNeg = items.find((it) => it.sign < 0);
  let askK = 0;
  if (askNeg) {
    for (let k = askNeg.p.degree; k >= 0; k--) if (!askNeg.p.coef(k).isZero()) { askK = k; break; }
  }
  const step1: SolutionStep = hasMinus
    ? step(
        r`Quita los paréntesis. Un signo menos delante de un paréntesis cambia el signo de **todos** los términos de su interior; un signo más no cambia nada.`,
        opened,
        askNeg
          ? {
              prompt: r`Tras quitar los paréntesis, ¿cuál es el coeficiente ${ofTerm(askK)} que viene del polinomio que se resta?`,
              answer: ans.frac(askNeg.p.coef(askK).neg()),
            }
          : undefined,
      )
    : step(r`Quita los paréntesis: al sumar, ningún signo cambia.`, opened);

  // 2. Agrupar semejantes.
  const groups: string[] = [];
  let askGroupK = -1;
  for (let k = maxDeg; k >= 0; k--) {
    const cs = signed.map((p) => p.coef(k)).filter((c) => !c.isZero());
    if (cs.length === 0) continue;
    if (cs.length > 1 && askGroupK < 0 && !total.coef(k).isZero()) askGroupK = k;
    const parts = cs.map((c) => fmt.coef(c, body(k)));
    groups.push(cs.length > 1 ? `(${joinSigned(parts)})` : parts[0]!);
  }
  const grouped = joinSigned(groups);
  const step2 = step(
    r`Agrupa los términos semejantes: los que tienen la misma potencia de $x$ (y las constantes).`,
    grouped,
  );

  // 3. Sumar coeficientes.
  const k3 = askGroupK >= 0 ? askGroupK : total.degree;
  const step3 = step(
    r`Suma los coeficientes dentro de cada grupo; el exponente no cambia. Los grupos que se anulan desaparecen.`,
    total.toLatex(),
    {
      prompt: r`¿Cuál es el coeficiente ${ofTerm(k3)} en el resultado?`,
      answer: ans.frac(total.coef(k3)),
    },
  );

  return {
    variant,
    statement: r`Efectúa la operación y escribe el resultado como un polinomio reducido, de mayor a menor grado:

$$${statementTex(items)}$$`,
    answer: ans.expr(total.toExpr(), { form: 'expanded' }),
    answerLatex: total.toLatex(),
    oracle: { kind: 'equiv', expr: statementExpr(items) },
    seconds,
    hints,
    solution: [step1, step2, step3],
  };
}

/** Polinomio con coeficientes enteros, o con fracciones de denominador d si `den > 1`. */
function withDen(p: Poly, den: number): Poly {
  return den === 1 ? p : p.scale(Frac.of(1, den));
}

/** ¿Hay algo que reducir? Al menos un grado aparece en dos de los polinomios. */
function hasLikeTerms(polys: Poly[]): boolean {
  const max = Math.max(...polys.map((p) => p.degree));
  for (let k = 0; k <= max; k++) if (polys.filter((p) => !p.coef(k).isZero()).length > 1) return true;
  return false;
}

function suma(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 100; i++) {
    const degs = level === 1 ? [2, 2] : level === 2 ? [rng.int(2, 3), rng.int(2, 3)] : [rng.int(3, 4), rng.int(2, 4)];
    const lo = level === 3 ? -9 : level === 2 ? -8 : -5;
    const pz = level === 1 ? 0 : 0.25;
    const A = withDen(randPoly(rng, degs[0]!, { lo, hi: -lo, pZero: pz }), level === 3 ? rng.pick([2, 3]) : 1);
    const B = withDen(randPoly(rng, degs[1]!, { lo, hi: -lo, pZero: pz }), level === 3 ? rng.pick([2, 4, 3]) : 1);
    const s = A.add(B);
    if (s.isZero() || s.degree < 1 || !hasLikeTerms([A, B])) continue;
    // En el nivel 1 no se anula ningún grupo.
    if (level === 1 && [0, 1, 2].some((k) => s.coef(k).isZero())) continue;
    return combineProblem('suma', [{ p: A, sign: 1 }, { p: B, sign: 1 }], level === 1 ? 50 : level === 2 ? 75 : 120, [
      r`Los términos semejantes tienen la misma potencia de $x$: se suman sus coeficientes y el exponente se queda igual.`,
      r`Ordena mentalmente por grado: primero los $x^{${Math.max(A.degree, B.degree)}}$, luego los de menor grado, y al final los números sueltos.`,
    ]);
  }
  throw new Error('suma: sin ejercicio válido');
}

function resta(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 100; i++) {
    const degs = level === 1 ? [2, 2] : level === 2 ? [rng.int(2, 3), rng.int(2, 3)] : [rng.int(3, 4), rng.int(2, 4)];
    const lo = level === 3 ? -9 : level === 2 ? -8 : -5;
    const pz = level === 1 ? 0 : 0.25;
    const A = withDen(randPoly(rng, degs[0]!, { lo, hi: -lo, pZero: pz }), level === 3 ? rng.pick([2, 3]) : 1);
    const B = withDen(randPoly(rng, degs[1]!, { lo, hi: -lo, pZero: pz }), level === 3 ? rng.pick([2, 4, 3]) : 1);
    if (A.equals(B)) continue;
    const s = A.sub(B);
    if (s.isZero() || s.degree < 1 || !hasLikeTerms([A, B])) continue;
    if (level === 1 && [0, 1, 2].some((k) => s.coef(k).isZero())) continue;
    return combineProblem('resta', [{ p: A, sign: 1 }, { p: B, sign: -1 }], level === 1 ? 60 : level === 2 ? 85 : 130, [
      r`Restar un polinomio es sumar su opuesto: cambia el signo de **cada** término del segundo paréntesis.`,
      r`Después de cambiar los signos, agrupa y suma los términos semejantes.`,
    ]);
  }
  throw new Error('resta: sin ejercicio válido');
}

function combinada(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 100; i++) {
    const d = level === 2 ? rng.int(2, 3) : rng.int(3, 4);
    const lo = level === 2 ? -6 : -8;
    const mk = (): Poly => randPoly(rng, rng.int(2, d), { lo, hi: -lo, pZero: 0.25 });
    const signs: (1 | -1)[] = rng.pick([
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as [1 | -1, 1 | -1][]);
    const items: Item[] = [
      { p: randPoly(rng, d, { lo, hi: -lo, pZero: 0.25 }), sign: 1 },
      { p: mk(), sign: signs[0]! },
      { p: mk(), sign: signs[1]! },
    ];
    const s = items.reduce((acc, it) => acc.add(it.sign > 0 ? it.p : it.p.neg()), Poly.of(0));
    if (s.isZero() || s.degree < 1 || !hasLikeTerms(items.map((it) => it.p))) continue;
    return combineProblem('combinada', items, level === 2 ? 110 : 150, [
      r`Resuelve de izquierda a derecha, pero cuida cada signo: el signo que está **antes** de un paréntesis afecta a todos los términos de ese paréntesis.`,
      r`Quita todos los paréntesis primero y después agrupa los términos semejantes.`,
    ]);
  }
  throw new Error('combinada: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Grado y coeficiente principal                                              */
/* -------------------------------------------------------------------------- */

function gradoCoef(rng: Rng, level: Level): Problem {
  let shown = '';
  let P = Poly.of(1, 1);
  let reduceStep: SolutionStep;

  if (level === 1) {
    P = randPoly(rng, rng.int(2, 3), { lo: -9, hi: 9, pZero: 0.2 });
    shown = P.toLatex();
    reduceStep = step(
      r`Revisa los exponentes de cada término. El grado del polinomio es el exponente más grande que aparece (con coeficiente distinto de cero).`,
      shown,
    );
  } else if (level === 2) {
    P = randPoly(rng, rng.int(3, 5), { lo: -9, hi: 9, pZero: 0.4 });
    shown = shuffledTex(rng, P);
    reduceStep = step(
      r`Los términos vienen desordenados. Escríbelos de mayor a menor grado para ver con claridad cuál es el primero.`,
      P.toLatex(),
    );
  } else {
    // Hay que reducir semejantes antes: el término de mayor grado aparece partido en dos
    // y, a veces, hay un par que se cancela.
    let terms: [number, number][] = [];
    for (let i = 0; i < 100; i++) {
      const B = randPoly(rng, rng.int(3, 4), { lo: -8, hi: 8, pZero: 0.2 });
      const d = B.degree;
      const c = B.coef(d).toNumber();
      let c1 = rng.intNZ(-9, 9, [c]);
      if (c1 === c) c1 = c + 1 === 0 ? c + 2 : c + 1;
      const c2 = c - c1;
      if (c2 === 0) continue;
      P = B;
      terms = [[c1, d], [c2, d]];
      for (let k = d - 1; k >= 0; k--) if (!B.coef(k).isZero()) terms.push([B.coef(k).toNumber(), k]);
      if (rng.bool(0.5)) {
        const m = rng.intNZ(-6, 6);
        terms.push([m, d + 1], [-m, d + 1]);
      }
      break;
    }
    shown = fmt.terms(rng.shuffle(terms).map(([c, k]) => [c, body(k)] as [number, string]));
    reduceStep = step(
      r`Primero reduce los términos semejantes: sumando los coeficientes de cada potencia, algunos términos se unen o se cancelan.`,
      P.toLatex(),
      {
        prompt: r`Después de reducir, ¿cuál es el coeficiente de $x^{${P.degree}}$?`,
        answer: ans.num(P.lead.toNumber()),
      },
    );
  }

  const deg = P.degree;
  const lead = P.lead.toNumber();
  return {
    variant: 'grado-coef',
    statement:
      level === 3
        ? r`Reduce los términos semejantes del polinomio y da su grado y su coeficiente principal:

$$${shown}$$`
        : r`Indica el grado y el coeficiente principal del polinomio:

$$${shown}$$`,
    answer: ans.multi([
      [r`Grado`, ans.num(deg)],
      [r`Coeficiente principal`, ans.num(lead)],
    ]),
    answerLatex: r`\text{grado } ${deg},\ \text{coeficiente principal } ${lead}`,
    seconds: level === 1 ? 30 : level === 2 ? 45 : 70,
    hints: [
      r`El grado es el mayor exponente de $x$ que aparece con coeficiente distinto de cero.`,
      r`El coeficiente principal es el número que multiplica a la potencia de mayor grado, con su signo.`,
    ],
    solution: [
      reduceStep,
      step(
        r`El mayor exponente es $${deg}$, así que el grado es $${deg}$.`,
        r`\text{grado} = ${deg}`,
        { prompt: r`¿Cuál es el grado?`, answer: ans.num(deg) },
      ),
      step(
        r`El término de mayor grado es $${P.toLatex().split(/ [+-] /)[0]}$; su coeficiente (con signo) es el coeficiente principal.`,
        r`\text{coeficiente principal} = ${lead}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/suma-resta',

  lesson: {
    intro: r`Un **polinomio** es una suma de términos de la forma $a x^n$, con $n$ entero no negativo. Su **grado** es el mayor exponente y su **coeficiente principal** es el número que acompaña a esa potencia. Para sumar o restar polinomios solo se combinan los **términos semejantes**, los que tienen la misma potencia de $x$: se operan sus coeficientes y el exponente no cambia.`,

    visual: {
      text: r`En la primera tabla, cada columna es una potencia de $x$: \azul{$x^2$} en azul, \naranja{$x$} en naranja y la \verde{constante} en verde. Para sumar $P$ y $Q$ solo se suman los números **de una misma columna**; nunca los de columnas distintas. La fila de abajo es el resultado:

$$P + Q = \azul{3}x^{2} \naranja{- 2}x \verde{+ 3}$$

La segunda tabla muestra una resta: lo que se resta cambia de signo en toda la fila antes de sumar. La gráfica compara las tres parábolas: la verde es la suma de las alturas de la azul y la naranja en cada $x$.`,
      figures: [
        {
          figure: table({
            headers: ['', r`$\azul{x^{2}}$`, r`$\naranja{x}$`, r`$\verde{\text{constante}}$`],
            rows: [
              [r`$P = 2x^2 + 3x - 1$`, r`$\azul{2}$`, r`$\naranja{3}$`, r`$\verde{-1}$`],
              [r`$Q = x^2 - 5x + 4$`, r`$\azul{1}$`, r`$\naranja{-5}$`, r`$\verde{4}$`],
              [r`$P + Q$`, r`$\azul{3}$`, r`$\naranja{-2}$`, r`$\verde{3}$`],
            ],
            alt: 'Tabla con los coeficientes de dos polinomios alineados por columnas: cuadrado, equis y constante. La última fila contiene la suma: tres, menos dos y tres.',
          }),
          caption: r`Se suma columna por columna: $2 + 1 = 3$, $3 + (-5) = -2$ y $-1 + 4 = 3$.`,
        },
        {
          figure: table({
            headers: ['', r`$\azul{x^{2}}$`, r`$\naranja{x}$`, r`$\verde{\text{constante}}$`],
            rows: [
              [r`$P$`, r`$\azul{2}$`, r`$\naranja{3}$`, r`$\verde{-1}$`],
              [r`$-Q$ (signos cambiados)`, r`$\azul{-1}$`, r`$\naranja{5}$`, r`$\verde{-4}$`],
              [r`$P - Q$`, r`$\azul{1}$`, r`$\naranja{8}$`, r`$\verde{-5}$`],
            ],
            alt: 'Tabla de una resta: la fila del segundo polinomio aparece con todos los signos cambiados y la fila final da uno, ocho y menos cinco.',
          }),
          caption: r`Restar $Q$ es sumar $-Q$: cada coeficiente de $Q$ cambia de signo.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-8, 30],
            fns: [
              { expr: '2x^2 + 3x - 1', color: 'azul', label: r`P` },
              { expr: 'x^2 - 5x + 4', color: 'naranja', label: r`Q` },
              { expr: '3x^2 - 2x + 3', color: 'verde', label: r`P+Q` },
            ],
            points: [
              { x: 2, y: 13, color: 'azul' },
              { x: 2, y: -2, color: 'naranja' },
              { x: 2, y: 11, color: 'verde' },
            ],
            alt: 'Tres parábolas que abren hacia arriba: P en azul, Q en naranja y su suma en verde. En equis igual a dos hay un punto sobre cada una, con alturas trece, menos dos y once.',
          }),
          caption: r`En $x = 2$: $\azul{13} + (\naranja{-2}) = \verde{11}$. La curva verde siempre es la suma de las alturas.`,
        },
      ],
    },

    auditory: {
      script:
        'Un polinomio es una suma de términos, y cada término es un número multiplicado por equis elevada a una potencia entera. ' +
        'El grado es la potencia más grande que aparece, y el coeficiente principal es el número que acompaña a esa potencia. ' +
        'Para sumar polinomios piensa en una mudanza: las cajas se agrupan por habitación. ' +
        'Aquí las habitaciones son las potencias. Las equis al cuadrado se juntan con las equis al cuadrado, las equis con las equis, y los números sueltos con los números sueltos. ' +
        'Nunca mezcles habitaciones distintas: dos equis más tres equis al cuadrado no se pueden unir. ' +
        'Dentro de cada grupo solo sumas los números que acompañan, y la potencia se queda igual. ' +
        'Para restar, cuidado con el signo menos delante del paréntesis: reparte ese menos a todos los términos de adentro, uno por uno, y cada signo cambia. ' +
        'Después ya solo sumas por grupos.',
      mnemonic: 'Las potencias son habitaciones: cada término se junta solo con los de su misma habitación.',
      selfTalk: 'Explica en voz alta por qué tres equis al cuadrado más dos equis no da cinco equis al cuadrado, y qué le pasa a cada signo cuando restas un polinomio.',
    },

    reading: {
      text: r`**Definición.** Un *polinomio en $x$* es una expresión de la forma $a_n x^n + a_{n-1}x^{n-1} + \cdots + a_1 x + a_0$, donde los coeficientes $a_i$ son números reales y los exponentes son enteros no negativos. Si $a_n \neq 0$, entonces $n$ es el **grado** del polinomio y $a_n$ es su **coeficiente principal**. Dos términos son **semejantes** si tienen la misma potencia de $x$.

**Procedimiento para sumar o restar.**

1. Quita los paréntesis. Delante de un signo $+$ los signos no cambian; delante de un signo $-$ **todos** los términos del paréntesis cambian de signo.
2. Agrupa los términos semejantes.
3. Suma los coeficientes de cada grupo; el exponente de $x$ no cambia: $a x^k + b x^k = (a + b)x^k$.
4. Escribe el resultado de mayor a menor grado, sin términos con coeficiente cero.

**Notas.**

- El grado de la suma es, a lo más, el mayor de los grados; puede ser menor si los términos principales se cancelan (por ejemplo, $(x^2 + 1) - (x^2 - 3) = 4$).
- Un número distinto de cero es un polinomio de grado $0$; el polinomio $0$ no tiene grado definido.
- Los términos con distinta potencia **no** se combinan: $3x^2 + 2x$ ya está reducido.`,
      terms: [
        { term: 'Coeficiente principal', def: r`El coeficiente del término de mayor grado, por ejemplo $-4$ en $-4x^3 + x - 7$.` },
        { term: 'Términos semejantes', def: r`Términos con la misma potencia de la variable; solo ellos pueden sumarse o restarse.` },
        { term: 'Grado', def: r`El mayor exponente de la variable con coeficiente distinto de cero.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores de $P$ (azul) y de $Q$ (naranja) y observa la curva verde, que es $P + Q$. **Predice** antes de mover: si subes $a$ en $1$, ¿qué coeficiente de la suma cambia y cuánto? Después: 1) consigue que la suma sea una **recta** (que desaparezca el término en $x^2$); 2) consigue que el término en $x$ de la suma valga $0$; 3) fija $a = 2$ y $c = -2$ y describe cómo queda el coeficiente de $x^2$ en la suma. ¿Qué regla descubriste sobre los coeficientes de la suma?`,
      explore: {
        params: [
          { name: 'a', label: r`a`, min: -3, max: 3, step: 1, value: 1 },
          { name: 'b', label: r`b`, min: -4, max: 4, step: 1, value: 2 },
          { name: 'c', label: r`c`, min: -3, max: 3, step: 1, value: 1 },
          { name: 'd', label: r`d`, min: -4, max: 4, step: 1, value: -3 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-12, 24],
          fns: [
            { expr: 'a*x^2 + b*x', color: 'azul', label: r`P` },
            { expr: 'c*x^2 + d*x', color: 'naranja', label: r`Q` },
            { expr: '(a + c)*x^2 + (b + d)*x', color: 'verde', label: r`P+Q` },
          ],
          alt: 'Tres curvas que cambian al mover los deslizadores: P igual a a equis cuadrada más b equis en azul, Q igual a c equis cuadrada más d equis en naranja, y su suma en verde.',
        }),
        readouts: [
          { label: r`Coeficiente de $x^2$ en $P+Q$`, expr: 'a + c', decimals: 0 },
          { label: r`Coeficiente de $x$ en $P+Q$`, expr: 'b + d', decimals: 0 },
        ],
        prompt: r`\azul{$P = ax^2 + bx$} y \naranja{$Q = cx^2 + dx$}. La curva \verde{verde} es $P + Q$: sus coeficientes son las sumas de los coeficientes de cada columna.`,
      },
    },

    formulas: [
      r`a x^k + b x^k = (a + b)\,x^k`,
      r`A - (B + C) = A - B - C \qquad A - (B - C) = A - B + C`,
      r`\text{grado}(P \pm Q) \le \max\{\text{grado}(P),\ \text{grado}(Q)\}`,
    ],

    mistakes: [
      {
        wrong: r`$(3x^2 + 2x) - (x^2 - 5) = 3x^2 + 2x - x^2 - 5$`,
        right: r`$(3x^2 + 2x) - (x^2 - 5) = 3x^2 + 2x - x^2 + 5 = 2x^2 + 2x + 5$`,
        why: r`El signo menos afecta a **todos** los términos del paréntesis, no solo al primero. Al quitar el paréntesis, $-(-5)$ se convierte en $+5$. Cambia el signo de cada término, uno por uno.`,
      },
      {
        wrong: r`$3x^2 + 2x^2 = 5x^4$`,
        right: r`$3x^2 + 2x^2 = 5x^2$`,
        why: r`Al sumar términos semejantes solo se suman los coeficientes; la parte literal $x^2$ se queda igual. Los exponentes se suman únicamente cuando se **multiplica**.`,
      },
      {
        wrong: r`$3x^2 + 2x = 5x^3$`,
        right: r`$3x^2 + 2x$ ya está reducido: no se puede combinar`,
        why: r`$x^2$ y $x$ son potencias distintas, así que los términos no son semejantes y no se pueden combinar. Compruébalo con $x = 2$: $3 \cdot 4 + 2 \cdot 2 = 16$, pero $5 \cdot 2^3 = 40$.`,
      },
    ],

    realWorld: r`Los polinomios modelan costos, ingresos y utilidades: si el ingreso y el costo de una empresa son polinomios en el número de unidades, la utilidad es su resta, y se obtiene restando coeficientes de la misma potencia.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['grado-coef', 'suma', 'resta'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'grado-coef':
        return gradoCoef(rng, level);
      case 'resta':
        return resta(rng, level);
      case 'combinada':
        return combinada(rng, level === 1 ? 2 : level);
      default:
        return suma(rng, level);
    }
  },
});
