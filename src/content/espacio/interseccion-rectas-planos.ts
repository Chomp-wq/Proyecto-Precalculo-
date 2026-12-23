/**
 * Intersecciones y ángulos entre rectas y planos: punto de intersección de recta y plano,
 * recta de intersección de dos planos, ángulo entre planos y clasificación (paralelos o perpendiculares).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  AXES,
  INT_NORMS,
  type V3,
  compExpr,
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
  vprimitive,
  vscale,
  vsub,
  vzero,
  zeros,
} from './_espacio';

const VARIANTS = ['recta-plano', 'recta-de-interseccion', 'angulo-planos', 'clasificar'] as const;
type Variant = (typeof VARIANTS)[number];

const N1 = r`\mathbf{n}_1`;
const N2 = r`\mathbf{n}_2`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: punto donde una recta corta a un plano                         */
/* -------------------------------------------------------------------------- */

function rectaPlano(rng: Rng, level: Level): Problem {
  let A: V3 = [1, 0, 2];
  let v: V3 = [1, 1, 1];
  let n: V3 = [1, 1, 1];
  let t0 = 2;
  for (let i = 0; i < 100; i++) {
    A = level === 1 ? randVec(rng, 0, 3, 2) : randVec(rng, -4, 4, 1);
    v = level === 1 ? randVec(rng, 1, 3) : randVec(rng, -3, 3);
    n = level === 1 ? randVec(rng, 0, 3, 1) : randVec(rng, -4, 4, level === 2 ? 1 : 0);
    t0 = level === 1 ? rng.int(1, 3) : rng.intNZ(-3, 3);
    // En el nivel 3 se dan A (t = 0) y B (t = 1): el corte no debe ser uno de ellos.
    if (vdot(n, v) !== 0 && !(level === 3 && t0 === 1)) break;
    t0 = 2;
    n = [1, 1, 1];
    v = [1, 1, 1];
  }
  const P = vadd(A, vscale(t0, v));
  const d = vdot(n, P);
  const nv = vdot(n, v);
  const nA = vdot(n, A);
  const substituted = fmt.terms(
    [0, 1, 2].map((i) => [n[i], `(${compTex(A[i], v[i])})`] as [number, string]),
  );
  const B = vadd(A, v);
  const twoPoints = level === 3;

  const solution = [
    ...(twoPoints
      ? [
          step(
            r`Primero escribe la recta: su vector director es $\overrightarrow{AB} = B - A$ y puedes usar $A$ como punto base.`,
            r`\mathbf{v} = ${vecTex(v)}, \qquad ${paramTex(A, v)}`,
          ),
        ]
      : []),
    step(
      r`Un punto de intersección está en la recta **y** en el plano. Sustituye $x$, $y$, $z$ de la recta en la ecuación del plano: queda una ecuación solo con $t$.`,
      r`${substituted} = ${d}`,
    ),
    step(
      r`Desarrolla y junta los términos semejantes; después despeja $t$.`,
      r`${fmt.terms([[nv, 't'], [nA, '']])} = ${d} \quad\Longrightarrow\quad t = ${t0}`,
      { prompt: r`¿Qué valor de $t$ resuelve la ecuación?`, answer: ans.num(t0) },
    ),
    step(
      r`Ese $t$ no es la respuesta: es el «momento» en que la recta llega al plano. Sustitúyelo en las tres ecuaciones de la recta.`,
      r`(x, y, z) = ${ptTex(P)}`,
      { prompt: r`¿Cuánto vale la coordenada $x$ del punto?`, answer: ans.num(P[0]) },
    ),
    step(
      r`Comprueba que el punto cumple la ecuación del plano.`,
      r`${dotTex(n, P)} = ${d}`,
    ),
  ];

  return {
    variant: 'recta-plano',
    statement: twoPoints
      ? r`Halla el punto donde la recta que pasa por $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$ corta al plano $${planeTex(n, d)}$.`
      : r`Halla el punto donde la recta
$$${paramTex(A, v)}$$
corta al plano $${planeTex(n, d)}$.`,
    answer: ans.tuple(P),
    seconds: twoPoints ? 160 : level === 1 ? 90 : 120,
    hints: [
      twoPoints
        ? r`Escribe ecuaciones paramétricas de la recta con $A$ como punto base y $\overrightarrow{AB}$ como vector director.`
        : r`El punto buscado cumple a la vez las ecuaciones de la recta y la del plano.`,
      r`Sustituye $x$, $y$, $z$ en función de $t$ en la ecuación del plano, despeja $t$ y regresa a la recta.`,
    ],
    solution,
    traps: [
      { answer: A.map(String), message: r`Ese es el punto de la recta con $t = 0$; no está en el plano. Primero despeja $t$ de la ecuación que resulta al sustituir.` },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: recta de intersección de dos planos                            */
/* -------------------------------------------------------------------------- */

function rectaInterseccion(rng: Rng, level: Level): Problem {
  let n1: V3 = [1, 1, 1];
  let n2: V3 = [1, -1, 2];
  let k = 2;
  const R = level === 1 ? 2 : level === 2 ? 3 : 4;
  for (let i = 0; i < 300; i++) {
    n1 = randVec(rng, -R, R, 1);
    n2 = randVec(rng, -R, R, 1);
    const c = vcross(n1, n2);
    if (vzero(c)) continue;
    if (level === 1 && zeros(n1) === 0 && zeros(n2) === 0) continue;
    // Se fija en 0 una variable cuya componente en la dirección no sea 0.
    k = c[2] !== 0 ? 2 : c[1] !== 0 ? 1 : 0;
    if (level < 3 && k !== 2) continue;
    break;
  }
  const c = vcross(n1, n2);
  const v = vprimitive(c);
  const [a, b] = k === 2 ? [0, 1] : k === 1 ? [0, 2] : [1, 2];
  const P: V3 = [0, 0, 0];
  P[a] = rng.int(-4, 4);
  P[b] = rng.intNZ(-4, 4);
  const d1 = vdot(n1, P);
  const d2 = vdot(n2, P);
  const u = AXES[a];
  const w = AXES[b];
  const det = n1[a] * n2[b] - n2[a] * n1[b];
  const eq = (n: V3, d: number): string => `${fmt.terms([[n[a], u], [n[b], w]])} = ${d}`;
  const simplified = c.some((x, i) => x !== v[i]);

  return {
    variant: 'recta-de-interseccion',
    statement: r`Halla la recta de intersección de los planos
$$\begin{cases} ${planeTex(n1, d1)} \\ ${planeTex(n2, d2)} \end{cases}$$
Escribe ecuaciones paramétricas $\langle x(t), y(t), z(t) \rangle$ con parámetro $t$ (vale cualquier parametrización de la recta).`,
    answer: ans.lineParam([compExpr(P[0], v[0]), compExpr(P[1], v[1]), compExpr(P[2], v[2])]),
    seconds: level === 3 ? 220 : 180,
    hints: [
      r`La recta está en los dos planos, así que su dirección es perpendicular a las dos normales: usa $\mathbf{n}_1 \times \mathbf{n}_2$.`,
      r`Para hallar un punto, fija $${AXES[k]} = 0$ y resuelve el sistema de dos ecuaciones con dos incógnitas.`,
    ],
    solution: [
      step(
        r`La recta de intersección está contenida en ambos planos, así que es perpendicular a las dos normales $${N1} = ${vecTex(n1)}$ y $${N2} = ${vecTex(n2)}$. El producto cruz da un vector con esa propiedad.`,
        r`${N1} \times ${N2} = ${vecTex(c)}`,
        { prompt: r`Si $\mathbf{n}_1$ y $\mathbf{n}_2$ son las normales del primer y del segundo plano, calcula $\mathbf{n}_1 \times \mathbf{n}_2$.`, answer: ans.tuple(c, { brackets: 'angle' }) },
      ),
      ...(simplified
        ? [step(r`Cualquier múltiplo sirve como vector director; simplifica para trabajar con números más chicos.`, r`\mathbf{v} = ${vecTex(v)}`)]
        : []),
      step(
        r`Ahora falta un punto de la recta. Como la componente $${AXES[k]}$ de la dirección no es $0$, la recta cruza el plano $${AXES[k]} = 0$. Sustituye $${AXES[k]} = 0$ en las dos ecuaciones.`,
        r`\begin{cases} ${eq(n1, d1)} \\ ${eq(n2, d2)} \end{cases}`,
      ),
      step(
        r`Resuelve el sistema por eliminación: al eliminar una incógnita, la otra queda multiplicada por $${det}$.`,
        r`${fmt.coef(det, u)} = ${det * P[a]}, \quad ${fmt.coef(det, w)} = ${det * P[b]} \quad\Longrightarrow\quad ${u} = ${P[a]},\; ${w} = ${P[b]}`,
        { prompt: r`¿Cuánto vale $${u}$?`, answer: ans.num(P[a]) },
      ),
      step(
        r`Arma la recta con el punto $${ptTex(P)}$ y la dirección $\mathbf{v} = ${vecTex(v)}$. Cada punto de ella cumple las dos ecuaciones.`,
        paramTex(P, v),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ángulo entre dos planos                                        */
/* -------------------------------------------------------------------------- */

function anguloPlanos(rng: Rng, level: Level): Problem {
  let n1: V3 = [1, 2, 2];
  let n2: V3 = [2, 1, -2];
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      const pool = INT_NORMS.slice(0, 4);
      n1 = intNormVec(rng, pool)[0];
      n2 = intNormVec(rng, pool)[0];
    } else {
      n1 = randVec(rng, -3, 3, 1);
      n2 = randVec(rng, -3, 3, 1);
    }
    const dt = vdot(n1, n2);
    if (dt === 0 || vzero(vcross(n1, n2))) continue;
    break;
  }
  const d1 = rng.int(-9, 9);
  const d2 = rng.int(-9, 9);
  const dt = vdot(n1, n2);
  const a2 = vnorm2(n1);
  const b2 = vnorm2(n2);
  const absDot = Math.abs(dt);
  const degrees = (Math.acos(absDot / Math.sqrt(a2 * b2)) * 180) / Math.PI;
  const cosExpr = `abs((${n1[0]})*(${n2[0]}) + (${n1[1]})*(${n2[1]}) + (${n1[2]})*(${n2[2]}))/(sqrt((${n1[0]})^2 + (${n1[1]})^2 + (${n1[2]})^2)*sqrt((${n2[0]})^2 + (${n2[1]})^2 + (${n2[2]})^2))`;
  const root = Math.sqrt(a2 * b2);
  const rational = Number.isInteger(root);
  const cosTex = rational ? fmt.frac(absDot, root) : fmt.sqrtFrac(absDot * absDot, a2 * b2);
  const rawTex = r`\frac{${absDot}}{${fmt.sqrt(a2)} \cdot ${fmt.sqrt(b2)}}`;

  const answer =
    level === 3
      ? ans.rounded(degrees, 1, { unit: '°' })
      : rational
        ? ans.frac(Frac.of(absDot, root))
        : ans.exact(ex.sqrtFrac(absDot * absDot, a2 * b2));

  const solution = [
    step(
      r`El ángulo entre dos planos es el ángulo entre sus vectores normales, que se leen en los coeficientes.`,
      r`${N1} = ${vecTex(n1)}, \qquad ${N2} = ${vecTex(n2)}`,
    ),
    step(
      r`Calcula el producto punto. Si sale negativo, las normales forman un ángulo obtuso; para el ángulo agudo entre los planos se toma el valor absoluto.`,
      r`${N1} \cdot ${N2} = ${dotTex(n1, n2)} = ${dt}`,
      { prompt: r`¿Cuánto vale $\mathbf{n}_1 \cdot \mathbf{n}_2$?`, answer: ans.num(dt) },
    ),
    step(
      r`Calcula las magnitudes de las dos normales.`,
      r`|${N1}| = \sqrt{${squaresTex(n1)}} = ${fmt.sqrt(a2)}, \qquad |${N2}| = \sqrt{${squaresTex(n2)}} = ${fmt.sqrt(b2)}`,
      { prompt: r`¿Cuánto vale $|\mathbf{n}_1|^2$?`, answer: ans.num(a2) },
    ),
    step(
      r`Sustituye en la fórmula del coseno del ángulo agudo.`,
      r`\cos\theta = \frac{|${N1} \cdot ${N2}|}{|${N1}|\,|${N2}|} = ${rawTex} = ${cosTex}`,
    ),
    ...(level === 3
      ? [step(r`Despeja el ángulo con la función inversa del coseno, en grados.`, r`\theta = \arccos\left(${cosTex}\right) \approx ${fmt.dec(degrees, 1)}^\circ`)]
      : []),
  ];

  return {
    variant: 'angulo-planos',
    calc: level === 3,
    statement:
      level === 3
        ? r`Halla el ángulo agudo $\theta$ entre los planos $${planeTex(n1, d1)}$ y $${planeTex(n2, d2)}$. Da la respuesta en grados, redondeada a un decimal.`
        : r`Sea $\theta$ el ángulo agudo entre los planos $${planeTex(n1, d1)}$ y $${planeTex(n2, d2)}$. Calcula $\cos\theta$ (valor exacto).`,
    answer,
    oracle: { kind: 'value', expr: level === 3 ? `acos(${cosExpr})*180/pi` : cosExpr },
    seconds: level === 3 ? 140 : 110,
    hints: [
      r`Los vectores normales de los planos están formados por los coeficientes de $x$, $y$, $z$.`,
      r`Usa $\cos\theta = \frac{|\mathbf{n}_1 \cdot \mathbf{n}_2|}{|\mathbf{n}_1|\,|\mathbf{n}_2|}$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: clasificar (paralelos, perpendiculares…)                       */
/* -------------------------------------------------------------------------- */

const PLANE_OPTIONS = [
  'Paralelos y distintos',
  'Son el mismo plano (coinciden)',
  'Perpendiculares',
  'Se cortan, pero no son perpendiculares',
];

const LINE_OPTIONS = [
  'La recta es paralela al plano y no lo toca',
  'La recta está contenida en el plano',
  'La recta es perpendicular al plano',
  'La recta corta al plano en un punto, sin ser perpendicular',
];

function clasificarPlanos(rng: Rng, level: Level): Problem {
  const kind = rng.int(0, 3);
  const R = level === 1 ? 3 : 4;
  let n1: V3 = [1, 2, -1];
  let n2: V3 = [1, 1, 3];
  let d1 = 3;
  let d2 = 5;
  for (let i = 0; i < 300; i++) {
    n1 = randVec(rng, -R, R, 1);
    d1 = rng.intNZ(-6, 6);
    if (kind <= 1) {
      const m = level === 1 ? rng.pick([2, 3]) : rng.pick([2, 3, -1, -2, -3]);
      n2 = vscale(m, n1);
      d2 = kind === 1 ? m * d1 : m * d1 + rng.intNZ(-5, 5);
    } else {
      const w = randVec(rng, -3, 3, 1);
      n2 = kind === 2 ? vprimitive(vcross(n1, w)) : w;
      d2 = rng.int(-9, 9);
      if (vzero(n2) || vzero(vcross(n1, n2))) continue;
      if (n2.some((c) => Math.abs(c) > 12)) continue;
      if (kind === 3 && vdot(n1, n2) === 0) continue;
    }
    break;
  }
  const dt = vdot(n1, n2);
  const c = vcross(n1, n2);
  const proportional = vzero(c);
  const m = proportional ? n2[n1.findIndex((x) => x !== 0)] / n1[n1.findIndex((x) => x !== 0)] : 0;
  const correct = proportional ? (d2 === m * d1 ? 1 : 0) : dt === 0 ? 2 : 3;

  const conclusion = proportional
    ? d2 === m * d1
      ? r`Toda la segunda ecuación es la primera multiplicada por $${m}$: los dos planos tienen exactamente los mismos puntos.`
      : r`Las normales son paralelas, pero al multiplicar la primera ecuación por $${m}$ queda $${planeTex(n2, m * d1)}$, que contradice $${planeTex(n2, d2)}$: no comparten ningún punto.`
    : dt === 0
      ? r`El producto punto es $0$: las normales son perpendiculares y, por lo tanto, también los planos.`
      : r`Las normales no son paralelas (los planos se cortan en una recta) ni perpendiculares (el producto punto no es $0$).`;

  return {
    variant: 'clasificar',
    statement: r`¿Qué relación hay entre los planos $${planeTex(n1, d1)}$ y $${planeTex(n2, d2)}$?`,
    answer: ans.choice(PLANE_OPTIONS, correct),
    seconds: 70,
    hints: [
      r`Compara las normales: ¿una es múltiplo de la otra? Si no, calcula su producto punto.`,
      r`Si las normales son paralelas, revisa si la ecuación completa (también el término independiente) es múltiplo de la otra.`,
    ],
    solution: [
      step(r`Lee las normales en los coeficientes.`, r`${N1} = ${vecTex(n1)}, \qquad ${N2} = ${vecTex(n2)}`),
      step(
        proportional
          ? r`Cada componente de $${N2}$ es $${m}$ veces la de $${N1}$: las normales son paralelas.`
          : r`Las normales no son múltiplos una de la otra, así que los planos no son paralelos. Para ver si son perpendiculares calcula el producto punto.`,
        proportional ? `${N2} = ${fmt.coef(m, N1)}` : r`${N1} \cdot ${N2} = ${dotTex(n1, n2)} = ${dt}`,
      ),
      step(conclusion),
    ],
  };
}

function clasificarRecta(rng: Rng): Problem {
  const kind = rng.int(0, 3);
  let n: V3 = [1, 2, -1];
  let v: V3 = [1, 1, 3];
  for (let i = 0; i < 300; i++) {
    n = randVec(rng, -4, 4, 1);
    if (kind === 2) v = vscale(rng.pick([1, -1, 2, -2]), vprimitive(n));
    else {
      const w = randVec(rng, -3, 3, 1);
      v = kind <= 1 ? vprimitive(vcross(n, w)) : w;
    }
    if (vzero(v) || v.some((c) => Math.abs(c) > 12)) continue;
    if (kind === 3 && (vdot(n, v) === 0 || vzero(vcross(n, v)))) continue;
    break;
  }
  const P = randVec(rng, -4, 4, 1);
  const np = vdot(n, P);
  const d = kind === 1 ? np : np + rng.intNZ(-5, 5);
  const nv = vdot(n, v);
  const parallelToNormal = vzero(vcross(n, v));
  const correct = nv === 0 ? (np === d ? 1 : 0) : parallelToNormal ? 2 : 3;

  return {
    variant: 'clasificar',
    statement: r`¿Qué relación hay entre la recta
$$${paramTex(P, v)}$$
y el plano $${planeTex(n, d)}$?`,
    answer: ans.choice(LINE_OPTIONS, correct),
    seconds: 90,
    hints: [
      r`Compara el vector director $\mathbf{v}$ de la recta con la normal $\mathbf{n}$ del plano.`,
      r`Si $\mathbf{n} \cdot \mathbf{v} = 0$ la recta no cruza el plano: revisa si un punto de la recta cumple la ecuación.`,
    ],
    solution: [
      step(
        r`El vector director está en los coeficientes de $t$ y la normal en los coeficientes de la ecuación del plano.`,
        r`\mathbf{v} = ${vecTex(v)}, \qquad \mathbf{n} = ${vecTex(n)}`,
      ),
      step(
        r`Calcula $\mathbf{n} \cdot \mathbf{v}$. Es $0$ justo cuando la recta va «a lo largo» del plano (paralela o contenida).`,
        r`\mathbf{n} \cdot \mathbf{v} = ${dotTex(n, v)} = ${nv}`,
      ),
      step(
        nv === 0
          ? np === d
            ? r`Prueba el punto $${ptTex(P)}$ de la recta: da $${np}$, igual al lado derecho. La recta está **contenida** en el plano.`
            : r`Prueba el punto $${ptTex(P)}$ de la recta: da $${np}$ y no $${d}$. La recta es **paralela** al plano y no lo toca.`
          : parallelToNormal
            ? r`Además $\mathbf{v}$ es múltiplo de $\mathbf{n}$: la recta va en la misma dirección que la normal, así que es **perpendicular** al plano.`
            : r`Como $\mathbf{n} \cdot \mathbf{v} \neq 0$, la recta corta al plano en un punto; y como $\mathbf{v}$ no es múltiplo de $\mathbf{n}$, no lo hace perpendicularmente.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'espacio/interseccion-rectas-planos',

  lesson: {
    intro: r`En el espacio, una recta puede atravesar un plano en un punto y dos planos pueden cortarse a lo largo de una recta, como dos paredes en una esquina. Hallar esas intersecciones es resolver ecuaciones que se cumplan a la vez. Los **vectores normales** de los planos dicen además qué ángulo forman y si son paralelos o perpendiculares.`,

    visual: {
      text: r`Primero mira la figura de los dos planos: el \azul{plano azul} es $\azul{z = x}$ y el \verde{plano verde} es $\verde{z = 2 - x}$. Se cruzan a lo largo de la \rojo{recta roja}: todos sus puntos están en los dos planos a la vez.

En la segunda figura, la \naranja{recta naranja} atraviesa el \azul{plano azul} $\azul{z = 2}$ en un solo \rojo{punto rojo}. Para encontrarlo se busca el valor de $t$ en el que la recta llega a la altura del plano.`,
      figures: [
        {
          figure: space({
            x: [-2, 3],
            y: [-2, 2],
            z: [-2, 4],
            surfaces: [
              { expr: 'x', color: 'azul' },
              { expr: '2 - x', color: 'verde' },
            ],
            curves: [{ x: '1', y: 't', z: '1', t: [-2, 2], color: 'rojo' }],
            alt: 'Dos planos inclinados en sentidos opuestos, uno azul y otro verde, que se cruzan formando una recta roja horizontal.',
          }),
          caption: r`Dos planos no paralelos se cortan en una \rojo{recta}: aquí $x = 1$, $z = 1$, con $y$ libre.`,
        },
        {
          figure: space({
            x: [-3, 3],
            y: [-3, 3],
            z: [0, 4],
            surfaces: [{ expr: '2', color: 'azul' }],
            curves: [{ x: 't', y: 't', z: '2 + t', t: [-2, 2], color: 'naranja' }],
            points: [{ at: [0, 0, 2], color: 'rojo', label: r`(0, 0, 2)` }],
            alt: 'Un plano horizontal azul atravesado por una recta naranja inclinada en un único punto rojo.',
          }),
          caption: r`La \naranja{recta} $x = t$, $y = t$, $z = 2 + t$ corta al \azul{plano} $z = 2$ cuando $2 + t = 2$, es decir, en $t = 0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en la esquina de un cuarto. Dos paredes se encuentran y forman una línea: esa es la intersección de dos planos. ' +
        'Ahora imagina una varilla que atraviesa una pared: la toca en un solo punto. Para hallar ese punto, la varilla te da las tres coordenadas en función de un parámetro. ' +
        'Mételas en la ecuación de la pared, despeja el parámetro y regresa a la varilla. ' +
        'Para la línea donde se cortan dos planos necesitas una dirección y un punto. La dirección sale del producto cruz de los dos vectores normales. ' +
        'El punto sale de hacer cero una coordenada y resolver las otras dos. ' +
        'Y la idea central es esta: los planos se entienden por sus flechas normales. Si las flechas son paralelas, los planos son paralelos o son el mismo. ' +
        'Si las flechas son perpendiculares, los planos también. En cualquier otro caso se cortan inclinados.',
      mnemonic: 'Para saber cómo son los planos, mira sus normales.',
      selfTalk: '¿Por qué la dirección de la recta donde se cortan dos planos es perpendicular a las dos normales?',
    },

    reading: {
      text: r`**Recta y plano.** Sustituye las ecuaciones paramétricas de la recta en la ecuación $ax + by + cz = d$ y despeja $t$. Si hay una solución, hay un punto de intersección; si queda una contradicción, la recta es paralela al plano; si queda una identidad, está contenida en él.

**Recta de intersección de dos planos** con normales $\mathbf{n}_1$ y $\mathbf{n}_2$ no paralelas:

1. La dirección es $\mathbf{v} = \mathbf{n}_1 \times \mathbf{n}_2$.
2. Un punto se halla fijando una coordenada (una cuya componente en $\mathbf{v}$ no sea $0$) en $0$ y resolviendo el sistema $2 \times 2$.
3. La recta es $P_0 + t\,\mathbf{v}$.

**Ángulo entre planos.** El ángulo agudo $\theta$ cumple

$$\cos\theta = \frac{|\mathbf{n}_1 \cdot \mathbf{n}_2|}{|\mathbf{n}_1|\,|\mathbf{n}_2|}.$$

**Paralelos y perpendiculares.**

- Planos paralelos: $\mathbf{n}_2 = k\,\mathbf{n}_1$ (si además las ecuaciones completas son proporcionales, coinciden).
- Planos perpendiculares: $\mathbf{n}_1 \cdot \mathbf{n}_2 = 0$.
- Recta con dirección $\mathbf{v}$ y plano con normal $\mathbf{n}$: paralelos o contenida si $\mathbf{n} \cdot \mathbf{v} = 0$; perpendiculares si $\mathbf{v}$ es múltiplo de $\mathbf{n}$.`,
      terms: [
        { term: 'Vector normal', def: r`Vector perpendicular a un plano; en $ax + by + cz = d$ es $\langle a, b, c \rangle$.` },
        { term: 'Vector director', def: r`Vector que indica la dirección de una recta.` },
        { term: 'Ángulo entre planos', def: r`El ángulo agudo (o recto) que forman sus vectores normales.` },
      ],
    },

    kinesthetic: {
      activity: r`Toma dos hojas de cartón como planos y dos lápices pegados a ellas como normales. Júntalas y gira una. Antes de cada giro, **predice** qué ángulo formarán los lápices. Luego explora la gráfica (los planos vistos de canto): consigue que los planos queden perpendiculares y después paralelos (como los dos pasan por el origen, quedarán encimados), y anota qué valores de $a$ y $b$ usaste.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: 2 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-5, 5],
          equalAspect: true,
          implicit: [
            { expr: 'x + 2y', color: 'azul' },
            { expr: 'a*x + b*y', color: 'verde' },
          ],
          segments: [
            { from: [0, 0], to: [1, 2], color: 'azul', arrow: true },
            { from: [0, 0], to: ['a', 'b'], color: 'verde', arrow: true },
          ],
          alt: 'Dos rectas por el origen, que representan planos vistos de canto, cada una con su flecha normal perpendicular.',
        }),
        readouts: [
          { label: r`$\mathbf{n}_1 \cdot \mathbf{n}_2$ con $\mathbf{n}_1 = \langle 1, 2 \rangle$`, expr: 'a + 2b', decimals: 0 },
          { label: r`$\cos\theta$`, expr: 'abs(a + 2b)/(sqrt(5)*sqrt(a^2 + b^2))', decimals: 3 },
        ],
        prompt: r`La \azul{recta azul} no cambia. Mueve $a$ y $b$ para girar la \verde{verde}: busca $\cos\theta = 0$ y $\cos\theta = 1$.`,
      },
    },

    formulas: [
      r`\mathbf{v} = \mathbf{n}_1 \times \mathbf{n}_2`,
      r`\cos\theta = \frac{|\mathbf{n}_1 \cdot \mathbf{n}_2|}{|\mathbf{n}_1|\,|\mathbf{n}_2|}`,
      r`\mathbf{n}_1 \cdot \mathbf{n}_2 = 0 \iff \text{planos perpendiculares}`,
    ],

    mistakes: [
      {
        wrong: r`Dar el valor de $t$ como si fuera el punto de intersección.`,
        right: r`Sustituir ese $t$ en $x(t)$, $y(t)$, $z(t)$ para obtener el punto.`,
        why: r`El parámetro solo dice en qué lugar de la recta está el punto; faltan sus tres coordenadas.`,
      },
      {
        wrong: r`Concluir que dos planos son paralelos porque comparten la forma $x + y + z = d$, sin revisar $d$.`,
        right: r`Si las normales son paralelas, comparar también los términos independientes: pueden ser el mismo plano.`,
        why: r`Por ejemplo, $x + y = 1$ y $2x + 2y = 2$ son exactamente el mismo plano.`,
      },
      {
        wrong: r`Decidir que una recta es perpendicular a un plano porque $\mathbf{n} \cdot \mathbf{v} = 0$.`,
        right: r`Recta perpendicular a plano: $\mathbf{v} = k\,\mathbf{n}$. Si $\mathbf{n} \cdot \mathbf{v} = 0$, es paralela o está contenida.`,
        why: r`La normal ya es perpendicular al plano, así que una recta perpendicular al plano va en la **misma** dirección que ella.`,
      },
    ],

    realWorld: r`Los programas de diseño y los videojuegos calculan dónde un rayo de luz toca una pared (recta con plano) y en qué línea se encuentran dos caras de un objeto (plano con plano).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'recta-de-interseccion':
        return rectaInterseccion(rng, level);
      case 'angulo-planos':
        return anguloPlanos(rng, level);
      case 'clasificar':
        return level === 3 || (level === 2 && rng.bool(0.4)) ? clasificarRecta(rng) : clasificarPlanos(rng, level);
      default:
        return rectaPlano(rng, level);
    }
  },
});
