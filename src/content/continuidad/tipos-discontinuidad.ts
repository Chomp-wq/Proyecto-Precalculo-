/**
 * Tipos de discontinuidad: removible, de salto e infinita.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  SLOPES, casesTex, factorTex, limTex, pieceExpr, pieceVal, px, randPoly, substTex, evalChain,
  type Shape,
} from './_continuidad';

const VARIANTS = ['desde-grafica', 'clasificar-racional', 'valor-que-repara', 'tamano-salto'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: clasificar a partir de la gráfica                              */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const kind = rng.pick(
    level === 1
      ? (['removible', 'salto', 'infinita'] as const)
      : (['removible', 'removible', 'salto', 'salto', 'infinita', 'infinita', 'continua'] as const),
  );
  const a = level === 1 ? rng.int(-2, 2) : rng.int(-3, 3);

  const options = [
    r`Removible`,
    r`De salto`,
    r`Infinita`,
    r`Ninguna: $f$ es continua en $x = ${a}$`,
  ];
  const correct = kind === 'removible' ? 0 : kind === 'salto' ? 1 : kind === 'infinita' ? 2 : 3;

  const stmt = r`La gráfica muestra una función $f$ cerca de $x = ${a}$ (un punto relleno es un punto de la gráfica; un círculo hueco, uno que **no** lo es). ¿Qué tipo de discontinuidad tiene $f$ en $x = ${a}$?`;

  if (kind === 'infinita') {
    const squared = level >= 2 && rng.bool(0.4);
    const k = rng.pick([1, -1, 2, -2]);
    const base = rng.int(-2, 2);
    const expr = squared ? `${base} + (${k})/(x - ${px(a)})^2` : `${base} + (${k})/(x - ${px(a)})`;
    const sL = squared ? (k > 0 ? '+' : '-') : k > 0 ? '-' : '+';
    const sR = squared ? sL : k > 0 ? '+' : '-';
    const behavior = r`${limTex(a, 'f(x)', '-')} = ${sL}\infty, \qquad ${limTex(a, 'f(x)', '+')} = ${sR}\infty`;
    return {
      variant: 'desde-grafica',
      statement: stmt,
      figure: graph({
        x: [-6, 6],
        y: [-6, 6],
        equalAspect: true,
        fns: [{ expr, color: 'azul' }],
        vlines: [{ at: a, color: 'rojo', dashed: true, label: r`x = ${a}` }],
        alt: `Gráfica de una curva azul con dos ramas que se pegan a una recta vertical punteada roja sin tocarla: en la recta vertical la función no está definida.`,
      }),
      answer: ans.choice(options, correct),
      seconds: 45,
      hints: [
        r`Fíjate en lo que hacen las dos ramas de la curva cuando se acercan a la recta punteada: ¿llegan a un valor concreto o se van hacia arriba o hacia abajo?`,
      ],
      solution: [
        step(r`En $x = ${a}$ hay una recta vertical punteada: es una asíntota vertical y la función no está definida ahí.`),
        step(
          r`Observa los límites laterales: los valores de $f$ crecen o decrecen sin cota al acercarte a $x = ${a}$ (suben o bajan sin parar).`,
          behavior,
          { prompt: r`¿En qué valor de $x$ está la recta vertical a la que se pega la curva?`, answer: ans.num(a) },
        ),
        step(r`Como los límites laterales son infinitos (no son números), la discontinuidad es **infinita**.`),
      ],
    };
  }

  // Casos con trozos que se unen en x = a.
  let G = 0;
  let H = 0;
  let C = 0;
  let mL = SLOPES[0];
  let mR = SLOPES[0];
  let shapeL: Shape = 'line';
  let shapeR: Shape = 'line';
  for (let i = 0; i < 300; i++) {
    G = rng.int(-2, 2);
    H = G;
    if (kind === 'salto') {
      H = G + rng.intNZ(-4, 4, [-1, 1]);
      if (Math.abs(H) > 4) continue;
    }
    mL = rng.pick(SLOPES);
    mR = rng.pick(SLOPES);
    shapeL = level >= 2 && rng.bool(0.5) ? 'parabola' : 'line';
    shapeR = level >= 2 && rng.bool(0.5) ? 'parabola' : 'line';
    C = kind === 'salto' ? (rng.bool() ? G : H) : G + rng.intNZ(-4, 4, [-1, 1]);
    if (Math.abs(C) > 5) continue;
    if ([pieceVal(G, mL, shapeL, -3), pieceVal(H, mR, shapeR, 3)].every((v) => Math.abs(v) <= 5.5)) break;
  }
  const withDot = kind === 'removible' && rng.bool(0.5);
  const points: { x: number; y: number; color: 'azul'; open?: boolean }[] = [];
  if (kind === 'continua') points.push({ x: a, y: G, color: 'azul' });
  if (kind === 'removible') {
    points.push({ x: a, y: G, color: 'azul', open: true });
    if (withDot) points.push({ x: a, y: C, color: 'azul' });
  }
  if (kind === 'salto') {
    points.push({ x: a, y: G, color: 'azul', open: C !== G });
    points.push({ x: a, y: H, color: 'azul', open: C !== H });
  }
  const lm = limTex(a, 'f(x)', '-');
  const lp = limTex(a, 'f(x)', '+');
  const alt =
    kind === 'continua'
      ? `Gráfica de dos trozos azules que se unen en un punto relleno sobre la recta vertical punteada, sin huecos ni saltos.`
      : kind === 'removible'
        ? `Gráfica de dos trozos azules que se acercan a la misma altura sobre la recta vertical punteada, donde hay un círculo hueco${withDot ? ' y, en otra altura, un punto relleno aislado' : ''}.`
        : `Gráfica de dos trozos azules que llegan a alturas distintas sobre la recta vertical punteada: un extremo es un punto relleno y el otro un círculo hueco.`;

  const conclusion =
    kind === 'continua'
      ? r`Los dos lados llegan a $${G}$ y el punto relleno está justo ahí: no hay discontinuidad, $f$ es continua en $x = ${a}$.`
      : kind === 'removible'
        ? r`Los dos límites laterales existen y son iguales ($${G}$), así que el límite existe, pero ${withDot ? r`$f(${a}) = ${C}$ es otro valor` : r`$f(${a})$ no está definida`}. El «defecto» está en un solo punto y se arreglaría poniendo $f(${a}) = ${G}$: la discontinuidad es **removible**.`
        : r`Los dos límites laterales son números, pero distintos ($${G} \neq ${H}$): la gráfica da un **salto** de ${Math.abs(H - G)} unidades.`;

  return {
    variant: 'desde-grafica',
    statement: stmt,
    figure: graph({
      x: [-6, 6],
      y: [-6, 6],
      equalAspect: true,
      fns: [
        { expr: pieceExpr(G, mL, shapeL, a), color: 'azul', domain: [a - 3, a] },
        { expr: pieceExpr(H, mR, shapeR, a), color: 'azul', domain: [a, a + 3] },
      ],
      points,
      vlines: [{ at: a, color: 'gris', dashed: true, label: r`x = ${a}` }],
      alt,
    }),
    answer: ans.choice(options, correct),
    seconds: 45,
    hints: [
      r`Calcula (leyendo la gráfica) los dos límites laterales en $x = ${a}$. Si son iguales, ¿qué tipo es? Si son números distintos, ¿cuál? Si no son números, ¿cuál?`,
    ],
    solution: [
      step(
        r`Sigue la curva desde la izquierda hacia $x = ${a}$ y mira a qué altura llega.`,
        r`${lm} = ${G}`,
        { prompt: r`¿A qué altura llega la curva por la izquierda?`, answer: ans.num(G) },
      ),
      step(r`Haz lo mismo desde la derecha.`, r`${lp} = ${H}`, {
        prompt: r`¿A qué altura llega la curva por la derecha?`,
        answer: ans.num(H),
      }),
      step(conclusion),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: clasificar las discontinuidades de una función racional        */
/* -------------------------------------------------------------------------- */

function clasificarRacional(rng: Rng, level: Level): Problem {
  const nInf = level === 3 ? 2 : 1;
  const roots = rng.distinctInts(3 + nInf, -6, 6);
  const [a, b, c, d] = roots;
  const infs = level === 3 ? [c, d] : [c];
  const numRoots = level === 1 ? [a] : [a, b];
  const denRoots = [a, ...infs];
  const numP = Poly.fromRoots(numRoots);
  const denP = Poly.fromRoots(denRoots);
  const bare = (x: number): string => (x === 0 ? 'x' : `x ${fmt.signed(-x)}`);
  const numFactored = numRoots.length === 1 ? bare(numRoots[0]) : numRoots.map((x) => factorTex(x)).join('');
  const denFactored = denRoots.map((x) => factorTex(x)).join('');
  const showNum = level === 1 ? numFactored : numP.toLatex('x');
  const showDen = level === 3 ? denFactored : level === 1 ? denFactored : denP.toLatex('x');
  const needFactor = level >= 2;

  const numEx = numP.toExpr('x');
  const denEx = denP.toExpr('x');
  const infText = infs.map((x) => `$x = ${x}$`).join(' y ');
  const infMath = `x = ${infs.join(r`,\;`)}`;

  return {
    variant: 'clasificar-racional',
    statement: r`Sea $$f(x) = \frac{${showNum}}{${showDen}}.$$ Clasifica sus discontinuidades: indica en qué valor de $x$ hay una discontinuidad **removible** y en qué valor${infs.length > 1 ? 'es' : ''} hay una **infinita** (asíntota vertical).`,
    answer: ans.multi([
      [r`Removible en $x =$`, ans.num(a)],
      [r`Infinita en`, ans.set(infs, { label: 'x' })],
    ]),
    oracle: [
      { kind: 'roots', lhs: numEx, var: 'x', part: 0 },
      { kind: 'roots', lhs: denEx, var: 'x', part: 0 },
      { kind: 'roots', lhs: denEx, var: 'x', part: 1 },
    ],
    seconds: level === 1 ? 70 : level === 2 ? 110 : 150,
    hints: [
      needFactor
        ? r`Factoriza${level === 3 ? ' el numerador' : ' el numerador y el denominador'} y busca los factores que se repiten arriba y abajo.`
        : r`Busca el factor que aparece arriba y abajo: al cancelarse deja un hueco, no una asíntota.`,
      r`Los ceros del denominador que **no** se cancelan son asíntotas verticales (el numerador ahí vale algo distinto de cero).`,
    ],
    solution: [
      ...(needFactor
        ? [
            step(
              r`Factoriza para ver qué factores se repiten.`,
              r`f(x) = \frac{${numFactored}}{${denFactored}}`,
            ),
          ]
        : []),
      step(
        r`El factor $${factorTex(a)}$ aparece arriba y abajo: se cancela (con $x \neq ${a}$). Cuando un factor se cancela, la función no está definida en ese valor pero los límites son finitos: es una discontinuidad **removible** (un hueco).`,
        r`x = ${a}`,
        { prompt: r`¿En qué valor de $x$ se anula el factor común?`, answer: ans.num(a) },
      ),
      step(
        r`Después de cancelar, ${infs.length > 1 ? 'los factores del denominador que quedan se anulan' : `el factor $${factorTex(infs[0])}$ del denominador se anula`} en ${infText}, y ahí el numerador vale algo distinto de $0$. El cociente crece sin cota: ${infs.length > 1 ? 'son discontinuidades **infinitas**' : 'es una discontinuidad **infinita**'} (asíntota${infs.length > 1 ? 's' : ''} vertical${infs.length > 1 ? 'es' : ''}).`,
        infMath,
        { prompt: r`¿En qué valor${infs.length > 1 ? 'es' : ''} de $x$ hay asíntota vertical?`, answer: ans.set(infs, { label: 'x' }) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor que «repara» una discontinuidad removible                */
/* -------------------------------------------------------------------------- */

function valorQueRepara(rng: Rng, level: Level): Problem {
  let a = 2;
  let p = 1;
  let q = 1;
  let d = 1;
  let L = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    a = level === 1 ? rng.int(1, 5) : rng.intNZ(-5, 5);
    p = level === 1 ? 1 : rng.pick([1, 1, 2, 3, -1]);
    q = level === 1 ? a : rng.intNZ(-5, 5);
    d = level === 3 ? rng.pick([2, 3]) : 1;
    L = Frac.of(p * a + q, d);
    if (L.isZero() || Math.abs(p * a + q) > 15) continue;
    if (level >= 2 && p === 1 && q === a) continue; // evita repetir siempre x² − a²
    break;
  }
  const fac = Poly.of(p, q);
  const numP = fac.mul(Poly.of(1, -a));
  const denP = Poly.of(d, -d * a);
  const Ltex = fmt.num(L);

  return {
    variant: 'valor-que-repara',
    statement: r`La función $$f(x) = \frac{${numP.toLatex('x')}}{${denP.toLatex('x')}}$$ no está definida en $x = ${a}$ y tiene ahí una discontinuidad **removible**. ¿Qué valor habría que asignar a $f(${a})$ para que $f$ fuera continua en $x = ${a}$? Escribe un entero o una fracción simplificada.`,
    answer: ans.frac(L),
    oracle: { kind: 'limit', f: `(${numP.toExpr('x')})/(${denP.toExpr('x')})`, at: a },
    seconds: level === 3 ? 120 : 90,
    hints: [
      r`Para quitar un hueco se define $f(${a})$ igual al límite de $f$ cuando $x \to ${a}$.`,
      r`Al sustituir $x = ${a}$ sale $\frac{0}{0}$; factoriza el numerador (tiene el factor $${factorTex(a)}$) y cancela.`,
    ],
    solution: [
      step(
        r`Una discontinuidad removible se «repara» definiendo $f(${a})$ como el límite de $f$ en $x = ${a}$. Así que hay que calcular $${limTex(a, 'f(x)')}$. Primero, el numerador en $x = ${a}$:`,
        r`${substTex(numP, a)} = 0`,
        { prompt: r`¿Cuánto vale el numerador en $x = ${a}$?`, answer: ans.num(0) },
      ),
      step(
        r`El denominador también es $0$ ahí, así que ambos tienen el factor $${factorTex(a)}$. Factoriza el numerador y cancela (en el límite $x \neq ${a}$).`,
        r`\frac{${numP.toLatex('x')}}{${denP.toLatex('x')}} = \frac{(${fac.toLatex('x')})${factorTex(a)}}{${d === 1 ? factorTex(a) : r`${d}${factorTex(a)}`}} = ${d === 1 ? fac.toLatex('x') : r`\frac{${fac.toLatex('x')}}{${d}}`}`,
      ),
      step(
        r`Sustituye $x = ${a}$ en lo que quedó: ese es el valor que falta.`,
        r`f(${a}) = ${d === 1 ? substTex(fac, a) : r`\frac{${substTex(fac, a)}}{${d}}`} = ${Ltex}`,
        { prompt: r`¿Cuánto vale el límite?`, answer: ans.frac(L) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tamaño de un salto                                             */
/* -------------------------------------------------------------------------- */

function tamanoSalto(rng: Rng, level: Level): Problem {
  let a = 1;
  let g = Poly.of(1, 0);
  let h = Poly.of(1, 0);
  let G = Frac.of(0);
  let H = Frac.of(0);
  for (let i = 0; i < 300; i++) {
    a = level === 1 ? rng.int(1, 3) : rng.intNZ(-4, 4);
    if (level === 1) {
      g = randPoly(rng, 1);
      h = randPoly(rng, 1);
    } else if (level === 2) {
      g = randPoly(rng, rng.pick([1, 2] as const));
      h = randPoly(rng, rng.pick([1, 2] as const));
    } else {
      // Coeficientes con mitades: los límites pueden ser fracciones.
      g = Poly.of(Frac.of(rng.intNZ(-3, 3), 2), rng.int(-4, 4), rng.int(-4, 4));
      h = Poly.of(rng.intNZ(-2, 2), Frac.of(rng.int(-4, 4), 2), rng.int(-4, 4));
    }
    G = g.eval(a);
    H = h.eval(a);
    if (G.equals(H) || G.abs().toNumber() > 20 || H.abs().toNumber() > 20) continue;
    if (g.isZero() || h.isZero()) continue;
    break;
  }
  const size = H.sub(G).abs();
  const lm = limTex(a, 'f(x)', '-');
  const lp = limTex(a, 'f(x)', '+');
  const f = r`f(x) = ${casesTex([
    [g.toLatex('x'), `x < ${a}`],
    [h.toLatex('x'), `x \\geq ${a}`],
  ])}`;

  return {
    variant: 'tamano-salto',
    statement: r`La función $$${f}$$ tiene una discontinuidad **de salto** en $x = ${a}$. ¿De qué tamaño es el salto, es decir, cuánto vale $\left| ${limTex(a, 'f(x)', '+')} - ${limTex(a, 'f(x)', '-')} \right|$? Escribe un entero o una fracción simplificada.`,
    answer: ans.frac(size),
    oracle: { kind: 'value', expr: `abs((${h.toExpr('x')}) - (${g.toExpr('x')}))`, at: { x: a } },
    seconds: level === 3 ? 130 : 90,
    hints: [
      r`Calcula cada límite lateral sustituyendo $x = ${a}$ en la fórmula del lado correspondiente (la de $x < ${a}$ para el izquierdo y la de $x \geq ${a}$ para el derecho).`,
      r`El tamaño es una distancia, así que va sin signo: resta y toma el valor absoluto.`,
    ],
    solution: [
      step(
        r`Límite por la izquierda: usa la fórmula de $x < ${a}$ (es un polinomio, se sustituye).`,
        r`${lm} = ${evalChain(g, a)}`,
        { prompt: r`¿Cuánto vale el límite por la izquierda?`, answer: ans.frac(G) },
      ),
      step(
        r`Límite por la derecha: usa la fórmula de $x \geq ${a}$.`,
        r`${lp} = ${evalChain(h, a)}`,
        { prompt: r`¿Cuánto vale el límite por la derecha?`, answer: ans.frac(H) },
      ),
      step(
        r`El salto es la distancia entre los dos valores: se resta y se toma el valor absoluto.`,
        r`\left| ${fmt.num(H)} - ${fmt.paren(G)} \right| = ${fmt.num(size)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'continuidad/tipos-discontinuidad',

  lesson: {
    intro: r`Cuando una función deja de ser continua en un punto, la forma en que falla dice mucho. Hay tres tipos básicos: **removible** (un hueco que se podría tapar), **de salto** (los dos lados llegan a alturas distintas) e **infinita** (la función se dispara hacia $\pm\infty$ junto a una asíntota vertical). Se distinguen mirando los límites laterales.`,

    visual: {
      text: r`Cada gráfica muestra un tipo distinto en $x = 2$. En la primera, la curva \azul{azul} se acerca al mismo valor por los dos lados, pero hay un círculo \verde{hueco}: es un \verde{hueco removible}. En la segunda, el lado izquierdo termina en una altura y el derecho empieza en otra, y el \naranja{salto} es la distancia vertical entre ambas. En la tercera, la curva se pega a la recta punteada \rojo{roja} y se va hacia arriba o hacia abajo: la \rojo{asíntota vertical} indica una discontinuidad infinita.

$$\verde{\lim_{x \to a} f(x) = L \in \R} \qquad \naranja{L_1 \neq L_2} \qquad \rojo{\lim_{x \to a^{\pm}} f(x) = \pm\infty}$$`,
      figures: [
        {
          figure: graph({
            x: [-2, 6],
            y: [-1, 7],
            equalAspect: true,
            fns: [{ expr: 'x + 2', color: 'azul', domain: [-2, 5] }],
            points: [{ x: 2, y: 4, color: 'verde', open: true, label: r`(2, 4)` }],
            alt: `Una recta azul que sube y tiene un círculo verde hueco en el punto dos coma cuatro: la recta está definida en todos lados salvo en ese punto.`,
          }),
          caption: r`\verde{Removible}: los dos lados llegan a $4$; el hueco en $(2, 4)$ se tapa definiendo $f(2) = 4$.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 6],
            equalAspect: true,
            fns: [
              { expr: 'x/2 + 1', color: 'azul', domain: [-1, 2] },
              { expr: 'x/2 + 3', color: 'azul', domain: [2, 5] },
            ],
            points: [
              { x: 2, y: 2, color: 'naranja' },
              { x: 2, y: 4, color: 'naranja', open: true },
            ],
            segments: [{ from: [2, 2], to: [2, 4], color: 'naranja', dashed: true, label: r`\text{salto}` }],
            alt: `Dos trozos azules: el izquierdo termina en un punto relleno naranja a altura dos y el derecho empieza en un círculo naranja hueco a altura cuatro. Un segmento punteado naranja marca el salto entre ambos.`,
          }),
          caption: r`\naranja{De salto}: por la izquierda llega a $2$ y por la derecha a $4$; el salto mide $|4 - 2| = 2$.`,
        },
        {
          figure: graph({
            x: [-2, 6],
            y: [-6, 6],
            fns: [{ expr: '1/(x - 2)', color: 'azul' }],
            vlines: [{ at: 2, color: 'rojo', dashed: true, label: r`x = 2` }],
            alt: `La curva azul de uno entre equis menos dos: dos ramas que se pegan a una recta vertical punteada roja en equis igual a dos, una subiendo hacia arriba por la derecha y otra bajando por la izquierda.`,
          }),
          caption: r`\rojo{Infinita}: cerca de $x = 2$ la curva se va a $-\infty$ por la izquierda y a $+\infty$ por la derecha.`,
        },
      ],
    },

    auditory: {
      script:
        'Una discontinuidad es un lugar donde la gráfica se rompe, y hay tres maneras de romperse. ' +
        'La primera es un hoyito: un punto que falta, o que está fuera de lugar. Los dos lados llegan a la misma altura, así que bastaría tapar el hoyo con un solo punto para arreglarla. Por eso se llama removible. ' +
        'La segunda es un escalón. Por la izquierda llegas a una altura y por la derecha sales de otra: el límite no existe porque los lados no se ponen de acuerdo. Es una discontinuidad de salto, y puedes medir el salto restando las dos alturas. ' +
        'La tercera es un precipicio. Al acercarte, la gráfica se dispara hacia arriba o hacia abajo sin parar, pegada a una recta vertical imaginaria. Es la discontinuidad infinita, la de la asíntota vertical. ' +
        'Para decidir cuál es, calcula los dos límites laterales. Si son iguales y finitos, hoyito. Si son finitos pero distintos, escalón. Si no son números, precipicio.',
      mnemonic: 'Iguales: hoyo. Distintos: escalón. Infinitos: precipicio.',
      selfTalk: 'Sin mirar, explica con tus palabras cómo distinguir los tres tipos de discontinuidad usando los límites laterales, y da un ejemplo de cada uno.',
    },

    reading: {
      text: r`**Definición.** Sea $f$ discontinua en $x = a$. Según los límites laterales en $a$, la discontinuidad es:

- **Removible**: $\displaystyle\lim_{x \to a} f(x) = L$ existe y es un número real (aunque $f(a)$ no exista o sea distinto de $L$). Se elimina definiendo o redefiniendo $f(a) = L$.
- **De salto**: los dos límites laterales existen y son números reales, pero $\displaystyle\lim_{x \to a^-} f(x) \neq \lim_{x \to a^+} f(x)$. El tamaño del salto es $\left|\lim_{x \to a^+} f(x) - \lim_{x \to a^-} f(x)\right|$.
- **Infinita**: al menos uno de los límites laterales es $+\infty$ o $-\infty$; la recta $x = a$ es una asíntota vertical.

**Procedimiento.**

1. Comprueba que $f$ falla en $a$ (alguna de las tres condiciones de continuidad).
2. En un cociente, factoriza y cancela los factores comunes; calcula los límites laterales.
3. Clasifica según el resultado de los límites laterales.

**Notas.**

- En una función racional, un factor que se cancela da una discontinuidad removible; un cero del denominador que no se cancela da una infinita.
- Lo único que cambia en una discontinuidad removible es un punto: el resto de la gráfica no tiene defecto.
- Existen otras discontinuidades (por ejemplo, oscilaciones infinitas), pero no son de estos tres tipos.`,
      terms: [
        { term: 'Discontinuidad removible', def: r`El límite existe y es finito, pero no coincide con $f(a)$ o $f(a)$ no existe. Se arregla redefiniendo $f(a)$.` },
        { term: 'Discontinuidad de salto', def: r`Los límites laterales son finitos y distintos.` },
        { term: 'Discontinuidad infinita', def: r`Al menos un límite lateral es infinito: hay una asíntota vertical.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica $f(x) = \frac{(x - 2)(x - 3)}{(x - 2)(x - n)}$ hay siempre un hueco en $x = 2$ y una asíntota en $x = n$. Mueve el deslizador $n$ y **antes de cada cambio** predice qué se moverá. Después responde: 1) ¿qué se mueve y qué se queda quieto? 2) ¿qué tipo de discontinuidad es la que se queda en $x = 2$ y cuál es la que se mueve? 3) En una hoja, dibuja a mano una gráfica de cada uno de los tres tipos en $x = 1$ y explica con límites laterales cuál es cuál.`,
      explore: {
        params: [{ name: 'n', label: 'n', min: -3, max: 1, step: 0.5, value: -2 }],
        graph: graph({
          x: [-6, 6],
          y: [-6, 6],
          fns: [{ expr: '(x - 3)/(x - n)', color: 'azul' }],
          vlines: [{ at: 'n', color: 'rojo', dashed: true }],
          points: [{ x: 2, y: '-1/(2 - n)', color: 'verde', open: true }],
          alt: `Una curva azul con una asíntota vertical punteada roja que se desplaza al mover n, y un círculo verde hueco fijo en equis igual a dos, que marca el hueco de la gráfica.`,
        }),
        readouts: [
          { label: r`Asíntota vertical en $x =$`, expr: 'n', decimals: 1 },
          { label: r`Altura del hueco en $x = 2$`, expr: '-1/(2 - n)', decimals: 2 },
        ],
        prompt: r`El círculo \verde{verde} (hueco) siempre está en $x = 2$; la recta \rojo{roja} (asíntota) se mueve con $n$. ¿Cuál es removible y cuál infinita?`,
      },
    },

    formulas: [
      r`\text{Removible: } \lim_{x \to a} f(x) = L \in \R`,
      r`\text{Salto: } \lim_{x \to a^-} f(x) \neq \lim_{x \to a^+} f(x) \quad (\text{ambos finitos})`,
      r`\text{Infinita: } \lim_{x \to a^{\pm}} f(x) = \pm\infty`,
    ],

    mistakes: [
      {
        wrong: r`«$\frac{x^2 - 4}{x - 2}$ tiene una asíntota vertical en $x = 2$ porque el denominador vale $0$»`,
        right: r`$\frac{x^2 - 4}{x - 2} = x + 2$ para $x \neq 2$: hay un hueco removible en $(2, 4)$.`,
        why: r`Un denominador cero no basta para una asíntota: si el numerador también se anula y el factor se cancela, el límite es finito. Factoriza antes de decidir.`,
      },
      {
        wrong: r`«Los dos límites laterales son números, así que es de salto»`,
        right: r`Es de salto solo si los dos números son **distintos**; si son iguales, es removible.`,
        why: r`Dos laterales finitos pueden coincidir (hoyo) o no (escalón). Compáralos siempre antes de nombrar el tipo.`,
      },
      {
        wrong: r`«Si $f(a)$ no existe, la discontinuidad es infinita»`,
        right: r`Que $f(a)$ no exista pasa en los tres tipos; el tipo lo dan los límites laterales.`,
        why: r`Una función puede no estar definida en $a$ y aun así tener límite finito (removible). Mira siempre qué hacen los valores cerca de $a$, no el valor en $a$.`,
      },
    ],

    realWorld: r`Un interruptor que pasa de apagado a encendido, o una tarifa que sube de golpe al pasar cierto consumo, son saltos; una fórmula física que se divide entre una distancia que puede ser cero (como la fuerza entre dos cargas) produce discontinuidades infinitas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'clasificar-racional':
        return clasificarRacional(rng, level);
      case 'valor-que-repara':
        return valorQueRepara(rng, level);
      case 'tamano-salto':
        return tamanoSalto(rng, level);
      default:
        return desdeGrafica(rng, level);
    }
  },
});
