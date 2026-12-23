/**
 * Vectores en el plano: componentes, magnitud, suma, resta y multiplicación por un escalar.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type V2,
  nzVector,
  pythVector,
  ptTex,
  rawRoot,
  simplifyChain,
  sqrtAnswer,
  vadd,
  vecTex,
  vnorm2,
  vscale,
} from './_vectores-a';

const VARIANTS = ['componentes-puntos', 'desde-grafica', 'combinacion', 'magnitud'] as const;
type Variant = (typeof VARIANTS)[number];

/** Suma «a + b − c» a partir de números ya calculados: `6 - 9 + 4`. */
function sumTex(nums: number[]): string {
  return nums.map((n, i) => (i === 0 ? fmt.num(n) : fmt.signed(n))).join(' ');
}

/** `2⟨3, 1⟩ - ⟨1, 2⟩` en LaTeX: combinación con signos limpios (el 1 no se escribe). */
function lincomb(scal: number[], vecs: V2[]): string {
  return scal
    .map((k, i) => {
      const mag = Math.abs(k) === 1 ? '' : `${Math.abs(k)}`;
      const sign = i === 0 ? (k < 0 ? '-' : '') : k < 0 ? '- ' : '+ ';
      return `${sign}${mag}${vecTex(vecs[i])}`;
    })
    .join(' ');
}

