/**
 * Ecuaciones con valor absoluto: |ax + b| = c y |ax + b| = |cx + d|.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, numberline, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['igual-constante', 'aislar', 'dos-valores', 'distancia'] as const;
type Variant = (typeof VARIANTS)[number];

/** `\left| ... \right|` */
const abs = (inner: string): string => r`\left|${inner}\right|`;
/** Resultado `x = (t − b)/a` como Frac. */
const solveLin = (a: number, b: number, t: number | Frac): Frac => Frac.of(1).mul(t).sub(b).div(a);

/** Pasos mostrados al resolver `ax + b = t`: `ax = t − b ⇒ x = …`. */
function linMath(a: number, b: number, t: number | Frac): string {
  const tf = Frac.of(1).mul(t);
  const rhs = tf.sub(b);
  const x = rhs.div(a);
  if (a === 1) return r`x ${fmt.signed(b)} = ${fmt.num(tf)} \;\Rightarrow\; x = ${fmt.num(x)}`;
  return r`${fmt.coef(a, 'x')} = ${fmt.num(rhs)} \;\Rightarrow\; x = ${fmt.num(x)}`;
}

const sortF = (v: Frac[]): Frac[] => [...v].sort((p, q) => p.cmp(q));

/* -------------------------------------------------------------------------- */
/*  Variante 1: |ax + b| = c                                                   */
/* -------------------------------------------------------------------------- */

