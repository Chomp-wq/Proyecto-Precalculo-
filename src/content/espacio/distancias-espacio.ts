/**
 * Distancias en el espacio: punto a plano, punto a recta y entre planos paralelos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, gcd, isPerfectSquare } from '@/content/kit';
import type { Level, NumberAnswer, Problem, Rng, SolutionStep } from '@/core/types';
import {
  INT_NORMS,
  type V3,
  compTex,
  dotTex,
  intNormVec,
  lhsTex,
  paramTex,
  planeTex,
  ptTex,
  randVec,
  squaresTex,
  vadd,
  vcross,
  vdot,
  vecTex,
  vnorm2,
  vscale,
  vsub,
  vzero,
} from './_espacio';

const VARIANTS = ['punto-plano', 'punto-recta', 'planos-paralelos', 'parametro'] as const;
type Variant = (typeof VARIANTS)[number];

/** Normales de magnitud entera con números chicos. */
const SMALL_NORMS = INT_NORMS.slice(0, 4);

/** Respuesta √(num/den2) (entero, fracción o radical). */
function rootAnswer(num: number, den: number): NumberAnswer {
  if (isPerfectSquare(num) && isPerfectSquare(den)) return ans.frac(Math.sqrt(num), Math.sqrt(den));
  return ans.exact(ex.sqrtFrac(num, den));
}

/** Expresión para el oráculo de |ax0 + by0 + cz0 - d| / √(a²+b²+c²). */
const distExpr = (n: V3, P: V3, d: number): string =>
  `abs((${n[0]})*(${P[0]}) + (${n[1]})*(${P[1]}) + (${n[2]})*(${P[2]}) - (${d}))/sqrt((${n[0]})^2 + (${n[1]})^2 + (${n[2]})^2)`;

/** `√(a² + b² + c²) = valor simplificado`. */
const normTex = (n: V3): string => r`\sqrt{${squaresTex(n)}} = ${fmt.sqrt(vnorm2(n))}`;

/** `\frac{e}{√N} = resultado`. */
function quotientTex(e: number, N: number): string {
  const result = fmt.sqrtFrac(e * e, N);
  const raw = r`\frac{${e}}{${fmt.sqrt(N)}}`;
  return raw === result ? raw : `${raw} = ${result}`;
}

/** Trampa «no dividir entre la magnitud», solo si difiere de la respuesta. */
const noDivide = (e: number, N: number) =>
  N === 1 || e === 0
    ? []
    : [{ answer: String(e), message: r`Falta dividir entre la magnitud de la normal, $\sqrt{a^2 + b^2 + c^2}$.` }];

/* -------------------------------------------------------------------------- */
/*  Variante 1: punto a plano                                                  */
/* -------------------------------------------------------------------------- */

