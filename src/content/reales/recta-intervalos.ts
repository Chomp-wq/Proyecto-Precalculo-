/**
 * Recta numérica e intervalos: traducir entre desigualdades, notación de intervalos
 * y gráfica en la recta numérica.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, numberline, table } from '@/content/kit';
import type { ChoiceOption, ColorName, Figure, Level, NumberLineSpec, Problem, Rng } from '@/core/types';

const VARIANTS = ['a-intervalo', 'a-desigualdad', 'a-grafica', 'contar-enteros'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Conjuntos de la recta: uno o dos tramos                                    */
/* -------------------------------------------------------------------------- */

/** Un tramo: `null` en un extremo significa que no está acotado. */
interface Piece {
  lo: number | null;
  hi: number | null;
  lc: boolean;
  hc: boolean;
}
type RSet = Piece[];

const piece = (lo: number | null, hi: number | null, lc: boolean, hc: boolean): Piece => ({
  lo,
  hi,
  lc: lo === null ? false : lc,
  hc: hi === null ? false : hc,
});

const key = (s: RSet): string => JSON.stringify(s);
const N = (x: number): string => fmt.num(x);

/** Desigualdad de un tramo en LaTeX. */
function ineqPiece(p: Piece): string {
  if (p.lo !== null && p.hi !== null) return `${N(p.lo)} ${p.lc ? '\\le' : '<'} x ${p.hc ? '\\le' : '<'} ${N(p.hi)}`;
  if (p.lo !== null) return `x ${p.lc ? '\\ge' : '>'} ${N(p.lo)}`;
  return `x ${p.hc ? '\\le' : '<'} ${N(p.hi as number)}`;
}
const ineqTex = (s: RSet): string => s.map(ineqPiece).join(r`\quad \text{o} \quad `);

function intervalPiece(p: Piece): string {
  return fmt.interval(p.lo === null ? '-inf' : p.lo, p.hi === null ? 'inf' : p.hi, p.lc, p.hc);
}
const intervalTex = (s: RSet): string => fmt.union(...s.map(intervalPiece));
const intervalEx = (s: RSet): string =>
  ex.union(...s.map((p) => ex.interval(p.lo === null ? '-inf' : p.lo, p.hi === null ? 'inf' : p.hi, p.lc, p.hc)));

/** Cómo se dice un número en una descripción (accesible). */
const say = (x: number): string => (x < 0 ? `menos ${Math.abs(x)}` : `${x}`);

function altOf(s: RSet): string {
  const parts = s.map((p) => {
    const circ = (c: boolean): string => (c ? 'círculo lleno' : 'círculo vacío');
    if (p.lo !== null && p.hi !== null) return `de ${say(p.lo)} (${circ(p.lc)}) a ${say(p.hi)} (${circ(p.hc)})`;
    if (p.lo !== null) return `desde ${say(p.lo)} (${circ(p.lc)}) hacia la derecha, sin fin`;
    return `desde ${say(p.hi as number)} (${circ(p.hc)}) hacia la izquierda, sin fin`;
  });
  return `Recta numérica con el tramo sombreado en azul ${parts.join(', y ')}.`;
}

/** Figura de la recta con los extremos rotulados. */
function figureOf(s: RSet, color: ColorName = 'azul'): NumberLineSpec {
  const ends: number[] = [];
  for (const p of s) {
    if (p.lo !== null) ends.push(p.lo);
    if (p.hi !== null) ends.push(p.hi);
  }
  const lo = Math.min(...ends);
  const hi = Math.max(...ends);
  const pad = ends.length === 1 ? 4 : 3;
  return numberline({
    range: [Math.floor(lo) - pad, Math.ceil(hi) + pad],
    intervals: s.map((p) => ({
      from: p.lo === null ? ('-inf' as const) : p.lo,
      to: p.hi === null ? ('inf' as const) : p.hi,
      fromClosed: p.lc,
      toClosed: p.hc,
      color,
    })),
    points: s.flatMap((p) => {
      const out: { x: number; label: string; open: boolean; color: typeof color }[] = [];
      if (p.lo !== null) out.push({ x: p.lo, label: N(p.lo), open: !p.lc, color });
      if (p.hi !== null) out.push({ x: p.hi, label: N(p.hi), open: !p.hc, color });
      return out;
    }),
    alt: altOf(s),
  });
}

