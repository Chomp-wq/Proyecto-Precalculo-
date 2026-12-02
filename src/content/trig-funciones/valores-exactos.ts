/**
 * Valores exactos de las seis funciones trigonométricas en múltiplos de π/6 y π/4,
 * a partir del punto terminal en el círculo unitario.
 */
import { defineTopic, r, ans, step, fmt, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  FN_ALL,
  FN_NAME,
  FN_TEX,
  ROMAN,
  QUAD_SIGNS,
  type Fn,
  type Rad,
  rad,
  rAdd,
  rAnswer,
  rExpr,
  rMul,
  rNeg,
  rParen,
  rSign,
  rTex,
  rIsZero,
  fnFromPoint,
  fnEx,
  fnTex,
  piEx,
  piTex,
  piWords,
  quadrant,
  reduce2,
  refNumber,
  sinCos,
  trigRad,
  unitCircle,
  QUAD_BOUNDS,
  reduceStep,
  refMath,
} from './_trig-funciones-a';

const VARIANTS = ['una-funcion', 'desde-punto', 'expresion', 'no-definidas'] as const;
type Variant = (typeof VARIANTS)[number];

/** Múltiplos de π/6 y de π/4 (incluye 0 y los ejes) en [0, 2π). */
const SPECIAL0: Frac[] = (() => {
  const seen = new Map<string, Frac>();
  for (let k = 0; k < 12; k++) seen.set(Frac.of(k, 6).toExpr(), Frac.of(k, 6));
  for (let k = 0; k < 8; k++) seen.set(Frac.of(k, 4).toExpr(), Frac.of(k, 4));
  return [...seen.values()].sort((a, b) => a.cmp(b));
})();

const isAxis = (t: Frac): boolean => quadrant(reduce2(t)) === 0;

/** Elige un ángulo (y una función) con valor definido y distinto de cero. */
function pickAngleFn(rng: Rng, level: Level, fns: readonly Fn[]): { fn: Fn; t: Frac; v: Rad } {
  for (let i = 0; i < 300; i++) {
    const fn = rng.pick(fns);
    let t = rng.pick(level === 1 ? SPECIAL0.filter((a) => a.cmp(1) <= 0) : SPECIAL0);
    if (level === 3) t = t.add(Frac.of(2 * rng.pick([-2, -1, -1, 1, 1, 2])));
    if (level >= 2 && isAxis(t) && !rng.bool(0.12)) continue;
    if (level === 1 && isAxis(t) && rng.bool(0.6)) continue;
    const v = trigRad(fn, t);
    if (!v || rIsZero(v)) continue;
    return { fn, t, v };
  }
  throw new Error('valores-exactos: no se pudo elegir un ángulo');
}

/** Definición de la función con las coordenadas sustituidas: «\tan t = y/x = … = valor». */
function defMath(fn: Fn, left: string, x: Rad, y: Rad, v: Rad): string {
  const X = rTex(x);
  const Y = rTex(y);
  switch (fn) {
    case 'sin':
      return r`${left} = y = ${Y}`;
    case 'cos':
      return r`${left} = x = ${X}`;
    case 'tan':
      return r`${left} = \frac{y}{x} = ${divTex(Y, x)} = ${rTex(v)}`;
    case 'cot':
      return r`${left} = \frac{x}{y} = ${divTex(X, y)} = ${rTex(v)}`;
    case 'sec':
      return r`${left} = \frac{1}{x} = ${divTex('1', x)} = ${rTex(v)}`;
    case 'csc':
      return r`${left} = \frac{1}{y} = ${divTex('1', y)} = ${rTex(v)}`;
  }
}

/** Cociente a/b en LaTeX; si b = 1 devuelve solo a. */
function divTex(a: string, b: Rad): string {
  return b.s === 1 && b.c.equals(1) ? a : r`\frac{${a}}{${rTex(b)}}`;
}

/** «P(t) = (x, y),  fn t = … = valor» para mostrar cómo se evalúa una función en un ángulo. */
function pointDef(fn: Fn, t: Frac, v: Rad): string {
  const { sin, cos } = sinCos(t);
  return r`P\left(${piTex(t)}\right) = ${fmt.point(rTex(cos), rTex(sin))}, \quad ${defMath(fn, fnTex(fn, t), cos, sin, v)}`;
}

