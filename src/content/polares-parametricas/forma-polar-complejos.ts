/**
 * Forma polar de un número complejo: pasar de a + bi a r(cos θ + i sen θ) y al revés,
 * y multiplicar o dividir en forma polar.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, gcd, isPerfectSquare, trigExact } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  SPECIAL_DEGS,
  absRad,
  angEx,
  angTex,
  cisTex,
  complexTex,
  cosSin,
  mulRad,
  norm360,
  normPm180,
  quadrant,
  rad,
  radAns,
  radExpr,
  radTex,
  radVal,
  refAngle,
  scaleRad,
  sqTex,
  type Rad,
} from './_polares-parametricas-a';

const VARIANTS = ['a-polar', 'a-rectangular', 'multiplicar-dividir', 'operar-rectangular'] as const;
type Variant = (typeof VARIANTS)[number];

const QUAD = ['', 'primer', 'segundo', 'tercer', 'cuarto'];
const QUAD_ROMAN = ['', 'I', 'II', 'III', 'IV'];
const isSpecial = (d: number): boolean => SPECIAL_DEGS.includes(norm360(d));

/** Argumento de una función trigonométrica entre paréntesis si es negativo. */
const argTex = (deg: number): string => (deg < 0 ? `\\left(${angTex(deg)}\\right)` : angTex(deg));

