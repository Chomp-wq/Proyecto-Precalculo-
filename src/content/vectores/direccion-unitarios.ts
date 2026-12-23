/**
 * Dirección y vectores unitarios: ángulo de dirección, vector unitario y componentes
 * a partir de magnitud y dirección.
 */
import {
  defineTopic,
  r,
  ans,
  step,
  fmt,
  graph,
  Frac,
  roundTo,
  simplifySqrt,
  isPerfectSquare,
  trigExact,
} from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type Rad,
  type V2,
  nzVector,
  polarQ,
  pythVector,
  radExpr,
  radLatex,
  radicalOf,
  sqrtAnswer,
  vnorm2,
  vecTex,
  ptTex,
  simplifyChain,
} from './_vectores-a';

const VARIANTS = ['angulo-direccion', 'vector-unitario', 'magnitud-direccion', 'reconocer-unitarios'] as const;
type Variant = (typeof VARIANTS)[number];

const ROMAN = ['I', 'II', 'III', 'IV'];

/** Cuadrante (1 a 4) de un vector con ambas componentes no nulas. */
const quadOf = (a: number, b: number): 1 | 2 | 3 | 4 => (a > 0 ? (b > 0 ? 1 : 4) : b > 0 ? 2 : 3);

/** Ángulo de dirección en grados, en [0, 360). */
function directionDeg(a: number, b: number): number {
  const t = (Math.atan2(b, a) * 180) / Math.PI;
  return (t + 360) % 360;
}

/** Sintaxis del motor del ángulo de dirección (grados) a partir de expresiones de las componentes. */
function thetaExpr(aE: string, bE: string, quad: number): string {
  const ref = `atan(abs((${bE})/(${aE})))*180/pi`;
  if (quad === 1) return ref;
  if (quad === 2) return `180 - ${ref}`;
  if (quad === 3) return `180 + ${ref}`;
  return `360 - ${ref}`;
}

/** Respuesta numérica exacta para c·√s. */
function radAnswer(x: Rad) {
  return x.s === 1 ? ans.frac(x.c) : ans.exact(radExpr(x.c, x.s));
}

/** Cuadrado exacto de c·√s: c²·s. */
const sqOf = (x: Rad): Frac => x.c.mul(x.c).mul(x.s);

/** Encierra en paréntesis grandes un texto LaTeX que empieza con signo menos. */
const par = (s: string): string => (s.startsWith('-') ? String.raw`\left(${s}\right)` : s);

/** Texto sobre cómo pasar del ángulo de referencia al ángulo de dirección. */
function quadrantRule(q: 1 | 2 | 3 | 4): { text: string; formula: string } {
  switch (q) {
    case 1:
      return { text: 'En el cuadrante I el ángulo de dirección es el propio ángulo de referencia.', formula: String.raw`\theta = \alpha` };
    case 2:
      return { text: 'En el cuadrante II el vector queda a $\\alpha$ del semieje negativo de las $x$, así que se resta de $180^\\circ$.', formula: String.raw`\theta = 180^\circ - \alpha` };
    case 3:
      return { text: 'En el cuadrante III el vector pasó $\\alpha$ más allá del semieje negativo de las $x$, así que se suma a $180^\\circ$.', formula: String.raw`\theta = 180^\circ + \alpha` };
    default:
      return { text: 'En el cuadrante IV el vector queda a $\\alpha$ por debajo del semieje positivo de las $x$, así que se resta de $360^\\circ$.', formula: String.raw`\theta = 360^\circ - \alpha` };
  }
}