function puntoPlano(rng: Rng, level: Level): Problem {
  let n: V3 = [1, 2, 2];
  let Q: V3 = [1, 1, 1];
  let d = 0;
  if (level === 3) {
    for (let i = 0; i < 100; i++) {
      n = randVec(rng, -4, 4, 1);
      if (!isPerfectSquare(vnorm2(n))) break;
      n = [1, -1, 1];
    }
    Q = randVec(rng, -5, 5, 1);
    d = vdot(n, Q) - rng.sign() * rng.int(2, 12);
  } else {
    const [vec, m] = intNormVec(rng, SMALL_NORMS);
    n = vec;
    Q = randVec(rng, -4, 4, 1);
    let e = rng.sign() * m * rng.int(1, 4);
    if (level === 2) {
      for (let i = 0; i < 50; i++) {
        e = rng.sign() * rng.int(1, 3 * m);
        if (gcd(Math.abs(e), m) < m) break;
      }
    }
    d = vdot(n, Q) - e;
  }
  const N = vnorm2(n);
  const value = vdot(n, Q) - d;
  const e = Math.abs(value);
  // En el nivel 3 el plano no viene en la forma estándar: hay que reacomodarlo.
  const shown =
    level === 3 ? r`${fmt.terms([[n[0], 'x'], [n[1], 'y']])} = ${fmt.terms([[-n[2], 'z'], [d, '']])}` : planeTex(n, d);
  const answer = rootAnswer(e * e, N);

  const solution: SolutionStep[] = [
    step(
      level === 3
        ? r`Pasa primero el plano a la forma $ax + by + cz - d = 0$, con todos los términos de un lado.`
        : r`Escribe el plano con todos los términos de un lado, $ax + by + cz - d = 0$, y lee la normal.`,
      r`${fmt.terms([[n[0], 'x'], [n[1], 'y'], [n[2], 'z'], [-d, '']])} = 0, \qquad \mathbf{n} = ${vecTex(n)}`,
    ),
    step(
      r`Evalúa el lado izquierdo en el punto. Su valor absoluto mide cuánto «falla» el punto, todavía sin ajustar el tamaño de la normal.`,
      r`|${dotTex(n, Q)} ${fmt.signed(-d)}| = |${value}| = ${e}`,
      { prompt: r`¿Cuánto vale el numerador $|ax_0 + by_0 + cz_0 - d|$?`, answer: ans.num(e) },
    ),
    step(r`Calcula la magnitud de la normal.`, r`|\mathbf{n}| = ${normTex(n)}`, {
      prompt: r`¿Cuánto vale $a^2 + b^2 + c^2$?`,
      answer: ans.num(N),
    }),
    step(
      r`Divide: así la distancia no depende de por cuánto esté multiplicada la ecuación del plano.`,
      r`D = ${quotientTex(e, N)}`,
    ),
  ];

  return {
    variant: 'punto-plano',
    statement: r`Calcula la distancia del punto $Q = ${ptTex(Q)}$ al plano $${shown}$. Da el valor exacto.`,
    answer,
    oracle: { kind: 'value', expr: distExpr(n, Q, d) },
    seconds: level === 1 ? 90 : level === 2 ? 100 : 130,
    hints: [
      r`La fórmula es $D = \frac{|ax_0 + by_0 + cz_0 - d|}{\sqrt{a^2 + b^2 + c^2}}$ para el plano $ax + by + cz = d$.`,
      level === 3 ? r`Antes de sustituir, junta todos los términos del plano de un solo lado.` : r`No olvides restar $d$ antes de tomar el valor absoluto.`,
    ],
    solution,
    traps: noDivide(e, N),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: punto a recta                                                  */
/* -------------------------------------------------------------------------- */

/** Parejas de vectores perpendiculares con la misma magnitud entera. */
const PERP: [V3, V3, number][] = [
  [[1, 2, 2], [2, 1, -2], 3],
  [[1, 2, 2], [2, -2, 1], 3],
  [[2, 3, 6], [3, -6, 2], 7],
  [[2, 3, 6], [6, 2, -3], 7],
];

function puntoRecta(rng: Rng, level: Level): Problem {
  let v: V3 = [1, 2, 2];
  let P: V3 = [0, 0, 0];
  let w: V3 = [2, 1, -2];
  if (level === 1) {
    const [a, b] = rng.pick(PERP);
    const perm = rng.shuffle([0, 1, 2]);
    const signs: V3 = [rng.sign(), rng.sign(), rng.sign()];
    const mix = (u: V3): V3 => [u[perm[0]] * signs[0], u[perm[1]] * signs[1], u[perm[2]] * signs[2]];
    v = mix(a);
    const u = mix(b);
    w = vadd(vscale(rng.pick([-1, 1]), v), vscale(rng.pick([-1, 1]), u));
    P = randVec(rng, -3, 3, 2);
  } else {
    for (let i = 0; i < 200; i++) {
      v = randVec(rng, -3, 3, 1);
      w = randVec(rng, -4, 4, 1);
      const c = vcross(w, v);
      if (!vzero(c) && vnorm2(c) / vnorm2(v) < 200) break;
      v = [1, 1, 0];
      w = [1, 0, 2];
    }
    P = randVec(rng, -4, 4, 1);
  }
  const Q = vadd(P, w);
  const c = vcross(w, v);
  const c2 = vnorm2(c);
  const v2 = vnorm2(v);
  const answer = rootAnswer(c2, v2);
  const B = vadd(P, v);
  // Nivel 3: la recta viene dada por dos puntos o en forma simétrica.
  const form = level < 3 ? 'param' : v.every((x) => x !== 0) && rng.bool() ? 'sym' : 'points';
  const symmetric = [0, 1, 2]
    .map((i) => {
      const numerator = fmt.terms([[1, 'xyz'[i]], [-P[i], '']]);
      return v[i] === 1 ? numerator : fmt.fracRaw(numerator, `${v[i]}`);
    })
    .join(' = ');
  const statement =
    form === 'param'
      ? r`Calcula la distancia del punto $Q = ${ptTex(Q)}$ a la recta
$$${paramTex(P, v)}$$
Da el valor exacto.`
      : form === 'sym'
        ? r`Calcula la distancia del punto $Q = ${ptTex(Q)}$ a la recta
$$${symmetric}$$
Da el valor exacto.`
        : r`Calcula la distancia del punto $Q = ${ptTex(Q)}$ a la recta que pasa por $A = ${ptTex(P)}$ y $B = ${ptTex(B)}$. Da el valor exacto.`;

  const quotient = r`\frac{${fmt.sqrt(c2)}}{${fmt.sqrt(v2)}}`;
  const result = fmt.sqrtFrac(c2, v2);

  return {
    variant: 'punto-recta',
    statement,
    answer,
    oracle: {
      kind: 'value',
      // Fórmula independiente: Pitágoras con la proyección de w sobre v.
      expr: `sqrt((${w[0]})^2 + (${w[1]})^2 + (${w[2]})^2 - ((${w[0]})*(${v[0]}) + (${w[1]})*(${v[1]}) + (${w[2]})*(${v[2]}))^2/((${v[0]})^2 + (${v[1]})^2 + (${v[2]})^2))`,
    },
    seconds: level === 3 ? 190 : 150,
    hints: [
      r`Toma un punto $P$ de la recta y su vector director $\mathbf{v}$. Después forma $\mathbf{w} = \overrightarrow{PQ}$.`,
      r`El área del paralelogramo de $\mathbf{w}$ y $\mathbf{v}$ es $|\mathbf{w} \times \mathbf{v}|$; dividida entre la base $|\mathbf{v}|$ da la altura, que es la distancia.`,
    ],
    solution: [
      step(
        form === 'points'
          ? r`De los datos obtén un punto de la recta y su vector director: $P = A$ y $\mathbf{v} = B - A$.`
          : form === 'sym'
            ? r`En la forma simétrica, el punto sale de los numeradores (con el signo cambiado) y el director de los denominadores (si un término no tiene denominador, es $1$).`
            : r`Lee de la recta un punto (los términos sin $t$) y el vector director (los coeficientes de $t$).`,
        r`P = ${ptTex(P)}, \qquad \mathbf{v} = ${vecTex(v)}`,
      ),
      step(r`Forma el vector que va del punto de la recta al punto $Q$.`, r`\mathbf{w} = Q - P = ${vecTex(w)}`, {
        prompt: r`¿Cuál es el vector $\mathbf{w} = \overrightarrow{PQ}$?`,
        answer: ans.tuple(vsub(Q, P), { brackets: 'angle' }),
      }),
      step(
        r`El producto cruz mide el área del paralelogramo formado por $\mathbf{w}$ y $\mathbf{v}$.`,
        r`\mathbf{w} \times \mathbf{v} = ${vecTex(c)}, \qquad |\mathbf{w} \times \mathbf{v}| = ${normTex(c)}`,
        { prompt: r`¿Cuánto vale $|\mathbf{w} \times \mathbf{v}|^2$?`, answer: ans.num(c2) },
      ),
      step(
        r`Divide el área entre la base $|\mathbf{v}| = ${fmt.sqrt(v2)}$ para obtener la altura.`,
        r`D = \frac{|\mathbf{w} \times \mathbf{v}|}{|\mathbf{v}|} = ${quotient === result ? result : `${quotient} = ${result}`}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: planos paralelos                                               */
/* -------------------------------------------------------------------------- */

function planosParalelos(rng: Rng, level: Level): Problem {
  let n: V3 = [1, 2, 2];
  let d1 = 1;
  let d2 = 7;
  const m = level === 3 ? rng.pick([2, 3, -2, -1]) : 1;
  if (level === 1) {
    const [vec, norm] = intNormVec(rng, SMALL_NORMS);
    n = vec;
    d1 = rng.int(-9, 9);
    d2 = d1 + rng.sign() * norm * rng.int(1, 4);
  } else {
    if (level === 2) n = intNormVec(rng, SMALL_NORMS)[0];
    else n = randVec(rng, -3, 3, 1);
    d1 = rng.int(-9, 9);
    d2 = d1 + rng.intNZ(-12, 12);
  }
  const N = vnorm2(n);
  const e = Math.abs(d2 - d1);
  const n2 = vscale(m, n);
  const D2 = m * d2;
  const answer = rootAnswer(e * e, N);
  const rawDiff = Math.abs(D2 - d1);
  const traps =
    level === 3 && m !== 1 && rawDiff !== e && rawDiff !== 0
      ? [
          {
            answer: ex.sqrtFrac(rawDiff * rawDiff, N),
            message: r`Antes de restar los términos independientes, las dos ecuaciones deben tener **la misma** normal.`,
          },
        ]
      : noDivide(e, N);

  return {
    variant: 'planos-paralelos',
    statement: r`Calcula la distancia entre los planos paralelos $${planeTex(n, d1)}$ y $${planeTex(n2, D2)}$. Da el valor exacto.`,
    answer,
    oracle: {
      kind: 'value',
      expr: `abs((${D2})/(${m}) - (${d1}))/sqrt((${n[0]})^2 + (${n[1]})^2 + (${n[2]})^2)`,
    },
    seconds: level === 3 ? 130 : 90,
    hints: [
      level === 3
        ? r`Multiplica o divide una ecuación para que las dos tengan exactamente los mismos coeficientes de $x$, $y$, $z$.`
        : r`Los dos planos tienen la misma normal: solo cambia el término independiente.`,
      r`Con $ax + by + cz = d_1$ y $ax + by + cz = d_2$: $D = \frac{|d_2 - d_1|}{\sqrt{a^2 + b^2 + c^2}}$.`,
    ],
    solution: [
      step(
        m === 1
          ? r`Las dos ecuaciones tienen los mismos coeficientes: los planos comparten la normal y son paralelos.`
          : r`Iguala las normales: divide la segunda ecuación entre $${m}$.`,
        m === 1 ? r`\mathbf{n} = ${vecTex(n)}` : planeTex(n, d2),
      ),
      step(r`Identifica los términos independientes y resta.`, r`|d_2 - d_1| = |${d2} - ${fmt.paren(d1)}| = ${e}`, {
        prompt: r`Ya con las dos normales iguales, ¿cuánto vale $|d_2 - d_1|$, la diferencia de los términos independientes?`,
        answer: ans.num(e),
      }),
      step(r`Calcula la magnitud de la normal.`, r`|\mathbf{n}| = ${normTex(n)}`),
      step(r`Divide. Es la misma fórmula de punto a plano, aplicada a cualquier punto del primer plano.`, r`D = ${quotientTex(e, N)}`),
    ],
    traps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: hallar el parámetro para una distancia dada                    */
/* -------------------------------------------------------------------------- */

function parametro(rng: Rng, level: Level): Problem {
  const [n, norm] = intNormVec(rng, SMALL_NORMS);
  const D = level === 1 ? rng.int(1, 3) : rng.int(2, 6);
  const lhs = lhsTex(n);

  if (level === 3) {
    const d1 = rng.int(-9, 9);
    const m = rng.pick([2, 3]);
    const values = [m * (d1 - D * norm), m * (d1 + D * norm)];
    const n2 = vscale(m, n);
    return {
      variant: 'parametro',
      statement: r`Halla todos los valores de $k$ para los que la distancia entre los planos $${planeTex(n, d1)}$ y $${lhsTex(n2)} = k$ es $${D}$.`,
      answer: ans.set(values, { label: 'k' }),
      oracle: {
        kind: 'roots',
        lhs: `abs(k/${m} - (${d1}))/${norm}`,
        rhs: `${D}`,
        var: 'k',
      },
      seconds: 160,
      hints: [
        r`Primero haz que las dos ecuaciones tengan la misma normal: divide la segunda entre $${m}$.`,
        r`Un valor absoluto igual a un número positivo tiene dos soluciones: hay un plano a cada lado.`,
      ],
      solution: [
        step(r`Iguala las normales dividiendo la segunda ecuación entre $${m}$.`, r`${lhs} = \frac{k}{${m}}`),
        step(
          r`Escribe la distancia entre planos paralelos e iguálala a $${D}$. La magnitud de la normal es $${norm}$.`,
          r`\frac{\left|\frac{k}{${m}} ${fmt.signed(-d1)}\right|}{${norm}} = ${D}`,
          { prompt: r`¿Cuánto vale $|\mathbf{n}|$?`, answer: ans.num(norm) },
        ),
        step(
          r`Multiplica por $${norm}$ y abre el valor absoluto con sus dos signos.`,
          r`\frac{k}{${m}} ${fmt.signed(-d1)} = \pm ${D * norm}`,
        ),
        step(r`Despeja $k$ en los dos casos.`, r`k = ${values[0]} \quad \text{o} \quad k = ${values[1]}`),
      ],
    };
  }

  let Q: V3 = randVec(rng, level === 1 ? 0 : -4, 4, 1);
  if (vzero(Q)) Q = [1, 1, 1];
  const s = vdot(n, Q);
  const values = [s - D * norm, s + D * norm];
  return {
    variant: 'parametro',
    statement: r`Halla todos los valores de $k$ para los que la distancia del punto $${ptTex(Q)}$ al plano $${lhs} = k$ es $${D}$.`,
    answer: ans.set(values, { label: 'k' }),
    oracle: { kind: 'roots', lhs: `abs(${s} - k)/${norm}`, rhs: `${D}`, var: 'k' },
    seconds: 120,
    hints: [
      r`Plantea la fórmula de la distancia con $k$ como incógnita e iguálala a $${D}$.`,
      r`Un valor absoluto igual a un número positivo tiene dos soluciones: hay un plano a cada lado del punto.`,
    ],
    solution: [
      step(
        r`Plantea la distancia del punto al plano. La magnitud de la normal es $\sqrt{${squaresTex(n)}} = ${norm}$.`,
        r`\frac{|${dotTex(n, Q)} - k|}{${norm}} = ${D}`,
      ),
      step(r`Calcula el número dentro del valor absoluto.`, r`|${s} - k| = ${D * norm}`, {
        prompt: r`¿Cuánto vale $ax_0 + by_0 + cz_0$ en el punto?`,
        answer: ans.num(s),
      }),
      step(
        r`Abre el valor absoluto con sus dos signos y despeja $k$.`,
        r`${s} - k = \pm ${D * norm} \quad\Longrightarrow\quad k = ${values[0]} \ \text{ o } \ k = ${values[1]}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'espacio/distancias-espacio',

  lesson: {
    intro: r`La distancia de un punto a un plano o a una recta es la longitud del camino **más corto**, y ese camino siempre llega en ángulo recto. Por eso no hace falta buscar el punto más cercano: basta proyectar sobre la normal (para planos) o usar el área de un paralelogramo (para rectas).`,

    visual: {
      text: r`En la primera figura, el \rojo{punto rojo} está arriba del \azul{plano azul} $\azul{z = 1}$. El \verde{segmento verde} baja perpendicular al plano: es la \verde{distancia}. Cualquier otro camino, como el \naranja{naranja}, es más largo.

En la segunda, la distancia del \rojo{punto} a la \azul{recta} es la \verde{altura} del paralelogramo que forman \azul{$\mathbf{v}$} y \naranja{$\mathbf{w}$}:

$$\verde{D} = \frac{|\naranja{\mathbf{w}} \times \azul{\mathbf{v}}|}{|\azul{\mathbf{v}}|}$$`,
      figures: [
        {
          figure: space({
            x: [-3, 3],
            y: [-3, 3],
            z: [0, 4],
            surfaces: [{ expr: '1', color: 'azul' }],
            vectors: [
              { from: [0, 0, 3], to: [0, 0, 1], color: 'verde', label: r`D = 2` },
              { from: [0, 0, 3], to: [-1, 2, 1], color: 'naranja' },
            ],
            points: [{ at: [0, 0, 3], color: 'rojo', label: r`Q` }],
            alt: 'Un punto rojo arriba de un plano horizontal azul. Un segmento verde baja en vertical hasta el plano y otro naranja baja inclinado y es más largo.',
          }),
          caption: r`El camino \verde{perpendicular} es el más corto.`,
        },
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 4],
            equalAspect: true,
            fns: [{ expr: '0', color: 'azul' }],
            segments: [
              { from: [0, 0], to: [4, 0], color: 'azul', arrow: true, label: r`\mathbf{v}` },
              { from: [0, 0], to: [1, 3], color: 'naranja', arrow: true, label: r`\mathbf{w}` },
              { from: [4, 0], to: [5, 3], color: 'gris', dashed: true },
              { from: [1, 3], to: [5, 3], color: 'gris', dashed: true },
              { from: [1, 3], to: [1, 0], color: 'verde', label: r`D` },
            ],
            points: [{ x: 1, y: 3, color: 'rojo', label: r`Q` }],
            alt: 'En el plano que contiene a la recta y al punto: la recta azul horizontal, los vectores v y w forman un paralelogramo y su altura verde llega del punto a la recta.',
          }),
          caption: r`Área del paralelogramo $=$ base $\times$ \verde{altura}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que estás en un cuarto y quieres saber qué tan lejos está una lámpara del piso. No mides en diagonal: mides derecho hacia abajo. ' +
        'Esa es la regla de oro: la distancia es siempre el camino perpendicular. ' +
        'Para un plano, metes las coordenadas del punto en la ecuación del plano, tomas el valor absoluto y divides entre el largo de la flecha normal. ' +
        'Si los planos son paralelos, restas sus términos independientes y divides igual, cuidando que las dos ecuaciones tengan la misma normal. ' +
        'Para una recta piensa en un paralelogramo: un lado es la dirección de la recta y el otro va de la recta al punto. ' +
        'El producto cruz te da el área, y al dividir entre la base obtienes la altura, que es justo la distancia que buscas.',
      mnemonic: 'A un plano, divide entre la normal; a una recta, área entre base.',
      selfTalk: '¿Por qué hay que dividir entre la magnitud de la normal en la fórmula de punto a plano?',
    },

    reading: {
      text: r`**Punto a plano.** La distancia de $Q = (x_0, y_0, z_0)$ al plano $ax + by + cz = d$ es

$$D = \frac{|ax_0 + by_0 + cz_0 - d|}{\sqrt{a^2 + b^2 + c^2}}.$$

Es la componente, en valor absoluto, del vector $\overrightarrow{PQ}$ (con $P$ en el plano) sobre la normal.

**Planos paralelos.** Si tienen la **misma** normal, $ax + by + cz = d_1$ y $ax + by + cz = d_2$:

$$D = \frac{|d_2 - d_1|}{\sqrt{a^2 + b^2 + c^2}}.$$

**Punto a recta.** Para la recta por $P$ con dirección $\mathbf{v}$, con $\mathbf{w} = \overrightarrow{PQ}$:

$$D = \frac{|\mathbf{w} \times \mathbf{v}|}{|\mathbf{v}|}.$$

**Procedimiento.**

1. Identifica qué objetos son (plano o recta) y sus datos: normal, punto, dirección.
2. Si hay dos planos, iguala primero sus normales.
3. Calcula el numerador y la magnitud del denominador.
4. Simplifica y da el valor exacto. Una distancia nunca es negativa; vale $0$ cuando el punto está sobre el objeto.`,
      terms: [
        { term: 'Distancia', def: r`Longitud del segmento más corto entre dos objetos; es perpendicular a ellos.` },
        { term: 'Planos paralelos', def: r`Planos cuyas normales son múltiplos una de la otra y que no se cortan.` },
      ],
    },

    kinesthetic: {
      activity: r`Antes de calcular, **predice**: si mueves la recta, ¿la distancia del punto rojo crece o disminuye? Mueve el deslizador $c$ y observa el \verde{segmento perpendicular}. Encuentra dos valores de $c$ para los que la distancia sea $2$ y comprueba que las rectas quedan una a cada lado del punto. La misma idea sirve para planos en el espacio.`,
      explore: {
        params: [{ name: 'c', label: 'c', min: -5, max: 25, step: 1, value: 5 }],
        graph: graph({
          x: [-9, 11],
          y: [-8, 12],
          equalAspect: true,
          fns: [{ expr: '(c - 3x)/4', color: 'azul' }],
          segments: [{ from: [2, 1], to: ['2 - 3*(10 - c)/25', '1 - 4*(10 - c)/25'], color: 'verde' }],
          points: [{ x: 2, y: 1, color: 'rojo', label: r`(2, 1)` }],
          alt: 'La recta 3x más 4y igual a c, el punto dos coma uno y el segmento perpendicular del punto a la recta.',
        }),
        readouts: [
          { label: r`$3(2) + 4(1) - c$`, expr: '10 - c', decimals: 0 },
          { label: r`Distancia $\frac{|10 - c|}{5}$`, expr: 'abs(10 - c)/5', decimals: 2 },
        ],
        prompt: r`La recta es $3x + 4y = c$. Busca las dos posiciones a distancia $2$ del punto.`,
      },
    },

    formulas: [
      r`D = \frac{|ax_0 + by_0 + cz_0 - d|}{\sqrt{a^2 + b^2 + c^2}}`,
      r`D = \frac{|d_2 - d_1|}{\sqrt{a^2 + b^2 + c^2}}`,
      r`D = \frac{|\overrightarrow{PQ} \times \mathbf{v}|}{|\mathbf{v}|}`,
    ],

    mistakes: [
      {
        wrong: r`Distancia de $(1, 1, 1)$ al plano $x + 2y + 2z = 14$: $|5 - 14| = 9$`,
        right: r`$D = \frac{|5 - 14|}{\sqrt{1 + 4 + 4}} = 3$`,
        why: r`Sin dividir entre la magnitud de la normal, el resultado cambiaría al multiplicar la ecuación por otro número.`,
      },
      {
        wrong: r`Entre $x + y + z = 1$ y $2x + 2y + 2z = 8$: $\frac{|8 - 1|}{\sqrt{3}}$`,
        right: r`$x + y + z = 4$, así que $D = \frac{|4 - 1|}{\sqrt{3}} = \sqrt{3}$`,
        why: r`La fórmula solo vale si las dos ecuaciones tienen exactamente los mismos coeficientes.`,
      },
      {
        wrong: r`Usar como distancia a una recta $|\overrightarrow{PQ}|$.`,
        right: r`$D = \frac{|\overrightarrow{PQ} \times \mathbf{v}|}{|\mathbf{v}|}$`,
        why: r`$P$ es un punto cualquiera de la recta, casi nunca el más cercano a $Q$.`,
      },
    ],

    realWorld: r`Un dron calcula su separación de una pared (un plano) o de un cable (una recta) para no chocar, y en una obra se mide así cuánto se aleja una tubería de un muro.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'punto-recta':
        return puntoRecta(rng, level);
      case 'planos-paralelos':
        return planosParalelos(rng, level);
      case 'parametro':
        return parametro(rng, level);
      default:
        return puntoPlano(rng, level);
    }
  },
});
