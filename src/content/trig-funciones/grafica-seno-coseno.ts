/**
 * Gráficas de y = a·sen(bx) y y = a·cos(bx): amplitud, periodo y reconocimiento de la gráfica.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { ChoiceOption, GraphSpec, Level, Problem, Rng } from '@/core/types';
import {
  FN_TEX,
  sinusoidTex,
  sinusoidEx,
  periodOf,
  fracAnswer,
  words,
} from './_trig-funciones-a';

const VARIANTS = ['amplitud-periodo', 'desde-grafica', 'escribir-ecuacion', 'reconocer-grafica'] as const;
type Variant = (typeof VARIANTS)[number];
type SC = 'sin' | 'cos';

const fnName = (fn: SC): string => (fn === 'sin' ? 'seno' : 'coseno');
const eqTex = (fn: SC, a: Frac, b: Frac): string => sinusoidTex(fn, a, b);
const periodTex = (P: Frac): string => fmt.pi(P.n, P.d);
const periodEx = (P: Frac): string => ex.pi(P.n, P.d);
const num = (f: Frac): string => fmt.num(f);
/** `\frac{2\pi}{b}` (con b > 0); si b = 1 queda solo `2\pi`. */
const twoPiOver = (b: Frac): string => (b.equals(1) ? r`2\pi` : r`\frac{2\pi}{${num(b)}}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: amplitud y periodo desde la ecuación                            */
/* -------------------------------------------------------------------------- */

function amplitudPeriodo(rng: Rng, level: Level): Problem {
  let fn: SC = rng.pick(['sin', 'cos'] as const);
  let a = Frac.of(3);
  let b = Frac.of(2);
  for (let i = 0; i < 100; i++) {
    fn = rng.pick(['sin', 'cos'] as const);
    if (level === 1) {
      a = Frac.of(rng.int(2, 5));
      b = Frac.of(rng.pick([2, 3, 4]));
    } else if (level === 2) {
      a = Frac.of(rng.intNZ(-5, 5));
      b = Frac.of(rng.pick([1, 1, 2, 3, 4, 5, 6]), rng.pick([1, 1, 2, 3]));
    } else {
      a = Frac.of(rng.pick([1, 3, 5]), rng.pick([2, 3, 4])).mul(rng.sign());
      b = Frac.of(rng.pick([1, 3, 5, 2, 3]), rng.pick([2, 3, 4, 5])).mul(rng.bool(0.25) ? -1 : 1);
    }
    if (a.abs().equals(1) && b.abs().equals(1)) continue;
    break;
  }
  const A = a.abs();
  const P = periodOf(b);
  const bAbs = b.abs();
  const eq = eqTex(fn, a, b);
  const bNeg = b.sign() < 0;

  return {
    variant: 'amplitud-periodo',
    statement: r`Halla la amplitud y el periodo de $y = ${eq}$. Escribe el periodo como múltiplo de $\pi$.`,
    answer: ans.multi([
      [r`Amplitud`, fracAnswer(A)],
      [r`Periodo`, ans.exact(periodEx(P))],
    ]),
    answerLatex: r`\text{amplitud } ${num(A)}, \quad \text{periodo } ${periodTex(P)}`,
    oracle: [
      { kind: 'value', expr: `abs(${a.toExpr()})`, part: 0 },
      { kind: 'value', expr: `2pi/abs(${b.toExpr()})`, part: 1 },
    ],
    seconds: level === 1 ? 40 : level === 2 ? 60 : 90,
    hints: [
      r`En $y = a\${fn === 'sin' ? 'sen' : 'cos'}(bx)$, la amplitud solo depende de $a$ y el periodo solo depende de $b$.`.replace('\\${fn === \'sin\' ? \'sen\' : \'cos\'}', FN_TEX[fn]),
      r`Amplitud: $|a|$ (siempre positiva). Periodo: $\frac{2\pi}{|b|}$.`,
    ],
    solution: [
      step(
        r`Compara con $y = a\,${FN_TEX[fn]}(bx)$ para identificar $a$ y $b$.`,
        r`a = ${num(a)}, \qquad b = ${num(b)}`,
      ),
      step(
        r`La amplitud es la distancia de la línea central a una cresta: es $|a|$, siempre positiva (el signo de $a$ solo indica si la onda está reflejada).`,
        r`\text{amplitud} = |a| = \left|${num(a)}\right| = ${num(A)}`,
        { prompt: r`¿Cuál es la amplitud?`, answer: fracAnswer(A) },
      ),
      step(
        r`El periodo es la longitud de un ciclo: $\frac{2\pi}{|b|}$${bNeg ? r`. Usa el valor absoluto de $b$: el signo de $b$ no cambia la longitud del ciclo` : ''}. ${bAbs.cmp(1) > 0 ? 'Como $|b| > 1$, el ciclo se acorta respecto a $2\\pi$.' : bAbs.equals(1) ? 'Como $|b| = 1$, el ciclo mide lo mismo que el básico.' : 'Como $|b| < 1$, el ciclo se alarga respecto a $2\\pi$.'}`,
        r`\text{periodo} = \frac{2\pi}{|b|} = ${twoPiOver(bAbs)} = ${periodTex(P)}`,
        { prompt: r`¿Cuál es el periodo? (como múltiplo de $\pi$)`, answer: ans.exact(periodEx(P)) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: leer a y b de una gráfica                                       */
/* -------------------------------------------------------------------------- */

function cycleFigure(fn: SC, a: Frac, b: Frac): GraphSpec {
  const A = a.abs().toNumber();
  const P = periodOf(b).toNumber() * Math.PI;
  const y0 = fn === 'cos' ? a.toNumber() : 0;
  return graph({
    x: [-P / 2, (3 * P) / 2],
    y: [-(A + 1), A + 1],
    piTicks: true,
    fns: [{ expr: sinusoidEx(fn, a, b), color: 'azul' }],
    points: [
      { x: 0, y: y0, color: 'rojo' },
      { x: P, y: y0, color: 'rojo' },
    ],
    alt: `Curva azul tipo ${fnName(fn)} que se repite. Dos puntos rojos sobre el eje horizontal o sobre la curva marcan el inicio y el final de un ciclo completo.`,
  });
}

function desdeGrafica(rng: Rng, level: Level): Problem {
  let fn: SC = 'sin';
  let a = Frac.of(2);
  let b = Frac.of(2);
  for (let i = 0; i < 100; i++) {
    fn = rng.pick(['sin', 'cos'] as const);
    if (level === 1) {
      a = Frac.of(rng.int(2, 4));
      b = Frac.of(rng.pick([2, 1, 4]));
    } else {
      a = Frac.of(rng.intNZ(-4, 4));
      b = rng.pick(level === 2 ? [Frac.of(4), Frac.of(2), Frac.of(1), Frac.of(1, 2)] : [Frac.of(2), Frac.of(4, 3), Frac.of(2, 3), Frac.of(1, 2), Frac.of(4)]);
    }
    if (a.abs().equals(1) && b.equals(1)) continue;
    break;
  }
  const A = a.abs();
  const P = periodOf(b);
  const startUp = a.sign() > 0;
  const fig = cycleFigure(fn, a, b);

  return {
    variant: 'desde-grafica',
    statement: r`La figura muestra la gráfica de $y = a\,${FN_TEX[fn]}(bx)$ con $b > 0$. Los puntos rojos marcan un ciclo completo. Halla $a$ y $b$.`,
    figure: fig,
    answer: ans.multi([
      [r`$a =$`, fracAnswer(a)],
      [r`$b =$`, fracAnswer(b)],
    ]),
    answerLatex: r`a = ${num(a)}, \quad b = ${num(b)}`,
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`La amplitud $|a|$ es la altura máxima de la onda; el signo de $a$ se decide por cómo empieza la curva en $x = 0$.`,
      r`Un ciclo va de un punto rojo al otro: esa distancia es el periodo $P = \frac{2\pi}{b}$, de donde $b = \frac{2\pi}{P}$.`,
    ],
    solution: [
      step(
        r`La curva llega hasta $y = ${num(A)}$ y baja hasta $y = -${num(A)}$, así que la amplitud es $${num(A)}$.`,
        r`|a| = ${num(A)}`,
        { prompt: r`¿Cuál es la amplitud $|a|$?`, answer: fracAnswer(A) },
      ),
      step(
        fn === 'sin'
          ? r`Para $\sen$, la curva pasa por el origen en $x = 0$; aquí ${startUp ? 'sube' : 'baja'} al empezar, así que $a$ es ${startUp ? 'positiva' : 'negativa'}.`
          : r`Para $\cos$, en $x = 0$ la curva está en $y = a$ (porque $\cos 0 = 1$); aquí está en $y = ${num(a)}$, así que $a$ es ${startUp ? 'positiva' : 'negativa'}.`,
        r`a = ${num(a)}`,
      ),
      step(
        r`Un ciclo completo va de $x = 0$ a $x = ${periodTex(P)}$ (los puntos rojos), así que ése es el periodo.`,
        r`P = ${periodTex(P)}`,
        { prompt: r`¿Cuál es el periodo? (como múltiplo de $\pi$)`, answer: ans.exact(periodEx(P)) },
      ),
      step(
        r`Despeja $b$ de $P = \frac{2\pi}{b}$.`,
        r`b = \frac{2\pi}{P} = \frac{2\pi}{${periodTex(P)}} = ${num(b)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: escribir la ecuación a partir de amplitud y periodo             */
/* -------------------------------------------------------------------------- */

function escribirEcuacion(rng: Rng, level: Level): Problem {
  const fn: SC = rng.pick(['sin', 'cos'] as const);
  let A: Frac;
  let b: Frac;
  let reflected: boolean;
  if (level === 1) {
    A = Frac.of(rng.int(2, 5));
    b = Frac.of(rng.pick([2, 3, 4, 1]), rng.pick([1, 1, 1]));
    if (b.equals(1)) b = Frac.of(1, 2);
    reflected = false;
  } else if (level === 2) {
    A = Frac.of(rng.int(1, 5));
    b = rng.pick([Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(1, 2), Frac.of(1, 3), Frac.of(2, 3), Frac.of(3, 2)]);
    reflected = rng.bool(0.4);
  } else {
    A = Frac.of(rng.pick([1, 3, 5, 3]), rng.pick([2, 2, 4, 3]));
    b = rng.pick([Frac.of(3, 4), Frac.of(5, 2), Frac.of(1, 4), Frac.of(2, 5), Frac.of(4, 3), Frac.of(5, 3)]);
    reflected = rng.bool(0.5);
  }
  if (A.equals(1) && b.equals(1)) b = Frac.of(2);
  const a = reflected ? A.neg() : A;
  const P = periodOf(b);
  const eq = eqTex(fn, a, b);

  return {
    variant: 'escribir-ecuacion',
    statement: r`Una función de la forma $y = a\,${FN_TEX[fn]}(bx)$, con $b > 0$${reflected ? r` y $a < 0$` : ''}, tiene amplitud $${num(A)}$ y periodo $${periodTex(P)}$. Escribe su ecuación.`,
    answer: ans.eq('y', sinusoidEx(fn, a, b), 'explicit'),
    answerLatex: r`y = ${eq}`,
    seconds: level === 3 ? 90 : 60,
    hints: [
      r`La amplitud es $|a|$ y el periodo es $\frac{2\pi}{b}$. ${reflected ? 'Como $a < 0$, usa el valor negativo.' : ''}`,
      r`Despeja $b$ de $P = \frac{2\pi}{b}$ y sustituye $a$ y $b$ en $y = a\,${FN_TEX[fn]}(bx)$.`,
    ],
    solution: [
      step(
        reflected
          ? r`La amplitud es $|a| = ${num(A)}$ y se pide $a < 0$, así que $a = -${num(A)}$.`
          : r`La amplitud es $|a| = ${num(A)}$ y $a$ es positiva, así que $a = ${num(A)}$.`,
        r`a = ${num(a)}`,
      ),
      step(
        r`El periodo es $P = \frac{2\pi}{b}$; despeja $b$ y sustituye $P = ${periodTex(P)}$.`,
        r`b = \frac{2\pi}{P} = \frac{2\pi}{${periodTex(P)}} = ${num(b)}`,
        { prompt: r`¿Cuánto vale $b$?`, answer: fracAnswer(b) },
      ),
      step(
        r`Sustituye $a$ y $b$ en $y = a\,${FN_TEX[fn]}(bx)$ (la función es de ${fnName(fn)}).`,
        r`y = ${eq}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la gráfica                                            */
/* -------------------------------------------------------------------------- */

interface Wave {
  fn: SC;
  a: Frac;
  b: Frac;
}
const wkey = (w: Wave): string => `${w.fn}|${w.a.toExpr()}|${w.b.toExpr()}`;

function describe(w: Wave): string {
  const up = w.a.sign() > 0;
  const start =
    w.fn === 'sin'
      ? `pasa por el origen y ${up ? 'sube' : 'baja'}`
      : `empieza en ${up ? 'un máximo' : 'un mínimo'} sobre el eje vertical`;
  const n = w.b.mul(2).toNumber(); // ciclos entre -2π y 2π
  const cyc = n === 1 ? 'un ciclo completo' : `${words(n)} ciclos completos`;
  return `Onda azul que ${start}, llega a una altura de ${words(Math.abs(w.a.toNumber()))} y tiene ${cyc} entre menos dos pi y dos pi.`;
}

function waveFigure(w: Wave): GraphSpec {
  return graph({
    x: [-2 * Math.PI, 2 * Math.PI],
    y: [-4, 4],
    piTicks: true,
    fns: [{ expr: sinusoidEx(w.fn, w.a, w.b), color: 'azul' }],
    alt: describe(w),
  });
}

function reconocerGrafica(rng: Rng, level: Level): Problem {
  const bs = level === 3 ? [Frac.of(1, 2), Frac.of(1), Frac.of(3, 2), Frac.of(2), Frac.of(3)] : [Frac.of(1, 2), Frac.of(1), Frac.of(2)];
  const amps = [1, 2, 3];
  let base: Wave = { fn: 'cos', a: Frac.of(2), b: Frac.of(2) };
  let options: Wave[] = [];
  for (let i = 0; i < 100; i++) {
    base = {
      fn: rng.pick(['sin', 'cos'] as const),
      a: Frac.of(rng.pick(amps)).mul(level === 1 ? 1 : rng.sign()),
      b: rng.pick(bs),
    };
    if (base.a.equals(1) && base.b.equals(1) && level === 1) continue;
    const cands: Wave[] = [
      { ...base, a: base.a.neg() },
      { ...base, fn: base.fn === 'sin' ? 'cos' : 'sin' },
      { ...base, b: rng.pick(bs.filter((x) => !x.equals(base.b))) },
      { ...base, a: Frac.of(rng.pick(amps.filter((x) => x !== base.a.abs().toNumber()))).mul(base.a.sign()) },
    ];
    // En el nivel 1 la amplitud siempre es positiva: la reflexión se sustituye por otro cambio.
    const pool = level === 1 ? cands.slice(1) : cands;
    const picked: Wave[] = [];
    for (const c of rng.shuffle(pool)) {
      if (picked.length < 3 && wkey(c) !== wkey(base) && !picked.some((p) => wkey(p) === wkey(c))) picked.push(c);
    }
    if (picked.length === 3) {
      options = [base, ...picked];
      break;
    }
  }
  const opts: ChoiceOption[] = options.map((w) => ({ figure: waveFigure(w) }));
  const A = base.a.abs();
  const up = base.a.sign() > 0;
  const P = periodOf(base.b);

  return {
    variant: 'reconocer-grafica',
    statement: r`¿Cuál de las gráficas corresponde a $y = ${eqTex(base.fn, base.a, base.b)}$?`,
    answer: ans.choice(opts, 0),
    seconds: 60,
    hints: [
      r`Mira primero la altura máxima (la amplitud) y cómo empieza la curva en $x = 0$: ${base.fn === 'sin' ? 'el seno parte de $0$' : 'el coseno parte de su valor máximo o mínimo'}.`,
      r`Después cuenta cuántos ciclos completos caben entre $-2\pi$ y $2\pi$: son $\frac{4\pi}{P}$ ciclos.`,
    ],
    solution: [
      step(
        r`Amplitud: $|a| = ${num(A)}$, así que la onda sube hasta $${num(A)}$ y baja hasta $-${num(A)}$.`,
      ),
      step(
        base.fn === 'sin'
          ? r`Es un seno: en $x = 0$ vale $0$. Como $a$ es ${up ? 'positiva' : 'negativa'}, la curva ${up ? 'sube' : 'baja'} al salir del origen.`
          : r`Es un coseno: en $x = 0$ vale $a = ${num(base.a)}$, o sea que la curva empieza en un ${up ? 'máximo' : 'mínimo'} sobre el eje vertical.`,
        r`y(0) = ${base.fn === 'sin' ? '0' : num(base.a)}`,
      ),
      step(
        r`Periodo: $P = \frac{2\pi}{b} = ${periodTex(P)}$. Entre $-2\pi$ y $2\pi$ (longitud $4\pi$) caben $\frac{4\pi}{P} = ${num(Frac.of(2).mul(base.b))}$ ciclos.`,
        twoPiOver(base.b) === periodTex(P) ? r`P = ${periodTex(P)}` : r`P = ${twoPiOver(base.b)} = ${periodTex(P)}`,
      ),
      step(r`La gráfica que cumple las tres cosas a la vez es la correcta; las otras difieren en la altura, en cómo empiezan o en el número de ciclos.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-funciones/grafica-seno-coseno',

  lesson: {
    intro: r`Las funciones $y = a\,\sen(bx)$ y $y = a\,\cos(bx)$ describen ondas que se repiten. La **amplitud** $|a|$ es la altura de la onda desde su línea central hasta una cresta, y el **periodo** $\frac{2\pi}{|b|}$ es la longitud de un ciclo completo. Con $a$ y $b$ puedes reconocer la gráfica, y a partir de la gráfica puedes recuperar $a$ y $b$.`,

    visual: {
      text: r`En la primera figura, la onda \azul{azul} $y = 2\sen x$ es la gris $y = \sen x$ estirada verticalmente: sube hasta \verde{$2$} en lugar de $1$, y el segmento \verde{verde} mide la **amplitud**. En la segunda, $y = \sen(2x)$ completa su ciclo en la mitad de longitud: el segmento \naranja{naranja} mide el **periodo**, $P = \frac{2\pi}{2} = \pi$.

$$y = \verde{a}\,\sen(\naranja{b}x) \qquad \text{amplitud} = \verde{|a|}, \quad \text{periodo} = \frac{2\pi}{\naranja{|b|}}$$

Si $a < 0$ la onda se refleja respecto al eje $x$. La tabla da los **cinco puntos clave** de un ciclo, que bastan para trazar cualquier onda: se reparten a intervalos de un cuarto del periodo.`,
      figures: [
        {
          figure: graph({
            x: [-Math.PI, 2 * Math.PI + 0.5],
            y: [-3, 3],
            piTicks: true,
            fns: [
              { expr: 'sin(x)', color: 'gris', dashed: true },
              { expr: '2sin(x)', color: 'azul' },
            ],
            segments: [{ from: [Math.PI / 2, 0], to: [Math.PI / 2, 2], color: 'verde', label: r`2` }],
            alt: 'Dos ondas seno: una gris punteada que llega a uno y una azul que llega a dos. Un segmento verde vertical marca la altura dos de la onda azul.',
          }),
          caption: r`$y = 2\sen x$ (azul) llega a \verde{$2$}; $y = \sen x$ (gris) llega a $1$.`,
        },
        {
          figure: graph({
            x: [-Math.PI / 2, 5 * Math.PI / 2],
            y: [-2, 2],
            piTicks: true,
            fns: [
              { expr: 'sin(x)', color: 'gris', dashed: true },
              { expr: 'sin(2x)', color: 'azul' },
            ],
            segments: [{ from: [0, 0], to: [Math.PI, 0], color: 'naranja', label: r`\pi` }],
            alt: 'Dos ondas seno: una gris punteada con ciclo de dos pi y una azul que completa su ciclo en pi. Un segmento naranja sobre el eje horizontal va de cero a pi.',
          }),
          caption: r`$y = \sen(2x)$ repite su ciclo cada \naranja{$\pi$}; $y = \sen x$, cada $2\pi$.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$0$`, r`$\frac{P}{4}$`, r`$\frac{P}{2}$`, r`$\frac{3P}{4}$`, r`$P$`],
            rows: [
              [r`$y = a\sen(bx)$`, r`$0$`, r`$a$`, r`$0$`, r`$-a$`, r`$0$`],
              [r`$y = a\cos(bx)$`, r`$a$`, r`$0$`, r`$-a$`, r`$0$`, r`$a$`],
            ],
            alt: 'Tabla con los cinco puntos clave de un ciclo del seno y del coseno, en x igual a cero, un cuarto, la mitad, tres cuartos y el periodo completo.',
          }),
          caption: r`Con $P = \frac{2\pi}{b}$ (y $b > 0$), los cinco puntos clave de un ciclo.`,
        },
      ],
    },

    auditory: {
      script:
        'Una onda tiene dos medidas básicas: qué tan alta es y cada cuánto se repite. La altura es la amplitud: es la distancia desde la línea central hasta la cresta. En la función a por seno de be equis, la amplitud es el valor absoluto de a. ' +
        'Si a es negativo, la onda se voltea de arriba hacia abajo, pero la altura no cambia: la amplitud nunca es negativa. ' +
        'Lo que se repite se llama periodo. Para seno y coseno básicos, un ciclo mide dos pi. Si multiplicas la equis por be, el ciclo se encoge o se estira: el periodo es dos pi entre el valor absoluto de be. ' +
        'Por ejemplo, seno de dos equis completa un ciclo en la mitad de espacio, así que su periodo es pi. Y seno de equis medios tarda el doble: su periodo es cuatro pi. ' +
        'Recuerda: a manda en la altura, be manda en el ancho.',
      mnemonic: 'a manda en la altura; b manda en el ancho, y el ancho es dos pi entre b.',
      selfTalk: 'Sin mirar apuntes: ¿qué hace a con la gráfica y qué hace b? Explica por qué multiplicar la equis por un número mayor que uno hace el ciclo más corto.',
    },

    reading: {
      text: r`**Definición.** Para $a \neq 0$ y $b \neq 0$, las funciones $y = a\,\sen(bx)$ y $y = a\,\cos(bx)$ son *senoidales*. Su **amplitud** es $|a|$ y su **periodo** es

$$P = \frac{2\pi}{|b|}.$$

La gráfica oscila entre $y = -|a|$ y $y = |a|$ y se repite cada $P$ unidades.

**Procedimiento** para hallar amplitud y periodo.

1. Escribe la función como $y = a\,\sen(bx)$ o $y = a\,\cos(bx)$ e identifica $a$ y $b$.
2. La amplitud es $|a|$.
3. El periodo es $\frac{2\pi}{|b|}$.

**Procedimiento** para trazar un ciclo.

1. Calcula $P$ y marca en el eje $x$ los puntos $0$, $\frac{P}{4}$, $\frac{P}{2}$, $\frac{3P}{4}$ y $P$.
2. Para $\sen$ (con $a > 0$): $0,\ a,\ 0,\ -a,\ 0$. Para $\cos$ (con $a > 0$): $a,\ 0,\ -a,\ 0,\ a$.
3. Une los puntos con una curva suave. Si $a < 0$, cambia el signo de las alturas (reflexión respecto al eje $x$).

**Notas.**

- $b$ no cambia la amplitud y $a$ no cambia el periodo.
- Si $|b| > 1$ la onda se comprime horizontalmente (ciclos más cortos); si $0 < |b| < 1$ se estira.
- Para leer $a$ y $b$ de una gráfica: la altura máxima da $|a|$; la distancia entre dos crestas consecutivas da $P$, y $|b| = \frac{2\pi}{P}$.
- $\cos(-bx) = \cos(bx)$ y $\sen(-bx) = -\sen(bx)$: un $b$ negativo no cambia el periodo.`,
      terms: [
        { term: 'Amplitud', def: r`Distancia de la línea central a una cresta de la onda: $|a|$ en $y = a\sen(bx)$.` },
        { term: 'Periodo', def: r`Longitud mínima de un ciclo completo; en $y = a\sen(bx)$ vale $\frac{2\pi}{|b|}$.` },
        { term: 'Ciclo', def: r`Tramo de la gráfica que se repite una y otra vez a lo largo del eje $x$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$ y observa la onda $y = a\sen(bx)$. **Predice** antes de cada cambio. Luego consigue: 1) una onda que llegue a $2$ y complete su ciclo en $\pi$; 2) una onda que llegue a $3$ y tarde $4\pi$ en repetirse (¿qué valor de $b$?); 3) una onda reflejada (que empiece bajando). Anota qué deslizador cambió la altura y cuál el ancho, y comprueba que el punto rojo (primera cresta si $a > 0$, primer valle si $a < 0$) está siempre en $x = \frac{\pi}{2b}$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 2 },
          { name: 'b', label: 'b', min: 0.5, max: 4, step: 0.5, value: 1 },
        ],
        graph: {
          type: 'graph',
          x: [-3.2, 13.2],
          y: [-3.6, 3.6],
          piTicks: true,
          fns: [{ expr: 'a*sin(b*x)', color: 'azul' }],
          hlines: [
            { at: 'a', color: 'verde', dashed: true },
            { at: '-a', color: 'verde', dashed: true },
          ],
          segments: [{ from: [0, 0], to: ['2*pi/b', 0], color: 'naranja' }],
          points: [{ x: 'pi/(2*b)', y: 'a', color: 'rojo' }],
          alt: 'Onda seno azul con amplitud a y frecuencia b controladas por deslizadores; líneas verdes punteadas marcan la altura máxima y mínima, y un segmento naranja sobre el eje horizontal mide un periodo.',
        },
        readouts: [
          { label: r`Amplitud $|a|$`, expr: 'abs(a)', decimals: 1 },
          { label: r`Periodo $\frac{2\pi}{b}$`, expr: '2*pi/b', decimals: 2 },
          { label: r`Periodo en múltiplos de $\pi$`, expr: '2/b', decimals: 2 },
        ],
        prompt: r`Las líneas \verde{verdes} marcan $\pm a$ y el segmento \naranja{naranja} mide un periodo.`,
      },
    },

    formulas: [
      r`y = a\,\sen(bx) \quad \text{o} \quad y = a\,\cos(bx)`,
      r`\text{amplitud} = |a|`,
      r`\text{periodo} = \frac{2\pi}{|b|}`,
    ],

    mistakes: [
      {
        wrong: r`La amplitud de $y = -3\sen x$ es $-3$.`,
        right: r`La amplitud es $3$.`,
        why: r`La amplitud es una distancia, así que no es negativa: es $|a|$. El signo de $a$ solo dice que la onda está reflejada (empieza bajando).`,
      },
      {
        wrong: r`El periodo de $y = \sen(2x)$ es $4\pi$.`,
        right: r`El periodo es $\frac{2\pi}{2} = \pi$.`,
        why: r`Multiplicar $x$ por $2$ hace que la onda avance el doble de rápido, así que el ciclo se acorta: se *divide* $2\pi$ entre $b$, no se multiplica.`,
      },
      {
        wrong: r`La amplitud de $y = 2\sen(3x)$ es $6$.`,
        right: r`La amplitud es $2$, y el periodo es $\frac{2\pi}{3}$.`,
        why: r`Cada número hace un trabajo distinto: $a$ controla la altura y $b$ el ancho del ciclo. No se multiplican entre sí.`,
      },
    ],

    realWorld: r`Una nota musical es una onda senoidal: la amplitud es el volumen y el periodo determina qué tan aguda o grave suena (frecuencia = 1/periodo). La corriente alterna de un enchufe y las mareas también se modelan así.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'escribir-ecuacion':
        return escribirEcuacion(rng, level);
      case 'reconocer-grafica':
        return reconocerGrafica(rng, level);
      default:
        return amplitudPeriodo(rng, level);
    }
  },
});