/** Extremos finitos con su pertenencia, de izquierda a derecha. */
function endpoints(s: RSet): { x: number; closed: boolean }[] {
  return s.flatMap((p) => {
    const out: { x: number; closed: boolean }[] = [];
    if (p.lo !== null) out.push({ x: p.lo, closed: p.lc });
    if (p.hi !== null) out.push({ x: p.hi, closed: p.hc });
    return out;
  });
}

/** Reflexión respecto a 0 (error típico: confundir los signos). */
function reflect(s: RSet): RSet {
  return s
    .map((p) => piece(p.hi === null ? null : -p.hi, p.lo === null ? null : -p.lo, p.hc, p.lc))
    .reverse();
}

/** Las otras tres opciones «parecidas»: mismo esquema, otra inclusión o dirección. */
function lookalikes(s: RSet): RSet[] {
  const flip = (c: boolean): boolean => !c;
  const out: RSet[] = [];
  if (s.length === 2) {
    const [a, b] = s;
    out.push([piece(a.lo, a.hi, a.lc, flip(a.hc)), b], [a, piece(b.lo, b.hi, flip(b.lc), b.hc)], [piece(a.lo, a.hi, a.lc, flip(a.hc)), piece(b.lo, b.hi, flip(b.lc), b.hc)]);
    // También el «hueco» entre los dos tramos, un error frecuente.
    out.push([piece(a.hi, b.lo, a.hc, b.lc)]);
    return out;
  }
  const p = s[0];
  if (p.lo !== null && p.hi !== null) {
    out.push([piece(p.lo, p.hi, flip(p.lc), p.hc)], [piece(p.lo, p.hi, p.lc, flip(p.hc))], reflect(s), [piece(p.lo, p.hi, flip(p.lc), flip(p.hc))]);
  } else if (p.lo !== null) {
    out.push([piece(p.lo, null, flip(p.lc), false)], [piece(null, p.lo, false, p.lc)], [piece(null, p.lo, false, flip(p.lc))], reflect(s));
  } else {
    const h = p.hi as number;
    out.push([piece(null, h, false, flip(p.hc))], [piece(h, null, p.hc, false)], [piece(h, null, flip(p.hc), false)], reflect(s));
  }
  return out;
}

