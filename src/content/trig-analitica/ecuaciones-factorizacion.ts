/**
 * Ecuaciones trigonométricas por factorización: factor común, trinomios de tipo cuadrático,
 * diferencia de cuadrados y agrupación; luego, ecuaciones básicas para cada factor.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  FN_TEX,
  VALS,
  caseSteps,
  fnEx,
  fnOf,
  iv,
  mergeStep,
  refAngle,
  rv,
  setAnswer,
  uniqSorted,
  valAnswer,
  type TFn,
  type TVal,
} from './_trig-analitica-b';

const VARIANTS = ['factor-comun', 'trinomio', 'cuadrado', 'agrupacion'] as const;
type Variant = (typeof VARIANTS)[number];

const FORMAT = r`Escribe las soluciones exactas, en radianes y separadas por comas.`;

/** `\sen^{2} x` */
const sq = (fn: TFn): string => `${FN_TEX[fn]}^{2} x`;

/** Une las soluciones de varios casos (sin repetir). */
function union(parts: Frac[][]): Frac[] {
  return uniqSorted(parts.flat());
}

/** Valores de seno/coseno con |v| < 1 y v ≠ 0 (ni sobre los ejes). */
const innerSC = (rational: boolean): TVal[] =>
  VALS.sen.filter((v) => Math.abs(v.num) > 1e-9 && Math.abs(v.num) < 1 - 1e-9 && (!rational || v.rat));

/* -------------------------------------------------------------------------- */
/*  Variante 1: factor común                                                   */
/* -------------------------------------------------------------------------- */

