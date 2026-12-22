/**
 * Razones relacionadas con triángulos: teorema de Pitágoras (escalera, distancia entre móviles),
 * triángulos semejantes (sombra) y ángulos (tangente del ángulo de elevación).
 */
import { defineTopic, r, ans, step, fmt, graph, Frac } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['escalera', 'distancia-moviles', 'sombra', 'angulo'] as const;
type Variant = (typeof VARIANTS)[number];

/** Ternas pitagóricas primitivas. */
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
];

/** Velocidades amables (como decimales para mostrarlas). */
const SPEEDS_1 = [1, 2, 3, 4];
const SPEEDS_2 = [1, 2, 3, 4, 0.5, 1.5, 2.5];

const F = (x: number): Frac => Frac.from(x);

/* -------------------------------------------------------------------------- */
/*  Variante 1: la escalera (Pitágoras)                                        */
/* -------------------------------------------------------------------------- */

function escaleraFigure(X: number, Y: number, L: number, showX: boolean, showY: boolean): Figure {
  return graph({
    x: [-1.2, X + 2],
    y: [-1.2, Y + 2],
    axes: false,
    grid: false,
    equalAspect: true,
    segments: [
      { from: [0, 0], to: [0, Y + 1.2], color: 'gris' },
      { from: [0, 0], to: [X + 1.2, 0], color: 'gris' },
      { from: [X, 0], to: [0, Y], color: 'azul', label: r`${L}\ \text{m}` },
      { from: [0, 0], to: [X, 0], color: 'naranja', label: showX ? r`x = ${X}` : r`x` },
      { from: [0, 0], to: [0, Y], color: 'verde', label: showY ? r`y = ${Y}` : r`y` },
    ],
    alt: `Una escalera azul de ${L} metros apoyada en una pared vertical y sobre el suelo, que forma con ellos un triángulo rectángulo. La distancia de la base a la pared es x y la altura del extremo superior es y.`,
  });
}

