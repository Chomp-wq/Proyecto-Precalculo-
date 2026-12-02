/**
 * El círculo unitario: punto terminal P(t) de un número real t y número de referencia.
 */
import { defineTopic, r, ans, step, fmt, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  ROMAN,
  QUAD_SIGNS,
  rExpr,
  rTex,
  rAnswer,
  rSqrt,
  rNeg,
  sinCos,
  piTex,
  piEx,
  piWords,
  reduce2,
  quadrant,
  refNumber,
  unitCircle,
  QUAD_BOUNDS,
  reduceStep,
  refMath,
} from './_trig-funciones-a';

const VARIANTS = ['punto-terminal', 'numero-referencia', 'coordenada-faltante'] as const;
type Variant = (typeof VARIANTS)[number];

/** Todos los múltiplos de π/6 y de π/4 en (0, 2π), sin repetir. */
const SPECIAL: Frac[] = (() => {
  const seen = new Map<string, Frac>();
  for (let k = 1; k < 12; k++) {
    const f = Frac.of(k, 6);
    seen.set(f.toExpr(), f);
  }
  for (let k = 1; k < 8; k++) {
    const f = Frac.of(k, 4);
    seen.set(f.toExpr(), f);
  }
  return [...seen.values()].sort((a, b) => a.cmp(b));
})();

const onAxis = (t0: Frac): boolean => quadrant(t0) === 0;