function applyQuad(q: 1 | 2 | 3 | 4, alpha: number): number {
  return q === 1 ? alpha : q === 2 ? 180 - alpha : q === 3 ? 180 + alpha : 360 - alpha;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ángulo de dirección                                            */
/* -------------------------------------------------------------------------- */

const NOTABLE_L1 = [30, 45, 60];
const NOTABLE_ALL = [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330];

function anguloNotable(rng: Rng, level: Level): Problem {
  const deg = rng.pick(level === 1 ? NOTABLE_L1 : NOTABLE_ALL);
  const k = rng.int(1, 4);
  const is45 = deg % 90 === 45;
  let a: string;
  let b: string;
  let aE: string;
  let bE: string;
  let aSign = 1;
  let bSign = 1;
  if (is45) {
    const cs = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    aSign = cs[0] > 0 ? 1 : -1;
    bSign = cs[1] > 0 ? 1 : -1;
    a = fmt.num(aSign * k);
    b = fmt.num(bSign * k);
    aE = `${aSign * k}`;
    bE = `${bSign * k}`;
  } else {
    const [qa, qb] = polarQ(2 * k, deg, 3);
    a = qa.tex();
    b = qb.tex();
    aE = qa.expr();
    bE = qb.expr();
    aSign = qa.value() > 0 ? 1 : -1;
    bSign = qb.value() > 0 ? 1 : -1;
  }
  const quad = quadOf(aSign, bSign);
  const alpha = deg % 90 === 0 ? 0 : quad === 1 ? deg : quad === 2 ? 180 - deg : quad === 3 ? deg - 180 : 360 - deg;
  const rule = quadrantRule(quad);
  const absA = a.startsWith('-') ? a.slice(1) : a;
  const absB = b.startsWith('-') ? b.slice(1) : b;
  // tan α = |b|/|a|: valor exacto de cada ángulo notable.
  const tanFinal: Record<number, string> = { 30: r`\frac{1}{\sqrt{3}}`, 45: '1', 60: r`\sqrt{3}` };
  const rawRatio = absA === '1' ? absB : r`\frac{${absB}}{${absA}}`;
  const tanChain = rawRatio === tanFinal[alpha] ? rawRatio : `${rawRatio} = ${tanFinal[alpha]}`;

  return {
    variant: 'angulo-direccion',
    statement: r`Halla el ángulo de dirección $\theta$ del vector $\vec{v} = \langle ${a}, ${b} \rangle$, con $0^\circ \le \theta < 360^\circ$. Escribe el valor en grados.`,
    answer: ans.num(deg, { unit: 'grados' }),
    oracle: { kind: 'value', expr: thetaExpr(aE, bE, quad) },
    seconds: 70,
    hints: [
      r`El ángulo de referencia $\alpha$ cumple $\tan\alpha = \frac{|b|}{|a|}$; aquí el cociente es un valor que reconoces de los ángulos notables.`,
      r`Fíjate en los signos de las componentes para saber en qué cuadrante está el vector y cómo pasar de $\alpha$ a $\theta$.`,
    ],
    solution: [
      step(
        r`Los signos de las componentes dicen en qué cuadrante está el vector: la primera es ${aSign > 0 ? 'positiva' : 'negativa'} y la segunda ${bSign > 0 ? 'positiva' : 'negativa'}, así que está en el cuadrante ${ROMAN[quad - 1]}.`,
      ),
      step(
        r`Calcula el ángulo de referencia $\alpha$ (el ángulo agudo con el eje $x$) usando los valores absolutos de las componentes.`,
        r`\tan\alpha = \frac{|b|}{|a|} = ${tanChain}`,
        { prompt: r`Es un valor notable: ¿cuántos grados mide el ángulo de referencia $\alpha$ (el agudo que forma el vector con el eje $x$)?`, answer: ans.num(alpha, { unit: 'grados' }) },
      ),
      step(`${rule.text}`, r`${rule.formula} = ${fmt.deg(applyQuad(quad, alpha))}`),
      step(r`El ángulo de dirección es $\theta = ${fmt.deg(deg)}$.`),
    ],
  };
}

function anguloDireccion(rng: Rng, level: Level): Problem {
  if (level < 3 && rng.bool(level === 1 ? 0.5 : 0.35)) return anguloNotable(rng, level);

  // Nivel 1 y 2: vector dado. Nivel 3: vector que va de P a Q (un paso más).
  let v: V2 = [3, 4];
  let p: V2 = [0, 0];
  let q: V2 = [0, 0];
  for (let i = 0; i < 200; i++) {
    if (level === 1) v = [rng.int(1, 9), rng.int(1, 9)];
    else if (level === 2) v = nzVector(rng, -9, 9);
    else {
      p = [rng.int(-6, 6), rng.int(-6, 6)];
      q = [rng.int(-6, 6), rng.int(-6, 6)];
      v = [q[0] - p[0], q[1] - p[1]];
    }
    if (v[0] === 0 || v[1] === 0) continue;
    if (Math.abs(v[0]) === Math.abs(v[1])) continue;
    break;
  }
  const [a, b] = v;
  const quad = quadOf(a, b);
  const alpha = (Math.atan(Math.abs(b / a)) * 180) / Math.PI;
  const alphaR = roundTo(alpha, 1);
  const degDec = (x: number): string => String.raw`${fmt.dec(x, 1)}^\circ`;
  const theta = directionDeg(a, b);
  const thetaR = roundTo(theta, 1);
  const rule = quadrantRule(quad);
  const fromPoints = level === 3;

  const steps = [];
  if (fromPoints) {
    steps.push(
      step(
        r`Primero halla las componentes del vector: coordenadas del punto final menos las del inicial.`,
        r`\overrightarrow{PQ} = \langle ${q[0]} - ${fmt.paren(p[0])},\ ${q[1]} - ${fmt.paren(p[1])} \rangle = ${vecTex(v)}`,
        { prompt: r`¿Cuál es la primera componente de $\overrightarrow{PQ}$?`, answer: ans.num(a) },
      ),
    );
  }
  steps.push(
    step(
      r`Los signos de las componentes dicen en qué cuadrante está el vector: $a$ es ${a > 0 ? 'positiva' : 'negativa'} y $b$ es ${b > 0 ? 'positiva' : 'negativa'}, así que está en el cuadrante ${ROMAN[quad - 1]}.`,
    ),
    step(
      r`Calcula el ángulo de referencia $\alpha$ (agudo) con los valores absolutos de las componentes.`,
      r`\alpha = \arctan\frac{|b|}{|a|} = \arctan ${Math.abs(a) === 1 ? `${Math.abs(b)}` : r`\frac{${Math.abs(b)}}{${Math.abs(a)}}`} \approx ${degDec(alphaR)}`,
      { prompt: r`¿Cuánto mide en grados el ángulo de referencia $\alpha$ (el agudo que forma el vector con el eje $x$)? Redondea a un decimal.`, answer: ans.rounded(alpha, 1, { unit: 'grados' }) },
    ),
    step(`${rule.text}`, quad === 1 ? r`\theta = \alpha = ${degDec(thetaR)}` : r`${rule.formula} = ${quad === 2 ? r`180^\circ - ${degDec(alphaR)}` : quad === 3 ? r`180^\circ + ${degDec(alphaR)}` : r`360^\circ - ${degDec(alphaR)}`} = ${degDec(thetaR)}`),
  );

  return {
    variant: 'angulo-direccion',
    statement: fromPoints
      ? r`Halla el ángulo de dirección $\theta$ del vector $\overrightarrow{PQ}$ que va del punto $P = ${ptTex(p)}$ al punto $Q = ${ptTex(q)}$, con $0^\circ \le \theta < 360^\circ$. Redondea a un decimal.`
      : r`Halla el ángulo de dirección $\theta$ del vector $\vec{v} = ${vecTex(v)}$, con $0^\circ \le \theta < 360^\circ$. Redondea a un decimal.`,
    answer: ans.rounded(theta, 1, { unit: 'grados' }),
    oracle: { kind: 'value', expr: thetaExpr(`${a}`, `${b}`, quad) },
    calc: true,
    seconds: fromPoints ? 110 : 70,
    hints: [
      r`El ángulo de referencia es $\alpha = \arctan\frac{|b|}{|a|}$, siempre agudo. Luego ajústalo según el cuadrante.`,
      r`Con la calculadora en grados. La calculadora da $\arctan$ entre $-90^\circ$ y $90^\circ$, por eso es mejor usar valores absolutos y corregir con el cuadrante.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: vector unitario                                                */
/* -------------------------------------------------------------------------- */

function vectorUnitario(rng: Rng, level: Level): Problem {
  let v: V2 = [3, 4];
  let n2 = 25;
  const wantInt = level === 1 || (level === 2 && rng.bool(0.5));
  if (wantInt) {
    const pv = pythVector(rng, level === 1 ? 15 : 30);
    v = pv.v;
    n2 = pv.m * pv.m;
  } else {
    for (let i = 0; i < 200; i++) {
      v = nzVector(rng, -8, 8);
      n2 = vnorm2(v);
      if (!isPerfectSquare(n2)) break;
    }
  }
  const opposite = level === 3 && rng.bool(0.5);
  const sgn = opposite ? -1 : 1;
  const { coef: f, radicand: s } = simplifySqrt(n2); // ‖v‖ = f√s
  // Componente de v/‖v‖ racionalizada: a/(f√s) = a√s/(f·s).
  const comps: Rad[] = v.map((c) => ({ c: Frac.of(sgn * c, f * s), s }));
  const unitTex = fmt.vec(radLatex(comps[0].c, s), radLatex(comps[1].c, s));
  const magTex = fmt.sqrt(n2);
  const rationalMag = s === 1;

  const divLine = r`${opposite ? '-' : ''}\frac{\vec{v}}{\|\vec{v}\|} = ${opposite ? '-' : ''}\left\langle \frac{${v[0]}}{${magTex}},\ \frac{${v[1]}}{${magTex}} \right\rangle`;
  const solution = [
    step(
      r`Calcula la magnitud de $\vec{v}$.`,
      r`\|\vec{v}\| = \sqrt{${fmt.paren(v[0])}^{2} + ${fmt.paren(v[1])}^{2}} = ${simplifyChain(n2)}`,
      { prompt: r`¿Cuánto vale $\|\vec{v}\|$?`, answer: sqrtAnswer(n2) },
    ),
    step(
      opposite
        ? r`El vector unitario con sentido opuesto es $-\frac{\vec{v}}{\|\vec{v}\|}$: se divide cada componente entre la magnitud y se cambia el signo de las dos.`
        : r`El vector unitario con la misma dirección y sentido es $\frac{\vec{v}}{\|\vec{v}\|}$: se divide cada componente entre la magnitud.`,
      divLine,
    ),
    rationalMag
      ? step(r`Simplifica las fracciones.`, r`\hat{u} = ${unitTex}`, {
          prompt: r`¿Cuánto vale la primera componente del vector unitario pedido, $\hat{u}$?`,
          answer: radAnswer(comps[0]),
        })
      : step(
          r`Racionaliza: multiplica numerador y denominador por $\sqrt{${s}}$ y simplifica.`,
          r`\hat{u} = ${unitTex}`,
          { prompt: r`¿Cuánto vale la primera componente del vector unitario pedido, $\hat{u}$?`, answer: radAnswer(comps[0]) },
        ),
    step(
      r`Comprobación: la magnitud de $\hat{u}$ debe ser $1$.`,
      r`\left(${radLatex(comps[0].c, s)}\right)^{2} + \left(${radLatex(comps[1].c, s)}\right)^{2} = ${fmt.num(sqOf(comps[0]))} + ${fmt.num(sqOf(comps[1]))} = 1`,
    ),
  ];

  return {
    variant: 'vector-unitario',
    statement: opposite
      ? r`Halla el vector unitario que tiene la misma dirección que $\vec{v} = ${vecTex(v)}$ pero sentido opuesto.${rationalMag ? '' : ' Racionaliza los denominadores.'} Escribe tu respuesta como $\langle a, b \rangle$.`
      : r`Halla el vector unitario $\hat{u}$ que tiene la misma dirección y sentido que $\vec{v} = ${vecTex(v)}$.${rationalMag ? '' : ' Racionaliza los denominadores.'} Escribe tu respuesta como $\langle a, b \rangle$.`,
    answer: ans.vector(comps.map((c) => radExpr(c.c, s))),
    seconds: rationalMag ? 70 : 110,
    hints: [
      r`Un vector unitario mide $1$. Para conseguirlo, divide cada componente de $\vec{v}$ entre su magnitud.`,
      rationalMag
        ? r`Primero calcula $\|\vec{v}\|$ con el teorema de Pitágoras; después divide y simplifica cada fracción.`
        : r`Primero calcula $\|\vec{v}\|$ y simplifica su radical. Al final no dejes radicales en los denominadores.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: componentes a partir de magnitud y ángulo                      */
/* -------------------------------------------------------------------------- */

/** Ángulos de dirección fuera de los ejes: sus componentes llevan un radical. */
const POLAR_DEGS = [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330];

function magnitudDireccion(rng: Rng, level: Level): Problem {
  const deg = rng.pick(level === 1 ? [30, 45, 60] : POLAR_DEGS);
  const unit = level === 2 && rng.bool(0.25);
  const m = unit ? 1 : level === 3 ? rng.int(2, 12) : 2 * rng.int(1, 6);
  const useRad = level === 3;
  const s = radicalOf(deg);
  const [qa, qb] = polarQ(m, deg, s);
  const f = Frac.of(deg, 180);
  const cosT = trigExact('cos', f.n, f.d);
  const senT = trigExact('sin', f.n, f.d);
  const angTex = useRad ? fmt.pi(f.n, f.d) : fmt.deg(deg);
  const quad = quadOf(Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180));
  const cosRational = !cosT.expr.includes('sqrt');
  const cosAns = cosRational ? ans.frac(Frac.from(cosT.expr)) : ans.exact(cosT.expr);

  const statement = unit
    ? r`Halla el vector unitario cuyo ángulo de dirección es $\theta = ${angTex}$. Escribe tu respuesta como $\langle a, b \rangle$ con valores exactos.`
    : r`Un vector tiene magnitud $${m}$ y ángulo de dirección $\theta = ${angTex}$. Halla sus componentes exactas. Escribe tu respuesta como $\langle a, b \rangle$.`;

  const prodA = unit ? cosT.latex : r`${m} \cdot ${par(cosT.latex)}`;
  const prodB = unit ? senT.latex : r`${m} \cdot ${par(senT.latex)}`;

  return {
    variant: 'magnitud-direccion',
    statement,
    answer: ans.vector([qa.expr(), qb.expr()]),
    seconds: 80,
    hints: [
      r`La componente horizontal es la magnitud por el coseno del ángulo y la vertical es la magnitud por el seno: $a = \|\vec{v}\|\cos\theta$, $b = \|\vec{v}\|\sen\theta$.`,
      r`Busca el ángulo de referencia de $${angTex}$ y recuerda los signos del seno y del coseno en el cuadrante ${ROMAN[quad - 1]}.`,
    ],
    solution: [
      step(
        unit
          ? r`Un vector unitario tiene magnitud $1$, así que sus componentes son directamente el coseno y el seno del ángulo.`
          : r`Las componentes salen de la magnitud y del ángulo de dirección.`,
        unit ? r`\hat{u} = \langle \cos\theta,\ \sen\theta \rangle` : r`a = \|\vec{v}\|\cos\theta, \qquad b = \|\vec{v}\|\sen\theta`,
      ),
      step(
        r`El ángulo $${angTex}$ está en el cuadrante ${ROMAN[quad - 1]}; usa su ángulo de referencia y los signos de ese cuadrante.`,
        r`\cos ${angTex} = ${cosT.latex}, \qquad \sen ${angTex} = ${senT.latex}`,
        { prompt: r`¿Cuánto vale $\cos ${angTex}$? (valor exacto)`, answer: cosAns },
      ),
      ...(unit
        ? []
        : [
            step(
              r`Multiplica cada valor por la magnitud $${m}$.`,
              r`a = ${prodA} = ${qa.tex()}, \qquad b = ${prodB} = ${qb.tex()}`,
            ),
          ]),
      step(unit ? r`El vector unitario es $${fmt.vec(qa.tex(), qb.tex())}$.` : r`El vector es $${fmt.vec(qa.tex(), qb.tex())}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer vectores unitarios                                   */
/* -------------------------------------------------------------------------- */

interface Cand {
  tex: string;
  x: Rad;
  y: Rad;
  /** Magnitud al cuadrado, exacta. */
  n2: Frac;
}

/** Candidato con componentes c1·√s1 y c2·√s2. */
function cand(x: Rad, y: Rad): Cand {
  return { tex: fmt.vec(radLatex(x.c, x.s), radLatex(y.c, y.s)), x, y, n2: sqOf(x).add(sqOf(y)) };
}

const R = (n: number, d: number, s = 1): Rad => ({ c: Frac.of(n, d), s });

const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
];

function reconocerUnitarios(rng: Rng, level: Level): Problem {
  const units: Cand[] = [];
  const nonUnits: Cand[] = [];
  const addSigned = (list: Cand[], x: Rad, y: Rad): void => {
    const sx = rng.sign();
    const sy = rng.sign();
    const swap = rng.bool();
    const X = { c: x.c.mul(sx), s: x.s };
    const Y = { c: y.c.mul(sy), s: y.s };
    list.push(swap ? cand(Y, X) : cand(X, Y));
  };

  const [ta, tb, tc] = rng.pick(TRIPLES);
  const [ua, ub, uc] = rng.pick(TRIPLES);
  // Unitarios con fracciones.
  addSigned(units, R(ta, tc), R(tb, tc));
  if (ua !== ta) addSigned(units, R(ua, uc), R(ub, uc));
  if (level >= 2) {
    addSigned(units, R(1, 2), R(1, 2, 3));
    addSigned(units, R(1, 2, 2), R(1, 2, 2));
  }
  if (level === 1) units.push(cand(R(0, 1), R(rng.sign(), 1)), cand(R(rng.sign(), 1), R(0, 1)));

  // Errores típicos: dividir entre la suma, entre la magnitud al cuadrado, o alterar una componente.
  addSigned(nonUnits, R(ta, ta + tb), R(tb, ta + tb));
  addSigned(nonUnits, R(ta, tc * tc), R(tb, tc * tc));
  addSigned(nonUnits, R(ta, tc), R(tb + 1, tc));
  addSigned(nonUnits, R(ub, uc), R(ub, uc));
  if (level >= 2) {
    addSigned(nonUnits, R(1, 2), R(1, 3, 3));
    addSigned(nonUnits, R(1, 2, 2), R(1, 2));
    addSigned(nonUnits, R(1, 3, 3), R(1, 3, 3));
  }
  if (level === 1) nonUnits.push(cand(R(1, 1), R(1, 1)), cand(R(1, 2), R(1, 2)));

  // Comprobación de coherencia: los «unitarios» valen 1 y los otros no.
  for (const c of units) if (!c.n2.equals(1)) throw new Error(`candidato unitario con magnitud² ${c.n2.toExpr()}: ${c.tex}`);
  for (const c of nonUnits) if (c.n2.equals(1)) throw new Error(`candidato no unitario con magnitud² 1: ${c.tex}`);

  const nUnit = level === 1 ? rng.pick([1, 2]) : rng.pick([1, 2, 3]);
  const chosen: { c: Cand; unit: boolean }[] = [];
  const seen = new Set<string>();
  const take = (pool: Cand[], n: number, unit: boolean): void => {
    for (const c of rng.shuffle(pool)) {
      if (n === 0) break;
      if (seen.has(c.tex)) continue;
      seen.add(c.tex);
      chosen.push({ c, unit });
      n--;
    }
  };
  take(units, nUnit, true);
  take(nonUnits, 4 - chosen.length, false);
  const options = rng.shuffle(chosen);
  const correct = options.map((o, i) => (o.unit ? i : -1)).filter((i) => i >= 0);

  const solution = [
    step(r`Un vector es unitario si su magnitud es $1$, es decir, si $a^{2} + b^{2} = 1$. Revisa cada opción.`),
    ...options.map((o, i) => makeCheck(o.c, o.unit, i === 0)),
  ];

  return {
    variant: 'reconocer-unitarios',
    statement: r`Entre los siguientes vectores hay exactamente ${correct.length === 1 ? 'uno' : correct.length === 2 ? 'dos' : 'tres'} unitario${correct.length === 1 ? '' : 's'}. Selecciónalo${correct.length === 1 ? '' : 's'}.`,
    answer: ans.multichoice(
      options.map((o) => r`$${o.c.tex}$`),
      correct,
    ),
    seconds: 70,
    hints: [
      r`Un vector es unitario cuando su magnitud vale $1$. Eleva al cuadrado cada componente y suma: el resultado debe ser exactamente $1$.`,
      r`Cuidado con los radicales: $\left(\frac{\sqrt{2}}{2}\right)^{2} = \frac{2}{4} = \frac{1}{2}$.`,
    ],
    solution,
  };
}

/** Paso de comprobación de una opción: suma de cuadrados. */
function makeCheck(c: Cand, isUnit: boolean, withAsk: boolean) {
  const p1 = radLatex(c.x.c, c.x.s);
  const p2 = radLatex(c.y.c, c.y.s);
  const sq1 = sqOf(c.x);
  const sq2 = sqOf(c.y);
  const total = c.n2;
  return step(
    isUnit
      ? r`$${c.tex}$: la suma de cuadrados da $1$, así que **sí** es unitario.`
      : r`$${c.tex}$: la suma de cuadrados es $${fmt.num(total)}$, no $1$, así que **no** es unitario.`,
    r`\left(${p1}\right)^{2} + \left(${p2}\right)^{2} = ${fmt.num(sq1)} + ${fmt.num(sq2)} = ${fmt.num(total)}`,
    withAsk ? { prompt: r`¿Cuánto vale $a^{2} + b^{2}$ para $${c.tex}$?`, answer: ans.frac(total) } : undefined,
  );
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/direccion-unitarios',

  lesson: {
    intro: r`La **dirección** de un vector se mide con el ángulo $\theta$ que forma con el eje $x$ positivo, girando en sentido contrario a las manecillas del reloj. Un **vector unitario** es el que mide exactamente $1$ y solo indica dirección y sentido. Con la magnitud y el ángulo puedes reconstruir cualquier vector: sus componentes son $\|\vec{v}\|\cos\theta$ y $\|\vec{v}\|\sen\theta$.`,

    visual: {
      text: r`En la primera figura, el vector \azul{azul} forma el ángulo \morado{$\theta$} con el eje $x$. Sus componentes son los catetos de un triángulo rectángulo: la \naranja{horizontal} $a = \|\vec{v}\|\cos\theta$ y la \verde{vertical} $b = \|\vec{v}\|\sen\theta$, y por eso $\tan\theta = \frac{\verde{b}}{\naranja{a}}$.

En la segunda, el vector unitario $\hat{u}$ termina sobre la circunferencia de radio $1$, así que sus componentes son exactamente \naranja{$\cos\theta$} y \verde{$\sen\theta$}. En la tercera, el vector está en el cuadrante II: el ángulo de referencia \rojo{$\alpha$} es el agudo que forma con el eje $x$ y $\morado{\theta} = 180^\circ - \rojo{\alpha}$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [4, 3], arrow: true, color: 'azul', label: r`\vec{v}` },
              { from: [0, 0], to: [4, 0], dashed: true, color: 'naranja', label: r`a` },
              { from: [4, 0], to: [4, 3], dashed: true, color: 'verde', label: r`b` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 1.3, from: 0, to: 'atan(3/4)', color: 'morado', label: r`\theta` }],
            alt: `Un vector azul desde el origen hasta el punto cuatro coma tres. Sus componentes horizontal naranja y vertical verde forman un triángulo rectángulo, y un arco morado marca el ángulo theta entre el eje x y el vector.`,
          }),
          caption: r`$\vec{v} = \langle \naranja{a}, \verde{b} \rangle$ y $\morado{\theta}$ es el ángulo desde el eje $x$ positivo: $\tan\theta = \frac{\verde{b}}{\naranja{a}}$.`,
        },
        {
          figure: graph({
            x: [-1.6, 1.6],
            y: [-1.4, 1.4],
            equalAspect: true,
            parametric: [{ x: 'cos(t)', y: 'sin(t)', t: [0, 6.2832], color: 'gris' }],
            segments: [
              { from: [0, 0], to: [0.5, 0.866], arrow: true, color: 'azul', label: r`\hat{u}` },
              { from: [0, 0], to: [0.5, 0], dashed: true, color: 'naranja', label: r`\cos\theta` },
              { from: [0.5, 0], to: [0.5, 0.866], dashed: true, color: 'verde', label: r`\sen\theta` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 0.25, from: 0, to: 'pi/3', color: 'morado', label: r`\theta` }],
            alt: `La circunferencia de radio uno con un vector unitario azul que forma sesenta grados con el eje x. Su componente horizontal naranja mide coseno de theta y su componente vertical verde mide seno de theta.`,
          }),
          caption: r`Un vector unitario con ángulo $\morado{\theta}$ es $\hat{u} = \langle \naranja{\cos\theta}, \verde{\sen\theta} \rangle$. Aquí $\theta = 60^\circ$: $\hat{u} = \langle \frac{1}{2}, \frac{\sqrt{3}}{2} \rangle$.`,
        },
        {
          figure: graph({
            x: [-4, 2],
            y: [-1, 4],
            equalAspect: true,
            segments: [{ from: [0, 0], to: [-3, 3], arrow: true, color: 'azul', label: r`\vec{v}` }],
            arcs: [
              { cx: 0, cy: 0, r: 1.6, from: 0, to: '3*pi/4', color: 'morado', label: r`\theta` },
              { cx: 0, cy: 0, r: 0.9, from: '3*pi/4', to: 'pi', color: 'rojo', label: r`\alpha` },
            ],
            alt: `El vector azul del origen al punto menos tres coma tres, en el cuadrante dos. Un arco morado va del eje x positivo hasta el vector y marca theta de ciento treinta y cinco grados. Un arco rojo va del vector al eje x negativo y marca el ángulo de referencia alfa de cuarenta y cinco grados.`,
          }),
          caption: r`$\vec{v} = \langle -3, 3 \rangle$: $\rojo{\alpha} = 45^\circ$ y $\morado{\theta} = 180^\circ - 45^\circ = 135^\circ$.`,
        },
      ],
    },

    auditory: {
      script:
        'El ángulo de dirección dice hacia dónde apunta un vector. Se mide desde el eje horizontal positivo, o sea, desde la derecha, girando en sentido contrario a las manecillas del reloj. ' +
        'Cero grados es hacia la derecha, noventa hacia arriba y ciento ochenta hacia la izquierda. ' +
        'Para hallarlo, primero calculas el ángulo de referencia: la tangente inversa de la componente vertical entre la horizontal, sin signos. Después te fijas en el cuadrante. En el primero, el ángulo es ese mismo. En el segundo, ciento ochenta menos el de referencia. En el tercero, ciento ochenta más. Y en el cuarto, trescientos sesenta menos. ' +
        'Un vector unitario mide exactamente uno, y para obtenerlo divides cada componente entre la magnitud. ' +
        'Al revés, si conoces la magnitud y el ángulo, la componente horizontal es la magnitud por el coseno, y la vertical es la magnitud por el seno.',
      mnemonic: 'Coseno va con la equis y seno con la ye: la horizontal es coseno, la vertical es seno.',
      selfTalk: 'Explica en voz alta cómo pasas del ángulo de referencia al ángulo de dirección en cada cuadrante, y por qué dividir un vector entre su magnitud da un vector unitario.',
    },

    reading: {
      text: r`**Definición.** El *ángulo de dirección* de un vector $\vec{v} = \langle a, b \rangle \neq \vec{0}$ es el ángulo $\theta \in [0^\circ, 360^\circ)$ que se mide desde el eje $x$ positivo, en sentido antihorario, hasta $\vec{v}$. Cumple

$$a = \|\vec{v}\|\cos\theta, \qquad b = \|\vec{v}\|\sen\theta, \qquad \tan\theta = \frac{b}{a} \ (a \neq 0).$$

**Procedimiento para hallar $\theta$.**

1. Determina el cuadrante con los signos de $a$ y $b$.
2. Calcula el ángulo de referencia $\alpha = \arctan\left|\frac{b}{a}\right|$ (agudo).
3. Obtén $\theta$: $\alpha$ en el cuadrante I; $180^\circ - \alpha$ en el II; $180^\circ + \alpha$ en el III; $360^\circ - \alpha$ en el IV.

**Vector unitario.** Un vector es unitario si $\|\vec{u}\| = 1$. Para $\vec{v} \neq \vec{0}$, el vector $\hat{u} = \frac{\vec{v}}{\|\vec{v}\|}$ es unitario y tiene la misma dirección y sentido que $\vec{v}$; además, $\hat{u} = \langle \cos\theta, \sen\theta \rangle$.

**Notas.**

- Si $b = 0$, $\theta = 0^\circ$ ($a > 0$) o $180^\circ$ ($a < 0$); si $a = 0$, $\theta = 90^\circ$ ($b > 0$) o $270^\circ$ ($b < 0$).
- El vector cero no tiene dirección ni vector unitario asociado.
- Con la calculadora, $\arctan\frac{b}{a}$ puede dar un ángulo en el cuadrante equivocado: por eso se usa $\left|\frac{b}{a}\right|$ y se corrige con el cuadrante.`,
      terms: [
        { term: 'Ángulo de dirección', def: r`Ángulo $\theta$ entre $0^\circ$ y $360^\circ$ que va del eje $x$ positivo al vector, en sentido antihorario.` },
        { term: 'Vector unitario', def: r`Vector de magnitud $1$. El unitario de $\vec{v}$ es $\hat{u} = \frac{\vec{v}}{\|\vec{v}\|}$.` },
        { term: 'Ángulo de referencia', def: r`Ángulo agudo que forma el vector con el eje $x$ (positivo o negativo), $\alpha = \arctan\left|\frac{b}{a}\right|$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores $m$ (magnitud) y $\theta$ (ángulo en grados) construye el vector $\vec{v}$. Primero fija $m = 4$ y recorre $\theta$ desde $0$ hasta $360$ de $30$ en $30$: anota los signos de $a$ y $b$ en cada cuadrante. Después **predice**, antes de mover, qué $\theta$ da $a = 0$, qué $\theta$ da $b < 0$ y $a < 0$ a la vez, y qué le pasa a $a$ y $b$ si duplicas $m$. Por último, busca un $\theta$ con $a = b$: ¿cuántos hay?`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: 1, max: 6, step: 1, value: 4 },
          { name: 'd', label: String.raw`\theta^\circ`, min: 0, max: 360, step: 15, value: 120 },
        ],
        graph: graph({
          x: [-7, 7],
          y: [-7, 7],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: ['m*cos(d*pi/180)', 'm*sin(d*pi/180)'], arrow: true, color: 'azul' },
            { from: [0, 0], to: ['m*cos(d*pi/180)', 0], dashed: true, color: 'naranja' },
            { from: ['m*cos(d*pi/180)', 0], to: ['m*cos(d*pi/180)', 'm*sin(d*pi/180)'], dashed: true, color: 'verde' },
          ],
          arcs: [{ cx: 0, cy: 0, r: 0.8, from: 0, to: 'd*pi/180', color: 'morado' }],
          alt: `Una flecha azul desde el origen con magnitud m y ángulo theta, con sus componentes horizontal naranja y vertical verde, y un arco morado que marca el ángulo.`,
        }),
        readouts: [
          { label: r`Componente horizontal $a = m\cos\theta$`, expr: 'm*cos(d*pi/180)', decimals: 2 },
          { label: r`Componente vertical $b = m\sen\theta$`, expr: 'm*sin(d*pi/180)', decimals: 2 },
          { label: r`Magnitud $\sqrt{a^{2} + b^{2}}$`, expr: 'sqrt((m*cos(d*pi/180))^2 + (m*sin(d*pi/180))^2)', decimals: 2 },
        ],
        prompt: r`El arco \morado{morado} es el ángulo $\theta$. Observa cómo cambian los signos de \naranja{$a$} y \verde{$b$} al cruzar cada cuadrante.`,
      },
    },

    formulas: [
      r`a = \|\vec{v}\|\cos\theta, \qquad b = \|\vec{v}\|\sen\theta`,
      r`\tan\theta = \frac{b}{a} \quad (a \neq 0)`,
      r`\alpha = \arctan\left|\frac{b}{a}\right|, \qquad \theta = \alpha,\ 180^\circ - \alpha,\ 180^\circ + \alpha,\ 360^\circ - \alpha`,
      r`\hat{u} = \frac{\vec{v}}{\|\vec{v}\|} = \langle \cos\theta, \sen\theta \rangle`,
    ],

    mistakes: [
      {
        wrong: r`Para $\langle -3, 3 \rangle$: $\theta = \arctan\frac{3}{-3} = -45^\circ$`,
        right: r`$\alpha = 45^\circ$ y, en el cuadrante II, $\theta = 180^\circ - 45^\circ = 135^\circ$`,
        why: r`La calculadora solo devuelve ángulos entre $-90^\circ$ y $90^\circ$, y no distingue el cuadrante. Calcula el ángulo de referencia con valores absolutos y corrige según el cuadrante.`,
      },
      {
        wrong: r`$\dfrac{\langle 3, 4 \rangle}{5} = \langle \frac{3}{5}, 4 \rangle$`,
        right: r`$\dfrac{\langle 3, 4 \rangle}{5} = \langle \frac{3}{5}, \frac{4}{5} \rangle$`,
        why: r`Dividir un vector entre un número divide **las dos** componentes. Si una queda sin dividir, la magnitud ya no es $1$.`,
      },
      {
        wrong: r`Con $\|\vec{v}\| = 10$ y $\theta = 30^\circ$: $\vec{v} = \langle 10\sen 30^\circ,\ 10\cos 30^\circ \rangle$`,
        right: r`$\vec{v} = \langle 10\cos 30^\circ,\ 10\sen 30^\circ \rangle = \langle 5\sqrt{3},\ 5 \rangle$`,
        why: r`Se intercambiaron seno y coseno. La componente horizontal lleva el coseno (el lado adyacente al ángulo) y la vertical el seno (el lado opuesto).`,
      },
    ],

    realWorld: r`Los pilotos y los navegantes describen cada rumbo con un ángulo, y un vector unitario es la forma estándar de decirle a un programa «hacia dónde» mover un personaje sin cambiar su rapidez.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'vector-unitario':
        return vectorUnitario(rng, level);
      case 'magnitud-direccion':
        return magnitudDireccion(rng, level);
      case 'reconocer-unitarios':
        return reconocerUnitarios(rng, level);
      default:
        return anguloDireccion(rng, level);
    }
  },
});
