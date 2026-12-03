/**
 * Producto cruz: cálculo, propiedades, áreas de paralelogramos y volúmenes de paralelepípedos.
 */
import { defineTopic, r, ans, step, fmt, graph, space, table, simplifySqrt, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type V3,
  lengthAnswer,
  lengthTex,
  ptTex,
  randV3,
  vcross,
  vdot,
  vecTex,
  vnorm2,
  vscale,
  vzero,
} from './_vectores-b';

const VARIANTS = ['producto-cruz', 'area', 'volumen', 'propiedades'] as const;
type Variant = (typeof VARIANTS)[number];

const sq = (n: number): number => n * n;
const par = (n: number): string => (n < 0 ? `(${n})` : `${n}`);
const BU = r`\mathbf{u}`;
const BV = r`\mathbf{v}`;
const BW = r`\mathbf{w}`;
const IJK = [r`\mathbf{i}`, r`\mathbf{j}`, r`\mathbf{k}`];

/** Texto de una suma «a + b - c» a partir de números ya calculados. */
function sumLine(values: number[]): string {
  return values.map((v, i) => (i === 0 ? `${v}` : fmt.signed(v))).join(' ');
}

/** Vector con las tres componentes distintas de cero y no nulo (o no nulo a secas). */
function vec(rng: Rng, lo: number, hi: number, nz: boolean): V3 {
  for (let i = 0; i < 50; i++) {
    const v = randV3(rng, lo, hi, nz);
    if (!vzero(v)) return v;
  }
  return [1, 2, 3];
}

/** Pareja de vectores no paralelos. */
function pair(rng: Rng, lo: number, hi: number, nz: boolean, accept?: (u: V3, v: V3) => boolean): [V3, V3] {
  for (let i = 0; i < 4000; i++) {
    const u = vec(rng, lo, hi, nz);
    const v = vec(rng, lo, hi, nz);
    const c = vcross(u, v);
    if (vzero(c)) continue;
    if (accept && !accept(u, v)) continue;
    return [u, v];
  }
  return [
    [1, 2, 3],
    [2, -1, 1],
  ];
}

function simplifyText(n: number): string {
  const sa = simplifySqrt(n);
  if (isPerfectSquare(n)) return r`Como $${n} = ${Math.sqrt(n)}^2$, la raíz es un entero.`;
  if (sa.coef > 1) return r`Extrae el cuadrado perfecto del radicando: $${n} = ${sq(sa.coef)} \cdot ${sa.radicand}$.`;
  return r`El radicando $${n}$ no tiene factores cuadrados, así que la raíz ya está simplificada.`;
}

