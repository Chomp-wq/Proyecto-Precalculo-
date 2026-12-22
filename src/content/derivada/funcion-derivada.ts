/**
 * La derivada como función: f′(x) = lím_{h→0} [f(x + h) − f(x)]/h, hallada con la definición
 * para funciones polinomiales, racionales y con raíz (las reglas de derivación vienen después).
 */
import { defineTopic, r, ans, step, graph, table, fmt, ex, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  dAt, dEx, dSubstTex, fnEx, fnTex, pickPoint, polyFn, randPoly, randRat, randSqrt, safeDomain, stepsFunctionH, type Fn,
} from './_derivada-a';

const VARIANTS = ['polinomio', 'racional', 'raiz', 'derivada-y-valor'] as const;
type Variant = (typeof VARIANTS)[number];

function lead(rng: Rng, fx: string): string {
  return rng.pick([
    r`Usa la definición de la derivada para hallar $f'(x)$ si $f(x) = ${fx}$.`,
    r`Halla la función derivada $f'(x)$ de $f(x) = ${fx}$ con la definición como límite.`,
    r`Con la definición $f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}$, obtén $f'(x)$ para $f(x) = ${fx}$.`,
  ]);
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 a 3: hallar f′(x)                                               */
/* -------------------------------------------------------------------------- */

function polinomio(rng: Rng, level: Level): Problem {
  const p = randPoly(rng, level);
  const fn = polyFn(p);
  return {
    variant: 'polinomio',
    statement: lead(rng, p.toLatex('x')),
    answer: ans.expr(dEx(fn)),
    oracle: { kind: 'derivative', f: fnEx(fn) },
    seconds: level === 1 ? 110 : level === 2 ? 150 : 200,
    hints: [
      r`Desarrolla $f(x + h)$ sustituyendo $x$ por $x + h$ y resta $f(x)$: los términos que no llevan $h$ se cancelan.`,
      r`Saca $h$ como factor común, cancélalo con el denominador y solo después haz $h \to 0$.`,
    ],
    solution: stepsFunctionH(fn),
  };
}

function racional(rng: Rng, level: Level): Problem {
  const fn = randRat(rng, level);
  return {
    variant: 'racional',
    statement: lead(rng, fnTex(fn)),
    answer: ans.expr(dEx(fn), { domain: safeDomain(fn) }),
    oracle: { kind: 'derivative', f: fnEx(fn) },
    seconds: level === 1 ? 150 : 190,
    hints: [
      r`Escribe $f(x + h) - f(x)$ como una resta de fracciones y búscales denominador común.`,
      r`En el numerador se cancelan los términos sin $h$; el resto es un múltiplo de $h$ que se cancela con la división.`,
    ],
    solution: stepsFunctionH(fn),
  };
}

/** Intervalo del dominio de f′ para k√(ux + v): x > −v/u (u > 0) o x < −v/u (u < 0). */
function domainOfDerivative(fn: Fn): { latex: string; value: string } {
  if (fn.kind !== 'sqrt') throw new Error('domainOfDerivative: solo raíces');
  const edge = Frac.of(-fn.v, fn.u);
  return fn.u > 0
    ? { latex: fmt.interval(edge, 'inf'), value: ex.interval(edge, 'inf') }
    : { latex: fmt.interval('-inf', edge), value: ex.interval('-inf', edge) };
}

function raiz(rng: Rng, level: Level): Problem {
  const fn = randSqrt(rng, level);
  if (fn.kind !== 'sqrt') throw new Error('raiz');
  const withDomain = level === 3;
  const base = {
    variant: 'raiz',
    seconds: level === 1 ? 150 : 200,
    hints: [
      r`Al restar las raíces obtienes $\frac{0}{0}$ si haces $h = 0$: multiplica numerador y denominador por el conjugado.`,
      r`El numerador queda como diferencia de cuadrados (sin raíces); después se cancela $h$.`,
    ],
  };
  if (!withDomain) {
    return {
      ...base,
      statement: lead(rng, fnTex(fn)),
      answer: ans.expr(dEx(fn), { domain: safeDomain(fn) }),
      oracle: { kind: 'derivative', f: fnEx(fn) },
      solution: stepsFunctionH(fn),
    };
  }
  const dom = domainOfDerivative(fn);
  const steps = stepsFunctionH(fn);
  steps.push(
    step(
      r`Fíjate en el dominio: $f'(x)$ lleva la raíz en el denominador, así que exige que lo de adentro sea **positivo** (con $0$ también se anularía el denominador).`,
      r`${fmt.linear(fn.u, fn.v, 'x')} > 0 \ \Longrightarrow\ x ${fn.u > 0 ? '>' : '<'} ${fmt.num(Frac.of(-fn.v, fn.u))} \ \Longrightarrow\ ${dom.latex}`,
    ),
  );
  return {
    ...base,
    statement: lead(rng, fnTex(fn)).replace(/\.$/, '') + r`, y da el dominio de $f'$ en notación de intervalos.`,
    answer: ans.multi([
      [r`$f'(x) =$`, ans.expr(dEx(fn), { domain: safeDomain(fn) })],
      [r`Dominio de $f'$`, ans.interval(dom.value)],
    ]),
    oracle: { kind: 'derivative', f: fnEx(fn), part: 0 },
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: f′(x) y su valor en un punto                                    */
/* -------------------------------------------------------------------------- */

function derivadaYValor(rng: Rng, level: Level): Problem {
  let fn: Fn;
  if (level === 1) fn = polyFn(randPoly(rng, 1));
  else if (level === 2) fn = rng.bool(0.5) ? polyFn(randPoly(rng, 2)) : randRat(rng, 2);
  else fn = rng.pick([() => randRat(rng, 3), () => randSqrt(rng, 3), () => polyFn(randPoly(rng, 3))])();
  let a = 1;
  for (let i = 0; i < 60; i++) {
    a = pickPoint(rng, fn, { range: [-3, 3], nonzeroDeriv: true });
    if (!dAt(fn, a).isZero()) break;
  }
  const m = dAt(fn, a);
  const steps = stepsFunctionH(fn);
  steps.push(
    step(
      r`Con la fórmula ya no repites el límite: sustituye $x = ${a}$ en $f'(x)$.`,
      r`f'(${a}) = ${dSubstTex(fn, a)} = ${fmt.num(m)}`,
    ),
  );
  return {
    variant: 'derivada-y-valor',
    statement: r`Sea $f(x) = ${fnTex(fn)}$. Halla $f'(x)$ con la definición de la derivada y úsala para calcular $f'(${a})$.`,
    answer: ans.multi([
      [r`$f'(x) =$`, ans.expr(dEx(fn), { domain: safeDomain(fn) })],
      [r`$f'(${a}) =$`, ans.frac(m)],
    ]),
    oracle: [
      { kind: 'derivative', f: fnEx(fn), part: 0 },
      { kind: 'derivative', f: fnEx(fn), at: a, part: 1 },
    ],
    seconds: level === 1 ? 140 : 220,
    hints: [
      r`Primero halla $f'(x)$ con la definición, sin sustituir ningún número todavía.`,
      r`Cuando tengas la fórmula, sustituye $x = ${a}$ en ella (cuidado con los signos).`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivada/funcion-derivada',

  lesson: {
    intro: r`En lugar de calcular la derivada en un número a la vez, puedes hacer el cálculo **una sola vez con $x$ general**. El resultado ya no es un número sino una función, la **función derivada** $f'(x)$: para cada $x$ te da la pendiente de la tangente a la gráfica de $f$ en ese punto. Se obtiene con la misma definición de límite, ahora con $x$ en lugar de $a$.`,

    visual: {
      text: r`Mira la curva \azul{$f(x) = x^{2}$} y tres de sus tangentes \naranja{naranja}. En $x = -1$ la tangente baja (pendiente $-2$), en $x = 1$ sube (pendiente $2$) y en $x = 2$ sube más fuerte (pendiente $4$). Si anotas cada pendiente como un punto $(x, \text{pendiente})$, los puntos \verde{verdes} caen sobre una recta: la gráfica de \verde{$f'(x) = 2x$}.

$$f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h} = \lim_{h \to 0} \frac{(x + h)^{2} - x^{2}}{h} = \lim_{h \to 0} (2x + h) = \verde{2x}$$

Donde la curva baja, $f'$ es negativa; donde sube, positiva; y en el punto más bajo ($x = 0$) la tangente es horizontal y $f'(0) = 0$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-5, 9],
            fns: [
              { expr: 'x^2', color: 'azul' },
              { expr: '2x', color: 'verde' },
            ],
            segments: [
              { from: [-1.6, 2.2], to: [-0.4, -0.2], color: 'naranja' },
              { from: [0.4, -0.2], to: [1.6, 2.2], color: 'naranja' },
              { from: [1.4, 1.6], to: [2.6, 6.4], color: 'naranja' },
            ],
            points: [
              { x: -1, y: 1, color: 'rojo' },
              { x: 1, y: 1, color: 'rojo' },
              { x: 2, y: 4, color: 'rojo' },
              { x: -1, y: -2, color: 'verde', label: r`(-1, -2)` },
              { x: 1, y: 2, color: 'verde', label: r`(1, 2)` },
              { x: 2, y: 4, color: 'verde', label: r`(2, 4)` },
            ],
            alt: `Parábola azul x al cuadrado con tres tangentes naranjas en x igual a menos uno, uno y dos, y la recta verde dos x. Los puntos verdes sobre la recta tienen como altura la pendiente de cada tangente: menos dos, dos y cuatro.`,
          }),
          caption: r`La altura del punto \verde{verde} en cada $x$ es la pendiente de la tangente \naranja{naranja} a $f$ en ese $x$.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$-2$`, r`$-1$`, r`$0$`, r`$1$`, r`$2$`],
            rows: [
              [r`$f(x) = x^{2}$`, r`$4$`, r`$1$`, r`$0$`, r`$1$`, r`$4$`],
              [r`pendiente $f'(x) = 2x$`, r`$-4$`, r`$-2$`, r`$0$`, r`$2$`, r`$4$`],
            ],
            alt: `Tabla: para x igual a menos dos, menos uno, cero, uno y dos, x al cuadrado vale cuatro, uno, cero, uno y cuatro, y la pendiente de la tangente vale menos cuatro, menos dos, cero, dos y cuatro.`,
          }),
          caption: r`La pendiente crece de izquierda a derecha: negativa, cero en el vértice y positiva.`,
        },
      ],
    },

    auditory: {
      script:
        'Hasta ahora calculabas la derivada en un punto concreto, con un número. Pero ese trabajo se repite igualito cada vez. ' +
        'La idea nueva es hacer el cálculo una sola vez, con una equis cualquiera. Sustituyes equis más hache en la función, restas la función original, ' +
        'sacas hache como factor común, la cancelas y haces que hache se acerque a cero. ' +
        'Lo que sale ya no es un número, sino una fórmula: la función derivada, que se lee efe prima de equis. ' +
        'Por ejemplo, para equis al cuadrado sale dos equis. Entonces, en equis igual a tres la pendiente es seis, y en equis igual a menos uno es menos dos. ' +
        'Con raíces o fracciones el camino es el mismo, solo cambia el álgebra: conjugado para las raíces, denominador común para las fracciones. ' +
        'Y ojo con el dominio: la derivada puede no existir en puntos donde la función sí está definida.',
      mnemonic: 'Una sola vez con equis, y la fórmula sirve para todos los puntos.',
      selfTalk: 'Explica en voz alta qué diferencia hay entre la derivada en un punto, que es un número, y la función derivada, y cómo usarías esta última para hallar la pendiente en equis igual a cinco.',
    },

    reading: {
      text: r`**Definición.** La **función derivada** de $f$ es

$$f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h},$$

definida para todo $x$ del dominio de $f$ en el que ese límite existe. También se escribe $\frac{dy}{dx}$ cuando $y = f(x)$. El valor $f'(a)$ en un punto se obtiene sustituyendo $x = a$ en la fórmula.

**Procedimiento.**

1. Escribe $f(x + h)$ sustituyendo $x$ por $x + h$ y desarrolla.
2. Calcula $f(x + h) - f(x)$ y simplifica hasta que todos los términos lleven $h$.
3. Divide entre $h$: saca $h$ como factor común y cancélalo ($h \neq 0$).
4. Haz $h \to 0$ en lo que quedó.

**Resultados que salen de este procedimiento.**

- $f(x) = x^{2} \ \Rightarrow \ f'(x) = 2x$.
- $f(x) = \dfrac{1}{x} \ \Rightarrow \ f'(x) = -\dfrac{1}{x^{2}}$ (para $x \neq 0$).
- $f(x) = \sqrt{x} \ \Rightarrow \ f'(x) = \dfrac{1}{2\sqrt{x}}$ (para $x > 0$).

**Notas.**

- El dominio de $f'$ está contenido en el de $f$. Por ejemplo, $\sqrt{x}$ está definida en $x = 0$, pero $f'(x) = \frac{1}{2\sqrt{x}}$ no: ahí la tangente es vertical.
- Fracciones: usa denominador común. Raíces: multiplica por el conjugado.
- Si $f'(x) > 0$ la gráfica de $f$ sube en ese punto; si $f'(x) < 0$, baja; si $f'(x) = 0$, la tangente es horizontal.`,
      terms: [
        { term: 'Función derivada', def: r`La función $f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}$, que asigna a cada $x$ la pendiente de la tangente a $f$.` },
        { term: 'Derivable en x', def: r`$f$ es derivable en $x$ cuando existe $f'(x)$.` },
        { term: 'Notación de Leibniz', def: r`$\frac{dy}{dx}$ es otra forma de escribir $f'(x)$ cuando $y = f(x)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ por la gráfica de $f(x) = \frac{x^{2}}{2}$ y observa la tangente \naranja{naranja}. 1) Para $a = -3, -2, \dots, 3$, anota la pendiente que lees. 2) **Predice** cada una antes de mover el deslizador y ubica en papel los puntos $(a, \text{pendiente})$. ¿Qué figura forman? 3) Ahora deriva con lápiz: calcula $\frac{(x + h)^{2}/2 - x^{2}/2}{h}$, simplifica y haz $h \to 0$. ¿Coincide la fórmula con la recta que dibujaste?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 1 }],
        graph: graph({
          x: [-4, 4],
          y: [-5, 9],
          fns: [
            { expr: 'x^2/2', color: 'azul' },
            { expr: 'a^2/2 + a*(x - a)', color: 'naranja' },
            { expr: 'x', color: 'verde', dashed: true },
          ],
          points: [
            { x: 'a', y: 'a^2/2', color: 'rojo', label: r`P` },
            { x: 'a', y: 'a', color: 'verde' },
          ],
          alt: `Parábola azul con un punto P que se mueve y su tangente naranja. La recta verde punteada y igual a x tiene un punto verde cuya altura es la pendiente de la tangente.`,
        }),
        readouts: [
          { label: r`Pendiente de la tangente $f'(a)$`, expr: 'a', decimals: 1 },
          { label: r`Altura de $P$, $f(a)$`, expr: 'a^2/2', decimals: 2 },
        ],
        prompt: r`El punto \verde{verde} está a la altura de la pendiente de la tangente \naranja{naranja}: sigue la recta $f'(x) = x$.`,
      },
    },

    formulas: [
      r`f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}`,
      r`f(x) = x^{2} \ \Rightarrow \ f'(x) = 2x`,
      r`f(x) = \frac{1}{x} \ \Rightarrow \ f'(x) = -\frac{1}{x^{2}}`,
      r`f(x) = \sqrt{x} \ \Rightarrow \ f'(x) = \frac{1}{2\sqrt{x}}`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = x^{2}$: $\ f'(x) = \dfrac{h(2x + h)}{h} = 2x + h$`,
        right: r`$f'(x) = \lim_{h \to 0} (2x + h) = 2x$`,
        why: r`Cancelar $h$ no termina el problema: falta tomar el límite. Mientras quede una $h$ en la respuesta, la derivada no está calculada.`,
      },
      {
        wrong: r`$f(x) = \dfrac{1}{x}$: $\ f'(x) = -\dfrac{1}{x}$`,
        right: r`$f'(x) = \lim_{h \to 0} \dfrac{-1}{x(x + h)} = -\dfrac{1}{x^{2}}$`,
        why: r`En el denominador quedan dos factores, $x$ y $x + h$. Al hacer $h \to 0$ los dos valen $x$, y su producto es $x^{2}$, no $x$.`,
      },
      {
        wrong: r`Como $\sqrt{x}$ está definida en $[0, \infty)$, su derivada $\frac{1}{2\sqrt{x}}$ también`,
        right: r`$f'(x) = \dfrac{1}{2\sqrt{x}}$ está definida solo para $x > 0$, es decir, en $(0, \infty)$`,
        why: r`El dominio de $f'$ puede ser más pequeño que el de $f$. En $x = 0$ el denominador se anula: la tangente es vertical y no hay pendiente.`,
      },
    ],

    realWorld: r`Si $f(t)$ es la posición de un objeto, $f'(t)$ es una fórmula para su velocidad en cualquier instante. Con ella puedes predecir, por ejemplo, cuándo se detiene o cuándo va más rápido, sin recalcular un límite cada vez.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'racional':
        return racional(rng, level);
      case 'raiz':
        return raiz(rng, level);
      case 'derivada-y-valor':
        return derivadaYValor(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});
