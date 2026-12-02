/**
 * Multiplicación de polinomios: monomios, monomio por polinomio, binomios y polinomios generales.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { box, joinSigned, mono, monoTex, par, randPoly } from './_polinomios-a';

const VARIANTS = ['monomios', 'monomio-polinomio', 'binomios', 'polinomios'] as const;
type Variant = (typeof VARIANTS)[number];

/** Términos de p (de mayor a menor grado) como monomios [coeficiente, exponente]. */
function termsOf(p: Poly): [number, number][] {
  const out: [number, number][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k).toNumber();
    if (c !== 0) out.push([c, k]);
  }
  return out;
}

/** LaTeX de un monomio, entre paréntesis si es negativo. */
const mp = (c: number, k: number): string => {
  const s = monoTex(c, k);
  return c < 0 ? `(${s})` : s;
};

/** Solución general de «A·B»: productos término a término, reducción y (si hace falta) suma de semejantes. */
function expandSteps(rng: Rng, A: Poly, B: Poly, opening: string): SolutionStep[] {
  const ta = termsOf(A);
  const tb = termsOf(B);
  const prods: { a: [number, number]; b: [number, number]; c: number; k: number }[] = [];
  for (const a of ta) for (const b of tb) prods.push({ a, b, c: a[0] * b[0], k: a[1] + b[1] });

  const result = A.mul(B);
  const rawProducts = joinSigned(prods.map((q) => `${mp(...q.a)} \\cdot ${mp(...q.b)}`));
  const unsimplified = joinSigned(prods.map((q) => monoTex(q.c, q.k)));
  const needsCombine = prods.length !== termsOf(result).length;

  const pick = prods[rng.int(0, prods.length - 1)]!;
  const steps: SolutionStep[] = [
    step(opening, rawProducts),
    step(
      r`Resuelve cada producto: multiplica los coeficientes (con su signo) y suma los exponentes de $x$.`,
      unsimplified,
      {
        prompt: r`¿Cuál es el coeficiente (con signo) de $${mp(...pick.a)} \cdot ${mp(...pick.b)}$?`,
        answer: ans.num(pick.c),
      },
    ),
  ];
  if (needsCombine) {
    // Grado con términos semejantes: el de mayor número de productos.
    let kBest = -1;
    let cnt = 0;
    for (let k = 0; k <= A.degree + B.degree; k++) {
      const n = prods.filter((q) => q.k === k).length;
      if (n > cnt && !result.coef(k).isZero()) { cnt = n; kBest = k; }
    }
    if (kBest < 0) kBest = result.degree;
    steps.push(
      step(
        r`Reduce los términos semejantes (los que tienen la misma potencia de $x$).`,
        result.toLatex(),
        { prompt: r`¿Cuál es el coeficiente de ${kBest === 0 ? 'la constante' : kBest === 1 ? '$x$' : `$x^{${kBest}}$`} en el resultado?`, answer: ans.num(result.coef(kBest).toNumber()) },
      ),
    );
  } else {
    steps.push(step(r`No hay términos semejantes, así que el resultado ya está desarrollado y ordenado.`, result.toLatex()));
  }
  return steps;
}

function expandedAnswer(p: Poly) {
  return ans.expr(p.toExpr(), { form: 'expanded' });
}

/* -------------------------------------------------------------------------- */
/*  Monomios                                                                   */
/* -------------------------------------------------------------------------- */