/** Frase sobre simplificar un radical √n. */
function simplifyText(n: number): string {
  if (isPerfectSquare(n)) return r`Como $${n}$ es un cuadrado perfecto, la raíz es un entero.`;
  if (fmt.sqrt(n) === rawRoot(n)) return r`El radicando $${n}$ no tiene factores cuadrados, así que el radical ya está simplificado.`;
  return r`Simplifica el radical sacando el mayor cuadrado perfecto que divide a $${n}$.`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: componentes a partir de dos puntos                             */
/* -------------------------------------------------------------------------- */

function componentesPuntos(rng: Rng, level: Level): Problem {
  const half = level === 3;
  let p: V2 = [1, 1];
  let q: V2 = [4, 5];
  for (let i = 0; i < 100; i++) {
    const lo = level === 1 ? 1 : -8;
    p = [rng.int(lo, 8), rng.int(lo, 8)];
    q = [rng.int(lo, 8), rng.int(lo, 8)];
    if (p[0] === q[0] || p[1] === q[1]) continue;
    if (level === 1 && (q[0] < p[0] || q[1] < p[1])) continue;
    break;
  }
  // En el nivel 3 las coordenadas se dividen entre 2: aparecen medios.
  const P = [Frac.of(p[0], half ? 2 : 1), Frac.of(p[1], half ? 2 : 1)];
  const Q = [Frac.of(q[0], half ? 2 : 1), Frac.of(q[1], half ? 2 : 1)];
  const d = [Q[0].sub(P[0]), Q[1].sub(P[1])];
  const Pt = fmt.point(P[0], P[1]);
  const Qt = fmt.point(Q[0], Q[1]);

  return {
    variant: 'componentes-puntos',
    statement: r`Halla las componentes del vector $\overrightarrow{PQ}$ que va del punto $P = ${Pt}$ al punto $Q = ${Qt}$. Escribe tu respuesta como $\langle a, b \rangle$.`,
    answer: ans.vector([d[0], d[1]]),
    seconds: half ? 70 : 40,
    hints: [
      r`Cada componente es «lo que llegas menos de dónde saliste»: coordenada de $Q$ menos coordenada de $P$.`,
      r`Resta las $x$ para la primera componente y las $y$ para la segunda; cuida los signos al restar un negativo.`,
    ],
    solution: [
      step(r`El vector va de $P$ (punto inicial) a $Q$ (punto final). Sus componentes son las coordenadas del punto final menos las del punto inicial.`, r`\overrightarrow{PQ} = \langle x_Q - x_P,\ y_Q - y_P \rangle`),
      step(
        r`Calcula el cambio horizontal.`,
        r`x_Q - x_P = ${fmt.num(Q[0])} - ${fmt.paren(P[0])} = ${fmt.num(d[0])}`,
        { prompt: r`¿Cuánto vale $x_Q - x_P$?`, answer: ans.frac(d[0]) },
      ),
      step(
        r`Calcula el cambio vertical.`,
        r`y_Q - y_P = ${fmt.num(Q[1])} - ${fmt.paren(P[1])} = ${fmt.num(d[1])}`,
        { prompt: r`¿Cuánto vale $y_Q - y_P$?`, answer: ans.frac(d[1]) },
      ),
      step(r`Junta las dos componentes.`, r`\overrightarrow{PQ} = ${fmt.vec(d[0], d[1])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: componentes leídas de la gráfica                               */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  let p: V2 = [-2, -1];
  let v: V2 = [3, 2];
  for (let i = 0; i < 200; i++) {
    const lim = level === 1 ? 4 : 5;
    v = level === 1 ? [rng.int(1, lim), rng.int(1, lim)] : nzVector(rng, -lim, lim);
    p = [rng.int(-4, 4), rng.int(-4, 4)];
    const q = vadd(p, v);
    if (Math.abs(q[0]) > 7 || Math.abs(q[1]) > 7) continue;
    break;
  }
  const q = vadd(p, v);
  const showLabels = level === 1;

  return {
    variant: 'desde-grafica',
    statement: r`La figura muestra el vector $\vec{v}$: su cola es el punto rojo y su punta es la flecha. ¿Cuáles son sus componentes? Escribe tu respuesta como $\langle a, b \rangle$.`,
    figure: graph({
      x: [-8, 8],
      y: [-8, 8],
      equalAspect: true,
      segments: [{ from: p, to: q, arrow: true, color: 'azul', label: r`\vec{v}` }],
      points: [
        { x: p[0], y: p[1], color: 'rojo', label: showLabels ? ptTex(p) : undefined },
        ...(showLabels ? [{ x: q[0], y: q[1], color: 'azul' as const, label: ptTex(q) }] : []),
      ],
      alt: `Un vector azul en el plano cartesiano, con su cola en un punto rojo y su punta marcada con una flecha.`,
    }),
    answer: ans.vector(v),
    seconds: 45,
    hints: [
      r`Cuenta cuántos cuadros avanza el vector hacia la derecha (si va hacia la izquierda, el número es negativo): es la primera componente.`,
      r`Luego cuenta cuántos cuadros sube (si baja, es negativo): es la segunda componente.`,
    ],
    solution: [
      step(
        showLabels
          ? r`Lee las coordenadas de la cola, $${ptTex(p)}$, y de la punta, $${ptTex(q)}$.`
          : r`Ubica la cola (el punto rojo) y la punta (la flecha) sobre la cuadrícula: la cola está en $${ptTex(p)}$ y la punta en $${ptTex(q)}$.`,
      ),
      step(
        r`Cambio horizontal: de la cola a la punta ${v[0] > 0 ? 'avanzas hacia la derecha' : 'retrocedes hacia la izquierda'} ${Math.abs(v[0])} ${Math.abs(v[0]) === 1 ? 'cuadro' : 'cuadros'}.`,
        r`a = ${q[0]} - ${fmt.paren(p[0])} = ${v[0]}`,
        { prompt: r`¿Cuál es la primera componente (cambio horizontal con signo)?`, answer: ans.num(v[0]) },
      ),
      step(
        r`Cambio vertical: ${v[1] > 0 ? 'subes' : 'bajas'} ${Math.abs(v[1])} ${Math.abs(v[1]) === 1 ? 'cuadro' : 'cuadros'}.`,
        r`b = ${q[1]} - ${fmt.paren(p[1])} = ${v[1]}`,
        { prompt: r`¿Cuál es la segunda componente (cambio vertical con signo)?`, answer: ans.num(v[1]) },
      ),
      step(r`El vector es $\vec{v} = ${vecTex(v)}$. Las componentes no dependen de dónde esté dibujado el vector, solo de cuánto avanza y cuánto sube.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: combinación lineal de vectores                                 */
/* -------------------------------------------------------------------------- */

const LETTERS = ['u', 'v', 'w'] as const;

function combinacion(rng: Rng, level: Level): Problem {
  const count = level === 3 ? 3 : 2;
  let vecs: V2[] = [];
  let scal: number[] = [];
  for (let attempt = 0; attempt < 100; attempt++) {
    vecs = [];
    scal = [];
    for (let i = 0; i < count; i++) {
      const lim = level === 1 ? 5 : 6;
      vecs.push([rng.int(-lim, lim), rng.int(-lim, lim)]);
      scal.push(level === 1 ? (i === 0 ? 1 : rng.pick([1, -1])) : rng.intNZ(-4, 4));
    }
    if (vecs.some((v) => v[0] === 0 && v[1] === 0)) continue;
    if (level >= 2 && scal.every((k) => Math.abs(k) === 1)) continue;
    const tot = vecs.reduce((acc, v, i) => vadd(acc, vscale(scal[i], v)), [0, 0] as V2);
    if (tot[0] === 0 && tot[1] === 0) continue;
    break;
  }

  const scaled = vecs.map((v, i) => vscale(scal[i], v));
  const total = scaled.reduce((acc, s) => vadd(acc, s), [0, 0] as V2);
  const needScale = scal.some((k) => Math.abs(k) !== 1);

  const exprTex = fmt.terms(scal.map((k, i) => [k, String.raw`\vec{${LETTERS[i]}}`] as [number, string]));
  const defs = vecs.map((v, i) => r`$\vec{${LETTERS[i]}} = ${vecTex(v)}$`);
  const defsText = count === 2 ? `${defs[0]} y ${defs[1]}` : `${defs[0]}, ${defs[1]} y ${defs[2]}`;
  // Sin escalares (nivel 1) se muestran las componentes originales con «+» o «−»; con escalares, los productos ya hechos.
  const compLine = (idx: 0 | 1): string =>
    needScale
      ? sumTex(scaled.map((s) => s[idx]))
      : vecs.map((v, i) => (i === 0 ? fmt.num(v[idx]) : `${scal[i] < 0 ? '-' : '+'} ${fmt.paren(v[idx])}`)).join(' ');
  const verb = needScale || scal.every((k) => k === 1) ? 'Suma' : 'Resta';
  const sumStep = step(
    r`${verb} los vectores componente con componente: las primeras componentes entre sí y las segundas entre sí.`,
    r`\langle ${compLine(0)},\ ${compLine(1)} \rangle`,
    { prompt: r`¿Cuánto vale la primera componente del resultado?`, answer: ans.num(total[0]) },
  );
  const finalStep = step(r`Efectúa las operaciones.`, r`${exprTex} = ${vecTex(total)}`);

  const solution = [];
  if (needScale) {
    // Lado izquierdo: «2⟨3, -1⟩ - 3⟨1, 2⟩»; lado derecho: los productos ya hechos, sumados.
    const left = lincomb(scal, vecs);
    const right = scaled.map((s, i) => `${i === 0 ? '' : '+ '}${vecTex(s)}`).join(' ');
    solution.push(
      step(
        r`Multiplica cada vector por su escalar: el escalar multiplica **las dos** componentes (un signo menos cambia el signo de ambas).`,
        r`${left} = ${right}`,
        { prompt: r`¿Cuánto vale $${fmt.coef(scal[0], String.raw`\vec{u}`)}$?`, answer: ans.vector(scaled[0]) },
      ),
    );
  }
  solution.push(sumStep, finalStep);

  return {
    variant: 'combinacion',
    statement: r`Dados ${defsText}, calcula $${exprTex}$. Escribe tu respuesta como $\langle a, b \rangle$.`,
    answer: ans.vector(total),
    seconds: level === 3 ? 90 : level === 2 ? 60 : 40,
    hints: [
      needScale
        ? r`Primero multiplica cada vector por su escalar (afecta a las dos componentes); después suma componente a componente.`
        : r`Suma o resta cada componente por separado: las primeras con las primeras y las segundas con las segundas.`,
      r`Un signo menos delante de un vector cambia el signo de sus dos componentes.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: magnitud                                                       */
/* -------------------------------------------------------------------------- */

function magnitud(rng: Rng, level: Level): Problem {
  // Nivel 1: terna pitagórica (magnitud entera). Nivel 2: mitad ternas, mitad radicales.
  // Nivel 3: magnitud de una combinación a·u + b·v (un paso más).
  if (level === 3) {
    let u: V2 = [1, 2];
    let v: V2 = [3, -1];
    let a = 2;
    let b = -1;
    let w: V2 = [0, 0];
    for (let i = 0; i < 100; i++) {
      u = [rng.int(-5, 5), rng.int(-5, 5)];
      v = [rng.int(-5, 5), rng.int(-5, 5)];
      a = rng.intNZ(-3, 3);
      b = rng.intNZ(-3, 3);
      w = vadd(vscale(a, u), vscale(b, v));
      if ((u[0] === 0 && u[1] === 0) || (v[0] === 0 && v[1] === 0)) continue;
      if (w[0] === 0 && w[1] === 0) continue;
      if (w[0] === 0 || w[1] === 0) continue;
      if (isPerfectSquare(vnorm2(w)) && rng.bool(0.5)) continue; // casi siempre radical
      break;
    }
    const n2 = vnorm2(w);
    const expr = fmt.terms([
      [a, String.raw`\vec{u}`],
      [b, String.raw`\vec{v}`],
    ]);
    return {
      variant: 'magnitud',
      statement: r`Sean $\vec{u} = ${vecTex(u)}$ y $\vec{v} = ${vecTex(v)}$. Calcula la magnitud del vector $${expr}$. Escribe el valor exacto, con el radical simplificado si no es entero.`,
      answer: sqrtAnswer(n2),
      oracle: { kind: 'value', expr: `sqrt((${w[0]})^2 + (${w[1]})^2)` },
      seconds: 100,
      hints: [
        r`Primero halla las componentes del vector $${expr}$ (multiplica por los escalares y suma); la magnitud viene después.`,
        r`Con las componentes $(a, b)$ del resultado, la magnitud es $\sqrt{a^{2} + b^{2}}$.`,
      ],
      solution: [
        step(
          r`Calcula las componentes del vector $\vec{w} = ${expr}$.`,
          r`\vec{w} = ${lincomb([a, b], [u, v])} = ${vecTex(w)}`,
          { prompt: r`Si $\vec{w} = ${expr}$, ¿cuál es la primera componente de $\vec{w}$?`, answer: ans.num(w[0]) },
        ),
        step(
          r`Aplica el teorema de Pitágoras a las componentes.`,
          r`\|\vec{w}\| = \sqrt{${fmt.paren(w[0])}^{2} + ${fmt.paren(w[1])}^{2}} = \sqrt{${w[0] ** 2} + ${w[1] ** 2}} = \sqrt{${n2}}`,
          { prompt: r`Si $\vec{w} = ${vecTex(w)} = \langle a, b \rangle$, ¿cuánto vale $a^{2} + b^{2}$?`, answer: ans.num(n2) },
        ),
        step(
          simplifyText(n2),
          r`\|\vec{w}\| = ${simplifyChain(n2)}`,
        ),
      ],
    };
  }

  const usePyth = level === 1 || rng.bool(0.4);
  let v: V2;
  let n2: number;
  if (usePyth) {
    const pv = pythVector(rng, level === 1 ? 15 : 30);
    v = pv.v;
    n2 = pv.m * pv.m;
  } else {
    v = [0, 0];
    n2 = 0;
    for (let i = 0; i < 100; i++) {
      v = nzVector(rng, -9, 9);
      n2 = vnorm2(v);
      if (!isPerfectSquare(n2)) break;
    }
  }
  const exactNote = isPerfectSquare(n2) ? '' : ' Escribe el valor exacto, con el radical simplificado.';
  return {
    variant: 'magnitud',
    statement: r`Calcula la magnitud del vector $\vec{v} = ${vecTex(v)}$.${exactNote}`,
    answer: sqrtAnswer(n2),
    oracle: { kind: 'value', expr: `sqrt((${v[0]})^2 + (${v[1]})^2)` },
    seconds: 40,
    hints: [
      r`La magnitud es la longitud de la flecha: es la hipotenusa de un triángulo rectángulo cuyos catetos miden $|a|$ y $|b|$.`,
      r`Eleva al cuadrado cada componente (el cuadrado de un negativo es positivo), suma y saca la raíz.`,
    ],
    solution: [
      step(
        r`Las componentes son los catetos de un triángulo rectángulo y la magnitud es la hipotenusa. Aplica el teorema de Pitágoras.`,
        r`\|\vec{v}\| = \sqrt{${fmt.paren(v[0])}^{2} + ${fmt.paren(v[1])}^{2}}`,
      ),
      step(
        r`Eleva al cuadrado y suma.`,
        r`\|\vec{v}\| = \sqrt{${v[0] ** 2} + ${v[1] ** 2}} = \sqrt{${n2}}`,
        { prompt: r`Si $\vec{v} = ${vecTex(v)} = \langle a, b \rangle$, ¿cuánto vale $a^{2} + b^{2}$?`, answer: ans.num(n2) },
      ),
      step(
        simplifyText(n2),
        r`\|\vec{v}\| = ${simplifyChain(n2)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/vectores-2d',

  lesson: {
    intro: r`Un **vector** describe un desplazamiento: tiene longitud (magnitud) y dirección, como una velocidad o una fuerza. En el plano se escribe con dos números, sus **componentes** $\langle a, b \rangle$: cuánto avanza en horizontal y cuánto en vertical. Con ellos se calcula su longitud con Pitágoras y se suman, restan y escalan operando componente por componente.`,

    visual: {
      text: r`Mira el vector \azul{azul}: va del punto $P$ al punto $Q$. Para describirlo basta ver el triángulo rectángulo que forma con sus componentes: el lado \naranja{horizontal} mide cuánto avanza y el lado \verde{vertical} cuánto sube.

$$\vec{v} = \langle \naranja{4}, \verde{3} \rangle, \qquad \|\vec{v}\| = \sqrt{\naranja{4}^{2} + \verde{3}^{2}} = \azul{5}$$

En la segunda figura, el vector \naranja{naranja} empieza donde termina el \azul{azul}: la suma es la flecha \morado{morada}, que va de la cola del primero a la punta del segundo. En la tercera, $2\vec{v}$ es el mismo vector estirado al doble y $-\vec{v}$ es el mismo vector dado la vuelta.`,
      figures: [
        {
          figure: graph({
            x: [-1, 7],
            y: [-1, 6],
            equalAspect: true,
            segments: [
              { from: [1, 1], to: [5, 4], arrow: true, color: 'azul', label: r`\vec{v}` },
              { from: [1, 1], to: [5, 1], dashed: true, color: 'naranja', label: r`4` },
              { from: [5, 1], to: [5, 4], dashed: true, color: 'verde', label: r`3` },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`P(1, 1)` },
              { x: 5, y: 4, color: 'rojo', label: r`Q(5, 4)` },
            ],
            alt: `Un vector azul va del punto uno coma uno al punto cinco coma cuatro. Debajo de él, un segmento naranja horizontal de longitud cuatro y un segmento verde vertical de longitud tres forman un triángulo rectángulo con el vector como hipotenusa.`,
          }),
          caption: r`De $P$ a $Q$ avanzas \naranja{4} y subes \verde{3}: $\vec{v} = \langle 4, 3 \rangle$, y su longitud es $\sqrt{16 + 9} = \azul{5}$.`,
        },
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [3, 1], arrow: true, color: 'azul', label: r`\vec{u}` },
              { from: [3, 1], to: [4, 3], arrow: true, color: 'naranja', label: r`\vec{v}` },
              { from: [0, 0], to: [4, 3], arrow: true, color: 'morado', label: r`\vec{u}+\vec{v}` },
            ],
            points: [{ x: 4, y: 3, color: 'morado', label: r`(4, 3)` }],
            alt: `El vector azul u va de cero coma cero a tres coma uno. El vector naranja v empieza en la punta de u y llega a cuatro coma tres. El vector morado, la suma, va directo del origen a cuatro coma tres.`,
          }),
          caption: r`$\vec{u} = \langle 3, 1 \rangle$ y $\vec{v} = \langle 1, 2 \rangle$: la suma es $\langle 3 + 1,\ 1 + 2 \rangle = \morado{\langle 4, 3 \rangle}$.`,
        },
        {
          figure: graph({
            x: [-1, 6],
            y: [-2, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [2, 1], arrow: true, color: 'azul', label: r`\vec{v}` },
              { from: [0, 2], to: [4, 4], arrow: true, color: 'naranja', label: r`2\vec{v}` },
              { from: [4, 0], to: [2, -1], arrow: true, color: 'rojo', label: r`-\vec{v}` },
            ],
            alt: `Tres flechas: el vector azul v con componentes dos y uno; el vector naranja, del doble de largo y en la misma dirección; y el vector rojo, de igual largo que v pero apuntando al lado contrario.`,
          }),
          caption: r`$\vec{v} = \langle 2, 1 \rangle$, $\naranja{2\vec{v} = \langle 4, 2 \rangle}$ y $\rojo{-\vec{v} = \langle -2, -1 \rangle}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un vector como una instrucción para moverte: camina cuatro pasos hacia la derecha y tres hacia arriba. Esos dos números, cuatro y tres, son las componentes del vector. ' +
        'Si quieres saber cuánto te desplazaste en línea recta, imagina el triángulo rectángulo que dibujaste: la longitud del vector es la hipotenusa. Cuatro al cuadrado más tres al cuadrado es veinticinco, y la raíz de veinticinco es cinco. ' +
        'Para sumar dos vectores sumas las instrucciones: los pasos horizontales con los horizontales y los verticales con los verticales. Para restar, haces lo mismo pero restando. ' +
        'Si multiplicas un vector por un número, estiras o encoges las dos componentes por igual; y si el número es negativo, además das la vuelta y vas en sentido contrario. ' +
        'Para hallar el vector que va de un punto a otro, recuerda: llegada menos salida.',
      mnemonic: 'Llegada menos salida: punto final menos punto inicial.',
      selfTalk: 'Explica con tus palabras cómo se halla el vector que va de un punto a otro, y por qué la magnitud sale de una raíz cuadrada.',
    },

    reading: {
      text: r`**Definición.** Un vector en el plano es un par ordenado de números $\vec{v} = \langle a, b \rangle$, donde $a$ es la componente horizontal y $b$ la vertical. Dos vectores son iguales si tienen las mismas componentes, sin importar dónde estén dibujados. El vector que va del punto $P(x_1, y_1)$ al punto $Q(x_2, y_2)$ es

$$\overrightarrow{PQ} = \langle x_2 - x_1,\ y_2 - y_1 \rangle .$$

**Magnitud.** La magnitud (o longitud) de $\vec{v} = \langle a, b \rangle$ es $\|\vec{v}\| = \sqrt{a^{2} + b^{2}}$.

**Operaciones.** Para $\vec{u} = \langle a, b \rangle$, $\vec{v} = \langle c, d \rangle$ y un escalar $k \in \R$:

1. Suma: $\vec{u} + \vec{v} = \langle a + c,\ b + d \rangle$.
2. Resta: $\vec{u} - \vec{v} = \langle a - c,\ b - d \rangle$.
3. Producto por un escalar: $k\vec{u} = \langle ka,\ kb \rangle$.

**Notas.**

- $\|k\vec{u}\| = |k|\,\|\vec{u}\|$: el escalar cambia la longitud en un factor $|k|$; si $k < 0$ también invierte el sentido.
- El vector cero $\vec{0} = \langle 0, 0 \rangle$ es el único con magnitud $0$.
- Las operaciones se hacen componente por componente; la magnitud de una suma, en general, **no** es la suma de las magnitudes.`,
      terms: [
        { term: 'Componentes', def: r`Los dos números $\langle a, b \rangle$ que dicen cuánto avanza el vector en horizontal y en vertical.` },
        { term: 'Magnitud', def: r`Longitud del vector: $\|\vec{v}\| = \sqrt{a^{2} + b^{2}}$.` },
        { term: 'Escalar', def: r`Un número real que multiplica a un vector y cambia su longitud (y su sentido si es negativo).` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$ para construir el vector $\vec{v} = \langle a, b \rangle$ y mira cómo cambia su magnitud. Antes de mover, **predice**: 1) ¿qué valores de $a$ y $b$ dan un vector de magnitud $5$? (¡hay varias respuestas!); 2) con $k = 2$, ¿cuánto vale la magnitud de $k\vec{v}$ comparada con la de $\vec{v}$?; 3) pon $k = -1$: ¿qué le pasa a la flecha roja? Anota qué descubriste.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -5, max: 5, step: 1, value: 3 },
          { name: 'b', label: 'b', min: -5, max: 5, step: 1, value: 2 },
          { name: 'k', label: 'k', min: -2, max: 2, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-10, 10],
          y: [-10, 10],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: ['a', 'b'], arrow: true, color: 'azul' },
            { from: [0, 0], to: ['k*a', 'k*b'], arrow: true, color: 'rojo' },
            { from: [0, 0], to: ['a', 0], dashed: true, color: 'naranja' },
            { from: ['a', 0], to: ['a', 'b'], dashed: true, color: 'verde' },
          ],
          alt: `Una flecha azul desde el origen con componentes a y b, sus componentes en segmentos punteados naranja y verde, y una flecha roja que es la flecha azul multiplicada por k.`,
        }),
        readouts: [
          { label: r`Magnitud de $\vec{v}$`, expr: 'sqrt(a^2 + b^2)', decimals: 2 },
          { label: r`Magnitud de $k\vec{v}$`, expr: 'sqrt((k*a)^2 + (k*b)^2)', decimals: 2 },
          { label: r`Componentes de $k\vec{v}$: primera`, expr: 'k*a', decimals: 1 },
          { label: r`Componentes de $k\vec{v}$: segunda`, expr: 'k*b', decimals: 1 },
        ],
        prompt: r`La flecha \azul{azul} es $\vec{v}$ y la \rojo{roja} es $k\vec{v}$. Prueba $k = 2$, $k = 0.5$ y $k = -1$ y compara las magnitudes.`,
      },
    },

    formulas: [
      r`\overrightarrow{PQ} = \langle x_2 - x_1,\ y_2 - y_1 \rangle`,
      r`\|\langle a, b \rangle\| = \sqrt{a^{2} + b^{2}}`,
      r`\langle a, b \rangle + \langle c, d \rangle = \langle a + c,\ b + d \rangle`,
      r`k\langle a, b \rangle = \langle ka,\ kb \rangle`,
      r`\|k\vec{v}\| = |k|\,\|\vec{v}\|`,
    ],

    mistakes: [
      {
        wrong: r`Con $P(1, 2)$ y $Q(4, 6)$: $\overrightarrow{PQ} = \langle 1 - 4,\ 2 - 6 \rangle = \langle -3, -4 \rangle$`,
        right: r`$\overrightarrow{PQ} = \langle 4 - 1,\ 6 - 2 \rangle = \langle 3, 4 \rangle$`,
        why: r`Se restó «salida menos llegada» y salió el vector opuesto. Siempre es **punto final menos punto inicial**.`,
      },
      {
        wrong: r`$\|\langle 3, 4 \rangle\| = 3 + 4 = 7$`,
        right: r`$\|\langle 3, 4 \rangle\| = \sqrt{3^{2} + 4^{2}} = 5$`,
        why: r`La longitud no es la suma de las componentes: son los catetos de un triángulo rectángulo y la longitud es la hipotenusa, así que se usa Pitágoras.`,
      },
      {
        wrong: r`$2\langle 3, -1 \rangle = \langle 6, -1 \rangle$`,
        right: r`$2\langle 3, -1 \rangle = \langle 6, -2 \rangle$`,
        why: r`El escalar multiplica **las dos** componentes, no solo la primera. Escribe el producto de cada componente antes de seguir.`,
      },
    ],

    realWorld: r`Los vectores describen desplazamientos, velocidades y fuerzas: desde la trayectoria de un dron o un avión hasta las fuerzas que sostienen un puente. Los videojuegos mueven cada personaje sumando vectores en cada fotograma.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'combinacion':
        return combinacion(rng, level);
      case 'magnitud':
        return magnitud(rng, level);
      default:
        return componentesPuntos(rng, level);
    }
  },
});
