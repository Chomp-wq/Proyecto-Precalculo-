/**
 * Método de Euler: aproximar la solución de un problema de valor inicial paso a paso.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { rhsPool, type Rhs } from './_ecuaciones-diferenciales-a';

const VARIANTS = ['un-paso', 'varios-pasos', 'error-exacto', 'concavidad'] as const;
type Variant = (typeof VARIANTS)[number];

/** Decimal para mostrar (los números de estos ejercicios son decimales finitos cortos). */
const D = (v: Frac): string => fmt.num(v.toNumber());

/** Paréntesis a un número ya escrito si es negativo. */
const paren = (t: string): string => (t.startsWith('-') ? `(${t})` : t);

/** ¿Es un decimal finito con a lo más 6 cifras? */
function isShort(v: Frac): boolean {
  let d = v.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1 && v.d <= 1_000_000;
}

interface Run {
  xs: Frac[];
  ys: Frac[];
  ms: Frac[];
}

/** Aplica n pasos de Euler. `ms[k]` es f(x_k, y_k). */
function euler(rhs: Rhs, x0: Frac, y0: Frac, h: Frac, n: number): Run {
  const xs = [x0];
  const ys = [y0];
  const ms: Frac[] = [];
  for (let k = 0; k < n; k++) {
    const m = rhs.f(xs[k], ys[k]);
    ms.push(m);
    xs.push(xs[k].add(h));
    ys.push(ys[k].add(h.mul(m)));
  }
  return { xs, ys, ms };
}

/** Expresión anidada del motor que calcula y_n por Euler (oráculo independiente). */
function nestedExpr(rhs: Rhs, xs: Frac[], y0: Frac, h: Frac, n: number): string {
  let e = `(${y0.toNumber()})`;
  for (let k = 0; k < n; k++) {
    const fk = rhs.expr.replace(/(?<![A-Za-z])([xy])(?![A-Za-z])/g, (_m, v: string) => (v === 'x' ? `(${xs[k].toNumber()})` : e));
    e = `(${e} + ${h.toNumber()}*(${fk}))`;
  }
  return e;
}

const H_CHOICES = [Frac.of(1, 2), Frac.of(1, 5), Frac.of(1, 10), Frac.of(1, 4)];

interface Setup {
  rhs: Rhs;
  x0: Frac;
  y0: Frac;
  h: Frac;
  n: number;
  run: Run;
}

/** Datos de un PVI de Euler con números cómodos (decimales cortos, sin valores enormes). */
function setup(rng: Rng, level: Level, n: number): Setup {
  for (let i = 0; i < 300; i++) {
    const rhs = rng.pick(rhsPool(level, false));
    const x0 = Frac.of(level === 1 ? rng.pick([0, 0, 1]) : rng.pick([0, 0, 1, -1, 2]));
    const y0 = Frac.of(level === 1 ? rng.int(1, 4) : rng.int(-3, 4));
    if (level >= 2 && y0.isZero()) continue;
    const h = level === 1 ? rng.pick([Frac.of(1, 2), Frac.of(1, 5), Frac.of(1, 10)]) : rng.pick(H_CHOICES);
    const run = euler(rhs, x0, y0, h, n);
    if (!run.ys.every(isShort) || !run.ms.every(isShort)) continue;
    if (run.ys.some((y) => Math.abs(y.toNumber()) > 120) || run.ys.every((y) => y.equals(run.ys[0]))) continue;
    // El primer paso debe cambiar y.
    if (run.ms[0].isZero()) continue;
    return { rhs, x0, y0, h, n, run };
  }
  const rhs = rhsPool(1)[0];
  const x0 = Frac.of(0);
  const y0 = Frac.of(1);
  const h = Frac.of(1, 2);
  return { rhs, x0, y0, h, n, run: euler(rhs, x0, y0, h, n) };
}

/** Texto del PVI. */
function ivp(s: Setup): string {
  return r`$y' = ${s.rhs.tex}, \quad y(${D(s.x0)}) = ${D(s.y0)}$`;
}