function monomios(rng: Rng, level: Level): Problem {
  const n = level === 3 ? 3 : 2;
  const ms: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const c = level === 1 ? rng.int(2, 5) : rng.intNZ(-7, 7, [1, -1]);
    const k = level === 1 ? rng.int(1, 3) : rng.int(1, 4);
    ms.push([c, k]);
  }
  let prod = Poly.of(1);
  for (const [c, k] of ms) prod = prod.mul(mono(c, k));
  const coefProd = ms.reduce((acc, m) => acc * m[0], 1);
  const expSum = ms.reduce((acc, m) => acc + m[1], 0);
  const stmt = ms.map((m) => `(${monoTex(m[0], m[1])})`).join('');
  const coefLine = ms.map((m) => fmt.paren(m[0])).join(' \\cdot ');
  const expLine = ms.map((m) => m[1]).join(' + ');
  const partial = ms[0]![0] * ms[1]![0];

  return {
    variant: 'monomios',
    statement: r`Multiplica y escribe el resultado como un solo monomio:

$$${stmt}$$`,
    answer: ans.expr(prod.toExpr(), { form: 'simplified' }),
    answerLatex: prod.toLatex(),
    oracle: { kind: 'equiv', expr: ms.map((m) => `(${mono(m[0], m[1]).toExpr()})`).join('*') },
    seconds: level === 1 ? 30 : level === 2 ? 45 : 70,
    hints: [
      r`Multiplica por separado los números (con su signo) y las potencias de $x$.`,
      r`Al multiplicar potencias de la misma base se **suman** los exponentes: $x^{a} \cdot x^{b} = x^{a+b}$.`,
    ],
    solution: [
      step(
        r`Multiplica los coeficientes, cuidando los signos.`,
        r`${coefLine} = ${coefProd}`,
        n === 3
          ? { prompt: r`¿Cuánto es $${fmt.paren(ms[0]![0])} \cdot ${fmt.paren(ms[1]![0])}$?`, answer: ans.num(partial) }
          : { prompt: r`¿Cuánto vale el producto de los coeficientes?`, answer: ans.num(coefProd) },
      ),
      step(r`Suma los exponentes de $x$, porque se multiplican potencias de la misma base.`, r`x^{${expLine}} = x^{${expSum}}`, {
        prompt: r`¿Cuál es el exponente de $x$ en el resultado?`,
        answer: ans.num(expSum),
      }),
      step(r`Junta el coeficiente y la potencia.`, prod.toLatex()),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Monomio por polinomio                                                      */
/* -------------------------------------------------------------------------- */

function monomioPolinomio(rng: Rng, level: Level): Problem {
  const k = level === 1 ? rng.int(1, 2) : rng.int(1, 3);
  const c = level === 1 ? rng.int(2, 5) : rng.intNZ(-6, 6, [1, -1]);
  const M = mono(c, k);
  const deg = level === 1 ? 2 : level === 2 ? rng.int(2, 3) : rng.int(3, 4);
  const lo = level === 1 ? 1 : -6;
  const P = randPoly(rng, deg, { lo, hi: 6, pZero: level === 3 ? 0.3 : 0, minTerms: 2 });
  const result = M.mul(P);
  const left = rng.bool(0.75);
  return {
    variant: 'monomio-polinomio',
    statement: r`Desarrolla y escribe el resultado ordenado de mayor a menor grado:

$$${left ? `${mp(c, k)}${par(P)}` : `${par(P)}${mp(c, k)}`}$$`,
    answer: expandedAnswer(result),
    answerLatex: result.toLatex(),
    oracle: { kind: 'equiv', expr: `(${M.toExpr()})*(${P.toExpr()})` },
    seconds: level === 1 ? 50 : level === 2 ? 75 : 110,
    hints: [
      r`Propiedad distributiva: el monomio multiplica a **cada** término del paréntesis.`,
      r`En cada producto, multiplica los coeficientes (con signo) y suma los exponentes de $x$.`,
    ],
    solution: expandSteps(
      rng,
      M,
      P,
      r`Aplica la propiedad distributiva: multiplica el monomio por cada término del polinomio.`,
    ),
  };
}

/* -------------------------------------------------------------------------- */
/*  Binomios                                                                   */
/* -------------------------------------------------------------------------- */

function binomios(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    let A: Poly;
    let B: Poly;
    if (level === 1) {
      A = Poly.of(1, rng.int(1, 6));
      B = Poly.of(1, rng.int(1, 6));
    } else if (level === 2) {
      A = Poly.of(rng.pick([1, 1, 2, 3]), rng.intNZ(-7, 7));
      B = Poly.of(rng.pick([1, 2, 3]), rng.intNZ(-7, 7));
    } else if (rng.bool(0.3)) {
      A = Poly.of(rng.pick([1, 2, 3]), 0, rng.intNZ(-6, 6)); // ax² + b
      B = Poly.of(rng.pick([1, 2, 3, -1, -2]), rng.intNZ(-6, 6));
    } else {
      A = Poly.of(rng.pick([2, 3, 4, -1, -2, -3]), rng.intNZ(-8, 8));
      B = Poly.of(rng.pick([2, 3, 4, 5, -1, -2]), rng.intNZ(-8, 8));
    }
    if (A.equals(B)) continue;
    const R = A.mul(B);
    // Sin término central nulo (sería un producto notable) y con todos los términos presentes.
    if (A.degree === 1 && B.degree === 1 && (R.coef(1).isZero() || R.coef(0).isZero())) continue;
    return {
      variant: 'binomios',
      statement: r`Desarrolla y reduce:

$$${par(A)}${par(B)}$$`,
      answer: expandedAnswer(R),
      answerLatex: R.toLatex(),
      oracle: { kind: 'equiv', expr: `(${A.toExpr()})*(${B.toExpr()})` },
      seconds: level === 1 ? 50 : level === 2 ? 80 : 110,
      hints: [
        r`Multiplica **cada** término del primer binomio por **cada** término del segundo: son cuatro productos.`,
        r`Los dos productos «cruzados» suelen ser semejantes: súmalos para obtener el término central.`,
      ],
      solution: expandSteps(
        rng,
        A,
        B,
        r`Multiplica cada término del primer binomio por cada término del segundo (cuatro productos).`,
      ),
    };
  }
  throw new Error('binomios: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Polinomios generales                                                       */
/* -------------------------------------------------------------------------- */

function polinomios(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const A = level === 3 ? randPoly(rng, 2, { lo: -4, hi: 4, minTerms: 3 }) : randPoly(rng, 1, { lo: -5, hi: 5, minTerms: 2 });
    const B = randPoly(rng, 2, { lo: level === 3 ? -4 : -5, hi: level === 3 ? 4 : 5, minTerms: 3 });
    if (level < 3 && A.lead.toNumber() > 3) continue;
    const R = A.mul(B);
    if (R.coef(R.degree - 1).isZero() && level < 3) continue;
    return {
      variant: 'polinomios',
      statement: r`Desarrolla y reduce:

$$${par(A)}${par(B)}$$`,
      answer: expandedAnswer(R),
      answerLatex: R.toLatex(),
      oracle: { kind: 'equiv', expr: `(${A.toExpr()})*(${B.toExpr()})` },
      seconds: level === 2 ? 120 : 180,
      hints: [
        r`Toma cada término del primer polinomio y multiplícalo por **todo** el segundo; al final suma lo que obtengas.`,
        r`Cuenta tus productos para no olvidar ninguno: debe haber ${termsOf(A).length * termsOf(B).length} en total. Después agrupa los semejantes por potencia de $x$.`,
      ],
      solution: expandSteps(
        rng,
        A,
        B,
        r`Multiplica cada término del primer polinomio por cada término del segundo (${termsOf(A).length} por ${termsOf(B).length}: ${termsOf(A).length * termsOf(B).length} productos).`,
      ),
    };
  }
  throw new Error('polinomios: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/multiplicacion',

  lesson: {
    intro: r`Multiplicar polinomios es aplicar la propiedad distributiva una y otra vez: **cada término de un factor se multiplica por cada término del otro**, y después se reducen los términos semejantes. En cada producto de monomios, los coeficientes se multiplican y los exponentes de $x$ se suman. El resultado «desarrollado» es una suma de términos sin paréntesis.`,

    visual: {
      text: r`Un producto de binomios es el **área de un rectángulo**. Aquí el ancho es $\azul{x} + 3$ y el alto es $\azul{x} + 2$. El rectángulo se parte en cuatro piezas: el cuadrado grande \azul{$x^2$}, dos rectángulos \naranja{$x$-por-número} y un cuadrito \verde{de área constante}.

$$(x + 3)(x + 2) = \azul{x^2} + \naranja{2x} + \naranja{3x} + \verde{6} = x^2 + 5x + 6$$

La tabla de abajo hace lo mismo con números: cada casilla es un producto y el resultado es la suma de todas las casillas.`,
      figures: [
        {
          figure: graph({
            x: [-1, 8],
            y: [-1, 7],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [
              ...box(0, 2, 4, 4, 'azul'),
              ...box(4, 2, 3, 4, 'naranja'),
              ...box(0, 0, 4, 2, 'naranja'),
              ...box(4, 0, 3, 2, 'verde'),
            ],
            labels: [
              { x: 2, y: 4, text: r`x^2`, color: 'azul' },
              { x: 5.5, y: 4, text: r`3x`, color: 'naranja' },
              { x: 2, y: 1, text: r`2x`, color: 'naranja' },
              { x: 5.5, y: 1, text: r`6`, color: 'verde' },
              { x: 2, y: 6.6, text: r`x` },
              { x: 5.5, y: 6.6, text: r`3` },
              { x: -0.6, y: 4, text: r`x` },
              { x: -0.6, y: 1, text: r`2` },
            ],
            alt: 'Un rectángulo dividido en cuatro piezas. Arriba a la izquierda, un cuadrado azul de lado equis con área equis cuadrada; arriba a la derecha, un rectángulo naranja de área tres equis; abajo a la izquierda, otro naranja de área dos equis; abajo a la derecha, un rectángulo verde de área seis.',
          }),
          caption: r`Ancho $x + 3$, alto $x + 2$: el área total es $\azul{x^2} + \naranja{3x} + \naranja{2x} + \verde{6}$.`,
        },
        {
          figure: table({
            headers: [r`$\times$`, r`$x$`, r`$+\,3$`],
            rows: [
              [r`$x$`, r`$\azul{x^2}$`, r`$\naranja{3x}$`],
              [r`$+\,2$`, r`$\naranja{2x}$`, r`$\verde{6}$`],
            ],
            alt: 'Tabla de multiplicación: filas equis y más dos, columnas equis y más tres. Las casillas contienen equis cuadrada, tres equis, dos equis y seis.',
          }),
          caption: r`Se suman las cuatro casillas: $x^2 + 3x + 2x + 6$. Los términos naranja son semejantes: $3x + 2x = 5x$.`,
        },
      ],
    },

    auditory: {
      script:
        'Multiplicar polinomios es repartir, y repartir con orden. Imagina que cada término del primer paréntesis tiene que saludar a todos los términos del segundo paréntesis, sin dejar a nadie. ' +
        'Cuando dos términos se saludan, es decir, se multiplican, pasan dos cosas. Primero, los números se multiplican, cuidando los signos. Segundo, las equis se multiplican entre sí, y sus exponentes se suman. Equis al cuadrado por equis al cubo es equis a la quinta. ' +
        'Por ejemplo, equis más tres por equis más dos. La equis saluda a equis y a dos. El tres saluda a equis y a dos. Son cuatro saludos en total: equis cuadrada, dos equis, tres equis y seis. ' +
        'Al final aparecen términos del mismo tipo, dos equis y tres equis, y se juntan para dar cinco equis. ' +
        'Si el primer paréntesis tiene dos términos y el segundo tres, espera seis productos antes de reducir.',
      mnemonic: 'Todos con todos: cada término saluda a todos los del otro paréntesis.',
      selfTalk: 'Explica en voz alta cuántos productos hay que hacer al multiplicar un binomio por un trinomio, y qué le pasa a los exponentes y a los coeficientes en cada uno.',
    },

    reading: {
      text: r`**Definición.** El producto de dos polinomios se obtiene aplicando la propiedad distributiva: si $A = a_1 + a_2 + \cdots$ y $B = b_1 + b_2 + \cdots$ son sumas de términos, entonces $A \cdot B = \sum_{i,j} a_i b_j$. Un polinomio está **desarrollado** cuando no tiene paréntesis por resolver ni términos semejantes sin reducir.

**Procedimiento.**

1. Multiplica cada término del primer factor por cada término del segundo.
2. En cada producto de monomios: multiplica los coeficientes (con su signo) y suma los exponentes, $a x^m \cdot b x^n = ab\, x^{m+n}$.
3. Reduce los términos semejantes.
4. Escribe el resultado de mayor a menor grado.

**Notas.**

- Si multiplicas un polinomio con $p$ términos por otro con $q$ términos, obtienes $p \cdot q$ productos antes de reducir.
- El grado del producto es la **suma** de los grados de los factores, y su coeficiente principal es el producto de los coeficientes principales.
- Un monomio por un polinomio no genera términos semejantes (los exponentes resultan distintos); un binomio por un binomio casi siempre sí.
- El orden de los factores no altera el producto: $A \cdot B = B \cdot A$.`,
      terms: [
        { term: 'Propiedad distributiva', def: r`$a(b + c) = ab + ac$. Es la base de toda multiplicación de polinomios.` },
        { term: 'Desarrollar', def: r`Efectuar las multiplicaciones y reducir hasta obtener una suma de términos, sin paréntesis.` },
        { term: 'Monomio', def: r`Polinomio de un solo término, como $-4x^3$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $p$ y $q$ para formar el producto $(x + p)(x + q)$. **Predice** antes de mover: ¿qué números aparecerán como coeficiente de $x$ y como constante? Luego: 1) consigue $p = 2$ y $q = 3$ y lee los dos números; 2) busca otro par que dé la **misma constante** $6$ pero distinto coeficiente de $x$; 3) busca un par con $p + q = 0$. ¿Qué relación hay entre $p$, $q$ y los coeficientes del resultado? Compruébala con tres pares más.`,
      explore: {
        params: [
          { name: 'p', label: r`p`, min: -4, max: 4, step: 1, value: 2 },
          { name: 'q', label: r`q`, min: -4, max: 4, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-20, 40],
          fns: [{ expr: '(x + p)*(x + q)', color: 'azul' }],
          points: [{ x: 0, y: 'p*q', color: 'rojo' }],
          alt: 'Parábola azul que abre hacia arriba, igual al producto de equis más p por equis más q. Un punto rojo marca su corte con el eje vertical, cuya altura es p por q.',
        }),
        readouts: [
          { label: r`Coeficiente de $x$: $p + q$`, expr: 'p + q', decimals: 0 },
          { label: r`Constante: $p \cdot q$`, expr: 'p*q', decimals: 0 },
        ],
        prompt: r`El producto es $x^2 + (\naranja{p + q})\,x + \verde{p\,q}$. El punto rojo muestra la constante $\verde{pq}$ en el eje vertical.`,
      },
    },

    formulas: [
      r`a(b + c) = ab + ac`,
      r`a x^m \cdot b x^n = ab\, x^{m+n}`,
      r`(x + p)(x + q) = x^2 + (p + q)x + pq`,
    ],

    mistakes: [
      {
        wrong: r`$(x + 3)(x + 2) = x^2 + 6$`,
        right: r`$(x + 3)(x + 2) = x^2 + 2x + 3x + 6 = x^2 + 5x + 6$`,
        why: r`Solo se multiplicaron los primeros y los últimos términos. Cada término de un paréntesis debe multiplicar a **cada** término del otro: son cuatro productos, no dos.`,
      },
      {
        wrong: r`$3x^2 \cdot 2x^3 = 6x^6$`,
        right: r`$3x^2 \cdot 2x^3 = 6x^5$`,
        why: r`Los exponentes se **suman** al multiplicar potencias de la misma base ($2 + 3 = 5$); no se multiplican. Piensa en $x^2 \cdot x^3 = (x \cdot x)(x \cdot x \cdot x)$: son cinco equis.`,
      },
      {
        wrong: r`$2x(x - 5) = 2x^2 - 5$`,
        right: r`$2x(x - 5) = 2x^2 - 10x$`,
        why: r`El monomio debe multiplicar a **todos** los términos del paréntesis, no solo al primero: $2x \cdot (-5) = -10x$.`,
      },
    ],

    realWorld: r`Si el largo y el ancho de un terreno se expresan con binomios, como $(x + 8)$ y $(x + 5)$, su área es el producto de polinomios; también se multiplican polinomios para obtener el ingreso (precio por cantidad) cuando ambos dependen de una misma variable.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['monomios', 'monomio-polinomio', 'binomios'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'monomio-polinomio':
        return monomioPolinomio(rng, level);
      case 'binomios':
        return binomios(rng, level);
      case 'polinomios':
        return polinomios(rng, level === 1 ? 2 : level);
      default:
        return monomios(rng, level);
    }
  },
});
