/**
 * Sistemas lineales 2×2: sustitución y eliminación.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Lin,
  XY,
  eq2,
  lhsTex,
  sysTex,
  brace,
  tag,
  aligned,
  solveLin,
  maxDen,
  solutionAnswer,
  sumTex,
  divChain,
  numPart,
  solve2Steps,
} from './_sistemas-a';

const VARIANTS = ['sustitucion', 'eliminacion-directa', 'eliminacion-multiplicando', 'comprobar-par'] as const;
type Variant = (typeof VARIANTS)[number];

const FORMAT_INT = r`Escribe $x$ y $y$ como números enteros.`;
const FORMAT_FRAC = r`Escribe $x$ y $y$ como enteros o fracciones simplificadas.`;

const det2 = (e1: Lin, e2: Lin): number => e1.co[0] * e2.co[1] - e2.co[0] * e1.co[1];

/** Soluciones enteras (niveles 1 y 2) o racionales con denominador pequeño (nivel 3). */
function pickSolution(rng: Rng, level: Level): { x0: number; y0: number } {
  const lim = level === 1 ? 5 : 8;
  const x0 = rng.intNZ(-lim, lim);
  const y0 = rng.intNZ(-lim, lim);
  return { x0, y0 };
}

/** Constante de una ecuación para que pase por (x0, y0). */
const through = (a: number, b: number, x0: number, y0: number): Lin => eq2(a, b, a * x0 + b * y0);