/** Línea de un paso k → k+1 con sustitución. */
function stepLine(s: Setup, k: number): string {
  const { rhs, run, h } = s;
  const xs = fmt.paren(run.xs[k].toNumber());
  const ys = fmt.paren(run.ys[k].toNumber());
  return r`y_{${k + 1}} = y_{${k}} + h\,f(x_{${k}}, y_{${k}}) = ${D(run.ys[k])} + ${D(h)}\left(${rhs.at(xs, ys)}\right) = ${D(run.ys[k])} + ${D(h)}\left(${D(run.ms[k])}\right) = ${D(run.ys[k + 1])}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: un paso                                                        */
/* -------------------------------------------------------------------------- */

function unPaso(rng: Rng, level: Level): Problem {
  const s = setup(rng, level, 1);
  const { rhs, run, h } = s;
  const y1 = run.ys[1];
  return {
    variant: 'un-paso',
    statement: r`Considera el problema de valor inicial ${ivp(s)}. Usa un paso del método de Euler con $h = ${D(h)}$ para aproximar $y(${D(run.xs[1])})$. Escribe el resultado como decimal exacto.`,
    answer: ans.num(y1.toNumber()),
    oracle: { kind: 'value', expr: nestedExpr(rhs, run.xs, s.y0, h, 1) },
    seconds: level === 1 ? 50 : 80,
    hints: [
      r`El método de Euler avanza con la recta tangente: $y_{1} = y_{0} + h\,f(x_{0}, y_{0})$.`,
      r`Primero calcula la pendiente $f(x_{0}, y_{0})$ sustituyendo el punto inicial en el lado derecho de la ecuación.`,
    ],
    solution: [
      step(r`Identifica los datos: el punto inicial $(x_{0}, y_{0}) = ${fmt.point(D(s.x0), D(s.y0))}$, el paso $h = ${D(h)}$ y $f(x, y) = ${rhs.tex}$.`),
      step(
        r`Calcula la pendiente en el punto inicial: sustituye $x_{0}$ y $y_{0}$ en $f$.`,
        r`f(x_{0}, y_{0}) = ${rhs.at(fmt.paren(run.xs[0].toNumber()), fmt.paren(run.ys[0].toNumber()))} = ${D(run.ms[0])}`,
        { prompt: r`¿Cuánto vale la pendiente $f(x_{0}, y_{0})$?`, answer: ans.num(run.ms[0].toNumber()) },
      ),
      step(r`Avanza sobre la tangente: suma a $y_{0}$ el avance $h\,f(x_{0}, y_{0})$.`, r`y_{1} = ${D(run.ys[0])} + ${D(h)}\left(${D(run.ms[0])}\right) = ${D(y1)}`),
      step(r`Así, $y(${D(run.xs[1])}) \approx ${D(y1)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: varios pasos con tabla                                         */
/* -------------------------------------------------------------------------- */

function variosPasos(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : level === 2 ? 3 : 4;
  const s = setup(rng, level, n);
  const { rhs, run, h } = s;
  const decimals = level === 3 ? 3 : 2;
  const yN = run.ys[n];
  const xF = run.xs[n];
  const rows: string[][] = [];
  for (let k = 0; k <= n; k++) {
    rows.push([`${k}`, r`$${D(run.xs[k])}$`, r`$${D(run.ys[k])}$`, k < n ? r`$${D(run.ms[k])}$` : '—']);
  }
  return {
    variant: 'varios-pasos',
    statement: r`Considera el problema de valor inicial ${ivp(s)}. Usa el método de Euler con paso $h = ${D(h)}$ para aproximar $y(${D(xF)})$. Redondea a ${decimals === 2 ? 'dos' : 'tres'} decimales.`,
    answer: ans.rounded(yN.toNumber(), decimals),
    oracle: { kind: 'value', expr: nestedExpr(rhs, run.xs, s.y0, h, n) },
    calc: true,
    seconds: 60 * (n + 1),
    hints: [
      r`Cada paso usa $y_{k+1} = y_{k} + h\,f(x_{k}, y_{k})$ y $x_{k+1} = x_{k} + h$. Organiza los cálculos en una tabla.`,
      r`En cada paso la pendiente se calcula con el punto **nuevo** que acabas de obtener, no con el inicial.`,
    ],
    solution: [
      step(
        r`Determina cuántos pasos hay que dar: de $x_{0} = ${D(s.x0)}$ hasta $${D(xF)}$ con $h = ${D(h)}$.`,
        r`n = \frac{${D(xF)} - ${fmt.paren(s.x0.toNumber())}}{${D(h)}} = ${n}`,
        { prompt: r`¿Cuántos pasos hay que dar?`, answer: ans.num(n) },
      ),
      step(
        r`Primer paso: pendiente en el punto inicial y avance con ella. Se usa $y_{k+1} = y_{k} + h\,f(x_{k}, y_{k})$.`,
        stepLine(s, 0),
        { prompt: r`¿Cuánto vale $y_{1}$?`, answer: ans.num(run.ys[1].toNumber()) },
      ),
      step(
        r`Repite con cada punto nuevo: calcula $f(x_{k}, y_{k})$ y avanza. La tabla resume los ${n} pasos (cada $y_{k+1}$ es $y_{k} + ${D(h)}\,f(x_{k}, y_{k})$).`,
        undefined,
        undefined,
        table({
          headers: [r`$k$`, r`$x_{k}$`, r`$y_{k}$`, r`$f(x_{k}, y_{k})$`],
          rows,
          alt: `Tabla del método de Euler con los valores de k, x, y y de la pendiente en cada paso.`,
        }),
      ),
      step(r`El último valor es la aproximación buscada.`, fmt.dec(yN.toNumber(), decimals) === D(yN) || Number(fmt.dec(yN.toNumber(), decimals)) === yN.toNumber()
          ? r`y(${D(xF)}) \approx y_{${n}} = ${D(yN)}`
          : r`y(${D(xF)}) \approx y_{${n}} = ${D(yN)} \approx ${fmt.dec(yN.toNumber(), decimals)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: error frente a la solución exacta (y' = ky)                    */
/* -------------------------------------------------------------------------- */

function errorExacto(rng: Rng, level: Level): Problem {
  // Combinaciones (k, h, n) cuya aproximación y0(1 + kh)^n tiene a lo más 3 decimales.
  const combos: [number, Frac, number][] =
    level === 1
      ? [[1, Frac.of(1, 2), 2], [1, Frac.of(1, 2), 2], [1, Frac.of(1, 10), 2], [-1, Frac.of(1, 2), 2]]
      : [[1, Frac.of(1, 2), 3], [1, Frac.of(1, 10), 3], [2, Frac.of(1, 4), 2], [2, Frac.of(1, 4), 3], [-1, Frac.of(1, 10), 3], [3, Frac.of(1, 10), 3], [-2, Frac.of(1, 10), 3], [2, Frac.of(1, 10), 3], [-1, Frac.of(1, 2), 3]];
  const [k, h, n] = rng.pick(combos);
  const y0 = level === 1 ? 1 : rng.pick([1, 2, 3, 4, -2]);
  const growth = Frac.of(1).add(h.mul(k));
  const approx = growth.pow(n).mul(y0);
  const X = h.mul(n);
  const exact = y0 * Math.exp(k * X.toNumber());
  const err = Math.abs(exact - approx.toNumber());
  const kTex = fmt.coef(k, 'y');
  const solTex = k === 1 ? r`y = ${fmt.coef(y0, 'e^{x}')}` : r`y = ${fmt.coef(y0, `e^{${fmt.coef(k, 'x')}}`)}`;
  const nested = `(${y0})*(1 + (${k})*(${h.toNumber()}))^${n}`;
  return {
    variant: 'error-exacto',
    statement: r`El problema de valor inicial $y' = ${kTex}, \; y(0) = ${y0}$ tiene solución exacta $${solTex}$. Aproxima $y(${D(X)})$ con el método de Euler usando $h = ${D(h)}$ y calcula el error absoluto $\left|\text{valor exacto} - \text{aproximación}\right|$. Redondea cada respuesta a tres decimales.`,
    answer: ans.multi([
      [r`Aproximación de Euler $y_{${n}}$`, ans.rounded(approx.toNumber(), 3)],
      [r`Error absoluto`, ans.rounded(err, 3)],
    ]),
    oracle: [
      { kind: 'value', expr: nested, part: 0 },
      { kind: 'value', expr: `abs((${y0})*e^((${k})*(${X.toNumber()})) - ${nested})`, part: 1 },
    ],
    calc: true,
    seconds: 120,
    hints: [
      r`En esta ecuación $f(x, y) = ${kTex}$, así que cada paso es $y_{k+1} = y_{k} + h(${kTex.replace('y', 'y_{k}')})$. Saca $y_{k}$ como factor común.`,
      r`El error es la diferencia entre el valor exacto $${solTex}$ evaluado en $x = ${D(X)}$ y tu aproximación (en valor absoluto).`,
    ],
    solution: [
      step(
        r`Cada paso de Euler multiplica por el mismo factor: como $f(x_{k}, y_{k}) = ${fmt.coef(k, `y_{k}`)}$,`,
        r`y_{k+1} = y_{k} + ${D(h)}\left(${fmt.coef(k, 'y_{k}')}\right) = ${D(growth)}\,y_{k}`,
      ),
      step(
        r`Tras ${n} pasos (de $x = 0$ a $x = ${D(X)}$) se multiplica ${n} veces por $${D(growth)}$.`,
        r`y_{${n}} = ${y0}\cdot ${D(growth)}^{${n}} = ${D(approx)}`,
        { prompt: r`¿Cuánto vale la aproximación $y_{${n}}$?`, answer: ans.num(approx.toNumber()) },
      ),
      step(r`Calcula el valor exacto con la solución dada (usa la calculadora).`, r`y(${D(X)}) = ${fmt.coef(y0, D(X.mul(k)) === '1' ? 'e' : `e^{${D(X.mul(k))}}`)} \approx ${fmt.dec(exact, 4)}`),
      step(r`El error absoluto es la diferencia entre ambos.`, r`\left|${fmt.dec(exact, 4)} - ${paren(D(approx))}\right| \approx ${fmt.dec(err, 3)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿Euler sobreestima o subestima?                                */
/* -------------------------------------------------------------------------- */

function concavidad(rng: Rng, level: Level): Problem {
  const useY = level >= 2 && rng.bool(0.6);
  const h = rng.pick([Frac.of(1, 2), Frac.of(1, 5), Frac.of(1, 10)]);
  const n = rng.pick([2, 3, 4]);
  const x0 = rng.pick([0, 1, -1, 2]);
  const OPTS = [r`Menor que el valor real`, r`Mayor que el valor real`, r`Igual al valor real`, r`No se puede saber sin resolver la ecuación`];

  if (!useY) {
    const a = rng.pick([1, 2, 3, -1, -2, -3]);
    const y0 = rng.int(-3, 3);
    const under = a > 0;
    return {
      variant: 'concavidad',
      statement: r`Se usa el método de Euler con paso $h = ${D(h)}$ para aproximar, hacia la derecha, la solución de $y' = ${fmt.coef(a, 'x')}, \; y(${x0}) = ${y0}$ en $x = ${D(h.mul(n).add(x0))}$. Sin resolver la ecuación, ¿cómo será la aproximación respecto al valor real?`,
      answer: ans.choice(OPTS, under ? 0 : 1, { fixedOrder: true }),
      seconds: 60,
      hints: [
        r`Euler sigue rectas tangentes. Si la solución es cóncava hacia arriba, la curva queda por encima de sus tangentes; si es cóncava hacia abajo, por debajo.`,
        r`La concavidad la da el signo de $y''$. Derivando $y' = ${fmt.coef(a, 'x')}$ obtienes $y''$.`,
      ],
      solution: [
        step(r`Cada paso de Euler sigue la **recta tangente**. Que la aproximación quede arriba o abajo de la curva depende de la concavidad: la tangente queda por debajo de una curva cóncava hacia arriba ($y'' > 0$) y por encima de una cóncava hacia abajo ($y'' < 0$).`),
        step(r`Deriva la ecuación para hallar $y''$.`, r`y' = ${fmt.coef(a, 'x')} \;\Rightarrow\; y'' = ${a}`, { prompt: r`¿Cuánto vale $y''$?`, answer: ans.num(a) }),
        step(
          a > 0
            ? r`Como $y'' = ${a} > 0$, la solución es cóncava hacia arriba: la curva queda por encima de las tangentes y cada paso de Euler se queda corto (los errores se acumulan en el mismo sentido).`
            : r`Como $y'' = ${a} < 0$, la solución es cóncava hacia abajo: la curva queda por debajo de las tangentes y cada paso de Euler se pasa.`,
        ),
        step(r`La aproximación será **${under ? 'menor' : 'mayor'}** que el valor real.`),
      ],
    };
  }

  const k = rng.pick([1, 2, 3, -1, 2]);
  const y0 = rng.pick([1, 2, 3, -1, -2, -3]);
  const under = y0 > 0;
  return {
    variant: 'concavidad',
    statement: r`Se usa el método de Euler con paso $h = ${D(h)}$ para aproximar, hacia la derecha, la solución de $y' = ${fmt.coef(k, 'y')}, \; y(${x0}) = ${y0}$ en $x = ${D(h.mul(n).add(x0))}$. Sin resolver la ecuación, ¿cómo será la aproximación respecto al valor real?`,
    answer: ans.choice(OPTS, under ? 0 : 1, { fixedOrder: true }),
    seconds: 90,
    hints: [
      r`La tangente queda por debajo de una curva cóncava hacia arriba ($y'' > 0$) y por encima de una cóncava hacia abajo ($y'' < 0$).`,
      r`Deriva $y' = ${fmt.coef(k, 'y')}$ respecto a $x$ y sustituye otra vez $y'$ para ver de qué signo es $y''$.`,
    ],
    solution: [
      step(r`Cada paso de Euler sigue la **recta tangente**. La tangente queda por debajo de una curva cóncava hacia arriba ($y'' > 0$) y por encima de una cóncava hacia abajo ($y'' < 0$).`),
      step(
        r`Deriva la ecuación y sustituye $y'$ de nuevo: $y'' = ${k}\,y' = ${k}\cdot ${fmt.paren(k)}\,y$.`,
        r`y'' = ${k * k}\,y`,
        { prompt: r`¿Cuánto vale el coeficiente de $y$ en $y''$?`, answer: ans.num(k * k) },
      ),
      step(
        r`El coeficiente $${k * k}$ es positivo, así que $y''$ tiene el signo de $y$. Las soluciones de $y' = ${fmt.coef(k, 'y')}$ son de la forma $y = Ce^{${fmt.coef(k, 'x')}}$ con $C \neq 0$, que nunca valen $0$: $y$ conserva el signo de $y(${x0}) = ${y0}$, que es ${y0 > 0 ? 'positivo' : 'negativo'}.`,
        y0 > 0 ? r`y > 0 \;\Rightarrow\; y'' > 0` : r`y < 0 \;\Rightarrow\; y'' < 0`,
      ),
      step(
        y0 > 0
          ? r`La solución es cóncava hacia arriba: queda por encima de sus tangentes, y la aproximación de Euler será **menor** que el valor real.`
          : r`La solución es cóncava hacia abajo: queda por debajo de sus tangentes, y la aproximación de Euler será **mayor** que el valor real.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones-diferenciales/euler',

  lesson: {
    intro: r`El **método de Euler** aproxima la solución de un problema de valor inicial $y' = f(x, y)$, $y(x_{0}) = y_{0}$ sin resolver la ecuación: desde el punto actual avanzas un paso $h$ siguiendo la recta tangente, cuya pendiente te da la propia ecuación, y llegas al siguiente punto. Repetir el proceso produce una tabla de valores aproximados de la solución.`,

    visual: {
      text: r`Para $y' = y$ con $y(0) = 1$ y $h = 0.5$: la curva \azul{azul} es la solución exacta y la poligonal \naranja{naranja} es la aproximación de Euler. En el punto \rojo{inicial} $(0, 1)$ la pendiente es $f(0, 1) = 1$, así que avanzas $0.5$ en $x$ y subes $0.5 \cdot 1$: llegas a \rojo{$(0.5, 1.5)$}. Ahí la pendiente es $1.5$ y el siguiente tramo sube $0.5 \cdot 1.5 = 0.75$: llegas a \rojo{$(1, 2.25)$}.

Cada tramo \naranja{naranja} tiene la pendiente del punto de donde **sale**, no la del punto al que llega. Por eso la aproximación se queda un poco por debajo de la curva \azul{azul} (que vale $e \approx 2.72$ en $x = 1$). La tabla resume el cálculo: cada fila usa la anterior.`,
      figures: [
        {
          figure: graph({
            x: [-0.2, 1.3],
            y: [0, 3.2],
            fns: [{ expr: 'e^x', color: 'azul' }],
            segments: [
              { from: [0, 1], to: [0.5, 1.5], color: 'naranja' },
              { from: [0.5, 1.5], to: [1, 2.25], color: 'naranja' },
            ],
            points: [
              { x: 0, y: 1, color: 'rojo', label: r`(0, 1)` },
              { x: 0.5, y: 1.5, color: 'rojo', label: r`(0.5, 1.5)` },
              { x: 1, y: 2.25, color: 'rojo', label: r`(1, 2.25)` },
            ],
            alt: `Curva exponencial azul que sube desde el punto cero coma uno. Debajo de ella, una línea quebrada naranja de dos tramos rectos une los puntos cero coma uno, cero coma cinco coma uno coma cinco y uno coma dos coma veinticinco, quedando por debajo de la curva.`,
          }),
          caption: r`\azul{Solución exacta} $e^{x}$ y \naranja{aproximación de Euler} con $h = 0.5$: en $x = 1$ da $2.25$ en lugar de $2.718\ldots$`,
        },
        {
          figure: table({
            headers: [r`$k$`, r`$x_{k}$`, r`$y_{k}$`, r`$f(x_{k}, y_{k}) = y_{k}$`],
            rows: [
              ['0', r`$0$`, r`$1$`, r`$1$`],
              ['1', r`$0.5$`, r`$1 + 0.5(1) = 1.5$`, r`$1.5$`],
              ['2', r`$1$`, r`$1.5 + 0.5(1.5) = 2.25$`, '—'],
            ],
            alt: `Tabla del método de Euler para y prima igual a y: en k igual a cero, x vale cero e y vale uno; en k igual a uno, x vale cero coma cinco e y vale uno coma cinco; en k igual a dos, x vale uno e y vale dos coma veinticinco.`,
          }),
          caption: r`Cada $y_{k+1} = y_{k} + h\,f(x_{k}, y_{k})$ usa la fila anterior.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que cruzas un campo en plena niebla y solo puedes ver la pendiente justo bajo tus pies. ¿Cómo avanzas? Das un paso pequeño en la dirección que te marca el suelo, te paras, miras la nueva pendiente y das otro paso. Eso es el método de Euler. ' +
        'Partes de un punto inicial. La ecuación diferencial te dice qué pendiente tiene la solución en ese punto. Eliges un tamaño de paso, que llamamos hache. Avanzas hache hacia la derecha, y en vertical subes, o bajas, hache multiplicado por la pendiente. Ese es tu nuevo punto. ' +
        'Luego repites: calculas la pendiente en el punto nuevo, avanzas otra vez hache, y así sucesivamente. ' +
        'Cuanto más pequeño sea el paso, más fiel es el camino a la solución verdadera, pero hay que dar más pasos. Y ojo con un detalle: la pendiente siempre se calcula en el punto del que sales, nunca en el que llegas.',
      mnemonic: 'Nuevo y = y de ahora + paso por la pendiente de ahora.',
      selfTalk: '¿Cómo le explicarías a alguien el procedimiento de un paso de Euler y por qué la aproximación mejora si el paso es más pequeño?',
    },

    reading: {
      text: r`**Definición.** Dado el problema de valor inicial $y' = f(x, y)$, $y(x_{0}) = y_{0}$ y un paso $h > 0$, el *método de Euler* genera los puntos $(x_{k}, y_{k})$ con

$$x_{k+1} = x_{k} + h, \qquad y_{k+1} = y_{k} + h\,f(x_{k}, y_{k}), \qquad k = 0, 1, 2, \dots$$

El valor $y_{k}$ aproxima $y(x_{k})$.

**Procedimiento.**

1. Calcula el número de pasos: $n = \dfrac{x_{f} - x_{0}}{h}$, donde $x_{f}$ es el punto donde quieres la aproximación.
2. Con $(x_{k}, y_{k})$ calcula la pendiente $m_{k} = f(x_{k}, y_{k})$.
3. Calcula $y_{k+1} = y_{k} + h\,m_{k}$ y $x_{k+1} = x_{k} + h$.
4. Repite hasta llegar a $x_{n} = x_{f}$ y organiza los resultados en una tabla.

**Notas.**

- Cada paso usa la recta tangente en $(x_{k}, y_{k})$: es la linealización de la solución en ese punto.
- Al reducir $h$ la aproximación suele mejorar, pero requiere más pasos. El error se va acumulando de paso en paso.
- Si $y'' > 0$ (solución cóncava hacia arriba) las tangentes quedan por debajo de la curva y Euler **subestima**; si $y'' < 0$, **sobreestima**.
- Si $f$ depende solo de $x$, el método equivale a una suma de Riemann por la izquierda.`,
      terms: [
        { term: 'Método de Euler', def: r`Método numérico que aproxima una solución avanzando por rectas tangentes sucesivas: $y_{k+1} = y_{k} + h\,f(x_{k}, y_{k})$.` },
        { term: 'Paso', def: r`El incremento $h$ de la variable $x$ en cada iteración.` },
        { term: 'Problema de valor inicial', def: r`Ecuación diferencial junto con una condición $y(x_{0}) = y_{0}$ que fija una solución.` },
        { term: 'Error', def: r`Diferencia entre el valor exacto de la solución y su aproximación numérica.` },
      ],
    },

    kinesthetic: {
      activity: r`En $y' = y$, $y(0) = 1$, la gráfica muestra **cuatro** pasos de Euler de tamaño $h$ (poligonal \naranja{naranja}) contra la solución \azul{azul} $e^{x}$. Mueve $h$ hasta $1$ y mira cuánto se separa la poligonal; luego redúcelo a $0.5$, $0.25$ y $0.1$. **Predice** antes de cada cambio: ¿la poligonal quedará arriba o abajo de la curva? Observa la lectura del error relativo y completa: cuando $h$ pasa a la mitad, el error relativo se multiplica aproximadamente por ______ (calcula la razón entre ambas lecturas; ojo: aquí el extremo $x = 4h$ también se mueve, por eso el error baja más rápido que a la mitad). Después comprueba a mano el primer punto: $y_{1} = 1 + h\cdot 1$.`,
      explore: {
        params: [{ name: 'h', label: 'h', min: 0.1, max: 1, step: 0.05, value: 0.5 }],
        graph: graph({
          x: [-0.2, 4.4],
          y: [-1, 18],
          fns: [{ expr: 'e^x', color: 'azul' }],
          segments: [
            { from: [0, 1], to: ['h', '1 + h'], color: 'naranja' },
            { from: ['h', '1 + h'], to: ['2*h', '(1 + h)^2'], color: 'naranja' },
            { from: ['2*h', '(1 + h)^2'], to: ['3*h', '(1 + h)^3'], color: 'naranja' },
            { from: ['3*h', '(1 + h)^3'], to: ['4*h', '(1 + h)^4'], color: 'naranja' },
          ],
          points: [
            { x: 0, y: 1, color: 'rojo' },
            { x: 'h', y: '1 + h', color: 'rojo' },
            { x: '2*h', y: '(1 + h)^2', color: 'rojo' },
            { x: '3*h', y: '(1 + h)^3', color: 'rojo' },
            { x: '4*h', y: '(1 + h)^4', color: 'rojo' },
          ],
          alt: `Curva exponencial azul y una línea quebrada naranja de cuatro tramos que parte del punto cero coma uno; el tamaño de los tramos cambia con el deslizador h y la línea queda por debajo de la curva.`,
        }),
        readouts: [
          { label: r`Aproximación $y_{4}$`, expr: '(1 + h)^4', decimals: 3 },
          { label: r`Valor exacto $e^{4h}$`, expr: 'e^(4*h)', decimals: 3 },
          { label: r`Error relativo`, expr: '1 - (1 + h)^4/e^(4*h)', decimals: 3 },
        ],
        prompt: r`La poligonal \naranja{naranja} son los cuatro pasos de Euler con tamaño $h$; los puntos \rojo{rojos} son $(x_{k}, y_{k})$. Compárala con la curva \azul{azul}.`,
      },
    },

    formulas: [
      r`x_{k+1} = x_{k} + h`,
      r`y_{k+1} = y_{k} + h\,f(x_{k}, y_{k})`,
      r`n = \frac{x_{f} - x_{0}}{h}`,
    ],

    mistakes: [
      {
        wrong: r`$y_{1} = y_{0} + f(x_{0}, y_{0})$`,
        right: r`$y_{1} = y_{0} + h\,f(x_{0}, y_{0})$`,
        why: r`Se olvida multiplicar por el paso $h$. La pendiente es un cambio **por unidad** de $x$; al avanzar solo $h$, el cambio en $y$ es $h$ veces la pendiente.`,
      },
      {
        wrong: r`Calcular siempre la pendiente con el punto inicial: $y_{2} = y_{1} + h\,f(x_{0}, y_{0})$.`,
        right: r`$y_{2} = y_{1} + h\,f(x_{1}, y_{1})$`,
        why: r`En cada paso la pendiente se evalúa en el punto actual $(x_{k}, y_{k})$, que cambia. Usar siempre el inicial equivale a seguir una sola recta.`,
      },
      {
        wrong: r`Para ir de $x = 0$ a $x = 1$ con $h = 0.25$ se dan $3$ pasos.`,
        right: r`Se dan $n = \frac{1 - 0}{0.25} = 4$ pasos.`,
        why: r`Se confunde el número de puntos con el número de pasos. Con $n$ pasos hay $n + 1$ filas en la tabla (desde $k = 0$ hasta $k = n$); divide el recorrido entre $h$.`,
      },
    ],

    realWorld: r`Los programas de simulación (predicción del clima, trayectorias de satélites, circuitos) resuelven ecuaciones diferenciales con métodos como este, con pasos muy pequeños o con mejoras del propio método de Euler.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'varios-pasos':
        return variosPasos(rng, level);
      case 'error-exacto':
        return errorExacto(rng, level);
      case 'concavidad':
        return concavidad(rng, level);
      default:
        return unPaso(rng, level);
    }
  },
});
