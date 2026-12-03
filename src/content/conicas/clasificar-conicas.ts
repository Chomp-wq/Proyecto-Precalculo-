/**
 * Identificar cónicas: clasificar una cónica a partir de su ecuación general,
 * con y sin término xy (criterio del discriminante B² − 4AC).
 */
import { defineTopic, r, ans, step, fmt, graph, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { type General, type Tipo, TIPOS, disc, esReal, generalTex, tipoDe } from './_conicas-b';

const VARIANTS = ['sin-xy', 'discriminante', 'clasificar-xy', 'parametro'] as const;
type Variant = (typeof VARIANTS)[number];

const show = (eq: string): string => `\n\n$$${eq}$$`;

/** Artículo + nombre en minúscula para las frases («una elipse», «una parábola»…). */
const UNA: Record<Tipo, string> = {
  Circunferencia: 'una circunferencia',
  Elipse: 'una elipse',
  Parábola: 'una parábola',
  Hipérbola: 'una hipérbola',
};

/* -------------------------------------------------------------------------- */
/*  Construcción de ecuaciones válidas (no degeneradas y con puntos reales)    */
/* -------------------------------------------------------------------------- */

/** Coeficientes (A, B, C) de una cónica del tipo pedido; `withXY` fuerza B ≠ 0. */
function leading(rng: Rng, kind: Tipo, withXY: boolean, lim: number): [number, number, number] {
  const s = rng.sign();
  for (let i = 0; i < 200; i++) {
    switch (kind) {
      case 'Circunferencia': {
        const a = s * rng.int(1, Math.min(lim, 4));
        return [a, 0, a];
      }
      case 'Elipse': {
        const A = s * rng.int(1, lim);
        const C = s * rng.int(1, lim);
        if (!withXY) {
          if (A === C) break;
          return [A, 0, C];
        }
        const B = rng.intNZ(-2 * lim, 2 * lim);
        if (B * B < 4 * A * C) return [A, B, C];
        break;
      }
      case 'Parábola': {
        if (!withXY) return rng.bool() ? [s * rng.int(1, lim), 0, 0] : [0, 0, s * rng.int(1, lim)];
        const p = rng.intNZ(-2, 2);
        const q = rng.intNZ(-2, 2);
        if (gcd(Math.abs(p), Math.abs(q)) !== 1) break;
        return [s * p * p, 2 * s * p * q, s * q * q];
      }
      case 'Hipérbola': {
        if (!withXY) {
          const A = s * rng.int(1, lim);
          const C = -s * rng.int(1, lim);
          return [A, 0, C];
        }
        const A = rng.int(-lim, lim);
        const C = rng.int(-lim, lim);
        const B = rng.intNZ(-2 * lim, 2 * lim);
        if (B * B > 4 * A * C) return [A, B, C];
        break;
      }
    }
  }
  throw new Error('No se pudo construir la cónica');
}

/** Ecuación general completa de una cónica real y no degenerada. */
function build(rng: Rng, kind: Tipo, withXY: boolean, lim: number, linLim: number): General {
  for (let i = 0; i < 400; i++) {
    const [A, B, C] = leading(rng, kind, withXY, lim);
    const g: General = {
      A,
      B,
      C,
      D: rng.int(-linLim, linLim),
      E: rng.int(-linLim, linLim),
      F: rng.int(-9, 9),
    };
    if (esReal(g)) return g;
  }
  throw new Error('No se pudo construir una cónica real');
}

/** Orden de los términos: estándar (niveles 1-2) o revuelto (nivel 3). */
function ordenDe(rng: Rng, level: Level): ('A' | 'B' | 'C' | 'D' | 'E' | 'F')[] {
  const std: ('A' | 'B' | 'C' | 'D' | 'E' | 'F')[] = ['A', 'B', 'C', 'D', 'E', 'F'];
  return level === 3 ? rng.shuffle(std) : std;
}

const reglaSinXY = (t: Tipo): string => {
  switch (t) {
    case 'Circunferencia':
      return r`$A = C$ (mismo signo e igual valor): es una **circunferencia**.`;
    case 'Elipse':
      return r`$A$ y $C$ tienen el mismo signo pero son distintos: es una **elipse**.`;
    case 'Parábola':
      return r`uno de los dos coeficientes es $0$: solo hay un término cuadrático, así que es una **parábola**.`;
    default:
      return r`$A$ y $C$ tienen signos opuestos: es una **hipérbola**.`;
  }
};

/* -------------------------------------------------------------------------- */
/*  Variante 1: sin término xy                                                 */
/* -------------------------------------------------------------------------- */

function sinXY(rng: Rng, level: Level): Problem {
  const kinds: Tipo[] = level === 1 ? ['Elipse', 'Parábola', 'Hipérbola'] : [...TIPOS];
  const kind = rng.pick(kinds);
  const lim = level === 1 ? 3 : level === 2 ? 5 : 6;
  const g = build(rng, kind, false, lim, level === 1 ? 4 : 7);
  const { A, C } = g;
  const tipo = tipoDe(A, 0, C);
  const eq = generalTex(g, ordenDe(rng, level));

  return {
    variant: 'sin-xy',
    statement: r`¿Qué tipo de cónica representa la siguiente ecuación?${show(eq)}`,
    answer: ans.choice([...TIPOS], TIPOS.indexOf(tipo)),
    seconds: 45,
    hints: [
      r`Como no hay término $xy$, solo importan los coeficientes de $x^{2}$ y de $y^{2}$: llámalos $A$ y $C$ (si uno falta, vale $0$).`,
      r`Compara $A$ y $C$: ¿son iguales, del mismo signo, de signos opuestos o alguno es cero?`,
    ],
    solution: [
      step(
        r`Compara con la forma general $Ax^{2} + Bxy + Cy^{2} + Dx + Ey + F = 0$. No hay término $xy$ ($B = 0$), así que basta mirar los coeficientes de $x^{2}$ y de $y^{2}$.`,
        r`A = ${A}, \qquad C = ${C}`,
      ),
      step(
        r`Calcula el producto $AC$: su signo (y si es cero) separa los casos.`,
        r`AC = ${fmt.paren(A)}\cdot ${fmt.paren(C)} = ${A * C}`,
        { prompt: r`¿Cuánto vale $AC$?`, answer: ans.num(A * C) },
      ),
      step(r`Aplica la regla: ${reglaSinXY(tipo)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes con término xy                                                   */
/* -------------------------------------------------------------------------- */

/** Pasos comunes: identificar A, B, C y calcular el discriminante. */
function pasosDiscriminante(g: General, finalStep: ReturnType<typeof step>[], askDisc = false): ReturnType<typeof step>[] {
  const { A, B, C } = g;
  const d = disc(A, B, C);
  return [
    step(
      r`Identifica los coeficientes de $x^{2}$, de $xy$ y de $y^{2}$ (si un término no aparece, su coeficiente es $0$).`,
      r`A = ${A}, \qquad B = ${B}, \qquad C = ${C}`,
    ),
    step(
      r`Calcula $B^{2}$ y $4AC$ por separado, cuidando los signos.`,
      r`B^{2} = ${fmt.paren(B)}^{2} = ${B * B}, \qquad 4AC = 4\cdot ${fmt.paren(A)}\cdot ${fmt.paren(C)} = ${4 * A * C}`,
      { prompt: r`¿Cuánto vale $4AC$?`, answer: ans.num(4 * A * C) },
    ),
    step(
      r`Resta: el discriminante es $B^{2} - 4AC$.`,
      r`B^{2} - 4AC = ${B * B} - ${fmt.paren(4 * A * C)} = ${d}`,
      askDisc ? { prompt: r`¿Cuánto vale el discriminante $B^{2} - 4AC$?`, answer: ans.num(d) } : undefined,
    ),
    ...finalStep,
  ];
}

const conclusionDisc = (t: Tipo, d: number): string =>
  d < 0
    ? r`El discriminante es negativo ($${d} < 0$), así que la cónica es ${UNA[t]}.`
    : d === 0
      ? r`El discriminante es cero, así que la cónica es ${UNA[t]}.`
      : r`El discriminante es positivo ($${d} > 0$), así que la cónica es ${UNA[t]}.`;

function conXY(rng: Rng, level: Level): { g: General; tipo: Tipo; eq: string } {
  const kind = rng.pick<Tipo>(['Elipse', 'Parábola', 'Hipérbola']);
  const lim = level === 1 ? 3 : level === 2 ? 4 : 5;
  const g = build(rng, kind, true, lim, level === 1 ? 3 : 6);
  return { g, tipo: tipoDe(g.A, g.B, g.C), eq: generalTex(g, ordenDe(rng, level)) };
}

function discriminante(rng: Rng, level: Level): Problem {
  const { g, tipo, eq } = conXY(rng, level);
  const d = disc(g.A, g.B, g.C);
  return {
    variant: 'discriminante',
    statement: r`Calcula el discriminante $B^{2} - 4AC$ de la ecuación${show(eq)}`,
    answer: ans.num(d),
    oracle: { kind: 'value', expr: `(${g.B})^2 - 4*(${g.A})*(${g.C})` },
    seconds: 50,
    hints: [
      r`$A$, $B$ y $C$ son los coeficientes de $x^{2}$, $xy$ y $y^{2}$, respectivamente, sin importar el orden en que estén escritos los términos.`,
      r`Si $C$ o $A$ es negativo, $-4AC$ se vuelve positivo: usa paréntesis al sustituir.`,
    ],
    solution: pasosDiscriminante(g, [step(conclusionDisc(tipo, d))]),
  };
}

function clasificarXY(rng: Rng, level: Level): Problem {
  const { g, tipo, eq } = conXY(rng, level);
  const d = disc(g.A, g.B, g.C);
  return {
    variant: 'clasificar-xy',
    statement: r`Usa el discriminante para clasificar la cónica${show(eq)}`,
    answer: ans.choice([...TIPOS], TIPOS.indexOf(tipo)),
    seconds: 70,
    hints: [
      r`Calcula $B^{2} - 4AC$ con los coeficientes de $x^{2}$, $xy$ y $y^{2}$.`,
      r`Si es negativo la cónica es una elipse; si es cero, una parábola; si es positivo, una hipérbola.`,
    ],
    solution: pasosDiscriminante(g, [step(conclusionDisc(tipo, d))], true),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor del parámetro k                                          */
/* -------------------------------------------------------------------------- */

function parametro(rng: Rng, level: Level): Problem {
  // A = m·p², C = m·q² (mismo signo) ⇒ 4AC = (2mpq)² es un cuadrado perfecto.
  const objetivo: 'Parábola' | 'Elipse' | 'Hipérbola' = level === 3 ? rng.pick(['Parábola', 'Elipse', 'Hipérbola']) : 'Parábola';
  let A = 1;
  let C = 1;
  let s = 2;
  for (let i = 0; i < 100; i++) {
    const sg = rng.sign();
    if (level === 1) {
      const m = rng.int(1, 3);
      A = sg * m;
      C = sg * m;
    } else {
      const m = rng.int(1, 2);
      const p = rng.int(1, 3);
      const q = rng.int(1, 3);
      if (objetivo !== 'Parábola' && p === q) continue; // evita A = C (con k = 0 sería circunferencia)
      A = sg * m * p * p;
      C = sg * m * q * q;
      if (Math.abs(A) > 12 || Math.abs(C) > 12) continue;
    }
    s = Math.round(Math.sqrt(4 * A * C));
    if (s * s !== 4 * A * C) continue;
    break;
  }
  // Términos lineales que mantienen no degenerada la parábola en k = ±s.
  let D = 1;
  let E = 1;
  let F = 1;
  for (let i = 0; i < 200; i++) {
    D = rng.int(-6, 6);
    E = rng.int(-6, 6);
    F = rng.int(-8, 8);
    const ok = [s, -s].every((k) => esReal({ A, B: k, C, D, E, F }));
    if (ok) break;
  }
  const eq = `${fmt.terms([[A, 'x^{2}'], [1, 'kxy'], [C, 'y^{2}'], [D, 'x'], [E, 'y'], [F, '']])} = 0`;
  const cuatroAC = 4 * A * C;

  let statement: string;
  let answer: Problem['answer'];
  let concl: string;
  let oracle: Problem['oracle'];
  if (objetivo === 'Parábola') {
    statement = r`Halla todos los valores de $k$ para los que la ecuación siguiente representa una parábola.${show(eq)}`;
    answer = ans.set([-s, s], { label: 'k' });
    oracle = { kind: 'roots', lhs: 'k^2', rhs: `${cuatroAC}`, var: 'k' };
    concl = r`Una parábola exige discriminante cero: $k^{2} - ${cuatroAC} = 0$, es decir, $k^{2} = ${cuatroAC}$, y por tanto $k = ${-s}$ o $k = ${s}$.`;
  } else if (objetivo === 'Elipse') {
    statement = r`Usa el discriminante para hallar todos los valores de $k$ con los que la gráfica de la ecuación siguiente es una elipse (cuando no es degenerada). Escribe la respuesta en notación de intervalos.${show(eq)}`;
    answer = ans.interval(`(${-s}, ${s})`);
    concl = r`Una elipse exige discriminante negativo: $k^{2} - ${cuatroAC} < 0$, es decir, $k^{2} < ${s * s}$. Eso ocurre cuando $|k| < ${s}$: $${fmt.interval(-s, s, false, false)}$.`;
  } else {
    statement = r`Usa el discriminante para hallar todos los valores de $k$ con los que la gráfica de la ecuación siguiente es una hipérbola. Escribe la respuesta en notación de intervalos.${show(eq)}`;
    answer = ans.interval(`(-inf, ${-s}) U (${s}, inf)`);
    concl = r`Una hipérbola exige discriminante positivo: $k^{2} - ${cuatroAC} > 0$, es decir, $k^{2} > ${s * s}$. Eso ocurre cuando $|k| > ${s}$: $${fmt.union(fmt.interval('-inf', -s, false, false), fmt.interval(s, 'inf', false, false))}$.`;
  }

  return {
    variant: 'parametro',
    statement,
    answer,
    oracle,
    seconds: 100,
    hints: [
      r`Escribe el discriminante $B^{2} - 4AC$ con $B = k$ y los valores de $A$ y $C$ de la ecuación.`,
      objetivo === 'Parábola'
        ? r`Una parábola corresponde a discriminante igual a cero: resuelve la ecuación en $k$.`
        : objetivo === 'Elipse'
          ? r`Plantea $k^{2} - 4AC < 0$ y recuerda que $k^{2} < a^{2}$ equivale a $-a < k < a$.`
          : r`Plantea $k^{2} - 4AC > 0$ y recuerda que $k^{2} > a^{2}$ equivale a $k < -a$ o $k > a$.`,
    ],
    solution: [
      step(
        r`Identifica $A$, $B$ y $C$. Aquí $B = k$ (el coeficiente de $xy$) y los otros dos son números.`,
        r`A = ${A}, \qquad B = k, \qquad C = ${C}`,
      ),
      step(
        r`Escribe el discriminante en función de $k$.`,
        r`B^{2} - 4AC = k^{2} - 4\cdot ${fmt.paren(A)}\cdot ${fmt.paren(C)} = k^{2} - ${cuatroAC}`,
        { prompt: r`¿Cuánto vale $4AC$?`, answer: ans.num(cuatroAC) },
      ),
      step(concl),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conicas/clasificar-conicas',

  lesson: {
    intro: r`Las cónicas (circunferencia, elipse, parábola e hipérbola) se pueden escribir todas con una misma ecuación de segundo grado en $x$ e $y$. Para saber de cuál se trata no hace falta graficarla ni completar cuadrados: basta mirar los coeficientes de los términos cuadráticos. Con un truco, el discriminante $B^{2} - 4AC$, funciona incluso cuando la cónica está inclinada y aparece el término $xy$.`,

    visual: {
      text: r`Cada figura muestra una cónica con su ecuación; fíjate en los coeficientes \morado{$A$ y $C$} de $x^{2}$ y de $y^{2}$.

La \azul{elipse} ($4x^{2} + 9y^{2} - 36 = 0$) y la circunferencia ($x^{2} + y^{2} - 4 = 0$) tienen $A$ y $C$ con el \azul{mismo signo}. La \rojo{hipérbola} ($4x^{2} - 9y^{2} - 36 = 0$) los tiene con \rojo{signos opuestos}. La \verde{parábola} ($x^{2} - 4y = 0$) solo tiene \verde{un cuadrado}. Y cuando aparece \naranja{el término $xy$}, la curva se inclina: ahí manda el discriminante.`,
      figures: [
        {
          figure: graph({
            x: [-6, 6],
            y: [-4, 4],
            equalAspect: true,
            implicit: [
              { expr: '4x^2 + 9y^2 - 36', color: 'azul' },
              { expr: 'x^2 + y^2 - 4', color: 'morado' },
            ],
            alt: 'Una elipse azul alargada en horizontal y una circunferencia morada más pequeña dentro de ella, ambas centradas en el origen.',
          }),
          caption: r`\azul{Elipse}: $A = 4$ y $C = 9$, mismo signo y distintos. \morado{Circunferencia}: $A = C = 1$.`,
        },
        {
          figure: graph({
            x: [-8, 8],
            y: [-5, 5],
            equalAspect: true,
            implicit: [{ expr: '4x^2 - 9y^2 - 36', color: 'rojo' }],
            alt: 'Una hipérbola roja con dos ramas, una a la izquierda y otra a la derecha del origen.',
          }),
          caption: r`\rojo{Hipérbola}: $A = 4$ y $C = -9$ tienen signos opuestos, así que $AC < 0$.`,
        },
        {
          figure: graph({
            x: [-6, 6],
            y: [-2, 7],
            equalAspect: true,
            implicit: [{ expr: 'x^2 - 4y', color: 'verde' }],
            alt: 'Una parábola verde con vértice en el origen que abre hacia arriba.',
          }),
          caption: r`\verde{Parábola}: $A = 1$ y $C = 0$. Falta el término $y^{2}$, así que $AC = 0$.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-4, 4],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + x*y + y^2 - 3', color: 'naranja' }],
            alt: 'Una elipse naranja inclinada, con su eje largo a lo largo de la diagonal que baja de izquierda a derecha.',
          }),
          caption: r`\naranja{Elipse inclinada}: $x^{2} + xy + y^{2} - 3 = 0$ tiene $B^{2} - 4AC = 1 - 4 = -3 < 0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Toda cónica se puede escribir con una ecuación de segundo grado que tiene un término con equis al cuadrado, otro con ye al cuadrado y, a veces, uno con equis por ye. ' +
        'Para reconocerla no necesitas dibujarla. Primero mira si hay término de equis por ye. Si no lo hay, compara los dos números que acompañan a los cuadrados. ' +
        'Si son iguales, es una circunferencia. Si tienen el mismo signo pero son distintos, es una elipse. Si tienen signos opuestos, es una hipérbola. ' +
        'Y si falta uno de los dos cuadrados, es una parábola. ' +
        'Si sí hay término de equis por ye, la curva está inclinada, y usas el discriminante: el número que acompaña a equis por ye, elevado al cuadrado, menos cuatro veces el producto de los otros dos coeficientes cuadráticos. ' +
        'Si sale negativo, elipse. Si sale cero, parábola. Si sale positivo, hipérbola. ' +
        'Piensa en un semáforo: negativo, cero y positivo, elipse, parábola e hipérbola, en ese orden.',
      mnemonic: 'Negativo, cero, positivo: elipse, parábola, hipérbola.',
      selfTalk: '¿Cómo reconocerías una hipérbola sin dibujarla si la ecuación no tiene término con equis por ye? ¿Y si lo tuviera?',
    },

    reading: {
      text: r`**Definición.** Toda ecuación de la forma
$$Ax^{2} + Bxy + Cy^{2} + Dx + Ey + F = 0,$$
con $A$, $B$ y $C$ no todos cero, representa una cónica (posiblemente degenerada: un punto, una o dos rectas o ningún punto real). Su **discriminante** es $B^{2} - 4AC$.

**Procedimiento.** Si la cónica no es degenerada:

1. Identifica $A$, $B$ y $C$ (un término que falta tiene coeficiente $0$).
2. Calcula $B^{2} - 4AC$.
3. Si es negativo, es una **elipse** (una **circunferencia** si además $B = 0$ y $A = C$).
4. Si es cero, es una **parábola**.
5. Si es positivo, es una **hipérbola**.

**Caso $B = 0$.** El discriminante vale $-4AC$ y el criterio se lee directo: $AC > 0$ con $A \neq C$ es elipse, $A = C$ circunferencia, $AC = 0$ parábola y $AC < 0$ hipérbola.

**Notas.**

- El discriminante no cambia al rotar los ejes, por eso sirve aunque la cónica esté inclinada.
- Una ecuación como $x^{2} + y^{2} + 1 = 0$ o $x^{2} - y^{2} = 0$ cumple el criterio pero es degenerada; en este tema se supone que no lo es.`,
      terms: [
        { term: 'Ecuación general de segundo grado', def: r`$Ax^{2} + Bxy + Cy^{2} + Dx + Ey + F = 0$; contiene todas las cónicas.` },
        { term: 'Discriminante', def: r`El número $B^{2} - 4AC$; su signo decide si la cónica es elipse, parábola o hipérbola.` },
        { term: 'Cónica degenerada', def: r`Caso en que la ecuación describe un punto, rectas o ningún punto real, en lugar de una curva de las cuatro clásicas.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora la ecuación $ax^{2} + bxy + y^{2} + 2x - 3 = 0$ moviendo los deslizadores $a$ y $b$. Antes de cada cambio, **calcula** $b^{2} - 4a$ y **predice** qué cónica verás; luego comprueba. Consigue estas tres cosas: 1) una elipse; 2) una hipérbola; 3) una parábola. Después busca otro valor de $a$ que también dé parábola (con otro $b$). ¿Cómo se relacionan $b$ y $a$ en cada parábola que encontraste?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 4, step: 1, value: 1 },
          { name: 'b', label: 'b', min: -6, max: 6, step: 1, value: 0 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          implicit: [{ expr: 'a*x^2 + b*x*y + y^2 + 2x - 3', color: 'azul' }],
          alt: 'Una cónica azul cuya forma cambia al mover los deslizadores: elipse, parábola o hipérbola según el valor de b al cuadrado menos cuatro veces a.',
        }),
        readouts: [{ label: r`Discriminante $b^{2} - 4a$`, expr: 'b^2 - 4a', decimals: 0 }],
        prompt: r`Si el discriminante es negativo verás una elipse, si es cero una parábola y si es positivo una hipérbola. Fíjate que $a$ y $b$ cambian la inclinación y el alargamiento, pero el tipo lo decide solo el signo de $b^{2} - 4a$.`,
      },
    },

    formulas: [
      r`Ax^{2} + Bxy + Cy^{2} + Dx + Ey + F = 0`,
      r`B^{2} - 4AC < 0 \Rightarrow \text{elipse (o circunferencia)}`,
      r`B^{2} - 4AC = 0 \Rightarrow \text{parábola}`,
      r`B^{2} - 4AC > 0 \Rightarrow \text{hipérbola}`,
    ],

    mistakes: [
      {
        wrong: r`$2x^{2} - 3y^{2} = 6$ es una elipse «porque tiene $x^{2}$ y $y^{2}$».`,
        right: r`Es una hipérbola: $A = 2$ y $C = -3$ tienen signos opuestos.`,
        why: r`Que aparezcan los dos cuadrados no basta; hay que mirar el **signo** de cada coeficiente. Si al pasar todo a un lado quedan con signos distintos, es hipérbola.`,
      },
      {
        wrong: r`Para $2x^{2} + 3xy - y^{2} + x = 0$: $B^{2} - 4AC = 9 - 4(2)(1) = 1$.`,
        right: r`$B^{2} - 4AC = 9 - 4(2)(-1) = 17$.`,
        why: r`Se olvidó el signo de $C = -1$. Escribe $A$, $B$ y $C$ con su signo y sustitúyelos entre paréntesis.`,
      },
      {
        wrong: r`$x^{2} + xy + y^{2} = 3$ «no es una elipse porque tiene término $xy$».`,
        right: r`Como $B^{2} - 4AC = 1 - 4 = -3 < 0$, es una elipse inclinada.`,
        why: r`El término $xy$ solo indica que la cónica está girada; no cambia su tipo. Lo decide el discriminante.`,
      },
    ],

    realWorld: r`Las órbitas de planetas y cometas son cónicas, y saber si una trayectoria es elipse, parábola o hipérbola dice si el objeto queda atrapado por el Sol o escapa.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['sin-xy', 'discriminante', 'clasificar-xy'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'discriminante':
        return discriminante(rng, level);
      case 'clasificar-xy':
        return clasificarXY(rng, level);
      case 'parametro':
        return parametro(rng, level);
      default:
        return sinXY(rng, level);
    }
  },
});