const needsRationalizing = (fn: Fn, v: Rad): boolean => v.s !== 1 && fn !== 'sin' && fn !== 'cos';

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar una función en un ángulo                                */
/* -------------------------------------------------------------------------- */

function unaFuncion(rng: Rng, level: Level): Problem {
  const { fn, t, v } = pickAngleFn(rng, level, level === 1 ? ['sin', 'cos'] : FN_ALL);
  const t0 = reduce2(t);
  const q = quadrant(t0);
  const { sin, cos } = sinCos(t0);
  const pt = fmt.point(rTex(cos), rTex(sin));
  const reduced = !t.equals(t0);
  const solution: SolutionStep[] = [];
  if (reduced) solution.push(reduceStep(t, t0));

  if (q === 0) {
    solution.push(
      step(
        r`El ángulo $t_0 = ${piTex(t0)}$ es un múltiplo de $\frac{\pi}{2}$: el punto terminal está sobre un eje. Lee sus coordenadas en el círculo unitario.`,
        r`P(t_0) = ${pt}`,
        { prompt: r`¿Cuál es el punto terminal $P(t_0)$?`, answer: ans.tuple([rExpr(cos), rExpr(sin)]) },
      ),
    );
  } else {
    const ref = refNumber(t0);
    const rs = sinCos(ref);
    const [sx, sy] = QUAD_SIGNS[q];
    solution.push(
      step(
        r`Ubica $t_0$ en el cuadrante ${ROMAN[q - 1]} ($${QUAD_BOUNDS[q - 1]}$) y halla su número de referencia.`,
        refMath(t0, ref),
      ),
      step(
        r`Con $\bar t = ${piTex(ref)}$ el punto del primer cuadrante es $${fmt.point(rTex(rs.cos), rTex(rs.sin))}$. En el cuadrante ${ROMAN[q - 1]}, $x$ es ${sx > 0 ? 'positiva' : 'negativa'} y $y$ es ${sy > 0 ? 'positiva' : 'negativa'}: pon esos signos.`,
        r`P(t_0) = ${pt}`,
        { prompt: r`¿Cuál es el punto terminal $P(t_0)$?`, answer: ans.tuple([rExpr(cos), rExpr(sin)]) },
        unitCircle({
          t: t0,
          legs: true,
          ref: true,
          label: pt,
          alt: `Círculo unitario con el punto terminal del número ${piWords(t0)}, con un arco morado que marca el número de referencia.`,
        }),
      ),
    );
  }
  solution.push(
    step(
      r`Aplica la definición de ${FN_NAME[fn]} con $x$ y $y$ del punto terminal${reduced ? r` (como $P(t) = P(t_0)$, da lo mismo usar $t$ o $t_0$)` : ''}.${needsRationalizing(fn, v) ? ' Racionaliza el denominador si queda un radical.' : ''}`,
      defMath(fn, fnTex(fn, t), cos, sin, v),
    ),
  );

  return {
    variant: 'una-funcion',
    statement: r`Evalúa $${fnTex(fn, t)}$. Escribe el valor exacto${needsRationalizing(fn, v) ? ', con el denominador racionalizado' : ''}.`,
    answer: rAnswer(v),
    answerLatex: rTex(v),
    oracle: { kind: 'value', expr: fnEx(fn, t) },
    seconds: level === 1 ? 45 : level === 2 ? 75 : 110,
    hints: [
      r`Encuentra el punto terminal $P(t) = (x, y)$: reduce el ángulo, usa el número de referencia y ajusta los signos por cuadrante.`,
      fn === 'sin' || fn === 'cos'
        ? r`Recuerda $\cos t = x$ y $\sen t = y$.`
        : r`Escribe la función en términos de $x$ y $y$: $\tan t = \frac{y}{x}$, $\cot t = \frac{x}{y}$, $\sec t = \frac{1}{x}$, $\csc t = \frac{1}{y}$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: desde las coordenadas del punto                                 */
/* -------------------------------------------------------------------------- */

function desdePunto(rng: Rng, level: Level): Problem {
  const fns: readonly Fn[] = level === 1 ? ['sin', 'cos', 'tan'] : level === 2 ? FN_ALL : ['tan', 'cot', 'sec', 'csc'];
  let fn: Fn = 'tan';
  let t = Frac.of(1, 6);
  let v: Rad = rad(1);
  for (let i = 0; i < 300; i++) {
    fn = rng.pick(fns);
    t = rng.pick(SPECIAL0);
    if (isAxis(t)) continue;
    if (level === 1 && quadrant(t) > 2) continue;
    const val = trigRad(fn, t);
    if (!val) continue;
    v = val;
    break;
  }
  const { sin, cos } = sinCos(t);
  const pt = fmt.point(rTex(cos), rTex(sin));
  const positive = rSign(v) > 0;
  const q = quadrant(t) as 1 | 2 | 3 | 4;
  return {
    variant: 'desde-punto',
    statement: r`El punto terminal de un número $t$ es $P(t) = ${pt}$. Calcula $${FN_TEX[fn]}\, t$. Escribe el valor exacto${needsRationalizing(fn, v) ? ', con el denominador racionalizado' : ''}.`,
    answer: rAnswer(v),
    answerLatex: rTex(v),
    oracle: { kind: 'value', expr: fnEx(fn, t) },
    seconds: level === 1 ? 35 : 60,
    hints: [
      r`Las coordenadas son $x = \cos t$ y $y = \sen t$. Las demás funciones se obtienen con ellas.`,
      r`$\tan t = \frac{y}{x}$, $\cot t = \frac{x}{y}$, $\sec t = \frac{1}{x}$, $\csc t = \frac{1}{y}$. Si un radical queda abajo, multiplica arriba y abajo por él.`,
    ],
    solution: [
      step(
        r`Identifica las coordenadas del punto: $x = \cos t = ${rTex(cos)}$ y $y = \sen t = ${rTex(sin)}$. El punto está en el cuadrante ${ROMAN[q - 1]}.`,
      ),
      step(
        r`Recuerda cómo se define ${FN_NAME[fn]} y sustituye $x$ y $y$.${needsRationalizing(fn, v) ? ' Racionaliza el denominador si queda un radical.' : ''}`,
        defMath(fn, r`${FN_TEX[fn]}\, t`, cos, sin, v),
        {
          prompt: r`¿Es positivo o negativo el valor de $${FN_TEX[fn]}\, t$ en este punto?`,
          answer: ans.choice([r`Positivo`, r`Negativo`, r`Cero`], positive ? 0 : 1, { fixedOrder: true }),
        },
      ),
      step(
        r`Comprueba el signo con el cuadrante: en el cuadrante ${ROMAN[q - 1]}, $x$ es ${QUAD_SIGNS[q][0] > 0 ? 'positiva' : 'negativa'} y $y$ es ${QUAD_SIGNS[q][1] > 0 ? 'positiva' : 'negativa'}, así que ${FN_NAME[fn]} resulta ${positive ? 'positiva' : 'negativa'}. Entonces:`,
        r`${FN_TEX[fn]}\, t = ${rTex(v)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: expresiones con varias funciones                                */
/* -------------------------------------------------------------------------- */

type Shape = 'prod' | 'sum' | 'diff' | 'sq';

function expresion(rng: Rng, level: Level): Problem {
  const fns: readonly Fn[] = level === 1 ? ['sin', 'cos'] : level === 2 ? ['sin', 'cos', 'tan'] : FN_ALL;
  for (let i = 0; i < 400; i++) {
    const shape: Shape = rng.pick(['prod', 'prod', 'sum', 'diff', 'sq']);
    const f1 = rng.pick(fns);
    const f2 = rng.pick(fns);
    const pool = level === 3 ? SPECIAL0 : SPECIAL0.filter((a) => a.cmp(1) <= 0);
    const t1 = rng.pick(pool);
    const t2 = rng.pick(pool);
    if (shape === 'sq' && f1 === f2) continue;
    if (t1.equals(t2) && f1 === f2) continue;
    const v1 = trigRad(f1, t1);
    const v2 = trigRad(f2, t2);
    if (!v1 || !v2 || rIsZero(v1) || rIsZero(v2)) continue;
    let res: Rad | null;
    let tex1: string;
    let tex2: string;
    let eng: string;
    let calc: string;
    const A = fnTex(f1, t1);
    const B = fnTex(f2, t2);
    switch (shape) {
      case 'prod':
        res = rMul(v1, v2);
        tex1 = `${A} \\cdot ${B}`;
        eng = `${fnEx(f1, t1)}*${fnEx(f2, t2)}`;
        calc = r`${rParen(v1)} \cdot ${rParen(v2)} = ${rTex(res)}`;
        break;
      case 'sum':
        res = rAdd(v1, v2);
        tex1 = `${A} + ${B}`;
        eng = `${fnEx(f1, t1)} + ${fnEx(f2, t2)}`;
        calc = r`${rTex(v1)} + ${rParen(v2)} = ${res ? rTex(res) : ''}`;
        break;
      case 'diff':
        res = rAdd(v1, rNeg(v2));
        tex1 = `${A} - ${B}`;
        eng = `${fnEx(f1, t1)} - ${fnEx(f2, t2)}`;
        calc = r`${rTex(v1)} - ${rParen(v2)} = ${res ? rTex(res) : ''}`;
        break;
      default: {
        const s1 = rMul(v1, v1);
        const s2 = rMul(v2, v2);
        res = rAdd(s1, s2);
        tex1 = `${fnTex(f1, t1, 2)} + ${fnTex(f2, t2, 2)}`;
        eng = `${fnEx(f1, t1)}^2 + ${fnEx(f2, t2)}^2`;
        calc = r`\left(${rTex(v1)}\right)^{2} + \left(${rTex(v2)}\right)^{2} = ${rTex(s1)} + ${rTex(s2)} = ${res ? rTex(res) : ''}`;
      }
    }
    if (!res || rIsZero(res)) continue;
    if (shape !== 'sq' && res.s === 1 && res.c.equals(1) && rng.bool(0.5)) continue;
    const needRat = [f1, f2].some((f) => f !== 'sin' && f !== 'cos') && res.s !== 1;
    return {
      variant: 'expresion',
      statement: r`Evalúa $${tex1}$. Escribe el valor exacto${needRat ? ', con el denominador racionalizado' : ''}.`,
      answer: rAnswer(res),
      answerLatex: rTex(res),
      oracle: { kind: 'value', expr: eng },
      seconds: level === 1 ? 70 : 100,
      hints: [
        r`Evalúa cada función por separado usando el círculo unitario y sustituye los valores.`,
        shape === 'sq'
          ? r`Eleva cada valor al cuadrado: un radical al cuadrado queda sin radical, $\left(\frac{\sqrt{3}}{2}\right)^{2} = \frac{3}{4}$.`
          : r`Cuidado con los signos al multiplicar o restar valores negativos: usa paréntesis.`,
      ],
      solution: [
        step(
          r`Evalúa $${A}$: halla su punto terminal $(x, y)$ con el número de referencia y los signos del cuadrante, y aplica la definición.`,
          r`${pointDef(f1, t1, v1)}`,
          { prompt: r`¿Cuánto vale $${A}$?`, answer: rAnswer(v1) },
        ),
        step(r`Evalúa $${B}$ de la misma manera.`, r`${pointDef(f2, t2, v2)}`),
        step(r`Sustituye los valores y efectúa la operación.`, calc),
      ],
    };
  }
  throw new Error('valores-exactos: no se pudo generar una expresión');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿cuáles no están definidas?                                     */
/* -------------------------------------------------------------------------- */

function noDefinidas(rng: Rng, level: Level): Problem {
  const fn = rng.pick(['tan', 'sec', 'cot', 'csc'] as const);
  const xAxis = fn === 'tan' || fn === 'sec'; // se divide entre x
  const lo = level === 1 ? 0 : -4;
  const hi = level === 1 ? 4 : 6;
  const halves: Frac[] = [];
  for (let k = lo; k <= hi; k++) halves.push(Frac.of(k, 2));
  const undef = halves.filter((t) => trigRad(fn, t) === null);
  // «Engañosas»: múltiplos de π/2 donde sí está definida (ahí el otro eje vale 0).
  const near = halves.filter((t) => trigRad(fn, t) !== null);
  const other = SPECIAL0.filter((t) => !isAxis(t));

  const nUndef = level === 1 ? 1 : rng.pick([1, 2, 2]);
  const total = level === 1 ? 4 : 5;
  const chosen: Frac[] = [];
  const add = (t: Frac): void => {
    if (!chosen.some((c) => c.equals(t))) chosen.push(t);
  };
  for (const t of rng.shuffle(undef)) if (chosen.length < nUndef) add(t);
  const nearTarget = nUndef + (level === 1 ? 1 : 2);
  for (const t of rng.shuffle(near)) if (chosen.length < nearTarget) add(t);
  for (const t of rng.shuffle(other)) if (chosen.length < total) add(t);
  const options = rng.shuffle(chosen);
  const correct = options.map((t, idx) => (trigRad(fn, t) === null ? idx : -1)).filter((i) => i >= 0);

  const rows = options.map((t) => {
    const { sin, cos } = sinCos(t);
    const v = fnFromPoint(fn, cos, sin);
    const den = xAxis ? cos : sin;
    const num = fn === 'tan' ? sin : fn === 'cot' ? cos : rad(1);
    return [
      `$${piTex(t)}$`,
      `$${fmt.point(rTex(cos), rTex(sin))}$`,
      `$${divTex(rTex(num), den)}$`,
      v === null ? 'No definida' : `$${rTex(v)}$`,
    ];
  });
  const which = xAxis ? 'x' : 'y';
  const defn = { tan: r`\frac{y}{x}`, sec: r`\frac{1}{x}`, cot: r`\frac{x}{y}`, csc: r`\frac{1}{y}` }[fn];

  return {
    variant: 'no-definidas',
    statement: r`Selecciona **todos** los valores de $t$ para los que $${FN_TEX[fn]}\, t$ **no está definida**.`,
    answer: ans.multichoice(
      options.map((t) => `$${piTex(t)}$`),
      correct,
    ),
    seconds: 60,
    hints: [
      r`$${FN_TEX[fn]}\, t = ${defn}$: no está definida cuando $${which} = 0$.`,
      r`Halla el punto terminal de cada valor y revisa si su coordenada $${which}$ vale $0$.`,
    ],
    solution: [
      step(
        r`Con $P(t) = (x, y)$, ${FN_NAME[fn]} se define como $${FN_TEX[fn]}\, t = ${defn}$, así que **no está definida** cuando el denominador, $${which}$, vale $0$.`,
      ),
      step(
        r`Halla el punto terminal de cada valor de $t$ y comprueba si $${which} = 0$.`,
        undefined,
        { prompt: r`¿Cuántos de los valores dejan a $${FN_TEX[fn]}\, t$ sin definir?`, answer: ans.num(correct.length) },
        table({
          headers: [r`$t$`, r`$P(t)$`, r`$${FN_TEX[fn]}\, t$ como cociente`, r`Valor`],
          rows,
          alt: 'Tabla con cada valor de t, su punto terminal, el cociente que define la función y su valor, o la indicación de que no está definida.',
        }),
      ),
      step(
        r`No están definidos los valores donde $${which} = 0$: ${correct.map((i) => `$${piTex(options[i]!)}$`).join(', ')}. En los demás el denominador no es cero.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-funciones/valores-exactos',

  lesson: {
    intro: r`Con el círculo unitario, las seis funciones trigonométricas salen de las coordenadas del punto terminal $P(t) = (x, y)$: $\cos t = x$, $\sen t = y$ y, con ellas, $\tan t = \frac{y}{x}$, $\sec t = \frac{1}{x}$, $\csc t = \frac{1}{y}$ y $\cot t = \frac{x}{y}$. Para los múltiplos de $\frac{\pi}{6}$ y de $\frac{\pi}{4}$ esas coordenadas son valores exactos con raíces pequeñas, y se pueden reconstruir con un patrón sencillo en lugar de memorizarlas.`,

    visual: {
      text: r`En la primera figura aparecen los tres puntos del primer cuadrante. En cada uno, la coordenada \azul{horizontal} es el coseno y la coordenada \verde{vertical} es el seno. Observa que al subir el ángulo, el seno crece y el coseno decrece:

$$P\left(\frac{\pi}{6}\right) = \left(\azul{\frac{\sqrt{3}}{2}}, \verde{\frac{1}{2}}\right), \quad P\left(\frac{\pi}{4}\right) = \left(\azul{\frac{\sqrt{2}}{2}}, \verde{\frac{\sqrt{2}}{2}}\right), \quad P\left(\frac{\pi}{3}\right) = \left(\azul{\frac{1}{2}}, \verde{\frac{\sqrt{3}}{2}}\right)$$

La tabla muestra el patrón: los senos son $\frac{\sqrt{0}}{2}, \frac{\sqrt{1}}{2}, \frac{\sqrt{2}}{2}, \frac{\sqrt{3}}{2}, \frac{\sqrt{4}}{2}$ y los cosenos son los mismos en orden inverso. Para cualquier otro ángulo, usa su número de referencia y cambia los signos según el cuadrante. La última tabla recuerda cuándo una función no está definida.`,
      figures: [
        {
          figure: unitCircle({
            t: Frac.of(1, 4),
            legs: true,
            label: r`\left(\frac{\sqrt{2}}{2}, \frac{\sqrt{2}}{2}\right)`,
            extra: [
              { t: Frac.of(1, 6), label: r`\left(\frac{\sqrt{3}}{2}, \frac{1}{2}\right)` },
              { t: Frac.of(1, 3), label: r`\left(\frac{1}{2}, \frac{\sqrt{3}}{2}\right)` },
            ],
            alt: 'Círculo unitario con tres puntos en el primer cuadrante, correspondientes a pi sobre seis, pi sobre cuatro y pi sobre tres, cada uno con sus coordenadas exactas.',
          }),
          caption: r`Primer cuadrante: \azul{$\cos$ = $x$} y \verde{$\sen$ = $y$}.`,
        },
        {
          figure: table({
            headers: [r`$t$`, r`$0$`, r`$\frac{\pi}{6}$`, r`$\frac{\pi}{4}$`, r`$\frac{\pi}{3}$`, r`$\frac{\pi}{2}$`],
            rows: [
              [r`$\verde{\sen t}$`, r`$\frac{\sqrt{0}}{2} = 0$`, r`$\frac{\sqrt{1}}{2} = \frac{1}{2}$`, r`$\frac{\sqrt{2}}{2}$`, r`$\frac{\sqrt{3}}{2}$`, r`$\frac{\sqrt{4}}{2} = 1$`],
              [r`$\azul{\cos t}$`, r`$1$`, r`$\frac{\sqrt{3}}{2}$`, r`$\frac{\sqrt{2}}{2}$`, r`$\frac{1}{2}$`, r`$0$`],
              [r`$\tan t$`, r`$0$`, r`$\frac{\sqrt{3}}{3}$`, r`$1$`, r`$\sqrt{3}$`, r`no definida`],
            ],
            alt: 'Tabla de seno, coseno y tangente en cero, pi sobre seis, pi sobre cuatro, pi sobre tres y pi sobre dos.',
          }),
          caption: r`El seno sigue el patrón $\frac{\sqrt{0}}{2}$ a $\frac{\sqrt{4}}{2}$; el coseno, el patrón inverso.`,
        },
        {
          figure: table({
            headers: [r`Función`, r`Se divide entre`, r`No está definida cuando`, r`Ángulos (en $[0, 2\pi]$)`],
            rows: [
              [r`$\tan t,\ \sec t$`, r`$x = \cos t$`, r`$x = 0$`, r`$\frac{\pi}{2},\ \frac{3\pi}{2}$`],
              [r`$\cot t,\ \csc t$`, r`$y = \sen t$`, r`$y = 0$`, r`$0,\ \pi,\ 2\pi$`],
            ],
            alt: 'Tabla que indica cuándo no están definidas la tangente, secante, cotangente y cosecante.',
          }),
          caption: r`Si el denominador es cero, la función no está definida (no es «cero» ni «infinito»).`,
        },
      ],
    },

    auditory: {
      script:
        'Todo parte de un punto sobre el círculo de radio uno. Su coordenada horizontal es el coseno, y la vertical es el seno. Las otras cuatro funciones son cocientes de esas dos. ' +
        'La tangente es la vertical entre la horizontal. La cotangente es al revés. La secante es uno entre la horizontal, y la cosecante es uno entre la vertical. ' +
        'Para los ángulos del primer cuadrante hay un patrón fácil. Los senos de cero, treinta, cuarenta y cinco, sesenta y noventa grados son raíz de cero, raíz de uno, raíz de dos, raíz de tres y raíz de cuatro, todo entre dos. ' +
        'Los cosenos son esos mismos números en orden inverso. ' +
        'Para cualquier otro ángulo, busca su número de referencia, usa los valores del primer cuadrante y ponles los signos que toquen. ' +
        'Y atención: si el denominador es cero, la función no está definida. La tangente de noventa grados no existe, porque tendrías que dividir entre cero.',
      mnemonic: 'Senos: raíz de cero, uno, dos, tres y cuatro, entre dos. Cosenos: al revés.',
      selfTalk: '¿Por qué la tangente no está definida en pi sobre dos, pero la cotangente en ese mismo ángulo vale cero? Explícalo mirando el punto del círculo.',
    },

    reading: {
      text: r`**Definición.** Sea $P(t) = (x, y)$ el punto terminal de $t$ en el círculo unitario. Las seis funciones trigonométricas de $t$ son

$$\sen t = y, \quad \cos t = x, \quad \tan t = \frac{y}{x}, \quad \csc t = \frac{1}{y}, \quad \sec t = \frac{1}{x}, \quad \cot t = \frac{x}{y},$$

donde las cuatro últimas solo están definidas si el denominador no es cero: $\tan t$ y $\sec t$ requieren $x \neq 0$ (es decir, $t \neq \frac{\pi}{2} + k\pi$); $\cot t$ y $\csc t$ requieren $y \neq 0$ (es decir, $t \neq k\pi$), con $k$ entero.

**Valores en el primer cuadrante.** Para $t = 0,\ \frac{\pi}{6},\ \frac{\pi}{4},\ \frac{\pi}{3},\ \frac{\pi}{2}$:

- $\sen t = \frac{\sqrt{0}}{2},\ \frac{\sqrt{1}}{2},\ \frac{\sqrt{2}}{2},\ \frac{\sqrt{3}}{2},\ \frac{\sqrt{4}}{2}$, es decir, $0,\ \frac{1}{2},\ \frac{\sqrt{2}}{2},\ \frac{\sqrt{3}}{2},\ 1$.
- $\cos t$ toma los mismos valores en orden inverso: $1,\ \frac{\sqrt{3}}{2},\ \frac{\sqrt{2}}{2},\ \frac{1}{2},\ 0$.

**Procedimiento.**

1. Reduce $t$ a $t_0 \in [0, 2\pi)$ restando o sumando múltiplos de $2\pi$.
2. Halla el número de referencia $\bar t$ y el cuadrante de $t_0$.
3. Toma $(\cos\bar t, \sen\bar t)$ de la tabla y asigna los signos del cuadrante para obtener $P(t)$.
4. Aplica la definición de la función pedida con esos valores y racionaliza el denominador si queda un radical.

**Notas.**

- $\tan t = \frac{\sen t}{\cos t}$ y las funciones recíprocas satisfacen $\csc t = \frac{1}{\sen t}$, $\sec t = \frac{1}{\cos t}$, $\cot t = \frac{\cos t}{\sen t}$.
- Los valores de $\tan$ en el primer cuadrante son $\frac{\sqrt{3}}{3},\ 1,\ \sqrt{3}$ para $\frac{\pi}{6},\ \frac{\pi}{4},\ \frac{\pi}{3}$.
- «No definida» no es lo mismo que $0$: $\cot\frac{\pi}{2} = 0$ está definida, pero $\tan\frac{\pi}{2}$ no.`,
      terms: [
        { term: 'Valor exacto', def: r`Valor escrito con fracciones y radicales (como $\frac{\sqrt{3}}{2}$), sin aproximar con decimales.` },
        { term: 'Racionalizar', def: r`Quitar el radical del denominador multiplicando arriba y abajo por él: $\frac{1}{\sqrt{3}} = \frac{\sqrt{3}}{3}$.` },
        { term: 'Función no definida', def: r`Una función trigonométrica cuyo cociente tiene denominador $0$ en ese ángulo.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ por los ángulos especiales (usa los valores cercanos a $0.52$, $0.79$, $1.05$, $1.57$, ... que son $\frac{\pi}{6}$, $\frac{\pi}{4}$, $\frac{\pi}{3}$, $\frac{\pi}{2}$, ...). En una hoja arma una tabla con tres columnas: ángulo, $\cos$ y $\sen$ (lee $x$ y $y$ en los indicadores). **Predice** antes de mover: ¿qué signo tendrán $x$ y $y$ en el siguiente ángulo? Después calcula tú a mano $\tan$ como $\frac{y}{x}$ para cada fila y busca los ángulos donde $x$ o $y$ valen cero. ¿Qué función deja de estar definida en cada uno?`,
      explore: {
        params: [{ name: 'a', label: 't', min: 0, max: 6.2832, step: 0.2618, value: 0.5236 }],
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
        ],
        prompt: r`Usa $\azul{x}$ y $\verde{y}$ para calcular $\tan t = \frac{y}{x}$ y observa qué pasa cuando alguno vale $0$.`,
      },
    },

    formulas: [
      r`\sen t = y, \quad \cos t = x, \quad \tan t = \frac{y}{x}`,
      r`\csc t = \frac{1}{y}, \quad \sec t = \frac{1}{x}, \quad \cot t = \frac{x}{y}`,
      r`\sen t = \tfrac{\sqrt{0}}{2},\ \tfrac{\sqrt{1}}{2},\ \tfrac{\sqrt{2}}{2},\ \tfrac{\sqrt{3}}{2},\ \tfrac{\sqrt{4}}{2} \ \text{ para } t = 0,\ \tfrac{\pi}{6},\ \tfrac{\pi}{4},\ \tfrac{\pi}{3},\ \tfrac{\pi}{2}`,
    ],

    mistakes: [
      {
        wrong: r`$\tan\frac{\pi}{2} = 0$`,
        right: r`$\tan\frac{\pi}{2}$ no está definida`,
        why: r`En $P\left(\frac{\pi}{2}\right) = (0, 1)$ la tangente es $\frac{1}{0}$, y no se puede dividir entre cero. Es la cotangente, $\frac{0}{1}$, la que vale $0$.`,
      },
      {
        wrong: r`$\cos\frac{2\pi}{3} = \frac{1}{2}$`,
        right: r`$\cos\frac{2\pi}{3} = -\frac{1}{2}$`,
        why: r`Se olvidó el signo. El número de referencia es $\frac{\pi}{3}$ y su coseno es $\frac{1}{2}$, pero en el cuadrante II la coordenada $x$ es negativa.`,
      },
      {
        wrong: r`$\sec\frac{\pi}{6} = \frac{2}{\sqrt{3}}$ (y se deja así)`,
        right: r`$\sec\frac{\pi}{6} = \frac{2}{\sqrt{3}} = \frac{2\sqrt{3}}{3}$`,
        why: r`El valor exacto debe tener el denominador racionalizado: multiplica arriba y abajo por $\sqrt{3}$. Recuerda además que la secante es el recíproco del *coseno*: $\sec t = \frac{1}{x}$.`,
      },
    ],

    realWorld: r`Los valores exactos de $\frac{\pi}{6}$, $\frac{\pi}{4}$ y $\frac{\pi}{3}$ aparecen en estructuras (cerchas con ángulos de $30^\circ$, $45^\circ$ y $60^\circ$), en la descomposición de fuerzas y en las señales eléctricas de corriente alterna, donde se evalúan sin calculadora.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['una-funcion', 'desde-punto', 'no-definidas'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'desde-punto':
        return desdePunto(rng, level);
      case 'expresion':
        return expresion(rng, level);
      case 'no-definidas':
        return noDefinidas(rng, level);
      default:
        return unaFuncion(rng, level);
    }
  },
});
