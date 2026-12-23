/**
 * Intervalos de crecimiento y decrecimiento: el signo de f′ en cada tramo.
 */
import { defineTopic, r, ans, step, fmt, graph, numberline, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep, StudentAnswer } from '@/core/types';
import {
  buildPieces, facLatex, polyFromDeriv, randomCubic, randomQuartic, randomRat, ratDAt, ratDEx, ratDTex, ratEx, ratTex, signTable, testPoint, unionEx, unionTex, where,
  type PolyCase, type Piece, type RatCase,
} from './_analisis-funciones-a';

const VARIANTS = ['polinomio', 'ambos', 'racional', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

const eqList = (xs: number[]): string => xs.map((v) => `x = ${fmt.num(v)}`).join(r`,\ `);

/** Un polinomio con f′ de grado 1 (L1), 2 o 3. */
function randomPoly(rng: Rng, level: Level): PolyCase {
  if (level === 1 && rng.bool(0.3)) {
    const a = rng.pick([1, 2, 3, -1, -2]);
    const h = rng.intNZ(-4, 4);
    const p = polyFromDeriv([h], 2 * a, rng.int(-5, 5))!;
    return { p, dp: p.deriv(), roots: [h], lead: 2 * a };
  }
  if (level === 1) return randomCubic(rng, 1);
  if (level === 2) return randomCubic(rng, 2);
  return rng.bool(0.55) ? randomQuartic(rng, 3) : randomCubic(rng, 3);
}

const incTxt = (n: number): string => (n === 1 ? r`$f$ crece` : r`$f$ crece`);
void incTxt;

function piecesOf(pc: PolyCase): Piece[] {
  return buildPieces(pc.roots, (t) => pc.dp.eval(t).sign());
}

/** Pasos comunes de la solución (derivada, números críticos, tabla de signos). */
function baseSteps(pc: PolyCase, pieces: Piece[], rest: SolutionStep[]): SolutionStep[] {
  const { dp, roots, lead } = pc;
  const t0 = testPoint(pieces[0].lo, pieces[0].hi);
  const first = pieces[0];
  return [
    step(r`Deriva: el signo de $f'$ decide si $f$ sube o baja.`, r`f'(x) = ${dp.toLatex('x')}`, { prompt: r`¿Cuál es $f'(x)$?`, answer: ans.expr(dp.toExpr()) }),
    step(
      r`Halla los números críticos: ahí $f'$ puede cambiar de signo. Resuelve $f'(x) = 0$.`,
      r`${dp.toLatex('x')} = ${facLatex(lead, roots)} = 0 \;\Rightarrow\; ${eqList(roots)}`,
      roots.length > 1 ? { prompt: r`¿Cuál es el mayor número crítico?`, answer: ans.num(roots[roots.length - 1]) } : undefined,
    ),
    step(
      r`Los números críticos dividen la recta en intervalos. En cada uno, $f'$ tiene un solo signo: evalúala en un valor de prueba.`,
      undefined,
      { prompt: r`¿Cuánto vale $f'(${fmt.num(t0)})$ (valor de prueba del primer intervalo)?`, answer: ans.num(dp.eval(t0).toNumber()) },
      signTable({ pieces, fn: (x) => dp.eval(x), symbol: `f'`, pos: r`$f$ crece`, neg: r`$f$ decrece`, last: r`$f$` }),
    ),
    ...rest,
  ];
}

const concl = (pieces: Piece[], which: 'inc' | 'dec' | 'both'): SolutionStep => {
  const inc = where(pieces, 1);
  const dec = where(pieces, -1);
  if (which === 'inc') return step(r`$f$ crece donde $f'(x) > 0$.`, r`f \text{ crece en } ${unionTex(inc)}`);
  if (which === 'dec') return step(r`$f$ decrece donde $f'(x) < 0$.`, r`f \text{ decrece en } ${unionTex(dec)}`);
  return step(r`$f$ crece donde $f'(x) > 0$ y decrece donde $f'(x) < 0$.`, r`f \text{ crece en } ${unionTex(inc)}; \qquad f \text{ decrece en } ${unionTex(dec)}`);
};

/** Expresión para el oráculo `sign`: se divide entre 1000 porque el arnés descarta valores mayores que 1e12 (un cúbico con coeficiente 4 supera ese tope en x = 10000). El signo no cambia. */
const signExpr = (dp: Poly): string => `(${dp.toExpr()})/1000`;

const HINT_SIGN = r`Estudia el signo de $f'$: donde $f'(x) > 0$ la función crece y donde $f'(x) < 0$ decrece.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: crece o decrece                                                */
/* -------------------------------------------------------------------------- */

function polinomio(rng: Rng, level: Level): Problem {
  const pc = randomPoly(rng, level);
  const pieces = piecesOf(pc);
  const want: 1 | -1 = rng.bool() ? 1 : -1;
  const mine = where(pieces, want);
  const other = where(pieces, (-want) as 1 | -1);
  const word = want === 1 ? 'creciente' : 'decreciente';
  return {
    variant: 'polinomio',
    statement: r`Sea $f(x) = ${pc.p.toLatex('x')}$. Halla los intervalos en los que $f$ es **${word}**. Escribe la respuesta en notación de intervalos, sin incluir los números críticos (intervalos abiertos).`,
    answer: ans.interval(unionEx(mine)),
    oracle: { kind: 'sign', expr: signExpr(pc.dp), is: want === 1 ? '>0' : '<0' },
    traps: [
      {
        answer: unionEx(other),
        message: want === 1 ? r`Esos son los intervalos donde $f$ **decrece** ($f'(x) < 0$). Revisa el signo de $f'$ en cada tramo.` : r`Esos son los intervalos donde $f$ **crece** ($f'(x) > 0$). Revisa el signo de $f'$ en cada tramo.`,
      },
    ],
    seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    hints: [HINT_SIGN, r`Halla los números críticos resolviendo $f'(x) = 0$ y prueba un valor en cada intervalo que determinan.`],
    solution: baseSteps(pc, pieces, [concl(pieces, want === 1 ? 'inc' : 'dec')]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ambos                                                          */
/* -------------------------------------------------------------------------- */

function ambos(rng: Rng, level: Level): Problem {
  const pc = randomPoly(rng, level === 1 ? 2 : level);
  const pieces = piecesOf(pc);
  return {
    variant: 'ambos',
    statement: r`Sea $f(x) = ${pc.p.toLatex('x')}$. Halla los intervalos de crecimiento y de decrecimiento de $f$. Escribe cada respuesta en notación de intervalos abiertos (si hay varios, únelos con $\cup$).`,
    answer: ans.multi([
      [r`$f$ crece en`, ans.interval(unionEx(where(pieces, 1)))],
      [r`$f$ decrece en`, ans.interval(unionEx(where(pieces, -1)))],
    ]),
    oracle: [
      { kind: 'sign', expr: signExpr(pc.dp), is: '>0', part: 0 },
      { kind: 'sign', expr: signExpr(pc.dp), is: '<0', part: 1 },
    ],
    traps: [
      {
        answer: [unionEx(where(pieces, -1)), unionEx(where(pieces, 1))],
        message: r`Los intervalos están cambiados: $f$ **crece** donde $f'(x) > 0$ y **decrece** donde $f'(x) < 0$.`,
      },
    ],
    seconds: level === 1 ? 120 : 160,
    hints: [HINT_SIGN, r`Con los números críticos como cortes, haz una tabla con un valor de prueba por intervalo.`],
    solution: baseSteps(pc, pieces, [concl(pieces, 'both')]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: racional (hueco en el dominio)                                 */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  const c: RatCase = randomRat(rng, level);
  const { r1, r2, a } = c;
  const pieces = buildPieces([r1, a, r2], (t) => c.dnum.eval(t).sign());
  const inc = where(pieces, 1);
  const dec = where(pieces, -1);
  const den = fmt.linear(1, -a, 'x');
  const t0 = testPoint(pieces[1].lo, pieces[1].hi);
  return {
    variant: 'racional',
    statement: r`Sea $f(x) = ${ratTex(c)}$. Halla los intervalos de crecimiento y de decrecimiento de $f$. Escribe cada respuesta en notación de intervalos abiertos (si hay varios, únelos con $\cup$).`,
    answer: ans.multi([
      [r`$f$ crece en`, ans.interval(unionEx(inc))],
      [r`$f$ decrece en`, ans.interval(unionEx(dec))],
    ]),
    oracle: [
      { kind: 'sign', expr: ratDEx(c), is: '>0', part: 0 },
      { kind: 'sign', expr: ratDEx(c), is: '<0', part: 1 },
    ],
    traps: [
      {
        answer: [unionEx(inc), ex2(r1, r2)],
        message: r`$f$ no está definida en $x = ${a}$, así que no puede decrecer «a través» de ese valor: el intervalo se parte en dos, $(${r1}, ${a}) \cup (${a}, ${r2})$.`,
      },
    ],
    seconds: level === 1 ? 150 : 190,
    hints: [
      r`Deriva con la regla del cociente. El denominador de $f'$ es un cuadrado, así que el signo de $f'$ lo da el numerador.`,
      r`Marca en la recta los números críticos **y** el valor donde $f$ no está definida ($x = ${a}$): los tres dividen la recta en cuatro intervalos.`,
    ],
    solution: [
      step(r`Deriva con la regla del cociente.`, r`f'(x) = \frac{2x\left(${den}\right) - \left(${c.num.toLatex('x')}\right)}{\left(${den}\right)^{2}} = ${ratDTex(c)}`, {
        prompt: r`¿Cuál es el numerador de $f'(x)$ ya simplificado?`,
        answer: ans.expr(c.dnum.toExpr(), { form: 'expanded' }),
      }),
      step(
        r`Los puntos de corte son los números críticos (numerador igual a cero) y el valor $x = ${a}$, donde $f$ no está definida (el denominador vale cero). El denominador $\left(${den}\right)^{2}$ siempre es positivo, así que solo el numerador decide el signo.`,
        r`${c.dnum.toLatex('x')} = ${facLatex(1, [r1, r2])} = 0 \;\Rightarrow\; ${eqList([r1, r2])}; \qquad x = ${a} \;\text{(no está en el dominio)}`,
      ),
      step(
        r`Los tres valores dividen la recta en cuatro intervalos. Evalúa $f'$ en un valor de prueba de cada uno.`,
        undefined,
        { prompt: r`¿Cuánto vale $f'(${fmt.num(t0)})$ (valor de prueba del segundo intervalo)?`, answer: ans.frac(ratDAt(c, t0)) },
        signTable({ pieces, fn: (x) => ratDAt(c, x), symbol: `f'`, pos: r`$f$ crece`, neg: r`$f$ decrece`, last: r`$f$` }),
      ),
      concl(pieces, 'both'),
    ],
  };
}

/** `(r1, r2)` como un solo intervalo, para la trampa de unir los dos tramos. */
function ex2(r1: number, r2: number): string {
  return `(${r1}, ${r2})`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: a partir de la gráfica                                         */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const pc = randomPoly(rng, level === 1 ? 1 : level);
  const { p, roots } = pc;
  const pieces = piecesOf(pc);
  const want: 1 | -1 = rng.bool() ? 1 : -1;
  const mine = where(pieces, want);
  const margin = roots.length === 3 ? 1 : roots.length === 2 ? 1.5 : 2;
  const x0 = Math.min(...roots) - margin;
  const x1 = Math.max(...roots) + margin;
  const samples: number[] = [];
  for (let i = 0; i <= 40; i++) samples.push(p.evalNum(x0 + ((x1 - x0) * i) / 40));
  const ymin = Math.floor(Math.min(...samples) - 1);
  const ymax = Math.ceil(Math.max(...samples) + 1);
  const word = want === 1 ? 'creciente' : 'decreciente';
  const t1 = testPoint(pieces[0].lo, pieces[0].hi);
  void t1;
  return {
    variant: 'desde-grafica',
    statement: r`La gráfica de $f$ tiene ${roots.length === 1 ? 'su punto de giro' : 'sus puntos de giro'} (en rojo) en $${eqList(roots)}$. ¿En qué intervalos es $f$ **${word}**? Escribe la respuesta en notación de intervalos abiertos (si hay varios, únelos con $\cup$).`,
    figure: graph({
      x: [x0, x1],
      y: [ymin, ymax],
      fns: [{ expr: p.toExpr(), color: 'azul' }],
      points: roots.map((v) => ({ x: v, y: p.eval(v).toNumber(), color: 'rojo' as const, label: fmt.point(v, p.eval(v)) })),
      alt: roots.length === 1
        ? 'Curva azul de una función polinomial con un punto de giro marcado en rojo; ahí cambia entre subir y bajar.'
        : `Curva azul de una función polinomial con ${roots.length} puntos de giro marcados en rojo; la curva sube y baja alternadamente entre ellos.`,
    }),
    answer: ans.interval(unionEx(mine)),
    oracle: { kind: 'sign', expr: signExpr(pc.dp), is: want === 1 ? '>0' : '<0' },
    traps: [
      {
        answer: unionEx(where(pieces, (-want) as 1 | -1)),
        message: want === 1 ? r`Esos son los tramos donde la gráfica **baja**, es decir, donde $f$ decrece.` : r`Esos son los tramos donde la gráfica **sube**, es decir, donde $f$ crece.`,
      },
    ],
    seconds: 60,
    hints: [
      r`Recorre la gráfica de izquierda a derecha: si va subiendo, $f$ crece; si va bajando, $f$ decrece.`,
      r`Los puntos de giro separan los intervalos. Los números críticos mismos no se incluyen (usa paréntesis).`,
    ],
    solution: [
      step(r`Los puntos de giro son los números críticos: cortan el eje $x$ en los intervalos que hay que revisar.`, r`${eqList(roots)}`),
      step(
        r`Recorre la gráfica de izquierda a derecha y anota si en cada tramo sube o baja.`,
        undefined,
        pieces.length > 1
          ? {
              prompt: r`En el segundo tramo, contando desde la izquierda, ¿la gráfica sube o baja?`,
              answer: ans.choice([r`Sube`, r`Baja`, r`Es horizontal`], pieces[1].sign === 1 ? 0 : 1, { fixedOrder: true }),
            }
          : undefined,
        signTable({ pieces, fn: (x) => pc.dp.eval(x), symbol: `f'`, pos: r`sube: $f$ crece`, neg: r`baja: $f$ decrece`, last: r`En la gráfica` }),
      ),
      concl(pieces, want === 1 ? 'inc' : 'dec'),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/monotonia',

  lesson: {
    intro: r`El signo de la derivada dice hacia dónde va la función: si $f'(x) > 0$ en un intervalo, $f$ **crece** (su gráfica sube de izquierda a derecha); si $f'(x) < 0$, $f$ **decrece** (baja). Para hallar esos intervalos marcas en la recta los números críticos y los valores fuera del dominio, y estudias el signo de $f'$ en cada tramo que queda.`,

    visual: {
      text: r`La curva es $f(x) = x^{3} - 3x$. Los tramos \verde{verdes} suben de izquierda a derecha: ahí $f'(x) > 0$ y $f$ **crece**. El tramo \rojo{rojo} baja: ahí $f'(x) < 0$ y $f$ **decrece**. Los puntos donde cambia el color son los números críticos $x = -1$ y $x = 1$, donde $f'(x) = 0$ (tangente horizontal). La recta numérica de abajo resume el signo de $f'$: \verde{$+$} a los lados y \rojo{$-$} en el centro.`,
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
              { x: -1, y: 2, color: 'azul', label: r`x = -1` },
              { x: 1, y: -2, color: 'azul', label: r`x = 1` },
            ],
            alt: 'Gráfica de una cúbica. Sube en verde hasta equis igual a menos uno, baja en rojo entre menos uno y uno, y vuelve a subir en verde después de uno.',
          }),
          caption: r`\verde{Verde}: $f$ crece ($f' > 0$). \rojo{Rojo}: $f$ decrece ($f' < 0$).`,
        },
        {
          figure: numberline({
            range: [-4, 4],
            intervals: [
              { from: '-inf', to: -1, color: 'verde' },
              { from: -1, to: 1, color: 'rojo' },
              { from: 1, to: 'inf', color: 'verde' },
            ],
            points: [
              { x: -1, label: r`-1`, open: true },
              { x: 1, label: r`1`, open: true },
            ],
            alt: 'Recta numérica con los números críticos menos uno y uno. Los tramos fuera de ellos están en verde (f prima positiva) y el tramo entre ellos está en rojo (f prima negativa).',
          }),
          caption: r`$f'(x) = 3(x+1)(x-1)$: \verde{positiva} en $(-\infty, -1)$ y en $(1, \infty)$; \rojo{negativa} en $(-1, 1)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas sobre la gráfica de una función, de izquierda a derecha. Si el camino sube, la función es creciente. Si el camino baja, la función es decreciente. ' +
        'La derivada te dice justo eso. Cuando la derivada es positiva, la gráfica sube. Cuando la derivada es negativa, la gráfica baja. ' +
        'Entonces el método es muy sencillo. Primero, derivas la función. Segundo, buscas los puntos donde la derivada vale cero o no existe, y también los valores donde la función no está definida. Esos puntos son los cortes. ' +
        'Tercero, eliges un valor de prueba en cada intervalo que queda entre los cortes, y lo sustituyes en la derivada, solo para ver si el resultado es positivo o negativo. ' +
        'Y cuarto, escribes la respuesta: positivo es creciente, negativo es decreciente. ' +
        'Un detalle: los puntos de corte van con paréntesis, no con corchetes.',
      mnemonic: 'Derivada positiva, función que sube; derivada negativa, función que baja.',
      selfTalk: '¿Por qué basta probar un solo valor en cada intervalo entre dos cortes para saber el signo de la derivada en todo ese intervalo?',
    },

    reading: {
      text: r`**Criterio de monotonía.** Sea $I$ un intervalo donde $f$ es derivable.

- Si $f'(x) > 0$ para todo $x$ de $I$, $f$ es **creciente** en $I$.
- Si $f'(x) < 0$ para todo $x$ de $I$, $f$ es **decreciente** en $I$.

**Procedimiento.**

1. Calcula $f'(x)$ y simplifícala.
2. Halla los números críticos ($f'(x) = 0$ o $f'(x)$ no existe) y los valores fuera del dominio de $f$.
3. Con esos valores, divide la recta real en intervalos abiertos.
4. Elige un valor de prueba en cada intervalo y determina el signo de $f'$ en él.
5. Concluye: $f$ crece donde el signo es $+$ y decrece donde es $-$.

**Notas.**

- Los puntos de corte no se incluyen: se escriben intervalos abiertos como $(-\infty, -1) \cup (1, \infty)$.
- Si $f$ no está definida en un punto, ese punto separa los intervalos aunque el signo de $f'$ sea el mismo a ambos lados.
- Si $f'$ tiene un factor repetido, como $(x - c)^{2}$, el signo no cambia en $c$.
- El signo se lee en $f'$, no en $f$: el signo de $f$ solo dice si la gráfica está arriba o abajo del eje $x$.`,
      terms: [
        { term: 'Función creciente', def: r`$f$ es creciente en $I$ si $x_1 < x_2$ implica $f(x_1) < f(x_2)$: su gráfica sube de izquierda a derecha.` },
        { term: 'Función decreciente', def: r`$f$ es decreciente en $I$ si $x_1 < x_2$ implica $f(x_1) > f(x_2)$: su gráfica baja de izquierda a derecha.` },
        { term: 'Valor de prueba', def: r`Un número cualquiera de un intervalo, que se sustituye en $f'$ para conocer su signo en todo el intervalo.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica de $f(x) = \frac{x^{3}}{3} - a\,x$, el punto \rojo{rojo} se mueve con $h$ y la recta \naranja{naranja} es la tangente en él. Antes de mover $h$, **predice**: ¿dónde crees que la tangente será horizontal? Recorre $h$ de izquierda a derecha y anota el signo de la lectura $f'(h)$ en cada posición; marca dónde cambia el signo. Cambia $a$ y comprueba que los cambios ocurren en $\pm\sqrt{a}$. ¿En qué tramos sube la curva? ¿Qué signo tiene $f'$ ahí?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 4, step: 1, value: 1 },
          { name: 'h', label: 'h', min: -3, max: 3, step: 0.5, value: -3 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-8, 8],
          fns: [
            { expr: 'x^3/3 - a*x', color: 'azul' },
            { expr: '(h^3/3 - a*h) + (h^2 - a)*(x - h)', color: 'naranja' },
          ],
          points: [{ x: 'h', y: 'h^3/3 - a*h', color: 'rojo' }],
          alt: 'Gráfica de una cúbica en azul con un punto rojo que se desliza sobre ella y su recta tangente en naranja en ese punto.',
        }),
        readouts: [
          { label: r`$f'(h) = h^{2} - a$`, expr: 'h^2 - a', decimals: 2 },
          { label: r`Números críticos $\pm\sqrt{a}$`, expr: 'sqrt(a)', decimals: 2 },
        ],
        prompt: r`Cuando $f'(h) > 0$ la tangente \naranja{naranja} sube y $f$ crece; cuando $f'(h) < 0$ baja y $f$ decrece. El signo cambia en $h = \pm\sqrt{a}$.`,
      },
    },

    formulas: [
      r`f'(x) > 0 \text{ en } I \;\Rightarrow\; f \text{ creciente en } I`,
      r`f'(x) < 0 \text{ en } I \;\Rightarrow\; f \text{ decreciente en } I`,
      r`\text{cortes: } f'(x) = 0,\ f'(x) \text{ no existe, o } x \notin \operatorname{dom}(f)`,
    ],

    mistakes: [
      {
        wrong: r`Para $f(x) = x^{2} - 4$: «$f(-3) = 5 > 0$, así que $f$ crece en $(-\infty, -2)$»`,
        right: r`$f'(x) = 2x$ y $f'(-3) = -6 < 0$: $f$ **decrece** en $(-\infty, 0)$.`,
        why: r`Se usó el signo de $f$ en lugar del de $f'$. Que $f$ sea positiva solo dice que la gráfica está sobre el eje $x$, no que suba.`,
      },
      {
        wrong: r`Para $f(x) = x + \frac{1}{x}$: «$f$ decrece en $(-1, 1)$»`,
        right: r`$f$ decrece en $(-1, 0) \cup (0, 1)$.`,
        why: r`$f$ no está definida en $x = 0$, así que ese valor separa los intervalos aunque el signo de $f'$ sea el mismo a los dos lados.`,
      },
      {
        wrong: r`Para $f(x) = x^{3}$: «$f'(x) = 3x^{2} = 0$ en $x = 0$, así que $f$ cambia de sentido en $0$»`,
        right: r`$f'(x) = 3x^{2} \ge 0$: $f$ crece en $(-\infty, 0)$ y en $(0, \infty)$, sin cambiar de sentido.`,
        why: r`Un número crítico no siempre cambia el signo de $f'$ (pasa con los factores repetidos). Siempre prueba el signo a ambos lados.`,
      },
    ],

    realWorld: r`Saber en qué intervalos crece o decrece una función ayuda a decidir hasta cuándo conviene subir un precio, en qué meses sube o baja la temperatura promedio o cuándo una población deja de crecer.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'ambos':
        return ambos(rng, level);
      case 'racional':
        return racional(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});

void Frac;
void Poly;
void ratEx;
void ({} as StudentAnswer);