/** Plano complejo con el punto z y su vector. */
function argand(re: number, im: number, label = 'z'): ReturnType<typeof graph> {
  const W = Math.ceil(Math.max(Math.abs(re), Math.abs(im))) + 1;
  return graph({
    x: [-W, W],
    y: [-W, W],
    equalAspect: true,
    xLabel: r`\text{Re}`,
    yLabel: r`\text{Im}`,
    segments: [{ from: [0, 0], to: [re, im], color: 'rojo', arrow: true }],
    points: [{ x: re, y: im, color: 'rojo', label }],
    alt: `Plano complejo con un vector rojo desde el origen hasta el punto ${label}.`,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: de a + bi a forma polar                                        */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number][] = [
  [3, 4],
  [4, 3],
  [5, 12],
  [12, 5],
  [8, 15],
  [15, 8],
];

function aPolarPitagorico(rng: Rng): Problem {
  const [p, q] = rng.pick(TRIPLES);
  const a = rng.sign() * p;
  const b = rng.sign() * q;
  const rho = Math.sqrt(p * p + q * q);
  const alpha = Math.atan(q / p);
  const theta = Math.atan2(b, a);
  const quad = a > 0 ? (b > 0 ? 1 : 4) : b > 0 ? 2 : 3;
  const zTex = complexTex(rad(a), rad(b));
  let formula: string;
  if (quad === 1) formula = r`\theta = \alpha \approx ${fmt.dec(theta, 2)}`;
  else if (quad === 2) formula = r`\theta = \pi - \alpha \approx ${fmt.dec(Math.PI, 4)} - ${fmt.dec(alpha, 4)} \approx ${fmt.dec(theta, 2)}`;
  else if (quad === 3) formula = r`\theta = \alpha - \pi \approx ${fmt.dec(alpha, 4)} - ${fmt.dec(Math.PI, 4)} \approx ${fmt.dec(theta, 2)}`;
  else formula = r`\theta = -\alpha \approx ${fmt.dec(theta, 2)}`;

  const decArg = theta < 0 ? r`\left(${fmt.dec(theta, 2)}\right)` : fmt.dec(theta, 2);

  return {
    variant: 'a-polar',
    statement: r`Escribe $z = ${zTex}$ en forma polar $r(\cos\theta + i\,\sen\theta)$, con $r > 0$ y $-\pi < \theta \le \pi$. Deja $r$ exacto y redondea $\theta$ a dos decimales (en radianes).`,
    answer: ans.multi([
      [r`Módulo $r =$`, ans.num(rho)],
      [r`Argumento $\theta \approx$`, ans.rounded(theta, 2)],
    ]),
    answerLatex: r`r = ${rho}, \quad \theta \approx ${fmt.dec(theta, 2)}`,
    oracle: { kind: 'value', expr: `sqrt(${p * p + q * q})`, part: 0 },
    calc: true,
    seconds: 120,
    hints: [
      r`El módulo es $r = \sqrt{a^2 + b^2}$. Para el argumento, calcula primero el ángulo agudo $\alpha = \arctan\frac{|b|}{|a|}$ (calculadora en radianes).`,
      r`Ubica el cuadrante de $z$ y ajusta $\alpha$: $\arctan\frac{b}{a}$ solo da el ángulo correcto en los cuadrantes I y IV.`,
    ],
    solution: [
      step(
        r`El módulo es la distancia de $z$ al origen: $r = \sqrt{a^2 + b^2}$.`,
        r`r = \sqrt{${sqTex(rad(a))} + ${sqTex(rad(b))}} = \sqrt{${p * p + q * q}} = ${rho}`,
        { prompt: r`¿Cuánto vale $r$?`, answer: ans.num(rho) },
        argand(a, b),
      ),
      step(
        r`Calcula el ángulo de referencia $\alpha$ con los valores absolutos (calculadora en modo radianes).`,
        r`\alpha = \arctan\frac{|b|}{|a|} = \arctan\frac{${q}}{${p}} \approx ${fmt.dec(alpha, 4)}`,
        { prompt: r`¿Cuánto vale el ángulo de referencia $\alpha$, redondeado a dos decimales?`, answer: ans.rounded(alpha, 2) },
      ),
      step(
        r`La parte real es ${a > 0 ? 'positiva' : 'negativa'} y la imaginaria es ${b > 0 ? 'positiva' : 'negativa'}: $z$ está en el ${QUAD[quad]} cuadrante (${QUAD_ROMAN[quad]}). Ajusta $\alpha$ para que $\theta$ quede entre $-\pi$ y $\pi$.`,
        formula,
        { prompt: r`¿Cuánto vale $\theta$ redondeado a dos decimales?`, answer: ans.rounded(theta, 2) },
      ),
      step(r`Escribe el resultado.`, r`z \approx ${rho}\left(\cos ${decArg} + i\,\sen ${decArg}\right)`),
    ],
  };
}

function aPolar(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.6)) return aPolarPitagorico(rng);

  type Fam = 'axis' | 'diag' | 'tri';
  const fam: Fam =
    level === 1
      ? rng.pick(['axis', 'diag', 'tri'] as const)
      : level === 2
        ? rng.pick(['axis', 'diag', 'tri', 'tri'] as const)
        : rng.pick(['diag', 'tri'] as const);
  let deg = 45;
  let x: Rad = rad(1);
  let y: Rad = rad(1);
  let r2 = 2;
  if (fam === 'axis') {
    deg = level === 1 ? rng.pick([0, 90]) : rng.pick([0, 90, 180, 270]);
    const a = rng.int(2, 8);
    const cs = cosSin(deg);
    x = scaleRad(cs.cos, a);
    y = scaleRad(cs.sin, a);
    r2 = a * a;
  } else if (fam === 'diag') {
    deg = level === 1 ? 45 : rng.pick([45, 135, 225, 315]);
    const k = rng.int(1, 6);
    const cs = cosSin(deg);
    x = rad(cs.cos.c.sign() * k);
    y = rad(cs.sin.c.sign() * k);
    r2 = 2 * k * k;
  } else {
    deg = level === 1 ? rng.pick([30, 60]) : rng.pick([30, 60, 120, 150, 210, 240, 300, 330]);
    const m = rng.int(1, 5);
    const cs = cosSin(deg);
    x = scaleRad(cs.cos, 2 * m);
    y = scaleRad(cs.sin, 2 * m);
    r2 = 4 * m * m;
  }
  const thetaDeg = normPm180(deg);
  const rTex = fmt.sqrt(r2);
  const rAns = isPerfectSquare(r2) ? ans.num(Math.sqrt(r2)) : ans.exact(ex.sqrt(r2));
  const q = quadrant(deg);
  const zTex = complexTex(x, y);

  const steps: SolutionStep[] = [
    step(
      r`El módulo es la distancia de $z = a + bi$ al origen: $r = \sqrt{a^2 + b^2}$.`,
      r`r = \sqrt{${sqTex(x)} + ${sqTex(y)}} = \sqrt{${r2}} = ${rTex}`,
      { prompt: r`¿Cuánto vale $r$?`, answer: rAns },
      argand(radVal(x), radVal(y)),
    ),
  ];
  if (q === 0) {
    const where = deg === 0 ? 'positivo del eje real' : deg === 90 ? 'positivo del eje imaginario' : deg === 180 ? 'negativo del eje real' : 'negativo del eje imaginario';
    steps.push(
      step(
        r`$z$ está sobre el semieje ${where}: el ángulo se lee directamente.`,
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
        r`Calcula el ángulo de referencia $\alpha$ con $\tan\alpha = \frac{|b|}{|a|}$ (valores absolutos, para ubicar el cuadrante después).`,
        r`\tan\alpha = ${ratio === tanTex ? tanTex : `${ratio} = ${tanTex}`} \quad\Rightarrow\quad \alpha = ${refT}`,
        { prompt: r`¿Cuánto vale el ángulo de referencia $\alpha$?`, answer: ans.exact(angEx(ref)) },
      ),
    );
    let formula: string;
    if (q === 1) formula = r`\theta = \alpha = ${refT}`;
    else if (q === 2) formula = r`\theta = \pi - \alpha = \pi - ${refT} = ${angTex(thetaDeg)}`;
    else if (q === 3) formula = r`\theta = -\pi + \alpha = -\pi + ${refT} = ${angTex(thetaDeg)}`;
    else formula = r`\theta = -\alpha = ${angTex(thetaDeg)}`;
    steps.push(
      step(
        r`La parte real es ${x.c.sign() > 0 ? 'positiva' : 'negativa'} y la imaginaria es ${y.c.sign() > 0 ? 'positiva' : 'negativa'}: $z$ está en el ${QUAD[q]} cuadrante (${QUAD_ROMAN[q]}). Ajusta $\alpha$ para que $\theta$ quede entre $-\pi$ y $\pi$.`,
        formula,
        { prompt: r`¿Cuánto vale $\theta$?`, answer: ans.exact(angEx(thetaDeg)) },
      ),
    );
  }
  steps.push(step(r`Escribe $z$ en forma polar.`, r`z = ${cisTex(rTex, argTex(thetaDeg))}`));

  return {
    variant: 'a-polar',
    statement: r`Escribe $z = ${zTex}$ en forma polar $r(\cos\theta + i\,\sen\theta)$, con $r > 0$ y $-\pi < \theta \le \pi$. Da valores exactos.`,
    answer: ans.multi([
      [r`Módulo $r =$`, rAns],
      [r`Argumento $\theta =$`, ans.exact(angEx(thetaDeg))],
    ]),
    answerLatex: r`r = ${rTex}, \quad \theta = ${angTex(thetaDeg)}`,
    oracle: { kind: 'value', expr: `sqrt(${r2})`, part: 0 },
    seconds: 90,
    hints: [
      r`El módulo es $r = \sqrt{a^2 + b^2}$. Para el argumento, ubica primero en qué cuadrante está $z$.`,
      r`$\tan\alpha = \frac{|b|}{|a|}$ da el ángulo agudo $\alpha$; después ajústalo según el cuadrante.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: de forma polar a a + bi                                        */
/* -------------------------------------------------------------------------- */

function aRectangular(rng: Rng, level: Level): Problem {
  let deg = 60;
  let shown = 60;
  let rho: Rad = rad(2);
  if (level === 1) {
    deg = rng.pick([0, 30, 45, 60, 90]);
    shown = deg;
    rho = rad(deg % 90 !== 0 && deg !== 45 ? 2 * rng.int(1, 4) : rng.int(2, 6));
  } else if (level === 2) {
    deg = rng.pick(SPECIAL_DEGS);
    shown = deg;
    rho = rad(deg % 30 === 0 && deg % 90 !== 0 ? 2 * rng.int(1, 4) : rng.int(2, 6));
  } else {
    deg = rng.pick(SPECIAL_DEGS.filter((d) => d % 90 !== 0));
    shown = rng.bool() ? deg - 360 : deg;
    // Módulo con radical: el producto con el seno o el coseno vuelve a quedar sin radical cuando se puede.
    rho = deg % 45 === 0 ? rad(rng.int(1, 4), 2) : rad(rng.int(1, 4), 3);
  }
  const cs = cosSin(deg);
  const re = mulRad(rho, cs.cos);
  const im = mulRad(rho, cs.sin);
  const angShown = angTex(shown);
  const argShown = argTex(shown);
  const rhoTex = radTex(rho);
  const zPolar = cisTex(rhoTex, argShown);

  return {
    variant: 'a-rectangular',
    statement: r`Escribe $z = ${zPolar}$ en forma rectangular $a + bi$. Da valores exactos.`,
    answer: ans.complex(radExpr(re), radExpr(im)),
    answerLatex: complexTex(re, im),
    seconds: 80,
    hints: [
      r`Busca en el círculo unitario el valor exacto de $\cos\theta$ y de $\sen\theta$.`,
      r`La parte real es $a = r\cos\theta$ y la parte imaginaria es $b = r\sen\theta$.`,
    ],
    solution: [
      step(
        r`Calcula $\cos\theta$ y $\sen\theta$ con valores exactos.${shown !== deg ? r` Un ángulo negativo gira en sentido horario: $${angShown}$ tiene el mismo seno y coseno que $${angTex(deg)}$.` : ''}`,
        r`\cos ${argShown} = ${radTex(cs.cos)}, \qquad \sen ${argShown} = ${radTex(cs.sin)}`,
        { prompt: r`¿Cuánto vale $\cos ${argShown}$?`, answer: radAns(cs.cos) },
      ),
      step(
        r`La parte real es $a = r\cos\theta$.`,
        r`a = ${rhoTex}\cdot ${cs.cos.c.sign() < 0 ? `\\left(${radTex(cs.cos)}\\right)` : radTex(cs.cos)} = ${radTex(re)}`,
        { prompt: r`¿Cuánto vale $a$?`, answer: radAns(re) },
      ),
      step(
        r`La parte imaginaria es $b = r\sen\theta$. Escribe $z = a + bi$.`,
        r`b = ${rhoTex}\cdot ${cs.sin.c.sign() < 0 ? `\\left(${radTex(cs.sin)}\\right)` : radTex(cs.sin)} = ${radTex(im)} \quad\Rightarrow\quad z = ${complexTex(re, im)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: multiplicar o dividir y dar el resultado en forma polar        */
/* -------------------------------------------------------------------------- */

function multiplicarDividir(rng: Rng, level: Level): Problem {
  const divide = level === 1 ? false : rng.bool();
  let r1 = 2;
  let r2 = 3;
  let d1 = 30;
  let d2 = 45;
  let raw = 75;
  let norm = 75;
  for (let i = 0; i < 300; i++) {
    const kMax = level === 1 ? 11 : 23;
    d1 = 15 * rng.int(1, kMax);
    d2 = 15 * rng.int(1, kMax);
    raw = divide ? d1 - d2 : d1 + d2;
    norm = norm360(raw);
    if (norm === 0) continue;
    if (level >= 2 && raw >= 0 && raw < 360 && rng.bool(0.7)) continue; // casi siempre hay que reducir el ángulo
    break;
  }
  if (!divide) {
    r1 = rng.int(2, level === 1 ? 4 : 6);
    r2 = rng.int(2, level === 1 ? 4 : 6);
  } else if (level === 2) {
    r2 = rng.int(2, 4);
    r1 = r2 * rng.int(2, 4);
  } else {
    for (let i = 0; i < 100; i++) {
      r1 = rng.int(2, 9);
      r2 = rng.int(2, 9);
      if (gcd(r1, r2) === 1) break;
    }
  }
  const rho = divide ? Frac.of(r1, r2) : Frac.of(r1 * r2);
  const z1 = cisTex(String(r1), angTex(d1));
  const z2 = cisTex(String(r2), angTex(d2));
  const op = divide ? r`\dfrac{z_1}{z_2}` : r`z_1 z_2`;
  const outside = raw < 0 || raw >= 360;
  const rhoTex = fmt.num(rho);
  const rawFrac = r`\frac{${r1}}{${r2}}`;
  const modChain = rawFrac === rhoTex ? rhoTex : `${rawFrac} = ${rhoTex}`;

  const rule = divide
    ? r`\frac{z_1}{z_2} = \frac{r_1}{r_2}\left[\cos(\theta_1 - \theta_2) + i\,\sen(\theta_1 - \theta_2)\right]`
    : r`z_1 z_2 = r_1 r_2\left[\cos(\theta_1 + \theta_2) + i\,\sen(\theta_1 + \theta_2)\right]`;

  const steps: SolutionStep[] = [
    step(
      divide
        ? r`Para dividir en forma polar se **dividen los módulos** y se **restan los argumentos**.`
        : r`Para multiplicar en forma polar se **multiplican los módulos** y se **suman los argumentos**.`,
      rule,
    ),
    step(
      r`Calcula el nuevo módulo.`,
      divide ? r`r = \frac{r_1}{r_2} = ${modChain}` : r`r = r_1 r_2 = ${r1}\cdot ${r2} = ${r1 * r2}`,
      { prompt: r`¿Cuánto vale el módulo del resultado?`, answer: ans.frac(rho) },
    ),
    step(
      divide ? r`Resta los argumentos.` : r`Suma los argumentos.`,
      divide
        ? r`\theta_1 - \theta_2 = ${angTex(d1)} - ${angTex(d2)} = ${angTex(raw)}`
        : r`\theta_1 + \theta_2 = ${angTex(d1)} + ${angTex(d2)} = ${angTex(raw)}`,
      outside ? undefined : { prompt: r`¿Cuánto vale el argumento del resultado?`, answer: ans.exact(angEx(norm)) },
    ),
  ];
  if (outside) {
    steps.push(
      step(
        raw < 0
          ? r`El ángulo es negativo: súmale $2\pi$ (una vuelta) para dejarlo entre $0$ y $2\pi$.`
          : r`El ángulo se pasó de $2\pi$: réstale $2\pi$ (una vuelta) para dejarlo entre $0$ y $2\pi$.`,
        r`\theta = ${angTex(raw)} ${raw < 0 ? '+' : '-'} 2\pi = ${angTex(norm)}`,
        { prompt: r`¿Cuánto vale el argumento del resultado entre $0$ y $2\pi$?`, answer: ans.exact(angEx(norm)) },
      ),
    );
  }
  steps.push(step(r`El resultado en forma polar es`, r`${op} = ${cisTex(rhoTex, angTex(norm))}`));

  return {
    variant: 'multiplicar-dividir',
    statement: r`Sean $z_1 = ${z1}$ y $z_2 = ${z2}$. Calcula $${op}$ y escribe el resultado en forma polar $r(\cos\theta + i\,\sen\theta)$, con $r > 0$ y $0 \le \theta < 2\pi$.`,
    answer: ans.multi([
      [r`Módulo $r =$`, ans.frac(rho)],
      [r`Argumento $\theta =$`, ans.exact(angEx(norm))],
    ]),
    answerLatex: r`r = ${rhoTex}, \quad \theta = ${angTex(norm)}`,
    oracle: { kind: 'value', expr: divide ? `${r1}/${r2}` : `${r1}*${r2}`, part: 0 },
    seconds: 90,
    hints: divide
      ? [r`Divide los módulos y resta los argumentos: $\theta_1 - \theta_2$.`, r`Si el ángulo sale negativo, súmale $2\pi$ para que quede entre $0$ y $2\pi$.`]
      : [r`Multiplica los módulos y suma los argumentos: $\theta_1 + \theta_2$.`, r`Si el ángulo se pasa de $2\pi$, réstale $2\pi$ para dejarlo entre $0$ y $2\pi$.`],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: operar en forma polar y dar el resultado como a + bi           */
/* -------------------------------------------------------------------------- */

function operarRectangular(rng: Rng, level: Level): Problem {
  const divide = level === 1 ? false : rng.bool();
  let d1 = 15;
  let d2 = 75;
  let raw = 90;
  let norm = 90;
  for (let i = 0; i < 500; i++) {
    const kMax = level === 1 ? 11 : 23;
    d1 = 15 * rng.int(1, kMax);
    d2 = 15 * rng.int(1, kMax);
    raw = divide ? d1 - d2 : d1 + d2;
    norm = norm360(raw);
    if (!isSpecial(norm)) continue;
    if (isSpecial(d1) && isSpecial(d2)) continue; // al menos un ángulo no especial: conviene operar en polar
    break;
  }
  let r1 = 2;
  let r2 = 3;
  if (!divide) {
    r1 = rng.int(2, 5);
    r2 = rng.int(2, level === 1 ? 4 : 5);
  } else if (level === 2) {
    r2 = rng.int(2, 3);
    r1 = r2 * rng.int(2, 4);
  } else {
    for (let i = 0; i < 100; i++) {
      r1 = rng.int(2, 9);
      r2 = rng.int(2, 9);
      if (gcd(r1, r2) === 1) break;
    }
  }
  const rho = divide ? Frac.of(r1, r2) : Frac.of(r1 * r2);
  const rhoTex = fmt.num(rho);
  const rawFrac = r`\frac{${r1}}{${r2}}`;
  const modChain = rawFrac === rhoTex ? rhoTex : `${rawFrac} = ${rhoTex}`;
  const cs = cosSin(norm);
  const re = scaleRad(cs.cos, rho);
  const im = scaleRad(cs.sin, rho);
  const z1 = cisTex(String(r1), angTex(d1));
  const z2 = cisTex(String(r2), angTex(d2));
  const op = divide ? r`\dfrac{z_1}{z_2}` : r`z_1 z_2`;
  const outside = raw < 0 || raw >= 360;
  const par = (v: Rad): string => (v.c.sign() < 0 ? `\\left(${radTex(v)}\\right)` : radTex(v));

  const steps: SolutionStep[] = [
    step(
      divide
        ? r`No hace falta pasar $z_1$ ni $z_2$ a la forma $a + bi$: en forma polar se dividen los módulos y se restan los argumentos.`
        : r`No hace falta pasar $z_1$ ni $z_2$ a la forma $a + bi$: en forma polar se multiplican los módulos y se suman los argumentos.`,
      divide
        ? r`r = ${modChain}, \qquad \theta = ${angTex(d1)} - ${angTex(d2)} = ${angTex(raw)}`
        : r`r = ${r1}\cdot ${r2} = ${r1 * r2}, \qquad \theta = ${angTex(d1)} + ${angTex(d2)} = ${angTex(raw)}`,
      outside ? undefined : { prompt: r`¿Cuánto vale el argumento del resultado?`, answer: ans.exact(angEx(norm)) },
    ),
  ];
  if (outside) {
    steps.push(
      step(
        r`Lleva el ángulo a uno equivalente entre $0$ y $2\pi$ (${raw < 0 ? 'suma' : 'resta'} $2\pi$).`,
        r`\theta = ${angTex(raw)} ${raw < 0 ? '+' : '-'} 2\pi = ${angTex(norm)}`,
        { prompt: r`¿Cuánto vale el argumento entre $0$ y $2\pi$?`, answer: ans.exact(angEx(norm)) },
      ),
    );
  }
  steps.push(
    step(
      r`Ahora el ángulo es especial: busca su coseno y su seno exactos en el círculo unitario.`,
      r`\cos ${angTex(norm)} = ${radTex(cs.cos)}, \qquad \sen ${angTex(norm)} = ${radTex(cs.sin)}`,
      { prompt: r`¿Cuánto vale $\cos ${angTex(norm)}$?`, answer: radAns(cs.cos) },
    ),
    step(
      r`Multiplica el módulo por cada uno y escribe $a + bi$.`,
      r`a = ${rhoTex}\cdot ${par(cs.cos)} = ${radTex(re)}, \quad b = ${rhoTex}\cdot ${par(cs.sin)} = ${radTex(im)} \;\Rightarrow\; ${complexTex(re, im)}`,
    ),
  );

  return {
    variant: 'operar-rectangular',
    statement: r`Sean $z_1 = ${z1}$ y $z_2 = ${z2}$. Calcula $${op}$ y escribe el resultado en forma rectangular $a + bi$ con valores exactos.`,
    answer: ans.complex(radExpr(re), radExpr(im)),
    answerLatex: complexTex(re, im),
    seconds: 120,
    hints: divide
      ? [r`Divide los módulos y resta los argumentos; el ángulo resultante es un ángulo especial.`, r`Después usa $a = r\cos\theta$ y $b = r\sen\theta$.`]
      : [r`Multiplica los módulos y suma los argumentos; el ángulo resultante es un ángulo especial.`, r`Después usa $a = r\cos\theta$ y $b = r\sen\theta$.`],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polares-parametricas/forma-polar-complejos',

  lesson: {
    intro: r`Un número complejo $a + bi$ es un punto del plano, y como todo punto se puede ubicar con una distancia y un ángulo. Esa es la **forma polar**: $z = r(\cos\theta + i\,\sen\theta)$, donde $r$ es el módulo y $\theta$ el argumento. Su gran ventaja es que multiplicar y dividir se vuelve fácil: se multiplican (o dividen) los módulos y se suman (o restan) los ángulos.`,

    visual: {
      text: r`En la primera figura, el número $z = 1 + \sqrt{3}\,i$ es un punto del plano complejo: la parte real \azul{$a = 1$} se mide en horizontal y la parte imaginaria \naranja{$b = \sqrt{3}$} en vertical. La longitud del vector es el módulo \rojo{$r = \sqrt{1 + 3} = 2$} y el ángulo que forma con el eje real es el argumento \verde{$\theta = \frac{\pi}{3}$}. Por eso

$$z = \rojo{2}\left(\cos\verde{\tfrac{\pi}{3}} + i\,\sen\verde{\tfrac{\pi}{3}}\right).$$

La segunda figura muestra por qué multiplicar es «estirar y girar»: \azul{$z_1$} tiene módulo $2$ y ángulo $\frac{\pi}{6}$; \verde{$z_2$} tiene módulo $2$ y ángulo $\frac{\pi}{3}$. El producto \rojo{$z_1 z_2$} tiene módulo $2 \cdot 2 = 4$ y ángulo $\frac{\pi}{6} + \frac{\pi}{3} = \frac{\pi}{2}$: cae sobre el eje imaginario, en $4i$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 3],
            y: [-1, 3],
            equalAspect: true,
            xLabel: r`\text{Re}`,
            yLabel: r`\text{Im}`,
            segments: [
              { from: [0, 0], to: [1, 0], color: 'azul', label: r`a = 1` },
              { from: [1, 0], to: [1, 'sqrt(3)'], color: 'naranja', label: r`b = \sqrt{3}` },
              { from: [0, 0], to: [1, 'sqrt(3)'], color: 'rojo', arrow: true, label: r`r = 2` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 0.5, from: 0, to: 'pi/3', color: 'verde', label: r`\theta` }],
            points: [{ x: 1, y: 'sqrt(3)', color: 'rojo', label: r`z = 1 + \sqrt{3}\,i` }],
            alt: 'Plano complejo con el punto uno más raíz de tres i. Un cateto azul horizontal de longitud uno, uno naranja vertical de longitud raíz de tres, y una hipotenusa roja de longitud dos que forma un ángulo de sesenta grados con el eje real.',
          }),
          caption: r`\rojo{$r = 2$} y \verde{$\theta = \frac{\pi}{3}$}: $1 + \sqrt{3}\,i = 2\left(\cos\frac{\pi}{3} + i\,\sen\frac{\pi}{3}\right)$.`,
        },
        {
          figure: graph({
            x: [-1, 3.5],
            y: [-1, 5],
            equalAspect: true,
            xLabel: r`\text{Re}`,
            yLabel: r`\text{Im}`,
            segments: [
              { from: [0, 0], to: ['2*cos(pi/6)', '2*sin(pi/6)'], color: 'azul', arrow: true, label: r`z_1` },
              { from: [0, 0], to: ['2*cos(pi/3)', '2*sin(pi/3)'], color: 'verde', arrow: true, label: r`z_2` },
              { from: [0, 0], to: [0, 4], color: 'rojo', arrow: true, label: r`z_1 z_2` },
            ],
            arcs: [
              { cx: 0, cy: 0, r: 1, from: 0, to: 'pi/6', color: 'azul', label: r`\theta_1` },
              { cx: 0, cy: 0, r: 2.4, from: 0, to: 'pi/2', color: 'rojo', label: r`\theta_1 + \theta_2` },
            ],
            alt: 'Plano complejo con tres vectores desde el origen: uno azul de módulo dos y ángulo treinta grados, uno verde de módulo dos y ángulo sesenta grados, y uno rojo de módulo cuatro sobre el eje imaginario, que es su producto.',
          }),
          caption: r`Módulos: $2 \cdot 2 = 4$. Ángulos: $\frac{\pi}{6} + \frac{\pi}{3} = \frac{\pi}{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Un número complejo es un punto del plano: la parte real dice cuánto avanzas hacia la derecha y la parte imaginaria dice cuánto subes. ' +
        'Pero también puedes llegar al mismo punto con una distancia y un giro. La distancia al origen se llama módulo, y el ángulo que forma con el eje real se llama argumento. ' +
        'Esa es la forma polar: el módulo multiplicado por un paréntesis con coseno del ángulo, más i por seno del ángulo. ' +
        'Lo mejor viene al multiplicar: multiplicas los módulos y sumas los ángulos. Al dividir, divides los módulos y restas los ángulos. Es como si multiplicar fuera estirar y girar al mismo tiempo. ' +
        'Un detalle: si el ángulo que te sale se pasa de una vuelta, o es negativo, le sumas o le restas una vuelta completa para dejarlo en el rango que piden. ' +
        'Y al pasar de la forma rectangular a la polar, mira siempre en qué cuadrante está el punto.',
      mnemonic: 'Multiplicar: módulos se multiplican, ángulos se suman. Dividir: módulos se dividen, ángulos se restan.',
      selfTalk: 'Explica en voz alta por qué, al multiplicar dos complejos en forma polar, los ángulos se suman en lugar de multiplicarse.',
    },

    reading: {
      text: r`**Definición.** Sea $z = a + bi \neq 0$. Su **módulo** es $r = |z| = \sqrt{a^2 + b^2}$ y su **argumento** es un ángulo $\theta$ tal que $\cos\theta = \frac{a}{r}$ y $\sen\theta = \frac{b}{r}$. La **forma polar** de $z$ es

$$z = r(\cos\theta + i\,\sen\theta).$$

**De rectangular a polar.**

1. Calcula $r = \sqrt{a^2 + b^2}$.
2. Calcula el ángulo de referencia $\alpha$ con $\tan\alpha = \frac{|b|}{|a|}$ (si $a \neq 0$).
3. Ubica el cuadrante de $z$ y obtén $\theta$ (por ejemplo, con $-\pi < \theta \le \pi$): $\alpha$, $\pi - \alpha$, $\alpha - \pi$ o $-\alpha$ en los cuadrantes I, II, III y IV. Si $z$ está sobre un eje, lee $\theta$ directamente.

**De polar a rectangular.** $a = r\cos\theta$ y $b = r\sen\theta$.

**Producto y cociente.** Si $z_1 = r_1(\cos\theta_1 + i\,\sen\theta_1)$ y $z_2 = r_2(\cos\theta_2 + i\,\sen\theta_2)$, entonces

$$z_1 z_2 = r_1 r_2\left[\cos(\theta_1 + \theta_2) + i\,\sen(\theta_1 + \theta_2)\right],$$

$$\frac{z_1}{z_2} = \frac{r_1}{r_2}\left[\cos(\theta_1 - \theta_2) + i\,\sen(\theta_1 - \theta_2)\right], \quad z_2 \neq 0.$$

**Notas.**

- El argumento no es único: $\theta$ y $\theta + 2\pi n$ ($n$ entero) describen el mismo número. Se suele elegir el valor entre $-\pi$ y $\pi$, o entre $0$ y $2\pi$.
- El número $0$ no tiene argumento definido.
- Si al operar el ángulo sale fuera del rango pedido, súmale o réstale $2\pi$.
- El módulo siempre es positivo: no se escribe $r < 0$ en la forma polar.`,
      terms: [
        { term: 'Módulo', def: r`Distancia de $z = a + bi$ al origen: $|z| = \sqrt{a^2 + b^2}$.` },
        { term: 'Argumento', def: r`Ángulo $\theta$ que forma el vector de $z$ con el eje real positivo, medido en sentido antihorario.` },
        { term: 'Forma polar', def: r`Escritura $z = r(\cos\theta + i\,\sen\theta)$ con $r > 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración, $z_1$ está fijo (módulo $2$, ángulo $30^\circ$) y tú controlas $z_2$: su módulo con $a$ y su ángulo con $b$ (en pasos de $15^\circ$). **Predice antes de mover:** si $a = 2$ y $b = 4$ (ángulo $60^\circ$), ¿cuánto medirá el producto y hacia dónde apuntará? Compruébalo con las lecturas. Después busca un valor de $a$ para que el producto sea más corto que $z_1$ y un valor de $b$ para que el producto apunte hacia la izquierda ($90^\circ < \text{ángulo} < 270^\circ$). ¿Qué ocurre con el módulo cuando $a < 1$?`,
      explore: {
        params: [
          { name: 'a', label: r`|z_2|`, min: 0.5, max: 3, step: 0.5, value: 2 },
          { name: 'b', label: r`\arg z_2 / 15^\circ`, min: 0, max: 23, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-7, 7],
          y: [-7, 7],
          equalAspect: true,
          xLabel: r`\text{Re}`,
          yLabel: r`\text{Im}`,
          segments: [
            { from: [0, 0], to: ['2*cos(pi/6)', '2*sin(pi/6)'], color: 'azul', arrow: true, label: r`z_1` },
            { from: [0, 0], to: ['a*cos(b*pi/12)', 'a*sin(b*pi/12)'], color: 'verde', arrow: true, label: r`z_2` },
            { from: [0, 0], to: ['2*a*cos(pi/6 + b*pi/12)', '2*a*sin(pi/6 + b*pi/12)'], color: 'rojo', arrow: true, label: r`z_1 z_2` },
          ],
          alt: 'Plano complejo con tres vectores desde el origen: z uno fijo en azul, z dos en verde que cambia con los deslizadores y su producto en rojo.',
        }),
        readouts: [
          { label: r`Módulo de $z_1 z_2$`, expr: '2*a', decimals: 1 },
          { label: r`Argumento de $z_1 z_2$ (grados, sin reducir)`, expr: '30 + 15*b', decimals: 0 },
        ],
        prompt: r`El vector \azul{azul} es $z_1$, el \verde{verde} es $z_2$ y el \rojo{rojo} es el producto: su módulo es $2a$ y su ángulo es $30^\circ + 15b^\circ$.`,
      },
    },

    formulas: [
      r`z = a + bi = r(\cos\theta + i\,\sen\theta), \quad r = \sqrt{a^2 + b^2}`,
      r`a = r\cos\theta, \qquad b = r\sen\theta`,
      r`z_1 z_2 = r_1 r_2\left[\cos(\theta_1 + \theta_2) + i\,\sen(\theta_1 + \theta_2)\right]`,
      r`\frac{z_1}{z_2} = \frac{r_1}{r_2}\left[\cos(\theta_1 - \theta_2) + i\,\sen(\theta_1 - \theta_2)\right]`,
    ],

    mistakes: [
      {
        wrong: r`Para $z = -1 + i$: $\theta = \arctan\frac{1}{-1} = -\frac{\pi}{4}$`,
        right: r`$\theta = \frac{3\pi}{4}$, porque $z$ está en el segundo cuadrante`,
        why: r`$\arctan$ solo devuelve ángulos de los cuadrantes I y IV. Ubica primero el cuadrante de $z$ y ajusta el ángulo de referencia.`,
      },
      {
        wrong: r`Con módulos $2$ y $3$ y ángulos $\frac{\pi}{6}$ y $\frac{\pi}{3}$, el producto tiene módulo $2 + 3 = 5$ y ángulo $\frac{\pi}{6}\cdot\frac{\pi}{3}$`,
        right: r`Módulo $2 \cdot 3 = 6$ y ángulo $\frac{\pi}{6} + \frac{\pi}{3} = \frac{\pi}{2}$`,
        why: r`Los módulos se **multiplican** ($2 \cdot 3 = 6$), no se suman, y los argumentos se **suman**, no se multiplican.`,
      },
      {
        wrong: r`$-2\left(\cos\frac{\pi}{6} + i\,\sen\frac{\pi}{6}\right)$ es una forma polar válida`,
        right: r`$2\left(\cos\frac{7\pi}{6} + i\,\sen\frac{7\pi}{6}\right)$`,
        why: r`En la forma polar el módulo debe ser positivo. Un signo menos equivale a girar media vuelta: suma $\pi$ al ángulo y deja $r = 2$.`,
      },
    ],

    realWorld: r`En ingeniería eléctrica los voltajes y corrientes alternas se escriben como complejos en forma polar (magnitud y desfase), porque multiplicar impedancias o combinar señales se reduce a multiplicar magnitudes y sumar ángulos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'a-rectangular':
        return aRectangular(rng, level);
      case 'multiplicar-dividir':
        return multiplicarDividir(rng, level);
      case 'operar-rectangular':
        return operarRectangular(rng, level);
      default:
        return aPolar(rng, level);
    }
  },
});