function factorComun(rng: Rng, level: Level): Problem {
  let f: TFn = 'sen';
  let g: TFn = 'cos';
  let v: TVal = rv(1, 2);
  for (let i = 0; i < 100; i++) {
    f = rng.pick(['sen', 'cos'] as const);
    if (level === 3 && f === 'sen' && rng.bool(0.3)) g = 'tan';
    else g = rng.pick(['sen', 'cos'] as const);
    if (level === 1 && g === f) continue;
    if (g === 'tan') v = rng.pick(VALS.tan.filter((x) => refAngle('tan', x) !== null));
    else v = rng.pick(innerSC(level === 1));
    break;
  }
  const F = fnOf(f);
  const G = fnOf(g);
  const rad = v.rat ? '' : `\\sqrt{${v.parts!.m}}`;
  // Segundo factor: a·G + b = 0 con G = v.
  const a = v.rat ? v.frac!.d : v.parts!.d;
  const bRat = v.rat ? -v.frac!.n : 0;
  const bRad = v.rat ? 0 : -v.parts!.s * v.parts!.c;
  const second = fmt.terms([[a, G], [bRat, ''], [bRad, rad]]);
  const prodBody = f === g ? sq(f) : `${F}${FN_TEX[g]} x`;
  // Segundo sumando del producto expandido: (b)·F (con la raíz, si la hay).
  const coef2 = v.rat ? bRat : bRad;
  const body2 = v.rat ? F : `${rad}${F}`;
  const sides = level >= 2 && rng.bool(0.5);
  const lhs = sides ? fmt.terms([[a, prodBody]]) : fmt.terms([[a, prodBody], [coef2, body2]]);
  const rhs = sides ? fmt.terms([[-coef2, body2]]) : '0';

  const fe = fnEx(f, 'x');
  const ge = fnEx(g, 'x');
  const lhsEx = v.rat
    ? `(${a})*${fe}*${ge}+(${bRat})*${fe}`
    : `(${a})*${fe}*${ge}+(${bRad})*sqrt(${v.parts!.m})*${fe}`;

  const caseF = caseSteps(f, rv(0));
  const caseG = caseSteps(g, v);
  const angles = union([caseF.angles, caseG.angles]);
  const steps: SolutionStep[] = [];
  if (sides) {
    steps.push(
      step(
        r`Pasa todos los términos al lado izquierdo para que el derecho sea $0$. **No dividas** entre $${F}$: perderías las soluciones donde $${F} = 0$.`,
        r`${fmt.terms([[a, prodBody], [coef2, body2]])} = 0`,
      ),
    );
  }
  steps.push(
    step(
      r`Saca $${F}$ como factor común.`,
      r`${F}\left(${second}\right) = 0`,
    ),
    step(
      r`Un producto vale $0$ solo si algún factor vale $0$. Iguala cada factor a $0$ y despeja: te quedan dos ecuaciones básicas.`,
      r`${F} = 0 \qquad \text{o} \qquad ${G} = ${v.tex}`,
      { prompt: r`Al resolver el segundo factor, ¿cuánto vale $${G}$?`, answer: valAnswer(v) },
    ),
    ...caseF.steps,
    ...caseG.steps,
    mergeStep(angles),
  );
  return {
    variant: 'factor-comun',
    statement: r`Resuelve en el intervalo $[0, 2\pi)$: $${lhs} = ${rhs}$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: '0', var: 'x' },
    seconds: 110,
    hints: [
      r`Pasa todo a un lado para que el otro valga $0$ y busca un factor que aparezca en todos los términos.`,
      r`Después de factorizar, iguala a $0$ cada factor y resuelve cada ecuación en $[0, 2\pi)$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: trinomio de tipo cuadrático                                    */
/* -------------------------------------------------------------------------- */

function trinomio(rng: Rng, level: Level): Problem {
  let g: TFn = 'sen';
  let v1: TVal = rv(1, 2);
  let v2: TVal = rv(-1);
  const extraneous = level >= 2 && rng.bool(level === 2 ? 0.2 : 0.4);
  for (let i = 0; i < 200; i++) {
    g = rng.pick(['sen', 'cos'] as const);
    const pool: TVal[] = [rv(1, 2), rv(-1, 2), rv(1), rv(-1)];
    v1 = rng.pick(pool);
    if (extraneous) {
      v2 = rng.pick([rv(2), rv(-2)]);
    } else {
      v2 = rng.pick(pool);
    }
    if (Math.abs(v1.num - v2.num) < 1e-9 || Math.abs(v1.num + v2.num) < 1e-9) continue;
    break;
  }
  const p1 = v1.frac!.d;
  const r1 = v1.frac!.n;
  const p2 = v2.frac!.d;
  const r2 = v2.frac!.n;
  const A = p1 * p2;
  const Bc = -(p1 * r2 + p2 * r1);
  const Cc = r1 * r2;
  const G = fnOf(g);
  const ge = fnEx(g, 'x');
  const sides = level === 3 && rng.bool(0.5);
  const full = fmt.terms([[A, sq(g)], [Bc, G], [Cc, '']]);
  const lhs = sides ? fmt.terms([[A, sq(g)]]) : full;
  const rhs = sides ? fmt.terms([[-Bc, G], [-Cc, '']]) : '0';
  const factors = r`\left(${fmt.terms([[p1, G], [-r1, '']])}\right)\left(${fmt.terms([[p2, G], [-r2, '']])}\right)`;

  const c1 = caseSteps(g, v1);
  const c2 = caseSteps(g, v2);
  const angles = union([c1.angles, c2.angles]);
  const steps: SolutionStep[] = [];
  if (sides) {
    steps.push(step(r`Pasa todos los términos al lado izquierdo para que el derecho sea $0$.`, `${full} = 0`));
  }
  steps.push(
    step(
      r`Es un trinomio de segundo grado en $${G}$. Trata a $${G}$ como una sola variable y factoriza el trinomio.`,
      `${factors} = 0`,
    ),
    step(
      r`Iguala cada factor a $0$ y despeja $${G}$.`,
      r`${G} = ${v1.tex} \qquad \text{o} \qquad ${G} = ${v2.tex}`,
      { prompt: r`¿Qué valores puede tomar $${G}$? Escríbelos separados por comas.`, answer: ans.set([v1.expr, v2.expr], { label: G }) },
    ),
    ...c1.steps,
    ...c2.steps,
    mergeStep(angles),
  );
  const hints = [
    r`Escribe $u = ${G}$ y factoriza $${fmt.terms([[A, 'u^{2}'], [Bc, 'u'], [Cc, '']])}$ como un trinomio cualquiera.`,
    extraneous
      ? r`Antes de buscar ángulos, comprueba que cada valor de $${G}$ sea posible: ${g === 'sen' ? 'el seno' : 'el coseno'} solo toma valores entre $-1$ y $1$.`
      : r`Cada factor igual a $0$ da una ecuación básica que se resuelve con el ángulo de referencia.`,
  ];
  return {
    variant: 'trinomio',
    statement: r`Resuelve en el intervalo $[0, 2\pi)$: $${lhs} = ${rhs}$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: { kind: 'roots', lhs: `(${A})*${ge}^2+(${Bc})*${ge}+(${Cc})`, rhs: '0', var: 'x' },
    seconds: 130,
    hints,
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: g² = k (diferencia de cuadrados)                               */
/* -------------------------------------------------------------------------- */

function cuadrado(rng: Rng, level: Level): Problem {
  const g = rng.pick(['sen', 'cos', 'tan', 'sen', 'cos'] as const);
  // k = g² y v = √k > 0.
  const table_: [Frac, TVal][] =
    g === 'tan'
      ? [
          [Frac.of(1), rv(1)],
          [Frac.of(3), iv(1, 1, 3, 1)],
          [Frac.of(1, 3), iv(1, 1, 3, 3)],
        ]
      : [
          [Frac.of(1, 4), rv(1, 2)],
          [Frac.of(1, 2), iv(1, 1, 2, 2)],
          [Frac.of(3, 4), iv(1, 1, 3, 2)],
          ...(level >= 2 ? ([[Frac.of(1), rv(1)]] as [Frac, TVal][]) : []),
        ];
  const [k, v] = rng.pick(table_);
  const t = level === 1 ? 1 : rng.pick([1, 2, 3]);
  const A = k.d * t;
  const C0 = k.n * t; // A·k
  const B = level === 3 ? rng.intNZ(-4, 4) : 0;
  const G = fnOf(g);
  const ge = fnEx(g, 'x');
  const zeroForm = level >= 2 && B === 0 && rng.bool(0.5);

  let lhs: string;
  let rhs: string;
  if (zeroForm) {
    lhs = fmt.terms([[A, sq(g)], [-C0, '']]);
    rhs = '0';
  } else {
    lhs = fmt.terms([[A, sq(g)], [B, '']]);
    rhs = fmt.num(C0 + B);
  }
  const c1 = caseSteps(g, v);
  const negV = g === 'tan' ? (v.rat ? rv(-1) : iv(-1, 1, 3, v.parts!.d)) : v.rat ? rv(-v.frac!.n, v.frac!.d) : iv(-1, 1, v.parts!.m, v.parts!.d);
  const c2 = caseSteps(g, negV, 'x', refAngle(g, v) !== null);
  const angles = union([c1.angles, c2.angles]);

  const steps: SolutionStep[] = [];
  const needMove = zeroForm || B !== 0;
  const dividing = A !== 1;
  if (needMove) {
    steps.push(
      step(
        zeroForm
          ? r`Pasa el número al lado derecho.`
          : B > 0
            ? r`Resta $${B}$ en ambos lados.`
            : r`Suma $${-B}$ en ambos lados.`,
        `${fmt.terms([[A, sq(g)]])} = ${C0}`,
        dividing ? undefined : { prompt: r`¿Cuánto vale $${sq(g)}$?`, answer: ans.frac(k) },
      ),
    );
  }
  if (dividing) {
    steps.push(
      step(
        r`Divide ambos lados entre $${A}$ para dejar sola la función al cuadrado.`,
        r`${sq(g)} = ${fmt.num(k)}`,
        { prompt: r`¿Cuánto vale $${sq(g)}$?`, answer: ans.frac(k) },
      ),
    );
  }
  steps.push(
    step(
      r`Pasa $${fmt.num(k)}$ al lado izquierdo y factoriza como diferencia de cuadrados, $u^2 - w^2 = (u - w)(u + w)$ con $w = \sqrt{${fmt.num(k)}} = ${v.tex}$. Cada factor igual a $0$ da una ecuación básica.`,
      r`\left(${G} - ${v.tex}\right)\left(${G} + ${v.tex}\right) = 0 \;\Rightarrow\; ${G} = ${v.tex} \ \text{ o } \ ${G} = ${negV.tex}`,
      { prompt: r`¿Cuánto vale $\sqrt{${fmt.num(k)}}$?`, answer: valAnswer(v) },
    ),
    ...c1.steps,
    ...c2.steps,
    mergeStep(angles),
  );
  if (steps.length < 2) steps.unshift(step(r`Observa que la función aparece elevada al cuadrado.`));
  return {
    variant: 'cuadrado',
    statement: r`Resuelve en el intervalo $[0, 2\pi)$: $${lhs} = ${rhs}$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: { kind: 'roots', lhs: `(${A})*${ge}^2+(${zeroForm ? -C0 : B})`, rhs: zeroForm ? '0' : `${C0 + B}`, var: 'x' },
    seconds: 110,
    hints: [
      r`Despeja $${sq(g)}$ y pasa todo a un lado: es una diferencia de cuadrados.`,
      r`Al factorizar salen dos ecuaciones, una con el valor positivo y otra con el negativo: resuelve las dos.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: agrupación                                                     */
/* -------------------------------------------------------------------------- */

function agrupacion(rng: Rng, level: Level): Problem {
  const poolS = [rv(1, 2), rv(-1, 2), rv(1), rv(-1)];
  const poolC = level === 1 ? [rv(1), rv(-1)] : poolS;
  const vs = rng.pick(poolS);
  const vc = rng.pick(poolC);
  const ps = vs.frac!.d;
  const ns = vs.frac!.n;
  const pc = vc.frac!.d;
  const nc = vc.frac!.n;
  const A = ps * pc;
  const B = -ps * nc;
  const C = -ns * pc;
  const D = ns * nc;
  const S = r`\sen x`;
  const K = r`\cos x`;
  const Q = fmt.terms([[pc, K], [-nc, '']]);
  const grouped = fmt.terms([
    [ps, r`\sen x\left(${Q}\right)`],
    [-ns, r`\left(${Q}\right)`],
  ]);
  const cs = caseSteps('sen', vs);
  const cc = caseSteps('cos', vc);
  const angles = union([cs.angles, cc.angles]);
  return {
    variant: 'agrupacion',
    statement: r`Resuelve en el intervalo $[0, 2\pi)$: $${fmt.terms([[A, r`\sen x\cos x`], [B, S], [C, K], [D, '']])} = 0$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: { kind: 'roots', lhs: `(${A})*sin(x)*cos(x)+(${B})*sin(x)+(${C})*cos(x)+(${D})`, rhs: '0', var: 'x' },
    seconds: 150,
    hints: [
      r`Forma dos grupos de dos términos (el primero con el segundo, el tercero con el cuarto) y saca el factor común de cada grupo: deben quedar con el mismo binomio.`,
      r`Cuando tengas el binomio repetido, sácalo como factor común: te queda un producto igual a $0$.`,
    ],
    solution: [
      step(
        r`Agrupa los términos de dos en dos y saca el factor común de cada grupo. En ambos grupos debe quedar el mismo binomio.`,
        `${grouped} = 0`,
      ),
      step(
        r`Saca ese binomio como factor común: queda un producto de dos factores igual a $0$.`,
        r`\left(${fmt.terms([[ps, S], [-ns, '']])}\right)\left(${Q}\right) = 0`,
      ),
      step(
        r`Iguala cada factor a $0$ y despeja la función.`,
        r`\sen x = ${vs.tex} \qquad \text{o} \qquad \cos x = ${vc.tex}`,
        { prompt: r`Al igualar a $0$ el primer factor, ¿cuánto vale $\sen x$?`, answer: valAnswer(vs) },
      ),
      ...cs.steps,
      ...cc.steps,
      mergeStep(angles),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/ecuaciones-factorizacion',

  lesson: {
    intro: r`Cuando en una ecuación trigonométrica hay productos de funciones, o la función aparece al cuadrado, ya no se despeja: se **factoriza**. Funciona igual que en álgebra: si un producto vale cero, algún factor vale cero. Cada factor da una ecuación básica que ya sabes resolver en $[0, 2\pi)$, y la solución completa es la unión de todas.`,

    visual: {
      text: r`Mira la curva \azul{azul}: es el producto $\azul{y = \verde{\cos x}\cdot\naranja{(2\sen x - 1)}}$. Un producto es cero solo cuando alguno de sus factores es cero, así que la curva azul toca el eje en los ceros de la curva \verde{verde} ($\cos x$) **y** en los de la \naranja{naranja} ($2\sen x - 1$).

Los cuatro puntos \rojo{rojos} son las soluciones de $\cos x\,(2\sen x - 1) = 0$: del factor verde salen $\rojo{\tfrac{\pi}{2}}$ y $\rojo{\tfrac{3\pi}{2}}$; del naranja, $\rojo{\tfrac{\pi}{6}}$ y $\rojo{\tfrac{5\pi}{6}}$. La tabla resume las formas que verás y cómo atacar cada una.`,
      figures: [
        {
          figure: graph({
            x: [0, 6.2832],
            y: [-2.5, 2.5],
            piTicks: true,
            fns: [
              { expr: 'cos(x)', color: 'verde', dashed: true, label: r`\cos x` },
              { expr: '2sin(x) - 1', color: 'naranja', dashed: true, label: r`2\sen x - 1` },
              { expr: 'cos(x)*(2sin(x) - 1)', color: 'azul', label: r`\cos x\,(2\sen x - 1)` },
            ],
            points: [
              { x: 'pi/6', y: 0, color: 'rojo' },
              { x: 'pi/2', y: 0, color: 'rojo' },
              { x: '5pi/6', y: 0, color: 'rojo' },
              { x: '3pi/2', y: 0, color: 'rojo' },
            ],
            alt: `Tres curvas entre cero y dos pi: el coseno en verde punteado, la recta ondulada dos seno de equis menos uno en naranja punteado, y su producto en azul. La curva azul corta el eje horizontal en cuatro puntos rojos: pi sextos, pi medios, cinco pi sextos y tres pi medios.`,
          }),
          caption: r`El producto \azul{azul} se anula donde se anula el factor \verde{verde} o el \naranja{naranja}: la unión de sus ceros.`,
        },
        {
          figure: table({
            headers: [r`Forma`, r`Idea`, r`Ejemplo`],
            rows: [
              [r`Factor común`, r`Sacar el factor y igualar a $0$ cada parte`, r`$2\sen x\cos x - \cos x = 0$`],
              [r`Trinomio en una función`, r`Factorizar como $au^2 + bu + c$ con $u = \sen x$, $\cos x$ o $\tan x$`, r`$2\sen^2 x + \sen x - 1 = 0$`],
              [r`Diferencia de cuadrados`, r`$u^2 - w^2 = (u - w)(u + w)$`, r`$4\cos^2 x - 3 = 0$`],
              [r`Agrupación`, r`Sacar factor común por pares hasta repetir un binomio`, r`$2\sen x\cos x + 2\sen x - \cos x - 1 = 0$`],
            ],
            alt: `Tabla con cuatro tipos de ecuaciones factorizables, la idea para cada uno y un ejemplo.`,
          }),
          caption: r`Siempre pasas todo a un lado hasta tener $0$ al otro; después factorizas.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando una ecuación trigonométrica trae productos, o una función elevada al cuadrado, no la despejas: la factorizas. ' +
        'La idea es la de siempre: si un producto vale cero, alguno de sus factores vale cero. ' +
        'Por eso lo primero es pasar todo a un lado, de modo que el otro lado quede en cero. ' +
        'Después buscas el factor común, o factorizas el trinomio como si la función fuera una letra cualquiera, por ejemplo u. ' +
        'Cada factor se iguala a cero y te da una ecuación básica, de las que ya sabes resolver con el ángulo de referencia. ' +
        'Al final juntas todas las soluciones. ' +
        'Dos cuidados importantes. Primero, nunca dividas entre una función: si la cancelas, pierdes las soluciones donde valía cero. ' +
        'Segundo, revisa que cada valor sea posible: el seno y el coseno nunca valen dos ni menos dos, así que esa rama se descarta.',
      mnemonic: 'Todo a un lado, factoriza, cada factor a cero.',
      selfTalk: 'Explica en voz alta por qué no debes dividir entre coseno de equis en una ecuación como dos seno por coseno igual a coseno.',
    },

    reading: {
      text: r`**Definición.** Una ecuación trigonométrica se resuelve *por factorización* cuando, tras pasar todos los términos a un lado, la expresión puede escribirse como un producto de factores igual a $0$. Se apoya en la **propiedad del producto nulo**: $ab = 0 \Rightarrow a = 0$ o $b = 0$.

**Procedimiento.**

1. Pasa todos los términos a un lado para que el otro sea $0$. **No canceles** factores con variable.
2. Factoriza: factor común, diferencia de cuadrados, agrupación o, si es un trinomio en una sola función, trátalo como $au^2 + bu + c$ con $u = \sen x$ (o $\cos x$, $\tan x$).
3. Iguala a $0$ cada factor y despeja la función.
4. Resuelve cada ecuación básica en $[0, 2\pi)$ con el ángulo de referencia y los cuadrantes.
5. Descarta los valores imposibles (por ejemplo, $\sen x = -2$ no tiene solución) y reúne todas las soluciones, sin repetir.

**Notas.**

- Las ecuaciones con $\sen^2 x$ o $\cos^2 x$ y una sola función se tratan como cuadráticas en esa función; con $\cos^2 x$ y $\sen x$ a la vez hace falta una identidad (otro tema).
- Un producto igual a un número distinto de $0$ no se separa: primero se pasa el número al otro lado.
- Un mismo ángulo puede salir de dos factores; en la lista final aparece una sola vez.`,
      terms: [
        { term: 'Propiedad del producto nulo', def: r`Si $ab = 0$, entonces $a = 0$ o $b = 0$.` },
        { term: 'Ecuación de tipo cuadrático', def: r`Ecuación que, al llamar $u$ a una función trigonométrica, queda como $au^2 + bu + c = 0$.` },
        { term: 'Solución extraña', def: r`Valor que sale del álgebra pero no es posible para la función, como $\sen x = -2$; se descarta.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración tienes el producto $\cos x\,(2\sen x - c)$ y sus dos factores. **Predice primero** cuántos ceros tendrá el producto cuando $c = 1$ (cuenta los de cada factor). Luego mueve el deslizador $c$ y haz esto: 1) anota para cada valor de $c$ cuántas veces corta el eje la curva azul; 2) encuentra los valores de $c$ en los que el factor naranja tiene un solo cero y en los que no tiene ninguno; 3) comprueba que los ceros del factor verde nunca cambian. ¿Cuántos ceros tiene el producto en cada caso? ¿Qué valor de $\sen x$ anula el factor naranja?`,
      explore: {
        params: [{ name: 'c', label: 'c', min: -2.5, max: 2.5, step: 0.5, value: 1 }],
        graph: graph({
          x: [0, 6.2832],
          y: [-5, 5],
          piTicks: true,
          fns: [
            { expr: 'cos(x)', color: 'verde', dashed: true },
            { expr: '2sin(x) - c', color: 'naranja', dashed: true },
            { expr: 'cos(x)*(2sin(x) - c)', color: 'azul' },
          ],
          alt: `Tres curvas entre cero y dos pi: el coseno en verde, la curva naranja dos seno de equis menos c que sube o baja según c, y su producto en azul.`,
        }),
        readouts: [
          { label: r`Valor de $\sen x$ que anula el factor naranja ($c/2$)`, expr: 'c/2', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} corta el eje en los ceros del factor \verde{verde} y del \naranja{naranja}. ¿Qué pasa con los cortes cuando $c/2$ sale del intervalo $[-1, 1]$?`,
      },
    },

    formulas: [
      r`ab = 0 \;\Rightarrow\; a = 0 \ \text{ o } \ b = 0`,
      r`u^{2} - w^{2} = (u - w)(u + w)`,
      r`a u^{2} + b u + c = 0 \ \text{ con } \ u = \sen x,\ \cos x \text{ o } \tan x`,
    ],

    mistakes: [
      {
        wrong: r`$2\sen x\cos x = \cos x \Rightarrow 2\sen x = 1$`,
        right: r`$\cos x\,(2\sen x - 1) = 0 \Rightarrow \cos x = 0$ o $\sen x = \tfrac12$`,
        why: r`Al dividir entre $\cos x$ se pierden las soluciones donde $\cos x = 0$ ($\tfrac{\pi}{2}$ y $\tfrac{3\pi}{2}$). Pasa todo a un lado y saca el factor común.`,
      },
      {
        wrong: r`$(\sen x - 1)(2\cos x - 1) = 1 \Rightarrow \sen x - 1 = 1$ o $2\cos x - 1 = 1$`,
        right: r`Desarrolla, pasa el $1$ al otro lado y vuelve a factorizar.`,
        why: r`La propiedad del producto nulo solo funciona cuando el producto es **cero**. Si el producto vale otro número, sus factores pueden valer muchas combinaciones.`,
      },
      {
        wrong: r`$2\sen^2 x + 3\sen x - 2 = 0 \Rightarrow \sen x = \tfrac12$ o $\sen x = -2$, y $x = \dots$ para ambos`,
        right: r`Solo $\sen x = \tfrac12$; $\sen x = -2$ se descarta.`,
        why: r`El seno nunca sale de $[-1, 1]$. Después de factorizar, revisa que cada valor sea posible antes de buscar ángulos.`,
      },
    ],

    realWorld: r`Factorizar ecuaciones trigonométricas aparece al analizar cuándo se anula una señal que es producto de dos oscilaciones (por ejemplo, una onda modulada por otra): los instantes de silencio son los ceros de cada factor.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'trinomio':
        return trinomio(rng, level);
      case 'cuadrado':
        return cuadrado(rng, level);
      case 'agrupacion':
        return agrupacion(rng, level);
      default:
        return factorComun(rng, level);
    }
  },
});
