/**
 * Coordenadas en tres dimensiones: ubicar puntos, distancias y ecuaciones de esferas.
 */
import { defineTopic, r, ans, step, fmt, graph, space, simplifySqrt, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type V3,
  VARS3,
  lengthAnswer,
  lengthTex,
  ptTex,
  randV3,
  sphereLhsExpr,
  sphereLhsTex,
  vnorm2,
  vsub,
  vzero,
} from './_vectores-b';

const VARIANTS = ['ubicar', 'distancia', 'esfera-ecuacion', 'interpretar-esfera'] as const;
type Variant = (typeof VARIANTS)[number];

/** Cuaternas pitagóricas (a, b, c, d) con a² + b² + c² = d²: distancias enteras. */
const QUADS: [number, number, number, number][] = [
  [1, 2, 2, 3],
  [2, 3, 6, 7],
  [1, 4, 8, 9],
  [4, 4, 7, 9],
  [2, 6, 9, 11],
  [6, 6, 7, 11],
  [2, 4, 4, 6],
  [3, 4, 12, 13],
];

/** Vector con las componentes de una cuaterna, en orden y con signos al azar. */
function quadVector(rng: Rng, q: [number, number, number, number]): V3 {
  const c = rng.shuffle([q[0], q[1], q[2]]);
  return [c[0] * rng.sign(), c[1] * rng.sign(), c[2] * rng.sign()];
}

/** `3` o `(-3)`, para sustituir en una expresión del motor. */
const par = (n: number): string => (n < 0 ? `(${n})` : `${n}`);

const sq = (n: number): number => n * n;

/* -------------------------------------------------------------------------- */
/*  Variante 1: ubicar puntos                                                   */
/* -------------------------------------------------------------------------- */

const COORD = ['x', 'y', 'z'] as const;
/** Plano coordenado: el índice es la coordenada que vale 0 en él. */
const PLANES = [
  { name: 'xy', zero: 2 },
  { name: 'xz', zero: 1 },
  { name: 'yz', zero: 0 },
];