/** Elige t según el nivel; `allowAxis` permite múltiplos de π/2. */
function pickT(rng: Rng, level: Level, allowAxis: boolean): Frac {
  const pool = SPECIAL.filter((t) => allowAxis || !onAxis(t));
  const t0 = rng.pick(level === 1 ? pool.filter((t) => t.cmp(Frac.ONE) <= 0) : pool);
  if (level < 3) return t0;
  const k = rng.pick([-2, -1, 1, 2]);
  return t0.add(Frac.of(2 * k));
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: punto terminal                                                  */
/* -------------------------------------------------------------------------- */

function puntoTerminal(rng: Rng, level: Level): Problem {
  const t = pickT(rng, level, level <= 2 ? rng.bool(0.25) : false);
  const t0 = reduce2(t);
  const q = quadrant(t0);
  const { sin, cos } = sinCos(t0);
  const pt = fmt.point(rTex(cos), rTex(sin));
  const reduced = !t.equals(t0);
  const solution = [];
  const circle = unitCircle({
    t: t0,
    legs: true,
    arc: true,
    ref: q !== 0,
    label: pt,
    alt: `Círculo unitario con el punto terminal del número ${piWords(t0)} marcado en rojo, con su arco desde el eje horizontal positivo.`,
  });

  if (reduced) solution.push(reduceStep(t, t0));

  if (q === 0) {
    const quarters = t0.mul(2).toNumber();
    solution.push(
      step(
        r`Cada cuarto de vuelta mide $\frac{\pi}{2}$. Como $t_0 = ${piTex(t0)}$ equivale a ${quarters} ${quarters === 1 ? 'cuarto' : 'cuartos'} de vuelta contra el reloj desde $(1, 0)$, el punto cae sobre un eje.`,
        r`t_0 = ${quarters}\cdot\frac{\pi}{2}`,
      ),
      step(
        r`Lee las coordenadas del punto sobre el eje: ahí una coordenada vale $0$ y la otra $\pm 1$.`,
        r`P(t) = ${pt}`,
        undefined,
        circle,
      ),
    );
  } else {
    const ref = refNumber(t0);
    const rs = sinCos(ref);
    const [sx, sy] = QUAD_SIGNS[q];
    solution.push(
      step(
        r`Ubica $t_0$: está en el cuadrante ${ROMAN[q - 1]} ($${QUAD_BOUNDS[q - 1]}$). Calcula su número de referencia, la distancia al eje $x$.`,
        refMath(t0, ref),
        { prompt: r`¿Cuánto vale el número de referencia $\bar t$?`, answer: ans.exact(piEx(ref)) },
      ),
      step(
        r`En el primer cuadrante conoces las coordenadas del punto de $\bar t = ${piTex(ref)}$: son $(\cos\bar t, \sen\bar t)$.`,
        r`\left(\cos ${piTex(ref)}, \sen ${piTex(ref)}\right) = ${fmt.point(rTex(rs.cos), rTex(rs.sin))}`,
      ),
      step(
        r`En el cuadrante ${ROMAN[q - 1]}, $x$ es ${sx > 0 ? 'positiva' : 'negativa'} y $y$ es ${sy > 0 ? 'positiva' : 'negativa'}. Conserva los valores absolutos y pon esos signos.`,
        r`P(t) = ${pt}`,
        undefined,
        circle,
      ),
    );
  }

  return {
    variant: 'punto-terminal',
    statement: r`Halla el punto terminal $P(t)$ sobre el círculo unitario para $t = ${piTex(t)}$. Escribe las coordenadas con valores exactos.`,
    answer: ans.tuple([rExpr(cos), rExpr(sin)]),
    answerLatex: pt,
    seconds: level === 1 ? 45 : level === 2 ? 70 : 100,
    hints: [
      reduced
        ? r`Si $t$ no está entre $0$ y $2\pi$, suma o resta vueltas completas ($2\pi$) hasta que lo esté: el punto terminal no cambia.`
        : r`Ubica $t$: cada cuarto de vuelta mide $\frac{\pi}{2}$. Eso te dice en qué cuadrante cae el punto.`,
      r`Con el número de referencia recuerdas las coordenadas del primer cuadrante; después solo ajusta los signos según el cuadrante.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: número de referencia                                            */
/* -------------------------------------------------------------------------- */

function numeroReferencia(rng: Rng, level: Level): Problem {
  let t = pickT(rng, level, false);
  // Evita el caso trivial (cuadrante I sin reducir): ahí t̄ = t.
  for (let i = 0; i < 30 && reduce2(t).equals(t) && quadrant(t) === 1; i++) t = pickT(rng, level, false);
  const t0 = reduce2(t);
  const q = quadrant(t0);
  const ref = refNumber(t0);
  const reduced = !t.equals(t0);
  const solution = [];
  if (reduced) solution.push(reduceStep(t, t0));
  solution.push(
    step(
      r`Ubica $t_0 = ${piTex(t0)}$ comparándolo con los múltiplos de $\frac{\pi}{2}$: cae en el cuadrante ${ROMAN[q - 1]}.`,
      QUAD_BOUNDS[q - 1],
    ),
    step(
      r`${
        [
          r`En el cuadrante I, $t_0$ ya es la distancia al eje $x$: $\bar t = t_0$.`,
          r`En el cuadrante II el eje $x$ más cercano está en $\pi$: $\bar t = \pi - t_0$.`,
          r`En el cuadrante III el eje $x$ más cercano está en $\pi$: $\bar t = t_0 - \pi$.`,
          r`En el cuadrante IV el eje $x$ más cercano está en $2\pi$: $\bar t = 2\pi - t_0$.`,
        ][q - 1]
      } Sustituye.`,
      refMath(t0, ref),
      undefined,
      unitCircle({
        t: t0,
        ref: true,
        arc: true,
        alt: `Círculo unitario con el punto del número ${piWords(t0)}; un arco morado muestra el número de referencia, la distancia hasta el eje horizontal.`,
      }),
    ),
  );
  return {
    variant: 'numero-referencia',
    statement: r`Halla el número de referencia $\bar t$ de $t = ${piTex(t)}$. Escríbelo como múltiplo de $\pi$.`,
    answer: ans.exact(piEx(ref)),
    oracle: { kind: 'value', expr: `asin(abs(sin(${piEx(t)})))`, at: {} },
    seconds: level === 3 ? 70 : 45,
    hints: [
      reduced
        ? r`Primero lleva $t$ al intervalo $[0, 2\pi)$ sumando o restando vueltas de $2\pi$.`
        : r`Decide en qué cuadrante cae $t$: los límites son $0$, $\frac{\pi}{2}$, $\pi$, $\frac{3\pi}{2}$ y $2\pi$.`,
      r`El número de referencia es la distancia más corta, medida sobre el círculo, entre el punto y el eje $x$: siempre está entre $0$ y $\frac{\pi}{2}$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: coordenada faltante                                             */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
];
const IRRATIONAL_KNOWN: [number, number][] = [
  [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [1, 6], [5, 6], [2, 7], [3, 7],
];

function coordenadaFaltante(rng: Rng, level: Level): Problem {
  // Valor absoluto conocido k = p/q (≠ valores especiales triviales) y cuadrante.
  let kAbs: Frac;
  if (level < 3) {
    const [a, b, c] = rng.pick(level === 1 ? TRIPLES.slice(0, 2) : TRIPLES);
    kAbs = rng.bool() ? Frac.of(a, c) : Frac.of(b, c);
  } else {
    const [p, q] = rng.pick(IRRATIONAL_KNOWN);
    kAbs = Frac.of(p, q);
  }
  const q = level === 1 ? rng.pick([1, 2] as const) : rng.pick([1, 2, 3, 4] as const);
  const [sx, sy] = QUAD_SIGNS[q];
  const knownIsX = rng.bool();
  const knownSign = knownIsX ? sx : sy;
  const unknownSign = knownIsX ? sy : sx;
  const known = kAbs.mul(knownSign);
  const missingAbs = rSqrt(Frac.ONE.sub(kAbs.mul(kAbs)));
  const missing = unknownSign < 0 ? rNeg(missingAbs) : missingAbs;
  const unk = knownIsX ? 'y' : 'x';
  const kTex = fmt.num(known);
  const pt = knownIsX ? r`\left(${kTex}, y\right)` : r`\left(x, ${kTex}\right)`;
  const sq = Frac.ONE.sub(kAbs.mul(kAbs));

  return {
    variant: 'coordenada-faltante',
    statement: r`El punto $P(t) = ${pt}$ está sobre el círculo unitario, en el cuadrante ${ROMAN[q - 1]}. Halla $${unk}$. Escribe el valor exacto.`,
    answer: rAnswer(missing),
    answerLatex: `${unk} = ${rTex(missing)}`,
    oracle: { kind: 'roots', lhs: `(${known.toExpr()})^2 + ${unk}^2`, rhs: '1', var: unk },
    seconds: level === 3 ? 90 : 60,
    hints: [
      r`Todo punto $(x, y)$ del círculo unitario cumple $x^2 + y^2 = 1$. Sustituye la coordenada que conoces.`,
      r`Al sacar la raíz cuadrada salen dos valores, $+$ y $-$. El cuadrante te dice cuál es el correcto.`,
    ],
    solution: [
      step(
        r`Un punto está en el círculo unitario si cumple $x^2 + y^2 = 1$. Sustituye la coordenada conocida.`,
        knownIsX ? r`\left(${kTex}\right)^2 + y^2 = 1` : r`x^2 + \left(${kTex}\right)^2 = 1`,
      ),
      step(
        r`Despeja $${unk}^2$: resta de $1$ el cuadrado de la coordenada conocida.`,
        r`${unk}^2 = 1 - ${fmt.num(kAbs.mul(kAbs))} = ${fmt.num(sq)}`,
        { prompt: r`¿Cuánto vale $${unk}^2$?`, answer: ans.frac(sq.n, sq.d) },
      ),
      step(
        r`Saca la raíz cuadrada: hay dos signos posibles.`,
        r`${unk} = \pm\sqrt{${fmt.num(sq)}} = \pm ${rTex(missingAbs)}`,
      ),
      step(
        r`En el cuadrante ${ROMAN[q - 1]}, $${unk}$ es ${unknownSign > 0 ? 'positiva' : 'negativa'}; elige ese signo.`,
        r`${unk} = ${rTex(missing)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-funciones/circulo-unitario',

  lesson: {
    intro: r`El **círculo unitario** es la circunferencia de radio $1$ con centro en el origen: $x^2 + y^2 = 1$. Si sales de $(1, 0)$ y recorres sobre ella una distancia $t$ (contra el reloj si $t > 0$, a favor si $t < 0$), llegas al **punto terminal** $P(t) = (x, y)$. El **número de referencia** $\bar t$ es la distancia más corta de ese punto al eje $x$, y te permite hallar $P(t)$ a partir de lo que ya sabes del primer cuadrante.`,

    visual: {
      text: r`En la primera figura, el arco \naranja{naranja} mide $t = \frac{\pi}{6}$ y termina en el punto rojo. Desde ese punto baja un segmento hasta el eje: su longitud horizontal es la coordenada $\azul{x}$ y su altura es la coordenada $\verde{y}$. Por eso

$$P(t) = (\azul{x}, \verde{y}) = (\azul{\cos t}, \verde{\sen t}).$$

En la segunda figura $t = \frac{5\pi}{6}$ cae en el segundo cuadrante. El arco \morado{morado} es el número de referencia $\bar t = \frac{\pi}{6}$: el punto es el reflejo del de $\frac{\pi}{6}$ respecto al eje $y$, así que las coordenadas son las mismas con el signo de $x$ cambiado. La tabla resume los signos y la fórmula de $\bar t$ en cada cuadrante.`,
      figures: [
        {
          figure: unitCircle({
            t: Frac.of(1, 6),
            legs: true,
            arc: true,
            label: r`\left(\frac{\sqrt{3}}{2}, \frac{1}{2}\right)`,
            alt: 'Círculo unitario. Un arco naranja va del eje horizontal positivo hasta el punto rojo en el primer cuadrante. Un segmento azul horizontal y uno verde vertical muestran sus coordenadas.',
          }),
          caption: r`Para $t = \frac{\pi}{6}$: $\azul{x = \frac{\sqrt{3}}{2}}$ y $\verde{y = \frac{1}{2}}$.`,
        },
        {
          figure: unitCircle({
            t: Frac.of(5, 6),
            legs: true,
            ref: true,
            label: r`\left(-\frac{\sqrt{3}}{2}, \frac{1}{2}\right)`,
            extra: [{ t: Frac.of(1, 6) }],
            alt: 'Círculo unitario con el punto rojo del número cinco sextos de pi en el segundo cuadrante, y su reflejo gris en el primer cuadrante. Un arco morado marca el número de referencia hasta el eje horizontal negativo.',
          }),
          caption: r`Para $t = \frac{5\pi}{6}$: $\bar t = \pi - \frac{5\pi}{6} = \frac{\pi}{6}$ (arco \morado{morado}). Mismas coordenadas, con $x$ negativa.`,
        },
        {
          figure: table({
            headers: [r`Cuadrante de $t_0$`, r`Signo de $\azul{x}$`, r`Signo de $\verde{y}$`, r`Número de referencia $\bar t$`],
            rows: [
              ['I', '+', '+', r`$t_0$`],
              ['II', '−', '+', r`$\pi - t_0$`],
              ['III', '−', '−', r`$t_0 - \pi$`],
              ['IV', '+', '−', r`$2\pi - t_0$`],
            ],
            alt: 'Tabla con los cuatro cuadrantes, el signo de x y de y en cada uno, y la fórmula del número de referencia.',
          }),
          caption: r`Aquí $t_0$ es el número ya reducido al intervalo $[0, 2\pi)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una pista circular de un metro de radio. Sales del punto de la derecha, justo sobre el eje horizontal. ' +
        'Si avanzas una distancia t contra las manecillas del reloj, o a favor si t es negativo, llegas a un punto de la pista. ' +
        'Ese punto es el punto terminal de t. Sus dos coordenadas tienen nombre: la horizontal es el coseno de t y la vertical es el seno de t. ' +
        'Una vuelta completa mide dos pi. Si te pasas de una vuelta, o diste vueltas hacia atrás, resta o suma vueltas completas hasta quedar entre cero y dos pi: llegas al mismo lugar. ' +
        'Luego busca el número de referencia, que es qué tan lejos queda el punto del eje horizontal. ' +
        'Con ese número recuerdas las coordenadas del primer cuadrante y solo cambias los signos. ' +
        'En el segundo cuadrante la coordenada horizontal es negativa; en el tercero son negativas las dos; en el cuarto es negativa la vertical.',
      mnemonic: 'Reduce, refiere y ajusta signos: vueltas fuera, referencia al primer cuadrante, signos por cuadrante.',
      selfTalk: '¿Por qué dos números t que se diferencian en una vuelta completa tienen el mismo punto terminal? Explícalo con tus palabras, y di cómo usas el número de referencia.',
    },

    reading: {
      text: r`**Definición.** El *círculo unitario* es el conjunto de puntos $(x, y)$ con $x^2 + y^2 = 1$. Para cada número real $t$, el *punto terminal* $P(t) = (x, y)$ es el punto al que se llega partiendo de $(1, 0)$ y recorriendo sobre el círculo un arco de longitud $|t|$: en sentido contrario al reloj si $t > 0$ y a favor si $t < 0$. Sus coordenadas definen $x = \cos t$ y $y = \sen t$.

Como la circunferencia mide $2\pi$, se cumple $P(t + 2\pi k) = P(t)$ para todo entero $k$.

El *número de referencia* $\bar t$ de $t$ es la distancia más corta, medida sobre el círculo, entre $P(t)$ y el eje $x$; siempre cumple $0 \leq \bar t \leq \frac{\pi}{2}$.

**Procedimiento.**

1. Reduce $t$: suma o resta múltiplos de $2\pi$ hasta obtener $t_0$ con $0 \leq t_0 < 2\pi$.
2. Determina el cuadrante de $t_0$ y calcula $\bar t$: $t_0$ en el cuadrante I, $\pi - t_0$ en el II, $t_0 - \pi$ en el III y $2\pi - t_0$ en el IV.
3. Escribe $P(\bar t)$, el punto del primer cuadrante.
4. Asigna los signos del cuadrante: I $(+, +)$, II $(-, +)$, III $(-, -)$, IV $(+, -)$.

**Notas.**

- Si $t_0$ es múltiplo de $\frac{\pi}{2}$ el punto cae sobre un eje: $P(0) = (1, 0)$, $P\left(\frac{\pi}{2}\right) = (0, 1)$, $P(\pi) = (-1, 0)$ y $P\left(\frac{3\pi}{2}\right) = (0, -1)$.
- Si conoces una coordenada, la otra sale de $x^2 + y^2 = 1$ con dos signos posibles; el cuadrante decide cuál.
- Para un número real $t$, la longitud del arco coincide con el ángulo en radianes.`,
      terms: [
        { term: 'Círculo unitario', def: r`Circunferencia de radio $1$ con centro en el origen, de ecuación $x^2 + y^2 = 1$.` },
        { term: 'Punto terminal', def: r`Punto $P(t)$ del círculo unitario al que se llega recorriendo un arco de longitud $|t|$ desde $(1, 0)$.` },
        { term: 'Número de referencia', def: r`Distancia más corta sobre el círculo entre $P(t)$ y el eje $x$; vale entre $0$ y $\frac{\pi}{2}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ (el número $t$) y observa el punto rojo sobre el círculo. **Predice** antes de cada cambio en qué cuadrante va a quedar. Luego: 1) pon $a$ cerca de $2.62$ (que es $\frac{5\pi}{6}$) y compara $x$ y $y$ con los valores de $a$ cerca de $0.52$ (que es $\frac{\pi}{6}$); 2) pon $a$ en un valor negativo y ve hacia dónde gira el punto; 3) busca dos valores de $a$ que den el mismo punto. ¿Qué tienen en común? Anota cómo cambia el número de referencia al pasar de un cuadrante al siguiente.`,
      explore: {
        params: [{ name: 'a', label: 't', min: -6.28, max: 6.28, step: 0.2618, value: 1.0472 }],
        graph: {
          type: 'graph',
          x: [-1.6, 1.6],
          y: [-1.6, 1.6],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - 1', color: 'gris' }],
          segments: [
            { from: [0, 0], to: ['cos(a)', 'sin(a)'], color: 'rojo' },
            { from: [0, 0], to: ['cos(a)', 0], color: 'azul' },
            { from: ['cos(a)', 0], to: ['cos(a)', 'sin(a)'], color: 'verde' },
          ],
          points: [{ x: 'cos(a)', y: 'sin(a)', color: 'rojo' }],
          alt: 'Círculo unitario con un punto rojo que se mueve según el deslizador; segmentos azul y verde muestran su coordenada horizontal y vertical.',
        },
        readouts: [
          { label: r`$\azul{x = \cos t}$`, expr: 'cos(a)', decimals: 3 },
          { label: r`$\verde{y = \sen t}$`, expr: 'sin(a)', decimals: 3 },
          { label: r`Número de referencia $\bar t$`, expr: 'asin(abs(sin(a)))', decimals: 3 },
        ],
        prompt: r`El segmento \azul{azul} es $x$ y el \verde{verde} es $y$. Fíjate en cómo cambian sus signos al cruzar cada eje.`,
      },
    },

    formulas: [
      r`x^2 + y^2 = 1`,
      r`P(t) = (\cos t, \sen t)`,
      r`P(t + 2\pi k) = P(t), \quad k \in \Z`,
      r`\bar t = t_0,\ \pi - t_0,\ t_0 - \pi,\ 2\pi - t_0 \quad \text{(cuadrantes I, II, III, IV)}`,
    ],

    mistakes: [
      {
        wrong: r`$P\left(\frac{5\pi}{6}\right) = \left(\frac{\sqrt{3}}{2}, \frac{1}{2}\right)$`,
        right: r`$P\left(\frac{5\pi}{6}\right) = \left(-\frac{\sqrt{3}}{2}, \frac{1}{2}\right)$`,
        why: r`Se usaron las coordenadas del número de referencia sin ajustar los signos. En el cuadrante II, $x$ es negativa: pregúntate siempre en qué cuadrante cae el punto.`,
      },
      {
        wrong: r`Para $t = \frac{2\pi}{3}$: $\bar t = \frac{2\pi}{3} - \pi = -\frac{\pi}{3}$`,
        right: r`$\bar t = \pi - \frac{2\pi}{3} = \frac{\pi}{3}$`,
        why: r`La fórmula depende del cuadrante. En el II el eje $x$ cercano es $\pi$ y se resta $t_0$ de $\pi$. Un número de referencia nunca es negativo: si te sale negativo, invertiste la resta.`,
      },
      {
        wrong: r`$\frac{13\pi}{6}$ es mayor que $2\pi$, así que no tiene punto terminal.`,
        right: r`$\frac{13\pi}{6} - 2\pi = \frac{\pi}{6}$: tiene el mismo punto terminal que $\frac{\pi}{6}$.`,
        why: r`Todo número real tiene punto terminal: el círculo se puede recorrer más de una vuelta. Resta (o suma) vueltas completas de $2\pi$ hasta caer entre $0$ y $2\pi$.`,
      },
    ],

    realWorld: r`La posición de un punto en una rueda de la fortuna, en una aspa de turbina o en un motor es un punto terminal: sus coordenadas son cosenos y senos del ángulo girado, y por eso describen cualquier movimiento circular o periódico, como el sonido y la corriente alterna.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'numero-referencia':
        return numeroReferencia(rng, level);
      case 'coordenada-faltante':
        return coordenadaFaltante(rng, level);
      default:
        return puntoTerminal(rng, level);
    }
  },
});
