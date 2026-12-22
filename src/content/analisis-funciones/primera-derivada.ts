/**
 * Criterio de la primera derivada: clasificar los números críticos como máximos o mínimos locales.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  buildPieces, facLatex, polyFromDeriv, randomCubic, randomQuartic, randomRat, ratDAt, ratDTex, ratTex, signTable, testPoint, type PolyCase, type Piece,
} from './_analisis-funciones-a';

const VARIANTS = ['polinomio', 'derivada-dada', 'racional', 'tabla-signos'] as const;
type Variant = (typeof VARIANTS)[number];

const eqList = (xs: number[]): string => xs.map((v) => `x = ${fmt.num(v)}`).join(r`,\ `);
const csv = (xs: number[]): string => xs.join(', ');
/** Expresión para el oráculo `roots`: se divide entre 1000 (el arnés descarta valores muy grandes). */
const scaled = (e: string): string => `(${e})/1000`;

interface Classified {
  max: number[];
  min: number[];
  none: number[];
}

/** Clasifica cada número crítico por el cambio de signo de f′ a sus lados. */
function classify(roots: number[], signAt: (t: Frac) => number): { pieces: Piece[]; cls: Classified } {
  const pieces = buildPieces(roots, signAt);
  const cls: Classified = { max: [], min: [], none: [] };
  roots.forEach((rt, i) => {
    const before = pieces[i].sign;
    const after = pieces[i + 1].sign;
    if (before > 0 && after < 0) cls.max.push(rt);
    else if (before < 0 && after > 0) cls.min.push(rt);
    else cls.none.push(rt);
  });
  return { pieces, cls };
}

const listText = (xs: number[]): string => xs.map((v) => fmt.num(v)).join(',\\ ');

function classSteps(cls: Classified, cond: 'zero' | 'both'): SolutionStep {
  const parts: string[] = [];
  if (cls.max.length) parts.push(r`f' \text{ pasa de } + \text{ a } - \text{ en } x = ${listText(cls.max)}: \text{ máximo local}`);
  if (cls.min.length) parts.push(r`f' \text{ pasa de } - \text{ a } + \text{ en } x = ${listText(cls.min)}: \text{ mínimo local}`);
  if (cls.none.length) parts.push(r`f' \text{ no cambia de signo en } x = ${listText(cls.none)}: \text{ ni máximo ni mínimo}`);
  void cond;
  return step(
    r`Compara el signo de $f'$ a la izquierda y a la derecha de cada número crítico: de $+$ a $-$ es un máximo local, de $-$ a $+$ es un mínimo local y, si no cambia, no hay extremo.`,
    parts.join(r`; \quad `),
  );
}

const HINT_CRIT = r`Halla los números críticos con $f'(x) = 0$ y mira cómo cambia el signo de $f'$ al pasar por cada uno: de $+$ a $-$ es máximo, de $-$ a $+$ es mínimo.`;

