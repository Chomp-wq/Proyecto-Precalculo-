/**
 * Gráficas de tangente, cotangente, secante y cosecante: periodo, asíntotas verticales
 * y reconocimiento de la gráfica.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, GraphSpec } from '@/core/types';

type Fn = 'tan' | 'cot' | 'sec' | 'csc';
const FNS: Fn[] = ['tan', 'cot', 'sec', 'csc'];
const TEX: Record<Fn, string> = { tan: r`\tan`, cot: r`\cot`, sec: r`\sec`, csc: r`\csc` };
const NAME: Record<Fn, string> = { tan: 'tangente', cot: 'cotangente', sec: 'secante', csc: 'cosecante' };

/** Las funciones que se anulan en el denominador cuando cos(bx) = 0 son tan y sec; cuando sen(bx) = 0, cot y csc. */
const usesCos = (fn: Fn): boolean => fn === 'tan' || fn === 'sec';
const basePeriod = (fn: Fn): number => (fn === 'tan' || fn === 'cot' ? 1 : 2);

const ONE = Frac.of(1);

/** Periodo en unidades de π de a·fn(bx). */
function periodPi(fn: Fn, b: Frac): Frac {
  return Frac.of(basePeriod(fn)).div(b);
}

/** k-ésima asíntota (en unidades de π) de fn(bx). */
function asymPi(fn: Fn, b: Frac, k: number): Frac {
  return usesCos(fn) ? Frac.of(2 * k + 1, 2).div(b) : Frac.of(k).div(b);
}

/** Expresión del argumento bx en LaTeX. */
function bxTex(b: Frac): string {
  return fmt.coef(b, 'x');
}

/** fn(bx) en LaTeX con paréntesis adecuados. */
function fnTex(fn: Fn, b: Frac): string {
  if (b.equals(1)) return `${TEX[fn]}\\,x`;
  return b.isInt() ? `${TEX[fn]}(${bxTex(b)})` : `${TEX[fn]}\\left(${bxTex(b)}\\right)`;
}

/** a·fn(bx) en LaTeX. */
function fullTex(fn: Fn, a: number, b: Frac): string {
  const body = fnTex(fn, b);
  if (a === 1) return body;
  if (a === -1) return `-${body}`;
  return `${a}${body}`;
}

/** bx en sintaxis del motor. */
function bxExpr(b: Frac): string {
  return b.equals(1) ? 'x' : `(${b.toExpr()})*x`;
}

/** a·fn(bx) en sintaxis del motor. */
function fullExpr(fn: Fn, a: number, b: Frac): string {
  const body = `${fn}(${bxExpr(b)})`;
  if (a === 1) return body;
  if (a === -1) return `-${body}`;
  return `(${a})*${body}`;
}

/** `(1/b)·numer` con el resultado: cadena de cálculo de numer/b (numer en unidades de π). */
function chainPi(numer: Frac, b: Frac): string {
  const inv = ONE.div(b);
  const res = fmt.pi(numer.div(b));
  const mid = `${fmt.num(inv)} \\cdot ${fmt.pi(numer)}`;
  return mid === res ? res : `${mid} = ${res}`;
}

/** Periodo de la función base en LaTeX. */
function basePeriodTex(fn: Fn): string {
  return fmt.pi(basePeriod(fn));
}