function escalera(rng: Rng, level: Level): Problem {
  const [pa, pb, pc] = rng.pick(level === 1 ? TRIPLES.slice(0, 2) : TRIPLES);
  let k = level === 1 ? 1 : rng.int(1, 3);
  if (pc * k > 25) k = 1;
  const legs = rng.bool() ? [pa * k, pb * k] : [pb * k, pa * k];
  const [X, Y] = legs;
  const L = pc * k;
  const mode: 'baja' | 'base' | 'signo' = level === 1 ? 'baja' : level === 2 ? rng.pick(['baja', 'base']) : rng.pick(['signo', 'base', 'signo']);
  const s = rng.pick(level === 1 ? SPEEDS_1 : SPEEDS_2);
  const S = F(s);
  const who = L <= 6 ? 'Una escalera de pintor' : L <= 15 ? 'Una escalera' : 'Una escalera de bomberos';
  const wall = rng.pick(['una pared vertical', 'la fachada de un edificio', 'un muro']);
  const relation = step(
    r`Escribe la ecuación que relaciona las variables. La escalera, la pared y el suelo forman un triángulo rectángulo con hipotenusa constante $${L}$ m (teorema de Pitágoras).`,
    r`x^{2} + y^{2} = ${L}^{2}`,
  );
  const derivate = step(
    r`Deriva ambos lados respecto a $t$ (regla de la cadena). La constante $${L}^{2}$ tiene derivada cero.`,
    r`2x\,\frac{dx}{dt} + 2y\,\frac{dy}{dt} = 0 \;\Longrightarrow\; x\,\frac{dx}{dt} + y\,\frac{dy}{dt} = 0`,
  );

  if (mode === 'baja' || mode === 'signo') {
    // Se conoce dx/dt = s; se pide dy/dt.
    const knownY = mode === 'signo';
    const rate = F(0).sub(S.mul(X).div(Y)); // dy/dt (negativa)
    const speed = rate.abs();
    const ask = knownY ? r`¿Cuánto vale $\frac{dy}{dt}$ cuando el extremo superior está a $${Y}$ m del suelo? Escríbelo con su signo.` : r`¿Con qué rapidez desciende el extremo superior cuando la base está a $${X}$ m de la pared?`;
    const missing = knownY
      ? step(
          r`El enunciado da la altura $y = ${Y}$. Calcula $x$ con la ecuación de Pitágoras.`,
          r`x = \sqrt{${L}^{2} - ${Y}^{2}} = ${X}`,
          { prompt: r`¿Cuánto vale $x$ (en m)?`, answer: ans.num(X) },
        )
      : step(
          r`El enunciado da $x = ${X}$. Calcula $y$ con la ecuación de Pitágoras.`,
          r`y = \sqrt{${L}^{2} - ${X}^{2}} = ${Y}`,
          { prompt: r`¿Cuánto vale $y$ (en m)?`, answer: ans.num(Y) },
        );
    return {
      variant: 'escalera',
      statement: r`${who} de $${L}$ m está apoyada contra ${wall}. Su base se desliza alejándose de la pared a razón de $${fmt.num(s)}$ m/s. ${ask} Escribe el resultado como entero o como fracción simplificada.`,
      figure: escaleraFigure(X, Y, L, !knownY, knownY),
      answer: knownY ? ans.frac(rate, 1, { unit: 'm/s' }) : ans.frac(speed, 1, { unit: 'm/s' }),
      oracle: { kind: 'value', expr: knownY ? `-(${X}*${fmt.num(s)})/${Y}` : `(${X}*${fmt.num(s)})/${Y}` },
      traps: [
        {
          answer: knownY ? F(0).sub(S.mul(Y).div(X)).toExpr() : S.mul(Y).div(X).toExpr(),
          message: r`Invertiste el cociente. De $x\,\frac{dx}{dt} + y\,\frac{dy}{dt} = 0$ sale $\frac{dy}{dt} = -\frac{x}{y}\,\frac{dx}{dt}$.`,
        },
      ],
      seconds: 120,
      hints: [r`Relaciona $x$, $y$ y la longitud con Pitágoras y deriva respecto a $t$; la longitud de la escalera no cambia.`, r`Antes de sustituir necesitas el valor de la otra variable: sácalo con $x^{2} + y^{2} = ${L}^{2}$.`],
      solution: [
        step(r`Dibuja el triángulo y nombra las variables: $x$ es la distancia de la base a la pared y $y$ la altura del extremo superior (ambas en m y dependientes de $t$). Datos: $\frac{dx}{dt} = ${fmt.num(s)}$ m/s.`, undefined, undefined, escaleraFigure(X, Y, L, !knownY, knownY)),
        relation,
        derivate,
        missing,
        step(r`Sustituye $x = ${X}$, $y = ${Y}$ y $\frac{dx}{dt} = ${fmt.num(s)}$, y despeja $\frac{dy}{dt}$.`, r`${X}(${fmt.num(s)}) + ${Y}\,\frac{dy}{dt} = 0 \;\Longrightarrow\; \frac{dy}{dt} = -\frac{${X}\cdot ${fmt.num(s)}}{${Y}} = ${fmt.num(rate)}`, {
          prompt: r`¿Cuánto vale $x\,\frac{dx}{dt} = ${X}\cdot ${fmt.num(s)}$?`,
          answer: ans.num(X * s),
        }),
        step(
          knownY
            ? r`El signo negativo indica que la altura disminuye: el extremo superior baja a $${fmt.num(speed)}$ m/s.`
            : r`$\frac{dy}{dt}$ es negativa porque la altura disminuye. La **rapidez** con que baja es su valor absoluto: $${fmt.num(speed)}$ m/s.`,
        ),
      ],
    };
  }

  // mode === 'base': se conoce dy/dt = -s (baja) y se pide la rapidez de la base.
  const speed = S.mul(Y).div(X);
  return {
    variant: 'escalera',
    statement: r`${who} de $${L}$ m está apoyada contra ${wall}. Su extremo superior resbala hacia abajo a razón de $${fmt.num(s)}$ m/s. ¿Con qué rapidez se aleja la base de la pared cuando el extremo superior está a $${Y}$ m del suelo? Escribe el resultado como entero o como fracción simplificada.`,
    figure: escaleraFigure(X, Y, L, false, true),
    answer: ans.frac(speed, 1, { unit: 'm/s' }),
    oracle: { kind: 'value', expr: `(${Y}*${fmt.num(s)})/${X}` },
    traps: [{ answer: S.mul(X).div(Y).toExpr(), message: r`Invertiste el cociente. De $x\,\frac{dx}{dt} + y\,\frac{dy}{dt} = 0$ sale $\frac{dx}{dt} = -\frac{y}{x}\,\frac{dy}{dt}$.` }],
    seconds: 130,
    hints: [r`Usa $x^{2} + y^{2} = ${L}^{2}$ y deriva respecto a $t$. Esta vez conoces $\frac{dy}{dt}$ y buscas $\frac{dx}{dt}$.`, r`Como el extremo baja, $\frac{dy}{dt} = -${fmt.num(s)}$.`],
    solution: [
      step(r`Dibuja el triángulo y nombra las variables: $x$ es la distancia de la base a la pared y $y$ la altura del extremo superior. Datos: $\frac{dy}{dt} = -${fmt.num(s)}$ m/s (negativa porque baja).`, undefined, undefined, escaleraFigure(X, Y, L, false, true)),
      relation,
      derivate,
      step(r`El enunciado da $y = ${Y}$. Calcula $x$ con Pitágoras.`, r`x = \sqrt{${L}^{2} - ${Y}^{2}} = ${X}`, { prompt: r`¿Cuánto vale $x$ (en m)?`, answer: ans.num(X) }),
      step(r`Sustituye $x = ${X}$, $y = ${Y}$ y $\frac{dy}{dt} = -${fmt.num(s)}$, y despeja $\frac{dx}{dt}$.`, r`${X}\,\frac{dx}{dt} + ${Y}(-${fmt.num(s)}) = 0 \;\Longrightarrow\; \frac{dx}{dt} = \frac{${Y}\cdot ${fmt.num(s)}}{${X}} = ${fmt.num(speed)}`),
      step(r`La base se aleja de la pared a $${fmt.num(speed)}$ m/s.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: distancia entre dos móviles (Pitágoras)                        */
/* -------------------------------------------------------------------------- */

const MOVILES = [
  { a: 'Un auto', b: 'otro auto', verbA: 'viaja', verbB: 'viaja', u: 'km', t: 'h' },
  { a: 'Un barco', b: 'una lancha', verbA: 'navega', verbB: 'navega', u: 'km', t: 'h' },
  { a: 'Un ciclista', b: 'un corredor', verbA: 'avanza', verbB: 'avanza', u: 'm', t: 'min' },
  { a: 'Un dron', b: 'otro dron', verbA: 'vuela', verbB: 'vuela', u: 'm', t: 's' },
] as const;

function movilesFigure(x: number, y: number, uTex: string): Figure {
  const m = Math.max(x, y);
  return graph({
    x: [-0.12 * m, 1.15 * m],
    y: [-0.12 * m, 1.15 * m],
    axes: false,
    grid: false,
    equalAspect: true,
    segments: [
      { from: [0, 0], to: [x, 0], color: 'naranja', label: r`x` },
      { from: [0, 0], to: [0, y], color: 'verde', label: r`y` },
      { from: [x, 0], to: [0, y], color: 'azul', label: r`D` },
    ],
    points: [{ x: 0, y: 0, color: 'gris' }, { x, y: 0, color: 'naranja' }, { x: 0, y, color: 'verde' }],
    alt: `Triángulo rectángulo con el cruce en el vértice del ángulo recto. Un lado horizontal naranja de longitud x y un lado vertical verde de longitud y; la hipotenusa azul D une a los dos móviles. Medidas en ${uTex}.`,
  });
}

function distanciaMoviles(rng: Rng, level: Level): Problem {
  const c = rng.pick(MOVILES);
  const [pa, pb, pc] = rng.pick(level === 1 ? TRIPLES.slice(0, 2) : TRIPLES);
  const k = c.u === 'km' ? rng.pick([10, 20, 30]) : rng.pick([10, 20, 30, 40]);
  const swap = rng.bool();
  const x = (swap ? pb : pa) * k;
  const y = (swap ? pa : pb) * k;
  const D = pc * k;
  const approaching = level >= 2 && rng.bool(0.5);
  let sa = rng.pick(level === 1 ? [20, 30, 40, 50] : [10, 15, 20, 25, 30, 40, 45, 60]);
  const sb = rng.pick(level === 1 ? [20, 30, 40, 50] : [10, 15, 20, 25, 30, 40, 45, 60]);
  if (approaching && x * sa === y * sb) sa += 5; // evita una razón nula (poco informativa)
  const dxdt = approaching ? -sa : sa;
  const res = Frac.of(x * dxdt + y * sb, D);
  const byD = level === 3; // en el nivel 3 se da D y la posición del primero; y se obtiene con Pitágoras
  const uv = `${c.u}/${c.t}`;
  const dirA = approaching ? 'hacia el cruce, viniendo desde el este' : 'hacia el este, alejándose del cruce';
  const cond = byD
    ? r`el primero está a $${x}$ ${c.u} del cruce y la distancia entre ambos es de $${D}$ ${c.u}`
    : r`el primero está a $${x}$ ${c.u} del cruce y el segundo a $${y}$ ${c.u}`;
  const nonNeg = !approaching;
  const signNote = approaching ? ' Escríbelo con su signo (negativo si se acercan).' : '';
  return {
    variant: 'distancia-moviles',
    statement: r`${c.a} ${c.verbA} ${dirA} a $${sa}$ ${uv}, y ${c.b} ${c.verbB} hacia el norte, alejándose del mismo cruce, a $${sb}$ ${uv}. ¿A qué razón cambia la distancia entre ambos cuando ${cond}?${signNote} Escribe el resultado como entero o como fracción simplificada.`,
    figure: movilesFigure(x, y, c.u),
    answer: ans.frac(res, 1, { unit: uv }),
    oracle: { kind: 'value', expr: `(${x}*(${dxdt}) + ${y}*${sb})/${D}` },
    traps: [
      { answer: Frac.of(sa + sb).toExpr(), message: r`No se pueden sumar las rapideces: la distancia $D$ es la hipotenusa y su razón es $\frac{dD}{dt} = \frac{x\,\frac{dx}{dt} + y\,\frac{dy}{dt}}{D}$.` },
    ].filter((t) => !res.equals(Frac.of(sa + sb))),
    seconds: 140,
    hints: [r`Con Pitágoras, $D^{2} = x^{2} + y^{2}$. Deriva respecto a $t$ y despeja $\frac{dD}{dt}$.`, approaching ? r`El primero se **acerca** al cruce, así que $\frac{dx}{dt}$ es negativa.` : r`Los dos se alejan del cruce: $\frac{dx}{dt}$ y $\frac{dy}{dt}$ son positivas.`],
    solution: [
      step(r`Dibuja el cruce y nombra: $x$ es la distancia del primero al cruce, $y$ la del segundo y $D$ la distancia entre ambos (en ${c.u}). Datos: $\frac{dx}{dt} = ${dxdt}$ y $\frac{dy}{dt} = ${sb}$ ${uv}${approaching ? ' ($\\frac{dx}{dt}$ es negativa porque $x$ disminuye)' : ''}.`, undefined, undefined, movilesFigure(x, y, c.u)),
      step(r`Los dos caminos son perpendiculares: la ecuación que relaciona las variables es el teorema de Pitágoras.`, r`D^{2} = x^{2} + y^{2}`),
      step(r`Deriva respecto a $t$ (regla de la cadena) y despeja $\frac{dD}{dt}$.`, r`2D\,\frac{dD}{dt} = 2x\,\frac{dx}{dt} + 2y\,\frac{dy}{dt} \;\Longrightarrow\; \frac{dD}{dt} = \frac{x\,\frac{dx}{dt} + y\,\frac{dy}{dt}}{D}`),
      ...(byD
        ? [step(r`El enunciado da $D = ${D}$ y $x = ${x}$. Calcula $y$ con Pitágoras.`, r`y = \sqrt{${D}^{2} - ${x}^{2}} = ${y}`, { prompt: r`¿Cuánto vale $y$ (en ${c.u})?`, answer: ans.num(y) })]
        : [step(r`Calcula $D$ en ese instante con Pitágoras.`, r`D = \sqrt{${x}^{2} + ${y}^{2}} = ${D}`, { prompt: r`¿Cuánto vale $D$ (en ${c.u})?`, answer: ans.num(D) })]),
      step(r`Sustituye $x = ${x}$, $y = ${y}$, $D = ${D}$, $\frac{dx}{dt} = ${dxdt}$ y $\frac{dy}{dt} = ${sb}$.`, r`\frac{dD}{dt} = \frac{${x}(${dxdt}) + ${y}(${sb})}{${D}} = \frac{${x * dxdt + y * sb}}{${D}} = ${fmt.num(res)}`),
      step(
        nonNeg || res.sign() >= 0
          ? r`La distancia entre ambos ${res.sign() >= 0 ? 'aumenta' : 'disminuye'} a razón de $${fmt.num(res.abs())}$ ${uv}.`
          : r`El resultado es negativo: la distancia **disminuye** a razón de $${fmt.num(res.abs())}$ ${uv} (se están acercando, aunque el segundo se aleja).`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: la sombra (triángulos semejantes)                              */
/* -------------------------------------------------------------------------- */

const SOMBRAS: { H: number; h: number; who: string }[] = [
  { H: 6, h: 1.5, who: 'una niña de 1.5 m' },
  { H: 9, h: 1.5, who: 'un niño de 1.5 m' },
  { H: 4.5, h: 1.5, who: 'una estudiante de 1.5 m' },
  { H: 8, h: 2, who: 'un jugador de baloncesto de 2 m' },
  { H: 10, h: 2, who: 'un jugador de voleibol de 2 m' },
  { H: 6, h: 2, who: 'un jugador de 2 m' },
  { H: 7.5, h: 1.5, who: 'una persona de 1.5 m' },
  { H: 12, h: 1.5, who: 'una caminante de 1.5 m' },
];

function sombraFigure(H: number, h: number, x: number): Figure {
  const s = (h * x) / (H - h);
  return graph({
    x: [-1.5, x + s + 2],
    y: [-1.2, H + 1.2],
    axes: false,
    grid: false,
    segments: [
      { from: [0, 0], to: [x + s + 1.2, 0], color: 'gris' },
      { from: [0, 0], to: [0, H], color: 'gris', label: r`${H}\ \text{m}` },
      { from: [x, 0], to: [x, h], color: 'verde', label: r`${h}\ \text{m}` },
      { from: [0, H], to: [x + s, 0], color: 'naranja', dashed: true },
      { from: [x, 0], to: [x + s, 0], color: 'azul', label: r`s` },
    ],
    points: [{ x: 0, y: H, color: 'naranja' }, { x, y: h, color: 'verde' }, { x: x + s, y: 0, color: 'azul' }],
    labels: [{ x: x / 2, y: -0.7, text: r`x`, color: 'morado' }],
    alt: `Un poste de ${H} metros con una lámpara arriba, una persona de ${h} metros que camina alejándose y su sombra azul en el suelo. Un rayo punteado naranja va de la lámpara a la cabeza de la persona y llega al suelo en la punta de la sombra.`,
  });
}

function sombra(rng: Rng, level: Level): Problem {
  const c = rng.pick(level === 1 ? SOMBRAS.filter((q) => Number.isInteger(q.h)) : SOMBRAS);
  const { H, h } = c;
  const hF = F(h);
  const HF = F(H);
  const diff = HF.sub(hF);
  const mode: 'longitud' | 'punta' | 'inversa' = level === 1 ? 'longitud' : level === 2 ? rng.pick(['punta', 'longitud']) : rng.pick(['inversa', 'punta']);
  const v = rng.pick(level === 1 ? [1, 2] : [1, 1.5, 2, 2.5, 3]);
  const V = F(v);
  const x = rng.int(4, 12);
  const sRate = hF.mul(V).div(diff); // dS/dt
  const pRate = HF.mul(V).div(diff); // d(punta)/dt
  const intro = r`Un poste de alumbrado de $${H}$ m tiene una lámpara en su extremo superior. ${c.who.charAt(0).toUpperCase() + c.who.slice(1)} camina alejándose del poste en línea recta`;
  const setup = r`Dibuja la situación y nombra: $x$ es la distancia de la persona al poste, $s$ la longitud de su sombra y $p = x + s$ la distancia del poste a la punta de la sombra (todo en m).`;
  const similar = step(
    r`Los triángulos formados por el poste y su rayo de luz, y por la persona y su sombra, son semejantes: sus lados son proporcionales.`,
    r`\frac{${H}}{x + s} = \frac{${fmt.num(h)}}{s} \;\Longrightarrow\; ${H}\,s = ${fmt.num(h)}\,(x + s)`,
  );
  const solveS = step(
    r`Despeja $s$ en términos de $x$: agrupa los términos con $s$.`,
    r`${fmt.num(H - h)}\,s = ${fmt.num(h)}\,x \;\Longrightarrow\; s = ${fmt.num(hF.div(diff))}\,x`,
  );

  if (mode === 'longitud') {
    return {
      variant: 'sombra',
      statement: r`${intro} a $${fmt.num(v)}$ m/s. ¿A qué razón crece la longitud de su sombra cuando está a $${x}$ m del poste? Escribe el resultado como entero o como fracción simplificada.`,
      figure: sombraFigure(H, h, x),
      answer: ans.frac(sRate, 1, { unit: 'm/s' }),
      oracle: { kind: 'value', expr: `${fmt.num(h)}*${fmt.num(v)}/(${H} - ${fmt.num(h)})` },
      traps: [{ answer: pRate.toExpr(), message: r`Esa es la rapidez de la **punta** de la sombra. Aquí se pide cuánto crece su **longitud** $s$.` }].filter(() => !pRate.equals(sRate)),
      seconds: 150,
      hints: [r`Los triángulos semejantes dan $\frac{${H}}{x + s} = \frac{${fmt.num(h)}}{s}$. Despeja $s$ y deriva respecto a $t$.`, r`El valor de $x$ en ese instante no cambia el resultado: la razón de $s$ es constante.`],
      solution: [
        step(setup, undefined, undefined, sombraFigure(H, h, x)),
        similar,
        solveS,
        step(r`Deriva respecto a $t$: $\frac{dx}{dt} = ${fmt.num(v)}$ m/s.`, r`\frac{ds}{dt} = ${fmt.num(hF.div(diff))}\,\frac{dx}{dt} = ${fmt.num(hF.div(diff))}\,(${fmt.num(v)}) = ${fmt.num(sRate)}`, {
          prompt: r`¿Cuánto vale el coeficiente $\frac{${fmt.num(h)}}{${fmt.num(H - h)}}$ (simplificado)?`,
          answer: ans.frac(hF.div(diff)),
        }),
        step(r`La sombra crece a $${fmt.num(sRate)}$ m/s. Observa que el dato $x = ${x}$ m no se usó: la rapidez de crecimiento de la sombra es la misma a cualquier distancia.`),
      ],
    };
  }

  if (mode === 'punta') {
    return {
      variant: 'sombra',
      statement: r`${intro} a $${fmt.num(v)}$ m/s. ¿Con qué rapidez se mueve la punta de su sombra (respecto al poste) cuando está a $${x}$ m del poste? Escribe el resultado como entero o como fracción simplificada.`,
      figure: sombraFigure(H, h, x),
      answer: ans.frac(pRate, 1, { unit: 'm/s' }),
      oracle: { kind: 'value', expr: `${H}*${fmt.num(v)}/(${H} - ${fmt.num(h)})` },
      traps: [{ answer: sRate.toExpr(), message: r`Esa es la razón a la que crece la **longitud** de la sombra, $\frac{ds}{dt}$. La punta se mueve más rápido: $\frac{dp}{dt} = \frac{dx}{dt} + \frac{ds}{dt}$.` }].filter(() => !pRate.equals(sRate)),
      seconds: 160,
      hints: [r`La punta está a $p = x + s$ del poste. Primero halla $s$ en términos de $x$ con triángulos semejantes.`, r`Deriva $p = x + s$: $\frac{dp}{dt} = \frac{dx}{dt} + \frac{ds}{dt}$.`],
      solution: [
        step(setup, undefined, undefined, sombraFigure(H, h, x)),
        similar,
        solveS,
        step(r`La punta de la sombra está a $p = x + s$ del poste. Sustituye $s$.`, r`p = x + ${fmt.num(hF.div(diff))}\,x = ${fmt.num(HF.div(diff))}\,x`, {
          prompt: r`¿Cuánto vale el coeficiente de $x$ en $p$?`,
          answer: ans.frac(HF.div(diff)),
        }),
        step(r`Deriva respecto a $t$ con $\frac{dx}{dt} = ${fmt.num(v)}$ m/s.`, r`\frac{dp}{dt} = ${fmt.num(HF.div(diff))}\,(${fmt.num(v)}) = ${fmt.num(pRate)}`),
        step(r`La punta de la sombra se mueve a $${fmt.num(pRate)}$ m/s, más rápido que la persona. De nuevo, el dato $x = ${x}$ m no interviene.`),
      ],
    };
  }

  // 'inversa': se da el crecimiento de la sombra y se pide la rapidez de la persona.
  const grow = sRate; // dS/dt dado
  return {
    variant: 'sombra',
    statement: r`${intro}. Su sombra crece a razón de $${fmt.num(grow)}$ m/s. ¿Con qué rapidez camina? Escribe el resultado como entero o como fracción simplificada.`,
    figure: sombraFigure(H, h, x),
    answer: ans.frac(V, 1, { unit: 'm/s' }),
    oracle: { kind: 'value', expr: `(${grow.toExpr()})*(${H} - ${fmt.num(h)})/${fmt.num(h)}` },
    seconds: 150,
    hints: [r`Con triángulos semejantes, $s = ${fmt.num(hF.div(diff))}\,x$. Deriva y despeja $\frac{dx}{dt}$.`, r`Ahora conoces $\frac{ds}{dt}$ y buscas $\frac{dx}{dt}$.`],
    solution: [
      step(setup, undefined, undefined, sombraFigure(H, h, x)),
      similar,
      solveS,
      step(r`Deriva respecto a $t$.`, r`\frac{ds}{dt} = ${fmt.num(hF.div(diff))}\,\frac{dx}{dt}`),
      step(r`Sustituye $\frac{ds}{dt} = ${fmt.num(grow)}$ y despeja $\frac{dx}{dt}$.`, r`\frac{dx}{dt} = \frac{${fmt.num(grow)}}{${fmt.num(hF.div(diff))}} = ${fmt.num(V)}`, {
        prompt: r`¿Cuánto vale $\frac{dx}{dt}$?`,
        answer: ans.frac(V),
      }),
      step(r`La persona camina a $${fmt.num(V)}$ m/s.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ángulo de elevación (tangente)                                 */
/* -------------------------------------------------------------------------- */

function anguloFigure(d: number, y: number, vertical: boolean): Figure {
  const m = Math.max(d, y);
  const th = Math.atan2(y, d);
  return graph({
    x: [-0.25 * m, 1.3 * m],
    y: [-0.25 * m, 1.2 * m],
    axes: false,
    grid: false,
    equalAspect: true,
    segments: [
      { from: [0, 0], to: [d, 0], color: 'naranja', label: vertical ? r`d` : r`x` },
      { from: [d, 0], to: [d, y], color: 'verde', label: vertical ? r`y` : r`h` },
      { from: [0, 0], to: [d, y], color: 'azul' },
    ],
    points: [{ x: 0, y: 0, color: 'gris' }, { x: d, y, color: 'rojo' }],
    arcs: [{ cx: 0, cy: 0, r: 0.3 * m, from: 0, to: th, color: 'rojo', label: r`\theta` }],
    alt: vertical
      ? `Triángulo rectángulo: el observador en el origen, una distancia horizontal fija d (naranja), una altura vertical y (verde) y la línea de visión azul. El ángulo de elevación theta está en el observador.`
      : `Triángulo rectángulo: el observador en el origen, una distancia horizontal x (naranja) hasta debajo del avión, una altura fija h (verde) y la línea de visión azul. El ángulo de elevación theta está en el observador.`,
  });
}

function angulo(rng: Rng, level: Level): Problem {
  const mode: 'vertical' | 'avion' | 'vertical-inv' | 'por-angulo' =
    level === 1 ? 'vertical' : level === 2 ? rng.pick(['vertical-inv', 'vertical', 'avion']) : rng.pick(['por-angulo', 'avion', 'vertical-inv']);
  const [pa, pb, pc] = rng.pick(level === 1 ? TRIPLES.slice(0, 2) : TRIPLES);
  const k = rng.pick([10, 20, 30, 40, 50]);
  const swap = rng.bool();
  const d = (swap ? pb : pa) * k; // distancia horizontal
  const y = (swap ? pa : pb) * k; // altura
  const D = pc * k;
  const secSq = Frac.of(D * D, d * d); // sec²θ
  const rel = step(r`Escribe una ecuación que relacione el ángulo con las medidas del triángulo rectángulo.`, undefined);
  void rel;

  if (mode === 'vertical' || mode === 'vertical-inv') {
    const v = rng.pick(level === 1 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 8]);
    const thetaRate = Frac.of(d * v, d * d + y * y); // θ' = d y' / (d² + y²)
    const who = rng.pick(['Un globo aerostático', 'Un cohete de práctica', 'Un dron', 'Un elevador panorámico']);
    const inv = mode === 'vertical-inv';
    // vertical-inv: se da θ' y se pide y'
    const tr = Frac.of(rng.int(1, 6), rng.pick([100, 200, 250, 400, 500]));
    const yRate = inv ? tr.mul(d * d + y * y).div(d) : Frac.of(v);
    const th = inv ? tr : thetaRate;
    const common = [
      step(r`Dibuja el triángulo y nombra: $y$ es la altura (cambia con $t$), $d = ${d}$ m es la distancia horizontal (constante) y $\theta$ el ángulo de elevación.`, undefined, undefined, anguloFigure(d, y, true)),
      step(r`Relaciona el ángulo con las medidas del triángulo rectángulo mediante la tangente.`, r`\tan\theta = \frac{y}{${d}}`),
      step(r`Deriva respecto a $t$: la derivada de $\tan\theta$ es $\sec^{2}\theta\,\frac{d\theta}{dt}$ (regla de la cadena) y $d$ es constante.`, r`\sec^{2}\theta\,\frac{d\theta}{dt} = \frac{1}{${d}}\,\frac{dy}{dt}`),
      step(r`Calcula $\sec^{2}\theta$ en ese instante: $\sec\theta = \frac{\text{hipotenusa}}{\text{lado adyacente}}$. La hipotenusa es $\sqrt{${d}^{2} + ${y}^{2}} = ${D}$.`, r`\sec^{2}\theta = \left(\frac{${D}}{${d}}\right)^{2} = ${fmt.num(secSq)}`, {
        prompt: r`¿Cuánto vale la hipotenusa (en m)?`,
        answer: ans.num(D),
      }),
    ];
    if (!inv) {
      return {
        variant: 'angulo',
        statement: r`${who} se eleva verticalmente a $${v}$ m/s. Un observador está en el suelo a $${d}$ m de la base del recorrido y sigue el objeto con la vista. ¿A qué razón cambia el ángulo de elevación cuando el objeto está a $${y}$ m de altura? Escribe el resultado en radianes por segundo, como entero o como fracción simplificada.`,
        figure: anguloFigure(d, y, true),
        answer: ans.frac(thetaRate, 1, { unit: 'rad/s' }),
        oracle: { kind: 'value', expr: `(${d}*${v})/(${d}^2 + ${y}^2)` },
        traps: [{ answer: Frac.of(v, d).toExpr(), message: r`Falta el factor $\sec^{2}\theta$: la derivada de $\tan\theta$ no es $\frac{d\theta}{dt}$, sino $\sec^{2}\theta\,\frac{d\theta}{dt}$.` }].filter(() => !Frac.of(v, d).equals(thetaRate)),
        seconds: 150,
        hints: [r`Usa $\tan\theta = \frac{y}{${d}}$ y deriva respecto a $t$; recuerda que $\frac{d}{d\theta}\tan\theta = \sec^{2}\theta$.`, r`Con el triángulo de catetos $${d}$ y $${y}$, la hipotenusa es $${D}$: de ahí sale $\sec\theta$.`],
        solution: [
          ...common,
          step(r`Sustituye $\sec^{2}\theta = ${fmt.num(secSq)}$ y $\frac{dy}{dt} = ${v}$ y despeja $\frac{d\theta}{dt}$.`, r`\frac{d\theta}{dt} = \frac{${v}}{${d}}\cdot ${fmt.num(Frac.of(d * d, D * D))} = ${fmt.num(thetaRate)}`),
          step(r`El ángulo aumenta a razón de $${fmt.num(thetaRate)}$ rad/s (unos $${fmt.dec(thetaRate.toNumber(), 4)}$ rad/s).`),
        ],
      };
    }
    // vertical-inv
    return {
      variant: 'angulo',
      statement: r`${who} se eleva verticalmente. Un observador está en el suelo a $${d}$ m de la base del recorrido y ve que el ángulo de elevación aumenta a razón de $${fmt.num(th)}$ rad/s cuando el objeto está a $${y}$ m de altura. ¿Con qué rapidez sube el objeto en ese instante? Escribe el resultado como entero o como fracción simplificada.`,
      figure: anguloFigure(d, y, true),
      answer: ans.frac(yRate, 1, { unit: 'm/s' }),
      oracle: { kind: 'value', expr: `(${th.toExpr()})*(${d}^2 + ${y}^2)/${d}` },
      seconds: 160,
      hints: [r`Usa $\tan\theta = \frac{y}{${d}}$ y deriva respecto a $t$. Ahora conoces $\frac{d\theta}{dt}$ y buscas $\frac{dy}{dt}$.`, r`Necesitas $\sec^{2}\theta$: calcula la hipotenusa del triángulo de catetos $${d}$ y $${y}$.`],
      solution: [
        ...common,
        step(r`Sustituye $\frac{d\theta}{dt} = ${fmt.num(th)}$ y $\sec^{2}\theta = ${fmt.num(secSq)}$ y despeja $\frac{dy}{dt}$.`, r`\frac{dy}{dt} = ${d}\,\sec^{2}\theta\,\frac{d\theta}{dt} = ${d}\cdot ${fmt.num(secSq)}\cdot ${fmt.num(th)} = ${fmt.num(yRate)}`),
        step(r`El objeto sube a $${fmt.num(yRate)}$ m/s.`),
      ],
    };
  }

  if (mode === 'avion') {
    // El avión vuela a altura constante h; está a x del observador y se acerca (o se aleja).
    const h = y;
    const x = d;
    const toward = rng.bool(0.6);
    const v = rng.pick([10, 20, 25, 30, 40, 50]);
    // tan θ = h/x → sec²θ θ' = -h x'/x² → θ' = -h x'/(x² + h²)
    const xRate = toward ? -v : v;
    const thetaRate = Frac.of(-h * xRate, x * x + h * h);
    const sec2 = Frac.of(D * D, x * x);
    void sec2;
    return {
      variant: 'angulo',
      statement: r`Un avión vuela horizontalmente a una altura constante de $${h}$ m ${toward ? 'hacia' : 'alejándose de'} un observador que está en el suelo, a $${v}$ m/s. Cuando la distancia horizontal entre el avión y el observador es de $${x}$ m, ¿a qué razón cambia el ángulo de elevación con que el observador ve el avión? Escribe el resultado en radianes por segundo, con su signo, como entero o como fracción simplificada.`,
      figure: anguloFigure(x, h, false),
      answer: ans.frac(thetaRate, 1, { unit: 'rad/s' }),
      oracle: { kind: 'value', expr: `-${h}*(${xRate})/(${x}^2 + ${h}^2)` },
      seconds: 170,
      hints: [r`Usa $\tan\theta = \frac{${h}}{x}$ con $x$ la distancia horizontal: es variable y $h = ${h}$ es constante.`, toward ? r`El avión se acerca: $x$ disminuye, así que $\frac{dx}{dt} = -${v}$.` : r`El avión se aleja: $x$ aumenta, así que $\frac{dx}{dt} = ${v}$.`],
      solution: [
        step(r`Dibuja el triángulo y nombra: $x$ es la distancia horizontal (cambia con $t$), $${h}$ m es la altura (constante) y $\theta$ el ángulo de elevación. Dato: $\frac{dx}{dt} = ${xRate}$ m/s (${toward ? 'negativa porque se acerca' : 'positiva porque se aleja'}).`, undefined, undefined, anguloFigure(x, h, false)),
        step(r`Relaciona el ángulo con las medidas mediante la tangente.`, r`\tan\theta = \frac{${h}}{x}`),
        step(r`Deriva respecto a $t$ (regla de la cadena): $\frac{d}{dt}\left(${h}x^{-1}\right) = -${h}x^{-2}\,\frac{dx}{dt}$.`, r`\sec^{2}\theta\,\frac{d\theta}{dt} = -\frac{${h}}{x^{2}}\,\frac{dx}{dt}`),
        step(r`Calcula $\sec^{2}\theta$: la hipotenusa del triángulo de catetos $${x}$ y $${h}$ es $${D}$.`, r`\sec^{2}\theta = \left(\frac{${D}}{${x}}\right)^{2} = ${fmt.num(Frac.of(D * D, x * x))}`, { prompt: r`¿Cuánto vale la hipotenusa (en m)?`, answer: ans.num(D) }),
        step(r`Sustituye y despeja $\frac{d\theta}{dt}$ (multiplica por $\cos^{2}\theta = ${fmt.num(Frac.of(x * x, D * D))}$).`, r`\frac{d\theta}{dt} = -\frac{${h}}{${x}^{2}}\,(${xRate})\cdot ${fmt.num(Frac.of(x * x, D * D))} = ${fmt.num(thetaRate)}`),
        step(r`${thetaRate.sign() > 0 ? 'El ángulo aumenta' : 'El ángulo disminuye'} a razón de $${fmt.num(thetaRate.abs())}$ rad/s (${toward ? 'el avión se acerca y lo ve más alto' : 'el avión se aleja y lo ve más bajo'}).`),
      ],
    };
  }

  // 'por-angulo': el ángulo es 30°, 45° o 60° y se conoce la distancia horizontal d (o la altura).
  const ang = rng.pick([30, 45, 60] as const);
  const dd = rng.pick([20, 30, 40, 50, 60, 100]);
  const v = rng.pick([2, 3, 4, 5, 6]);
  // θ' = d·y'/(d² + y²) con y = d·tanθ → θ' = y'/(d(1 + tan²θ)) = y' cos²θ / d
  const cos2 = ang === 30 ? Frac.of(3, 4) : ang === 45 ? Frac.of(1, 2) : Frac.of(1, 4);
  const thetaRate = cos2.mul(v).div(dd);
  const sec2Tex = ang === 30 ? r`\frac{4}{3}` : ang === 45 ? r`2` : r`4`;
  const tanTex = ang === 30 ? r`\frac{\sqrt{3}}{3}` : ang === 45 ? r`1` : r`\sqrt{3}`;
  void tanTex;
  return {
    variant: 'angulo',
    statement: r`Un cohete de práctica se eleva verticalmente a $${v}$ m/s. Un observador está en el suelo a $${dd}$ m de la base del recorrido. ¿A qué razón cambia el ángulo de elevación en el instante en que mide $${ang}^\circ$? Escribe el resultado en radianes por segundo, como entero o como fracción simplificada.`,
    figure: anguloFigure(dd, dd * Math.tan((ang * Math.PI) / 180), true),
    answer: ans.frac(thetaRate, 1, { unit: 'rad/s' }),
    oracle: { kind: 'value', expr: `${v}*cos(${ang}*pi/180)^2/${dd}` },
    seconds: 170,
    hints: [r`Usa $\tan\theta = \frac{y}{${dd}}$ y deriva respecto a $t$. No necesitas $y$: basta $\sec^{2}\theta$ en el ángulo dado.`, r`Con $${ang}^\circ$: $\sec^{2}\theta = ${sec2Tex}$ (porque $\cos^{2}${ang}^\circ = ${fmt.num(cos2)}$).`],
    solution: [
      step(r`Dibuja el triángulo y nombra: $y$ es la altura (cambia con $t$), $${dd}$ m es la distancia horizontal (constante) y $\theta$ el ángulo de elevación. Dato: $\frac{dy}{dt} = ${v}$ m/s.`, undefined, undefined, anguloFigure(dd, dd * Math.tan((ang * Math.PI) / 180), true)),
      step(r`Relaciona el ángulo con las medidas mediante la tangente.`, r`\tan\theta = \frac{y}{${dd}}`),
      step(r`Deriva respecto a $t$ (regla de la cadena) y despeja $\frac{d\theta}{dt}$.`, r`\sec^{2}\theta\,\frac{d\theta}{dt} = \frac{1}{${dd}}\,\frac{dy}{dt} \;\Longrightarrow\; \frac{d\theta}{dt} = \frac{\cos^{2}\theta}{${dd}}\,\frac{dy}{dt}`),
      step(r`Calcula $\cos^{2}\theta$ para $\theta = ${ang}^\circ$ con los valores exactos de la trigonometría.`, r`\cos^{2}${ang}^\circ = ${fmt.num(cos2)}`, {
        prompt: r`¿Cuánto vale $\cos^{2}${ang}^\circ$?`,
        answer: ans.frac(cos2),
      }),
      step(r`Sustituye.`, r`\frac{d\theta}{dt} = \frac{${fmt.num(cos2)}}{${dd}}\,(${v}) = ${fmt.num(thetaRate)}`),
      step(r`El ángulo aumenta a razón de $${fmt.num(thetaRate)}$ rad/s.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-derivada/razones-relacionadas-triangulos',

  lesson: {
    intro: r`Muchos problemas de razones relacionadas esconden un **triángulo**. Si es rectángulo, el teorema de Pitágoras liga sus lados ($x^{2} + y^{2} = z^{2}$); si hay dos triángulos con la misma forma, la semejanza da una proporción; y si interviene un ángulo, la tangente lo une con los lados. Derivando esa ecuación respecto a $t$ descubres qué tan rápido cambia una medida a partir de cómo cambian las otras.`,

    visual: {
      text: r`En la primera figura, la escalera \azul{azul} tiene largo fijo. Su base está a \naranja{$x$} de la pared y la punta a \verde{$y$} del suelo; los tres lados forman un triángulo rectángulo: $\naranja{x}^{2} + \verde{y}^{2} = \azul{L}^{2}$. Si la base se aleja, $\naranja{x}$ crece y $\verde{y}$ disminuye. En la segunda, el rayo \naranja{naranja} de la lámpara pasa por la cabeza de la persona y forma dos triángulos semejantes: el grande (poste y suelo) y el pequeño (persona y \azul{sombra}). En la tercera, el ángulo \rojo{$\theta$} de elevación se mide con $\tan\rojo{\theta} = \frac{\verde{y}}{\naranja{d}}$.`,
      figures: [
        { figure: escaleraFigure(3, 4, 5, false, false), caption: r`Escalera de $5$ m: \naranja{$x$} y \verde{$y$} cambian, pero $x^{2} + y^{2} = 25$ siempre.` },
        { figure: sombraFigure(6, 1.5, 6), caption: r`Triángulos semejantes: $\frac{\text{poste}}{\text{poste a la punta}} = \frac{\text{persona}}{\azul{\text{sombra}}}$.` },
        { figure: anguloFigure(30, 40, true), caption: r`$\tan\rojo{\theta} = \frac{\verde{y}}{\naranja{d}}$, con $\naranja{d}$ constante y $\verde{y}$ que cambia con $t$.` },
      ],
    },

    auditory: {
      script:
        'Imagina una escalera apoyada en una pared. Si alguien empuja la base y la aleja de la pared, la punta de arriba empieza a resbalar hacia abajo. La escalera no cambia de largo, así que las distancias de la base y de la punta están ligadas por el teorema de Pitágoras: equis al cuadrado más ye al cuadrado es igual al largo al cuadrado. ' +
        'Para saber qué tan rápido baja la punta, derivas esa ecuación con respecto al tiempo. Sale: equis por la rapidez de equis, más ye por la rapidez de ye, igual a cero. Por eso, cuando la base ya está lejos y la punta cerca del suelo, la punta baja muy rápido. ' +
        'Con una sombra, el truco es distinto: dibujas dos triángulos semejantes y escribes una proporción. Con un ángulo, usas la tangente. ' +
        'En los tres casos el orden es el mismo: dibuja, escribe la ecuación, deriva con respecto al tiempo, y solo al final sustituye los números.',
      mnemonic: 'Dibujo, ecuación, derivo, y al final sustituyo.',
      selfTalk: 'Explica en voz alta por qué, cuando una escalera resbala, la punta baja cada vez más rápido aunque la base se aleje siempre a la misma rapidez.',
    },

    reading: {
      text: r`**Definición.** Un problema de razones relacionadas con **triángulos** liga las medidas de un triángulo que cambia con el tiempo. Según los datos se usa una de estas ecuaciones:

- **Pitágoras** (triángulo rectángulo con lados $x$, $y$ e hipotenusa $z$): $x^{2} + y^{2} = z^{2}$.
- **Semejanza** (dos triángulos con la misma forma): las razones entre lados correspondientes son iguales.
- **Trigonometría** (hay un ángulo $\theta$): $\tan\theta = \frac{\text{opuesto}}{\text{adyacente}}$, y $\frac{d}{dt}\tan\theta = \sec^{2}\theta\,\frac{d\theta}{dt}$.

**Procedimiento.**

1. Dibuja el triángulo, nombra las variables y anota los datos y lo que se pide, con sus unidades.
2. Escribe la ecuación que relaciona las variables **antes** de sustituir valores.
3. Deriva respecto a $t$ con la regla de la cadena. Las medidas fijas (como el largo de la escalera) son constantes y su derivada es cero.
4. Calcula, con la ecuación original, el valor de la variable que falta en ese instante.
5. Sustituye todos los valores y despeja la razón pedida.
6. Responde con unidades y signo: negativo si la cantidad disminuye.

**Notas.**

- Por Pitágoras, si el denominador $y$ de $\frac{dy}{dt} = -\frac{x}{y}\frac{dx}{dt}$ tiende a $0$, la rapidez de $y$ crece sin límite.
- Los ángulos se miden en **radianes**: $\frac{d\theta}{dt}$ está en rad/s.
- Con $\theta = 30^\circ, 45^\circ, 60^\circ$ puedes obtener $\sec^{2}\theta$ exacta: $\frac{4}{3}$, $2$ y $4$.`,
      terms: [
        { term: 'Teorema de Pitágoras', def: r`En un triángulo rectángulo, la suma de los cuadrados de los catetos es el cuadrado de la hipotenusa.` },
        { term: 'Triángulos semejantes', def: r`Triángulos con los mismos ángulos; sus lados correspondientes son proporcionales.` },
        { term: 'Ángulo de elevación', def: r`Ángulo que forma la línea de visión hacia un objeto con la horizontal.` },
      ],
    },

    kinesthetic: {
      activity: r`Una escalera de $5$ m se apoya en una pared. Mueve el deslizador $b$ (la distancia de la base a la pared) de $1$ a $4.8$ y observa en la lectura cuántas veces más rápido baja la punta de lo que se aleja la base: ese cociente es $\frac{b}{y}$. 1) **Predice**: ¿dónde la punta baja más despacio que la base: cerca de la pared o lejos? 2) Encuentra el valor de $b$ en que ambas van igual de rápido (lectura aproximadamente igual a $1$). 3) Acércate a $b = 4.8$: ¿qué le pasa a la punta?`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 1, max: 4.8, step: 0.1, value: 3 }],
        graph: graph({
          x: [-1, 6],
          y: [-1, 6],
          axes: false,
          grid: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [0, 5.5], color: 'gris' },
            { from: [0, 0], to: [5.5, 0], color: 'gris' },
            { from: ['b', 0], to: [0, 'sqrt(25 - b^2)'], color: 'azul' },
            { from: [0, 0], to: ['b', 0], color: 'naranja' },
            { from: [0, 0], to: [0, 'sqrt(25 - b^2)'], color: 'verde' },
          ],
          points: [
            { x: 'b', y: 0, color: 'naranja' },
            { x: 0, y: 'sqrt(25 - b^2)', color: 'verde' },
          ],
          alt: `Escalera azul de cinco metros entre el suelo y la pared. El deslizador b mueve la base naranja; la altura verde de la punta es la raíz de veinticinco menos b al cuadrado.`,
        }),
        readouts: [
          { label: r`Altura de la punta $y = \sqrt{25 - b^2}$`, expr: 'sqrt(25 - b^2)', decimals: 2 },
          { label: r`Rapidez de la punta ÷ rapidez de la base $= \frac{b}{y}$`, expr: 'b/sqrt(25 - b^2)', decimals: 2 },
        ],
        prompt: r`Cuando la base se aleja a rapidez constante, la punta (\verde{verde}) baja con rapidez $\frac{b}{y}$ veces esa: cada vez más rápido al acercarse al suelo.`,
      },
    },

    formulas: [
      r`x^{2} + y^{2} = z^{2} \;\Rightarrow\; x\,\frac{dx}{dt} + y\,\frac{dy}{dt} = z\,\frac{dz}{dt}`,
      r`\frac{a}{b} = \frac{c}{d} \;\text{(triángulos semejantes)}`,
      r`\tan\theta = \frac{y}{x} \;\Rightarrow\; \sec^{2}\theta\,\frac{d\theta}{dt} = \frac{d}{dt}\!\left(\frac{y}{x}\right)`,
    ],

    mistakes: [
      {
        wrong: r`Con $x = 3$, $y = 4$ se escribe $3^{2} + 4^{2} = 25$ y se deriva respecto a $t$: queda $0 = 0$.`,
        right: r`$x^{2} + y^{2} = 25 \;\Rightarrow\; 2x\,\frac{dx}{dt} + 2y\,\frac{dy}{dt} = 0$, y **después** se sustituye $x = 3$, $y = 4$.`,
        why: r`Si sustituyes antes de derivar, $x$ y $y$ dejan de variar y pierdes las razones. Deriva con $x$ y $y$ como variables y sustituye al final.`,
      },
      {
        wrong: r`$\tan\theta = \frac{y}{d} \;\Rightarrow\; \frac{d\theta}{dt} = \frac{1}{d}\,\frac{dy}{dt}$`,
        right: r`$\sec^{2}\theta\,\frac{d\theta}{dt} = \frac{1}{d}\,\frac{dy}{dt}$`,
        why: r`La derivada de $\tan\theta$ respecto a $t$ es $\sec^{2}\theta\,\frac{d\theta}{dt}$, no $\frac{d\theta}{dt}$. Falta el factor $\sec^{2}\theta$.`,
      },
      {
        wrong: r`La persona camina a $v$ y la punta de su sombra «también» a $v$.`,
        right: r`La punta se mueve a $\frac{dp}{dt} = \frac{dx}{dt} + \frac{ds}{dt} > v$.`,
        why: r`La punta de la sombra está a $p = x + s$ del poste: se mueve con la persona **y** además la sombra crece. Por eso va más rápido que la persona.`,
      },
    ],

    realWorld: r`Los topógrafos y los cineastas usan estas relaciones: una cámara que sigue un cohete debe girar a la rapidez angular que dicta $\frac{d\theta}{dt}$, y la sombra de una grúa o de una persona bajo un farol se calcula con triángulos semejantes.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'distancia-moviles':
        return distanciaMoviles(rng, level);
      case 'sombra':
        return sombra(rng, level);
      case 'angulo':
        return angulo(rng, level);
      default:
        return escalera(rng, level);
    }
  },
});
