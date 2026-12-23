/**
 * Coordenadas polares: ubicar puntos y convertir entre polares y rectangulares.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, isPerfectSquare, trigExact } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  SPECIAL_DEGS,
  absRad,
  angEx,
  angTex,
  cosSin,
  norm360,
  normPm180,
  parRad,
  polarGrid,
  quadrant,
  rad,
  radAns,
  radExpr,
  radTex,
  radVal,
  refAngle,
  scaleRad,
  type Rad,
} from './_polares-parametricas-a';

const VARIANTS = ['polar-a-rectangular', 'rectangular-a-polar', 'desde-grafica', 'par-equivalente'] as const;
type Variant = (typeof VARIANTS)[number];

/** Cuadrado de un valor c·√s en LaTeX, con paréntesis cuando hace falta (`\left(3\sqrt{3}\right)^{2}`). */
const sqTex = (v: Rad): string => (v.s === 1 && v.c.isInt() && v.c.sign() >= 0 ? `${radTex(v)}^{2}` : r`\left(${radTex(v)}\right)^{2}`);

/** Argumento de una función trigonométrica: entre paréntesis si es negativo. */
const argTex = (deg: number): string => (deg < 0 ? r`\left(${angTex(deg)}\right)` : angTex(deg));

const QUAD = ['', 'primer', 'segundo', 'tercer', 'cuarto'];
const QUAD_ROMAN = ['', 'I', 'II', 'III', 'IV'];

/* -------------------------------------------------------------------------- */
/*  Variante 1: de polares a rectangulares                                     */
/* -------------------------------------------------------------------------- */