/** Determinante simbólico y numérico de u × v, componentes y comprobación. */
function crossSteps(u: V3, v: V3, a: string, b: string, last = true) {
  const c = vcross(u, v);
  const t = (x: number, y: number, p: number, q: number): string =>
    `${fmt.paren(u[x])} \\cdot ${fmt.paren(v[y])} - ${fmt.paren(u[p])} \\cdot ${fmt.paren(v[q])} = ${sumLine([u[x] * v[y], -(u[p] * v[q])])}`;
  void last;
  return [
    step(
      r`Escribe un determinante con $\mathbf{i}, \mathbf{j}, \mathbf{k}$ en el primer renglón, las componentes de $${a}$ en el segundo y las de $${b}$ en el tercero.`,
      r`${a} \times ${b} = \begin{vmatrix} \mathbf{i} & \mathbf{j} & \mathbf{k} \\ ${u[0]} & ${u[1]} & ${u[2]} \\ ${v[0]} & ${v[1]} & ${v[2]} \end{vmatrix}`,
    ),
    step(
      r`Desarrolla por el primer renglón: cada componente es un determinante de $2 \times 2$ (cruz hacia abajo menos cruz hacia arriba). La componente de $\mathbf{j}$ lleva signo menos, lo que equivale a restar en el orden contrario.`,
      r`\begin{aligned} c_1 &= u_2 v_3 - u_3 v_2 = ${t(1, 2, 2, 1)} = ${c[0]} \\ c_2 &= u_3 v_1 - u_1 v_3 = ${t(2, 0, 0, 2)} = ${c[1]} \\ c_3 &= u_1 v_2 - u_2 v_1 = ${t(0, 1, 1, 0)} = ${c[2]} \end{aligned}`,
      { prompt: r`¿Cuánto vale la primera componente, $u_2 v_3 - u_3 v_2$?`, answer: ans.num(c[0]) },
    ),
    step(
      r`Reúne las tres componentes. Comprobación: el resultado debe ser perpendicular a $${a}$, es decir, su producto punto con $${a}$ debe ser $0$.`,
      r`${a} \times ${b} = ${vecTex(c)}, \qquad ${a} \cdot (${a} \times ${b}) = ${sumLine([u[0] * c[0], u[1] * c[1], u[2] * c[2]])} = 0`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: calcular u × v                                                  */
/* -------------------------------------------------------------------------- */

function productoCruz(rng: Rng, level: Level): Problem {
  const range = level === 1 ? 3 : level === 2 ? 5 : 6;
  const [u, v] = pair(rng, -range, range, true, (a, b) => {
    const c = vcross(a, b);
    return Math.max(...c.map(Math.abs)) <= 45 && (level !== 1 || c.every((x) => Math.abs(x) <= 12));
  });
  const c = vcross(u, v);
  const unitNotation = level === 3 && rng.bool(0.5);
  const unitTex = (w: V3): string => fmt.terms(w.map((k, i) => [k, IJK[i]] as [number, string]));
  const uTex = unitNotation ? unitTex(u) : vecTex(u);
  const vTex = unitNotation ? unitTex(v) : vecTex(v);
  return {
    variant: 'producto-cruz',
    statement: unitNotation
      ? r`Sean $${BU} = ${uTex}$ y $${BV} = ${vTex}$. Calcula $${BU} \times ${BV}$ y escribe el resultado como un vector $\langle a, b, c \rangle$.`
      : r`Sean $${BU} = ${uTex}$ y $${BV} = ${vTex}$. Calcula $${BU} \times ${BV}$.`,
    answer: ans.vector(c),
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`$${BU} \times ${BV} = \langle u_2 v_3 - u_3 v_2,\; u_3 v_1 - u_1 v_3,\; u_1 v_2 - u_2 v_1 \rangle$. Cada componente deja fuera una coordenada.`,
      r`Comprueba tu resultado: su producto punto con $${BU}$ y con $${BV}$ debe ser $0$.`,
    ],
    solution: unitNotation
      ? [
          step(r`Lee las componentes: $${BU} = ${vecTex(u)}$ y $${BV} = ${vecTex(v)}$ (el coeficiente de $\mathbf{i}$ es la primera, el de $\mathbf{j}$ la segunda y el de $\mathbf{k}$ la tercera).`),
          ...crossSteps(u, v, BU, BV),
        ]
      : crossSteps(u, v, BU, BV),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: área de un paralelogramo                                        */
/* -------------------------------------------------------------------------- */

function area(rng: Rng, level: Level): Problem {
  let u: V3;
  let v: V3;
  let fromPoints: { A: V3; B: V3; D: V3 } | null = null;
  if (level === 1) {
    [u, v] = pair(rng, -3, 3, true, (a, b) => {
      const n = vnorm2(vcross(a, b));
      return isPerfectSquare(n);
    });
    if (!isPerfectSquare(vnorm2(vcross(u, v)))) [u, v] = pair(rng, -3, 3, false, (a, b) => isPerfectSquare(vnorm2(vcross(a, b))));
  } else if (level === 2) {
    [u, v] = pair(rng, -4, 4, true, (a, b) => !isPerfectSquare(vnorm2(vcross(a, b))));
  } else {
    [u, v] = pair(rng, -4, 4, true, (a, b) => {
      const n = vnorm2(vcross(a, b));
      return !isPerfectSquare(n) && simplifySqrt(n).coef > 1;
    });
    const A = randV3(rng, -3, 3);
    fromPoints = { A, B: [A[0] + u[0], A[1] + u[1], A[2] + u[2]], D: [A[0] + v[0], A[1] + v[1], A[2] + v[2]] };
  }
  const c = vcross(u, v);
  const n = vnorm2(c);
  const dotuv = vdot(u, v);
  const sa = simplifySqrt(n);

  const crossPart = crossSteps(u, v, BU, BV).slice(0, 2);
  const statement = fromPoints
    ? r`Los puntos $A = ${ptTex(fromPoints.A)}$, $B = ${ptTex(fromPoints.B)}$ y $D = ${ptTex(fromPoints.D)}$ son tres vértices de un paralelogramo $ABCD$ (los lados $AB$ y $AD$ salen de $A$). Calcula su área. Si no es entera, déjala como raíz simplificada.`
    : r`Calcula el área del paralelogramo cuyos lados adyacentes son los vectores $${BU} = ${vecTex(u)}$ y $${BV} = ${vecTex(v)}$. Si no es entera, déjala como raíz simplificada.`;

  const first = fromPoints
    ? [
        step(
          r`Los lados que salen de $A$ son los vectores $\overrightarrow{AB} = B - A$ y $\overrightarrow{AD} = D - A$.`,
          r`${BU} = \overrightarrow{AB} = ${vecTex(u)}, \qquad ${BV} = \overrightarrow{AD} = ${vecTex(v)}`,
          { prompt: r`¿Cuál es la primera componente de $\overrightarrow{AB}$?`, answer: ans.num(u[0]) },
        ),
      ]
    : [];

  return {
    variant: 'area',
    statement,
    answer: lengthAnswer(n),
    oracle: { kind: 'value', expr: `sqrt((${vnorm2(u)})*(${vnorm2(v)}) - (${dotuv})^2)` },
    seconds: level === 1 ? 100 : 130,
    hints: [
      r`El área del paralelogramo es la magnitud del producto cruz de dos lados adyacentes: $\|${BU} \times ${BV}\|$.`,
      r`Calcula primero el vector $${BU} \times ${BV}$ y después su magnitud.`,
    ],
    solution: [
      ...first,
      step(
        r`El área del paralelogramo que forman dos vectores es la magnitud de su producto cruz.`,
        r`A = \|${BU} \times ${BV}\|`,
      ),
      crossPart[0],
      step(
        r`Desarrolla el determinante: cada componente es un determinante de $2 \times 2$.`,
        r`${BU} \times ${BV} = ${vecTex(c)}`,
        { prompt: r`¿Cuál es la primera componente de $${BU} \times ${BV}$?`, answer: ans.num(c[0]) },
      ),
      step(
        r`Calcula la magnitud del resultado.`,
        r`A = \sqrt{${fmt.paren(c[0])}^{2} + ${fmt.paren(c[1])}^{2} + ${fmt.paren(c[2])}^{2}} = \sqrt{${sq(c[0])} + ${sq(c[1])} + ${sq(c[2])}} = \sqrt{${n}}`,
        { prompt: r`¿Cuánto vale la suma de los cuadrados?`, answer: ans.num(n) },
      ),
      step(simplifyText(n), r`A = ${sa.coef === 1 && !isPerfectSquare(n) ? r`\sqrt{${n}}` : r`\sqrt{${n}} = ${lengthTex(n)}`}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: volumen de un paralelepípedo                                    */
/* -------------------------------------------------------------------------- */

function volumen(rng: Rng, level: Level): Problem {
  const range = level === 1 ? 2 : level === 2 ? 4 : 4;
  let u: V3 = [1, 0, 0];
  let v: V3 = [0, 1, 0];
  let w: V3 = [0, 0, 1];
  for (let i = 0; i < 4000; i++) {
    u = vec(rng, -range, range, level >= 2);
    v = vec(rng, -range, range, level >= 2);
    w = vec(rng, -range, range, level >= 2);
    const t = vdot(u, vcross(v, w));
    if (t !== 0 && Math.abs(t) <= (level === 1 ? 24 : 90) && (level === 1 || Math.abs(t) >= 6)) {
      if (level === 1 || rng.bool(0.5) || t < 0) break;
    }
  }
  const vw = vcross(v, w);
  const t = vdot(u, vw);
  const V = Math.abs(t);
  const fromPoints = level === 3;
  const A: V3 = randV3(rng, -3, 3);
  const pts = (x: V3): V3 => [A[0] + x[0], A[1] + x[1], A[2] + x[2]];
  const sarrus = `abs(${par(u[0])}*${par(v[1])}*${par(w[2])} + ${par(u[1])}*${par(v[2])}*${par(w[0])} + ${par(u[2])}*${par(v[0])}*${par(w[1])} - ${par(u[2])}*${par(v[1])}*${par(w[0])} - ${par(u[0])}*${par(v[2])}*${par(w[1])} - ${par(u[1])}*${par(v[0])}*${par(w[2])})`;
  const statement = fromPoints
    ? r`Un paralelepípedo tiene un vértice en $A = ${ptTex(A)}$, y los tres vértices adyacentes a $A$ son $B = ${ptTex(pts(u))}$, $C = ${ptTex(pts(v))}$ y $D = ${ptTex(pts(w))}$. Calcula su volumen.`
    : r`Calcula el volumen del paralelepípedo cuyas aristas que salen de un mismo vértice son $${BU} = ${vecTex(u)}$, $${BV} = ${vecTex(v)}$ y $${BW} = ${vecTex(w)}$.`;
  const lead = fromPoints
    ? [
        step(
          r`Las aristas que salen de $A$ son $\overrightarrow{AB}$, $\overrightarrow{AC}$ y $\overrightarrow{AD}$ (final menos inicio).`,
          r`${BU} = ${vecTex(u)}, \qquad ${BV} = ${vecTex(v)}, \qquad ${BW} = ${vecTex(w)}`,
          { prompt: r`¿Cuál es la primera componente de $\overrightarrow{AB}$?`, answer: ans.num(u[0]) },
        ),
      ]
    : [];
  return {
    variant: 'volumen',
    statement,
    answer: ans.num(V),
    oracle: { kind: 'value', expr: sarrus },
    seconds: level === 1 ? 100 : 150,
    hints: [
      r`El volumen es el valor absoluto del producto triple: $V = |${BU} \cdot (${BV} \times ${BW})|$.`,
      r`Calcula primero $${BV} \times ${BW}$ y después su producto punto con $${BU}$.`,
    ],
    solution: [
      ...lead,
      step(
        r`El volumen del paralelepípedo es el valor absoluto del producto triple (el producto punto de una arista con el producto cruz de las otras dos).`,
        r`V = |${BU} \cdot (${BV} \times ${BW})|`,
      ),
      step(
        r`Calcula $${BV} \times ${BW}$ con el determinante de $\mathbf{i}, \mathbf{j}, \mathbf{k}$.`,
        r`${BV} \times ${BW} = ${vecTex(vw)}`,
        { prompt: r`¿Cuál es la primera componente de $${BV} \times ${BW}$?`, answer: ans.num(vw[0]) },
      ),
      step(
        r`Haz el producto punto con $${BU}$.`,
        r`${BU} \cdot (${BV} \times ${BW}) = ${fmt.paren(u[0])} \cdot ${fmt.paren(vw[0])} + ${fmt.paren(u[1])} \cdot ${fmt.paren(vw[1])} + ${fmt.paren(u[2])} \cdot ${fmt.paren(vw[2])} = ${sumLine([u[0] * vw[0], u[1] * vw[1], u[2] * vw[2]])} = ${t}`,
        { prompt: r`¿Cuánto vale el producto triple?`, answer: ans.num(t) },
      ),
      step(
        t < 0
          ? r`El volumen no puede ser negativo (el signo solo indica la orientación de las aristas), así que se toma el valor absoluto.`
          : r`El producto triple es positivo, así que el volumen es ese valor (en general se toma el valor absoluto).`,
        r`V = |${t}| = ${V}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: propiedades del producto cruz                                   */
/* -------------------------------------------------------------------------- */

function propiedades(rng: Rng, level: Level): Problem {
  const w: V3 = (() => {
    for (let i = 0; i < 50; i++) {
      const c = randV3(rng, -6, 6);
      if (!vzero(c) && c.filter((x) => x === 0).length <= 1) return c;
    }
    return [2, -3, 4];
  })();
  const wTex = vecTex(w);
  const uv = r`${BU} \times ${BV}`;

  if (level === 1) {
    const res = vscale(-1, w);
    return {
      variant: 'propiedades',
      statement: r`Se sabe que $${uv} = ${wTex}$. ¿Cuánto vale $${BV} \times ${BU}$?`,
      answer: ans.vector(res),
      seconds: 40,
      hints: [r`¿Qué pasa con el producto cruz cuando intercambias el orden de los vectores?`],
      solution: [
        step(
          r`El producto cruz es **anticonmutativo**: al intercambiar el orden, el resultado cambia de sentido (se multiplica por $-1$). Es la regla de la mano derecha: si giras en sentido contrario, el pulgar apunta al lado opuesto.`,
          r`${BV} \times ${BU} = -(${uv})`,
        ),
        step(r`Cambia el signo de cada componente.`, r`${BV} \times ${BU} = -${wTex} = ${vecTex(res)}`),
      ],
    };
  }

  if (level === 2) {
    const a = rng.intNZ(-4, 4, [1, -1]);
    let b = rng.intNZ(-4, 4);
    if (a * b === 1 || a * b === -1) b = 2;
    const k = a * b;
    const res = vscale(k, w);
    return {
      variant: 'propiedades',
      statement: r`Se sabe que $${uv} = ${wTex}$. Calcula $(${fmt.coef(a, BU)}) \times (${fmt.coef(b, BV)})$.`,
      answer: ans.vector(res),
      seconds: 60,
      hints: [r`Los escalares «salen» del producto cruz: $(a\,${BU}) \times (b\,${BV}) = ab\,(${uv})$.`],
      solution: [
        step(
          r`El producto cruz es lineal en cada factor, así que los escalares se pueden sacar y multiplicar.`,
          r`(${fmt.coef(a, BU)}) \times (${fmt.coef(b, BV)}) = ${fmt.paren(a)} \cdot ${fmt.paren(b)} \cdot (${uv}) = ${k}\,(${uv})`,
          { prompt: r`¿Cuánto vale el producto de los escalares?`, answer: ans.num(k) },
        ),
        step(r`Multiplica cada componente de $${wTex}$ por $${k}$.`, r`${k} \cdot ${wTex} = ${vecTex(res)}`),
      ],
    };
  }

  // nivel 3: (a u + b v) × (c u + d v) = (ad - bc)(u × v)
  let a = 1;
  let b = 1;
  let c = 1;
  let d = 1;
  for (let i = 0; i < 100; i++) {
    a = rng.intNZ(-3, 3);
    b = rng.intNZ(-3, 3);
    c = rng.intNZ(-3, 3);
    d = rng.intNZ(-3, 3);
    const k = a * d - b * c;
    if (k !== 0 && Math.abs(k) !== 1 && Math.abs(k) <= 12) break;
  }
  const k = a * d - b * c;
  const res = vscale(k, w);
  const left = fmt.terms([[a, BU], [b, BV]]);
  const right = fmt.terms([[c, BU], [d, BV]]);
  return {
    variant: 'propiedades',
    statement: r`Se sabe que $${uv} = ${wTex}$. Calcula $(${left}) \times (${right})$.`,
    answer: ans.vector(res),
    seconds: 120,
    hints: [
      r`Usa la propiedad distributiva y recuerda que $${BU} \times ${BU} = \mathbf{0}$, $${BV} \times ${BV} = \mathbf{0}$ y $${BV} \times ${BU} = -(${uv})$.`,
      r`Al final todo queda como un múltiplo de $${uv}$.`,
    ],
    solution: [
      step(
        r`Reparte el producto (propiedad distributiva), sacando los escalares de cada término.`,
        r`(${left}) \times (${right}) = ${fmt.terms([[a * c, r`(${BU} \times ${BU})`], [a * d, r`(${uv})`], [b * c, r`(${BV} \times ${BU})`], [b * d, r`(${BV} \times ${BV})`]])}`,
      ),
      step(
        r`Un vector cruz sí mismo es $\mathbf{0}$, y $${BV} \times ${BU} = -(${uv})$. Reúne los términos que quedan.`,
        r`= ${fmt.terms([[a * d, r`(${uv})`], [-b * c, r`(${uv})`]])} = ${fmt.coef(k, r`(${uv})`)}`,
        { prompt: r`¿Cuál es el coeficiente de $${uv}$ al final?`, answer: ans.num(k) },
      ),
      step(r`Multiplica $${wTex}$ por $${k}$.`, r`${k} \cdot ${wTex} = ${vecTex(res)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/producto-cruz',

  lesson: {
    intro: r`El **producto cruz** $\mathbf{u} \times \mathbf{v}$ toma dos vectores del espacio y produce un tercer vector, perpendicular a los dos. Su magnitud es el área del paralelogramo que forman, y combinado con el producto punto da el volumen de un paralelepípedo. Es la herramienta para obtener «la dirección perpendicular» a dos direcciones, y por eso será clave para describir planos.`,

    visual: {
      text: r`En la primera figura, $\mathbf{u} = \langle 3, 0, 0 \rangle$ (\azul{azul}) y $\mathbf{v} = \langle 0, 2, 0 \rangle$ (\verde{verde}) forman un paralelogramo de área $3 \cdot 2 = 6$ en el piso. El producto cruz \rojo{rojo} sale perpendicular al piso, hacia arriba, y mide justo $6$:

$$\azul{\mathbf{u}} \times \verde{\mathbf{v}} = \rojo{\langle 0, 0, 6 \rangle}$$

Para saber hacia dónde apunta, usa la mano derecha: los dedos van de $\mathbf{u}$ hacia $\mathbf{v}$ y el pulgar señala el resultado.

La segunda figura muestra un paralelepípedo con aristas $\mathbf{u}$, $\mathbf{v}$ y $\naranja{\mathbf{w}}$: su volumen es el valor absoluto de $\mathbf{u} \cdot (\mathbf{v} \times \mathbf{w})$. La tercera es una tabla de los productos entre $\mathbf{i}$, $\mathbf{j}$ y $\mathbf{k}$: se recorre el ciclo $\mathbf{i} \to \mathbf{j} \to \mathbf{k} \to \mathbf{i}$ y cada vez que avanzas en ese sentido el resultado es positivo.`,
      figures: [
        {
          figure: space({
            x: [0, 4],
            y: [0, 3],
            z: [0, 7],
            vectors: [
              { from: [0, 0, 0], to: [3, 0, 0], color: 'azul', label: r`\mathbf{u}` },
              { from: [0, 0, 0], to: [0, 2, 0], color: 'verde', label: r`\mathbf{v}` },
              { from: [3, 0, 0], to: [3, 2, 0], color: 'verde' },
              { from: [0, 2, 0], to: [3, 2, 0], color: 'azul' },
              { from: [0, 0, 0], to: [0, 0, 6], color: 'rojo', label: r`\mathbf{u} \times \mathbf{v}` },
            ],
            alt: 'Dos vectores en el piso, uno azul a lo largo de x y uno verde a lo largo de y, que forman un rectángulo. Del origen sale hacia arriba una flecha roja perpendicular al rectángulo.',
          }),
          caption: r`El producto cruz \rojo{rojo} es perpendicular al plano de $\mathbf{u}$ y $\mathbf{v}$ y su longitud es el área del paralelogramo.`,
        },
        {
          figure: space({
            x: [0, 5],
            y: [0, 3],
            z: [0, 3],
            vectors: [
              { from: [0, 0, 0], to: [3, 0, 0], color: 'azul', label: r`\mathbf{u}` },
              { from: [0, 0, 0], to: [0, 2, 0], color: 'verde', label: r`\mathbf{v}` },
              { from: [0, 0, 0], to: [1, 1, 2], color: 'naranja', label: r`\mathbf{w}` },
              { from: [3, 0, 0], to: [3, 2, 0], color: 'gris' },
              { from: [0, 2, 0], to: [3, 2, 0], color: 'gris' },
              { from: [1, 1, 2], to: [4, 1, 2], color: 'gris' },
              { from: [1, 1, 2], to: [1, 3, 2], color: 'gris' },
              { from: [3, 0, 0], to: [4, 1, 2], color: 'gris' },
              { from: [0, 2, 0], to: [1, 3, 2], color: 'gris' },
              { from: [3, 2, 0], to: [4, 3, 2], color: 'gris' },
              { from: [4, 1, 2], to: [4, 3, 2], color: 'gris' },
              { from: [1, 3, 2], to: [4, 3, 2], color: 'gris' },
            ],
            alt: 'Un paralelepípedo inclinado en el espacio con tres aristas de colores que salen del origen: una azul a lo largo de x, una verde a lo largo de y y una naranja que sube en diagonal. Las demás aristas están en gris.',
          }),
          caption: r`Con $\mathbf{u} = \langle 3, 0, 0 \rangle$, $\mathbf{v} = \langle 0, 2, 0 \rangle$ y $\mathbf{w} = \langle 1, 1, 2 \rangle$: $V = |\mathbf{u} \cdot (\mathbf{v} \times \mathbf{w})| = 12$.`,
        },
        {
          figure: table({
            headers: [r`$\times$`, r`$\mathbf{i}$`, r`$\mathbf{j}$`, r`$\mathbf{k}$`],
            rows: [
              [r`$\mathbf{i}$`, r`$\mathbf{0}$`, r`$\mathbf{k}$`, r`$-\mathbf{j}$`],
              [r`$\mathbf{j}$`, r`$-\mathbf{k}$`, r`$\mathbf{0}$`, r`$\mathbf{i}$`],
              [r`$\mathbf{k}$`, r`$\mathbf{j}$`, r`$-\mathbf{i}$`, r`$\mathbf{0}$`],
            ],
            alt: 'Tabla de productos cruz de los vectores unitarios i, j y k: el producto de uno consigo mismo es cero; i por j es k, j por k es i, k por i es j, y al invertir el orden cambia el signo.',
          }),
          caption: r`En el sentido $\mathbf{i} \to \mathbf{j} \to \mathbf{k} \to \mathbf{i}$ el resultado es positivo; en sentido contrario, negativo.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina dos flechas que salen del mismo punto sobre una mesa. El producto cruz de esas dos flechas es una tercera flecha que sale de la mesa, justo hacia arriba o hacia abajo, perpendicular a las dos. Para saber hacia dónde, usa la mano derecha: apunta los dedos en la dirección de la primera flecha, ciérralos hacia la segunda y tu pulgar te indica el resultado. Si cambias el orden, el pulgar apunta al lado contrario: el producto cruz cambia de signo. ' +
        'Lo bonito es que la longitud de esa tercera flecha es el área del paralelogramo que forman las dos primeras. Si las flechas son paralelas, no hay paralelogramo, el área es cero y el producto cruz es el vector cero. ' +
        'Para calcularlo usas un determinante con tres renglones: arriba las letras i, j y k, y debajo los números de cada vector. ' +
        'Y si juntas tres flechas, el volumen de la caja inclinada que forman es el valor absoluto del producto punto de la primera con el producto cruz de las otras dos.',
      mnemonic: 'Mano derecha: dedos hacia el primero, cierra hacia el segundo, el pulgar es el resultado.',
      selfTalk: '¿Por qué el producto cruz de dos vectores paralelos es el vector cero? Explícalo pensando en el área del paralelogramo.',
    },

    reading: {
      text: r`**Definición.** Para $\mathbf{u} = \langle u_1, u_2, u_3 \rangle$ y $\mathbf{v} = \langle v_1, v_2, v_3 \rangle$, el producto cruz es el vector

$$\mathbf{u} \times \mathbf{v} = \langle u_2 v_3 - u_3 v_2,\; u_3 v_1 - u_1 v_3,\; u_1 v_2 - u_2 v_1 \rangle = \begin{vmatrix} \mathbf{i} & \mathbf{j} & \mathbf{k} \\ u_1 & u_2 & u_3 \\ v_1 & v_2 & v_3 \end{vmatrix}.$$

**Propiedades.**

1. $\mathbf{u} \times \mathbf{v}$ es perpendicular a $\mathbf{u}$ y a $\mathbf{v}$; su sentido sigue la regla de la mano derecha.
2. $\|\mathbf{u} \times \mathbf{v}\| = \|\mathbf{u}\|\,\|\mathbf{v}\| \sen\theta$, con $\theta$ el ángulo entre los vectores.
3. $\mathbf{v} \times \mathbf{u} = -(\mathbf{u} \times \mathbf{v})$ y $\mathbf{u} \times \mathbf{u} = \mathbf{0}$.
4. $(a\mathbf{u}) \times (b\mathbf{v}) = ab\,(\mathbf{u} \times \mathbf{v})$, y el producto es distributivo respecto a la suma.
5. $\mathbf{u} \times \mathbf{v} = \mathbf{0}$ si y solo si los vectores son paralelos (o alguno es nulo).

**Aplicaciones.**

- El **área del paralelogramo** de lados $\mathbf{u}$ y $\mathbf{v}$ es $\|\mathbf{u} \times \mathbf{v}\|$.
- El **volumen del paralelepípedo** de aristas $\mathbf{u}$, $\mathbf{v}$ y $\mathbf{w}$ es $V = |\mathbf{u} \cdot (\mathbf{v} \times \mathbf{w})|$, el valor absoluto del determinante $3 \times 3$ de sus componentes.

**Notas.**

- Si los datos son puntos, primero se obtienen los vectores con «final menos inicio».
- El producto cruz solo existe en tres dimensiones (a diferencia del producto punto).
- El signo del producto triple depende del orden de los vectores; el volumen siempre es positivo.`,
      terms: [
        { term: 'Producto cruz', def: r`Vector perpendicular a dos vectores dados, cuya magnitud es el área del paralelogramo que forman.` },
        { term: 'Producto triple', def: r`El número $\mathbf{u} \cdot (\mathbf{v} \times \mathbf{w})$; su valor absoluto es el volumen del paralelepípedo.` },
        { term: 'Paralelepípedo', def: r`Sólido de seis caras que son paralelogramos; queda determinado por tres vectores que salen de un mismo vértice.` },
      ],
    },

    kinesthetic: {
      activity: r`**Mano derecha.** Con tu mano derecha, apunta los dedos hacia el frente (será $\mathbf{i}$) y ciérralos hacia tu izquierda (será $\mathbf{j}$): ¿hacia dónde apunta el pulgar? Eso es $\mathbf{i} \times \mathbf{j} = \mathbf{k}$. Ahora **predice** $\mathbf{j} \times \mathbf{i}$ y compruébalo girando la mano. Verifica con la tabla de la lección.

**Con el deslizador.** Mantén $\mathbf{u}$ fijo y gira $\mathbf{v}$ cambiando el ángulo $a$. Predice: ¿para qué ángulo es máxima el área del paralelogramo? ¿Qué pasa con el área cuando los vectores quedan paralelos ($0^\circ$ y $180^\circ$)? Compara el área con $\|\mathbf{u}\|\,\|\mathbf{v}\| \sen\theta$.`,
      explore: {
        params: [{ name: 'a', label: r`a`, min: 0, max: 180, step: 15, value: 60 }],
        graph: graph({
          x: [-4, 8],
          y: [-1, 4],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [4, 0], color: 'azul', arrow: true, label: r`\mathbf{u}` },
            { from: [0, 0], to: ['3*cos(a*pi/180)', '3*sin(a*pi/180)'], color: 'verde', arrow: true, label: r`\mathbf{v}` },
            { from: [4, 0], to: ['4 + 3*cos(a*pi/180)', '3*sin(a*pi/180)'], color: 'verde', dashed: true },
            { from: ['3*cos(a*pi/180)', '3*sin(a*pi/180)'], to: ['4 + 3*cos(a*pi/180)', '3*sin(a*pi/180)'], color: 'azul', dashed: true },
          ],
          alt: 'Un paralelogramo formado por una flecha azul horizontal de longitud cuatro y una flecha verde de longitud tres que gira con el ángulo a; los otros dos lados están punteados.',
        }),
        readouts: [
          { label: r`Ángulo $\theta$ (grados)`, expr: 'a', decimals: 0 },
          { label: r`Área $= \|\mathbf{u} \times \mathbf{v}\|$`, expr: '12*sin(a*pi/180)', decimals: 2 },
        ],
        prompt: r`El área es $\|\mathbf{u}\|\,\|\mathbf{v}\| \sen\theta = 4 \cdot 3 \cdot \sen\theta$. Busca el ángulo que da el área máxima y los que la hacen cero.`,
      },
    },

    formulas: [
      r`\mathbf{u} \times \mathbf{v} = \langle u_2 v_3 - u_3 v_2,\; u_3 v_1 - u_1 v_3,\; u_1 v_2 - u_2 v_1 \rangle`,
      r`\text{Área del paralelogramo} = \|\mathbf{u} \times \mathbf{v}\|`,
      r`V = |\mathbf{u} \cdot (\mathbf{v} \times \mathbf{w})|`,
      r`\mathbf{v} \times \mathbf{u} = -(\mathbf{u} \times \mathbf{v})`,
    ],

    mistakes: [
      {
        wrong: r`$\mathbf{v} \times \mathbf{u} = \mathbf{u} \times \mathbf{v}$`,
        right: r`$\mathbf{v} \times \mathbf{u} = -(\mathbf{u} \times \mathbf{v})$`,
        why: r`El producto cruz **no es conmutativo**: el orden importa. Piensa en la mano derecha: al invertir el orden, el pulgar apunta al lado contrario.`,
      },
      {
        wrong: r`Componente de $\mathbf{j}$: $u_1 v_3 - u_3 v_1$`,
        right: r`Componente de $\mathbf{j}$: $u_3 v_1 - u_1 v_3$`,
        why: r`En el determinante, el cofactor de $\mathbf{j}$ lleva signo menos. Para no equivocarte, usa el ciclo: cada componente es «siguiente por siguiente-siguiente menos siguiente-siguiente por siguiente».`,
      },
      {
        wrong: r`$\mathbf{u} \cdot (\mathbf{v} \times \mathbf{w}) = -12$, así que el volumen es $-12$`,
        right: r`$V = |-12| = 12$`,
        why: r`El signo del producto triple solo indica la orientación de los tres vectores. Un volumen nunca es negativo: toma el valor absoluto.`,
      },
    ],

    realWorld: r`La fuerza que un campo magnético ejerce sobre una carga en movimiento es un producto cruz, igual que el momento de una fuerza (el «torque» al apretar una tuerca). En gráficos 3D, el producto cruz da la perpendicular a una superficie para calcular la iluminación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'area':
        return area(rng, level);
      case 'volumen':
        return volumen(rng, level);
      case 'propiedades':
        return propiedades(rng, level);
      default:
        return productoCruz(rng, level);
    }
  },
});