function igualConstante(rng: Rng, level: Level): Problem {
  type Kind = 'dos' | 'cero' | 'ninguna';
  const kind: Kind =
    level === 1 ? (rng.bool(0.2) ? 'ninguna' : 'dos') : rng.pick(['dos', 'dos', 'dos', 'cero', 'ninguna'] as const);

  let a = 1, b = 0, c = 0;
  if (kind === 'dos') {
    if (level === 1) {
      b = rng.intNZ(-7, 7);
      c = rng.int(1, 9);
    } else if (level === 2) {
      for (let i = 0; i < 300; i++) {
        a = rng.pick([2, 3, 4, 5, -2, -3]);
        const x1 = rng.int(-7, 6);
        const x2 = rng.int(x1 + 1, 7);
        if ((a * (x1 + x2)) % 2 !== 0) continue;
        b = -(a * (x1 + x2)) / 2;
        c = (Math.abs(a) * (x2 - x1)) / 2;
        if (b === 0) continue;
        break;
      }
    } else {
      for (let i = 0; i < 500; i++) {
        a = rng.pick([2, 3, 4, 5, 6, -2, -3, -4]);
        b = rng.intNZ(-9, 9);
        c = rng.int(1, 12);
        const s1 = Frac.of(c - b, a);
        const s2 = Frac.of(-c - b, a);
        if (s1.isInt() && s2.isInt()) continue;
        if (Math.abs(a) < 2) continue;
        break;
      }
    }
  } else if (kind === 'cero') {
    for (let i = 0; i < 200; i++) {
      a = rng.pick([2, 3, 4, 5, -2, -3]);
      b = rng.intNZ(-9, 9);
      if (level === 2 && b % a !== 0) continue;
      break;
    }
    c = 0;
  } else {
    a = level === 1 ? 1 : rng.pick([1, 2, 3, -2]);
    b = rng.intNZ(-7, 7);
    c = -rng.int(1, 9);
  }

  const inner = fmt.linear(a, b, 'x');
  const innerEx = ex.linear(a, b, 'x');
  const sols = kind === 'dos' ? sortF([solveLin(a, b, c), solveLin(a, b, -c)]) : kind === 'cero' ? [solveLin(a, b, 0)] : [];

  const steps: SolutionStep[] = [];
  if (kind === 'dos') {
    steps.push(
      step(
        r`El valor absoluto mide la distancia al cero. Como $${c}$ es positivo, hay dos posibilidades: lo de adentro vale $${c}$ o vale $-${c}$.`,
        r`${inner} = ${c} \quad \text{o} \quad ${inner} = -${c}`,
      ),
      step(r`Resuelve la primera ecuación.`, linMath(a, b, c), {
        prompt: r`¿Cuánto vale $x$ en $${inner} = ${c}$?`,
        answer: ans.set([solveLin(a, b, c)]),
      }),
      step(r`Resuelve la segunda ecuación.`, linMath(a, b, -c)),
      step(
        r`Comprueba sustituyendo en la ecuación original: ambas soluciones dan valor absoluto $${c}$.`,
        sols
          .map((q) => r`x = ${fmt.num(q)}:\; ${abs(fmt.num(q.mul(a).add(b)))} = ${c}`)
          .join(r` \qquad `),
      ),
    );
  } else if (kind === 'cero') {
    steps.push(
      step(
        r`El único número cuyo valor absoluto es $0$ es el propio $0$. Entonces lo de adentro debe valer $0$: no hay dos casos, solo uno.`,
        r`${inner} = 0`,
      ),
      step(r`Resuelve la ecuación.`, linMath(a, b, 0), { prompt: r`¿Cuánto vale $x$?`, answer: ans.set([sols[0]]) }),
      step(r`Hay una sola solución.`, r`x = ${fmt.num(sols[0])}`),
    );
  } else {
    steps.push(
      step(
        r`El valor absoluto de un número nunca es negativo (es una distancia). Como $${c}$ es negativo, ningún $x$ puede cumplir la ecuación.`,
        r`${abs(inner)} \geq 0 > ${c}`,
      ),
      step(r`No hace falta resolver nada: la ecuación **no tiene solución**.`, r`\text{sin solución}`),
    );
  }

  return {
    variant: 'igual-constante',
    statement: r`Resuelve la ecuación: $${abs(inner)} = ${c}$. ${kind === 'ninguna' || level > 1 ? 'Si no tiene solución, indícalo.' : ''}`.trim(),
    answer: sols.length ? ans.set(sols, { label: 'x' }) : ans.noSolution({ label: 'x' }),
    oracle: { kind: 'roots', lhs: `abs(${innerEx})`, rhs: String(c), var: 'x' },
    seconds: level === 1 ? 50 : level === 2 ? 80 : 110,
    hints: [
      r`Primero mira el número del lado derecho: un valor absoluto no puede ser negativo. Si es positivo, hay que separar en dos casos.`,
      r`Si $|A| = c$ con $c > 0$, entonces $A = c$ o $A = -c$. Resuelve cada ecuación por separado.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: hay que aislar el valor absoluto                               */
/* -------------------------------------------------------------------------- */

function aislar(rng: Rng, level: Level): Problem {
  type Kind = 'dos' | 'cero' | 'ninguna';
  const kind: Kind = rng.pick(['dos', 'dos', 'dos', 'cero', 'ninguna'] as const);
  let p = 2, a = 1, b = 3, q = 1, c = 2;
  for (let i = 0; i < 500; i++) {
    p = level === 3 ? rng.pick([2, 3, 4, 5, -2, -3]) : rng.pick([2, 3, 4, 5]);
    a = level === 2 ? rng.pick([1, 1, 2]) : rng.pick([2, 3, 4, -2, -3]);
    b = rng.intNZ(-8, 8);
    q = rng.intNZ(-9, 9);
    c = kind === 'dos' ? rng.int(1, 8) : kind === 'cero' ? 0 : -rng.int(1, 6);
    if (level === 2 && kind !== 'ninguna') {
      // soluciones enteras
      if (!solveLin(a, b, c).isInt() || !solveLin(a, b, -c).isInt()) continue;
    }
    if (level === 3 && kind === 'dos') {
      if (solveLin(a, b, c).isInt() && solveLin(a, b, -c).isInt()) continue;
    }
    break;
  }
  const s = p * c + q;
  const inner = fmt.linear(a, b, 'x');
  const innerEx = ex.linear(a, b, 'x');
  const lhs = fmt.terms([[p, abs(inner)], [q, '']]);
  const sols = kind === 'dos' ? sortF([solveLin(a, b, c), solveLin(a, b, -c)]) : kind === 'cero' ? [solveLin(a, b, 0)] : [];

  const steps: SolutionStep[] = [
    step(
      r`Primero aísla el valor absoluto: ${q > 0 ? `resta $${q}$` : `suma $${-q}$`} en ambos lados${Math.abs(p) === 1 ? '' : p > 0 ? ` y luego divide entre $${p}$` : ` y luego divide entre $${p}$ (cuidado con el signo)`}.`,
      r`${abs(inner)} = ${c}`,
      { prompt: r`¿A cuánto es igual $${abs(inner)}$ una vez aislado?`, answer: ans.num(c) },
    ),
  ];
  if (kind === 'dos') {
    steps.push(
      step(
        r`Como $${c}$ es positivo, hay dos casos: lo de adentro vale $${c}$ o vale $-${c}$.`,
        r`${inner} = ${c} \quad \text{o} \quad ${inner} = -${c}`,
      ),
      step(r`Resuelve la primera ecuación.`, linMath(a, b, c)),
      step(r`Resuelve la segunda ecuación.`, linMath(a, b, -c)),
    );
  } else if (kind === 'cero') {
    steps.push(
      step(r`El valor absoluto vale $0$ solo cuando lo de adentro es $0$: un único caso.`, r`${inner} = 0`),
      step(r`Resuelve la ecuación.`, linMath(a, b, 0)),
    );
  } else {
    steps.push(
      step(
        r`Un valor absoluto no puede ser negativo, y aquí tendría que valer $${c}$. **No hay solución.**`,
        r`\text{sin solución}`,
      ),
    );
  }
  return {
    variant: 'aislar',
    statement: r`Resuelve la ecuación: $${lhs} = ${s}$. Si no tiene solución, indícalo.`,
    answer: sols.length ? ans.set(sols, { label: 'x' }) : ans.noSolution({ label: 'x' }),
    oracle: { kind: 'roots', lhs: `${p}*abs(${innerEx}) ${q > 0 ? '+' : '-'} ${Math.abs(q)}`, rhs: String(s), var: 'x' },
    seconds: 120,
    hints: [
      r`Antes de separar en dos casos, deja el valor absoluto **solo** en un lado: quita lo que suma o resta y divide entre su coeficiente.`,
      r`Una vez aislado, mira el signo del número del otro lado: si es negativo, no hay solución; si es $0$, un caso; si es positivo, dos casos.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: |ax + b| = |cx + d|                                            */
/* -------------------------------------------------------------------------- */

function dosValores(rng: Rng, level: Level): Problem {
  const same = level === 3 && rng.bool(0.25); // a = c: una de las dos ecuaciones es imposible
  let a = 1, b = 2, c = 2, d = -1;
  let x1: Frac | null = null;
  let x2: Frac | null = null;
  for (let i = 0; i < 6000; i++) {
    if (level === 1) {
      a = 1;
      c = rng.pick([2, 3, -2, -3]);
    } else {
      a = rng.intNZ(-5, 5);
      c = same ? a : rng.intNZ(-5, 5);
    }
    b = rng.intNZ(-9, 9);
    d = rng.intNZ(-9, 9);
    if (Math.abs(a) === Math.abs(c) && !same) continue;
    if (same && b === d) continue;
    x1 = a === c ? null : Frac.of(d - b, a - c);
    x2 = a === -c ? null : Frac.of(-(b + d), a + c);
    if (!same) {
      if (!x1 || !x2 || x1.equals(x2)) continue;
      if (level < 3 && !(x1.isInt() && x2.isInt())) continue;
      if (level === 3 && x1.isInt() && x2.isInt()) continue;
      if (x1.d > 6 || x2.d > 6) continue;
    } else {
      // a = c ⇒ x2 = −(b + d)/(2a)
      if (!x2 || x2.d > 4) continue;
    }
    break;
  }
  const L = fmt.linear(a, b, 'x');
  const R = fmt.linear(c, d, 'x');
  const LEx = ex.linear(a, b, 'x');
  const REx = ex.linear(c, d, 'x');
  const sols = same ? [x2!] : sortF([x1!, x2!]);
  const negR = fmt.terms([[-c, 'x'], [-d, '']]);

  const steps: SolutionStep[] = [
    step(
      r`Dos valores absolutos son iguales cuando lo de adentro es **igual** o **opuesto**.`,
      r`${L} = ${R} \quad \text{o} \quad ${L} = -(${R})`,
    ),
  ];
  if (!same) {
    steps.push(
      step(r`Caso 1: resuelve $${L} = ${R}$ (junta los términos con $x$ a un lado).`, a - c === 1 ? r`x = ${fmt.num(x1!)}` : r`${fmt.coef(a - c, 'x')} = ${d - b} \;\Rightarrow\; x = ${fmt.num(x1!)}`, {
        prompt: r`¿Cuánto vale $x$ en el caso 1?`,
        answer: ans.set([x1!]),
      }),
      step(
        r`Caso 2: distribuye el signo menos y resuelve $${L} = ${negR}$.`,
        a + c === 1 ? r`x = ${fmt.num(x2!)}` : r`${fmt.coef(a + c, 'x')} = ${-(b + d)} \;\Rightarrow\; x = ${fmt.num(x2!)}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Caso 1: $${L} = ${R}$. Los términos con $x$ se cancelan y queda $${b} = ${d}$, que es falso: este caso no da solución.`,
        r`${b} = ${d} \;\;(\text{falso})`,
      ),
      step(
        r`Caso 2: distribuye el signo menos y resuelve $${L} = ${negR}$.`,
        r`${fmt.coef(a + c, 'x')} = ${-(b + d)} \;\Rightarrow\; x = ${fmt.num(x2!)}`,
        { prompt: r`¿Cuánto vale $x$ en el caso 2?`, answer: ans.set([x2!]) },
      ),
    );
  }
  steps.push(
    step(
      r`Comprueba en la ecuación original: ambos lados tienen el mismo valor absoluto.`,
      sols
        .map((q) => {
          const P = q.mul(a).add(b);
          const Q = q.mul(c).add(d);
          return r`x = ${fmt.num(q)}:\; ${abs(fmt.num(P))} = ${fmt.num(P.abs())} = ${abs(fmt.num(Q))}`;
        })
        .join(r` \qquad `),
    ),
  );
  return {
    variant: 'dos-valores',
    statement: r`Resuelve la ecuación: $${abs(L)} = ${abs(R)}$. Escribe todas las soluciones.`,
    answer: ans.set(sols, { label: 'x' }),
    oracle: { kind: 'roots', lhs: `abs(${LEx})`, rhs: `abs(${REx})`, var: 'x' },
    seconds: level === 3 ? 140 : 100,
    hints: [
      r`Si $|A| = |B|$, entonces $A = B$ o $A = -B$. Resuelve las dos ecuaciones.`,
      r`En el segundo caso, el signo menos afecta a **toda** la expresión: $-(${R}) = ${negR}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: distancia en palabras                                          */
/* -------------------------------------------------------------------------- */

function distancia(rng: Rng, level: Level): Problem {
  if (level === 3) {
    const ctx = rng.pick([
      { who: 'el horno', unit: '°C', ideal: [150, 180, 200, 220, 250], dev: [10, 15, 20, 25], word: 'La temperatura de un horno debe ser de', verb: 'se desvía exactamente' },
      { who: 'la presión', unit: 'kPa', ideal: [100, 200, 300, 450], dev: [5, 10, 15, 20], word: 'La presión de una llanta debe ser de', verb: 'difiere exactamente' },
      { who: 'el recorrido', unit: 'km', ideal: [40, 60, 80, 120], dev: [5, 8, 12, 15], word: 'Una gasolinera está en el kilómetro', verb: 'está a' },
    ]);
    const ideal = rng.pick(ctx.ideal);
    const dev = rng.pick(ctx.dev);
    const lo = ideal - dev;
    const hi = ideal + dev;
    const innerL = fmt.linear(1, -ideal, 'x');
    const statement =
      ctx.unit === 'km'
        ? r`${ctx.word} $${ideal}$ de una carretera recta. Otra gasolinera está a exactamente $${dev}$ km de la primera. ¿En qué kilómetros puede estar la otra gasolinera? Escribe los dos valores.`
        : r`${ctx.word} $${ideal}\ \text{${ctx.unit}}$. Una medición ${ctx.verb} $${dev}\ \text{${ctx.unit}}$ de ese valor. ¿Qué valores $x$ (en ${ctx.unit}) pudo marcar el instrumento? Escribe los dos valores.`;
    return {
      variant: 'distancia',
      statement,
      answer: ans.set([lo, hi], { label: 'x' }),
      oracle: { kind: 'roots', lhs: `abs(${ex.linear(1, -ideal, 'x')})`, rhs: String(dev), var: 'x' },
      seconds: 90,
      hints: [
        r`«Distancia entre $x$ y $${ideal}$» se escribe con valor absoluto: $|x - ${ideal}|$.`,
        r`Iguala el valor absoluto a la distancia dada y resuelve los dos casos.`,
      ],
      solution: [
        step(r`La distancia entre $x$ y $${ideal}$ es $|x - ${ideal}|$. Iguálala a $${dev}$.`, r`${abs(innerL)} = ${dev}`),
        step(r`Separa en dos casos: lo de adentro vale $${dev}$ o vale $-${dev}$.`, r`${innerL} = ${dev} \quad \text{o} \quad ${innerL} = -${dev}`, {
          prompt: r`¿Cuánto vale $x$ en el caso $x - ${ideal} = ${dev}$?`,
          answer: ans.num(hi),
        }),
        step(r`Despeja $x$ en cada caso.`, r`x = ${ideal} + ${dev} = ${hi} \quad \text{o} \quad x = ${ideal} - ${dev} = ${lo}`),
        step(r`Tiene sentido: son los dos valores que están a ${dev} unidades de $${ideal}$, uno por encima y otro por debajo.`, r`x = ${lo} \quad \text{o} \quad x = ${hi}`),
      ],
    };
  }

  const center = rng.intNZ(-6, 6);
  const dev = rng.int(2, level === 1 ? 5 : 7);
  const lo = center - dev;
  const hi = center + dev;
  const inner = fmt.linear(1, -center, 'x');
  const useNumbers = level === 1;
  return {
    variant: 'distancia',
    statement: useNumbers
      ? r`¿Qué números están a $${dev}$ unidades de $${center}$ en la recta numérica? Escribe los dos valores.`
      : r`En una recta numérica, el número $x$ está a $${dev}$ unidades del número $${center}$. Plantea la ecuación con valor absoluto y resuélvela. Escribe los dos valores de $x$.`,
    figure: numberline({
      range: [Math.min(-9, center - 8), Math.max(9, center + 8)],
      points: [{ x: center, label: String(center), color: 'azul' }],
      alt: `Recta numérica con un punto azul marcado en el número ${center}.`,
    }),
    answer: ans.set([lo, hi], { label: 'x' }),
    oracle: { kind: 'roots', lhs: `abs(${ex.linear(1, -center, 'x')})`, rhs: String(dev), var: 'x' },
    seconds: 60,
    hints: [
      r`La distancia entre $x$ y $${center}$ es $${abs(inner)}$ (con la resta en cualquier orden).`,
      r`Iguala ese valor absoluto a $${dev}$ y resuelve los dos casos, o cuenta $${dev}$ unidades a cada lado de $${center}$.`,
    ],
    solution: [
      step(r`La distancia de $x$ a $${center}$ es $${abs(inner)}$. Iguálala a $${dev}$.`, r`${abs(inner)} = ${dev}`),
      step(
        r`Separa en dos casos: lo de adentro vale $${dev}$ o vale $-${dev}$.`,
        r`${inner} = ${dev} \quad \text{o} \quad ${inner} = -${dev}`,
        { prompt: r`¿Cuánto vale $x$ si $x ${fmt.signed(-center)} = ${dev}$?`, answer: ans.num(hi) },
      ),
      step(r`Despeja $x$ en cada caso.`, r`x = ${hi} \quad \text{o} \quad x = ${lo}`),
      step(
        r`Comprueba: $${hi}$ está ${dev} unidades a la derecha de $${center}$ y $${lo}$ está ${dev} unidades a la izquierda.`,
        r`${abs(`${hi} ${fmt.signed(-center)}`)} = ${dev}, \qquad ${abs(`${lo} ${fmt.signed(-center)}`)} = ${dev}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/valor-absoluto',

  lesson: {
    intro: r`El valor absoluto de un número es su distancia al $0$. Por eso $|x| = 5$ tiene dos soluciones: $5$ y $-5$, los dos números que están a $5$ unidades del $0$. Para resolver ecuaciones con valor absoluto separas en dos casos, «lo de adentro es positivo» y «lo de adentro es negativo», y resuelves cada uno; pero cuidado, a veces no hay solución.`,

    visual: {
      text: r`Resolvamos $|x - 2| = 3$. En la recta numérica, $|x - 2|$ es la distancia de $x$ al \azul{$2$}. Los números a distancia $3$ del \azul{$2$} son $2 + 3 = 5$ y $2 - 3 = -1$: dos soluciones \verde{verdes}, una a cada lado.

En la gráfica, la curva \azul{azul} es $y = |x - 2|$ y las rectas horizontales son los posibles lados derechos. La recta \naranja{$y = 3$} corta la curva en dos puntos (dos soluciones). La recta \morado{$y = 0$} solo toca el vértice (una solución). La recta \rojo{$y = -1$} queda debajo de la curva y nunca la toca: no hay solución.`,
      figures: [
        {
          figure: numberline({
            range: [-3, 7],
            intervals: [
              { from: -1, to: 2, fromClosed: true, toClosed: true, color: 'naranja' },
              { from: 2, to: 5, fromClosed: true, toClosed: true, color: 'naranja' },
            ],
            points: [
              { x: 2, label: '2', color: 'azul' },
              { x: -1, label: '-1', color: 'verde' },
              { x: 5, label: '5', color: 'verde' },
            ],
            alt: `Recta numérica con el punto azul en dos y los puntos verdes en menos uno y cinco, cada uno a tres unidades del dos, unidos por tramos naranjas.`,
          }),
          caption: r`Los puntos \verde{$-1$ y $5$} están a $3$ unidades de \azul{$2$}: $|x - 2| = 3$.`,
        },
        {
          figure: graph({
            x: [-3, 7],
            y: [-2, 6],
            fns: [{ expr: 'abs(x - 2)', color: 'azul' }],
            hlines: [
              { at: 3, color: 'naranja', dashed: true, label: r`y = 3` },
              { at: 0, color: 'morado', dashed: true, label: r`y = 0` },
              { at: -1, color: 'rojo', dashed: true, label: r`y = -1` },
            ],
            points: [
              { x: -1, y: 3, color: 'verde' },
              { x: 5, y: 3, color: 'verde' },
              { x: 2, y: 0, color: 'morado' },
            ],
            alt: `Gráfica en forma de V de valor absoluto de equis menos dos. Una recta horizontal en y igual a tres la corta en dos puntos verdes; la recta y igual a cero toca solo el vértice; la recta y igual a menos uno no la toca.`,
          }),
          caption: r`Dos cortes con \naranja{$y = 3$}, uno con \morado{$y = 0$} y ninguno con \rojo{$y = -1$}.`,
        },
      ],
    },

    auditory: {
      script:
        'El valor absoluto de un número es su distancia al cero, y las distancias nunca son negativas. ' +
        'Por eso, si te piden resolver una ecuación donde el valor absoluto de algo es igual a un número, primero mira ese número. ' +
        'Si es negativo, no hay solución, porque una distancia no puede ser negativa. ' +
        'Si es cero, lo de adentro tiene que ser cero, y hay una sola solución. ' +
        'Y si es positivo, hay dos casos: lo de adentro es igual a ese número, o lo de adentro es igual a su opuesto. ' +
        'Resuelves cada ecuación por separado y obtienes dos soluciones. ' +
        'Si el valor absoluto no está solo, por ejemplo si hay algo sumando o multiplicando, primero lo aíslas. ' +
        'Y cuando hay dos valores absolutos iguales, lo de adentro de uno es igual a lo de adentro del otro, o es su opuesto. ' +
        'Así que recuerda: mira el signo, separa en dos casos y resuelve.',
      mnemonic: 'Valor absoluto es distancia: positivo, dos casos; cero, uno solo; negativo, ninguno.',
      selfTalk: 'Explica con tus palabras por qué la ecuación «valor absoluto de equis menos tres es igual a menos dos» no puede tener solución.',
    },

    reading: {
      text: r`**Definición.** El valor absoluto de un número real $a$ es $|a| = a$ si $a \ge 0$ y $|a| = -a$ si $a < 0$. Geométricamente, $|a|$ es la distancia de $a$ a $0$ en la recta numérica, y $|a - b|$ es la distancia entre $a$ y $b$.

**Propiedades para resolver ecuaciones.** Sea $A$ una expresión en $x$ y $c$ un número:

- Si $c > 0$: $|A| = c \iff A = c$ o $A = -c$.
- Si $c = 0$: $|A| = 0 \iff A = 0$.
- Si $c < 0$: $|A| = c$ no tiene solución.
- $|A| = |B| \iff A = B$ o $A = -B$.

**Procedimiento.**

1. **Aísla** el valor absoluto en un lado (quita sumandos y divide entre el coeficiente).
2. Mira el signo del otro lado ($c > 0$, $c = 0$ o $c < 0$).
3. Plantea las dos ecuaciones sin valor absoluto y resuélvelas por separado.
4. Comprueba las soluciones en la ecuación original.

**Notas.**

- En $|A| = |B|$, el signo opuesto afecta a **toda** la expresión: $-B$ significa cambiar el signo de cada término.
- Las soluciones de $|A| = c$ son simétricas respecto al punto donde $A = 0$.`,
      terms: [
        { term: 'Valor absoluto', def: r`Distancia de un número al $0$: $|a| = a$ si $a \ge 0$, $|a| = -a$ si $a < 0$.` },
        { term: 'Aislar', def: r`Despejar la expresión con valor absoluto para que quede sola de un lado de la ecuación.` },
        { term: 'Solución en dos casos', def: r`Para $|A| = c$ con $c>0$: se resuelven $A = c$ y $A = -c$ por separado.` },
      ],
    },

    kinesthetic: {
      activity: r`La curva \azul{azul} es $y = |x - a|$ y la recta \naranja{naranja} es $y = k$. Los puntos \verde{verdes} son las soluciones de $|x - a| = k$. Mueve $a$ y $k$ y **predice** antes de cada cambio dónde caerán los puntos. Consigue que las soluciones sean $x = -2$ y $x = 6$: ¿qué valores de $a$ y $k$ necesitas? Después pon $k = 0$ y observa cuántas soluciones quedan. Por último, imagina que $k$ fuera negativo: ¿cortaría la recta a la curva? Escribe con tus palabras por qué $|x - a| = k$ no tiene solución si $k < 0$.`,
      explore: {
        params: [
          { name: 'a', label: r`a`, min: -4, max: 4, step: 1, value: 2 },
          { name: 'k', label: r`k`, min: 0, max: 6, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-11, 11],
          y: [-2, 8],
          fns: [{ expr: 'abs(x - a)', color: 'azul' }],
          hlines: [{ at: 'k', color: 'naranja', dashed: true }],
          points: [
            { x: 'a - k', y: 'k', color: 'verde' },
            { x: 'a + k', y: 'k', color: 'verde' },
          ],
          alt: `Gráfica en V de valor absoluto de equis menos a, y una recta horizontal punteada en y igual a k. Dos puntos verdes marcan los cortes, en a menos k y a más k.`,
        }),
        readouts: [
          { label: r`Solución $a - k$`, expr: 'a - k', decimals: 0 },
          { label: r`Solución $a + k$`, expr: 'a + k', decimals: 0 },
        ],
        prompt: r`Los puntos \verde{verdes} están a $k$ unidades de $a$, una a cada lado. Cuando $k = 0$ los dos puntos se juntan.`,
      },
    },

    formulas: [
      r`|A| = c \;(c > 0) \;\Rightarrow\; A = c \ \text{o}\ A = -c`,
      r`|A| = 0 \;\Rightarrow\; A = 0 \qquad |A| = c\ (c<0):\ \text{sin solución}`,
      r`|A| = |B| \;\Rightarrow\; A = B \ \text{o}\ A = -B`,
    ],

    mistakes: [
      {
        wrong: r`$|x - 3| = 5 \;\Rightarrow\; x - 3 = 5 \;\Rightarrow\; x = 8$ (solo una solución)`,
        right: r`$x - 3 = 5$ o $x - 3 = -5$, es decir, $x = 8$ o $x = -2$.`,
        why: r`El valor absoluto «borra» el signo, así que lo de adentro pudo ser positivo o negativo. Siempre plantea dos casos (si el lado derecho es positivo).`,
      },
      {
        wrong: r`$|x - 2| + 3 = 8 \;\Rightarrow\; x - 2 + 3 = 8$ o $x - 2 + 3 = -8$`,
        right: r`$|x - 2| = 5 \;\Rightarrow\; x - 2 = 5$ o $x - 2 = -5$`,
        why: r`Primero hay que aislar el valor absoluto. El $+3$ está afuera: no forma parte de lo que se iguala a $\pm$.`,
      },
      {
        wrong: r`$|2x + 1| = -4 \;\Rightarrow\; 2x + 1 = 4$ o $2x + 1 = -4$`,
        right: r`No tiene solución.`,
        why: r`Un valor absoluto es una distancia y no puede ser negativo. Mira el signo del lado derecho antes de separar en casos.`,
      },
    ],

    realWorld: r`Se usa para describir errores y tolerancias («el valor medido difiere exactamente $0.5$ mm del ideal») y en cualquier situación que hable de distancia entre dos valores, como temperaturas, posiciones o precios.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['igual-constante', 'distancia', 'dos-valores'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'aislar':
        return aislar(rng, level);
      case 'dos-valores':
        return dosValores(rng, level);
      case 'distancia':
        return distancia(rng, level);
      default:
        return igualConstante(rng, level);
    }
  },
});
