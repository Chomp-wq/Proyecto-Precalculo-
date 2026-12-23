/**
 * Parametrizar curvas: rectas, circunferencias, elipses y movimiento de un proyectil.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { rad, radTex, radExpr, radAns, mulRad, cosSin } from './_polares-parametricas-b';

const VARIANTS = ['recta', 'circunferencia', 'elipse', 'proyectil'] as const;
type Variant = (typeof VARIANTS)[number];

const multiXY = (xe: string, ye: string) =>
  ans.multi([
    [r`$x(t)$`, ans.expr(xe)],
    [r`$y(t)$`, ans.expr(ye)],
  ]);

/* -------------------------------------------------------------------------- */
/*  Variante 1: rectas                                                         */
/* -------------------------------------------------------------------------- */

function recta(rng: Rng, level: Level): Problem {
  if (level === 1) {
    // Punto y vector dirección.
    const x0 = rng.intNZ(-5, 5);
    const y0 = rng.intNZ(-5, 5);
    let a = rng.intNZ(-4, 4);
    let b = rng.intNZ(-4, 4);
    for (let i = 0; i < 20 && Math.abs(a) + Math.abs(b) < 3; i++) {
      a = rng.intNZ(-4, 4);
      b = rng.intNZ(-4, 4);
    }
    const xe = ex.terms([[x0, ''], [a, 't']]);
    const ye = ex.terms([[y0, ''], [b, 't']]);
    return {
      variant: 'recta',
      statement: r`Escribe ecuaciones paramétricas de la recta que pasa por el punto $P${fmt.point(x0, y0)}$ y tiene vector dirección $${fmt.vec(a, b)}$, de modo que $t = 0$ corresponda al punto $P$.`,
      answer: multiXY(xe, ye),
      oracle: [
        { kind: 'equiv', expr: `${x0} + ${a}*t`, part: 0 },
        { kind: 'equiv', expr: `${y0} + ${b}*t`, part: 1 },
      ],
      seconds: 60,
      hints: [
        r`Una recta que pasa por $(x_0, y_0)$ con dirección $\langle a, b \rangle$ cumple $x = x_0 + at$, $y = y_0 + bt$.`,
        r`Con $t = 0$ debes estar en $P$; cada unidad de $t$ te mueve un vector dirección completo.`,
      ],
      solution: [
        step(r`Identifica el punto de partida $(x_0, y_0) = ${fmt.point(x0, y0)}$ y el vector dirección $\langle a, b \rangle = ${fmt.vec(a, b)}$.`),
        step(
          r`Parte de $P$ y suma $t$ veces el vector dirección: $x = x_0 + at$ y $y = y_0 + bt$.`,
          r`x = ${fmt.terms([[x0, ''], [a, 't']])}, \qquad y = ${fmt.terms([[y0, ''], [b, 't']])}`,
        ),
        step(
          r`Comprueba: con $t = 1$ avanzas exactamente un vector dirección desde $P$.`,
          r`(x(1),\, y(1)) = ${fmt.point(x0 + a, y0 + b)}`,
          { prompt: r`¿Qué punto obtienes con $t = 1$?`, answer: ans.tuple([x0 + a, y0 + b]) },
        ),
      ],
    };
  }

  if (level === 2) {
    // Dos puntos: t = 0 en P y t = 1 en Q.
    let x1 = 1, y1 = 2, x2 = 4, y2 = 6;
    for (let i = 0; i < 100; i++) {
      x1 = rng.int(-6, 6);
      y1 = rng.int(-6, 6);
      x2 = rng.int(-6, 6);
      y2 = rng.int(-6, 6);
      if (x1 !== x2 && y1 !== y2) break;
    }
    const dx = x2 - x1;
    const dy = y2 - y1;
    const xe = ex.terms([[x1, ''], [dx, 't']]);
    const ye = ex.terms([[y1, ''], [dy, 't']]);
    return {
      variant: 'recta',
      statement: r`Escribe ecuaciones paramétricas del segmento de recta de $P${fmt.point(x1, y1)}$ a $Q${fmt.point(x2, y2)}$, de modo que $t = 0$ corresponda a $P$ y $t = 1$ corresponda a $Q$.`,
      answer: multiXY(xe, ye),
      oracle: [
        { kind: 'equiv', expr: `(1 - t)*(${x1}) + t*(${x2})`, part: 0 },
        { kind: 'equiv', expr: `(1 - t)*(${y1}) + t*(${y2})`, part: 1 },
      ],
      seconds: 80,
      hints: [
        r`El vector dirección es $Q - P$: resta las coordenadas de $P$ a las de $Q$.`,
        r`Empieza en $P$ y suma $t$ veces ese vector: $x = x_1 + (x_2 - x_1)t$.`,
      ],
      solution: [
        step(
          r`Calcula el vector dirección de $P$ a $Q$.`,
          r`\langle ${x2} - ${fmt.paren(x1)},\ ${y2} - ${fmt.paren(y1)} \rangle = ${fmt.vec(dx, dy)}`,
          { prompt: r`¿Cuál es el vector dirección $Q - P$?`, answer: ans.vector([dx, dy]) },
        ),
        step(
          r`Parte de $P$ y suma $t$ veces ese vector.`,
          r`x = ${fmt.terms([[x1, ''], [dx, 't']])}, \qquad y = ${fmt.terms([[y1, ''], [dy, 't']])}`,
        ),
        step(
          r`Comprueba los dos extremos: con $t = 0$ obtienes $P$ y con $t = 1$ obtienes $Q$.`,
          r`t = 0 \to ${fmt.point(x1, y1)}, \qquad t = 1 \to ${fmt.point(x2, y2)}`,
        ),
      ],
    };
  }

  // Nivel 3: parametrizar y = mx + b con x = t + h; se pide y(t).
  const q = rng.pick([1, 1, 2, 3]);
  let p = rng.intNZ(-5, 5);
  for (let i = 0; i < 20 && (Math.abs(p) === q || (q > 1 && p % q === 0)); i++) p = rng.intNZ(-5, 5);
  const m = Frac.of(p, q);
  const b = rng.intNZ(-6, 6);
  const h = q * rng.intNZ(-3, 3);
  const k = m.mul(h).add(b); // intercepto en t
  const mTex = fmt.num(m);
  const eqTex = r`y = ${fmt.terms([[m, 'x'], [b, '']])}`;
  const ye = ex.terms([[m, 't'], [k, '']]);
  return {
    variant: 'recta',
    statement: r`La recta $${eqTex}$ se parametriza con $x = ${fmt.terms([[1, 't'], [h, '']])}$. Escribe $y$ en términos de $t$.`,
    answer: ans.expr(ye),
    answerLatex: r`y = ${fmt.terms([[m, 't'], [k, '']])}`,
    oracle: { kind: 'equiv', expr: `(${m.toExpr()})*(t + (${h})) + (${b})` },
    seconds: 100,
    hints: [
      r`Sustituye $x = ${fmt.terms([[1, 't'], [h, '']])}$ en la ecuación de la recta: así $y$ queda escrito con $t$.`,
      r`Después de sustituir, distribuye y reúne los términos constantes.`,
    ],
    solution: [
      step(
        r`La coordenada $x$ ya está dada; solo hay que escribir $y$ con $t$. Sustituye $x$ en la ecuación de la recta.`,
        r`y = ${fmt.paren(m)}\left(${fmt.terms([[1, 't'], [h, '']])}\right) ${fmt.signed(b)}`,
      ),
      step(
        r`Multiplica la pendiente por cada término del paréntesis.`,
        r`y = ${fmt.terms([[m, 't'], [m.mul(h), '']])} ${fmt.signed(b)}`,
        { prompt: r`¿Cuánto vale $${mTex}\cdot ${fmt.paren(h)}$?`, answer: ans.frac(m.mul(h)) },
      ),
      step(r`Reúne las constantes.`, r`y = ${fmt.terms([[m, 't'], [k, '']])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 3: circunferencias y elipses                                 */
/* -------------------------------------------------------------------------- */

type Start = 'derecha' | 'arriba' | 'izquierda' | 'abajo';
const START_DEG: Record<Start, number> = { derecha: 0, arriba: 90, izquierda: 180, abajo: 270 };
const START_TXT: Record<Start, string> = {
  derecha: 'más a la derecha',
  arriba: 'más alto',
  izquierda: 'más a la izquierda',
  abajo: 'más bajo',
};

/** Parametrización x = h + a cos(φ0 + s t), y = k + b sen(φ0 + s t) simplificada. */
function ellipseParam(rng: Rng, level: Level, circle: boolean): Problem {
  let a = 3, b = 3, h = 0, k = 0;
  let start: Start = 'derecha';
  let ccw = true;
  for (let i = 0; i < 100; i++) {
    if (circle) {
      a = level === 1 ? rng.int(2, 6) : rng.int(2, 7);
      b = a;
    } else {
      a = rng.int(2, 6);
      b = rng.int(2, 6);
      if (a === b) continue;
    }
    if (level === 1) {
      h = 0;
      k = 0;
    } else {
      h = rng.intNZ(-5, 5);
      k = rng.intNZ(-5, 5);
    }
    if (level === 3) {
      start = rng.pick(['derecha', 'arriba', 'izquierda', 'abajo'] as const);
      ccw = rng.bool();
      if (start === 'derecha' && ccw) continue;
    }
    break;
  }
  if (!circle && level === 1) {
    // Elipse con centro en el origen: solo se pide el caso estándar.
    h = 0;
    k = 0;
  }
  const phi0 = START_DEG[start];
  const s = ccw ? 1 : -1;
  const c0 = Math.round(Math.cos((phi0 * Math.PI) / 180));
  const s0 = Math.round(Math.sin((phi0 * Math.PI) / 180));
  // cos(φ0 + s t) = c0 cos t - s s0 sen t ;  sen(φ0 + s t) = s0 cos t + s c0 sen t
  const cx = c0, sx = -s * s0, cy = s0, sy = s * c0;
  const xe = ex.terms([[h, ''], [a * cx, 'cos(t)'], [a * sx, 'sin(t)']]);
  const ye = ex.terms([[k, ''], [b * cy, 'cos(t)'], [b * sy, 'sin(t)']]);
  const xTex = fmt.terms([[h, ''], [a * cx, r`\cos t`], [a * sx, r`\sen t`]]);
  const yTex = fmt.terms([[k, ''], [b * cy, r`\cos t`], [b * sy, r`\sen t`]]);
  const startPt: [number, number] = [
    h + (start === 'derecha' ? a : start === 'izquierda' ? -a : 0),
    k + (start === 'arriba' ? b : start === 'abajo' ? -b : 0),
  ];
  const phiTex = fmt.pi(phi0, 180);
  const phiArg = ccw ? (phi0 === 0 ? 't' : r`${phiTex} + t`) : phi0 === 0 ? '-t' : r`${phiTex} - t`;
  const defaultCase = start === 'derecha' && ccw;
  const center = h === 0 && k === 0 ? 'el origen' : `el punto $${fmt.point(h, k)}$`;
  const what = circle ? r`la circunferencia con centro en ${center} y radio $${a}$` : r`la elipse con centro en ${center}, semieje horizontal $${a}$ y semieje vertical $${b}$`;

  const common = [
    step(
      circle
        ? r`Una circunferencia de centro $(h, k)$ y radio $R$ se obtiene escalando $(\cos\varphi, \sen\varphi)$ por $R$ y trasladando al centro, donde $\varphi$ es el ángulo del punto.`
        : r`Una elipse de centro $(h, k)$ y semiejes $a$ (horizontal) y $b$ (vertical) se obtiene escalando $(\cos\varphi, \sen\varphi)$ por $a$ y por $b$ y trasladando al centro, donde $\varphi$ es el ángulo del punto.`,
      circle
        ? r`x = ${fmt.terms([[h, ''], [a, r`\cos\varphi`]])}, \qquad y = ${fmt.terms([[k, ''], [a, r`\sen\varphi`]])}`
        : r`x = ${fmt.terms([[h, ''], [a, r`\cos\varphi`]])}, \qquad y = ${fmt.terms([[k, ''], [b, r`\sen\varphi`]])}`,
    ),
  ];
  const steps = defaultCase
    ? [
        ...common,
        step(
          r`Si $\varphi = t$, en $t = 0$ el punto está en $${fmt.point(startPt[0], startPt[1])}$ (el más a la derecha) y, al crecer $t$, avanza en sentido antihorario. Es justo lo que pide el enunciado.`,
          r`x = ${xTex}, \qquad y = ${yTex}`,
          { prompt: r`¿Qué punto obtienes con $t = 0$?`, answer: ans.tuple(startPt) },
        ),
      ]
    : [
        ...common,
        step(
          r`El punto de partida es el más ${START_TXT[start]}: allí el ángulo es $\varphi_0 = ${phiTex}$.`,
          undefined,
          { prompt: r`¿Cuál es el ángulo $\varphi_0$ del punto de partida (en radianes, entre $0$ y $2\pi$)?`, answer: ans.exact(ex.pi(phi0, 180)) },
        ),
        step(
          ccw
            ? r`Para ir en sentido antihorario el ángulo debe **aumentar** con $t$: $\varphi = \varphi_0 + t$.`
            : r`Para ir en sentido horario el ángulo debe **disminuir** con $t$: $\varphi = \varphi_0 - t$.`,
          circle
            ? r`x = ${fmt.terms([[h, ''], [a, r`\cos\left(${phiArg}\right)`]])}, \qquad y = ${fmt.terms([[k, ''], [a, r`\sen\left(${phiArg}\right)`]])}`
            : r`x = ${fmt.terms([[h, ''], [a, r`\cos\left(${phiArg}\right)`]])}, \qquad y = ${fmt.terms([[k, ''], [b, r`\sen\left(${phiArg}\right)`]])}`,
        ),
        step(
          r`Simplifica con los valores del círculo unitario (por ejemplo, $\cos\left(\frac{\pi}{2} - t\right) = \sen t$ y $\sen\left(\frac{\pi}{2} - t\right) = \cos t$).`,
          r`x = ${xTex}, \qquad y = ${yTex}`,
        ),
        step(
          r`Comprueba: con $t = 0$ obtienes el punto de partida.`,
          r`(x(0),\, y(0)) = ${fmt.point(startPt[0], startPt[1])}`,
        ),
      ];

  const phiRad = `${phi0}*pi/180`;
  return {
    variant: circle ? 'circunferencia' : 'elipse',
    statement: r`Escribe ecuaciones paramétricas de ${what}, recorrida una vez con $0 \le t \le 2\pi$, que empiece en el punto ${START_TXT[start]} $${fmt.point(startPt[0], startPt[1])}$ y siga el sentido ${ccw ? 'antihorario' : 'horario'}.`,
    answer: multiXY(xe, ye),
    oracle: [
      { kind: 'equiv', expr: `${h} + ${a}*cos(${phiRad} + (${s})*t)`, part: 0 },
      { kind: 'equiv', expr: `${k} + ${b}*sin(${phiRad} + (${s})*t)`, part: 1 },
    ],
    seconds: level === 1 ? 70 : level === 2 ? 100 : 150,
    hints: [
      circle
        ? r`Usa $x = h + R\cos t$, $y = k + R\sen t$ y revisa dónde empieza y hacia dónde gira.`
        : r`Usa $x = h + a\cos t$, $y = k + b\sen t$: $a$ acompaña a $x$ (horizontal) y $b$ acompaña a $y$ (vertical).`,
      defaultCase
        ? r`Con $t = 0$ el coseno vale $1$ y el seno $0$: ahí estás en el punto más a la derecha, y al aumentar $t$ el movimiento es antihorario.`
        : r`Piensa en el ángulo del punto de partida: el ángulo del punto de partida más $t$ (antihorario) o menos $t$ (horario).`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: movimiento de un proyectil                                     */
/* -------------------------------------------------------------------------- */

function proyectil(rng: Rng, level: Level): Problem {
  const feet = level === 3 && rng.bool(0.5);
  const grav = feet ? 16 : 4.9; // g/2
  const gTxt = feet ? '32\\ \\text{pies/s}^{2}' : '9.8\\ \\text{m/s}^{2}';
  const unit = feet ? 'pies' : 'metros';
  const spd = feet ? 'pies/s' : 'm/s';
  let alpha = 0;
  let v0 = 10;
  let h0 = 0;
  if (level === 1) {
    alpha = 0;
    v0 = rng.pick([5, 8, 10, 12, 15, 20]);
    h0 = rng.pick([10, 20, 30, 40, 50]);
  } else if (level === 2) {
    alpha = rng.pick([30, 60]);
    v0 = rng.pick([10, 20, 30, 40]);
    h0 = rng.pick([0, 0, 2, 5]);
  } else {
    alpha = rng.pick([0, 30, 60, 60, 30]);
    v0 = feet ? rng.pick([40, 60, 80, 100]) : rng.pick([10, 20, 30, 40]);
    h0 = rng.pick(feet ? [4, 5, 6, 8, 10, 20] : [1, 2, 3, 5, 10]);
  }
  const { cos, sin } = cosSin(alpha);
  const vx = mulRad(rad(v0), cos);
  const vy = mulRad(rad(v0), sin);
  const vyZero = vy.c.isZero();
  const gEx = String(grav);
  const xe = `${radExpr(vx)}*t`;
  const yParts: string[] = [];
  if (h0 !== 0) yParts.push(`${h0}`);
  if (!vyZero) yParts.push(`${radExpr(vy)}*t`);
  const ye = `${yParts.join(' + ')}${yParts.length ? ' - ' : '-'}${gEx}*t^2`;
  const xTex = `${radTex(vx)}t`;
  const yTex = [h0 !== 0 ? `${h0}` : '', vyZero ? '' : `${radTex(vy)}t`].filter(Boolean).join(' + ') + ` - ${grav === 4.9 ? '4.9' : grav}t^{2}`;
  const launch =
    alpha === 0
      ? r`se lanza horizontalmente`
      : r`se lanza con un ángulo de $${alpha}^\circ$ sobre la horizontal`;
  const from = h0 === 0 ? r`desde el nivel del suelo` : r`desde una altura de $${h0}$ ${h0 === 1 ? unit.slice(0, -1) : unit}`;
  const origin = h0 === 0 ? r`el punto de lanzamiento` : r`el suelo, justo debajo del punto de lanzamiento`;

  return {
    variant: 'proyectil',
    statement: r`Un balón ${launch} ${from}, con una rapidez inicial de $${v0}\ \text{${spd}}$. Toma como origen ${origin}, con $x$ horizontal y $y$ vertical, y $g = ${gTxt}$. Ignorando el aire, escribe $x(t)$ y $y(t)$ (con $t$ en segundos).`,
    answer: multiXY(xe, ye),
    oracle: [
      { kind: 'equiv', expr: `${v0}*cos(pi*${alpha}/180)*t`, part: 0 },
      { kind: 'equiv', expr: `${h0} + ${v0}*sin(pi*${alpha}/180)*t - ${gEx}*t^2`, part: 1 },
    ],
    seconds: level === 1 ? 70 : 120,
    calc: false,
    hints: [
      r`Horizontalmente no hay aceleración (la velocidad $v_x$ es constante). Verticalmente solo actúa la gravedad: el término es $-\frac{1}{2}gt^{2}$.`,
      alpha === 0
        ? r`Se lanza horizontalmente: toda la rapidez inicial es horizontal y la velocidad vertical inicial es $0$.`
        : r`Descompón la rapidez inicial: $v_x = v_0\cos\alpha$ y $v_y = v_0\sen\alpha$.`,
    ],
    solution: [
      step(
        alpha === 0
          ? r`El balón se lanza horizontalmente, así que toda la rapidez inicial es horizontal: $v_x = v_0$ y $v_y = 0$.`
          : r`Descompón la velocidad inicial en sus componentes horizontal y vertical.`,
        alpha === 0
          ? r`v_x = ${v0}, \qquad v_y = 0`
          : r`v_x = ${v0}\cos ${alpha}^\circ = ${radTex(vx)}, \qquad v_y = ${v0}\sen ${alpha}^\circ = ${radTex(vy)}`,
        { prompt: r`¿Cuánto vale $v_x$, la componente horizontal de la velocidad inicial?`, answer: radAns(vx) },
      ),
      step(
        r`Horizontalmente no hay fuerzas, así que el movimiento es uniforme: $x = v_x t$.`,
        r`x(t) = ${xTex}`,
      ),
      step(
        r`Verticalmente actúa la gravedad: $y = h_0 + v_y t - \frac{1}{2}g t^{2}$, con $\frac{1}{2}g = ${grav}$ y $h_0 = ${h0}$.`,
        r`y(t) = ${yTex}`,
      ),
      step(r`Las dos ecuaciones juntas describen la posición del balón en cada instante.`, r`x(t) = ${xTex}, \qquad y(t) = ${yTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polares-parametricas/parametrizar',

  lesson: {
    intro: r`**Parametrizar** una curva es escribir $x(t)$ y $y(t)$ de modo que, al variar $t$, el punto $(x, y)$ recorra la curva. Hay patrones para las rectas (un punto más un vector dirección), para las circunferencias y elipses (coseno y seno) y para el movimiento de un proyectil (velocidad horizontal constante y caída por la gravedad). Una curva admite muchas parametrizaciones; se fija una indicando dónde empieza y en qué sentido avanza.`,

    visual: {
      text: r`En la primera figura, la recta empieza en el punto \rojo{$P(1, 1)$} y avanza en la dirección del \naranja{vector $\langle 4, 3 \rangle$}: $x = \rojo{1} + \naranja{4}t$, $y = \rojo{1} + \naranja{3}t$. En la segunda, la elipse tiene centro \rojo{$(2, 1)$}, semieje horizontal \naranja{$3$} y semieje vertical \verde{$2$}: $x = \rojo{2} + \naranja{3}\cos t$, $y = \rojo{1} + \verde{2}\sen t$. Los números del centro **suman**; los semiejes **multiplican** al coseno y al seno.

La tercera figura es un proyectil lanzado a $20\ \text{m/s}$ con $30^\circ$: la flecha \naranja{naranja} es la velocidad inicial, sus componentes dan $x = 10\sqrt{3}\,t$ y $y = 10t - 4.9t^{2}$, y la \azul{trayectoria} es una parábola.`,
      figures: [
        {
          figure: graph({
            x: [-1, 10],
            y: [-1, 8],
            equalAspect: true,
            fns: [{ expr: '1 + 3/4*(x - 1)', color: 'azul', domain: [-0.5, 9.5] }],
            segments: [{ from: [1, 1], to: [5, 4], color: 'naranja', arrow: true, label: r`\langle 4, 3 \rangle` }],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`t=0` },
              { x: 5, y: 4, color: 'rojo', label: r`t=1` },
              { x: 9, y: 7, color: 'rojo', label: r`t=2` },
            ],
            alt: `Una recta azul que pasa por los puntos uno coma uno, cinco coma cuatro y nueve coma siete, rotulados con t igual a cero, uno y dos. Una flecha naranja de uno coma uno a cinco coma cuatro muestra el vector dirección.`,
          }),
          caption: r`$x = 1 + 4t$, $y = 1 + 3t$: en $t = 0$ estás en \rojo{$P$} y cada unidad de $t$ suma el \naranja{vector dirección}.`,
        },
        {
          figure: graph({
            x: [-2, 7],
            y: [-2, 4],
            equalAspect: true,
            parametric: [{ x: '2 + 3*cos(t)', y: '1 + 2*sin(t)', t: [0, 6.2832], color: 'azul' }],
            segments: [
              { from: [2, 1], to: [5, 1], color: 'naranja', label: r`3` },
              { from: [2, 1], to: [2, 3], color: 'verde', label: r`2` },
              { from: [4.7, 1.7], to: [4.2, 2.2], color: 'morado', arrow: true },
            ],
            points: [
              { x: 2, y: 1, color: 'rojo', label: r`(2, 1)` },
              { x: 5, y: 1, color: 'rojo', label: r`t=0` },
            ],
            alt: `Una elipse azul con centro en dos coma uno, semieje horizontal de longitud tres marcado en naranja y semieje vertical de longitud dos marcado en verde. Un punto rojo en cinco coma uno marca t igual a cero y una flecha morada indica el sentido antihorario.`,
          }),
          caption: r`$x = 2 + 3\cos t$, $y = 1 + 2\sen t$: empieza a la derecha, en $(5, 1)$, y gira en sentido antihorario.`,
        },
        {
          figure: graph({
            x: [-2, 38],
            y: [-2, 8],
            equalAspect: true,
            parametric: [{ x: '10*sqrt(3)*t', y: '10*t - 4.9*t^2', t: [0, 2.0408], color: 'azul' }],
            segments: [{ from: [0, 0], to: [8.66, 5], color: 'naranja', arrow: true, label: r`v_0` }],
            points: [
              { x: 0, y: 0, color: 'rojo', label: r`t=0` },
              { x: 17.32, y: 5.1, color: 'rojo', label: r`t=1` },
            ],
            alt: `Trayectoria parabólica azul de un proyectil lanzado desde el origen con una flecha naranja de velocidad inicial a treinta grados. Un punto rojo marca la posición un segundo después, cerca de la altura máxima.`,
          }),
          caption: r`Trayectoria de un proyectil: $x(t) = 10\sqrt{3}\,t$ (movimiento uniforme) y $y(t) = 10t - 4.9t^{2}$ (la gravedad curva la trayectoria).`,
        },
      ],
    },

    auditory: {
      script:
        'Parametrizar es describir un camino diciendo dónde estás en cada instante. Para una recta, necesitas un punto de partida y una dirección: empiezas en el punto y, por cada unidad de tiempo, avanzas un vector dirección completo. Si te dan dos puntos, la dirección es el segundo menos el primero. ' +
        'Para una circunferencia o una elipse usas el coseno y el seno. La coordenada horizontal es el centro más el semieje horizontal por el coseno de te, y la vertical es el centro más el semieje vertical por el seno de te. Con eso empiezas a la derecha y giras en sentido contrario a las manecillas del reloj. Si quieres ir al revés, cambias el signo del seno. Si quieres empezar en otro punto, giras el ángulo inicial. ' +
        'Para un proyectil, separa el movimiento en dos: horizontalmente avanza con rapidez constante, y verticalmente sube y baja por la gravedad, que resta la mitad de la gravedad por el tiempo al cuadrado. Tres ideas: punto más dirección, coseno y seno, y horizontal más vertical.',
      mnemonic: 'Recta: punto más t por dirección. Elipse: centro más semieje por coseno y seno. Proyectil: horizontal constante, vertical con menos la mitad de g por t al cuadrado.',
      selfTalk: 'Describe con tus palabras cómo cambiarías la parametrización de una circunferencia para que se recorra al revés, y cómo para que empiece en otro punto.',
    },

    reading: {
      text: r`**Definición.** Parametrizar una curva es dar funciones $x = f(t)$, $y = g(t)$ cuyos puntos $(f(t), g(t))$, al variar $t$ en un intervalo, recorren la curva. Una curva tiene infinitas parametrizaciones; se precisa una indicando el intervalo, el punto inicial y el sentido.

**Rectas.** Por el punto $(x_0, y_0)$ con vector dirección $\langle a, b \rangle$:
$$x = x_0 + at, \qquad y = y_0 + bt.$$
Por dos puntos $P(x_1, y_1)$ y $Q(x_2, y_2)$, con $t = 0$ en $P$ y $t = 1$ en $Q$: $x = x_1 + (x_2 - x_1)t$, $y = y_1 + (y_2 - y_1)t$. Si la recta es $y = mx + k$ y se toma $x = t$, entonces $y = mt + k$.

**Circunferencias y elipses.** Con centro $(h, k)$ y semiejes $a$ (horizontal) y $b$ (vertical):
$$x = h + a\cos t, \qquad y = k + b\sen t, \qquad 0 \le t \le 2\pi.$$
Esta parametrización empieza en $(h + a, k)$ y recorre la curva en sentido antihorario. Para el sentido horario se cambia $t$ por $-t$; para empezar en el ángulo $\varphi_0$ se usa $\cos(\varphi_0 \pm t)$ y $\sen(\varphi_0 \pm t)$. Si $a = b = R$ es una circunferencia.

**Proyectil.** Lanzado desde una altura $h_0$ con rapidez $v_0$ y ángulo $\alpha$ sobre la horizontal, sin resistencia del aire:
$$x = (v_0\cos\alpha)\,t, \qquad y = h_0 + (v_0\sen\alpha)\,t - \tfrac{1}{2}g\,t^{2},$$
con $g = 9.8\ \text{m/s}^{2}$ (o $32\ \text{pies/s}^{2}$).

**Notas.**

- Los números del centro **suman**; los semiejes y el radio **multiplican** al coseno y al seno.
- Una parametrización distinta (por ejemplo, con el parámetro al doble de rapidez) dibuja la misma curva.
- Siempre comprueba con $t = 0$ que empiezas donde debes.`,
      terms: [
        { term: 'Vector dirección', def: r`Vector $\langle a, b \rangle$ paralelo a la recta; al avanzar $t$ unidades te mueves $t$ veces ese vector.` },
        { term: 'Semieje', def: r`Distancia del centro de una elipse a su punto más lejano en la dirección horizontal ($a$) o vertical ($b$).` },
        { term: 'Proyectil', def: r`Objeto lanzado que solo está sujeto a la gravedad; su trayectoria es una parábola.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración de $x = h + a\cos t$, $y = p + b\sen t$. 1) Logra una circunferencia de radio $3$ con centro en el origen: ¿qué valores pusiste? 2) Mueve el centro a $(2, -1)$; **predice** primero cuánto cambiará el punto rojo de partida y comprueba. 3) Haz una elipse más ancha que alta y otra más alta que ancha. 4) Escribe en tu cuaderno la parametrización de tu elipse favorita y revisa que, en $t = 0$, empieza en el punto rojo. ¿Qué número cambia la posición del centro y cuáles cambian la forma?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 4, step: 0.5, value: 3 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 0.5, value: 2 },
          { name: 'h', label: 'h', min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'p', label: 'p', min: -3, max: 3, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          parametric: [{ x: 'h + a*cos(t)', y: 'p + b*sin(t)', t: [0, 6.2832], color: 'azul' }],
          segments: [
            { from: ['h', 'p'], to: ['h + a', 'p'], color: 'naranja' },
            { from: ['h', 'p'], to: ['h', 'p + b'], color: 'verde' },
          ],
          points: [
            { x: 'h', y: 'p', color: 'morado', label: r`C` },
            { x: 'h + a', y: 'p', color: 'rojo', label: r`t=0` },
          ],
          alt: `Elipse azul con centro morado y semiejes naranja horizontal y verde vertical; un punto rojo marca la posición de partida en el extremo derecho.`,
        }),
        readouts: [
          { label: r`Centro $x$: $h$`, expr: 'h', decimals: 1 },
          { label: r`Centro $y$: $p$`, expr: 'p', decimals: 1 },
          { label: r`Punto de partida $(h + a,\ p)$, coordenada $x$`, expr: 'h + a', decimals: 1 },
        ],
        prompt: r`El centro se controla con \morado{$h$ y $p$}; la forma, con \naranja{$a$} (semieje horizontal) y \verde{$b$} (semieje vertical). El punto \rojo{rojo} es el de $t = 0$.`,
      },
    },

    formulas: [
      r`x = x_0 + at, \quad y = y_0 + bt \quad (\text{dirección } \langle a, b \rangle)`,
      r`x = h + a\cos t, \quad y = k + b\sen t, \quad 0 \le t \le 2\pi`,
      r`x = (v_0\cos\alpha)\,t, \quad y = h_0 + (v_0\sen\alpha)\,t - \tfrac{1}{2}g t^{2}`,
    ],

    mistakes: [
      {
        wrong: r`Para la circunferencia de centro $(0, 0)$ y radio $3$: $x = 3 + \cos t$, $y = 3 + \sen t$.`,
        right: r`$x = 3\cos t$, $y = 3\sen t$.`,
        why: r`Se confunden el radio y el centro. El radio **multiplica** al coseno y al seno; las coordenadas del centro se **suman**. Un radio nunca se suma.`,
      },
      {
        wrong: r`Para la recta por $P(1, 2)$ y $Q(4, 6)$: $x = 1 + 4t$, $y = 2 + 6t$.`,
        right: r`$x = 1 + 3t$, $y = 2 + 4t$.`,
        why: r`El vector dirección es $Q - P = \langle 3, 4 \rangle$, no las coordenadas de $Q$. Con el error, en $t = 1$ llegas a $(5, 8)$ en lugar de $Q$. Comprueba siempre $t = 0$ y $t = 1$.`,
      },
      {
        wrong: r`$y = 10 + 20t + 4.9t^{2}$ para un proyectil lanzado desde $10\ \text{m}$ con $v_y = 20\ \text{m/s}$.`,
        right: r`$y = 10 + 20t - 4.9t^{2}$.`,
        why: r`La gravedad tira hacia abajo, así que el término de $t^{2}$ es **negativo**. Y recuerda que es $\frac{1}{2}g = 4.9$, no $9.8$.`,
      },
    ],

    realWorld: r`Parametrizar sirve para animar objetos en videojuegos y gráficos, programar la trayectoria de un robot o un dron y calcular dónde caerá un tiro o un lanzamiento.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'circunferencia':
        return ellipseParam(rng, level, true);
      case 'elipse':
        return ellipseParam(rng, level, false);
      case 'proyectil':
        return proyectil(rng, level);
      default:
        return recta(rng, level);
    }
  },
});

