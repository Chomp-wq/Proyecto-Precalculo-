/**
 * Desplazamientos verticales y horizontales: y = f(x − h) + k.
 * Escribir la ecuación, leer el desplazamiento, seguir un punto y leer la gráfica.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';
import {
  BASES,
  BASE_NAME,
  curve,
  dirH,
  dirV,
  fDef,
  fnAt,
  fr,
  linDisp,
  polyFn,
  rawCurve,
  sampleDomain,
  shiftLin,
  type Fn,
} from './_transformaciones-a';

const VARIANTS = ['escribir-ecuacion', 'leer-desplazamiento', 'punto-imagen', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/** Respuesta numérica entera o fraccionaria. */
const numAns = (v: Frac): SimpleAnswer => (v.isInt() ? ans.num(v.toNumber()) : ans.frac(v));

/** `x - 3`, `x + 2` o `x`, en LaTeX. */
const shTex = (h: Frac): string => linDisp(shiftLin(h)).tex;

/** `f(x - 3) + 2` (sin el nombre de la función izquierda). */
function genericG(h: Frac, k: Frac): string {
  return `f(${shTex(h)})${k.isZero() ? '' : ` ${fmt.signed(k)}`}`;
}

/** Desplazamientos según el nivel: 1 = uno solo; 2 y 3 = los dos (en el 3, uno puede ser un medio impar). */
function pickShifts(rng: Rng, level: Level, halves: boolean): { h: Frac; k: Frac } {
  if (level === 1) {
    const v = fr(rng.intNZ(-5, 5));
    return rng.bool() ? { h: v, k: fr(0) } : { h: fr(0), k: v };
  }
  let h = fr(rng.intNZ(-5, 5));
  let k = fr(rng.intNZ(-5, 5));
  if (halves && level === 3) {
    const half = Frac.of(rng.pick([-5, -3, -1, 1, 3, 5]), 2);
    if (rng.bool()) h = half;
    else k = half;
  }
  return { h, k };
}

function pickBase(rng: Rng, level: Level): { id: string; fn: Fn } {
  const ids = level === 1 ? ['sq', 'abs', 'sqrt', 'cube'] : ['sq', 'abs', 'sqrt', 'cube', 'inv'];
  const id = rng.pick(ids);
  return { id, fn: BASES[id] };
}

/** Qué punto de la gráfica base se mueve (para los pasos de lectura de gráficas). */
const KEY_NAME: Record<string, string> = {
  sq: 'el vértice',
  abs: 'el vértice',
  sqrt: 'el punto donde empieza la curva',
  cube: 'el punto central (de inflexión)',
  inv: 'el punto donde se cruzan las asíntotas',
};

/* -------------------------------------------------------------------------- */
/*  Variante 1: escribir la ecuación                                           */
/* -------------------------------------------------------------------------- */

