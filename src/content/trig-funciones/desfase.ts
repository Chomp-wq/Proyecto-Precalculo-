/**
 * y = a·sen(b(x − c)) + d: amplitud, periodo, desfase y línea media; escribir la ecuación de una gráfica.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import { FN_TEX, bxTex, periodOf, fracAnswer } from './_trig-funciones-a';

const VARIANTS = ['analizar', 'argumento-expandido', 'construir', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];
type SC = 'sin' | 'cos';

const fnName = (fn: SC): string => (fn === 'sin' ? 'seno' : 'coseno');
const num = (f: Frac | number): string => fmt.num(f);
const piTex = (f: Frac): string => fmt.pi(f.n, f.d);
const piEx = (f: Frac): string => ex.pi(f.n, f.d);

/** `x - c` o `x + |c|` con c múltiplo racional de π (c ≠ 0). */
function xMinusTex(c: Frac): string {
  if (c.isZero()) return 'x';
  return c.sign() > 0 ? `x - ${piTex(c)}` : `x + ${piTex(c.abs())}`;
}
function xMinusEx(c: Frac): string {
  if (c.isZero()) return 'x';
  return c.sign() > 0 ? `x - ${piEx(c)}` : `x + ${piEx(c.abs())}`;
}

/** `b(x - c)` en LaTeX (sin el factor si b = 1). */
function argTex(b: Frac, c: Frac): string {
  const inner = xMinusTex(c);
  return b.equals(1) ? inner : fmt.coef(b, `\\left(${inner}\\right)`);
}
function argEx(b: Frac, c: Frac): string {
  const inner = xMinusEx(c);
  return b.equals(1) ? inner : ex.coef(b, `(${inner})`);
}

/** `a·f(b(x − c)) + d` en LaTeX y en sintaxis del motor. */
function formTex(fn: SC, a: Frac, b: Frac, c: Frac, d: number): string {
  return fmt.terms([[a, `${FN_TEX[fn]}\\left(${argTex(b, c)}\\right)`], [d, '']]);
}
function formEx(fn: SC, a: Frac, b: Frac, c: Frac, d: number): string {
  return ex.terms([[a, `${fn}(${argEx(b, c)})`], [d, '']]);
}

/** `a·f(bx + φ) + d` con el argumento sin factorizar (φ = −b·c). */
function expandedTex(fn: SC, a: Frac, b: Frac, c: Frac, d: number): string {
  const phi = b.mul(c).neg();
  const arg = `${bxTex(b)} ${phi.sign() < 0 ? '-' : '+'} ${piTex(phi.abs())}`;
  return fmt.terms([[a, `${FN_TEX[fn]}\\left(${arg}\\right)`], [d, '']]);
}

/** Las cuatro respuestas de un análisis, con sus oráculos. */
function analysisParts(a: Frac, b: Frac, c: Frac, d: number) {
  const A = a.abs();
  const P = periodOf(b);
  return {
    answer: ans.multi([
      [r`Amplitud`, fracAnswer(A)],
      [r`Periodo`, ans.exact(piEx(P))],
      [r`Desfase $c$`, c.isZero() ? ans.num(0) : ans.exact(piEx(c))],
      [r`Línea media: $y =$`, ans.num(d)],
    ]),
    oracle: [
      { kind: 'value' as const, expr: `abs(${a.toExpr()})`, part: 0 },
      { kind: 'value' as const, expr: `2pi/(${b.toExpr()})`, part: 1 },
      { kind: 'value' as const, expr: `(${c.toExpr()})*pi`, part: 2 },
      { kind: 'value' as const, expr: `${d}`, part: 3 },
    ],
    latex: r`\text{amplitud } ${num(A)},\ \text{periodo } ${piTex(P)},\ c = ${c.isZero() ? '0' : piTex(c)},\ y = ${d}`,
  };
}