function polarARectangular(rng: Rng, level: Level): Problem {
  let deg = 60;
  let shown = 60;
  let rho = 4;
  if (level === 1) {
    deg = rng.pick([0, 30, 45, 60, 90, 180, 270]);
    shown = deg;
  } else if (level === 2) {
    deg = rng.pick(SPECIAL_DEGS);
    shown = deg;
  } else {
    deg = rng.pick(SPECIAL_DEGS.filter((d) => d % 90 !== 0));
    shown = deg;
  }
  const family30 = deg % 30 === 0 && deg % 90 !== 0;
  rho = family30 && level < 3 ? 2 * rng.int(1, 4) : rng.int(2, 7);
  let mode: 'normal' | 'neg-r' | 'neg-angle' | 'big-angle' = 'normal';
  if (level === 3) {
    mode = rng.pick(['neg-r', 'neg-angle', 'big-angle'] as const);
    if (mode === 'neg-r') rho = -rho;
    else if (mode === 'neg-angle') shown = deg - 360;
    else shown = deg + 360;
  }

  const cs = cosSin(deg);
  const x: Rad = scaleRad(cs.cos, rho);
  const y: Rad = scaleRad(cs.sin, rho);
  const angShown = angTex(shown);
  const argShown = argTex(shown);
  const P = `(${rho}, ${angShown})`;

  const notes: string[] = [];
  if (mode === 'neg-angle')
    notes.push(r`Un ángulo negativo se mide en sentido horario: $${angShown}$ da el mismo rayo que $${angTex(deg)}$, así que tiene el mismo coseno y el mismo seno.`);
  if (mode === 'big-angle')
    notes.push(r`Como $${angShown}$ es mayor que $2\pi$, da una vuelta completa y termina en el mismo rayo que $${angTex(deg)}$: tiene el mismo coseno y el mismo seno.`);

  return {
    variant: 'polar-a-rectangular',
    statement: r`Convierte el punto en coordenadas polares $${P}$ a coordenadas rectangulares $(x, y)$. Escribe las coordenadas exactas.`,
    answer: ans.tuple([radExpr(x), radExpr(y)]),
    answerLatex: `(${radTex(x)}, ${radTex(y)})`,
    seconds: level === 3 ? 100 : 70,
    hints: [
      r`Usa $x = r\cos\theta$ y $y = r\sen\theta$.`,
      r`Primero busca en el círculo unitario el valor exacto de $\cos\theta$ y de $\sen\theta$; después multiplica cada uno por $r$.`,
    ],
    solution: [
      step(
        r`Escribe las fórmulas de conversión con $r = ${rho}$ y $\theta = ${angShown}$.${rho < 0 ? r` Como $r$ es negativo, el punto queda del lado opuesto al rayo de $\theta$; las fórmulas lo toman en cuenta solas.` : ''}`,
        r`x = ${fmt.paren(rho)}\cos ${argShown}, \qquad y = ${fmt.paren(rho)}\sen ${argShown}`,
      ),
      step(
        `${notes.length ? `${notes[0]} ` : ''}Busca el coseno y el seno exactos del ángulo en el círculo unitario.`,
        r`\cos ${argShown} = ${radTex(cs.cos)}, \qquad \sen ${argShown} = ${radTex(cs.sin)}`,
        { prompt: r`¿Cuánto vale $\cos ${argShown}$?`, answer: radAns(cs.cos) },
      ),
      step(
        r`Multiplica $r$ por el coseno para obtener $x$.`,
        r`x = ${fmt.paren(rho)}\cdot ${parRad(cs.cos)} = ${radTex(x)}`,
        { prompt: r`¿Cuánto vale $x$?`, answer: radAns(x) },
      ),
      step(
        r`Multiplica $r$ por el seno para obtener $y$ y escribe el punto.`,
        r`y = ${fmt.paren(rho)}\cdot ${parRad(cs.sin)} = ${radTex(y)} \quad\Rightarrow\quad (x, y) = \left(${radTex(x)}, ${radTex(y)}\right)`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: de rectangulares a polares                                     */
/* -------------------------------------------------------------------------- */

function rectangularAPolar(rng: Rng, level: Level): Problem {
  type Fam = 'axis' | 'diag' | 'tri';
  const fam: Fam =
    level === 1
      ? rng.pick(['axis', 'diag', 'diag'] as const)
      : level === 2
        ? rng.pick(['diag', 'tri', 'tri', 'axis'] as const)
        : rng.pick(['diag', 'tri'] as const);
  const pm = level === 3; // rango (−π, π]

  let deg = 45;
  let x: Rad = rad(1);
  let y: Rad = rad(1);
  let r2 = 2;
  if (fam === 'axis') {
    deg = rng.pick([0, 90, 180, 270]);
    const a = rng.int(2, 8);
    const cs = cosSin(deg);
    x = scaleRad(cs.cos, a);
    y = scaleRad(cs.sin, a);
    r2 = a * a;
  } else if (fam === 'diag') {
    deg = level === 1 ? 45 : rng.pick([45, 135, 225, 315]);
    const k = rng.int(2, 6);
    const cs = cosSin(deg);
    x = rad(cs.cos.c.sign() * k);
    y = rad(cs.sin.c.sign() * k);
    r2 = 2 * k * k;
  } else {
    deg = rng.pick([30, 60, 120, 150, 210, 240, 300, 330]);
    const m = rng.int(1, 5);
    const cs = cosSin(deg);
    x = scaleRad(cs.cos, 2 * m);
    y = scaleRad(cs.sin, 2 * m);
    r2 = 4 * m * m;
  }
  const thetaDeg = pm ? normPm180(deg) : norm360(deg);
  const rootInt = isPerfectSquare(r2);
  const rTex = fmt.sqrt(r2);
  const rAns = rootInt ? ans.num(Math.sqrt(r2)) : ans.exact(ex.sqrt(r2));
  const rangeTex = pm ? r`-\pi < \theta \le \pi` : r`0 \le \theta < 2\pi`;
  const rv = Math.sqrt(r2);
  const W = Math.ceil(rv) + 1;
  const fig = graph({
    x: [-W, W],
    y: [-W, W],
    equalAspect: true,
    segments: [{ from: [0, 0], to: [radVal(x), radVal(y)], color: 'rojo' }],
    points: [{ x: radVal(x), y: radVal(y), color: 'rojo', label: 'P' }],
    alt: 'Plano cartesiano con un punto rojo P unido al origen por un segmento rojo.',
  });

  const q = quadrant(deg);
  const steps = [
    step(
      r`La distancia al origen es $r = \sqrt{x^2 + y^2}$ (siempre positiva).`,
      r`r = \sqrt{${sqTex(x)} + ${sqTex(y)}} = \sqrt{${r2}} = ${rTex}`,
      { prompt: r`¿Cuánto vale $r$?`, answer: rAns },
      fig,
    ),
  ];
  if (q === 0) {
    const where = deg === 0 ? 'positivo del eje $x$' : deg === 90 ? 'positivo del eje $y$' : deg === 180 ? 'negativo del eje $x$' : 'negativo del eje $y$';
    steps.push(
      step(
        r`El punto está sobre el semieje ${where}: ahí no hace falta la tangente, el ángulo se lee directamente.`,
        r`\theta = ${angTex(thetaDeg)}`,
        { prompt: r`¿Cuánto vale $\theta$?`, answer: ans.exact(angEx(thetaDeg)) },
      ),
    );
  } else {
    const ref = refAngle(deg);
    const refT = angTex(ref);
    const tanTex = trigExact('tan', ref, 180).latex;
    const ay = radTex(absRad(y));
    const ax = radTex(absRad(x));
    const ratio = ax === '1' ? ay : r`\frac{${ay}}{${ax}}`;
    steps.push(
      step(
        r`Calcula el ángulo de referencia $\alpha$ (el ángulo agudo que el rayo forma con el eje $x$) con $\tan\alpha = \frac{|y|}{|x|}$. Usamos valores absolutos para no perder el cuadrante todavía.`,
        r`\tan\alpha = ${ratio === tanTex ? tanTex : `${ratio} = ${tanTex}`} \quad\Rightarrow\quad \alpha = ${refT}`,
        { prompt: r`¿Cuánto vale el ángulo de referencia $\alpha$?`, answer: ans.exact(angEx(ref)) },
      ),
    );
    let formula: string;
    if (q === 1) formula = r`\theta = \alpha = ${refT}`;
    else if (q === 2) formula = r`\theta = \pi - \alpha = \pi - ${refT} = ${angTex(thetaDeg)}`;
    else if (q === 3) formula = pm ? r`\theta = -\pi + \alpha = -\pi + ${refT} = ${angTex(thetaDeg)}` : r`\theta = \pi + \alpha = \pi + ${refT} = ${angTex(thetaDeg)}`;
    else formula = pm ? r`\theta = -\alpha = ${angTex(thetaDeg)}` : r`\theta = 2\pi - \alpha = 2\pi - ${refT} = ${angTex(thetaDeg)}`;
    steps.push(
      step(
        r`Como $x$ es ${x.c.sign() > 0 ? 'positiva' : 'negativa'} e $y$ es ${y.c.sign() > 0 ? 'positiva' : 'negativa'}, el punto está en el ${QUAD[q]} cuadrante (${QUAD_ROMAN[q]}). Ajusta $\alpha$ para llegar a ese cuadrante${pm ? ' y deja el ángulo entre $-\\pi$ y $\\pi$' : ''}.`,
        formula,
        { prompt: r`¿Cuánto vale $\theta$?`, answer: ans.exact(angEx(thetaDeg)) },
      ),
    );
  }
  steps.push(step(r`Las coordenadas polares son $(r, \theta) = \left(${rTex}, ${angTex(thetaDeg)}\right)$.`));

  return {
    variant: 'rectangular-a-polar',
    statement: r`Escribe el punto $(${radTex(x)}, ${radTex(y)})$ en coordenadas polares $(r, \theta)$ con $r > 0$ y $${rangeTex}$. Da valores exactos.`,
    answer: ans.multi([
      [r`$r =$`, rAns],
      [r`$\theta =$`, ans.exact(angEx(thetaDeg))],
    ]),
    answerLatex: `r = ${rTex}, \\quad \\theta = ${angTex(thetaDeg)}`,
    seconds: 100,
    hints: [
      r`El radio sale de $r = \sqrt{x^2 + y^2}$. Para el ángulo, ubica primero el cuadrante del punto.`,
      r`$\tan\alpha = \frac{|y|}{|x|}$ te da el ángulo agudo con el eje $x$; después ajústalo según el cuadrante.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: leer las coordenadas polares en una cuadrícula polar           */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const stepDeg = level === 1 ? 45 : rng.pick([30, 45]);
  const rho = level === 1 ? rng.int(2, 4) : rng.int(2, 5);
  const deg = stepDeg * rng.int(0, 360 / stepDeg - 1);
  const R = 5;
  const a = (deg * Math.PI) / 180;
  const px = Math.round(rho * Math.cos(a) * 10000) / 10000;
  const py = Math.round(rho * Math.sin(a) * 10000) / 10000;
  const grid = polarGrid(R, stepDeg);
  const negative = level === 3;
  const thetaDeg = negative ? norm360(deg + 180) : deg;
  const rVal = negative ? -rho : rho;
  const fig = graph({
    x: [-6.6, 6.6],
    y: [-6.6, 6.6],
    equalAspect: true,
    ...grid,
    points: [{ x: px, y: py, color: 'rojo', label: 'P' }],
    alt: `Cuadrícula polar con circunferencias de radios uno a cinco y rayos cada ${stepDeg} grados rotulados con su ángulo. Un punto rojo P está marcado en una intersección.`,
  });

  const steps = [
    step(
      r`Cuenta sobre qué circunferencia está $P$: el radio de esa circunferencia es la distancia al origen.`,
      r`|r| = ${rho}`,
      { prompt: r`¿A qué distancia del origen está $P$?`, answer: ans.num(rho) },
    ),
    step(
      r`Mira el rayo que pasa por $P$ y lee su rótulo: es el ángulo que va del semieje positivo de las $x$ hasta el punto, en sentido antihorario.`,
      r`\theta_0 = ${angTex(deg)}`,
      negative ? undefined : { prompt: r`¿Qué ángulo tiene el rayo que pasa por $P$?`, answer: ans.exact(angEx(deg)) },
    ),
  ];
  if (negative) {
    steps.push(
      step(
        r`Piden $r < 0$. Con $r$ negativo hay que mirar hacia el lado contrario, así que el ángulo se desplaza $\pi$ (media vuelta) para llegar al mismo punto. Si te pasas de $2\pi$, resta una vuelta completa.`,
        r`(r, \theta) = \left(${-rho}, ${angTex(deg)} + \pi\right) = \left(${-rho}, ${angTex(thetaDeg)}\right)`,
        { prompt: r`¿Qué ángulo $\theta$, con $0 \le \theta < 2\pi$, corresponde a $r = ${-rho}$?`, answer: ans.exact(angEx(thetaDeg)) },
      ),
    );
  } else {
    steps.push(step(r`Las coordenadas polares son $(r, \theta) = \left(${rho}, ${angTex(deg)}\right)$.`));
  }

  return {
    variant: 'desde-grafica',
    statement: negative
      ? r`La figura es una cuadrícula polar: las circunferencias tienen radios $1, 2, 3, 4$ y $5$, y cada rayo está rotulado con su ángulo. Escribe las coordenadas polares $(r, \theta)$ del punto $P$ con $r < 0$ y $0 \le \theta < 2\pi$.`
      : r`La figura es una cuadrícula polar: las circunferencias tienen radios $1, 2, 3, 4$ y $5$, y cada rayo está rotulado con su ángulo. Escribe las coordenadas polares $(r, \theta)$ del punto $P$ con $r > 0$ y $0 \le \theta < 2\pi$.`,
    figure: fig,
    answer: ans.multi([
      [r`$r =$`, ans.num(rVal)],
      [r`$\theta =$`, ans.exact(angEx(thetaDeg))],
    ]),
    answerLatex: `r = ${rVal}, \\quad \\theta = ${angTex(thetaDeg)}`,
    seconds: 60,
    hints: negative
      ? [
          r`Primero lee las coordenadas con $r > 0$ (distancia y rayo del punto).`,
          r`Para cambiar el signo de $r$ sin mover el punto, suma o resta $\pi$ al ángulo.`,
        ]
      : [
          r`La distancia es el radio de la circunferencia que pasa por $P$.`,
          r`El ángulo es el rótulo del rayo que pasa por $P$; si el punto no está justo sobre un rótulo, mira qué rayo punteado cruza.`,
        ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: otras coordenadas del mismo punto                              */
/* -------------------------------------------------------------------------- */

function parEquivalente(rng: Rng, level: Level): Problem {
  const rho = rng.int(2, 8);
  let baseDeg = 30;
  let shownDeg = 30;
  let negGiven = false;
  if (level === 1) {
    baseDeg = rng.pick([30, 45, 60, 90, 120, 135, 150]);
    shownDeg = baseDeg;
  } else if (level === 2) {
    baseDeg = rng.pick(SPECIAL_DEGS.filter((d) => d !== 0));
    shownDeg = baseDeg;
    negGiven = rng.bool();
  } else {
    baseDeg = rng.pick(SPECIAL_DEGS.filter((d) => d !== 0));
    shownDeg = rng.bool() ? baseDeg - 360 : baseDeg + 360;
    negGiven = rng.bool();
  }
  const rGiven = negGiven ? -rho : rho;
  const rTarget = -rGiven;
  const targetDeg = norm360(baseDeg + 180);
  const P = `(${rGiven}, ${angTex(shownDeg)})`;
  const outside = shownDeg < 0 || shownDeg >= 360;

  const steps = [
    step(
      r`Cambiar el signo de $r$ equivale a mirar hacia el lado opuesto, así que para no mover el punto hay que girar media vuelta: el mismo punto es $(-r, \theta \pm \pi)$.`,
      r`(${rGiven}, \theta) = (${rTarget}, \theta \pm \pi)`,
    ),
  ];
  if (outside) {
    steps.push(
      step(
        r`Primero lleva el ángulo dado a uno equivalente entre $0$ y $2\pi$ (suma o resta $2\pi$).`,
        r`${angTex(shownDeg)} \;\rightarrow\; ${angTex(baseDeg)}`,
        { prompt: r`¿Qué ángulo entre $0$ y $2\pi$ equivale a $${angTex(shownDeg)}$?`, answer: ans.exact(angEx(baseDeg)) },
      ),
    );
  }
  steps.push(
    step(
      baseDeg < 180
        ? r`Suma $\pi$ al ángulo${outside ? ' equivalente' : ''}; el resultado queda entre $0$ y $2\pi$.`
        : r`Resta $\pi$ al ángulo${outside ? ' equivalente' : ''} (si sumaras $\pi$ te pasarías de $2\pi$).`,
      baseDeg < 180 ? r`${angTex(baseDeg)} + \pi = ${angTex(targetDeg)}` : r`${angTex(baseDeg)} - \pi = ${angTex(targetDeg)}`,
      { prompt: r`¿Cuánto vale el nuevo ángulo $\theta$?`, answer: ans.exact(angEx(targetDeg)) },
    ),
    step(r`Las otras coordenadas son $(r, \theta) = \left(${rTarget}, ${angTex(targetDeg)}\right)$.`),
  );

  return {
    variant: 'par-equivalente',
    statement: r`El punto con coordenadas polares $${P}$ también se puede escribir con $r ${rTarget < 0 ? '<' : '>'} 0$. Escribe esas otras coordenadas $(r, \theta)$ con $0 \le \theta < 2\pi$.`,
    answer: ans.tuple([String(rTarget), angEx(targetDeg)]),
    answerLatex: `\\left(${rTarget}, ${angTex(targetDeg)}\\right)`,
    seconds: 70,
    hints: [
      r`El mismo punto se obtiene con $(-r, \theta + \pi)$ o con $(-r, \theta - \pi)$.`,
      r`Elige la que deje el ángulo entre $0$ y $2\pi$ (sin incluir $2\pi$).`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polares-parametricas/coordenadas-polares',

  lesson: {
    intro: r`En **coordenadas polares** ubicas un punto con dos datos: qué tan lejos está del origen (la distancia $r$) y hacia dónde hay que mirar para verlo (el ángulo $\theta$, medido desde el semieje positivo de las $x$). Es la forma natural de describir lo que gira o se irradia desde un centro, como un radar o una antena. Un mismo punto tiene muchas coordenadas polares, y aprenderás a pasar de ellas a $(x, y)$ y de regreso.`,

    visual: {
      text: r`Mira la primera figura: en lugar de cuadros, la cuadrícula tiene **circunferencias** centradas en el origen (miden la distancia) y **rayos** que salen de él (miden el giro). El punto $P$ se ubica con la distancia \rojo{$r = 3$} y con el ángulo \verde{$\theta = \frac{\pi}{3}$} que forma su rayo con el semieje positivo de las $x$, medido en sentido contrario a las manecillas del reloj. Se escribe $P(\rojo{r}, \verde{\theta})$.

En la segunda figura aparece el triángulo rectángulo que conecta los dos sistemas: la hipotenusa es \rojo{$r$}, el cateto horizontal es \azul{$x$} y el cateto vertical es \naranja{$y$}. De ahí salen las fórmulas

$$\azul{x} = \rojo{r}\cos\verde{\theta}, \qquad \naranja{y} = \rojo{r}\sen\verde{\theta}$$

y, al revés, $\rojo{r} = \sqrt{\azul{x}^2 + \naranja{y}^2}$.`,
      figures: [
        {
          figure: graph({
            x: [-5.8, 5.8],
            y: [-5.8, 5.8],
            equalAspect: true,
            ...polarGrid(4, 30),
            segments: [
              { from: [0, 0], to: [1.5, '3*sqrt(3)/2'], color: 'rojo', label: r`r = 3` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 1.2, from: 0, to: 'pi/3', color: 'verde', label: r`\theta` }],
            points: [{ x: 1.5, y: '3*sqrt(3)/2', color: 'rojo', label: r`P\left(3, \frac{\pi}{3}\right)` }],
            alt: 'Cuadrícula polar con circunferencias de radios uno a cuatro. Un segmento rojo de longitud tres sale del origen hasta el punto P, con un arco verde que mide el ángulo de sesenta grados desde el eje horizontal.',
          }),
          caption: r`$P$ está a \rojo{3 unidades} del origen, sobre el rayo de \verde{$\frac{\pi}{3}$}: $P\left(3, \frac{\pi}{3}\right)$.`,
        },
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 5],
            equalAspect: true,
            polar: [{ r: '4', theta: [0, Math.PI / 2], color: 'gris' }],
            segments: [
              { from: [0, 0], to: ['2*sqrt(3)', 0], color: 'azul', label: r`x` },
              { from: ['2*sqrt(3)', 0], to: ['2*sqrt(3)', 2], color: 'naranja', label: r`y` },
              { from: [0, 0], to: ['2*sqrt(3)', 2], color: 'rojo', label: r`r = 4` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 1.3, from: 0, to: 'pi/6', color: 'verde', label: r`\theta` }],
            points: [{ x: '2*sqrt(3)', y: 2, color: 'rojo' }],
            alt: 'Triángulo rectángulo con un vértice en el origen. La hipotenusa roja mide cuatro y forma un ángulo de treinta grados con el cateto horizontal azul. El cateto vertical es naranja.',
          }),
          caption: r`Con \rojo{$r = 4$} y \verde{$\theta = \frac{\pi}{6}$}: \azul{$x = 4\cos\frac{\pi}{6} = 2\sqrt{3}$} y \naranja{$y = 4\sen\frac{\pi}{6} = 2$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un faro con su haz de luz. Para decir dónde está un barco no necesitas una cuadrícula: basta decir hacia dónde apunta el haz y qué tan lejos está el barco. Eso son las coordenadas polares. ' +
        'Primero das la distancia al centro, que se llama erre, y luego el ángulo, que se llama theta. El ángulo se mide desde el lado derecho del eje horizontal y se gira en sentido contrario a las manecillas del reloj. ' +
        'Para pasar a las coordenadas de siempre, equis es erre por coseno de theta, y ye es erre por seno de theta. ' +
        'Para volver, erre es la raíz cuadrada de equis cuadrada más ye cuadrada, y el ángulo sale de la tangente, ye entre equis, pero cuidando en qué cuadrante cae el punto. ' +
        'Dos rarezas: si erre es negativa, caminas hacia atrás, del lado contrario al ángulo; y un mismo punto tiene muchos nombres, porque una vuelta completa no cambia nada.',
      mnemonic: 'Equis con coseno, ye con seno, y erre multiplica a los dos.',
      selfTalk: 'Explica en voz alta cómo ubicarías un punto con erre igual a tres y theta de sesenta grados, y por qué un erre negativo manda el punto al lado contrario.',
    },

    reading: {
      text: r`**Definición.** En un sistema polar, el origen se llama *polo* y el semieje positivo de las $x$ se llama *eje polar*. Un punto $P$ se describe con un par $(r, \theta)$: $\theta$ es el ángulo que va del eje polar al rayo que contiene a $P$ (positivo en sentido antihorario) y $r$ es la distancia dirigida del polo a $P$ a lo largo de ese rayo.

**De polares a rectangulares.**

$$x = r\cos\theta, \qquad y = r\sen\theta .$$

**De rectangulares a polares** (para $(x, y) \neq (0, 0)$).

1. Calcula $r = \sqrt{x^2 + y^2}$, con $r > 0$.
2. Calcula el ángulo de referencia $\alpha$ con $\tan\alpha = \frac{|y|}{|x|}$ (si $x \neq 0$).
3. Ubica el cuadrante de $(x, y)$: $\theta$ es $\alpha$, $\pi - \alpha$, $\pi + \alpha$ o $2\pi - \alpha$ en los cuadrantes I, II, III y IV. Si el punto está sobre un eje, lee $\theta$ directamente.

**Notas.**

- Las coordenadas polares no son únicas: $(r, \theta)$, $(r, \theta + 2\pi n)$ y $(-r, \theta + \pi + 2\pi n)$, con $n$ entero, representan el mismo punto.
- Si $r < 0$, el punto está en el rayo opuesto al de $\theta$.
- El polo es el punto $(0, \theta)$ para cualquier $\theta$.
- La fórmula $\theta = \arctan\frac{y}{x}$ solo da el ángulo correcto en los cuadrantes I y IV; en los demás hay que sumar $\pi$.`,
      terms: [
        { term: 'Polo', def: r`El origen del sistema polar, el punto $(0, 0)$.` },
        { term: 'Eje polar', def: r`El semieje positivo de las $x$: desde él se mide el ángulo $\theta$.` },
        { term: 'Ángulo de referencia', def: r`El ángulo agudo $\alpha$ que forma el rayo del punto con el eje $x$; se calcula con $\tan\alpha = \frac{|y|}{|x|}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $r$ (la distancia) y $\theta / 15^\circ$ (cada paso gira el punto $15^\circ$) y mira cómo cambian $x$ y $y$. **Predice antes de mover:** si $r = 4$, ¿qué ángulo pondrá el punto justo sobre el eje $y$? Luego comprueba. Después busca tres ajustes: 1) un punto con $x$ negativa y $y$ positiva; 2) un punto con $x = y$; 3) un punto con $y = 0$ y $x < 0$. Anota el ángulo en cada caso y verifica con las lecturas que $x = r\cos\theta$ y $y = r\sen\theta$.`,
      explore: {
        params: [
          { name: 'a', label: r`r`, min: 1, max: 5, step: 0.5, value: 3 },
          { name: 'b', label: r`\theta / 15^\circ`, min: 0, max: 23, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-6.6, 6.6],
          y: [-6.6, 6.6],
          equalAspect: true,
          ...polarGrid(5, 30),
          segments: [
            { from: [0, 0], to: ['a*cos(b*pi/12)', 0], color: 'azul' },
            { from: ['a*cos(b*pi/12)', 0], to: ['a*cos(b*pi/12)', 'a*sin(b*pi/12)'], color: 'naranja' },
            { from: [0, 0], to: ['a*cos(b*pi/12)', 'a*sin(b*pi/12)'], color: 'rojo' },
          ],
          arcs: [{ cx: 0, cy: 0, r: 0.8, from: 0, to: 'b*pi/12', color: 'verde' }],
          points: [{ x: 'a*cos(b*pi/12)', y: 'a*sin(b*pi/12)', color: 'rojo', label: 'P' }],
          alt: 'Cuadrícula polar con un punto rojo P cuya distancia y ángulo cambian con los deslizadores, un segmento rojo hasta el origen y un triángulo con catetos azul (horizontal) y naranja (vertical).',
        }),
        readouts: [
          { label: r`Ángulo $\theta$ en grados`, expr: '15*b', decimals: 0 },
          { label: r`$x = r\cos\theta$`, expr: 'a*cos(b*pi/12)', decimals: 2 },
          { label: r`$y = r\sen\theta$`, expr: 'a*sin(b*pi/12)', decimals: 2 },
        ],
        prompt: r`El segmento \rojo{rojo} mide $r$; el cateto \azul{azul} es $x$ y el \naranja{naranja} es $y$. Recorre todo el deslizador del ángulo y fíjate en los signos de $x$ y $y$ en cada cuadrante.`,
      },
    },

    formulas: [
      r`x = r\cos\theta, \qquad y = r\sen\theta`,
      r`r = \sqrt{x^2 + y^2}`,
      r`\tan\theta = \frac{y}{x} \quad (x \neq 0)`,
      r`(r, \theta) = (r, \theta + 2\pi n) = (-r, \theta + \pi)`,
    ],

    mistakes: [
      {
        wrong: r`Para $(-1, 1)$: $\theta = \arctan\frac{1}{-1} = -\frac{\pi}{4}$`,
        right: r`$\theta = \frac{3\pi}{4}$, porque el punto está en el segundo cuadrante`,
        why: r`La calculadora (o $\arctan$) solo devuelve ángulos de los cuadrantes I y IV. Siempre ubica primero el cuadrante del punto y ajusta con $\pi$.`,
      },
      {
        wrong: r`El punto $\left(-2, \frac{\pi}{3}\right)$ está en el primer cuadrante`,
        right: r`Está en el tercero: $(x, y) = (-1, -\sqrt{3})$`,
        why: r`Un $r$ negativo se mide en el rayo opuesto al de $\theta$. Sustituye en $x = r\cos\theta$, $y = r\sen\theta$ y los signos salen solos.`,
      },
      {
        wrong: r`Escribir $\left(\frac{\pi}{4}, 3\right)$ para el punto a distancia $3$ y ángulo $\frac{\pi}{4}$`,
        right: r`$\left(3, \frac{\pi}{4}\right)$`,
        why: r`En polares el orden es siempre $(r, \theta)$: primero la distancia y luego el ángulo.`,
      },
    ],

    realWorld: r`Un radar, un sonar o la antena de un celular ubican objetos con una distancia y un ángulo; los robots aspiradora y los brazos robóticos también giran y avanzan, justo como pide $(r, \theta)$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'rectangular-a-polar':
        return rectangularAPolar(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'par-equivalente':
        return parEquivalente(rng, level);
      default:
        return polarARectangular(rng, level);
    }
  },
});