function escribirEcuacion(rng: Rng, level: Level): Problem {
  let fn: Fn;
  let h: Frac;
  let k: Frac;
  if (level === 3 && rng.bool(0.5)) {
    // f dado como polinomio: hay que sustituir x por (x − h) en todas partes.
    const a = rng.pick([1, 1, 2, -1]);
    const b = rng.intNZ(-4, 4);
    fn = polyFn(Poly.of(a, b, 0));
    h = fr(rng.intNZ(-4, 4));
    k = fr(rng.intNZ(-4, 4));
  } else {
    fn = pickBase(rng, level).fn;
    ({ h, k } = pickShifts(rng, level, true));
  }
  const L = shiftLin(h);
  const g = curve(fn, 1, L, k);
  const moves = [!h.isZero() ? dirH(h) : '', !k.isZero() ? dirV(k) : ''].filter(Boolean).join(' y ');

  const hints: string[] = [];
  if (!h.isZero()) {
    hints.push(r`Moverse a la ${h.sign() > 0 ? 'derecha' : 'izquierda'} se logra con $x - h$ dentro de $f$ (con $h$ positivo si es a la derecha y negativo si es a la izquierda): el signo que escribes es el contrario del sentido del movimiento.`);
  }
  if (!k.isZero()) hints.push(r`Un desplazamiento vertical se suma fuera de $f$: hacia arriba es $+k$ y hacia abajo es $-k$.`);

  const steps = [
    step(
      r`Escribe los desplazamientos con signo: $h$ es positivo si la gráfica va a la derecha y $k$ es positivo si va hacia arriba. Aquí $h = ${fmt.num(h)}$ y $k = ${fmt.num(k)}$.`,
      r`g(x) = f(x - h) + k`,
      h.isZero()
        ? { prompt: r`¿Cuánto vale $k$ (positivo si sube)?`, answer: numAns(k) }
        : { prompt: r`¿Cuánto vale $h$ (positivo si la gráfica va a la derecha)?`, answer: numAns(h) },
    ),
    step(
      r`Sustituye $h$ y $k$: dentro de $f$ va $x - h$ y fuera se suma $k$.`,
      r`g(x) = ${genericG(h, k)}`,
    ),
    step(r`Escribe $f$ con ese argumento (cambia cada $x$ de $f$ por $${shTex(h)}$).`, r`g(x) = ${g.tex}`),
  ];

  return {
    variant: 'escribir-ecuacion',
    statement: r`Desplaza la gráfica de $${fDef(fn)}$ ${moves}. El resultado es la gráfica de $g$. Escribe $g(x)$.`,
    answer: ans.expr(g.ex, { domain: sampleDomain(fn, L) }),
    answerLatex: g.tex,
    oracle: { kind: 'equiv', expr: rawCurve(fn, 1, L, k) },
    seconds: level === 1 ? 40 : level === 2 ? 60 : 90,
    hints,
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: leer el desplazamiento de una ecuación                         */
/* -------------------------------------------------------------------------- */

function leerDesplazamiento(rng: Rng, level: Level): Problem {
  const { fn } = pickBase(rng, level);
  const { h, k } = pickShifts(rng, level, true);
  const L = shiftLin(h);
  const g = curve(fn, 1, L, k);
  // En el nivel 3 la constante se escribe primero (k + f(x − h)): cuesta más ver qué va dentro y qué fuera.
  const constFirst = level === 3 && !k.isZero() && rng.bool(0.6);
  const gTex = constFirst ? `${fmt.num(k)} + ${fnAt(fn, L).tex}` : g.tex;

  const hText = h.isZero()
    ? r`Dentro de $f$ aparece solo $x$: no hay desplazamiento horizontal, $h = 0$.`
    : r`Dentro de $f$ aparece $${shTex(h)}$. Como $${shTex(h)} = x - ${fmt.paren(h)}$, resulta $h = ${fmt.num(h)}$: ${h.sign() > 0 ? 'va a la derecha' : 'va a la izquierda'}.`;
  const kText = k.isZero()
    ? r`Fuera de $f$ no se suma nada: $k = 0$.`
    : r`Fuera de $f$ se suma $${fmt.num(k)}$, así que $k = ${fmt.num(k)}$: ${k.sign() > 0 ? 'sube' : 'baja'}.`;

  return {
    variant: 'leer-desplazamiento',
    statement: r`La gráfica de $g(x) = ${gTex}$ es la de $${fDef(fn)}$ desplazada. ¿Cuántas unidades se desplaza? Escribe el desplazamiento horizontal (positivo si es hacia la derecha, negativo si es hacia la izquierda) y el vertical (positivo si es hacia arriba, negativo si es hacia abajo). Usa enteros o fracciones simplificadas.`,
    answer: ans.multi([
      [r`Horizontal ($h$)`, numAns(h)],
      [r`Vertical ($k$)`, numAns(k)],
    ]),
    answerLatex: r`h = ${fmt.num(h)},\ k = ${fmt.num(k)}`,
    seconds: level === 1 ? 35 : 55,
    hints: [
      r`Compara con $g(x) = f(x - h) + k$. Lo que está dentro de $f$ es $x - h$; lo que se suma fuera es $k$.`,
      r`Cuidado: dentro, el signo es el contrario del movimiento. Si ves $x + 3$, piensa $x - (-3)$.`,
    ],
    solution: [
      step(r`Recuerda la forma general: $g(x) = f(x - h) + k$, con $h$ el desplazamiento horizontal y $k$ el vertical.`, r`g(x) = f(x - h) + k`),
      step(r`Mira lo que está **dentro** de $f$ para hallar $h$. ${hText}`, undefined, { prompt: r`¿Cuánto vale $h$?`, answer: numAns(h) }),
      step(r`Mira lo que se suma **fuera** de $f$ para hallar $k$. ${kText}`),
      step(
        r`Conclusión: la gráfica se desplaza ${[!h.isZero() ? dirH(h) : '', !k.isZero() ? dirV(k) : ''].filter(Boolean).join(' y ')}.`,
        r`h = ${fmt.num(h)}, \qquad k = ${fmt.num(k)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: seguir un punto                                                */
/* -------------------------------------------------------------------------- */

function puntoImagen(rng: Rng, level: Level): Problem {
  const { h, k } = pickShifts(rng, level === 1 ? 1 : 2, false);
  const p = rng.int(-5, 5);
  const q = rng.int(-5, 5);
  const g = genericG(h, k);
  const reverse = level === 3;

  if (!reverse) {
    const nx = p + h.toNumber();
    const ny = q + k.toNumber();
    return {
      variant: 'punto-imagen',
      statement: r`El punto $P${fmt.point(p, q)}$ está en la gráfica de $f$. La gráfica de $g(x) = ${g}$ se obtiene al desplazar la de $f$. ¿Cuáles son las coordenadas del punto de $g$ al que se mueve $P$?`,
      answer: ans.tuple([nx, ny]),
      answerLatex: fmt.point(nx, ny),
      seconds: 40,
      hints: [
        r`Todos los puntos se mueven igual. Primero decide hacia dónde va la gráfica: ${[!h.isZero() ? dirH(h) : '', !k.isZero() ? dirV(k) : ''].filter(Boolean).join(' y ')}.`,
        r`Si se mueve a la derecha o hacia arriba, la coordenada correspondiente aumenta; si se mueve a la izquierda o hacia abajo, disminuye.`,
      ],
      solution: [
        step(
          r`En $g(x) = ${g}$ se tiene $h = ${fmt.num(h)}$ y $k = ${fmt.num(k)}$: la gráfica se mueve ${[!h.isZero() ? dirH(h) : '', !k.isZero() ? dirV(k) : ''].filter(Boolean).join(' y ')}. Así, a $x$ se le suma $h$ y a $y$ se le suma $k$.`,
          r`(a, b) \longrightarrow (a + h,\ b + k)`,
          { prompt: r`¿Cuál es la coordenada $x$ del nuevo punto?`, answer: ans.num(nx) },
        ),
        step(
          r`Aplica los desplazamientos a $P${fmt.point(p, q)}$.`,
          r`(${p} ${fmt.signed(h)},\ ${q} ${fmt.signed(k)}) = ${fmt.point(nx, ny)}`,
        ),
      ],
    };
  }

  // Nivel 3: sentido inverso. Se conoce un punto de g y se pide el punto de f.
  const ox = p - h.toNumber();
  const oy = q - k.toNumber();
  return {
    variant: 'punto-imagen',
    statement: r`El punto $Q${fmt.point(p, q)}$ está en la gráfica de $g(x) = ${g}$. ¿Qué punto de la gráfica de $f$ se movió hasta $Q$?`,
    answer: ans.tuple([ox, oy]),
    answerLatex: fmt.point(ox, oy),
    seconds: 70,
    hints: [
      r`Deshaz el movimiento: la gráfica de $f$ se desplazó $h = ${fmt.num(h)}$ en horizontal y $k = ${fmt.num(k)}$ en vertical, así que debes regresar en sentido contrario.`,
      r`Resta $h$ a la coordenada $x$ y resta $k$ a la coordenada $y$ de $Q$.`,
    ],
    solution: [
      step(
        r`En $g(x) = ${g}$ se tiene $h = ${fmt.num(h)}$ y $k = ${fmt.num(k)}$. Un punto $(a, b)$ de $f$ llega a $(a + h,\ b + k)$ en $g$, así que para regresar se resta.`,
        r`(a, b) = (u - h,\ v - k)`,
        { prompt: r`¿Cuál es la coordenada $x$ del punto de $f$?`, answer: ans.num(ox) },
      ),
      step(
        r`Resta los desplazamientos a $Q${fmt.point(p, q)}$.`,
        r`(${p} - ${fmt.paren(h)},\ ${q} - ${fmt.paren(k)}) = ${fmt.point(ox, oy)}`,
      ),
      step(r`Comprueba: al desplazar $${fmt.point(ox, oy)}$ por $h$ y $k$ se obtiene de nuevo $${fmt.point(p, q)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer el desplazamiento en la gráfica                           */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const { id, fn } = pickBase(rng, level);
  const { h, k } = pickShifts(rng, level, false);
  const hn = h.toNumber();
  const kn = k.toNumber();
  const L = shiftLin(h);
  const g = curve(fn, 1, L, k);
  const x0 = hn;
  const figure = graph({
    x: [-8, 8],
    y: [-8, 8],
    equalAspect: true,
    fns: [
      { expr: fn.plain.ex, color: 'gris', dashed: true, label: r`f` },
      { expr: g.ex, color: 'rojo', label: r`g` },
    ],
    points: [{ x: x0, y: kn, color: 'rojo' }],
    vlines: id === 'inv' ? [{ at: hn, color: 'morado', dashed: true }] : undefined,
    hlines: id === 'inv' ? [{ at: kn, color: 'morado', dashed: true }] : undefined,
    alt: `Plano cartesiano. Una curva gris punteada es la gráfica de f, ${BASE_NAME[id]}, y una curva roja es la misma gráfica desplazada; un punto rojo marca ${KEY_NAME[id]} de la curva roja.`,
  });
  const key = KEY_NAME[id];
  return {
    variant: 'desde-grafica',
    statement: r`La curva punteada es la gráfica de $${fDef(fn)}$ y la curva roja es la gráfica de $g$, que es la de $f$ desplazada. Escribe $g(x)$.`,
    figure,
    answer: ans.expr(g.ex, { domain: sampleDomain(fn, L) }),
    answerLatex: g.tex,
    oracle: { kind: 'equiv', expr: rawCurve(fn, 1, L, k) },
    seconds: 60,
    hints: [
      r`Fíjate en ${key} de la curva punteada, que está en $(0, 0)$, y en dónde queda en la curva roja.`,
      r`Si ese punto pasó de $(0, 0)$ a $(h, k)$, la ecuación es $g(x) = f(x - h) + k$.`,
    ],
    solution: [
      step(
        r`En $f$, ${key} está en $(0, 0)$. En la curva roja está en $${fmt.point(hn, kn)}$.`,
        r`(0, 0) \longrightarrow ${fmt.point(hn, kn)}`,
        { prompt: r`¿Qué coordenada $y$ tiene ese punto en la curva roja?`, answer: ans.num(kn) },
      ),
      step(
        r`El punto se movió ${[!h.isZero() ? dirH(h) : '', !k.isZero() ? dirV(k) : ''].filter(Boolean).join(' y ')}. Entonces $h = ${fmt.num(h)}$ y $k = ${fmt.num(k)}$.`,
        r`g(x) = f(x - h) + k = ${genericG(h, k)}`,
      ),
      step(r`Sustituye $f(x) = ${fn.plain.tex}$ con el nuevo argumento.`, r`g(x) = ${g.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/desplazamientos',

  lesson: {
    intro: r`Desplazar una gráfica es moverla sin deformarla: la misma curva, en otro lugar. Si sumas una constante **fuera** de la función, la curva sube o baja; si cambias $x$ por $x - h$ **dentro**, se mueve hacia los lados. Todo se resume en $y = f(x - h) + k$, y es la base de todas las transformaciones que vienen después.`,

    visual: {
      text: r`La curva \gris{punteada} es la gráfica original $f(x) = x^2$ y la curva \azul{azul} es la gráfica desplazada. Sigue el vértice: sale de $(0, 0)$, avanza hacia la derecha la flecha \naranja{naranja} y sube la flecha \verde{verde}. Esos dos movimientos se leen directamente en la fórmula:

$$g(x) = (x - \naranja{3})^{2} \; \verde{+\, 2}$$

El número \naranja{dentro} del paréntesis mueve la curva hacia los lados (y el signo se lee al revés: $x - 3$ lleva a la derecha) y el número \verde{fuera} la mueve hacia arriba o hacia abajo. En la segunda figura los signos son contrarios: $x + 2 = x - (-2)$ lleva a la izquierda y $-3$ baja la curva.`,
      figures: [
        {
          figure: graph({
            x: [-4, 8],
            y: [-2, 8],
            equalAspect: true,
            fns: [
              { expr: 'x^2', color: 'gris', dashed: true, label: r`f` },
              { expr: '(x - 3)^2 + 2', color: 'azul', label: r`g` },
            ],
            segments: [
              { from: [0, 0], to: [3, 0], color: 'naranja', arrow: true, label: r`3` },
              { from: [3, 0], to: [3, 2], color: 'verde', arrow: true, label: r`2` },
            ],
            points: [
              { x: 0, y: 0, color: 'gris', label: r`(0, 0)` },
              { x: 3, y: 2, color: 'rojo', label: r`(3, 2)` },
            ],
            alt: `Parábola gris punteada con vértice en el origen y parábola azul con vértice en tres coma dos. Una flecha naranja horizontal de longitud tres y una flecha verde vertical de longitud dos muestran el movimiento del vértice.`,
          }),
          caption: r`De $x^2$ a $(x - \naranja{3})^2 \verde{+ 2}$: el vértice se mueve \naranja{3 a la derecha} y \verde{2 hacia arriba}.`,
        },
        {
          figure: graph({
            x: [-8, 5],
            y: [-5, 5],
            equalAspect: true,
            fns: [
              { expr: 'abs(x)', color: 'gris', dashed: true, label: r`f` },
              { expr: 'abs(x + 2) - 3', color: 'azul', label: r`g` },
            ],
            segments: [
              { from: [0, 0], to: [-2, 0], color: 'naranja', arrow: true, label: r`2` },
              { from: [-2, 0], to: [-2, -3], color: 'verde', arrow: true, label: r`3` },
            ],
            points: [
              { x: 0, y: 0, color: 'gris', label: r`(0, 0)` },
              { x: -2, y: -3, color: 'rojo', label: r`(-2, -3)` },
            ],
            alt: `Gráfica gris punteada de valor absoluto con vértice en el origen y gráfica azul con vértice en menos dos coma menos tres. Una flecha naranja de dos unidades a la izquierda y una flecha verde de tres unidades hacia abajo unen los vértices.`,
          }),
          caption: r`De $|x|$ a $|x + 2| - 3$: el vértice se mueve \naranja{2 a la izquierda} y \verde{3 hacia abajo}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que la gráfica de una función es una calcomanía pegada en una hoja transparente. Si deslizas la hoja, la calcomanía no cambia de forma: solo cambia de lugar. Eso es un desplazamiento. ' +
        'Hay dos clases. El desplazamiento vertical es el natural: si le sumas un número a la función, cada punto sube esa cantidad; si le restas, baja. ' +
        'El horizontal es el que engaña, porque ocurre dentro del paréntesis y el signo parece al revés. Para mover la gráfica tres unidades a la derecha, escribes efe de equis menos tres. Para moverla dos a la izquierda, escribes efe de equis más dos. ' +
        '¿Por qué? Porque ahora cada punto necesita una equis más grande, justo tres unidades más, para dar el mismo resultado que antes. ' +
        'Entonces recuerda: lo que sumas afuera sube o baja la gráfica, y lo que restas adentro la manda a la derecha. Adentro, el signo es contrario al movimiento.',
      mnemonic: 'Afuera manda el signo; adentro, el contrario.',
      selfTalk: 'Explica con tus palabras por qué efe de equis menos tres mueve la gráfica a la derecha y no a la izquierda.',
    },

    reading: {
      text: r`**Definición.** Sean $f$ una función y $h, k$ números reales. La gráfica de
$$g(x) = f(x - h) + k$$
es la gráfica de $f$ desplazada $h$ unidades en horizontal y $k$ unidades en vertical. Un punto $(a, b)$ de la gráfica de $f$ se convierte en el punto $(a + h,\ b + k)$ de la gráfica de $g$.

**Procedimiento para escribir $g$ a partir de $f$.**

1. Decide el signo de $h$: positivo si el desplazamiento es hacia la derecha, negativo si es hacia la izquierda.
2. Decide el signo de $k$: positivo si es hacia arriba, negativo si es hacia abajo.
3. Reemplaza cada $x$ de $f(x)$ por $x - h$ y suma $k$ al resultado.

**Para leer el desplazamiento** de una ecuación, compara con $f(x - h) + k$: lo que aparece dentro como $x + 3$ es $x - (-3)$, de modo que $h = -3$.

**Notas.**

- Un desplazamiento no cambia la forma de la curva, solo su posición; por eso, los puntos característicos (vértice, punto de inicio, centro, asíntotas) se desplazan con ella.
- Los dos desplazamientos son independientes: el orden en que se aplican no importa.
- Si $f$ tiene dominio $D$, el dominio de $g$ es $D$ desplazado $h$ unidades, es decir, $\{x + h : x \in D\}$; el rango se desplaza $k$ unidades.`,
      terms: [
        { term: 'Desplazamiento horizontal', def: r`Cambio de $x$ por $x - h$ dentro de la función: mueve la gráfica $h$ unidades a la derecha (a la izquierda si $h < 0$).` },
        { term: 'Desplazamiento vertical', def: r`Suma de una constante $k$ fuera de la función: mueve la gráfica $k$ unidades hacia arriba (hacia abajo si $k < 0$).` },
        { term: 'Transformación rígida', def: r`Transformación que cambia la posición de la gráfica pero no su forma ni su tamaño.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa los deslizadores $h$ y $k$. **Predice** antes de mover: ¿hacia dónde irá el vértice si pones $h = 3$ y $k = 0$? Compruébalo. Luego logra estas metas: 1) el vértice en $(-2, 0)$; 2) el vértice en $(0, -3)$; 3) el vértice en $(4, 2)$. Anota qué valores de $h$ y $k$ usaste en cada una. ¿Qué signo tiene $h$ cuando la curva va a la izquierda, y qué número aparece dentro del paréntesis de la fórmula en ese caso?`,
      explore: {
        params: [
          { name: 'h', label: 'h', min: -4, max: 4, step: 1, value: 0 },
          { name: 'k', label: 'k', min: -3, max: 3, step: 1, value: 0 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-6, 10],
          equalAspect: true,
          fns: [
            { expr: 'x^2', color: 'gris', dashed: true, label: r`f` },
            { expr: '(x - h)^2 + k', color: 'azul', label: r`g` },
          ],
          segments: [
            { from: [0, 0], to: ['h', 0], color: 'naranja' },
            { from: ['h', 0], to: ['h', 'k'], color: 'verde' },
          ],
          points: [{ x: 'h', y: 'k', color: 'rojo' }],
          alt: `Parábola gris punteada con vértice en el origen y parábola azul con el mismo tamaño cuyo vértice está en el punto h coma k; un segmento naranja horizontal y uno verde vertical unen los vértices.`,
        }),
        readouts: [
          { label: r`Desplazamiento horizontal $h$`, expr: 'h', decimals: 0 },
          { label: r`Desplazamiento vertical $k$`, expr: 'k', decimals: 0 },
          { label: r`Valor de $g(0)$`, expr: '(0 - h)^2 + k', decimals: 0 },
        ],
        prompt: r`La curva azul es $g(x) = (x - h)^2 + k$. El segmento \naranja{naranja} es el desplazamiento horizontal y el \verde{verde} el vertical. ¿Qué pasa con el vértice cuando $h$ es negativo?`,
      },
    },

    formulas: [r`g(x) = f(x - h) + k`, r`(a, b) \in f \;\Longrightarrow\; (a + h,\ b + k) \in g`],

    mistakes: [
      {
        wrong: r`$f(x + 3)$ mueve la gráfica 3 unidades a la derecha.`,
        right: r`$f(x + 3)$ mueve la gráfica 3 unidades a la **izquierda**.`,
        why: r`Dentro de la función el signo es el contrario del movimiento: $x + 3 = x - (-3)$, así que $h = -3$. Piensa: ahora la entrada $x = -3$ produce lo que antes producía $x = 0$.`,
      },
      {
        wrong: r`$y = (x + 1)^2 - 4$ tiene vértice en $(1, 4)$.`,
        right: r`$y = (x + 1)^2 - 4$ tiene vértice en $(-1, -4)$.`,
        why: r`Para el vértice $(h, k)$ se lee $h$ al revés (de $x + 1 = x - (-1)$) y $k$ tal cual. Escribe siempre $x - h$ para no equivocarte con el signo.`,
      },
      {
        wrong: r`$y = f(x) - 2$ mueve la gráfica 2 unidades a la izquierda.`,
        right: r`$y = f(x) - 2$ mueve la gráfica 2 unidades hacia abajo.`,
        why: r`Lo que se resta **fuera** de $f$ afecta a $y$ (la altura), no a $x$. Solo lo que está dentro del paréntesis desplaza hacia los lados.`,
      },
    ],

    realWorld: r`Un objeto que se mueve sin girar ni deformarse (un personaje en un videojuego, una pieza en un plano) se describe con desplazamientos; también un costo fijo que se suma a una tarifa mueve su gráfica hacia arriba sin cambiar su forma.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'leer-desplazamiento':
        return leerDesplazamiento(rng, level);
      case 'punto-imagen':
        return puntoImagen(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return escribirEcuacion(rng, level);
    }
  },
});