/** Denominador en LaTeX para una función. */
function denTex(fn: Fn, arg: string): string {
  return usesCos(fn) ? `\\cos(${arg})` : `\\sen(${arg})`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: periodo y primera asíntota                                     */
/* -------------------------------------------------------------------------- */

function periodoAsintota(rng: Rng, level: Level): Problem {
  const fn = rng.pick<Fn>(level === 1 ? ['tan', 'cot'] : FNS);
  const bPool =
    level === 1
      ? [Frac.of(2), Frac.of(3), Frac.of(4)]
      : level === 2
        ? [Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(1, 2), Frac.of(1, 3)]
        : [Frac.of(1, 2), Frac.of(1, 3), Frac.of(2, 3), Frac.of(3, 2), Frac.of(3, 4), Frac.of(4, 3)];
  const b = rng.pick(bPool);
  const a = level === 3 ? rng.pick([2, 3, -2, -3]) : 1;

  const T = periodPi(fn, b);
  const first = usesCos(fn) ? Frac.of(1, 2).div(b) : ONE.div(b);
  const bx = bxTex(b);

  const denZero = usesCos(fn)
    ? r`$\cos(${bx}) = 0$, es decir, $${bx} = \frac{\pi}{2} + k\pi$`
    : r`$\sen(${bx}) = 0$, es decir, $${bx} = k\pi$`;
  const baseAsym = usesCos(fn) ? r`\frac{\pi}{2} + k\pi` : r`k\pi`;

  const oracle: Oracle[] = [
    {
      kind: 'roots',
      lhs: `${fn}((${b.toExpr()})*(0.21 + u)) - ${fn}((${b.toExpr()})*0.21)`,
      rhs: '0',
      var: 'u',
      part: 0,
    },
    {
      kind: 'roots',
      lhs: `${usesCos(fn) ? 'cos' : 'sin'}(${bxExpr(b)})`,
      rhs: '0',
      var: 'x',
      part: 1,
    },
  ];

  return {
    variant: 'periodo-asintota',
    statement: r`Considera la función $y = ${fullTex(fn, a, b)}$. Halla su periodo y su asíntota vertical con la menor $x > 0$.`,
    answer: ans.multi([
      [r`Periodo:`, ans.exact(ex.pi(T))],
      [r`Asíntota con menor $x > 0$: $x =$`, ans.exact(ex.pi(first))],
    ]),
    oracle,
    seconds: level === 1 ? 70 : level === 2 ? 90 : 120,
    hints: [
      r`Parte de la función base: $y = ${TEX[fn]}\,x$ tiene periodo $${basePeriodTex(fn)}$ y asíntotas donde ${usesCos(fn) ? r`$\cos x = 0$` : r`$\sen x = 0$`}. El número $${fmt.num(b)}$ dentro del argumento divide todas las distancias horizontales entre $${fmt.num(b)}$.`,
      r`Para la asíntota, iguala el argumento completo $${bx}$ al primer valor positivo que anula ${usesCos(fn) ? r`el coseno` : r`el seno`} y despeja $x$.`,
    ],
    solution: [
      step(
        r`Compara con la función base $y = ${TEX[fn]}\,x$, que tiene periodo $${basePeriodTex(fn)}$. El coeficiente $b = ${fmt.num(b)}$ comprime o estira la gráfica en horizontal: periodo y asíntotas se dividen entre $|b|$.${a === 1 ? '' : r` El factor $${a}$ solo estira o refleja en vertical: no cambia ni el periodo ni las asíntotas.`}`,
      ),
      step(
        r`Divide el periodo base entre $b$. (Dividir entre una fracción equivale a multiplicar por su inverso.)`,
        r`T = \frac{${basePeriodTex(fn)}}{b} = ${chainPi(Frac.of(basePeriod(fn)), b)}`,
        { prompt: r`¿Cuál es el periodo?`, answer: ans.exact(ex.pi(T)) },
      ),
      step(
        usesCos(fn)
          ? r`La función ${NAME[fn]} se define con un cociente cuyo denominador es $\cos(${bx})$, así que hay asíntota donde ${denZero}. La menor $x>0$ sale con $k = 0$: iguala el argumento a $\frac{\pi}{2}$ y despeja $x$.`
          : r`La función ${NAME[fn]} se define con un cociente cuyo denominador es $\sen(${bx})$, así que hay asíntota donde ${denZero}. Con $k = 0$ sale $x = 0$, que no es positivo; la menor $x>0$ sale con $k = 1$: iguala el argumento a $\pi$ y despeja $x$.`,
        r`${bx} = ${usesCos(fn) ? r`\frac{\pi}{2}` : r`\pi`} \;\Rightarrow\; x = \frac{1}{b}\cdot ${usesCos(fn) ? r`\frac{\pi}{2}` : r`\pi`} = ${chainPi(usesCos(fn) ? Frac.of(1, 2) : ONE, b)}`,
        { prompt: r`¿Cuál es la asíntota con menor $x>0$?`, answer: ans.exact(ex.pi(first)) },
      ),
      step(
        r`Resumen: el periodo es $${fmt.pi(T)}$ y la primera asíntota a la derecha del eje $y$ está en $x = ${fmt.pi(first)}$. (En general las asíntotas son $${baseAsym}$ divididas entre $b$.)`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reconocer la gráfica                                           */
/* -------------------------------------------------------------------------- */

function optionTex(fn: Fn, sign: 1 | -1, b: Frac): string {
  return r`$y = ${sign === -1 ? '-' : ''}${fnTex(fn, b)}$`;
}

function signText(fn: Fn, sign: 1 | -1): string {
  switch (fn) {
    case 'tan':
      return sign === 1
        ? r`Cada rama **sube** de izquierda a derecha: es $\tan$ y no $-\tan$.`
        : r`Cada rama **baja** de izquierda a derecha: es la tangente reflejada, $-\tan$.`;
    case 'cot':
      return sign === 1
        ? r`Cada rama **baja** de izquierda a derecha: es $\cot$ y no $-\cot$.`
        : r`Cada rama **sube** de izquierda a derecha: es la cotangente reflejada, $-\cot$.`;
    case 'sec':
      return sign === 1
        ? r`La rama central abre **hacia arriba** (en $x=0$ vale $1$): es $\sec$ y no $-\sec$.`
        : r`La rama central abre **hacia abajo** (en $x=0$ vale $-1$): es la secante reflejada, $-\sec$.`;
    default:
      return sign === 1
        ? r`Justo a la derecha de $x=0$ la rama sube hacia $+\infty$: es $\csc$ y no $-\csc$.`
        : r`Justo a la derecha de $x=0$ la rama baja hacia $-\infty$: es la cosecante reflejada, $-\csc$.`;
  }
}

function reconocerGrafica(rng: Rng, level: Level): Problem {
  const fn = rng.pick(FNS);
  const sign: 1 | -1 = level === 3 ? rng.sign() : 1;
  const b = level === 1 ? ONE : rng.pick(level === 2 ? [Frac.of(2), Frac.of(3), Frac.of(1, 2)] : [Frac.of(2), Frac.of(3), Frac.of(1, 2), Frac.of(3, 2)]);

  // Ventana: dos periodos de la base a cada lado de x = 0 (en total 4π/b).
  const half = (2 * Math.PI) / b.toNumber();
  const vlines: { at: number; color: 'gris'; dashed: boolean }[] = [];
  for (let k = -40; k <= 40; k++) {
    const x = asymPi(fn, b, k).toNumber() * Math.PI;
    if (x > -half + 1e-9 && x < half - 1e-9) vlines.push({ at: Number(x.toFixed(6)), color: 'gris', dashed: true });
  }
  const fig: GraphSpec = graph({
    x: [-half, half],
    y: [-4.2, 4.2],
    piTicks: true,
    fns: [{ expr: `${sign === -1 ? '-' : ''}${fn}(${bxExpr(b)})`, color: 'azul' }],
    vlines,
    alt: `Una curva azul con varias ramas separadas por rectas verticales punteadas grises (asíntotas), dibujada entre menos y más ${fmt.pi(2, 1).replace('\\pi', 'pi')} dividido entre ${fmt.num(b)} en el eje x.`.replace(/\\[a-z]+/g, ' ').replace(/[{}^]/g, ''),
  });
  // Texto llano para el narrador (sin LaTeX).
  fig.alt = `Una curva azul formada por varias ramas separadas por rectas verticales punteadas grises, que son asíntotas. La ventana cubre dos periodos de la función base a cada lado del eje vertical.`;

  const pair: Fn[] = fn === 'tan' || fn === 'cot' ? ['tan', 'cot'] : ['sec', 'csc'];
  let options: string[];
  let correct: number;
  if (level < 3) {
    options = FNS.map((f) => optionTex(f, 1, b));
    correct = FNS.indexOf(fn);
  } else {
    const combos: [Fn, 1 | -1][] = [
      [pair[0], 1],
      [pair[0], -1],
      [pair[1], 1],
      [pair[1], -1],
    ];
    options = combos.map(([f, s]) => optionTex(f, s, b));
    correct = combos.findIndex(([f, s]) => f === fn && s === sign);
  }

  const crosses = fn === 'tan' || fn === 'cot';
  const atZero = usesCos(fn)
    ? fn === 'tan'
      ? r`En $x = 0$ **no** hay asíntota y la curva pasa por el origen $(0, 0)$: eso corresponde a la tangente (${r`$\tan 0 = 0$`}).`
      : r`En $x = 0$ **no** hay asíntota: la rama central toca el nivel $y = ${sign}$ (${r`$\sec 0 = 1$`}, salvo el signo). Eso corresponde a la secante.`
    : fn === 'cot'
      ? r`En $x = 0$ **sí** hay asíntota (ahí $\sen x = 0$ y la cotangente divide entre cero). Eso corresponde a la cotangente.`
      : r`En $x = 0$ **sí** hay asíntota (ahí $\sen x = 0$ y la cosecante divide entre cero). Eso corresponde a la cosecante.`;

  const steps = [
    step(
      crosses
        ? r`Mira si la curva corta el eje $x$. Aquí **sí** lo corta, así que tiene ceros: solo la tangente y la cotangente los tienen. La secante y la cosecante nunca bajan de $y=1$ ni suben de $y=-1$.`
        : r`Mira si la curva corta el eje $x$. Aquí **no** lo corta: todas sus ramas están en $y \geq 1$ o en $y \leq -1$. Eso solo pasa con la secante y la cosecante, que valen $\frac{1}{\cos}$ y $\frac{1}{\sen}$ (números de valor absoluto $\geq 1$).`,
      undefined,
      { prompt: r`¿La curva corta el eje $x$?`, answer: ans.trueFalse(crosses) },
    ),
    step(atZero),
  ];
  if (level === 3) steps.push(step(signText(fn, sign)));
  steps.push(
    step(
      b.equals(1)
        ? r`Las asíntotas están separadas $\pi$, que es lo que corresponde a $b = 1$. Respuesta: $y = ${sign === -1 ? '-' : ''}${fnTex(fn, b)}$.`
        : r`Las asíntotas consecutivas están separadas $\frac{\pi}{b} = ${fmt.pi(ONE.div(b))}$, así que $b = ${fmt.num(b)}$. Respuesta: $y = ${sign === -1 ? '-' : ''}${fnTex(fn, b)}$.`,
    ),
  );

  return {
    variant: 'reconocer-grafica',
    statement: r`¿Cuál de las siguientes funciones tiene la gráfica mostrada? Las rectas punteadas son asíntotas verticales.`,
    figure: fig,
    answer: ans.choice(options, correct),
    seconds: 50,
    hints: [
      r`Primero mira si la curva corta el eje $x$. Luego mira qué pasa exactamente en $x = 0$: ¿hay asíntota o no?`,
      ...(level === 3 ? [r`Para decidir el signo, fíjate hacia dónde se dirigen las ramas junto a $x = 0$.`] : []),
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: asíntotas en un intervalo                                      */
/* -------------------------------------------------------------------------- */

function asintotasIntervalo(rng: Rng, level: Level): Problem {
  const intervals: [Frac, Frac][] =
    level === 1
      ? [[Frac.of(0), ONE]]
      : level === 2
        ? [[Frac.of(0), ONE], [Frac.of(0), Frac.of(2)], [Frac.of(-1), ONE], [Frac.of(-1), Frac.of(0)]]
        : [[Frac.of(0), Frac.of(2)], [Frac.of(-1), ONE], [Frac.of(-2), Frac.of(2)], [Frac.of(-1), Frac.of(2)], [Frac.of(-1, 2), Frac.of(3, 2)]];
  const bPool =
    level === 1
      ? [Frac.of(2), Frac.of(3)]
      : level === 2
        ? [Frac.of(1), Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(1, 2)]
        : [Frac.of(1, 2), Frac.of(2, 3), Frac.of(3, 2), Frac.of(2), Frac.of(3), Frac.of(4)];

  let fn: Fn = 'tan';
  let b = Frac.of(2);
  let lo = Frac.of(0);
  let hi = ONE;
  let ks: number[] = [];
  for (let i = 0; i < 200; i++) {
    fn = rng.pick<Fn>(level === 1 ? ['tan', 'sec', 'csc'] : FNS);
    b = rng.pick(bPool);
    [lo, hi] = rng.pick(intervals);
    ks = [];
    for (let k = -60; k <= 60; k++) {
      const x = asymPi(fn, b, k);
      if (x.cmp(lo) > 0 && x.cmp(hi) < 0) ks.push(k);
    }
    const max = level === 1 ? 3 : 6;
    if (ks.length >= 2 && ks.length <= max) break;
  }
  const a = level === 3 ? rng.pick([2, 3, -2, -3]) : 1;
  const xs = ks.map((k) => asymPi(fn, b, k));
  const bx = bxTex(b);
  const step1 = usesCos(fn) ? Frac.of(1, 2).div(b) : ONE.div(b);

  return {
    variant: 'asintotas-intervalo',
    statement: r`Halla todas las asíntotas verticales de $y = ${fullTex(fn, a, b)}$ en el intervalo $(${fmt.pi(lo)}, ${fmt.pi(hi)})$ (sin incluir los extremos). Escribe los valores de $x$ separados por comas.`,
    answer: ans.set(xs.map((x) => ex.pi(x)), { label: 'x' }),
    oracle: { kind: 'roots', lhs: `${usesCos(fn) ? 'cos' : 'sin'}(${bxExpr(b)})`, rhs: '0', var: 'x' },
    seconds: level === 1 ? 90 : 130,
    hints: [
      usesCos(fn)
        ? r`La ${NAME[fn]} tiene el coseno en el denominador: busca dónde $\cos(${bx}) = 0$, es decir, $${bx} = \frac{\pi}{2} + k\pi$.`
        : r`La ${NAME[fn]} tiene el seno en el denominador: busca dónde $\sen(${bx}) = 0$, es decir, $${bx} = k\pi$.`,
      r`Despeja $x$ con $k = \ldots, -1, 0, 1, 2, \ldots$ y quédate con los valores que caen dentro del intervalo.`,
    ],
    solution: [
      step(
        r`La ${NAME[fn]} ${usesCos(fn) ? (fn === 'tan' ? r`es $\frac{\sen}{\cos}$` : r`es $\frac{1}{\cos}$`) : fn === 'cot' ? r`es $\frac{\cos}{\sen}$` : r`es $\frac{1}{\sen}$`}, así que su gráfica tiene una asíntota vertical donde se anula el denominador. Los multiplicadores $${a === 1 ? '' : r`${a}`}$ no cambian dónde están.`.replace(/ Los multiplicadores \$\$ no cambian dónde están\./, ''),
        r`${denTex(fn, bx)} = 0`,
      ),
      step(
        usesCos(fn)
          ? r`El coseno vale cero en $\frac{\pi}{2} + k\pi$. Iguala el argumento y despeja $x$: las asíntotas son $x = (2k+1)\cdot\frac{\pi}{2b}$, con $k$ entero.`
          : r`El seno vale cero en $k\pi$. Iguala el argumento y despeja $x$: las asíntotas son $x = k\cdot\frac{\pi}{b}$, con $k$ entero.`,
        usesCos(fn)
          ? r`${bx} = \frac{\pi}{2} + k\pi \;\Rightarrow\; x = (2k+1)\cdot ${fmt.pi(step1)}`
          : r`${bx} = k\pi \;\Rightarrow\; x = k\cdot ${fmt.pi(step1)}`,
      ),
      step(
        r`Recorre los valores de $k$ y conserva los $x$ que cumplen $${fmt.pi(lo)} < x < ${fmt.pi(hi)}$. Sirven $k = ${ks.join(', ')}$.`,
        r`k \in \{${ks.join(', ')}\}`,
        { prompt: r`¿Cuántas asíntotas hay en el intervalo?`, answer: ans.num(ks.length) },
      ),
      step(
        r`Sustituye cada $k$ para escribir las asíntotas.`,
        r`x = ${xs.map((x) => fmt.pi(x)).join(', ')}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: hallar b a partir de dos asíntotas                             */
/* -------------------------------------------------------------------------- */

function hallarB(rng: Rng, level: Level): Problem {
  const fn = rng.pick(FNS);
  const b =
    level === 1
      ? Frac.of(rng.pick([2, 3, 4]))
      : level === 2
        ? rng.pick([Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(5), Frac.of(6), Frac.of(1, 2), Frac.of(3, 2)])
        : rng.pick([Frac.of(1, 2), Frac.of(1, 3), Frac.of(2, 3), Frac.of(3, 2), Frac.of(5, 2), Frac.of(3, 4), Frac.of(4, 3), Frac.of(5), Frac.of(6)]);
  const between = level === 3 ? rng.pick([1, 2]) : 0;
  const k0 = rng.int(-2, 1);
  const x1 = asymPi(fn, b, k0);
  const x2 = asymPi(fn, b, k0 + between + 1);
  const dist = x2.sub(x1);
  const times = between + 1;
  const note =
    between === 0
      ? r`y no hay ninguna asíntota entre ellas`
      : between === 1
        ? r`y entre ellas hay exactamente una asíntota más`
        : r`y entre ellas hay exactamente dos asíntotas más`;
  const nonzero = x1.isZero() ? x2 : x1;

  return {
    variant: 'hallar-b',
    statement: r`Una función de la forma $y = a\,${TEX[fn]}(bx)$, con $b > 0$, tiene asíntotas verticales en $x = ${fmt.pi(x1)}$ y en $x = ${fmt.pi(x2)}$, ${note}. Halla $b$. Escribe un entero o una fracción simplificada.`,
    answer: ans.frac(b),
    oracle: { kind: 'roots', lhs: `${usesCos(fn) ? 'cos' : 'sin'}(b*(${nonzero.toExpr()})*pi)`, rhs: '0', var: 'b' },
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`En las cuatro funciones, dos asíntotas consecutivas están separadas $\frac{\pi}{b}$. Calcula primero la distancia entre las dos asíntotas dadas.`,
      ...(between > 0 ? [r`Entre las dos asíntotas dadas hay ${times} tramos de longitud $\frac{\pi}{b}$ cada uno.`] : []),
    ],
    solution: [
      step(
        between === 0
          ? r`Las asíntotas de ${NAME[fn]} se repiten cada $\frac{\pi}{b}$ (en $\tan$ y $\cot$ es también su periodo; en $\sec$ y $\csc$ el periodo es el doble, pero las asíntotas siguen estando cada $\frac{\pi}{b}$). Dos asíntotas consecutivas distan $\frac{\pi}{b}$.`
          : r`Las asíntotas de ${NAME[fn]} se repiten cada $\frac{\pi}{b}$. Entre las dos dadas hay ${between === 1 ? 'una asíntota más' : 'dos asíntotas más'}, así que las separan ${times} tramos: $${times}\cdot\frac{\pi}{b}$.`,
      ),
      step(
        r`Calcula la distancia entre las dos asíntotas dadas.`,
        r`${fmt.pi(x2)} - ${fmt.paren(x1.isZero() ? 0 : Frac.of(1))}${''}`.replace(/ - .*$/, '') +
          r` - ${x1.isZero() ? '0' : x1.n < 0 ? `\\left(${fmt.pi(x1)}\\right)` : fmt.pi(x1)} = ${fmt.pi(dist)}`,
        { prompt: r`¿Cuál es la distancia entre las dos asíntotas?`, answer: ans.exact(ex.pi(dist)) },
      ),
      step(
        r`Iguala esa distancia con ${times === 1 ? r`$\frac{\pi}{b}$` : r`$${times}\cdot\frac{\pi}{b}$`} y despeja $b$.`,
        r`${times === 1 ? r`\frac{\pi}{b}` : r`\frac{${times}\pi}{b}`} = ${fmt.pi(dist)} \;\Rightarrow\; b = \frac{${times}\pi}{${fmt.pi(dist)}} = ${fmt.num(b)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const VARIANTS = ['periodo-asintota', 'reconocer-grafica', 'asintotas-intervalo', 'hallar-b'] as const;
type Variant = (typeof VARIANTS)[number];

export default defineTopic({
  id: 'trig-funciones/grafica-tangente',

  lesson: {
    intro: r`La tangente, la cotangente, la secante y la cosecante se obtienen dividiendo seno y coseno: $\tan x = \frac{\sen x}{\cos x}$, $\cot x = \frac{\cos x}{\sen x}$, $\sec x = \frac{1}{\cos x}$ y $\csc x = \frac{1}{\sen x}$. Donde el denominador vale cero la función no existe y la gráfica tiene una **asíntota vertical**. Saber dónde están esas asíntotas y cada cuánto se repite la gráfica basta para reconocerlas y dibujarlas.`,

    visual: {
      text: r`En cada figura la curva \azul{azul} es la función y la curva \verde{verde} punteada es la que está en su denominador. Cada vez que la \verde{verde} cruza el eje $x$, el denominador vale cero y aparece una recta \rojo{roja} punteada: la \azul{azul} se dispara hacia arriba o hacia abajo y nunca la toca.

$$\azul{\tan x} = \frac{\sen x}{\verde{\cos x}} \qquad \azul{\sec x} = \frac{1}{\verde{\cos x}}$$

$$\azul{\cot x} = \frac{\cos x}{\verde{\sen x}} \qquad \azul{\csc x} = \frac{1}{\verde{\sen x}}$$

Observa también cómo se repite cada una: la tangente y la cotangente cada $\pi$, la secante y la cosecante cada $2\pi$. La tangente sube de izquierda a derecha y pasa por el origen; la cotangente baja y tiene asíntota en $x = 0$. La secante y la cosecante tienen ramas que nunca entran en la franja $-1 < y < 1$.`,
      figures: [
        {
          figure: graph({
            x: [-6.5, 6.5],
            y: [-5, 5],
            piTicks: true,
            fns: [
              { expr: 'tan(x)', color: 'azul', label: r`\tan x` },
              { expr: 'cos(x)', color: 'verde', dashed: true, label: r`\cos x` },
            ],
            vlines: [
              { at: 'pi/2', color: 'rojo', dashed: true },
              { at: '-pi/2', color: 'rojo', dashed: true },
              { at: '3pi/2', color: 'rojo', dashed: true },
              { at: '-3pi/2', color: 'rojo', dashed: true },
            ],
            points: [
              { x: 'pi/2', y: 0, color: 'rojo' },
              { x: '-pi/2', y: 0, color: 'rojo' },
              { x: '3pi/2', y: 0, color: 'rojo' },
              { x: '-3pi/2', y: 0, color: 'rojo' },
            ],
            alt: 'Curva azul de la tangente con ramas que suben de izquierda a derecha, separadas por rectas verticales punteadas rojas en menos tres pi medios, menos pi medios, pi medios y tres pi medios. Una curva verde punteada, el coseno, cruza el eje x justo en esos valores.',
          }),
          caption: r`La tangente (\azul{azul}) tiene asíntotas \rojo{rojas} donde $\cos x = 0$ (la \verde{verde} cruza el eje): $x = \frac{\pi}{2} + k\pi$. Se repite cada $\pi$.`,
        },
        {
          figure: graph({
            x: [-6.5, 6.5],
            y: [-5, 5],
            piTicks: true,
            fns: [
              { expr: 'cot(x)', color: 'azul', label: r`\cot x` },
              { expr: 'sin(x)', color: 'verde', dashed: true, label: r`\sen x` },
            ],
            vlines: [
              { at: 0, color: 'rojo', dashed: true },
              { at: 'pi', color: 'rojo', dashed: true },
              { at: '-pi', color: 'rojo', dashed: true },
              { at: '2pi', color: 'rojo', dashed: true },
              { at: '-2pi', color: 'rojo', dashed: true },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo' },
              { x: 'pi', y: 0, color: 'rojo' },
              { x: '-pi', y: 0, color: 'rojo' },
              { x: '2pi', y: 0, color: 'rojo' },
              { x: '-2pi', y: 0, color: 'rojo' },
            ],
            alt: 'Curva azul de la cotangente con ramas que bajan de izquierda a derecha, separadas por rectas verticales punteadas rojas en los múltiplos de pi. Una curva verde punteada, el seno, cruza el eje x justo en esos valores.',
          }),
          caption: r`La cotangente (\azul{azul}) tiene asíntotas \rojo{rojas} donde $\sen x = 0$: $x = k\pi$. Baja en cada rama y se repite cada $\pi$.`,
        },
        {
          figure: graph({
            x: [-6.5, 6.5],
            y: [-4, 4],
            piTicks: true,
            fns: [
              { expr: 'sec(x)', color: 'azul', label: r`\sec x` },
              { expr: 'cos(x)', color: 'verde', dashed: true, label: r`\cos x` },
            ],
            vlines: [
              { at: 'pi/2', color: 'rojo', dashed: true },
              { at: '-pi/2', color: 'rojo', dashed: true },
              { at: '3pi/2', color: 'rojo', dashed: true },
              { at: '-3pi/2', color: 'rojo', dashed: true },
            ],
            alt: 'Curva azul de la secante, con ramas en forma de U que abren hacia arriba o hacia abajo, separadas por rectas verticales punteadas rojas en los múltiplos impares de pi medios. La curva verde punteada del coseno queda dentro de las ramas, tocándolas en uno y menos uno.',
          }),
          caption: r`La secante (\azul{azul}) comparte las asíntotas de la tangente. Cada rama toca a la curva del coseno (\verde{verde}) en $y = 1$ o $y = -1$ y nunca entra en $-1 < y < 1$. Se repite cada $2\pi$.`,
        },
        {
          figure: graph({
            x: [-6.5, 6.5],
            y: [-4, 4],
            piTicks: true,
            fns: [
              { expr: 'csc(x)', color: 'azul', label: r`\csc x` },
              { expr: 'sin(x)', color: 'verde', dashed: true, label: r`\sen x` },
            ],
            vlines: [
              { at: 0, color: 'rojo', dashed: true },
              { at: 'pi', color: 'rojo', dashed: true },
              { at: '-pi', color: 'rojo', dashed: true },
              { at: '2pi', color: 'rojo', dashed: true },
              { at: '-2pi', color: 'rojo', dashed: true },
            ],
            alt: 'Curva azul de la cosecante, con ramas en forma de U que abren hacia arriba o hacia abajo, separadas por rectas verticales punteadas rojas en los múltiplos de pi. La curva verde punteada del seno queda dentro de las ramas, tocándolas en uno y menos uno.',
          }),
          caption: r`La cosecante (\azul{azul}) comparte las asíntotas de la cotangente: $x = k\pi$. Cada rama toca a la curva del seno (\verde{verde}) en $y = 1$ o $y = -1$. Se repite cada $2\pi$.`,
        },
      ],
    },

    auditory: {
      script:
        'La tangente es una fracción: seno entre coseno. Y con las fracciones hay una regla de oro: no se puede dividir entre cero. ' +
        'Entonces, cada vez que el coseno vale cero, la tangente se rompe. Ahí su gráfica tiene una asíntota vertical: una pared invisible a la que la curva se acerca, subiendo o bajando sin fin, pero que nunca toca. ' +
        'El coseno vale cero en pi medios, en tres pi medios, y así, cada pi. Por eso la tangente tiene una pared cada pi y se repite cada pi. ' +
        'La cotangente es la fracción al revés, coseno entre seno, y sus paredes están donde el seno vale cero: en cero, en pi, en dos pi. ' +
        'La secante es uno entre coseno, y comparte las paredes de la tangente. La cosecante es uno entre seno, y comparte las paredes de la cotangente. Estas dos se repiten cada dos pi. ' +
        'Y si dentro de la función hay un número be multiplicando a la equis, todo se encoge: el periodo y la distancia entre paredes se dividen entre be.',
      mnemonic: 'Donde el denominador se hace cero, ahí hay pared.',
      selfTalk: 'Explica con tus palabras por qué la tangente tiene paredes donde el coseno vale cero, y por qué la secante comparte esas mismas paredes.',
    },

    reading: {
      text: r`**Definición.** Las cuatro funciones se definen con cocientes de seno y coseno:

$$\tan x = \frac{\sen x}{\cos x}, \quad \cot x = \frac{\cos x}{\sen x}, \quad \sec x = \frac{1}{\cos x}, \quad \csc x = \frac{1}{\sen x}.$$

La tangente y la secante no están definidas cuando $\cos x = 0$, es decir, en $x = \frac{\pi}{2} + k\pi$. La cotangente y la cosecante no están definidas cuando $\sen x = 0$, es decir, en $x = k\pi$ ($k$ entero). En cada uno de esos valores la gráfica tiene una **asíntota vertical**.

**Procedimiento** para $y = a\,f(bx)$, con $f$ una de las cuatro funciones y $b \neq 0$:

1. **Periodo.** Para $\tan$ y $\cot$ es $\frac{\pi}{|b|}$; para $\sec$ y $\csc$ es $\frac{2\pi}{|b|}$.
2. **Asíntotas.** Iguala el argumento $bx$ a los valores que anulan el denominador: $bx = \frac{\pi}{2} + k\pi$ para $\tan$ y $\sec$; $bx = k\pi$ para $\cot$ y $\csc$. Despeja $x$. Dos asíntotas consecutivas distan $\frac{\pi}{|b|}$ en las cuatro funciones.
3. **Forma.** La tangente y la cotangente cruzan el eje $x$ entre asíntotas; la secante y la cosecante no, y tienen $|y| \geq |a|$.

**Notas.**

- El factor $a$ estira o refleja en vertical; no cambia el periodo ni las asíntotas.
- La tangente es creciente en cada rama y la cotangente es decreciente en cada rama (con $a>0$).
- La tangente y la cotangente toman todos los valores reales; la secante y la cosecante, solo $(-\infty, -1] \cup [1, \infty)$.`,
      terms: [
        { term: 'Asíntota vertical', def: r`Recta $x = c$ a la que la gráfica se acerca sin tocarla, porque la función crece o decrece sin límite cerca de $c$.` },
        { term: 'Periodo', def: r`Menor $T > 0$ tal que $f(x + T) = f(x)$ para todo $x$ del dominio.` },
        { term: 'Rama', def: r`Cada trozo de la gráfica entre dos asíntotas consecutivas.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración de $y = a\tan(bx)$ con $a = 1$ y $b = 1$. 1) Antes de mover nada, predice dónde estarán las asíntotas de $y=\tan(2x)$ y cuál será su periodo; luego pon $b = 2$ y comprueba. 2) Busca un valor de $b$ para el que las asíntotas más cercanas al eje $y$ estén en $x = \pm\frac{\pi}{6}$. 3) Mueve $a$: ¿qué cambia en la gráfica y qué **no** cambia? 4) Con tus resultados, escribe una fórmula que dé el periodo y la primera asíntota a partir de $b$, y comprueba con la lectura numérica.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 3, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: 0.5, max: 3, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-6.5, 6.5],
          y: [-6, 6],
          piTicks: true,
          fns: [{ expr: 'a*tan(b*x)', color: 'azul' }],
          vlines: [
            { at: 'pi/(2*b)', color: 'rojo', dashed: true },
            { at: '-pi/(2*b)', color: 'rojo', dashed: true },
          ],
          alt: 'Curva azul de la tangente y = a tan(b x) con dos asíntotas verticales punteadas rojas a ambos lados del origen.',
        }),
        readouts: [
          { label: r`Periodo $\frac{\pi}{b}$`, expr: 'pi/b', decimals: 2 },
          { label: r`Primera asíntota con $x>0$: $\frac{\pi}{2b}$`, expr: 'pi/(2*b)', decimals: 2 },
        ],
        prompt: r`Las rectas \rojo{rojas} marcan las asíntotas más cercanas al eje $y$. ¿Qué pasa con ellas y con el periodo cuando $b$ crece? ¿Y cuando cambias $a$?`,
      },
    },

    formulas: [
      r`\tan x = \frac{\sen x}{\cos x}, \quad \cot x = \frac{\cos x}{\sen x}`,
      r`\sec x = \frac{1}{\cos x}, \quad \csc x = \frac{1}{\sen x}`,
      r`\text{Periodo de } \tan(bx),\ \cot(bx): \quad \frac{\pi}{|b|}`,
      r`\text{Periodo de } \sec(bx),\ \csc(bx): \quad \frac{2\pi}{|b|}`,
      r`\text{Asíntotas: } \tan,\ \sec:\ x = \frac{(2k+1)\pi}{2b}; \quad \cot,\ \csc:\ x = \frac{k\pi}{b}`,
    ],

    mistakes: [
      {
        wrong: r`El periodo de $y = \tan x$ es $2\pi$, como el del seno.`,
        right: r`El periodo de $y = \tan x$ es $\pi$.`,
        why: r`Al sumar $\pi$ al ángulo, seno y coseno cambian de signo a la vez y su cociente no cambia: $\tan(x+\pi) = \tan x$. Solo la secante y la cosecante, que no son cocientes de ese tipo, necesitan $2\pi$.`,
      },
      {
        wrong: r`Las asíntotas de $y = \cot x$ están en $x = \frac{\pi}{2} + k\pi$.`,
        right: r`Las asíntotas de $y = \cot x$ están en $x = k\pi$.`,
        why: r`La cotangente es $\frac{\cos x}{\sen x}$: se rompe donde el **denominador** $\sen x$ vale cero. Pregúntate siempre cuál función está abajo.`,
      },
      {
        wrong: r`Las asíntotas de $y = \tan(2x)$ siguen en $x = \frac{\pi}{2} + k\pi$.`,
        right: r`$2x = \frac{\pi}{2} + k\pi \;\Rightarrow\; x = \frac{\pi}{4} + \frac{k\pi}{2}$`,
        why: r`Hay que igualar el argumento completo, $2x$, a $\frac{\pi}{2} + k\pi$ y después despejar $x$. Por eso todo se comprime a la mitad.`,
      },
    ],

    realWorld: r`La tangente da la pendiente de una rampa o de una línea de visión a partir de su ángulo, y su asíntota en $\frac{\pi}{2}$ refleja que una recta vertical no tiene pendiente. La secante y la cosecante aparecen al calcular longitudes inclinadas, como la de un cable tensado desde una torre.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'reconocer-grafica':
        return reconocerGrafica(rng, level);
      case 'asintotas-intervalo':
        return asintotasIntervalo(rng, level);
      case 'hallar-b':
        return hallarB(rng, level);
      default:
        return periodoAsintota(rng, level);
    }
  },
});