function polyCase(rng: Rng, level: Level): PolyCase {
  if (level === 1) return randomCubic(rng, 1);
  if (level === 2) return randomCubic(rng, 2);
  return rng.bool(0.55) ? randomQuartic(rng, 3) : randomCubic(rng, 3);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: polinomio                                                      */
/* -------------------------------------------------------------------------- */

function polinomio(rng: Rng, level: Level): Problem {
  const pc = polyCase(rng, level);
  const { p, dp, roots, lead } = pc;
  const { pieces, cls } = classify(roots, (t) => dp.eval(t).sign());
  const t0 = testPoint(pieces[0].lo, pieces[0].hi);
  return {
    variant: 'polinomio',
    statement: r`Sea $f(x) = ${p.toLatex('x')}$. Usa el criterio de la primera derivada para hallar los valores de $x$ donde $f$ tiene un máximo local y donde tiene un mínimo local. Si hay varios, sepáralos con comas.`,
    answer: ans.multi([
      [r`Máximo local en`, ans.set(cls.max, { label: 'x' })],
      [r`Mínimo local en`, ans.set(cls.min, { label: 'x' })],
    ]),
    oracle: [
      { kind: 'roots', lhs: scaled(dp.toExpr()), part: 0 },
      { kind: 'roots', lhs: scaled(dp.toExpr()), part: 1 },
    ],
    traps: [{ answer: [csv(cls.min), csv(cls.max)], message: r`Están intercambiados: es **máximo** donde $f'$ pasa de $+$ a $-$ (la gráfica sube y luego baja) y **mínimo** donde pasa de $-$ a $+$.` }],
    seconds: level === 1 ? 120 : level === 2 ? 170 : 220,
    hints: [HINT_CRIT, r`Con los números críticos como cortes, evalúa $f'$ en un valor de prueba de cada intervalo (por ejemplo $f'(${fmt.num(t0)})$).`],
    solution: [
      step(r`Deriva para estudiar el signo de $f'$.`, r`f'(x) = ${dp.toLatex('x')}`, { prompt: r`¿Cuál es $f'(x)$?`, answer: ans.expr(dp.toExpr()) }),
      step(r`Halla los números críticos: resuelve $f'(x) = 0$. Como $f$ es un polinomio, no hay puntos donde $f'$ no exista.`, r`${dp.toLatex('x')} = ${facLatex(lead, roots)} = 0 \;\Rightarrow\; ${eqList(roots)}`, {
        prompt: r`¿Cuál es el menor número crítico?`,
        answer: ans.num(roots[0]),
      }),
      step(
        r`Evalúa $f'$ en un valor de prueba de cada intervalo para ver su signo.`,
        undefined,
        { prompt: r`¿Cuánto vale $f'(${fmt.num(t0)})$?`, answer: ans.num(dp.eval(t0).toNumber()) },
        signTable({ pieces, fn: (x) => dp.eval(x), symbol: `f'`, pos: r`$f$ crece`, neg: r`$f$ decrece`, last: r`$f$` }),
      ),
      classSteps(cls, 'zero'),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: f′ dada                                                        */
/* -------------------------------------------------------------------------- */

function derivadaDada(rng: Rng, level: Level): Problem {
  let rootsM: number[]; // con multiplicidad
  let lead: number;
  if (level === 1) {
    const a = rng.int(-4, 1);
    rootsM = [a, a + rng.int(2, 5)];
    lead = rng.pick([1, 2, 3, -1, -2]);
  } else {
    const pool = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
    const s = rng.shuffle([...pool]).slice(0, 3).sort((u, v) => u - v);
    lead = rng.pick(level === 2 ? [1, 2, -1, -2] : [1, 2, 3, -1, -2, -3]);
    const rep = rng.int(0, 2); // índice de la raíz repetida
    rootsM = [...s.slice(0, rep + 1), ...s.slice(rep)];
    if (level === 2 && rng.bool(0.5)) rootsM = s.slice(0, 2);
  }
  const dp = Poly.fromRoots(rootsM, lead);
  const distinct = [...new Set(rootsM)].sort((u, v) => u - v);
  const { pieces, cls } = classify(distinct, (t) => dp.eval(t).sign());
  const t0 = testPoint(pieces[0].lo, pieces[0].hi);
  const fact = facLatex(lead, rootsM);
  const answerParts: [string, ReturnType<typeof ans.set>][] = [
    [r`Máximo local en`, ans.set(cls.max, { label: 'x' })],
    [r`Mínimo local en`, ans.set(cls.min, { label: 'x' })],
  ];
  const hasMax = cls.max.length > 0;
  const hasMin = cls.min.length > 0;
  // Con raíces simples y repetidas siempre hay al menos un máximo y un mínimo si hay dos raíces simples; si no, se pregunta lo que existe.
  const useBoth = hasMax && hasMin;
  const noteRep = cls.none.length ? r` En $x = ${listText(cls.none)}$ el factor está al cuadrado, así que $f'$ **no cambia de signo**: no es extremo.` : '';
  return {
    variant: 'derivada-dada',
    statement: r`Una función $f$ es continua en todos los reales y su derivada es $f'(x) = ${fact}$. Halla los valores de $x$ donde $f$ tiene un máximo local y donde tiene un mínimo local.${useBoth ? '' : ' Si no hay ninguno, escribe «sin solución».'} Si hay varios, sepáralos con comas.`,
    answer: ans.multi(
      answerParts.map(([lbl, a], i) => [lbl, (i === 0 ? !hasMax : !hasMin) ? ans.noSolution() : a]),
    ),
    oracle: [
      ...(hasMax ? [{ kind: 'roots' as const, lhs: scaled(dp.toExpr()), part: 0 }] : []),
      ...(hasMin ? [{ kind: 'roots' as const, lhs: scaled(dp.toExpr()), part: 1 }] : []),
    ],
    traps: cls.none.length
      ? [{ answer: [csv([...cls.max, ...cls.none].sort((u, v) => u - v)), csv(cls.min)], message: r`Que $f'(x) = 0$ no basta: en $x = ${listText(cls.none)}$ el signo de $f'$ **no cambia** (factor al cuadrado), así que no es máximo ni mínimo.` }]
      : [{ answer: [csv(cls.min), csv(cls.max)], message: r`Están intercambiados: máximo si $f'$ pasa de $+$ a $-$; mínimo si pasa de $-$ a $+$.` }],
    seconds: level === 1 ? 100 : 170,
    hints: [r`Los números críticos son los valores donde cada factor de $f'$ vale $0$. Mira qué signo tiene $f'$ en cada intervalo que forman.`, r`Un factor elevado a una potencia **par** no cambia el signo de $f'$ al pasar por su raíz; uno elevado a una potencia impar sí.`],
    solution: [
      step(r`Los números críticos son los ceros de $f'$ (no hay valores donde $f'$ no exista).`, r`${fact} = 0 \;\Rightarrow\; ${eqList(distinct)}`, {
        prompt: r`¿Cuál es el menor número crítico?`,
        answer: ans.num(distinct[0]),
      }),
      step(
        r`Estudia el signo de $f'$ en cada intervalo con un valor de prueba.`,
        undefined,
        { prompt: r`¿Cuánto vale $f'(${fmt.num(t0)})$?`, answer: ans.num(dp.eval(t0).toNumber()) },
        signTable({ pieces, fn: (x) => dp.eval(x), symbol: `f'`, pos: r`$f$ crece`, neg: r`$f$ decrece`, last: r`$f$` }),
      ),
      classSteps(cls, 'both'),
      step(r`Resume la respuesta.${noteRep}`, r`\text{máximo: } ${hasMax ? `x = ${listText(cls.max)}` : r`\text{ninguno}`}; \quad \text{mínimo: } ${hasMin ? `x = ${listText(cls.min)}` : r`\text{ninguno}`}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: racional                                                       */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  const c = randomRat(rng, level);
  const { r1, r2, a } = c;
  const { pieces } = classify([r1, a, r2], (t) => c.dnum.eval(t).sign()); // a no es un número crítico, solo un corte
  const den = fmt.linear(1, -a, 'x');
  const y1 = 2 * r1;
  const y2 = 2 * r2;
  const t0 = testPoint(pieces[1].lo, pieces[1].hi);
  return {
    variant: 'racional',
    statement: r`Sea $f(x) = ${ratTex(c)}$. Halla el punto $(x, y)$ del máximo local y el del mínimo local de $f$.`,
    answer: ans.multi([
      [r`Máximo local`, ans.tuple([r1, y1], { brackets: 'paren' })],
      [r`Mínimo local`, ans.tuple([r2, y2], { brackets: 'paren' })],
    ]),
    oracle: [
      { kind: 'value', expr: `(${c.num.toExpr()})/(${fmt.num(1)}*x - (${a}))`, at: { x: r1 }, part: 0, component: 1 },
      { kind: 'value', expr: `(${c.num.toExpr()})/(${fmt.num(1)}*x - (${a}))`, at: { x: r2 }, part: 1, component: 1 },
    ],
    traps: [{ answer: [[String(y1), String(r1)], [String(y2), String(r2)]], message: r`Escribe primero la coordenada $x$ y luego la $y$: el punto es $(x, f(x))$.` }],
    seconds: level === 1 ? 190 : 230,
    hints: [
      r`Deriva con la regla del cociente. Los números críticos son los ceros del numerador de $f'$; $x = ${a}$ no es crítico porque $f$ no está definida ahí.`,
      r`Una vez que sepas en qué $x$ está cada extremo, sustituye en $f$ para obtener la coordenada $y$.`,
    ],
    solution: [
      step(r`Deriva con la regla del cociente.`, r`f'(x) = ${ratDTex(c)}`, {
        prompt: r`¿Cuál es el numerador de $f'(x)$ simplificado?`,
        answer: ans.expr(c.dnum.toExpr(), { form: 'expanded' }),
      }),
      step(
        r`Los números críticos son los ceros del numerador. El valor $x = ${a}$ anula el denominador: $f$ no está definida ahí y no es número crítico, pero sí separa intervalos.`,
        r`${c.dnum.toLatex('x')} = ${facLatex(1, [r1, r2])} = 0 \;\Rightarrow\; ${eqList([r1, r2])}`,
      ),
      step(
        r`Estudia el signo de $f'$ (el denominador $\left(${den}\right)^{2}$ siempre es positivo, así que lo decide el numerador).`,
        undefined,
        { prompt: r`¿Cuánto vale $f'(${fmt.num(t0)})$?`, answer: ans.frac(ratDAt(c, t0)) },
        signTable({ pieces, fn: (x) => ratDAt(c, x), symbol: `f'`, pos: r`$f$ crece`, neg: r`$f$ decrece`, last: r`$f$` }),
      ),
      step(
        r`En $x = ${r1}$, $f'$ pasa de $+$ a $-$: máximo local. En $x = ${r2}$, pasa de $-$ a $+$: mínimo local. Calcula la coordenada $y$ sustituyendo en $f$.`,
        r`f(${r1}) = \frac{${fmt.num(r1 * r1)} - ${fmt.paren(r1 * r2)}}{${fmt.num(r1)} - ${fmt.paren(a)}} = ${y1}, \qquad f(${r2}) = \frac{${fmt.num(r2 * r2)} - ${fmt.paren(r1 * r2)}}{${fmt.num(r2)} - ${fmt.paren(a)}} = ${y2}`,
        { prompt: r`¿Cuánto vale $f(${r2})$?`, answer: ans.num(y2) },
      ),
      step(r`Escribe los puntos.`, r`\text{máximo local } (${r1}, ${y1}); \qquad \text{mínimo local } (${r2}, ${y2})`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tabla de signos                                                */
/* -------------------------------------------------------------------------- */

function tablaSignos(rng: Rng, level: Level): Problem {
  const c = rng.int(-4, 4);
  const pattern = rng.pick<[1 | -1, 1 | -1]>([
    [1, -1],
    [-1, 1],
    [1, 1],
    [-1, -1],
  ]);
  // En el nivel 3, f′ puede no existir en c (cúspide o pico): sigue siendo continua.
  const noExist = level === 3 && rng.bool(0.5);
  const kind = pattern[0] > 0 && pattern[1] < 0 ? 0 : pattern[0] < 0 && pattern[1] > 0 ? 1 : 2;
  const hasLeftover = level >= 2;
  const d = hasLeftover ? rng.pick([-1, 1]) : 0; // otro número crítico a un lado que no se pregunta
  const other = d === 0 ? null : d > 0 ? c + rng.int(2, 3) : c - rng.int(2, 3);
  const mark = (sg: number): string => (sg > 0 ? '$+$' : '$-$');
  const sym = (sg: number): string => (sg > 0 ? r`$f$ crece` : r`$f$ decrece`);
  let rows: string[][];
  if (other === null) {
    rows = [
      [`$(-\\infty, ${c})$`, mark(pattern[0]), sym(pattern[0])],
      [`$(${c}, \\infty)$`, mark(pattern[1]), sym(pattern[1])],
    ];
  } else if (other > c) {
    const mid = pattern[1];
    rows = [
      [`$(-\\infty, ${c})$`, mark(pattern[0]), sym(pattern[0])],
      [`$(${c}, ${other})$`, mark(mid), sym(mid)],
      [`$(${other}, \\infty)$`, mark(-mid), sym(-mid)],
    ];
  } else {
    const mid = pattern[0];
    rows = [
      [`$(-\\infty, ${other})$`, mark(-mid), sym(-mid)],
      [`$(${other}, ${c})$`, mark(mid), sym(mid)],
      [`$(${c}, \\infty)$`, mark(pattern[1]), sym(pattern[1])],
    ];
  }
  const OPTS = [r`Máximo local en $x = ${c}$`, r`Mínimo local en $x = ${c}$`, r`Ni máximo ni mínimo en $x = ${c}$`, r`No se puede saber con esa información`];
  const correct = kind;
  const why =
    kind === 0
      ? r`$f'$ pasa de $+$ a $-$ en $x = ${c}$: $f$ sube y luego baja, así que es un **máximo local**.`
      : kind === 1
        ? r`$f'$ pasa de $-$ a $+$ en $x = ${c}$: $f$ baja y luego sube, así que es un **mínimo local**.`
        : r`$f'$ tiene el mismo signo a ambos lados de $x = ${c}$: $f$ sigue ${pattern[0] > 0 ? 'creciendo' : 'decreciendo'} y **no hay extremo** local ahí.`;
  const extraTxt = noExist ? r` ($f'(${c})$ no existe, pero $f$ es continua en $x = ${c}$)` : r` ($f'(${c}) = 0$)`;
  return {
    variant: 'tabla-signos',
    statement: r`Una función $f$ es continua en todos los reales y $x = ${c}$ es un número crítico${extraTxt}. La tabla muestra el signo de $f'$ en cada intervalo${other === null ? '' : ` (el otro valor, $x = ${other}$, también es crítico)`}. ¿Qué ocurre en $x = ${c}$?`,
    figure: table({ headers: [r`Intervalo`, r`Signo de $f'$`, r`$f$`], rows, alt: 'Tabla con el signo de la derivada de f en cada intervalo y si f crece o decrece.' }),
    answer: ans.choice(OPTS, correct, { fixedOrder: true }),
    seconds: 70,
    hints: [r`Fíjate solo en los dos intervalos que **tocan** $x = ${c}$ y compara sus signos.`, r`De $+$ a $-$: máximo. De $-$ a $+$: mínimo. Mismo signo: ni lo uno ni lo otro.`],
    solution: [
      step(r`Ubica $x = ${c}$ en la tabla y mira el signo de $f'$ justo a su izquierda y justo a su derecha.`, r`\text{izquierda: } ${pattern[0] > 0 ? '+' : '-'}; \qquad \text{derecha: } ${pattern[1] > 0 ? '+' : '-'}`),
      step(r`Aplica el criterio de la primera derivada. Como $f$ es continua en $x = ${c}$, el cambio de signo basta para decidir.`, undefined, undefined),
      step(why),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/primera-derivada',

  lesson: {
    intro: r`Un número crítico $c$ es un candidato a extremo, pero no siempre lo es. El **criterio de la primera derivada** lo decide mirando el signo de $f'$ a ambos lados de $c$: si $f'$ pasa de positiva a negativa, $f$ sube y luego baja y hay un **máximo local**; si pasa de negativa a positiva, hay un **mínimo local**; si no cambia de signo, no hay extremo.`,

    visual: {
      text: r`La curva es $f(x) = x^{3} - 3x$. A la izquierda de $x = -1$ la curva \verde{sube} ($f' > 0$) y a la derecha \rojo{baja} ($f' < 0$): el signo pasa de $+$ a $-$ y el punto \naranja{naranja} es un **máximo local**. Después, en $x = 1$, el signo pasa de $-$ a $+$: la curva baja y vuelve a subir, y el punto \morado{morado} es un **mínimo local**. En la segunda gráfica, $f(x) = x^{3}$ tiene $f'(0) = 0$ pero la curva sigue \verde{subiendo} a ambos lados: no hay extremo.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 4],
            fns: [
              { expr: 'x^3 - 3x', color: 'verde', domain: [-2.2, -1] },
              { expr: 'x^3 - 3x', color: 'rojo', domain: [-1, 1] },
              { expr: 'x^3 - 3x', color: 'verde', domain: [1, 2.2] },
            ],
            points: [
              { x: -1, y: 2, color: 'naranja', label: r`\text{máx. } (-1, 2)` },
              { x: 1, y: -2, color: 'morado', label: r`\text{mín. } (1, -2)` },
            ],
            alt: 'Gráfica de una cúbica que sube en verde hasta un máximo local en el punto menos uno coma dos, baja en rojo hasta un mínimo local en el punto uno coma menos dos y vuelve a subir en verde.',
          }),
          caption: r`\verde{$f' > 0$} a la izquierda de $-1$, \rojo{$f' < 0$} entre $-1$ y $1$, \verde{$f' > 0$} a la derecha de $1$.`,
        },
        {
          figure: graph({
            x: [-2, 2],
            y: [-4, 4],
            fns: [{ expr: 'x^3', color: 'verde' }],
            points: [{ x: 0, y: 0, color: 'gris', label: r`f'(0) = 0` }],
            alt: 'Gráfica de equis al cubo: sube siempre, con una tangente horizontal momentánea en el origen, donde no hay máximo ni mínimo.',
          }),
          caption: r`En $x = 0$, $f'(0) = 0$ pero el signo de $f'$ no cambia: no hay extremo.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando una función tiene un número crítico, hay que decidir qué tipo de punto es. Piensa en caminar sobre la gráfica de izquierda a derecha. ' +
        'Si antes del punto ibas subiendo y después empiezas a bajar, acabas de pasar por la cima de una colina: es un máximo local. En términos de la derivada, la derivada pasó de positiva a negativa. ' +
        'Si antes ibas bajando y después subes, estás en el fondo de un valle: es un mínimo local. La derivada pasó de negativa a positiva. ' +
        'Y si antes y después sigues en la misma dirección, subiendo o bajando, solo hubo un momento plano y no hay ni cima ni valle. ' +
        'Entonces el método es: primero derivas, segundo encuentras los números críticos, tercero pruebas un valor en cada intervalo para saber el signo de la derivada, y cuarto comparas los signos que quedan a cada lado de cada número crítico. ' +
        'Y si te piden el punto completo, no olvides sustituir en la función original para obtener la altura.',
      mnemonic: 'De más a menos, cima; de menos a más, valle.',
      selfTalk: '¿Qué cambia en el signo de la derivada cuando pasas por una cima, y qué cambia cuando pasas por un valle?',
    },

    reading: {
      text: r`**Criterio de la primera derivada.** Sea $c$ un número crítico de $f$ y $f$ continua en $c$.

- Si $f'(x) > 0$ a la izquierda de $c$ y $f'(x) < 0$ a la derecha (cerca de $c$), $f$ tiene un **máximo local** en $c$.
- Si $f'(x) < 0$ a la izquierda y $f'(x) > 0$ a la derecha, $f$ tiene un **mínimo local** en $c$.
- Si $f'$ tiene el mismo signo a ambos lados, $f$ **no** tiene extremo local en $c$.

**Procedimiento.**

1. Calcula $f'(x)$.
2. Halla los números críticos ($f'(x) = 0$ o $f'(x)$ no existe, con $x$ en el dominio de $f$).
3. Divide la recta con esos números (y con los valores fuera del dominio) y evalúa el signo de $f'$ en un valor de prueba de cada intervalo.
4. Compara los signos a los lados de cada número crítico y clasifícalo.
5. Si piden el punto, calcula $f(c)$.

**Notas.**

- Un número crítico en el que $f'(c) = 0$ no siempre es extremo: $f(x) = x^{3}$ en $x = 0$.
- Un factor $(x - c)^{2}$ en $f'$ no cambia el signo de $f'$ en $c$.
- Un valor fuera del dominio no puede ser extremo, aunque separe intervalos.
- Son extremos **locales**: solo comparan con los puntos cercanos.`,
      terms: [
        { term: 'Máximo local', def: r`Punto donde $f(c) \ge f(x)$ para todo $x$ cercano a $c$.` },
        { term: 'Mínimo local', def: r`Punto donde $f(c) \le f(x)$ para todo $x$ cercano a $c$.` },
        { term: 'Número crítico', def: r`Valor $c$ del dominio de $f$ donde $f'(c) = 0$ o $f'(c)$ no existe.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica de $f(x) = x^{3} - 3x$ el punto \rojo{rojo} se mueve con $h$ y la recta \naranja{naranja} es su tangente. **Recorre** $h$ de $-2$ a $2$ y observa la lectura de $f'(h)$. Antes de mover el deslizador, **predice**: ¿en qué valores de $h$ cambiará de signo? Anota en un papel los dos valores de $h$ donde $f'(h) = 0$ y, para cada uno, el signo de $f'$ **antes** y **después**. ¿Cuál es máximo y cuál es mínimo? Luego usa $k$ para mover la gráfica hacia arriba y comprueba que los números críticos no cambian.`,
      explore: {
        params: [
          { name: 'h', label: 'h', min: -2, max: 2, step: 0.25, value: -2 },
          { name: 'k', label: 'k', min: -2, max: 2, step: 0.5, value: 0 },
        ],
        graph: graph({
          x: [-3, 3],
          y: [-5, 5],
          fns: [
            { expr: 'x^3 - 3x + k', color: 'azul' },
            { expr: '(h^3 - 3*h + k) + (3*h^2 - 3)*(x - h)', color: 'naranja', domain: [-3, 3] },
          ],
          points: [{ x: 'h', y: 'h^3 - 3*h + k', color: 'rojo' }],
          alt: 'Gráfica de una cúbica azul con un punto rojo móvil y su recta tangente naranja.',
        }),
        readouts: [
          { label: r`$f'(h) = 3h^{2} - 3$`, expr: '3*h^2 - 3', decimals: 2 },
          { label: r`$f(h)$`, expr: 'h^3 - 3*h + k', decimals: 2 },
        ],
        prompt: r`Cuando $f'(h)$ pasa de positiva a negativa, la tangente \naranja{naranja} pasa de subir a bajar: es un máximo. Cuando pasa de negativa a positiva: un mínimo.`,
      },
    },

    formulas: [
      r`f' \text{ pasa de } + \text{ a } - \text{ en } c \;\Rightarrow\; \text{máximo local en } c`,
      r`f' \text{ pasa de } - \text{ a } + \text{ en } c \;\Rightarrow\; \text{mínimo local en } c`,
      r`f' \text{ no cambia de signo en } c \;\Rightarrow\; \text{no hay extremo en } c`,
    ],

    mistakes: [
      {
        wrong: r`Para $f(x) = x^{3}$: «$f'(0) = 0$, así que hay un extremo en $x = 0$»`,
        right: r`$f'(x) = 3x^{2} \ge 0$ no cambia de signo: no hay extremo en $0$.`,
        why: r`Un número crítico es solo un candidato. Hay que comprobar el signo de $f'$ a ambos lados.`,
      },
      {
        wrong: r`«Hay un máximo local en $x = 2$ porque $f'(2) = 0$ y a la izquierda $f' < 0$ y a la derecha $f' > 0$»`,
        right: r`De $-$ a $+$ es un **mínimo** local.`,
        why: r`Con $f' < 0$ la curva baja y con $f' > 0$ sube: baja y luego sube forma un valle (mínimo).`,
      },
      {
        wrong: r`Dar solo $x = -1$ como respuesta cuando piden el máximo local de $f(x) = x^{3} - 3x$`,
        right: r`Si piden el punto, $(-1, 2)$: $f(-1) = (-1)^{3} - 3(-1) = 2$.`,
        why: r`La coordenada $x$ dice dónde ocurre el extremo y la coordenada $y$ es su valor $f(c)$; hay que sustituir en $f$, no en $f'$.`,
      },
    ],

    realWorld: r`Para saber en qué momento la ganancia de un producto deja de aumentar y empieza a disminuir basta ver dónde la derivada de la ganancia pasa de positiva a negativa: ahí está el máximo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'derivada-dada':
        return derivadaDada(rng, level);
      case 'racional':
        return racional(rng, level);
      case 'tabla-signos':
        return tablaSignos(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});

void polyFromDeriv;
void table;