/** Pasos comunes para leer amplitud, periodo y línea media. */
function readSteps(a: Frac, b: Frac, d: number) {
  const A = a.abs();
  const P = periodOf(b);
  return [
    step(
      r`La amplitud es $|a|$: la distancia de la línea media a una cresta. El signo de $a$ solo indica reflexión.`,
      r`\text{amplitud} = \left|${num(a)}\right| = ${num(A)}`,
      { prompt: r`¿Cuál es la amplitud?`, answer: fracAnswer(A) },
    ),
    step(
      r`El periodo es $\frac{2\pi}{b}$: depende solo de $b$, no de $c$ ni de $d$.`,
      b.equals(1) ? r`P = 2\pi` : r`P = \frac{2\pi}{${num(b)}} = ${piTex(P)}`,
      { prompt: r`¿Cuál es el periodo? (como múltiplo de $\pi$)`, answer: ans.exact(piEx(P)) },
    ),
    step(
      r`La línea media es la recta horizontal $y = d$. La onda sube $|a|$ por encima de ella y baja $|a|$ por debajo: el máximo es $d + |a|$ y el mínimo es $d - |a|$.`,
      r`y = ${d}, \qquad y_{\max} = ${num(Frac.of(d).add(A))}, \quad y_{\min} = ${num(Frac.of(d).sub(A))}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Elección de parámetros                                                      */
/* -------------------------------------------------------------------------- */

interface Params {
  fn: SC;
  a: Frac;
  b: Frac;
  c: Frac;
  d: number;
}

/** Desfases (en π) amables: múltiplos de π/6 y de π/4, con signo. */
const SHIFTS: Frac[] = [
  Frac.of(1, 6), Frac.of(1, 4), Frac.of(1, 3), Frac.of(1, 2), Frac.of(2, 3), Frac.of(3, 4), Frac.of(5, 6), Frac.of(1),
].flatMap((f) => [f, f.neg()]);

function pickParams(rng: Rng, level: Level, opts: { positiveA?: boolean } = {}): Params {
  const fn: SC = rng.pick(['sin', 'cos'] as const);
  let a: Frac;
  let b: Frac;
  let c: Frac;
  let d: number;
  if (level === 1) {
    a = Frac.of(rng.int(2, 4));
    b = Frac.of(1);
    c = rng.pick(SHIFTS.filter((s) => s.sign() > 0 && s.d !== 4));
    d = rng.intNZ(-3, 3);
  } else if (level === 2) {
    a = Frac.of(rng.intNZ(-4, 4));
    b = Frac.of(rng.pick([2, 3, 1, 4]), rng.pick([1, 1, 1]));
    c = rng.pick(SHIFTS);
    d = rng.intNZ(-4, 4);
  } else {
    a = Frac.of(rng.pick([1, 3, 5, 2]), rng.pick([2, 1, 2, 1])).mul(rng.sign());
    b = rng.pick([Frac.of(1, 2), Frac.of(3, 2), Frac.of(2, 3), Frac.of(3), Frac.of(1, 3), Frac.of(2)]);
    c = rng.pick(SHIFTS);
    d = rng.intNZ(-5, 5);
  }
  if (opts.positiveA) a = a.abs();
  if (a.abs().equals(1) && b.equals(1) && c.abs().equals(1)) c = Frac.of(1, 2);
  return { fn, a, b, c, d };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: analizar la ecuación                                            */
/* -------------------------------------------------------------------------- */

function analizar(rng: Rng, level: Level): Problem {
  const { fn, a, b, c, d } = pickParams(rng, level);
  const parts = analysisParts(a, b, c, d);
  const eq = formTex(fn, a, b, c, d);
  const dirText = c.sign() > 0 ? `$${piTex(c)}$ unidades a la derecha` : `$${piTex(c.abs())}$ unidades a la izquierda`;
  return {
    variant: 'analizar',
    statement: r`Para la función $y = ${eq}$, halla la amplitud, el periodo, el desfase $c$ (en la forma $y = a\,${FN_TEX[fn]}(b(x - c)) + d$) y la línea media. Escribe el periodo y el desfase como múltiplos de $\pi$.`,
    answer: parts.answer,
    answerLatex: parts.latex,
    oracle: parts.oracle,
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Compara con $y = a\,${FN_TEX[fn]}(b(x - c)) + d$. Si ves $x + k$, recuerda que $x + k = x - (-k)$.`,
      r`Amplitud $|a|$; periodo $\frac{2\pi}{b}$; desfase $c$ (positivo = derecha); línea media $y = d$.`,
    ],
    solution: [
      step(
        r`Compara con la forma $y = a\,${FN_TEX[fn]}(b(x - c)) + d$.${c.sign() < 0 ? ' Como aparece $x + ' + piTex(c.abs()) + '$, es $x - (' + piTex(c) + ')$: el desfase es negativo.' : ''}`,
        r`a = ${num(a)}, \quad b = ${num(b)}, \quad c = ${piTex(c)}, \quad d = ${d}`,
      ),
      ...readSteps(a, b, d).slice(0, 2),
      step(
        r`El desfase es $c$: la gráfica del ${fnName(fn)} se desplaza ${dirText} respecto a la de $y = ${FN_TEX[fn]}\,x$ (ahí el ciclo empieza en $x = 0$ y aquí empieza en $x = c$).`,
        r`c = ${piTex(c)}`,
        { prompt: r`¿Cuál es el desfase $c$? (como múltiplo de $\pi$)`, answer: ans.exact(piEx(c)) },
      ),
      readSteps(a, b, d)[2]!,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: argumento sin factorizar                                        */
/* -------------------------------------------------------------------------- */

function argumentoExpandido(rng: Rng, level: Level): Problem {
  let p = pickParams(rng, Math.max(level, 2) as Level);
  for (let i = 0; i < 50 && p.b.equals(1); i++) p = pickParams(rng, Math.max(level, 2) as Level);
  const { fn, a, b, c, d } = p;
  const parts = analysisParts(a, b, c, d);
  const phi = b.mul(c).neg();
  const eq = expandedTex(fn, a, b, c, d);
  const bx = bxTex(b);
  const phiTex = `${phi.sign() < 0 ? '-' : '+'} ${piTex(phi.abs())}`;

  return {
    variant: 'argumento-expandido',
    statement: r`Para $y = ${eq}$, halla la amplitud, el periodo, el desfase $c$ (en la forma $y = a\,${FN_TEX[fn]}(b(x - c)) + d$) y la línea media. Escribe el periodo y el desfase como múltiplos de $\pi$.`,
    answer: parts.answer,
    answerLatex: parts.latex,
    oracle: parts.oracle,
    seconds: level === 3 ? 140 : 110,
    hints: [
      r`Antes de leer el desfase, factoriza el coeficiente de $x$ en el argumento: $bx + \varphi = b\left(x + \frac{\varphi}{b}\right)$.`,
      r`El desfase es $c = -\frac{\varphi}{b}$, no $-\varphi$. El periodo y la amplitud no cambian al factorizar.`,
    ],
    solution: [
      step(
        r`Factoriza $${num(b)}$ en el argumento (divide el término constante entre $${num(b)}$): así el argumento queda como $b(x - c)$.`,
        r`${bx} ${phiTex} = ${fmt.coef(b, `\\left(${xMinusTex(c)}\\right)`)}`,
        { prompt: r`¿Cuál es el desfase $c$? (como múltiplo de $\pi$)`, answer: c.isZero() ? ans.num(0) : ans.exact(piEx(c)) },
      ),
      step(
        r`Ahora la función es $y = ${formTex(fn, a, b, c, d)}$ y se leen los parámetros: $a = ${num(a)}$, $b = ${num(b)}$, $c = ${piTex(c)}$, $d = ${d}$.`,
      ),
      ...readSteps(a, b, d),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: construir la ecuación a partir de los datos                     */
/* -------------------------------------------------------------------------- */

function construir(rng: Rng, level: Level): Problem {
  const base = pickParams(rng, level, { positiveA: false });
  const reflected = level === 3 ? base.a.sign() < 0 : level === 2 ? rng.bool(0.3) : false;
  const A = base.a.abs();
  const a = reflected ? A.neg() : A;
  const { fn, b, c, d } = base;
  const P = periodOf(b);
  const shiftText = c.sign() > 0 ? `$${piTex(c)}$ hacia la derecha` : `$${piTex(c.abs())}$ hacia la izquierda`;

  return {
    variant: 'construir',
    statement: r`Escribe la ecuación de la función de ${fnName(fn)} de la forma $y = a\,${FN_TEX[fn]}(b(x - c)) + d$, con $b > 0$${reflected ? r` y $a < 0$` : ''}, que tiene amplitud $${num(A)}$, periodo $${piTex(P)}$, desfase de ${shiftText} y línea media $y = ${d}$.`,
    answer: ans.eq('y', formEx(fn, a, b, c, d), 'explicit'),
    answerLatex: r`y = ${formTex(fn, a, b, c, d)}`,
    seconds: level === 1 ? 80 : 110,
    hints: [
      r`Cada dato da un parámetro: amplitud $\to |a|$, periodo $\to b = \frac{2\pi}{P}$, desfase $\to c$, línea media $\to d$.`,
      r`Un desfase hacia la derecha es $c > 0$ y hacia la izquierda es $c < 0$; en la ecuación aparece $x - c$.`,
    ],
    solution: [
      step(
        reflected
          ? r`La amplitud es $|a| = ${num(A)}$ y $a < 0$, así que $a = -${num(A)}$.`
          : r`La amplitud es $|a| = ${num(A)}$ y $a$ es positiva, así que $a = ${num(A)}$.`,
        r`a = ${num(a)}`,
      ),
      step(
        r`Despeja $b$ del periodo: $P = \frac{2\pi}{b}$.`,
        r`b = \frac{2\pi}{P} = \frac{2\pi}{${piTex(P)}} = ${num(b)}`,
        { prompt: r`¿Cuánto vale $b$?`, answer: fracAnswer(b) },
      ),
      step(
        r`El desfase es $c = ${piTex(c)}$ (${c.sign() > 0 ? 'a la derecha' : 'a la izquierda'}) y la línea media da $d = ${d}$. Recuerda que en la ecuación aparece $x - c$${c.sign() < 0 ? r`, es decir, $x + ${piTex(c.abs())}$` : ''}.`,
        r`c = ${piTex(c)}, \qquad d = ${d}`,
      ),
      step(r`Sustituye en $y = a\,${FN_TEX[fn]}(b(x - c)) + d$.`, r`y = ${formTex(fn, a, b, c, d)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer una gráfica                                                */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const a = Frac.of(rng.int(1, level === 1 ? 2 : 3));
  const bChoices = level === 1 ? [Frac.of(1), Frac.of(2)] : [Frac.of(1), Frac.of(2), Frac.of(3), Frac.of(1, 2), Frac.of(3, 2)];
  const b = rng.pick(bChoices);
  let c = rng.pick(SHIFTS.filter((s) => (level === 1 ? s.sign() > 0 : true) && s.abs().cmp(1) <= 0));
  if (level === 1) c = rng.pick([Frac.of(1, 2), Frac.of(1, 4), Frac.of(1, 3), Frac.of(1, 6), Frac.of(1)]);
  const d = rng.intNZ(-2, 3);
  const P = periodOf(b);
  const xMax = c.add(P.div(4));
  const xMin = c.add(P.mul(3).div(4));
  const yMax = d + a.toNumber();
  const yMin = d - a.toNumber();
  const Pn = P.toNumber() * Math.PI;
  const cn = c.toNumber() * Math.PI;

  const fig: GraphSpec = graph({
    x: [cn - Pn / 2, cn + (3 * Pn) / 2],
    y: [yMin - 1, yMax + 1],
    piTicks: true,
    fns: [{ expr: formEx('sin', a, b, c, d), color: 'azul' }],
    hlines: [{ at: d, color: 'gris', dashed: true }],
    points: [
      { x: xMax.toNumber() * Math.PI, y: yMax, color: 'rojo', label: `\\left(${piTex(xMax)}, ${yMax}\\right)` },
      { x: xMin.toNumber() * Math.PI, y: yMin, color: 'rojo', label: `\\left(${piTex(xMin)}, ${yMin}\\right)` },
    ],
    alt: 'Onda azul con una línea horizontal punteada a mitad de su altura. Dos puntos rojos marcan un máximo y el mínimo siguiente, con sus coordenadas escritas.',
  });

  const half = xMin.sub(xMax);
  return {
    variant: 'desde-grafica',
    statement: r`La figura muestra la gráfica de $y = a\,\sen(b(x - c)) + d$ con $a > 0$ y $b > 0$. Se marcan un máximo y el mínimo consecutivo. Escribe la ecuación de la función.`,
    figure: fig,
    answer: ans.eq('y', formEx('sin', a, b, c, d), 'explicit'),
    answerLatex: r`y = ${formTex('sin', a, b, c, d)}`,
    seconds: level === 1 ? 100 : 140,
    hints: [
      r`La amplitud es la mitad de la distancia entre el máximo y el mínimo; la línea media está a la mitad entre los dos.`,
      r`Del máximo al mínimo hay medio periodo. Para $\sen$ con $a > 0$, el máximo ocurre un cuarto de periodo después de $x = c$.`,
    ],
    solution: [
      step(
        r`El máximo es $${yMax}$ y el mínimo es $${yMin}$. La amplitud es la mitad de la diferencia y la línea media es el promedio.`,
        r`a = \frac{${yMax} - ${fmt.paren(yMin)}}{2} = ${num(a)}, \qquad d = \frac{${yMax} + ${fmt.paren(yMin)}}{2} = ${d}`,
        { prompt: r`¿Cuánto vale $a$?`, answer: fracAnswer(a) },
      ),
      step(
        r`Del máximo al mínimo hay medio periodo: $${piTex(xMin)} - ${xMax.sign() < 0 ? `\\left(${piTex(xMax)}\\right)` : piTex(xMax)} = ${piTex(half)}$. El periodo es el doble.`,
        r`P = 2\cdot ${piTex(half)} = ${piTex(P)}, \qquad b = \frac{2\pi}{P} = ${num(b)}`,
        { prompt: r`¿Cuánto vale $b$?`, answer: fracAnswer(b) },
      ),
      step(
        r`En $y = a\sen(b(x - c)) + d$ con $a > 0$, la onda cruza la línea media subiendo en $x = c$ y llega al máximo un cuarto de periodo después. Entonces $c$ es la posición del máximo menos $\frac{P}{4} = ${piTex(P.div(4))}$.`,
        r`c = ${piTex(xMax)} - ${piTex(P.div(4))} = ${c.isZero() ? '0' : piTex(c)}`,
        { prompt: r`¿Cuánto vale $c$? (como múltiplo de $\pi$)`, answer: c.isZero() ? ans.num(0) : ans.exact(piEx(c)) },
      ),
      step(
        r`Sustituye $a$, $b$, $c$ y $d$. (Hay otras respuestas válidas: sumar o restar un periodo a $c$ da la misma gráfica.)`,
        r`y = ${formTex('sin', a, b, c, d)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-funciones/desfase',

  lesson: {
    intro: r`La función $y = a\,\sen(b(x - c)) + d$ es la onda $y = \sen x$ transformada por cuatro números: $a$ cambia la altura (amplitud $|a|$), $b$ cambia el ancho (periodo $\frac{2\pi}{b}$), $c$ la desplaza horizontalmente (**desfase**) y $d$ la sube o baja (**línea media** $y = d$). Si sabes leer estos cuatro números, puedes describir una onda con su ecuación y reconstruir la ecuación a partir de su gráfica.`,

    visual: {
      text: r`La primera figura es $y = \verde{2}\sen(\morado{2}(x - \naranja{\tfrac{\pi}{4}})) + \azul{1}$ (en rojo), junto a $y = \sen x$ (gris). La línea \azul{azul} punteada es la **línea media** $y = \azul{1}$; las \verde{verdes} marcan hasta dónde sube y baja la onda ($\azul{1} \pm \verde{2}$); la recta \naranja{naranja} es el **desfase** $c = \naranja{\frac{\pi}{4}}$, donde empieza un ciclo; y el segmento \morado{morado} es el periodo $\frac{2\pi}{\morado{2}} = \pi$.

La segunda figura muestra la trampa más común: $\sen\left(2x - \frac{\pi}{2}\right)$ **no** se desplaza $\frac{\pi}{2}$. Al factorizar, $2x - \frac{\pi}{2} = 2\left(x - \frac{\pi}{4}\right)$, y el desfase es $\frac{\pi}{4}$. Para leer $c$, el argumento debe estar en la forma $b(x - c)$.`,
      figures: [
        {
          figure: graph({
            x: [-Math.PI / 2, 5 * Math.PI / 2],
            y: [-2, 4],
            piTicks: true,
            fns: [
              { expr: 'sin(x)', color: 'gris', dashed: true },
              { expr: '2sin(2(x - pi/4)) + 1', color: 'rojo' },
            ],
            hlines: [
              { at: 1, color: 'azul', dashed: true },
              { at: 3, color: 'verde', dashed: true },
              { at: -1, color: 'verde', dashed: true },
            ],
            vlines: [{ at: Math.PI / 4, color: 'naranja', dashed: true }],
            segments: [{ from: [Math.PI / 4, 1], to: [5 * Math.PI / 4, 1], color: 'morado', label: r`\pi` }],
            points: [{ x: Math.PI / 4, y: 1, color: 'naranja' }],
            alt: 'Una onda roja que oscila entre menos uno y tres, con línea media en uno, junto a una onda seno gris punteada. Una recta vertical naranja marca el inicio de un ciclo de la onda roja, y un segmento morado marca su periodo.',
          }),
          caption: r`\azul{Línea media} $y = 1$; \verde{extremos} $3$ y $-1$; \naranja{desfase} $\frac{\pi}{4}$; \morado{periodo} $\pi$.`,
        },
        {
          figure: graph({
            x: [-Math.PI / 2, 3 * Math.PI / 2],
            y: [-1.6, 1.6],
            piTicks: true,
            fns: [
              { expr: 'sin(2x)', color: 'gris', dashed: true },
              { expr: 'sin(2x - pi/2)', color: 'rojo' },
            ],
            vlines: [{ at: Math.PI / 4, color: 'naranja', dashed: true }],
            points: [{ x: Math.PI / 4, y: 0, color: 'naranja' }],
            alt: 'La onda seno de dos equis en gris punteado y la onda seno de dos equis menos pi medios en rojo, desplazada hacia la derecha un cuarto de pi. Una recta vertical naranja marca ese desplazamiento.',
          }),
          caption: r`$y = \sen(2x - \frac{\pi}{2})$ se desplaza \naranja{$\frac{\pi}{4}$}, no $\frac{\pi}{2}$.`,
        },
        {
          figure: table({
            headers: [r`Parámetro`, r`Qué cambia`, r`Cómo se lee`],
            rows: [
              [r`$\verde{a}$`, r`Altura de la onda`, r`Amplitud $|a|$; si $a < 0$ se refleja`],
              [r`$\morado{b}$`, r`Ancho del ciclo`, r`Periodo $\frac{2\pi}{b}$`],
              [r`$\naranja{c}$`, r`Posición horizontal`, r`Desfase: derecha si $c > 0$, izquierda si $c < 0$`],
              [r`$\azul{d}$`, r`Posición vertical`, r`Línea media $y = d$; máximo $d + |a|$, mínimo $d - |a|$`],
            ],
            alt: 'Tabla que resume qué hace cada parámetro a, b, c y d en la función y igual a a por seno de b por x menos c, más d.',
          }),
          caption: r`Un parámetro, un trabajo.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una onda como una montaña rusa suave con cuatro perillas. La primera, a, decide qué tan alta es: es la amplitud. La segunda, be, decide qué tan apretada va: el periodo es dos pi entre be. ' +
        'La tercera, ce, la corre de lado: es el desfase. Si ce es positivo la onda se mueve a la derecha; si es negativo, a la izquierda. Ojo: en la fórmula aparece equis menos ce, así que equis más algo significa mover a la izquierda. ' +
        'La cuarta, de, sube o baja toda la onda: es la línea media, la recta alrededor de la cual oscila. ' +
        'Una trampa frecuente: si el argumento es dos equis menos pi medios, no basta leer pi medios. Primero saca el dos como factor común: dos por equis menos pi cuartos. El desfase es pi cuartos. ' +
        'Para leer el desfase, el argumento siempre debe verse como be por equis menos ce.',
      mnemonic: 'Saca b de factor, lee c con el signo contrario al que ves en x + algo.',
      selfTalk: 'La función es seno de dos por equis menos pi cuartos. ¿Cuál es su desfase y hacia dónde se mueve? Ahora cambia el signo a equis más pi cuartos: explica qué pasa.',
    },

    reading: {
      text: r`**Definición.** Para $a \neq 0$ y $b > 0$, la función

$$y = a\,\sen\bigl(b(x - c)\bigr) + d$$

(y la análoga con $\cos$) tiene:

- amplitud $|a|$,
- periodo $P = \frac{2\pi}{b}$,
- desfase (o desplazamiento horizontal) $c$: hacia la derecha si $c > 0$ y hacia la izquierda si $c < 0$,
- línea media $y = d$, con valor máximo $d + |a|$ y valor mínimo $d - |a|$.

**Procedimiento** para analizar una función.

1. Escribe el argumento en la forma $b(x - c)$: si aparece $bx + \varphi$, factoriza $b$ para obtener $b\left(x + \frac{\varphi}{b}\right)$, es decir, $c = -\frac{\varphi}{b}$.
2. Lee $a$, $b$, $c$ y $d$.
3. Calcula amplitud $|a|$, periodo $\frac{2\pi}{b}$ y línea media $y = d$.
4. Para trazar un ciclo de $\sen$ con $a > 0$: parte del punto $(c, d)$ y marca los cinco puntos en $x = c,\ c + \frac{P}{4},\ c + \frac{P}{2},\ c + \frac{3P}{4},\ c + P$, con alturas $d,\ d + a,\ d,\ d - a,\ d$.

**Procedimiento** para escribir la ecuación desde la gráfica.

1. Con el máximo $M$ y el mínimo $m$: $a = \frac{M - m}{2}$ y $d = \frac{M + m}{2}$.
2. Mide el periodo $P$ (distancia entre dos máximos, o el doble de la distancia entre un máximo y el mínimo siguiente) y calcula $b = \frac{2\pi}{P}$.
3. Para $\sen$ con $a > 0$, un máximo ocurre en $x = c + \frac{P}{4}$; despeja $c$.

**Notas.**

- El desfase no es único: sumar o restar un periodo a $c$ da la misma gráfica. También $\cos x = \sen\left(x + \frac{\pi}{2}\right)$, así que un coseno es un seno desplazado.
- El desfase no cambia el periodo ni la amplitud, y $d$ no cambia el periodo ni la amplitud.`,
      terms: [
        { term: 'Desfase', def: r`Desplazamiento horizontal $c$ de la gráfica en $y = a\sen(b(x - c)) + d$ respecto a $y = a\sen(bx) + d$.` },
        { term: 'Línea media', def: r`Recta horizontal $y = d$ alrededor de la cual oscila la onda, a medio camino entre su máximo y su mínimo.` },
        { term: 'Amplitud', def: r`Distancia $|a|$ de la línea media a un máximo (o a un mínimo).` },
      ],
    },

    kinesthetic: {
      activity: r`Con los cuatro deslizadores, convierte la onda básica en cada una de estas, **prediciendo** antes de mover cada perilla: 1) que oscile entre $-1$ y $3$ (¿qué valores de $a$ y $d$?); 2) que su ciclo empiece en $x = \frac{\pi}{2}$ (observa el punto \naranja{naranja}); 3) que su periodo sea $\pi$ (¿qué $b$?). Después prueba un desfase negativo y comprueba hacia dónde se mueve la onda. ¿Qué parámetros cambian la altura del máximo? ¿Cuáles no cambian el periodo?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 3, step: 0.5, value: 2 },
          { name: 'b', label: 'b', min: 0.5, max: 3, step: 0.5, value: 1 },
          { name: 'c', label: 'c', min: -3.1416, max: 3.1416, step: 0.2618, value: 0.7854 },
          { name: 'd', label: 'd', min: -2, max: 2, step: 1, value: 1 },
        ],
        graph: {
          type: 'graph',
          x: [-9.5, 9.5],
          y: [-6, 6],
          piTicks: true,
          fns: [{ expr: 'a*sin(b*(x - c)) + d', color: 'rojo' }],
          hlines: [{ at: 'd', color: 'azul', dashed: true }],
          vlines: [{ at: 'c', color: 'naranja', dashed: true }],
          points: [
            { x: 'c', y: 'd', color: 'naranja' },
            { x: 'c + pi/(2*b)', y: 'd + a', color: 'verde' },
          ],
          alt: 'Onda roja controlada por cuatro deslizadores. Una línea azul punteada horizontal marca la línea media, una naranja vertical marca el desfase, y un punto verde marca el primer máximo después del inicio del ciclo.',
        },
        readouts: [
          { label: r`Amplitud $|a|$`, expr: 'abs(a)', decimals: 1 },
          { label: r`Periodo $\frac{2\pi}{b}$`, expr: '2*pi/b', decimals: 2 },
          { label: r`Desfase $c$`, expr: 'c', decimals: 2 },
          { label: r`Línea media $y = d$`, expr: 'd', decimals: 0 },
          { label: r`Valor máximo $d + |a|$`, expr: 'd + abs(a)', decimals: 1 },
        ],
        prompt: r`La línea \azul{azul} es $y = d$, la recta \naranja{naranja} es $x = c$ (donde empieza el ciclo) y el punto \verde{verde} es el primer máximo.`,
      },
    },

    formulas: [
      r`y = a\,\sen\bigl(b(x - c)\bigr) + d`,
      r`\text{amplitud} = |a|, \qquad \text{periodo} = \frac{2\pi}{b}`,
      r`\text{desfase} = c, \qquad \text{línea media: } y = d`,
      r`bx + \varphi = b\left(x + \frac{\varphi}{b}\right) \;\Rightarrow\; c = -\frac{\varphi}{b}`,
    ],

    mistakes: [
      {
        wrong: r`$y = \sen\left(2x - \frac{\pi}{2}\right)$ tiene desfase $\frac{\pi}{2}$.`,
        right: r`$y = \sen\left(2\left(x - \frac{\pi}{4}\right)\right)$: desfase $\frac{\pi}{4}$.`,
        why: r`El desfase se lee cuando el argumento tiene la forma $b(x - c)$. Hay que factorizar el $2$: $c = \frac{\pi/2}{2} = \frac{\pi}{4}$.`,
      },
      {
        wrong: r`$y = \sen\left(x + \frac{\pi}{3}\right)$ se desplaza $\frac{\pi}{3}$ a la derecha.`,
        right: r`Se desplaza $\frac{\pi}{3}$ a la **izquierda**: $x + \frac{\pi}{3} = x - \left(-\frac{\pi}{3}\right)$, así que $c = -\frac{\pi}{3}$.`,
        why: r`La forma estándar es $x - c$. Con un signo $+$ dentro del paréntesis el desfase es negativo y la gráfica se mueve hacia el lado contrario al que sugiere el signo.`,
      },
      {
        wrong: r`La amplitud de $y = 3\sen x + 2$ es $5$.`,
        right: r`La amplitud es $3$; la línea media es $y = 2$, el máximo es $5$ y el mínimo es $-1$.`,
        why: r`El número $d$ solo sube la onda entera; no cambia su altura. El $5$ es el valor máximo ($d + |a|$), no la amplitud.`,
      },
    ],

    realWorld: r`Las horas de luz del día a lo largo del año, la temperatura mensual de una ciudad y las mareas siguen ondas senoidales: la línea media es el promedio, la amplitud es cuánto se aleja de él, el periodo es el ciclo (un año, un día…) y el desfase dice en qué momento del ciclo se alcanza el máximo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'argumento-expandido':
        return argumentoExpandido(rng, level);
      case 'construir':
        return construir(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return analizar(rng, level);
    }
  },
});
