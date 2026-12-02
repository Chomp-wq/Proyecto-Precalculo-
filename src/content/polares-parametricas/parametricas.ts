/**
 * Ecuaciones paramétricas: trazar la curva (tabla de puntos) y eliminar el parámetro.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['trazar-puntos', 'eliminar-algebraico', 'eliminar-trig', 'identidad-trig'] as const;
type Variant = (typeof VARIANTS)[number];

const WINDOW = { x: [-8, 8] as [number, number], y: [-8, 8] as [number, number] };

/* -------------------------------------------------------------------------- */
/*  Variante 1: trazar la curva con una tabla de puntos                        */
/* -------------------------------------------------------------------------- */

function trazarPuntos(rng: Rng, level: Level): Problem {
  const trig = level === 3 && rng.bool(0.5);

  if (trig) {
    // x = a cos t, y = b sen t en los cuatro ángulos de cuadrante.
    const [a, b] = rng.distinctInts(2, 2, 6);
    const ts = [0, 1, 2, 3]; // múltiplos de π/2
    const pts: [number, number][] = [
      [a, 0],
      [0, b],
      [-a, 0],
      [0, -b],
    ];
    const tTex = ts.map((k) => fmt.pi(k, 2));
    return {
      variant: 'trazar-puntos',
      statement: r`Una curva está dada por $x = ${a}\cos t$, $y = ${b}\sen t$. Marca en el plano los puntos que corresponden a $t = ${tTex.join(', ')}$.`,
      answer: ans.plotPoints(pts, WINDOW),
      seconds: 90,
      hints: [
        r`Sustituye cada valor de $t$ en las dos ecuaciones. Recuerda los valores del coseno y del seno en $0$, $\frac{\pi}{2}$, $\pi$ y $\frac{3\pi}{2}$.`,
        r`El punto es el par $(x(t), y(t))$: la primera coordenada viene de la ecuación de $x$ y la segunda, de la de $y$.`,
      ],
      solution: [
        step(
          r`Para cada $t$ calcula $x = ${a}\cos t$ y $y = ${b}\sen t$ con los valores del círculo unitario.`,
          r`\begin{aligned} t = 0 &: (${a}\cdot 1,\ ${b}\cdot 0) = ${fmt.point(a, 0)} \\ t = \tfrac{\pi}{2} &: (${a}\cdot 0,\ ${b}\cdot 1) = ${fmt.point(0, b)} \\ t = \pi &: (${a}\cdot(-1),\ ${b}\cdot 0) = ${fmt.point(-a, 0)} \\ t = \tfrac{3\pi}{2} &: (${a}\cdot 0,\ ${b}\cdot(-1)) = ${fmt.point(0, -b)} \end{aligned}`,
          { prompt: r`¿Qué punto corresponde a $t = \frac{\pi}{2}$?`, answer: ans.tuple([0, b]) },
        ),
        step(
          r`Marca los cuatro puntos. Si los unes en el orden de $t$, se ve una elipse recorrida en sentido antihorario.`,
          undefined,
          undefined,
          graph({
            x: [-8, 8],
            y: [-8, 8],
            equalAspect: true,
            parametric: [{ x: `${a}*cos(t)`, y: `${b}*sin(t)`, t: [0, 6.2832], color: 'azul' }],
            points: pts.map(([px, py]) => ({ x: px, y: py, color: 'rojo' as const })),
            alt: `Una elipse azul con los cuatro puntos rojos de sus vértices.`,
          }),
        ),
      ],
    };
  }

  // Familia polinomial: x(t) = a1 t + b1 (o t² + b1 en nivel 3), y(t) = a2 t² + c2 (o lineal).
  let ts: number[] = [];
  let X: (t: number) => number = (t) => t;
  let Y: (t: number) => number = (t) => t;
  let xTex = 't';
  let yTex = 't';
  let xExpr = 't';
  let yExpr = 't';
  for (let i = 0; i < 300; i++) {
    let a1: number, b1: number, a2: number, c2: number;
    if (level === 1) {
      a1 = rng.pick([1, 1, 2]);
      b1 = rng.int(-3, 3);
      a2 = rng.intNZ(-3, 3, [1, -1].filter(() => a1 === 1));
      c2 = rng.int(-3, 3);
      ts = [0, 1, 2];
      X = (t) => a1 * t + b1;
      Y = (t) => a2 * t + c2;
      xTex = fmt.terms([[a1, 't'], [b1, '']]);
      yTex = fmt.terms([[a2, 't'], [c2, '']]);
      xExpr = ex.terms([[a1, 't'], [b1, '']]);
      yExpr = ex.terms([[a2, 't'], [c2, '']]);
    } else if (level === 2) {
      a1 = rng.pick([1, 2, -1, -2]);
      b1 = rng.int(-3, 3);
      a2 = rng.pick([1, -1, 2, -2]);
      c2 = rng.int(-4, 4);
      ts = [-2, -1, 0, 1, 2];
      X = (t) => a1 * t + b1;
      Y = (t) => a2 * t * t + c2;
      xTex = fmt.terms([[a1, 't'], [b1, '']]);
      yTex = fmt.terms([[a2, 't^{2}'], [c2, '']]);
      xExpr = ex.terms([[a1, 't'], [b1, '']]);
      yExpr = ex.terms([[a2, 't^2'], [c2, '']]);
    } else {
      a1 = rng.pick([1, -1]);
      b1 = rng.int(-4, 1);
      a2 = rng.pick([1, 2, -1, -2]);
      c2 = rng.int(-3, 3);
      ts = [-2, -1, 0, 1, 2];
      X = (t) => a1 * t * t + b1;
      Y = (t) => a2 * t + c2;
      xTex = fmt.terms([[a1, 't^{2}'], [b1, '']]);
      yTex = fmt.terms([[a2, 't'], [c2, '']]);
      xExpr = ex.terms([[a1, 't^2'], [b1, '']]);
      yExpr = ex.terms([[a2, 't'], [c2, '']]);
    }
    const pts = ts.map((t) => [X(t), Y(t)] as [number, number]);
    const inWin = pts.every(([px, py]) => Math.abs(px) <= 8 && Math.abs(py) <= 8);
    const distinct = new Set(pts.map((p) => p.join(','))).size === pts.length;
    if (inWin && distinct) break;
  }
  const pts = ts.map((t) => [X(t), Y(t)] as [number, number]);
  const tList = ts.join(', ');
  const lines = ts
    .map((t) => r`t = ${t} &: \left(${fmt.paren(X(t))},\ ${fmt.paren(Y(t))}\right)`)
    .join(r` \\ `);
  const ti = ts[1];

  return {
    variant: 'trazar-puntos',
    statement: r`Una curva está dada por $x = ${xTex}$, $y = ${yTex}$. Marca en el plano los puntos que corresponden a $t = ${tList}$.`,
    answer: ans.plotPoints(pts, WINDOW),
    seconds: 50 + 15 * ts.length,
    hints: [
      r`Sustituye cada valor de $t$ en las dos ecuaciones: la primera da la coordenada $x$ y la segunda, la coordenada $y$.`,
      r`Organiza los cálculos en una tabla con las columnas $t$, $x$ y $y$.`,
    ],
    solution: [
      step(
        r`Haz una tabla: para cada valor de $t$ calcula $x$ y $y$ con las ecuaciones dadas.`,
        r`\begin{aligned} ${lines} \end{aligned}`,
        { prompt: r`¿Qué punto $(x, y)$ corresponde a $t = ${ti}$?`, answer: ans.tuple([X(ti), Y(ti)]) },
      ),
      step(
        r`Cada par es un punto del plano. Márcalos todos; unidos en el orden creciente de $t$ muestran la forma de la curva y el sentido en que se recorre.`,
        undefined,
        undefined,
        graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          parametric: [{ x: xExpr, y: yExpr, t: [ts[0], ts[ts.length - 1]], color: 'azul' }],
          points: pts.map(([px, py]) => ({ x: px, y: py, color: 'rojo' as const })),
          alt: `Una curva azul que pasa por los puntos rojos obtenidos con la tabla.`,
        }),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: eliminar el parámetro (lineal o cuadrática)                    */
/* -------------------------------------------------------------------------- */

const half = (n: number, d: number): Frac => Frac.of(n, d);

function eliminarAlgebraico(rng: Rng, level: Level): Problem {
  const quadratic = level >= 2 && rng.bool(level === 2 ? 0.5 : 0.6);

  if (!quadratic) {
    let a = 1, b = 0, c = 2, d = 1;
    for (let i = 0; i < 100; i++) {
      if (level === 1) {
        a = 1;
        b = rng.intNZ(-5, 5);
        c = rng.intNZ(-4, 4, [1, -1]);
        d = rng.intNZ(-5, 5);
      } else if (level === 2) {
        a = rng.pick([2, 3, -2]);
        b = a * rng.int(-2, 2);
        c = rng.intNZ(-5, 5);
        d = rng.intNZ(-5, 5);
      } else {
        a = rng.pick([2, 3, 4, -2, -3]);
        b = rng.intNZ(-5, 5);
        c = rng.intNZ(-5, 5);
        d = rng.intNZ(-5, 5);
      }
      if (a === 0 || c === 0) continue;
      if (level >= 2 && Math.abs(c) % Math.abs(a) === 0) continue; // evita pendiente entera (poco instructivo)
      break;
    }
    const m = Frac.of(c, a);
    const q = Frac.of(d).sub(Frac.of(c * b, a));
    const P = Poly.of(m, q);
    const tNum = a > 0 ? fmt.terms([[1, 'x'], [-b, '']]) : fmt.terms([[-1, 'x'], [b, '']]);
    const tDen = Math.abs(a);
    const tSol = tDen === 1 ? tNum : r`\frac{${tNum}}{${tDen}}`;
    const tExpr = a > 0 ? `(${ex.terms([[1, 'x'], [-b, '']])})/${a}` : `(${ex.terms([[-1, 'x'], [b, '']])})/${-a}`;
    const yTex0 = fmt.terms([[c, 't'], [d, '']]);
    const xTex0 = fmt.terms([[a, 't'], [b, '']]);
    return {
      variant: 'eliminar-algebraico',
      statement: r`Elimina el parámetro de $x = ${xTex0}$, $y = ${yTex0}$ y escribe $y$ en términos de $x$.`,
      answer: ans.eq('y', P.toExpr('x'), 'explicit'),
      answerLatex: r`y = ${P.toLatex('x')}`,
      seconds: level === 1 ? 60 : 100,
      hints: [
        r`Despeja $t$ de la ecuación de $x$ (la más sencilla) y sustituye esa expresión en la ecuación de $y$.`,
        r`Después de sustituir, simplifica hasta tener $y = mx + k$.`,
      ],
      solution: [
        step(
          r`Despeja $t$ en la ecuación de $x$.`,
          r`t = ${tSol}`,
          { prompt: r`Despeja $t$ en $x = ${xTex0}$: $t =$`, answer: ans.expr(tExpr) },
        ),
        step(
          r`Sustituye esa expresión en $y = ${yTex0}$: ya no queda $t$.`,
          r`y = ${c === 1 ? '' : c === -1 ? '-' : c}\left(${tSol}\right) ${fmt.signed(d)}`,
        ),
        step(r`Desarrolla y simplifica.`, r`y = ${P.toLatex('x')}`),
        step(r`Es una recta de pendiente $${fmt.num(m)}$: la curva paramétrica es esa recta completa, porque $t$ toma cualquier valor real.`),
      ],
    };
  }

  // Cuadrática: x = a t + b, y = e t² + g t + f.
  let a = 1, b = 0, e = 1, g = 0, f = 0;
  for (let i = 0; i < 100; i++) {
    a = level === 2 ? 1 : rng.pick([1, 1, 2, -1]);
    b = rng.intNZ(-4, 4);
    e = rng.pick([1, 2, 3, -1, -2]);
    g = level === 3 && a === 1 && rng.bool(0.6) ? rng.intNZ(-4, 4) : 0;
    f = rng.intNZ(-5, 5);
    if (Math.abs(a) === 2 && Math.abs(e) > 1 && e % 4 === 0) continue;
    break;
  }
  const Q = Poly.of(e, g, f);
  const sub = Poly.of(half(1, a), half(-b, a));
  const P = Q.compose(sub);
  const tNum = a > 0 ? fmt.terms([[1, 'x'], [-b, '']]) : fmt.terms([[-1, 'x'], [b, '']]);
  const tDen = Math.abs(a);
  const tSol = tDen === 1 ? tNum : r`\frac{${tNum}}{${tDen}}`;
  const tExpr = a > 0 ? `(${ex.terms([[1, 'x'], [-b, '']])})/${a}` : `(${ex.terms([[-1, 'x'], [b, '']])})/${-a}`;
  const xTex0 = fmt.terms([[a, 't'], [b, '']]);
  const yTex0 = fmt.terms([[e, 't^{2}'], [g, 't'], [f, '']]);
  const tPow = r`\left(${tSol}\right)`;
  const sg = (v: number): string => (v > 0 ? `+ ${v === 1 ? '' : v}` : `- ${v === -1 ? '' : -v}`);
  const subTex =
    g === 0
      ? r`y = ${e === 1 ? '' : e === -1 ? '-' : e}${tPow}^{2} ${fmt.signed(f)}`
      : r`y = ${e === 1 ? '' : e === -1 ? '-' : e}${tPow}^{2} ${sg(g)}${tPow} ${fmt.signed(f)}`;
  return {
    variant: 'eliminar-algebraico',
    statement: r`Elimina el parámetro de $x = ${xTex0}$, $y = ${yTex0}$ y escribe $y$ en términos de $x$.`,
    answer: ans.eq('y', P.toExpr('x'), 'explicit'),
    answerLatex: r`y = ${P.toLatex('x')}`,
    seconds: level === 2 ? 110 : 150,
    hints: [
      r`Despeja $t$ de la ecuación lineal ($x$) y sustituye en la ecuación de $y$, donde $t$ aparece al cuadrado.`,
      r`Puedes dejar el resultado como un cuadrado, como $(x - h)^2$, o desarrollarlo: ambas formas se aceptan.`,
    ],
    solution: [
      step(
        r`Despeja $t$ en la ecuación de $x$, que es la lineal.`,
        r`t = ${tSol}`,
        { prompt: r`Despeja $t$ en $x = ${xTex0}$: $t =$`, answer: ans.expr(tExpr) },
      ),
      step(r`Sustituye en $y = ${yTex0}$ cada $t$ por esa expresión.`, subTex),
      step(r`Simplifica. El resultado es la ecuación de una parábola.`, r`y = ${P.toLatex('x')}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: eliminar el parámetro con cos² + sen² = 1                      */
/* -------------------------------------------------------------------------- */

function eliminarTrig(rng: Rng, level: Level): Problem {
  const sq = (v: number) => v * v;

  if (level === 3 && rng.bool(0.3)) {
    // Hipérbola: x = a sec t, y = b tan t.
    const [a, b] = [rng.int(1, 4), rng.int(1, 4)];
    return {
      variant: 'eliminar-trig',
      statement: r`Elimina el parámetro de $x = ${a === 1 ? '' : a}\sec t$, $y = ${b === 1 ? '' : b}\tan t$ y escribe la ecuación en $x$ y $y$.`,
      answer: ans.eq(`x^2/${sq(a)} - y^2/${sq(b)}`, '1'),
      answerLatex: r`\frac{x^{2}}{${sq(a)}} - \frac{y^{2}}{${sq(b)}} = 1`,
      seconds: 120,
      hints: [
        r`Despeja $\sec t$ y $\tan t$: $\sec t = \frac{x}{${a}}$ y $\tan t = \frac{y}{${b}}$.`,
        r`Usa la identidad $\sec^{2} t - \tan^{2} t = 1$.`,
      ],
      solution: [
        step(
          r`Despeja $\sec t$ y $\tan t$.`,
          r`\sec t = \frac{x}{${a}}, \qquad \tan t = \frac{y}{${b}}`,
        ),
        step(
          r`Usa la identidad pitagórica $\sec^{2} t - \tan^{2} t = 1$ (viene de dividir $\cos^2 t + \sen^2 t = 1$ entre $\cos^2 t$).`,
          r`\left(\frac{x}{${a}}\right)^{2} - \left(\frac{y}{${b}}\right)^{2} = 1`,
        ),
        step(r`Simplifica. Es una hipérbola.`, r`\frac{x^{2}}{${sq(a)}} - \frac{y^{2}}{${sq(b)}} = 1`),
      ],
    };
  }

  let a: number, b: number, h = 0, k = 0;
  if (level === 1) {
    a = rng.int(2, 7);
    b = a;
  } else if (level === 2) {
    [a, b] = rng.distinctInts(2, 2, 6);
  } else {
    a = rng.int(2, 5);
    b = rng.bool(0.25) ? a : rng.int(2, 5);
    h = rng.intNZ(-4, 4);
    k = rng.intNZ(-4, 4);
  }
  const shifted = h !== 0 || k !== 0;
  const xTex0 = fmt.terms([[h, ''], [a, r`\cos t`]]);
  const yTex0 = fmt.terms([[k, ''], [b, r`\sen t`]]);
  const circle = a === b;
  const xs = shifted ? r`(x ${fmt.signed(-h)})^{2}` : r`x^{2}`;
  const ys = shifted ? r`(y ${fmt.signed(-k)})^{2}` : r`y^{2}`;
  const xe = shifted ? `(${ex.terms([[1, 'x'], [-h, '']])})^2` : 'x^2';
  const ye = shifted ? `(${ex.terms([[1, 'y'], [-k, '']])})^2` : 'y^2';

  let answer;
  let eqTex: string;
  if (circle && !shifted) {
    answer = ans.eq('x^2 + y^2', String(sq(a)));
    eqTex = r`x^{2} + y^{2} = ${sq(a)}`;
  } else if (circle) {
    answer = ans.eq(`${xe} + ${ye}`, String(sq(a)));
    eqTex = r`${xs} + ${ys} = ${sq(a)}`;
  } else {
    answer = ans.eq(`${xe}/${sq(a)} + ${ye}/${sq(b)}`, '1');
    eqTex = r`\frac{${xs}}{${sq(a)}} + \frac{${ys}}{${sq(b)}} = 1`;
  }
  const cosTex = shifted ? r`\cos t = \frac{x ${fmt.signed(-h)}}{${a}}` : r`\cos t = \frac{x}{${a}}`;
  const senTex = shifted ? r`\sen t = \frac{y ${fmt.signed(-k)}}{${b}}` : r`\sen t = \frac{y}{${b}}`;
  const idTex = shifted
    ? r`\left(\frac{x ${fmt.signed(-h)}}{${a}}\right)^{2} + \left(\frac{y ${fmt.signed(-k)}}{${b}}\right)^{2} = 1`
    : r`\left(\frac{x}{${a}}\right)^{2} + \left(\frac{y}{${b}}\right)^{2} = 1`;

  return {
    variant: 'eliminar-trig',
    statement: r`Elimina el parámetro de $x = ${xTex0}$, $y = ${yTex0}$ y escribe la ecuación que relaciona $x$ con $y$.`,
    answer,
    answerLatex: eqTex,
    seconds: level === 1 ? 70 : 110,
    hints: [
      shifted
        ? r`Aísla $\cos t$ y $\sen t$ en las dos ecuaciones: pasa primero los términos constantes y luego divide.`
        : r`Aísla $\cos t$ y $\sen t$ (divide cada ecuación entre su coeficiente).`,
      r`Usa la identidad $\cos^{2} t + \sen^{2} t = 1$ para que desaparezca $t$.`,
    ],
    solution: [
      step(r`Aísla $\cos t$ y $\sen t$.`, r`${cosTex}, \qquad ${senTex}`),
      step(
        r`Sustituye en la identidad pitagórica $\cos^{2} t + \sen^{2} t = 1$; así desaparece $t$.`,
        idTex,
        { prompt: r`¿Cuánto vale $\cos^{2} t + \sen^{2} t$?`, answer: ans.num(1) },
      ),
      step(
        circle
          ? r`Multiplica por $${sq(a)}$ para quitar denominadores. Es una circunferencia de radio $${a}$${shifted ? r` con centro $${fmt.point(h, k)}$` : ''}.`
          : r`Simplifica. Es una elipse con semiejes $${a}$ (horizontal) y $${b}$ (vertical)${shifted ? r` y centro $${fmt.point(h, k)}$` : ''}.`,
        eqTex,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: eliminar el parámetro con identidades de ángulo doble          */
/* -------------------------------------------------------------------------- */

function identidadTrig(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['sen-cos2', 'cos-cos2', 'cos-sen2'] as const);
  const a = level === 2 ? 1 : rng.pick([1, 2, 3]);
  const b = rng.intNZ(-4, 4, [1, -1]);
  const aS = a === 1 ? '' : String(a);
  const bS = b === 1 ? '' : b === -1 ? '-' : String(b);
  const a2 = a * a;
  let P: Poly;
  let xTex0: string, yTex0: string, idLine: string, subLine: string;
  if (kind === 'sen-cos2') {
    // y = b(1 - 2 sen²t) = b - 2b/a² x²
    P = Poly.of(Frac.of(-2 * b, a2), 0, b);
    xTex0 = r`${aS}\sen t`;
    yTex0 = r`${bS}\cos 2t`;
    idLine = r`\cos 2t = 1 - 2\sen^{2} t`;
    subLine = r`y = ${bS === '' ? '' : bS === '-' ? '-' : `${b}`}\left(1 - 2\left(\frac{x}{${a}}\right)^{2}\right)`;
  } else if (kind === 'cos-cos2') {
    P = Poly.of(Frac.of(2 * b, a2), 0, -b);
    xTex0 = r`${aS}\cos t`;
    yTex0 = r`${bS}\cos 2t`;
    idLine = r`\cos 2t = 2\cos^{2} t - 1`;
    subLine = r`y = ${bS === '' ? '' : bS === '-' ? '-' : `${b}`}\left(2\left(\frac{x}{${a}}\right)^{2} - 1\right)`;
  } else {
    P = Poly.of(Frac.of(-b, a2), 0, b);
    xTex0 = r`${aS}\cos t`;
    yTex0 = r`${bS}\sen^{2} t`;
    idLine = r`\sen^{2} t = 1 - \cos^{2} t`;
    subLine = r`y = ${bS === '' ? '' : bS === '-' ? '-' : `${b}`}\left(1 - \left(\frac{x}{${a}}\right)^{2}\right)`;
  }
  const baseTrig = kind === 'sen-cos2' ? r`\sen t = \frac{x}{${a}}` : r`\cos t = \frac{x}{${a}}`;
  return {
    variant: 'identidad-trig',
    statement: r`Elimina el parámetro de $x = ${xTex0}$, $y = ${yTex0}$ y escribe $y$ en términos de $x$.`,
    answer: ans.eq('y', P.toExpr('x'), 'explicit'),
    answerLatex: r`y = ${P.toLatex('x')}`,
    seconds: 130,
    hints: [
      r`Despeja la función trigonométrica de $x$ y escribe la de $y$ en términos de ella con una identidad.`,
      kind === 'cos-sen2'
        ? r`Convierte $\sen^{2} t$ en $1 - \cos^{2} t$ y sustituye $\cos t = \frac{x}{${a}}$.`
        : r`Usa la identidad del ángulo doble que contenga la misma función que aparece en $x$.`,
    ],
    solution: [
      step(r`Despeja la función trigonométrica que aparece en $x$.`, baseTrig),
      step(r`Escribe $y$ con una identidad que use esa misma función.`, idLine, {
        prompt: kind === 'cos-sen2' ? r`¿Cuánto vale $\sen^{2} t + \cos^{2} t$?` : r`¿Cuánto vale $\cos^{2} t + \sen^{2} t$?`,
        answer: ans.num(1),
      }),
      step(r`Sustituye y simplifica.`, r`${subLine} \;\Longrightarrow\; y = ${P.toLatex('x')}`),
      step(r`Como $${kind === 'sen-cos2' ? r`\sen t` : r`\cos t`}$ solo toma valores entre $-1$ y $1$, la curva es solo la parte de esta parábola con $-${a} \le x \le ${a}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polares-parametricas/parametricas',

  lesson: {
    intro: r`Una curva paramétrica describe un punto que se mueve: sus coordenadas $(x, y)$ dependen de un tercer número, el **parámetro** $t$ (muchas veces el tiempo). Así se dibujan curvas que no son gráficas de una función, como círculos o elipses, y además se sabe en qué sentido se recorren. Eliminar el parámetro conecta esta descripción con una ecuación ordinaria en $x$ y $y$.`,

    visual: {
      text: r`Cada valor de $t$ da un punto \rojo{rojo} $(x(t),\,y(t))$. Al unir los puntos en el orden de $t$ aparece la \azul{curva} y las \verde{flechas} indican hacia dónde avanza. En la primera figura, $x = t + 1$ y $y = t^{2}$ trazan una parábola: la tabla de abajo da cinco de sus puntos.

$$\rojo{(x, y)} = \rojo{(t + 1,\ t^{2})}$$

Eliminar el parámetro es despejar $t$ de una ecuación y sustituirlo en la otra: $t = x - 1$, así que $y = (x - 1)^{2}$. En la segunda figura, $x = 3\cos t$ y $y = 2\sen t$ recorren una elipse; ahí se elimina $t$ con $\cos^{2}t + \sen^{2}t = 1$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 5],
            y: [-1, 6],
            equalAspect: true,
            parametric: [{ x: 't + 1', y: 't^2', t: [-2.2, 2.2], color: 'azul' }],
            points: [
              { x: -1, y: 4, color: 'rojo', label: r`t=-2` },
              { x: 0, y: 1, color: 'rojo', label: r`t=-1` },
              { x: 1, y: 0, color: 'rojo', label: r`t=0` },
              { x: 2, y: 1, color: 'rojo', label: r`t=1` },
              { x: 3, y: 4, color: 'rojo', label: r`t=2` },
            ],
            segments: [{ from: [2, 1], to: [2.6, 2.4], color: 'verde', arrow: true }],
            alt: `Una parábola azul que abre hacia arriba con vértice en uno coma cero y cinco puntos rojos marcados para t igual a menos dos, menos uno, cero, uno y dos. Una flecha verde indica que se recorre de izquierda a derecha.`,
          }),
          caption: r`Para $t = -2, -1, 0, 1, 2$ se obtienen los puntos \rojo{$(-1, 4)$, $(0, 1)$, $(1, 0)$, $(2, 1)$, $(3, 4)$}: la \azul{curva} es $y = (x - 1)^{2}$ y se recorre hacia la derecha.`,
        },
        {
          figure: table({
            headers: [r`$t$`, r`$x = t + 1$`, r`$y = t^{2}$`, r`$(x, y)$`],
            rows: [
              ['-2', '-1', '4', '(-1, 4)'],
              ['-1', '0', '1', '(0, 1)'],
              ['0', '1', '0', '(1, 0)'],
              ['1', '2', '1', '(2, 1)'],
              ['2', '3', '4', '(3, 4)'],
            ],
            alt: `Tabla con los valores de t de menos dos a dos y los valores correspondientes de x, y y del punto.`,
          }),
          caption: r`Una tabla de valores es la forma más directa de trazar una curva paramétrica.`,
        },
        {
          figure: graph({
            x: [-5, 5],
            y: [-3.5, 3.5],
            equalAspect: true,
            parametric: [{ x: '3*cos(t)', y: '2*sin(t)', t: [0, 6.2832], color: 'azul' }],
            points: [
              { x: 3, y: 0, color: 'rojo', label: r`t=0` },
              { x: 0, y: 2, color: 'rojo', label: r`t=\frac{\pi}{2}` },
              { x: -3, y: 0, color: 'rojo', label: r`t=\pi` },
              { x: 0, y: -2, color: 'rojo', label: r`t=\frac{3\pi}{2}` },
            ],
            segments: [{ from: [2.6, 1], to: [2.2, 1.35], color: 'verde', arrow: true }],
            alt: `Una elipse azul centrada en el origen, con cuatro puntos rojos en sus vértices rotulados con los valores de t, recorrida en sentido antihorario.`,
          }),
          caption: r`$x = 3\cos t$, $y = 2\sen t$: una \azul{elipse} que empieza en $(3, 0)$ y se recorre en sentido \verde{antihorario}. Como $\left(\frac{x}{3}\right)^{2} + \left(\frac{y}{2}\right)^{2} = 1$, no queda $t$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una hormiga caminando sobre una hoja cuadriculada. En cada instante, la hormiga está en un punto. Si sabes en qué instante estás, sabes dónde está ella. Eso es una curva paramétrica: dos reglas que, dado el tiempo, te dicen cuánto vale la coordenada horizontal y cuánto la vertical. ' +
        'Para dibujar el camino, haces una tabla. Eliges algunos valores del parámetro, calculas con la primera regla la coordenada equis, con la segunda la coordenada ye, marcas los puntos y los unes en el orden en que aparecen. ' +
        'Eliminar el parámetro es olvidarte del tiempo y quedarte solo con el dibujo. Si una de las reglas es lineal, despejas el parámetro ahí y lo sustituyes en la otra. ' +
        'Si las reglas usan coseno y seno, aprovechas que coseno al cuadrado más seno al cuadrado siempre vale uno. Y recuerda que la ecuación sin parámetro no dice en qué sentido camina la hormiga, ni si recorre toda la curva.',
      mnemonic: 'Tabla para dibujar; despejar y sustituir para eliminar; coseno y seno piden el uno pitagórico.',
      selfTalk: 'Explica con tus palabras qué información tiene una curva paramétrica que se pierde cuando eliminas el parámetro.',
    },

    reading: {
      text: r`**Definición.** Unas **ecuaciones paramétricas** son un par $x = f(t)$, $y = g(t)$, donde $t$ es el parámetro y recorre un intervalo dado (si no se indica, el mayor posible). La **curva** es el conjunto de puntos $(f(t), g(t))$ y su **orientación** es el sentido en que se recorren al crecer $t$.

**Procedimiento para trazar.**

1. Elige varios valores de $t$ dentro de su intervalo.
2. Calcula $x$ y $y$ para cada uno y organiza una tabla.
3. Marca los puntos y únelos en el orden de $t$; indica la orientación con una flecha.

**Procedimiento para eliminar el parámetro.**

1. *Caso algebraico:* despeja $t$ de la ecuación más sencilla y sustitúyelo en la otra.
2. *Caso trigonométrico:* aísla las funciones trigonométricas y usa $\cos^{2}t + \sen^{2}t = 1$ (o $\sec^{2}t - \tan^{2}t = 1$).
3. *Ángulo doble:* escribe la función de $y$ con una identidad como $\cos 2t = 1 - 2\sen^{2}t = 2\cos^{2}t - 1$ en términos de la función que aparece en $x$.

**Notas.**

- La ecuación en $x$ y $y$ puede contener puntos que la curva paramétrica no recorre: si $x = \sen t$, solo se obtiene $-1 \le x \le 1$.
- Una misma curva tiene muchas parametrizaciones distintas, con distinto sentido o rapidez.
- Para $x = h + a\cos t$, $y = k + b\sen t$ se obtiene la elipse $\frac{(x-h)^2}{a^2} + \frac{(y-k)^2}{b^2} = 1$ (circunferencia si $a = b$).`,
      terms: [
        { term: 'Parámetro', def: r`Variable auxiliar (normalmente $t$) de la que dependen $x$ y $y$.` },
        { term: 'Orientación', def: r`Sentido en que se recorre la curva cuando $t$ aumenta.` },
        { term: 'Eliminar el parámetro', def: r`Obtener una ecuación en $x$ y $y$ equivalente a las ecuaciones paramétricas.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración de la elipse $x = a\cos t$, $y = b\sen t$ y haz esto en orden. 1) Con $a = 3$ y $b = 2$ mueve el punto con el deslizador $k$ (es el valor del parámetro) y apunta, en una tabla, $x$ y $y$ para $k = 0, 1.5, 3, 4.5$. 2) **Predice** qué pasa si pones $a = b$; después compruébalo. 3) Observa la tercera lectura: $\frac{x^{2}}{a^{2}} + \frac{y^{2}}{b^{2}}$. ¿Qué valor tiene siempre? ¿Por qué eso es eliminar el parámetro? 4) Encuentra valores de $a$ y $b$ para los que la curva sea más ancha que alta.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 5, step: 0.5, value: 3 },
          { name: 'b', label: 'b', min: 1, max: 5, step: 0.5, value: 2 },
          { name: 'k', label: r`t`, min: 0, max: 6.2, step: 0.2, value: 1 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-6, 6],
          equalAspect: true,
          parametric: [{ x: 'a*cos(t)', y: 'b*sin(t)', t: [0, 6.2832], color: 'azul' }],
          segments: [
            { from: [0, 0], to: ['a*cos(k)', 0], color: 'naranja' },
            { from: ['a*cos(k)', 0], to: ['a*cos(k)', 'b*sin(k)'], color: 'verde', dashed: true },
          ],
          points: [{ x: 'a*cos(k)', y: 'b*sin(k)', color: 'rojo' }],
          alt: `Elipse azul con semiejes a y b y un punto rojo que se mueve sobre ella según el parámetro; segmentos naranja y verde muestran sus coordenadas.`,
        }),
        readouts: [
          { label: r`$x = a\cos t$`, expr: 'a*cos(k)', decimals: 2 },
          { label: r`$y = b\sen t$`, expr: 'b*sin(k)', decimals: 2 },
          { label: r`$\frac{x^{2}}{a^{2}} + \frac{y^{2}}{b^{2}}$`, expr: '(a*cos(k))^2/a^2 + (b*sin(k))^2/b^2', decimals: 2 },
        ],
        prompt: r`El punto \rojo{rojo} está en $t = k$. Mira cómo cambian sus coordenadas: \naranja{$x$} y \verde{$y$}. La tercera lectura vale lo mismo siempre.`,
      },
    },

    formulas: [
      r`x = f(t), \quad y = g(t)`,
      r`\cos^{2}t + \sen^{2}t = 1`,
      r`\sec^{2}t - \tan^{2}t = 1`,
      r`\cos 2t = 1 - 2\sen^{2}t = 2\cos^{2}t - 1`,
    ],

    mistakes: [
      {
        wrong: r`De $x = t + 1$, $y = t^{2}$: «$y = x^{2}$».`,
        right: r`$t = x - 1$, así que $y = (x - 1)^{2}$.`,
        why: r`Se reemplaza $t$ por $x$, pero $x$ no es $t$: es $t + 1$. Primero despeja $t$ y luego sustituye.`,
      },
      {
        wrong: r`De $x = 2\cos t$, $y = 2\sen t$: «$x^{2} + y^{2} = 1$».`,
        right: r`$x^{2} + y^{2} = 4$.`,
        why: r`La identidad se aplica a $\cos t = \frac{x}{2}$ y $\sen t = \frac{y}{2}$: $\frac{x^2}{4} + \frac{y^2}{4} = 1$, y al multiplicar por $4$ queda $x^2 + y^2 = 4$. Es una circunferencia de radio $2$, no $1$.`,
      },
      {
        wrong: r`«La curva $x = \sen t$, $y = \cos 2t$ es toda la parábola $y = 1 - 2x^{2}$.»`,
        right: r`Solo es el arco con $-1 \le x \le 1$.`,
        why: r`Como $x = \sen t$ nunca sale de $[-1, 1]$, la curva paramétrica no recorre el resto de la parábola. Revisa siempre qué valores puede tomar $x$.`,
      },
    ],

    realWorld: r`Las ecuaciones paramétricas describen trayectorias: el movimiento de un robot o un dron, las órbitas de planetas y las curvas de diseño gráfico (como las que dibujan las letras de un tipo de letra).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['trazar-puntos', 'eliminar-algebraico', 'eliminar-trig'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'eliminar-algebraico':
        return eliminarAlgebraico(rng, level);
      case 'eliminar-trig':
        return eliminarTrig(rng, level);
      case 'identidad-trig':
        return identidadTrig(rng, level === 1 ? 2 : level);
      default:
        return trazarPuntos(rng, level);
    }
  },
});