/** Correcta + tres parecidas, todas distintas. */
function fourSets(s: RSet): RSet[] {
  const seen = new Set([key(s)]);
  const out: RSet[] = [s];
  for (const c of lookalikes(s)) {
    if (out.length >= 4) break;
    if (seen.has(key(c))) continue;
    // Un tramo mal formado (extremos al revés) no se muestra.
    if (c.some((p) => p.lo !== null && p.hi !== null && p.lo >= p.hi)) continue;
    seen.add(key(c));
    out.push(c);
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Generador de conjuntos por nivel                                           */
/* -------------------------------------------------------------------------- */

function genSet(g: Rng, level: Level): RSet {
  if (level === 1) {
    if (g.bool(0.55)) {
      const a = g.intNZ(-6, 6);
      const c = g.bool();
      return g.bool() ? [piece(a, null, c, false)] : [piece(null, a, false, c)];
    }
    const lo = g.int(-6, 2);
    const c = g.bool();
    return [piece(lo, lo + g.int(2, 6), c, c)];
  }
  if (level === 2) {
    if (g.bool(0.6)) {
      const lo = g.int(-7, 3);
      return [piece(lo, lo + g.int(2, 7), g.bool(), g.bool())];
    }
    const a = g.intNZ(-6, 6);
    const c = g.bool();
    return g.bool() ? [piece(a, null, c, false)] : [piece(null, a, false, c)];
  }
  if (g.bool(0.5)) {
    const a = g.int(-6, 1);
    const b = a + g.int(2, 6);
    return [piece(null, a, false, g.bool()), piece(b, null, g.bool(), false)];
  }
  const half = (): number => g.int(-6, 3) + (g.bool() ? 0.5 : 0);
  const lo = half();
  const hi = lo + g.int(2, 6) + (g.bool() ? 0.5 : 0);
  return [piece(lo, hi, g.bool(), g.bool())];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: a notación de intervalos                                       */
/* -------------------------------------------------------------------------- */

function aIntervalo(rng: Rng, level: Level): Problem {
  const s = genSet(rng, level);
  const fromGraph = level > 1 && rng.bool();
  const ends = endpoints(s);
  const unbounded = s.some((p) => p.lo === null || p.hi === null);
  const first = ends[0];

  const bullets = ends
    .map((e) => `- $${N(e.x)}$: ${e.closed ? 'sí se incluye (≤, ≥ o círculo lleno), así que va con **corchete**' : 'no se incluye (<, > o círculo vacío), así que va con **paréntesis**'}.`)
    .join('\n');

  return {
    variant: 'a-intervalo',
    statement: fromGraph
      ? r`Escribe en notación de intervalos el conjunto de números que representa la gráfica.`
      : r`Escribe en notación de intervalos el conjunto de números $x$ que cumplen $${ineqTex(s)}$.`,
    figure: fromGraph ? figureOf(s) : undefined,
    answer: ans.interval(intervalEx(s)),
    seconds: s.length === 2 ? 70 : 45,
    hints: [
      r`Una desigualdad estricta ($<$, $>$) o un círculo vacío significa que el extremo **no** se incluye: paréntesis. Con $\le$, $\ge$ o un círculo lleno sí se incluye: corchete.`,
      unbounded
        ? r`Cuando el conjunto sigue sin fin hacia un lado se usa $\infty$ o $-\infty$, y el infinito siempre lleva paréntesis.`
        : r`Escribe primero el extremo de la izquierda y después el de la derecha.`,
    ],
    solution: [
      step(
        fromGraph
          ? r`Lee la gráfica: ${s.length === 2 ? 'hay dos tramos sombreados' : 'hay un tramo sombreado'} y los extremos están rotulados.`
          : r`Lee la desigualdad e identifica los extremos y hacia dónde se extiende el conjunto.`,
        undefined,
        { prompt: s.length === 2 ? r`¿Cuál es el extremo del tramo de la izquierda?` : unbounded ? r`¿Cuál es el único extremo finito del conjunto?` : r`¿Cuál es el extremo izquierdo?`, answer: ans.num(first.x) },
      ),
      step(r`Decide para cada extremo si pertenece o no al conjunto:

${bullets}${unbounded ? '\n- El infinito nunca se alcanza: siempre va con **paréntesis**.' : ''}`),
      step(r`Escribe el intervalo: extremo izquierdo, coma, extremo derecho${s.length === 2 ? r`, y une los dos tramos con $\cup$` : ''}.`, intervalTex(s)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: a desigualdad (opción múltiple)                                */
/* -------------------------------------------------------------------------- */

function aDesigualdad(rng: Rng, level: Level): Problem {
  const s = genSet(rng, level);
  const fromGraph = level > 1 && rng.bool();
  const sets = fourSets(s);
  const options = sets.map((x) => `$${ineqTex(x)}$`);
  const ends = endpoints(s);
  const lines = ends
    .map((e) => `- ${e.closed ? 'Corchete' : 'Paréntesis'} (o círculo ${e.closed ? 'lleno' : 'vacío'}) en $${N(e.x)}$: ${e.closed ? 'se incluye, así que la desigualdad es $\\le$ o $\\ge$' : 'no se incluye, así que la desigualdad es $<$ o $>$'}.`)
    .join('\n');
  return {
    variant: 'a-desigualdad',
    statement: fromGraph
      ? r`¿Qué desigualdad describe el conjunto de números que representa la gráfica?`
      : r`¿Qué desigualdad describe a los números $x$ del intervalo $${intervalTex(s)}$?`,
    figure: fromGraph ? figureOf(s) : undefined,
    answer: ans.choice(options, 0),
    seconds: 40,
    hints: [
      r`Un paréntesis (o un círculo vacío) corresponde a $<$ o $>$; un corchete (o un círculo lleno), a $\le$ o $\ge$.`,
      r`Fíjate también hacia dónde se extiende el conjunto: ¿hacia la derecha (números mayores) o hacia la izquierda (menores)?`,
    ],
    solution: [
      step(fromGraph ? r`Lee la gráfica: ubica los extremos y mira si cada círculo está vacío o lleno.` : r`Lee el intervalo: ubica los extremos y mira si cada uno lleva paréntesis o corchete.`),
      step(r`Traduce cada extremo:

${lines}`, undefined,{ prompt: r`¿El número $${N(ends[0].x)}$ pertenece al conjunto?`, answer: ans.trueFalse(ends[0].closed) }),
      step(r`Junta todo en una desigualdad:`, ineqTex(s)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: a gráfica (opción múltiple con figuras)                        */
/* -------------------------------------------------------------------------- */

function aGrafica(rng: Rng, level: Level): Problem {
  const s = genSet(rng, level);
  const fromInterval = level > 1 && rng.bool();
  const sets = fourSets(s);
  const options: ChoiceOption[] = sets.map((x) => ({ figure: figureOf(x) }));
  const ends = endpoints(s);
  const lines = ends
    .map((e) => `- $${N(e.x)}$: ${e.closed ? 'se incluye, así que lleva círculo **lleno**' : 'no se incluye, así que lleva círculo **vacío**'}.`)
    .join('\n');
  const correctFigure: Figure = figureOf(s);
  return {
    variant: 'a-grafica',
    statement: fromInterval
      ? r`¿Cuál gráfica representa el intervalo $${intervalTex(s)}$?`
      : r`¿Cuál gráfica representa el conjunto de números $x$ que cumplen $${ineqTex(s)}$?`,
    answer: ans.choice(options, 0),
    seconds: 40,
    hints: [
      r`Primero ubica los extremos en la recta. Después decide si cada círculo va vacío (extremo no incluido) o lleno (incluido).`,
      s.some((p) => p.lo === null || p.hi === null)
        ? r`Sombrea hacia donde crece (derecha) o decrece (izquierda) el conjunto, con una flecha porque no termina.`
        : r`Sombrea solo el tramo que queda entre los dos extremos.`,
    ],
    solution: [
      step(fromInterval ? r`Lee el intervalo: ubica los extremos y mira si llevan paréntesis o corchete.` : r`Lee la desigualdad: ubica los extremos y mira si el signo incluye la igualdad.`),
      step(r`Decide el círculo de cada extremo:

${lines}`, undefined, { prompt: r`¿El número $${N(ends[0].x)}$ pertenece al conjunto?`, answer: ans.trueFalse(ends[0].closed) }),
      step(r`Sombrea el tramo correspondiente: esta es la gráfica correcta.`, undefined, undefined, correctFigure),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: contar enteros                                                 */
/* -------------------------------------------------------------------------- */

function contarEnteros(rng: Rng, level: Level): Problem {
  let p: Piece = piece(-2, 3, true, true);
  let ints: number[] = [];
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      const lo = rng.int(-5, 1);
      p = piece(lo, lo + rng.int(3, 7), true, true);
    } else if (level === 2) {
      const lo = rng.int(-6, 2);
      p = piece(lo, lo + rng.int(3, 8), rng.bool(), rng.bool());
    } else {
      const lo = rng.int(-6, 2) + (rng.bool() ? 0.5 : 0);
      p = piece(lo, lo + rng.int(3, 7) + (rng.bool() ? 0.5 : 0), rng.bool(), rng.bool());
    }
    const lo = p.lo as number;
    const hi = p.hi as number;
    ints = [];
    for (let k = Math.floor(lo) - 1; k <= Math.ceil(hi) + 1; k++) {
      if ((k > lo || (p.lc && k === lo)) && (k < hi || (p.hc && k === hi))) ints.push(k);
    }
    if (ints.length >= 3 && ints.length <= 12 && (level !== 3 || !Number.isInteger(lo) || !Number.isInteger(hi) || rng.bool(0.2))) break;
  }
  const s: RSet = [p];
  const useInterval = rng.bool();
  const lo = p.lo as number;
  const hi = p.hi as number;
  const first = ints[0];
  const last = ints[ints.length - 1];
  const why = (v: number, edge: number, closed: boolean, side: 'min' | 'max'): string =>
    Number.isInteger(edge) && !closed
      ? `$${N(edge)}$ no se incluye, así que el ${side === 'min' ? 'menor' : 'mayor'} entero que sí cuenta es $${N(v)}$.`
      : Number.isInteger(edge)
        ? `$${N(edge)}$ sí se incluye y es entero, así que es el ${side === 'min' ? 'menor' : 'mayor'}.`
        : `$${N(edge)}$ no es entero; el ${side === 'min' ? 'primer' : 'último'} entero ${side === 'min' ? 'a su derecha' : 'a su izquierda'} es $${N(v)}$.`;
  return {
    variant: 'contar-enteros',
    statement: useInterval
      ? r`¿Cuántos números **enteros** pertenecen al intervalo $${intervalTex(s)}$?`
      : r`¿Cuántos números **enteros** $x$ cumplen $${ineqTex(s)}$?`,
    answer: ans.num(ints.length),
    seconds: 60,
    hints: [
      r`Un extremo abierto no cuenta aunque sea un entero; uno cerrado sí cuenta.`,
      r`Escribe la lista de enteros del conjunto, de menor a mayor, y cuéntalos.`,
    ],
    solution: [
      step(
        r`Encuentra el menor y el mayor entero del conjunto, respetando los extremos. ${why(first, lo, p.lc, 'min')} ${why(last, hi, p.hc, 'max')}`,
        undefined,
        { prompt: r`¿Cuál es el menor entero que pertenece al conjunto?`, answer: ans.num(first) },
      ),
      step(r`Escribe todos los enteros desde $${first}$ hasta $${last}$.`, ints.map((k) => N(k)).join(', ')),
      step(r`Cuéntalos: hay $${last} - ${fmt.paren(first)} + 1 = ${ints.length}$ números.`, `${ints.length}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reales/recta-intervalos',

  lesson: {
    intro: r`Un **intervalo** es un tramo de la recta numérica. Se puede describir de tres formas equivalentes: con una desigualdad ($-2 < x \le 3$), con notación de intervalos ($(-2, 3]$) y con su gráfica, un tramo sombreado con círculos en los extremos. Pasar con soltura de una a otra es el lenguaje con el que, más adelante, se escriben las soluciones de las desigualdades y el dominio de las funciones.`,

    visual: {
      text: r`En cada figura, el tramo sombreado es el conjunto. Un círculo **vacío** significa que el extremo **no** está incluido (desigualdad estricta, paréntesis); un círculo **lleno** significa que **sí** (con $\le$ o $\ge$, corchete). Una flecha indica que el conjunto sigue sin fin y ahí el infinito siempre lleva paréntesis.

$$\azul{-2} < x \le \rojo{3} \quad\Longleftrightarrow\quad (\azul{-2}, \rojo{3}]$$

Compara con la primera figura: en \azul{$-2$} el círculo está vacío y por eso el paréntesis; en \rojo{$3$} está lleno y por eso el corchete. La tabla final resume las cinco formas más comunes.`,
      figures: [
        {
          figure: numberline({
            range: [-5, 6],
            intervals: [{ from: -2, to: 3, fromClosed: false, toClosed: true, color: 'azul' }],
            points: [
              { x: -2, label: r`-2`, open: true, color: 'azul' },
              { x: 3, label: r`3`, color: 'rojo' },
            ],
            alt: `Recta numérica con el tramo de menos dos a tres sombreado en azul, con círculo vacío en menos dos y círculo lleno en tres.`,
          }),
          caption: r`$-2 < x \le 3$, es decir, $(-2, 3]$: círculo vacío en $-2$ y lleno en $3$.`,
        },
        {
          figure: numberline({
            range: [-3, 6],
            intervals: [{ from: 1, to: 'inf', fromClosed: true, color: 'verde' }],
            points: [{ x: 1, label: r`1`, color: 'verde' }],
            alt: `Recta numérica con el tramo desde uno hacia la derecha, sin fin, sombreado en verde, con círculo lleno en uno.`,
          }),
          caption: r`$x \ge 1$, es decir, $[1, \infty)$: la flecha sigue sin fin y el $\infty$ lleva paréntesis.`,
        },
        {
          figure: numberline({
            range: [-5, 3],
            intervals: [{ from: '-inf', to: -1, toClosed: false, color: 'rojo' }],
            points: [{ x: -1, label: r`-1`, open: true, color: 'rojo' }],
            alt: `Recta numérica con el tramo desde menos uno hacia la izquierda, sin fin, sombreado en rojo, con círculo vacío en menos uno.`,
          }),
          caption: r`$x < -1$, es decir, $(-\infty, -1)$: círculo vacío en $-1$, flecha hacia la izquierda.`,
        },
        {
          figure: table({
            headers: [r`Desigualdad`, r`Intervalo`, r`Círculos`],
            rows: [
              [r`$a < x < b$`, r`$(a, b)$`, r`vacío y vacío`],
              [r`$a \le x \le b$`, r`$[a, b]$`, r`lleno y lleno`],
              [r`$a \le x < b$`, r`$[a, b)$`, r`lleno y vacío`],
              [r`$x > a$`, r`$(a, \infty)$`, r`vacío y flecha`],
              [r`$x \le b$`, r`$(-\infty, b]$`, r`flecha y lleno`],
            ],
            alt: `Tabla que relaciona cinco tipos de desigualdad con su intervalo y con el tipo de círculos de la gráfica.`,
          }),
          caption: r`Paréntesis y círculo vacío: no se incluye. Corchete y círculo lleno: sí se incluye.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina la recta numérica como una calle con todos los números. Un intervalo es un tramo de esa calle, y hay tres idiomas para describirlo: una desigualdad, la notación de intervalos y un dibujo. ' +
        'Tomemos el tramo que va de menos dos a tres. En desigualdad dices: equis es mayor que menos dos y menor o igual que tres. En el dibujo pones un círculo vacío en menos dos, porque ese punto no cuenta, y un círculo lleno en tres, porque ese sí cuenta. En notación de intervalos abres con paréntesis, escribes menos dos, coma, tres, y cierras con corchete. ' +
        'La regla fácil: paréntesis y círculo vacío van con mayor que o menor que a secas; corchete y círculo lleno van con mayor o igual y menor o igual. ' +
        'Y cuando el tramo no termina, como todos los números mayores que uno, usas infinito. El infinito siempre lleva paréntesis, porque nunca se alcanza.',
      mnemonic: 'Paréntesis y círculo vacío: se asoma pero no entra. Corchete y círculo lleno: ahí sí cuenta.',
      selfTalk: '¿Cómo le explicarías a alguien la diferencia entre el intervalo que empieza en uno con paréntesis y el que empieza en uno con corchete?',
    },

    reading: {
      text: r`**Definición.** Un **intervalo** es un conjunto de números reales que contiene a todos los números comprendidos entre dos extremos. Para $a < b$:

- $(a, b) = \{x \mid a < x < b\}$ (abierto) y $[a, b] = \{x \mid a \le x \le b\}$ (cerrado).
- $[a, b) = \{x \mid a \le x < b\}$ y $(a, b] = \{x \mid a < x \le b\}$ (semiabiertos).
- $(a, \infty) = \{x \mid x > a\}$ y $[a, \infty) = \{x \mid x \ge a\}$.
- $(-\infty, b) = \{x \mid x < b\}$ y $(-\infty, b] = \{x \mid x \le b\}$.
- $(-\infty, \infty) = \R$.

**Procedimiento.** Para traducir entre desigualdad, intervalo y gráfica:

1. Identifica los extremos y si cada uno pertenece al conjunto: $<$ y $>$ no lo incluyen (paréntesis, círculo vacío); $\le$ y $\ge$ sí lo incluyen (corchete, círculo lleno).
2. Escribe el extremo izquierdo y luego el derecho, con el símbolo de apertura y el de cierre que correspondan.
3. Si el conjunto no está acotado por un lado, usa $-\infty$ o $\infty$, siempre con paréntesis.
4. En la gráfica, sombrea el tramo y marca cada extremo finito con su círculo.

**Notas.**

- $\infty$ y $-\infty$ no son números reales: nunca se «incluyen».
- Si el conjunto tiene dos partes, como $x < -1$ o $x \ge 4$, se escribe uniendo los intervalos con $\cup$: $(-\infty, -1) \cup [4, \infty)$. La unión de intervalos se estudia a fondo en el siguiente tema.
- $(a, b)$ también se usa para un punto del plano; el contexto indica de cuál se trata.`,
      terms: [
        { term: 'Intervalo', def: r`Conjunto de todos los números reales entre dos extremos, con o sin ellos.` },
        { term: 'Extremo', def: r`Número donde empieza o termina un intervalo; puede pertenecer al conjunto (corchete) o no (paréntesis).` },
        { term: 'Desigualdad estricta', def: r`La que usa $<$ o $>$ y por eso no incluye el extremo.` },
      ],
    },

    kinesthetic: {
      activity: r`Dibuja en papel una recta numérica con marcas de $-5$ a $5$. 1) Para cada desigualdad, **predice** cómo se verá y luego sombrea, marca los círculos y escribe el intervalo: $x > 1$, $x \le -2$ y $-3 \le x < 2$. 2) Pide a alguien que te dicte un intervalo, como $(-4, 1]$, y escribe la desigualdad y dibuja la gráfica. 3) En la exploración, mueve $a$ y $b$: el círculo vacío en $a$ y el lleno en $b$ forman el intervalo $(a, b]$. Escribe la desigualdad de cada posición y cuenta cuántos enteros caben.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 0, step: 1, value: -2 },
          { name: 'b', label: 'b', min: 1, max: 5, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-2, 2],
          segments: [{ from: ['a', 0], to: ['b', 0], color: 'azul' }],
          points: [
            { x: 'a', y: 0, label: r`a`, open: true, color: 'azul' },
            { x: 'b', y: 0, label: r`b`, color: 'rojo' },
          ],
          alt: `Recta horizontal con un segmento azul entre los puntos a y b; el punto a es un círculo vacío y el punto b un círculo lleno.`,
        }),
        readouts: [
          { label: r`Longitud $b - a$`, expr: 'b - a', decimals: 0 },
          { label: r`Punto medio`, expr: '(a + b)/2', decimals: 1 },
        ],
        prompt: r`El círculo vacío en \azul{$a$} no incluye ese punto y el lleno en \rojo{$b$} sí: es el intervalo $(a, b]$, es decir, $a < x \le b$. Mueve los deslizadores y escribe cada vez la desigualdad.`,
      },
    },

    formulas: [
      r`a < x < b \iff x \in (a, b)`,
      r`a \le x \le b \iff x \in [a, b]`,
      r`x \ge a \iff x \in [a, \infty) \qquad x < b \iff x \in (-\infty, b)`,
    ],

    mistakes: [
      {
        wrong: r`$x \le 3$ se escribe $(-\infty, 3)$`,
        right: r`$x \le 3$ se escribe $(-\infty, 3]$`,
        why: r`El signo $\le$ sí incluye al $3$, así que el extremo va con corchete. Solo $<$ lleva paréntesis.`,
      },
      {
        wrong: r`$x > 2$ se escribe $(2, \infty]$`,
        right: r`$x > 2$ se escribe $(2, \infty)$`,
        why: r`$\infty$ no es un número real y nunca se alcanza: siempre lleva paréntesis.`,
      },
      {
        wrong: r`$-1 < x \le 4$ se escribe $(4, -1]$`,
        right: r`$-1 < x \le 4$ se escribe $(-1, 4]$`,
        why: r`En un intervalo el extremo menor (el de la izquierda en la recta) va primero.`,
      },
    ],

    realWorld: r`Los intervalos describen «cuánto es aceptable»: una temperatura entre $20$ y $25$ grados, un presupuesto de al menos $100$ pesos o un tiempo menor que $30$ minutos. En cálculo describen dominios y soluciones de desigualdades.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'a-desigualdad':
        return aDesigualdad(rng, level);
      case 'a-grafica':
        return aGrafica(rng, level);
      case 'contar-enteros':
        return contarEnteros(rng, level);
      default:
        return aIntervalo(rng, level);
    }
  },
});