function ubicar(rng: Rng, level: Level): Problem {
  const kinds =
    level === 1
      ? ['proyeccion', 'distancia-plano']
      : level === 2
        ? ['proyeccion', 'distancia-plano', 'reflexion-plano']
        : ['reflexion-plano', 'reflexion-eje', 'distancia-eje'];
  const kind = rng.pick(kinds);
  const P: V3 = level === 1 ? [rng.int(1, 6), rng.int(1, 6), rng.int(1, 6)] : randV3(rng, -7, 7, true);
  const pl = rng.pick(PLANES);
  const ax = rng.int(0, 2); // eje elegido (para los casos con eje)
  const zv = COORD[pl.zero];
  const figure = space({
    x: [-7, 7],
    y: [-7, 7],
    z: [-7, 7],
    vectors: [{ from: [0, 0, 0], to: P, color: 'azul' }],
    points: [{ at: P, label: r`P`, color: 'rojo' }],
    alt: 'Tres ejes coordenados en el espacio con un punto rojo P y una flecha azul que va del origen hasta él.',
  });
  const Ptex = ptTex(P);

  if (kind === 'proyeccion') {
    const ans3 = [...P] as V3;
    ans3[pl.zero] = 0;
    return {
      variant: 'ubicar',
      statement: r`La proyección de un punto sobre un plano coordenado es el punto de ese plano que queda justo «debajo» o «encima» de él (a la distancia más corta). ¿Cuáles son las coordenadas de la proyección del punto $P = ${Ptex}$ sobre el plano $${pl.name}$?`,
      figure,
      answer: ans.tuple(ans3),
      seconds: 40,
      hints: [
        r`En el plano $${pl.name}$ todos los puntos cumplen $${zv} = 0$.`,
        r`Al proyectar, el punto se mueve solo en la dirección perpendicular al plano: las otras dos coordenadas no cambian.`,
      ],
      solution: [
        step(
          r`Todo punto del plano $${pl.name}$ tiene la coordenada $${zv}$ igual a $0$. Esa es la dirección perpendicular al plano.`,
        ),
        step(
          r`Para proyectar, deja igual las otras dos coordenadas y cambia $${zv}$ por $0$.`,
          r`${Ptex} \longrightarrow ${ptTex(ans3)}`,
        ),
      ],
    };
  }

  if (kind === 'distancia-plano') {
    const d = Math.abs(P[pl.zero]);
    return {
      variant: 'ubicar',
      statement: r`¿A qué distancia está el punto $P = ${Ptex}$ del plano $${pl.name}$? (Una distancia nunca es negativa.)`,
      figure,
      answer: ans.num(d),
      seconds: 30,
      hints: [r`La distancia a un plano coordenado se mide en línea recta y perpendicular a él. ¿En qué coordenada?`],
      solution: [
        step(
          r`El plano $${pl.name}$ es el plano $${zv} = 0$, así que la distancia se mide a lo largo de la dirección de $${zv}$.`,
        ),
        step(
          r`La coordenada $${zv}$ de $P$ es $${P[pl.zero]}$; su distancia a $0$ es el valor absoluto.`,
          r`d = |${P[pl.zero]}| = ${d}`,
        ),
      ],
    };
  }

  if (kind === 'reflexion-plano') {
    const ans3 = [...P] as V3;
    ans3[pl.zero] = -P[pl.zero];
    return {
      variant: 'ubicar',
      statement: r`Halla el punto simétrico de $P = ${Ptex}$ respecto al plano $${pl.name}$: el que queda al otro lado del plano, en línea recta con $P$ y a la misma distancia.`,
      figure,
      answer: ans.tuple(ans3),
      seconds: 45,
      hints: [
        r`El plano $${pl.name}$ es $${zv} = 0$. Reflejar respecto a él solo afecta a la coordenada $${zv}$.`,
      ],
      solution: [
        step(
          r`El plano $${pl.name}$ es $${zv} = 0$. Un punto y su simétrico están en una recta perpendicular al plano, así que solo cambia la coordenada $${zv}$.`,
        ),
        step(
          r`La coordenada $${zv}$ de $P$ es $${P[pl.zero]}$, a ${Math.abs(P[pl.zero])} ${Math.abs(P[pl.zero]) === 1 ? 'unidad' : 'unidades'} del plano. El simétrico queda a la misma distancia del otro lado: su $${zv}$ es $${-P[pl.zero]}$.`,
          r`${Ptex} \longrightarrow ${ptTex(ans3)}`,
          { prompt: r`¿Cuál es la coordenada $${zv}$ del punto simétrico?`, answer: ans.num(-P[pl.zero]) },
        ),
        step(r`Las otras dos coordenadas se quedan igual, así que el simétrico es $${ptTex(ans3)}$.`),
      ],
    };
  }

  if (kind === 'reflexion-eje') {
    const ans3 = P.map((v, i) => (i === ax ? v : -v)) as V3;
    const a = COORD[ax];
    const others = COORD.filter((_, i) => i !== ax);
    return {
      variant: 'ubicar',
      statement: r`Halla el punto simétrico de $P = ${Ptex}$ respecto al eje $${a}$: el que se obtiene al girar $P$ media vuelta alrededor de ese eje.`,
      figure,
      answer: ans.tuple(ans3),
      seconds: 60,
      hints: [
        r`Los puntos del eje $${a}$ cumplen $${others[0]} = 0$ y $${others[1]} = 0$. Un giro de media vuelta alrededor del eje no mueve la coordenada $${a}$.`,
      ],
      solution: [
        step(
          r`Al girar media vuelta alrededor del eje $${a}$, la coordenada $${a}$ no cambia: el punto conserva su posición a lo largo de ese eje.`,
        ),
        step(
          r`El punto pasa al lado opuesto del eje, así que las coordenadas $${others[0]}$ y $${others[1]}$ cambian de signo.`,
          r`${Ptex} \longrightarrow ${ptTex(ans3)}`,
          { prompt: r`¿Cuál es la coordenada $${others[0]}$ del punto simétrico?`, answer: ans.num(-P[COORD.indexOf(others[0])]) },
        ),
        step(r`El simétrico es $${ptTex(ans3)}$.`),
      ],
    };
  }

  // distancia-eje
  const a = COORD[ax];
  const others = COORD.filter((_, i) => i !== ax);
  const [u, v] = P.filter((_, i) => i !== ax);
  const n = sq(u) + sq(v);
  return {
    variant: 'ubicar',
    statement: r`¿A qué distancia está el punto $P = ${Ptex}$ del eje $${a}$? Si no es entera, déjala como raíz simplificada.`,
    figure,
    answer: lengthAnswer(n),
    oracle: { kind: 'value', expr: `sqrt(${sq(u)} + ${sq(v)})` },
    seconds: 70,
    hints: [
      r`El punto del eje $${a}$ más cercano a $P$ tiene la misma coordenada $${a}$ que $P$ y ceros en las otras dos.`,
      r`La distancia entre $P$ y ese punto es un cálculo de Pitágoras con las coordenadas $${others[0]}$ y $${others[1]}$.`,
    ],
    solution: [
      step(
        r`El punto del eje $${a}$ más cercano a $P$ es el que tiene la misma coordenada $${a}$ y ceros en $${others[0]}$ y en $${others[1]}$. La distancia entre ambos solo involucra esas dos coordenadas.`,
      ),
      step(
        r`Aplica Pitágoras con las coordenadas $${others[0]}$ y $${others[1]}$ de $P$.`,
        r`d = \sqrt{${fmt.paren(u)}^{2} + ${fmt.paren(v)}^{2}} = \sqrt{${sq(u)} + ${sq(v)}} = \sqrt{${n}}`,
        { prompt: r`¿Cuánto vale $${fmt.paren(u)}^2 + ${fmt.paren(v)}^2$?`, answer: ans.num(n) },
      ),
      step(
        isPerfectSquare(n)
          ? r`Como $${n}$ es un cuadrado perfecto, la distancia es un entero.`
          : simplifySqrt(n).coef > 1
            ? r`Extrae el cuadrado perfecto del radicando: $${n} = ${sq(simplifySqrt(n).coef)} \cdot ${simplifySqrt(n).radicand}$.`
            : r`El radicando no tiene factores cuadrados, así que la raíz ya está simplificada.`,
        r`d = ${lengthTex(n)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: distancia entre dos puntos                                     */
/* -------------------------------------------------------------------------- */

function distancia(rng: Rng, level: Level): Problem {
  let A: V3 = [0, 0, 0];
  let d: V3 = [1, 2, 2];
  for (let i = 0; i < 100; i++) {
    if (level === 1) d = quadVector(rng, rng.pick(QUADS.slice(0, 6)));
    else if (level === 2) d = randV3(rng, -6, 6, true);
    else d = randV3(rng, -9, 9, true);
    const n = vnorm2(d);
    if (level === 1) break;
    const sq0 = isPerfectSquare(n);
    if (level === 2 && (!sq0 || rng.bool(0.2))) break;
    if (level === 3 && !sq0 && simplifySqrt(n).coef > 1) break;
  }
  const lo = level === 1 ? -3 : -5;
  const hi = level === 1 ? 3 : 5;
  A = randV3(rng, lo, hi);
  const B: V3 = [A[0] + d[0], A[1] + d[1], A[2] + d[2]];
  const n = vnorm2(d);
  const sa = simplifySqrt(n);
  return {
    variant: 'distancia',
    statement: r`Calcula la distancia entre los puntos $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$. Si no es un número entero, deja la respuesta como raíz simplificada.`,
    answer: lengthAnswer(n),
    oracle: { kind: 'value', expr: `sqrt((${par(B[0])} - ${par(A[0])})^2 + (${par(B[1])} - ${par(A[1])})^2 + (${par(B[2])} - ${par(A[2])})^2)` },
    seconds: level === 1 ? 50 : 80,
    hints: [
      r`Resta las coordenadas una por una: $x_2 - x_1$, $y_2 - y_1$ y $z_2 - z_1$.`,
      isPerfectSquare(n) || sa.coef === 1
        ? r`Eleva cada diferencia al cuadrado, suma los tres resultados y saca la raíz cuadrada.`
        : r`Eleva cada diferencia al cuadrado, suma y saca la raíz. Si el radicando no es cuadrado perfecto, busca el cuadrado perfecto más grande que lo divide.`,
    ],
    solution: [
      step(
        r`La distancia en el espacio es el teorema de Pitágoras con tres diferencias.`,
        r`d = \sqrt{(x_2 - x_1)^{2} + (y_2 - y_1)^{2} + (z_2 - z_1)^{2}}`,
      ),
      step(
        r`Resta coordenada a coordenada: $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$. (Al elevar al cuadrado, el orden de la resta no importa.)`,
        r`d = \sqrt{${fmt.paren(d[0])}^{2} + ${fmt.paren(d[1])}^{2} + ${fmt.paren(d[2])}^{2}}`,
        { prompt: r`¿Cuánto vale $x_2 - x_1$?`, answer: ans.num(d[0]) },
      ),
      step(
        r`Eleva al cuadrado y suma.`,
        r`d = \sqrt{${sq(d[0])} + ${sq(d[1])} + ${sq(d[2])}} = \sqrt{${n}}`,
        { prompt: r`¿Cuánto vale la suma de los tres cuadrados?`, answer: ans.num(n) },
      ),
      step(
        isPerfectSquare(n)
          ? r`Como $${n} = ${Math.sqrt(n)}^2$, la raíz es un entero.`
          : sa.coef > 1
            ? r`Extrae el cuadrado perfecto del radicando: $${n} = ${sq(sa.coef)} \cdot ${sa.radicand}$, así que sale $${sa.coef}$ de la raíz.`
            : r`El radicando $${n}$ no tiene factores cuadrados, así que la raíz ya está simplificada.`,
        r`d = ${lengthTex(n)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: escribir la ecuación de una esfera                             */
/* -------------------------------------------------------------------------- */

const STD = r`(x - h)^{2} + (y - k)^{2} + (z - l)^{2} = r^{2}`;

function negNote(C: V3): string {
  return C.some((v) => v < 0)
    ? r` Recuerda que restar un número negativo suma: por ejemplo, $x - (-2) = x + 2$.`
    : '';
}

function esferaEcuacion(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? ['centro-radio'] : level === 2 ? ['centro-radio', 'centro-punto', 'centro-punto'] : ['centro-punto', 'diametro', 'diametro'];
  const kind = rng.pick(kinds);

  if (kind === 'centro-radio') {
    let C: V3 = [1, 2, 3];
    for (let i = 0; i < 50; i++) {
      C = randV3(rng, level === 1 ? -4 : -6, level === 1 ? 4 : 6);
      if (!vzero(C)) break;
    }
    const rad = level === 1 ? rng.int(2, 5) : rng.int(2, 9);
    const n = rad * rad;
    return {
      variant: 'esfera-ecuacion',
      statement: r`Escribe la ecuación de la esfera con centro en $C = ${ptTex(C)}$ y radio $${rad}$. No hace falta desarrollar los cuadrados.`,
      answer: ans.eq(sphereLhsExpr(C), `${n}`, 'implicit', VARS3),
      seconds: 60,
      hints: [
        r`La esfera es el conjunto de puntos a distancia $r$ del centro. Su ecuación estándar es $${STD}$.`,
        r`Ojo: en la ecuación va $r^2$, no $r$.`,
      ],
      solution: [
        step(
          r`Una esfera de centro $(h, k, l)$ y radio $r$ es el conjunto de puntos $(x, y, z)$ cuya distancia al centro es $r$. Al elevar al cuadrado la fórmula de la distancia queda su ecuación estándar.`,
          STD,
        ),
        step(
          r`Con el centro $(h, k, l) = ${ptTex(C)}$ y $r = ${rad}$, calcula $r^2$.`,
          r`r^{2} = ${rad}^{2} = ${n}`,
          { prompt: r`¿Cuánto vale $r^2$?`, answer: ans.num(n) },
        ),
        step(
          r`Sustituye el centro y $r^2$.${negNote(C)}`,
          r`${sphereLhsTex(C)} = ${n}`,
        ),
      ],
    };
  }

  if (kind === 'centro-punto') {
    let C: V3 = [0, 1, 2];
    for (let i = 0; i < 50; i++) {
      C = randV3(rng, -5, 5);
      if (!vzero(C)) break;
    }
    const d: V3 = level === 2 ? randV3(rng, -4, 4, true) : randV3(rng, -6, 6, true);
    const P: V3 = [C[0] + d[0], C[1] + d[1], C[2] + d[2]];
    const n = vnorm2(d);
    return {
      variant: 'esfera-ecuacion',
      statement: r`Escribe la ecuación de la esfera con centro en $C = ${ptTex(C)}$ que pasa por el punto $P = ${ptTex(P)}$. No hace falta desarrollar los cuadrados.`,
      answer: ans.eq(sphereLhsExpr(C), `${n}`, 'implicit', VARS3),
      seconds: 90,
      hints: [
        r`El radio es la distancia del centro $C$ al punto $P$, porque $P$ está sobre la esfera.`,
        r`En la ecuación solo se necesita $r^2$: es la suma de los cuadrados de las diferencias, sin sacar la raíz.`,
      ],
      solution: [
        step(r`Parte de la ecuación estándar de la esfera de centro $(h, k, l)$ y radio $r$.`, STD),
        step(
          r`Como $P$ está en la esfera, $r$ es la distancia de $C$ a $P$. Para obtener $r^2$ basta sumar los cuadrados de las diferencias (sin sacar la raíz).`,
          r`r^{2} = (${P[0]} - ${fmt.paren(C[0])})^{2} + (${P[1]} - ${fmt.paren(C[1])})^{2} + (${P[2]} - ${fmt.paren(C[2])})^{2} = ${sq(d[0])} + ${sq(d[1])} + ${sq(d[2])} = ${n}`,
          { prompt: r`¿Cuánto vale $r^2$?`, answer: ans.num(n) },
        ),
        step(
          r`Sustituye el centro $${ptTex(C)}$ y $r^2 = ${n}$.${negNote(C)}`,
          r`${sphereLhsTex(C)} = ${n}`,
        ),
      ],
    };
  }

  // diametro: extremos A = M + e, B = M - e
  let M: V3 = [1, 0, 2];
  for (let i = 0; i < 50; i++) {
    M = randV3(rng, -4, 4);
    if (!vzero(M)) break;
  }
  const e = randV3(rng, -4, 4, true);
  const A: V3 = [M[0] + e[0], M[1] + e[1], M[2] + e[2]];
  const B: V3 = [M[0] - e[0], M[1] - e[1], M[2] - e[2]];
  const n = vnorm2(e);
  return {
    variant: 'esfera-ecuacion',
    statement: r`Los puntos $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$ son los extremos de un diámetro de una esfera. Escribe la ecuación de la esfera. No hace falta desarrollar los cuadrados.`,
    answer: ans.eq(sphereLhsExpr(M), `${n}`, 'implicit', VARS3),
    seconds: 120,
    hints: [
      r`El centro de la esfera es el punto medio del diámetro: promedia las coordenadas de $A$ y $B$.`,
      r`El radio es la distancia del centro a cualquiera de los dos extremos.`,
    ],
    solution: [
      step(
        r`El centro es el punto medio del diámetro: se promedian las coordenadas de los extremos.`,
        r`C = \left( \frac{${A[0]} + ${fmt.paren(B[0])}}{2}, \frac{${A[1]} + ${fmt.paren(B[1])}}{2}, \frac{${A[2]} + ${fmt.paren(B[2])}}{2} \right) = ${ptTex(M)}`,
        { prompt: r`¿Cuál es la coordenada $x$ del centro?`, answer: ans.num(M[0]) },
      ),
      step(
        r`El radio es la distancia del centro a un extremo, por ejemplo a $A$. Para la ecuación solo necesitas $r^2$.`,
        r`r^{2} = (${A[0]} - ${fmt.paren(M[0])})^{2} + (${A[1]} - ${fmt.paren(M[1])})^{2} + (${A[2]} - ${fmt.paren(M[2])})^{2} = ${sq(e[0])} + ${sq(e[1])} + ${sq(e[2])} = ${n}`,
        { prompt: r`¿Cuánto vale $r^2$?`, answer: ans.num(n) },
      ),
      step(r`Sustituye en la ecuación estándar.${negNote(M)}`, r`${sphereLhsTex(M)} = ${n}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: interpretar la ecuación de una esfera                          */
/* -------------------------------------------------------------------------- */

function interpretarEsfera(rng: Rng, level: Level): Problem {
  const posicion = level === 3 && rng.bool(0.5);
  let C: V3 = [1, 2, 3];
  for (let i = 0; i < 50; i++) {
    C = randV3(rng, -6, 6);
    if (!vzero(C)) break;
  }

  if (!posicion) {
    // leer centro y radio
    let n = 0;
    for (let i = 0; i < 50; i++) {
      n = level === 1 ? sq(rng.int(2, 5)) : rng.int(2, level === 2 ? 40 : 80);
      if (level === 1) break;
      if (level === 2 && (!isPerfectSquare(n) ? rng.bool(0.6) : true)) break;
      if (level === 3 && !isPerfectSquare(n) && simplifySqrt(n).coef > 1) break;
    }
    const sa = simplifySqrt(n);
    const negIdx = C.findIndex((v) => v < 0);
    return {
      variant: 'interpretar-esfera',
      statement: r`Una esfera tiene la ecuación $${sphereLhsTex(C)} = ${n}$. Halla su centro y su radio (si el radio no es entero, déjalo como raíz simplificada).`,
      answer: ans.multi([
        [r`Centro $(h, k, l)$`, ans.tuple(C)],
        [r`Radio $r$`, lengthAnswer(n)],
      ]),
      seconds: 70,
      hints: [
        r`Compara con $${STD}$: en cada paréntesis aparece «variable menos coordenada del centro».`,
        r`El número del lado derecho es $r^2$, no $r$.`,
      ],
      solution: [
        step(r`Compara término a término con la forma estándar.`, STD),
        step(
          negIdx >= 0
            ? r`Cada paréntesis es «variable menos coordenada del centro». Un signo más indica una coordenada negativa: $x + 3 = x - (-3)$.`
            : r`Cada paréntesis es «variable menos coordenada del centro»; una variable sin paréntesis tiene coordenada $0$.`,
          r`(h, k, l) = ${ptTex(C)}`,
          { prompt: r`¿Cuál es la coordenada $x$ del centro?`, answer: ans.num(C[0]) },
        ),
        step(
          isPerfectSquare(n)
            ? r`El lado derecho es $r^2 = ${n}$, así que $r$ es su raíz positiva.`
            : sa.coef > 1
              ? r`El lado derecho es $r^2 = ${n}$. Saca la raíz y simplifica: $${n} = ${sq(sa.coef)} \cdot ${sa.radicand}$.`
              : r`El lado derecho es $r^2 = ${n}$, así que $r = \sqrt{${n}}$, que ya está simplificada.`,
          sa.coef === 1 && !isPerfectSquare(n) ? r`r = \sqrt{${n}}` : r`r = \sqrt{${n}} = ${lengthTex(n)}`,
        ),
      ],
    };
  }

  // posición de un punto respecto a una esfera
  const rhoQuad = rng.pick(QUADS);
  const rho = rhoQuad[3];
  const n = rho * rho;
  const where = rng.pick(['dentro', 'sobre', 'fuera'] as const);
  let d: V3 = quadVector(rng, rhoQuad);
  for (let i = 0; i < 200; i++) {
    if (where === 'sobre') {
      d = quadVector(rng, rhoQuad);
      break;
    }
    d = randV3(rng, -rho, rho, true);
    const m = vnorm2(d);
    if (where === 'dentro' && m < n - 2) break;
    if (where === 'fuera' && m > n + 2 && m < 2 * n) break;
  }
  const P: V3 = [C[0] + d[0], C[1] + d[1], C[2] + d[2]];
  const val = vnorm2(vsub(P, C));
  const idx = where === 'dentro' ? 0 : where === 'sobre' ? 1 : 2;
  const cmp = val < n ? r`<` : val > n ? r`>` : r`=`;
  return {
    variant: 'interpretar-esfera',
    statement: r`Considera la esfera $${sphereLhsTex(C)} = ${n}$ y el punto $P = ${ptTex(P)}$. ¿Dónde está $P$?`,
    answer: ans.choice(['Dentro de la esfera', 'Sobre la esfera', 'Fuera de la esfera'], idx, { fixedOrder: true }),
    seconds: 70,
    hints: [
      r`Sustituye las coordenadas de $P$ en el lado izquierdo de la ecuación y compara el resultado con $r^2 = ${n}$.`,
      r`Un punto está sobre la esfera si el lado izquierdo vale exactamente $r^2$; dentro si vale menos; fuera si vale más.`,
    ],
    solution: [
      step(
        r`El lado izquierdo de la ecuación es el cuadrado de la distancia del punto al centro. Compáralo con $r^2 = ${n}$: menor, dentro; igual, sobre la esfera; mayor, fuera.`,
      ),
      step(
        r`Sustituye $P = ${ptTex(P)}$ en el lado izquierdo.`,
        r`(${P[0]} - ${fmt.paren(C[0])})^{2} + (${P[1]} - ${fmt.paren(C[1])})^{2} + (${P[2]} - ${fmt.paren(C[2])})^{2} = ${sq(d[0])} + ${sq(d[1])} + ${sq(d[2])} = ${val}`,
        { prompt: r`¿Cuánto vale el lado izquierdo en $P$?`, answer: ans.num(val) },
      ),
      step(
        r`Compara con $r^2$: $${val} ${cmp} ${n}$, así que $P$ está **${where === 'dentro' ? 'dentro de' : where === 'sobre' ? 'sobre' : 'fuera de'}** la esfera.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/espacio-3d',

  lesson: {
    intro: r`En el espacio cada punto necesita **tres** coordenadas $(x, y, z)$: cuánto avanzas a lo largo de $x$, cuánto a lo largo de $y$ y cuánto subes o bajas en $z$. La distancia entre dos puntos sigue siendo el teorema de Pitágoras, ahora con tres diferencias, y una esfera es el conjunto de puntos que están a la misma distancia de un centro. Con eso ya puedes describir posiciones y sólidos con números y ecuaciones.`,

    visual: {
      text: r`Mira la primera figura: para llegar al punto $P$ partes del origen, avanzas \azul{3} sobre el eje $x$, luego \verde{4} en la dirección de $y$ y por último subes \naranja{5} en la dirección de $z$. Por eso $P = (\azul{3}, \verde{4}, \naranja{5})$.

La distancia del origen a $P$ es la diagonal de la caja que forman esos tres movimientos:

$$d = \sqrt{\azul{3}^2 + \verde{4}^2 + \naranja{5}^2} = \sqrt{50} = 5\sqrt{2}$$

En la segunda figura, el punto rojo es el centro $C$ y la flecha \morado{morada} es el radio: todos los puntos de la superficie están a esa misma distancia de $C$. Esa condición escrita con coordenadas es la ecuación de la esfera.`,
      figures: [
        {
          figure: space({
            x: [0, 4],
            y: [0, 5],
            z: [0, 6],
            vectors: [
              { from: [0, 0, 0], to: [3, 0, 0], color: 'azul' },
              { from: [3, 0, 0], to: [3, 4, 0], color: 'verde' },
              { from: [3, 4, 0], to: [3, 4, 5], color: 'naranja' },
              { from: [0, 0, 0], to: [3, 4, 5], color: 'rojo' },
            ],
            points: [{ at: [3, 4, 5], label: r`P`, color: 'rojo' }],
            alt: 'Tres ejes en el espacio. Desde el origen, una flecha azul avanza tres unidades en x, una verde cuatro en y y una naranja cinco hacia arriba, hasta el punto P. Una flecha roja une el origen con P en diagonal.',
          }),
          caption: r`Los tres movimientos \azul{3}, \verde{4} y \naranja{5} llevan al punto $P$; la diagonal roja mide $\sqrt{3^2 + 4^2 + 5^2}$.`,
        },
        {
          figure: space({
            x: [-1, 3],
            y: [-1, 3],
            z: [-1, 3],
            surfaces: [
              { expr: '1 + sqrt(4 - (x - 1)^2 - (y - 1)^2)', color: 'azul' },
              { expr: '1 - sqrt(4 - (x - 1)^2 - (y - 1)^2)', color: 'naranja' },
            ],
            vectors: [{ from: [1, 1, 1], to: [3, 1, 1], color: 'morado', label: r`r` }],
            points: [{ at: [1, 1, 1], label: r`C`, color: 'rojo' }],
            alt: 'Una esfera de radio dos, dibujada con su mitad superior azul y su mitad inferior naranja, con el centro marcado en rojo y una flecha morada del centro a la superficie que representa el radio.',
          }),
          caption: r`Esfera con centro $C = (1, 1, 1)$ y radio \morado{2}: $(x - 1)^2 + (y - 1)^2 + (z - 1)^2 = \morado{4}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que estás dentro de una habitación y quieres señalar la punta de una lámpara. En una hoja bastan dos números para ubicar un punto, pero en una habitación necesitas tres: cuánto te mueves hacia el frente, cuánto hacia un lado y cuánto subes. Esos tres números son las coordenadas del punto. ' +
        'Para saber qué tan lejos están dos puntos, piensa en la diagonal de una caja. Primero restas las posiciones en cada dirección, luego elevas cada diferencia al cuadrado, las sumas y al final sacas la raíz cuadrada. Es el teorema de Pitágoras con un sumando más. ' +
        'Una esfera es el conjunto de todos los puntos que están a la misma distancia de un centro. Su ecuación dice justo eso: la distancia al cuadrado desde el centro es igual al radio al cuadrado. ' +
        'Cuidado con los signos: si una coordenada del centro es menos dos, en la ecuación aparece equis más dos, porque a equis le restas menos dos.',
      mnemonic: 'Tres números para ubicar, tres diferencias para medir.',
      selfTalk: '¿Cómo le explicarías a alguien, usando una habitación, por qué la distancia entre dos puntos del espacio lleva tres cuadrados y no dos?',
    },

    reading: {
      text: r`**Definición.** Un punto del espacio se describe con una terna ordenada $(x, y, z)$. Los tres ejes coordenados son perpendiculares entre sí y se cortan en el origen $(0, 0, 0)$. Los **planos coordenados** son el plano $xy$ (donde $z = 0$), el plano $xz$ ($y = 0$) y el plano $yz$ ($x = 0$); dividen el espacio en ocho octantes.

**Distancia y punto medio.** Para $A = (x_1, y_1, z_1)$ y $B = (x_2, y_2, z_2)$:

$$d(A, B) = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2 + (z_2 - z_1)^2}, \qquad M = \left( \frac{x_1 + x_2}{2}, \frac{y_1 + y_2}{2}, \frac{z_1 + z_2}{2} \right).$$

**Esfera.** La esfera de centro $C = (h, k, l)$ y radio $r > 0$ es el conjunto de puntos $(x, y, z)$ cuya distancia a $C$ es $r$:

$$(x - h)^2 + (y - k)^2 + (z - l)^2 = r^2.$$

**Procedimiento para escribir su ecuación.**

1. Obtén el centro (es un dato o el punto medio de un diámetro).
2. Obtén $r^2$ (el radio elevado al cuadrado, o la suma de los cuadrados de las diferencias entre el centro y un punto de la esfera).
3. Sustituye en la forma estándar.

**Notas.**

- Si el centro es el origen, la ecuación es $x^2 + y^2 + z^2 = r^2$.
- Un punto está dentro de la esfera si el lado izquierdo vale menos que $r^2$, sobre ella si vale $r^2$ y fuera si vale más.
- La distancia de un punto a un plano coordenado es el valor absoluto de la coordenada que se anula en ese plano.`,
      terms: [
        { term: 'Plano coordenado', def: r`Plano formado por dos ejes: el $xy$ ($z = 0$), el $xz$ ($y = 0$) o el $yz$ ($x = 0$).` },
        { term: 'Octante', def: r`Cada una de las ocho regiones en que los planos coordenados dividen el espacio.` },
        { term: 'Esfera', def: r`Conjunto de puntos del espacio que están a una distancia fija $r$ (el radio) de un punto llamado centro.` },
      ],
    },

    kinesthetic: {
      activity: r`**En la habitación.** Elige una esquina del piso como origen y tres aristas como ejes. Mide con una cinta las coordenadas de tres objetos (cuánto a lo largo de cada pared y cuánto de altura) y calcula con la fórmula la distancia entre dos de ellos. Luego mídela directamente con la cinta: ¿coinciden?

**En la pantalla.** Imagina la esfera $x^2 + y^2 + z^2 = 9$ y córtala con un plano horizontal a la altura $z = c$. Antes de mover el deslizador, **predice** cuánto mide el radio de la sección cuando $c = 0$, cuando $c = 2$ y cuando $c$ se acerca a $3$. Luego muévelo y comprueba. ¿Qué relación hay entre el radio de la sección, $c$ y el radio $3$ de la esfera?`,
      explore: {
        params: [{ name: 'c', label: r`c`, min: -2.5, max: 2.5, step: 0.5, value: 1 }],
        graph: graph({
          x: [-4, 4],
          y: [-4, 4],
          equalAspect: true,
          implicit: [
            { expr: 'x^2 + y^2 - 9', color: 'gris', dashed: true },
            { expr: 'x^2 + y^2 - (9 - c^2)', color: 'azul' },
          ],
          alt: 'Vista desde arriba: una circunferencia punteada gris de radio tres, que es el ecuador de la esfera, y una circunferencia azul concéntrica cuyo radio cambia con la altura del corte.',
        }),
        readouts: [
          { label: r`Altura del corte $c$`, expr: 'c', decimals: 1 },
          { label: r`Radio de la sección`, expr: 'sqrt(9 - c^2)', decimals: 2 },
        ],
        prompt: r`La circunferencia \azul{azul} es la sección de la esfera a la altura $z = c$; la punteada es el ecuador ($c = 0$). Observa que $r_{\text{sección}}^2 = 9 - c^2$.`,
      },
    },

    formulas: [
      r`d(A, B) = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2 + (z_2 - z_1)^2}`,
      r`M = \left( \frac{x_1 + x_2}{2}, \frac{y_1 + y_2}{2}, \frac{z_1 + z_2}{2} \right)`,
      r`(x - h)^2 + (y - k)^2 + (z - l)^2 = r^2`,
    ],

    mistakes: [
      {
        wrong: r`Centro $(2, -1, 3)$: $(x + 2)^2 + (y - 1)^2 + (z + 3)^2 = r^2$`,
        right: r`$(x - 2)^2 + (y + 1)^2 + (z - 3)^2 = r^2$`,
        why: r`Se copian las coordenadas del centro con su signo. La ecuación **resta** el centro: $y - (-1) = y + 1$. Escribe el centro entre paréntesis antes de sustituir.`,
      },
      {
        wrong: r`Radio $5$: $(x - 1)^2 + (y - 2)^2 + (z - 3)^2 = 5$`,
        right: r`$(x - 1)^2 + (y - 2)^2 + (z - 3)^2 = 25$`,
        why: r`El lado derecho es $r^2$, no $r$. La ecuación viene de elevar al cuadrado la fórmula de la distancia.`,
      },
      {
        wrong: r`$d = (x_2 - x_1)^2 + (y_2 - y_1)^2 + (z_2 - z_1)^2$`,
        right: r`$d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2 + (z_2 - z_1)^2}$`,
        why: r`Sin la raíz obtienes el cuadrado de la distancia. Es útil para la ecuación de una esfera ($r^2$), pero la distancia es la raíz.`,
      },
    ],

    realWorld: r`El GPS, los videojuegos y los drones ubican todo con tres coordenadas, y el alcance de una antena o de un sensor se modela con una esfera: los puntos dentro de ella reciben señal.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'distancia':
        return distancia(rng, level);
      case 'esfera-ecuacion':
        return esferaEcuacion(rng, level);
      case 'interpretar-esfera':
        return interpretarEsfera(rng, level);
      default:
        return ubicar(rng, level);
    }
  },
});