/** ¿La solución es racional «amable» y no entera en alguna componente? */
function fractionalOk(sol: Frac[]): boolean {
  return maxDen(sol) >= 2 && maxDen(sol) <= 8;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: sustitución                                                    */
/* -------------------------------------------------------------------------- */

function sustitucion(rng: Rng, level: Level): Problem {
  const explicit = level === 1;
  let e1: Lin = eq2(1, -2, 3);
  let e2: Lin = eq2(2, 1, 4);
  let v = 0;
  let sol: Frac[] = [Frac.of(3), Frac.of(0)];
  for (let i = 0; i < 400; i++) {
    v = rng.int(0, 1);
    const w = 1 - v;
    const s = explicit ? 1 : rng.sign();
    const bLim = level === 1 ? 3 : 6;
    const b = rng.intNZ(-bLim, bLim);
    const cLim = level === 1 ? 4 : 6;
    const a2 = rng.intNZ(-cLim, cLim);
    const b2 = rng.intNZ(-cLim, cLim);
    if (level < 3) {
      const { x0, y0 } = pickSolution(rng, level);
      const co1 = [0, 0];
      co1[v] = s;
      co1[w] = b;
      e1 = eq2(co1[0], co1[1], co1[0] * x0 + co1[1] * y0);
      e2 = through(a2, b2, x0, y0);
    } else {
      const co1 = [0, 0];
      co1[v] = s;
      co1[w] = b;
      e1 = eq2(co1[0], co1[1], rng.int(-12, 12));
      e2 = eq2(a2, b2, rng.int(-15, 15));
    }
    if (det2(e1, e2) === 0) continue;
    const got = solveLin([e1, e2]);
    if (!got) continue;
    if (level === 3 && !fractionalOk(got)) continue;
    if (level < 3 && Math.abs(e2.k) > 60) continue;
    sol = got;
    break;
  }
  const w = 1 - v;
  const vN = XY[v];
  const wN = XY[w];
  const s = e1.co[v];
  const p = -s * e1.co[w];
  const q = s * e1.k;
  const exprTex = fmt.terms([[p, wN], [q, '']]);
  const cv = e2.co[v];
  const cw = e2.co[w];

  // Pasos
  const steps: SolutionStep[] = [];
  if (!explicit) {
    steps.push(
      step(
        r`En la ecuación 1, $${vN}$ tiene coeficiente $${s}$: despejarla no produce fracciones. Pasa el otro término al lado derecho${s < 0 ? ' y cambia el signo de todo' : ''}.`,
        `${vN} = ${exprTex}`,
        { prompt: r`Al despejar $${vN}$, ¿qué coeficiente queda en $${wN}$?`, answer: ans.num(p) },
      ),
    );
  }
  const subRow = fmt.terms(
    v === 0 ? [[cv, `(${exprTex})`], [cw, wN]] : [[cw, wN], [cv, `(${exprTex})`]],
  );
  steps.push(
    step(
      explicit
        ? r`La ecuación 1 ya tiene $${vN}$ despejada. En la ecuación 2, reemplaza $${vN}$ por esa expresión: así queda una sola incógnita.`
        : r`Sustituye esa expresión en la ecuación 2 (la otra, no la que acabas de usar): $${vN}$ se reemplaza por $${exprTex}$ y queda una sola incógnita.`,
      `${subRow} = ${e2.k}`,
    ),
  );
  const dist = fmt.terms(
    v === 0 ? [[cv * p, wN], [cv * q, ''], [cw, wN]] : [[cw, wN], [cv * p, wN], [cv * q, '']],
  );
  const A = cv * p + cw;
  const C = e2.k - cv * q;
  const wVal = Frac.of(C, A);
  steps.push(
    step(
      r`Distribuye, reduce los términos semejantes y pasa la constante al lado derecho.`,
      aligned([`${dist} &= ${e2.k}`, `${fmt.coef(A, wN)} &= ${C}`]),
      Math.abs(A) === 1
        ? { prompt: r`¿Cuánto vale $${wN}$?`, answer: numPart(wVal) }
        : { prompt: r`¿Cuál es el coeficiente de $${wN}$ después de reducir?`, answer: ans.num(A) },
    ),
  );
  if (Math.abs(A) !== 1) {
    steps.push(
      step(
        r`Divide ambos lados entre $${A}$ para despejar $${wN}$.`,
        `${wN} = ${divChain(C, A)}`,
        { prompt: r`¿Cuánto vale $${wN}$?`, answer: numPart(wVal) },
      ),
    );
  }
  const vVal = wVal.mul(p).add(q);
  const back =
    sumTex([[p, wVal]]) + (q === 0 ? '' : ` ${q < 0 ? '-' : '+'} ${Math.abs(q)}`);
  steps.push(
    step(
      r`Sustituye $${wN} = ${fmt.num(wVal)}$ en la expresión de $${vN}$ para hallar la otra incógnita.`,
      aligned([`${vN} &= ${back}`, `${vN} &= ${fmt.num(vVal)}`]),
      { prompt: r`¿Cuánto vale $${vN}$?`, answer: numPart(vVal) },
    ),
  );
  const solXY = v === 0 ? [vVal, wVal] : [wVal, vVal];
  const chk = solveLin([e1, e2]);
  if (!chk || !chk[0].equals(solXY[0]) || !chk[1].equals(solXY[1])) throw new Error('sustitucion: pasos inconsistentes');
  const checkEq = explicit ? e2 : e1;
  steps.push(
    step(
      explicit
        ? r`Comprueba en la ecuación 2: el par $(x, y) = (${fmt.num(solXY[0])}, ${fmt.num(solXY[1])})$ debe cumplirla.`
        : r`Comprueba en la ecuación 1: el par $(x, y) = (${fmt.num(solXY[0])}, ${fmt.num(solXY[1])})$ debe cumplirla.`,
      `${sumTex(checkEq.co.map((c, i): [number, Frac] => [c, solXY[i]]))} = ${checkEq.k}`,
    ),
  );

  const row1 = explicit ? `${vN} &= ${exprTex}${tag(1)}` : `${lhsTex(e1, XY)} &= ${e1.k}${tag(1)}`;
  const row2 = `${lhsTex(e2, XY)} &= ${e2.k}${tag(2)}`;
  const { answer, oracle } = solutionAnswer([e1, e2], solXY, [r`$x =$`, r`$y =$`]);
  return {
    variant: 'sustitucion',
    statement: r`Resuelve el sistema por **sustitución**. ${level === 3 ? FORMAT_FRAC : FORMAT_INT}

$$${brace([row1, row2])}$$`,
    answer,
    oracle,
    seconds: level === 1 ? 70 : level === 2 ? 110 : 170,
    hints: [
      explicit
        ? r`En la ecuación 1, $${vN}$ ya está despejada. Reemplaza $${vN}$ en la ecuación 2 por $${exprTex}$.`
        : r`En la ecuación 1, ${vN === 'x' ? '$x$' : '$y$'} tiene coeficiente $${s}$: despéjala ahí y sustituye el resultado en la ecuación 2.`,
      r`Tras sustituir solo queda una incógnita. Resuelve esa ecuación y luego regresa a la expresión despejada para hallar la otra.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 3: eliminación                                               */
/* -------------------------------------------------------------------------- */

type Mode = 'directa' | 'multiplo' | 'ambos';

/** Coeficientes de la incógnita a eliminar en cada ecuación. */
function coefPair(rng: Rng, level: Level, mode: Mode): [number, number] {
  if (mode === 'directa') {
    const m = rng.int(1, level === 1 ? 4 : 6);
    const s1 = rng.sign();
    const s2 = level === 1 ? -s1 : rng.sign();
    return [s1 * m, s2 * m];
  }
  if (mode === 'multiplo') {
    const p = rng.int(1, 3);
    const k = rng.int(2, level === 2 ? 3 : 4);
    const big = p * k;
    const [a, b] = rng.bool() ? [p, big] : [big, p];
    return [rng.sign() * a, rng.sign() * b];
  }
  const pairs: [number, number][] = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 7], [2, 7], [4, 3], [5, 6]];
  const [a, b] = rng.pick(pairs);
  return rng.bool() ? [rng.sign() * a, rng.sign() * b] : [rng.sign() * b, rng.sign() * a];
}

function eliminacion(rng: Rng, level: Level, mode: Mode): Problem {
  let e1 = eq2(1, 1, 2);
  let e2 = eq2(1, -1, 0);
  let t: 0 | 1 = 0;
  for (let i = 0; i < 500; i++) {
    t = rng.int(0, 1) as 0 | 1;
    const u = 1 - t;
    const [ta, tb] = coefPair(rng, level, mode);
    const lim = level === 1 ? 4 : 6;
    const ua = rng.intNZ(-lim, lim);
    const ub = rng.intNZ(-lim, lim);
    const c1 = [0, 0];
    const c2 = [0, 0];
    c1[t] = ta;
    c2[t] = tb;
    c1[u] = ua;
    c2[u] = ub;
    if (c1[0] * c2[1] - c2[0] * c1[1] === 0) continue;
    if (level < 3) {
      const { x0, y0 } = pickSolution(rng, level);
      e1 = through(c1[0], c1[1], x0, y0);
      e2 = through(c2[0], c2[1], x0, y0);
      if (Math.max(Math.abs(e1.k), Math.abs(e2.k)) > 70) continue;
    } else {
      e1 = eq2(c1[0], c1[1], rng.int(-14, 14));
      e2 = eq2(c2[0], c2[1], rng.int(-14, 14));
      const got = solveLin([e1, e2]);
      if (!got || !fractionalOk(got)) continue;
    }
    break;
  }
  const { steps, sol } = solve2Steps(e1, e2, t, XY);
  const chk = solveLin([e1, e2]);
  if (!chk || !chk[0].equals(sol[0]) || !chk[1].equals(sol[1])) throw new Error('eliminacion: pasos inconsistentes');
  const tN = XY[t];
  const { answer, oracle } = solutionAnswer([e1, e2], sol, [r`$x =$`, r`$y =$`]);
  const a = e1.co[t];
  const b = e2.co[t];
  const hintFirst =
    mode === 'directa'
      ? r`Fíjate en los coeficientes de $${tN}$ ($${a}$ y $${b}$): son iguales en valor absoluto. Si tienen signos opuestos se **suman** las ecuaciones; si tienen el mismo signo se **restan**.`
      : mode === 'multiplo'
        ? r`Los coeficientes de $${tN}$ son $${a}$ y $${b}$: multiplica una de las ecuaciones por el número que iguale los valores absolutos.`
        : r`Los coeficientes de $${tN}$ son $${a}$ y $${b}$: busca un número común al que llevar ambos (su múltiplo común más pequeño) y multiplica **las dos** ecuaciones.`;
  return {
    variant: mode === 'directa' ? 'eliminacion-directa' : 'eliminacion-multiplicando',
    statement: r`Resuelve el sistema por **eliminación**. ${level === 3 ? FORMAT_FRAC : FORMAT_INT}

$$${sysTex([e1, e2], XY)}$$`,
    answer,
    oracle,
    seconds: mode === 'directa' ? (level === 1 ? 70 : 100) : level === 3 ? 190 : 140,
    hints: [
      hintFirst,
      r`Cuando una incógnita desaparece, resuelve la ecuación que queda y sustituye en una de las originales para hallar la otra.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿cuál par es la solución?                                      */
/* -------------------------------------------------------------------------- */

function comprobarPar(rng: Rng, level: Level): Problem {
  for (let attempt = 0; attempt < 300; attempt++) {
    const { x0, y0 } = pickSolution(rng, level);
    if (x0 === y0) continue;
    const lim = level === 1 ? 4 : 6;
    const e1 = through(rng.intNZ(-lim, lim), rng.intNZ(-lim, lim), x0, y0);
    const e2 = through(rng.intNZ(-lim, lim), rng.intNZ(-lim, lim), x0, y0);
    if (det2(e1, e2) === 0) continue;
    const g1 = gcd(Math.abs(e1.co[0]), Math.abs(e1.co[1]));
    const g2 = gcd(Math.abs(e2.co[0]), Math.abs(e2.co[1]));
    const k1 = rng.sign();
    const k2 = rng.sign();
    // Puntos que cumplen solo una ecuación y el par con las coordenadas intercambiadas.
    const only1: [number, number] = [x0 + (k1 * e1.co[1]) / g1, y0 - (k1 * e1.co[0]) / g1];
    const only2: [number, number] = [x0 + (k2 * e2.co[1]) / g2, y0 - (k2 * e2.co[0]) / g2];
    const swapped: [number, number] = [y0, x0];
    const options: [number, number][] = [[x0, y0], only1, only2, swapped];
    const keys = new Set(options.map((o) => o.join(',')));
    if (keys.size !== 4) continue;
    if (options.some((o) => Math.abs(o[0]) > 12 || Math.abs(o[1]) > 12)) continue;
    const pts = options.map(([a, b]) => fmt.point(a, b));
    const val = (e: Lin, o: [number, number]): number => e.co[0] * o[0] + e.co[1] * o[1];
    const rows = (e: Lin, which: [number, number][]): string[] =>
      which.map((o) => {
        const total = val(e, o);
        const body = sumTex(e.co.map((c, i): [number, Frac] => [c, Frac.of(o[i])]));
        return `${fmt.point(o[0], o[1])}: \\; ${body} = ${total} ${total === e.k ? r`\checkmark` : r`\neq ${e.k}`}`;
      });
    const pass1 = options.filter((o) => val(e1, o) === e1.k);
    const pass2 = pass1.filter((o) => val(e2, o) === e2.k);
    if (pass2.length !== 1) continue;
    // La verificación solo muestra el enunciado: cada pregunta lleva su par, y su valor no se adivina.
    const telling = (e: Lin, o: [number, number]): boolean => val(e, o) !== e.k && Math.abs(val(e, o)) >= 3;
    const probe = [only2, swapped].find((o) => telling(e1, o));
    if (!probe || !telling(e2, only1)) continue;
    return {
      variant: 'comprobar-par',
      statement: r`¿Cuál de los siguientes pares $(x, y)$ es la solución del sistema?

$$${sysTex([e1, e2], XY)}$$`,
      answer: ans.choice(pts.map((p) => r`$${p}$`), 0),
      seconds: 60,
      hints: [
        r`Una solución debe hacer verdaderas las **dos** ecuaciones a la vez: sustituye cada par en ellas.`,
        r`Empieza por la ecuación 1: descarta los pares que no la cumplen y prueba los demás en la ecuación 2.`,
      ],
      solution: [
        step(
          r`Una solución del sistema debe cumplir **las dos** ecuaciones. Sustituye cada par en la ecuación 1 y compara con el lado derecho, $${e1.k}$.`,
          aligned(rows(e1, options)),
          { prompt: r`Sustituye el par $(x, y) = ${fmt.point(probe[0], probe[1])}$ en la ecuación 1. ¿Cuánto vale el lado izquierdo?`, answer: ans.num(val(e1, probe)) },
        ),
        step(
          r`Cumplir una sola ecuación no basta. Prueba en la ecuación 2 los pares que pasaron la primera prueba.`,
          aligned(rows(e2, pass1)),
          { prompt: r`Ahora sustituye el par $(x, y) = ${fmt.point(only1[0], only1[1])}$ en la ecuación 2. ¿Cuánto vale el lado izquierdo?`, answer: ans.num(val(e2, only1)) },
        ),
        step(
          r`Solo $${fmt.point(x0, y0)}$ cumple las dos ecuaciones; los demás fallan en al menos una ecuación. Los que cumplían solo la primera están sobre una de las rectas, pero no en el punto donde se cruzan.`,
        ),
      ],
    };
  }
  throw new Error('comprobar-par: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sistemas/sustitucion-eliminacion',

  lesson: {
    intro: r`Un **sistema** de dos ecuaciones lineales pide un par $(x, y)$ que haga verdaderas las dos ecuaciones a la vez; en el plano, es el punto donde se cruzan dos rectas. Hay dos métodos para hallarlo sin dibujar: por **sustitución** despejas una incógnita y la reemplazas en la otra ecuación, y por **eliminación** combinas las ecuaciones para que una incógnita desaparezca. Los dos llevan a la misma solución.`,

    visual: {
      text: r`Cada ecuación del sistema es una recta. La recta \azul{azul} es $\azul{y = 2x - 1}$ y la recta \rojo{roja} es $\rojo{y = -x + 5}$. Cada punto de una recta cumple su ecuación, pero solo el punto \verde{verde} está en las dos: es la solución $\verde{(2, 3)}$.

Para hallarlo sin dibujar, iguala lo que valen las dos $y$ (esto es sustituir): $\azul{2x - 1} = \rojo{-x + 5}$, de donde $3x = 6$ y $x = 2$. Luego $y = 2(2) - 1 = 3$.

En la tabla, las dos columnas de $y$ solo coinciden cuando $x = 2$.`,
      figures: [
        {
          figure: graph({
            x: [-2, 6],
            y: [-3, 7],
            equalAspect: true,
            fns: [
              { expr: '2x - 1', color: 'azul', label: r`y = 2x - 1` },
              { expr: '-x + 5', color: 'rojo', label: r`y = -x + 5` },
            ],
            points: [{ x: 2, y: 3, color: 'verde', label: r`(2, 3)` }],
            alt: `Dos rectas en el plano: una azul que sube y una roja que baja. Se cruzan en el punto verde dos coma tres.`,
          }),
          caption: r`Solo el punto \verde{$(2, 3)$} está en las dos rectas: ahí se cumplen las dos ecuaciones.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$\azul{2x - 1}$`, r`$\rojo{-x + 5}$`],
            rows: [
              ['$0$', r`$\azul{-1}$`, r`$\rojo{5}$`],
              ['$1$', r`$\azul{1}$`, r`$\rojo{4}$`],
              [r`$\verde{2}$`, r`$\verde{3}$`, r`$\verde{3}$`],
              ['$3$', r`$\azul{5}$`, r`$\rojo{2}$`],
            ],
            alt: `Tabla con valores de x de cero a tres y los valores de las dos rectas. Las dos coinciden, con valor tres, cuando x vale dos.`,
          }),
          caption: r`Las dos rectas dan el mismo valor de $y$ solo cuando $x = 2$.`,
        },
      ],
    },

    auditory: {
      script:
        'Un sistema de ecuaciones es una pregunta con dos condiciones: buscas dos números que cumplan las dos ecuaciones al mismo tiempo. ' +
        'Hay dos caminos para encontrarlos. ' +
        'El primero es sustituir. Despejas una incógnita en una ecuación, por ejemplo, equis igual a algo con ye. Luego ese algo lo metes en la otra ecuación, en el lugar de equis. ' +
        'Así la otra ecuación se queda con una sola incógnita, y esa sí sabes resolverla. ' +
        'El segundo camino es eliminar. Sumas o restas las dos ecuaciones completas para que una incógnita se cancele. ' +
        'Si los coeficientes son opuestos, sumas. Si son iguales, restas. Si no se parecen, multiplicas una o las dos ecuaciones por un número hasta que se parezcan. ' +
        'Y en cualquiera de los dos caminos, al final regresas a una ecuación original para encontrar la segunda incógnita, y compruebas que el par funcione en las dos.',
      mnemonic: 'Sustituir es reemplazar; eliminar es hacer que una incógnita desaparezca. Y siempre: comprobar en las dos.',
      selfTalk: '¿Cómo decides si te conviene más sustituir o eliminar para un sistema que acabas de ver?',
    },

    reading: {
      text: r`**Definición.** Un sistema lineal $2 \times 2$ es un par de ecuaciones
$$\begin{cases} a_1 x + b_1 y = c_1 \\ a_2 x + b_2 y = c_2 \end{cases}$$
Una **solución** es un par $(x, y)$ que satisface ambas ecuaciones. Geométricamente es un punto común a las dos rectas.

**Método de sustitución.**

1. Despeja una incógnita en una de las ecuaciones (conviene una con coeficiente $1$ o $-1$).
2. Sustituye la expresión obtenida en la **otra** ecuación; queda una ecuación con una sola incógnita.
3. Resuelve esa ecuación.
4. Sustituye el valor encontrado en la expresión despejada para hallar la otra incógnita.
5. Comprueba el par en las dos ecuaciones.

**Método de eliminación.**

1. Multiplica una o ambas ecuaciones (todos sus términos) por números distintos de cero, de modo que los coeficientes de una incógnita sean opuestos.
2. Suma las ecuaciones: esa incógnita desaparece. Si quedaron coeficientes iguales, resta.
3. Resuelve la ecuación resultante.
4. Sustituye en una ecuación original para hallar la otra incógnita.
5. Comprueba el par en las dos ecuaciones.

**Notas.**

- Multiplicar una ecuación por un número distinto de cero produce una ecuación equivalente: no cambia la solución.
- Sumar o restar ecuaciones tampoco la cambia, porque se suman cantidades iguales a ambos lados.
- Si las dos incógnitas desaparecen al eliminar, el sistema no tiene una única solución (se estudia en el tema siguiente).
- Las soluciones pueden ser fracciones; no significa que te equivocaste.`,
      terms: [
        { term: 'Sistema de ecuaciones', def: r`Conjunto de ecuaciones que deben cumplirse a la vez.` },
        { term: 'Solución de un sistema', def: r`Valores de las incógnitas que hacen verdaderas todas las ecuaciones; para dos incógnitas, un par $(x, y)$.` },
        { term: 'Sustitución', def: r`Método que despeja una incógnita y la reemplaza en la otra ecuación.` },
        { term: 'Eliminación', def: r`Método que suma o resta ecuaciones (multiplicadas si hace falta) para cancelar una incógnita.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $b$: la recta roja $y = -x + b$ se desplaza y su cruce con la recta azul $y = 2x - 1$ cambia. **Predice** antes de mover: si $b$ aumenta, ¿el punto de cruce sube o baja? Luego (1) consigue un cruce con $x$ y $y$ enteros y anota qué valores de $b$ lo logran; (2) comprueba con sustitución: al igualar $2x - 1 = -x + b$ queda $3x = b + 1$. ¿Qué debe cumplir $b + 1$ para que $x$ sea entero? ¿Y qué debe cumplir $b$ para que $y = 2x - 1$ también lo sea?`,
      explore: {
        params: [{ name: 'b', label: 'b', min: -5, max: 8, step: 1, value: 5 }],
        graph: graph({
          x: [-6, 6],
          y: [-6, 8],
          equalAspect: true,
          fns: [
            { expr: '2x - 1', color: 'azul' },
            { expr: '-x + b', color: 'rojo' },
          ],
          points: [{ x: '(b + 1)/3', y: '(2b - 1)/3', color: 'verde' }],
          alt: `Una recta azul fija que sube y una recta roja que baja y se desplaza según el deslizador. Un punto verde marca el cruce de las dos rectas.`,
        }),
        readouts: [
          { label: r`Coordenada $x$ del cruce`, expr: '(b + 1)/3', decimals: 2 },
          { label: r`Coordenada $y$ del cruce`, expr: '(2b - 1)/3', decimals: 2 },
        ],
        prompt: r`El punto \verde{verde} es la solución del sistema $y = 2x - 1$, $y = -x + b$. Busca valores de $b$ donde ambas coordenadas sean enteras.`,
      },
    },

    formulas: [
      r`\begin{cases} a_1 x + b_1 y = c_1 \\ a_2 x + b_2 y = c_2 \end{cases}`,
      r`\text{Sustitución: } y = mx + k \;\Rightarrow\; \text{reemplaza } y \text{ en la otra ecuación}`,
      r`\text{Eliminación: } p\,(a_1 x + b_1 y = c_1) \ \text{y}\ q\,(a_2 x + b_2 y = c_2) \;\Rightarrow\; \text{coeficientes opuestos}`,
    ],

    mistakes: [
      {
        wrong: r`De $x + y = 5$ despejas $y = 5 - x$ y lo sustituyes en la misma ecuación: $x + (5 - x) = 5$, o sea $5 = 5$.`,
        right: r`Sustituye $y = 5 - x$ en la **otra** ecuación del sistema.`,
        why: r`Una ecuación ya está «usada» al despejar. Si la reemplazas en sí misma obtienes una igualdad que siempre es cierta y no avanzas. Anota con qué ecuación despejaste y sustituye en la otra.`,
      },
      {
        wrong: r`Al multiplicar $2x + 3y = 7$ por $3$ escribes $6x + 9y = 7$.`,
        right: r`$6x + 9y = 21$`,
        why: r`Multiplicar una ecuación significa multiplicar **todos** sus términos, también el lado derecho. Si no, cambias la ecuación y la solución deja de ser la misma.`,
      },
      {
        wrong: r`Para eliminar $y$ en $4x + 3y = 10$ y $2x - 3y = 2$ restas las ecuaciones y obtienes $2x = 8$.`,
        right: r`Los coeficientes de $y$ son opuestos ($3$ y $-3$): **suma**, y queda $6x = 12$.`,
        why: r`Para cancelar una incógnita, coeficientes opuestos se suman y coeficientes iguales se restan. Antes de operar, mira el signo de los coeficientes que quieres eliminar.`,
      },
    ],

    realWorld: r`Un sistema aparece cuando dos condiciones deben cumplirse a la vez: dos planes de precios que se igualan, la cantidad de boletos de dos tipos que suman un total y un ingreso, o dos fuerzas que equilibran un objeto.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'eliminacion-directa':
        return eliminacion(rng, level, 'directa');
      case 'eliminacion-multiplicando':
        return eliminacion(rng, level, level === 2 ? rng.pick<Mode>(['multiplo', 'multiplo', 'ambos']) : level === 3 ? 'ambos' : 'multiplo');
      case 'comprobar-par':
        return comprobarPar(rng, level);
      default:
        return sustitucion(rng, level);
    }
  },
});
