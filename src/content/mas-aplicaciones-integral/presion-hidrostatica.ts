/**
 * Presión y fuerza hidrostática: P = δ·h y F = ∫ δ·h·w(h) dh sobre una placa vertical sumergida.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly } from '@/content/kit';
import type { GraphArea, GraphSpec, Level, Problem, Rng } from '@/core/types';
import { defInt, fr } from './_mas-aplicaciones-integral';

const VARIANTS = ['presion-fondo', 'placa-rectangular', 'placa-lineal', 'placa-circular'] as const;
type Variant = (typeof VARIANTS)[number];

interface Liquid {
  name: string;
  delta: number;
}

const WATER: Liquid = { name: 'agua', delta: 9800 };
const LIQUIDS: Liquid[] = [WATER, { name: 'agua de mar', delta: 10000 }, { name: 'aceite', delta: 8000 }];

/** Entero o múltiplo de 1/2 como Frac. */
const half = (x: number): Frac => Frac.of(Math.round(x * 2), 2);

const liquidTex = (l: Liquid): string => r`${l.name} (peso específico $\delta = ${fmt.thousands(l.delta)}\ \text{N/m}^{3}$)`;
const thou = (n: number | Frac): string => fmt.thousands(n);
const D = (v: number | Frac): string => fmt.num(typeof v === 'number' ? v : v.toNumber());
const mts = (n: number): string => (n === 1 ? '1 metro' : `${n} metros`);
const m = (v: number | Frac): string => r`${fmt.num(v)}\ \text{m}`;

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

interface Plate {
  W1: number;
  W2: number;
  d0: number;
  d1: number;
}

/** Placa vertical simétrica con ancho W1 a profundidad d0 y W2 a profundidad d1 (ancho lineal entre ambas). */
function plateFigure(p: Plate, alt: string): GraphSpec {
  const { W1, W2, d0, d1 } = p;
  const H = d1 - d0;
  const X = Math.ceil(Math.max(W1, W2) / 2) + 3;
  const Y = Math.ceil(d1) + 1;
  const slant = `-(${d0} + ${H}*(2*abs(x) - ${W1})/(${W2} - ${W1}))`;
  const mn = Math.min(W1, W2);
  const areas: GraphArea[] = [{ expr: '0', expr2: String(-Y), from: -X, to: X, color: 'cian' }];
  if (mn > 0) areas.push({ expr: String(-d0), expr2: String(-d1), from: -mn / 2, to: mn / 2, color: 'naranja' });
  if (W1 > W2) {
    areas.push({ expr: String(-d0), expr2: slant, from: W2 / 2, to: W1 / 2, color: 'naranja' });
    areas.push({ expr: String(-d0), expr2: slant, from: -W1 / 2, to: -W2 / 2, color: 'naranja' });
  } else if (W2 > W1) {
    areas.push({ expr: slant, expr2: String(-d1), from: W1 / 2, to: W2 / 2, color: 'naranja' });
    areas.push({ expr: slant, expr2: String(-d1), from: -W2 / 2, to: -W1 / 2, color: 'naranja' });
  }
  const sx = X - 1.2;
  return graph({
    x: [-X, X],
    y: [-Y, 1],
    equalAspect: true,
    axes: false,
    grid: false,
    areas,
    hlines: [{ at: 0, color: 'azul', label: r`\text{superficie}` }],
    segments: [
      ...(d0 > 0 ? [{ from: [sx, 0] as [number, number], to: [sx, -d0] as [number, number], color: 'verde' as const, label: m(d0) }] : []),
      { from: [sx, -d0], to: [sx, -d1], color: 'rojo', label: m(H) },
    ],
    labels: [
      ...(W1 > 0 ? [{ x: 0, y: -d0 + 0.4, text: m(W1), color: 'naranja' as const }] : []),
      ...(W2 > 0 && W2 !== W1 ? [{ x: 0, y: -d1 - 0.4, text: m(W2), color: 'naranja' as const }] : []),
    ],
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: presión en el fondo y fuerza sobre el fondo                    */
/* -------------------------------------------------------------------------- */

function presionFondo(rng: Rng, level: Level): Problem {
  const liq = level === 1 ? WATER : rng.pick(LIQUIDS);
  const h = rng.int(2, level === 1 ? 5 : 8);
  const cyl = level === 3;
  let area: Frac;
  let areaTex: string;
  let desc: string;
  let areaEx: string;
  let L = 0;
  let W = 0;
  let R = 0;
  if (cyl) {
    R = rng.pick([1, 2, 3]);
    desc = r`cilíndrico de radio $${R}\ \text{m}$`;
    area = fr(R * R);
    areaTex = r`\pi\cdot ${R}^{2}`;
    areaEx = `pi*${R}^2`;
  } else {
    L = rng.int(2, level === 1 ? 5 : 8);
    W = rng.int(2, level === 1 ? 4 : 6);
    desc = r`rectangular, con base de $${L}\ \text{m}$ por $${W}\ \text{m}$,`;
    area = fr(L * W);
    areaTex = r`${L}\cdot ${W}`;
    areaEx = `${L * W}`;
  }
  const P = liq.delta * h;
  const Fcoef = fr(P).mul(area);
  const forceAns = cyl ? ans.exact(ex.pi(Fcoef.n, Fcoef.d), { unit: 'N' }) : ans.num(Fcoef.toNumber(), { unit: 'N' });
  const forceTex = cyl ? fmt.pi(Fcoef.n, Fcoef.d) : thou(Fcoef);
  const X = (cyl ? 2 * R : L) / 2 + 1.5;
  return {
    variant: 'presion-fondo',
    statement: r`Un depósito ${desc} contiene ${liquidTex(liq)} hasta una altura de $${h}\ \text{m}$. Calcula la presión en el fondo, en pascales ($1\ \text{Pa} = 1\ \text{N/m}^{2}$), y la fuerza hidrostática total sobre el fondo, en newtons${cyl ? ' (esta última, exacta en términos de $\\pi$)' : ''}.`,
    figure: graph({
      x: [-X, X],
      y: [-1, h + 1.5],
      equalAspect: true,
      axes: false,
      grid: false,
      areas: [{ expr: String(h), expr2: '0', from: -X + 0.75, to: X - 0.75, color: 'cian' }],
      segments: [
        { from: [-X + 0.75, h + 1], to: [-X + 0.75, 0], color: 'gris' },
        { from: [-X + 0.75, 0], to: [X - 0.75, 0], color: 'gris' },
        { from: [X - 0.75, 0], to: [X - 0.75, h + 1], color: 'gris' },
        { from: [0, 0], to: [0, h], color: 'rojo', label: m(h) },
      ],
      alt: `Corte de un depósito lleno de líquido hasta una altura de ${mts(h)}; una flecha roja marca la profundidad desde la superficie hasta el fondo.`,
    }),
    answer: ans.multi([
      [r`Presión en el fondo (Pa)`, ans.num(P, { unit: 'Pa' })],
      [r`Fuerza sobre el fondo (N)`, forceAns],
    ]),
    oracle: [
      { kind: 'value', expr: `${liq.delta}*${h}`, part: 0 },
      { kind: 'value', expr: `${liq.delta}*${h}*${areaEx}`, part: 1 },
    ],
    calc: true,
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`La presión a una profundidad $h$ es $P = \delta\,h$: solo depende de la profundidad, no de la forma del depósito.`,
      r`La fuerza sobre el fondo es la presión (la misma en todo el fondo) por el área: $F = P\cdot A$.`,
    ],
    solution: [
      step(
        r`La presión hidrostática a la profundidad $h$ es el peso específico por la profundidad. El fondo está a $${h}\ \text{m}$ de la superficie.`,
        r`P = \delta\,h = ${thou(liq.delta)}\cdot ${h} = ${thou(P)}\ \text{Pa}`,
        { prompt: r`¿Cuánto vale la presión en el fondo, en pascales?`, answer: ans.num(P) },
      ),
      step(
        r`Todo el fondo está a la misma profundidad, así que la presión es constante y la fuerza es presión por área.`,
        r`A = ${areaTex}\ \text{m}^{2}${cyl ? '' : r` = ${L * W}\ \text{m}^{2}`}`,
      ),
      step(r`Multiplica.`, r`F = P\cdot A = ${thou(P)}\cdot ${areaTex} = ${forceTex}\ \text{N}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: placa rectangular                                              */
/* -------------------------------------------------------------------------- */

const RECT_INTRO = [
  (w: string, H: string) => r`Una compuerta vertical de una presa es un rectángulo de $${w}\ \text{m}$ de ancho y $${H}\ \text{m}$ de alto.`,
  (w: string, H: string) => r`La ventana vertical de un acuario es un rectángulo de $${w}\ \text{m}$ de ancho y $${H}\ \text{m}$ de alto.`,
  (w: string, H: string) => r`Una placa rectangular vertical de $${w}\ \text{m}$ de ancho y $${H}\ \text{m}$ de alto se sumerge en un estanque.`,
];

function placaRectangular(rng: Rng, level: Level): Problem {
  const liq = level === 1 ? WATER : rng.pick(LIQUIDS);
  const d0n = level === 1 ? 0 : level === 2 ? rng.int(1, 4) : rng.int(0, 6) / 2 + (rng.bool(0.5) ? 0 : 1);
  const wn = level === 3 ? rng.int(2, 6) + (rng.bool() ? 0.5 : 0) : rng.int(2, 6);
  const Hn = level === 3 ? rng.int(2, 5) + (rng.bool() ? 0.5 : 0) : rng.int(2, 5);
  const d0 = half(d0n);
  const w = half(wn);
  const H = half(Hn);
  const d1 = d0.add(H);
  const I = w.mul(d1.mul(d1).sub(d0.mul(d0))).div(2); // ∫ h·w dh
  const F = I.mul(liq.delta);
  const d1n = d1.toNumber();

  const traps: { answer: string; message: string }[] = [];
  const pushTrap = (v: Frac, message: string): void => {
    if (v.isInt() && !v.equals(F) && !v.isZero()) traps.push({ answer: String(v.toNumber()), message });
  };
  pushTrap(w.mul(H).mul(d1).mul(liq.delta), r`Usaste la presión del borde **inferior** para toda la placa. La presión crece con la profundidad, así que hay que integrar (o usar la presión del centro).`);
  if (d0n > 0) pushTrap(w.mul(H).mul(H).div(2).mul(liq.delta), r`Integraste de $0$ a la altura de la placa: olvidaste que $h$ es la profundidad **desde la superficie**, así que los límites son $${D(d0)}$ y $${D(d1)}$.`);

  return {
    variant: 'placa-rectangular',
    statement: r`${rng.pick(RECT_INTRO)(D(w), D(H))} ${d0n === 0 ? 'Su borde superior está justo en la superficie del líquido.' : r`Su borde superior está a $${D(d0)}\ \text{m}$ por debajo de la superficie.`} El líquido es ${liquidTex(liq)}. Calcula la fuerza hidrostática total sobre la placa. Escribe el resultado en newtons.`,
    figure: plateFigure({ W1: wn, W2: wn, d0: d0n, d1: d1n }, `Rectángulo naranja sumergido en un líquido azul claro, con su borde superior a ${mts(d0n)} de la superficie, ${mts(wn)} de ancho y ${mts(Hn)} de alto.`),
    answer: ans.num(F.toNumber(), { unit: 'N' }),
    oracle: { kind: 'integral', f: `${liq.delta}*x*${wn}`, a: d0n, b: d1n },
    traps,
    calc: true,
    seconds: level === 1 ? 90 : level === 2 ? 120 : 150,
    hints: [
      r`Mide la profundidad $h$ hacia abajo desde la superficie. Una franja a la profundidad $h$ y grosor $\dd h$ tiene área $w\,\dd h$ y soporta una presión $\delta\,h$, así que $\dd F = \delta\,h\,w\,\dd h$.`,
      r`El ancho $w = ${D(w)}$ es constante. Integra $\delta\,w\,h$ desde $h = ${D(d0)}$ hasta $h = ${D(d1)}$.`,
    ],
    solution: [
      step(
        r`Elige $h$ como la profundidad medida hacia abajo desde la superficie. A la profundidad $h$ la presión es $\delta\,h$.`,
        r`P(h) = ${thou(liq.delta)}\,h`,
      ),
      step(
        r`Una franja horizontal a la profundidad $h$, de grosor $\dd h$, tiene ancho $w = ${D(w)}$ y área $${D(w)}\,\dd h$. La presión es casi constante en ella, así que su fuerza es presión por área.`,
        r`\dd F = ${thou(liq.delta)}\,h\cdot ${D(w)}\,\dd h`,
      ),
      step(
        r`Suma todas las franjas: integra desde el borde superior ($h = ${D(d0)}$) hasta el inferior ($h = ${D(d1)}$).`,
        r`F = ${thou(liq.delta)}\cdot ${D(w)}\int_{${D(d0)}}^{${D(d1)}} h\,\dd h = ${thou(liq.delta * wn)}\left[\frac{h^{2}}{2}\right]_{${D(d0)}}^{${D(d1)}}`,
      ),
      step(
        r`Evalúa la antiderivada en los límites.`,
        r`\frac{${D(d1)}^{2} - ${D(d0)}^{2}}{2} = ${D(d1.mul(d1).sub(d0.mul(d0)).div(2))}`,
        { prompt: r`¿Cuánto vale $\dfrac{${D(d1)}^{2} - ${D(d0)}^{2}}{2}$?`, answer: ans.num(d1.mul(d1).sub(d0.mul(d0)).div(2).toNumber()) },
      ),
      step(
        r`Multiplica por la constante.`,
        r`F = ${thou(liq.delta * wn)}\cdot ${D(d1.mul(d1).sub(d0.mul(d0)).div(2))} = ${thou(F)}\ \text{N}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: placa triangular o trapezoidal (ancho lineal)                  */
/* -------------------------------------------------------------------------- */

type Shape = 'triangulo-abajo' | 'triangulo-arriba' | 'trapecio';

function placaLineal(rng: Rng, level: Level): Problem {
  const liq = level === 1 ? WATER : rng.pick(LIQUIDS);
  let shape: Shape = 'triangulo-abajo';
  let W1 = 4;
  let W2 = 0;
  let d0 = 0;
  let H = 3;
  let F = fr(0);
  let poly = Poly.of(1, 0, 0);
  let s = fr(0);
  let c0 = fr(0);
  for (let i = 0; i < 300; i++) {
    shape = level === 2 ? rng.pick(['triangulo-abajo', 'triangulo-arriba']) : rng.pick(['triangulo-abajo', 'triangulo-arriba', 'trapecio', 'trapecio']);
    H = rng.int(2, 6);
    d0 = rng.int(0, level === 2 ? 3 : 4);
    if (shape === 'triangulo-abajo') {
      W1 = rng.int(2, 8);
      W2 = 0;
    } else if (shape === 'triangulo-arriba') {
      W1 = 0;
      W2 = rng.int(2, 8);
    } else {
      [W1, W2] = rng.distinctInts(2, 1, 8);
    }
    s = fr(W2 - W1, H);
    c0 = fr(W1).sub(s.mul(d0));
    poly = Poly.of(s, c0, 0);
    F = defInt(poly, d0, d0 + H).mul(liq.delta);
    if (F.isInt() && F.toNumber() < 800000) break;
  }
  const d1 = d0 + H;
  const wPoly = Poly.of(s, c0);
  const I = defInt(poly, d0, d1);
  const desc =
    shape === 'triangulo-abajo'
      ? r`un triángulo isósceles con la base horizontal de $${W1}\ \text{m}$ en la parte superior y el vértice hacia abajo; su altura es de $${H}\ \text{m}$`
      : shape === 'triangulo-arriba'
        ? r`un triángulo isósceles con el vértice hacia arriba y la base horizontal de $${W2}\ \text{m}$ en la parte inferior; su altura es de $${H}\ \text{m}$`
        : r`un trapecio isósceles con la base superior de $${W1}\ \text{m}$, la base inferior de $${W2}\ \text{m}$ y altura de $${H}\ \text{m}$`;
  const topWhere = d0 === 0 ? 'La parte más alta de la placa está justo en la superficie.' : r`La parte más alta de la placa está a $${d0}\ \text{m}$ bajo la superficie.`;
  const wEx = `(${s.toExpr()})*x + (${c0.toExpr()})`;
  const wTex = wPoly.toLatex('h');
  const prodTex = poly.toLatex('h');
  const antiTex = poly.integ().toLatex('h');
  const area = defInt(wPoly, d0, d1);
  const traps: { answer: string; message: string }[] = [];
  const addTrap = (v: Frac, message: string): void => {
    if (v.isInt() && !v.equals(F) && !v.isZero()) traps.push({ answer: String(v.toNumber()), message });
  };
  addTrap(area.mul(liq.delta), r`Olvidaste el factor $h$ de la presión: integraste $\delta\,w(h)\,\dd h$, que no es una fuerza. La fuerza de cada franja es $\delta\,h\cdot w(h)\,\dd h$.`);
  addTrap(area.mul(d1).mul(liq.delta), r`Usaste la presión del punto más profundo para toda la placa. La presión crece con $h$, así que hay que integrar.`);
  return {
    variant: 'placa-lineal',
    statement: r`Una placa vertical tiene forma de ${desc}. ${topWhere} El líquido es ${liquidTex(liq)}. Calcula la fuerza hidrostática total sobre una de sus caras. Escribe el resultado en newtons.`,
    figure: plateFigure({ W1, W2, d0, d1 }, shape === 'trapecio' ? `Trapecio naranja sumergido en un líquido azul claro, con la base superior de ${mts(W1)} a ${mts(d0)} de la superficie y la base inferior de ${mts(W2)}.` : shape === 'triangulo-abajo' ? `Triángulo naranja con la base arriba y el vértice abajo, sumergido en un líquido azul claro; la base mide ${mts(W1)} y su altura ${mts(H)}.` : `Triángulo naranja con el vértice arriba y la base abajo, sumergido en un líquido azul claro; la base mide ${mts(W2)} y su altura ${mts(H)}.`),
    answer: ans.num(F.toNumber(), { unit: 'N' }),
    oracle: { kind: 'integral', f: `${liq.delta}*x*(${wEx})`, a: d0, b: d1 },
    traps,
    calc: true,
    seconds: level === 2 ? 170 : 210,
    hints: [
      r`El ancho de la placa cambia con la profundidad. Encuentra $w(h)$: es una función lineal que pasa por los dos anchos conocidos (en $h = ${d0}$ y en $h = ${d1}$).`,
      r`La fuerza sobre una franja es $\dd F = \delta\,h\,w(h)\,\dd h$. Sustituye $w(h)$, desarrolla el producto $h\,w(h)$ e integra de $h = ${d0}$ a $h = ${d1}$.`,
    ],
    solution: [
      step(
        r`Toma $h$ como la profundidad desde la superficie. El ancho es lineal: vale $${W1}$ en $h = ${d0}$ y $${W2}$ en $h = ${d1}$, así que la pendiente es $\frac{${W2} - ${W1}}{${H}} = ${fmt.num(s)}$.`,
        r`w(h) = ${wTex}`,
        { prompt: r`Si $h$ es la profundidad bajo la superficie, ¿cuál es el ancho $w(h)$ de la placa en función de $h$?`, answer: ans.expr(wPoly.toExpr('h'), { vars: ['h'] }) },
      ),
      step(
        r`La franja a la profundidad $h$ tiene área $w(h)\,\dd h$ y presión $\delta\,h$. Suma desde $h = ${d0}$ hasta $h = ${d1}$ y desarrolla el producto.`,
        r`F = ${thou(liq.delta)}\int_{${d0}}^{${d1}} h\,\left(${wTex}\right)\dd h = ${thou(liq.delta)}\int_{${d0}}^{${d1}} \left(${prodTex}\right)\dd h`,
      ),
      step(
        r`Integra término a término (sin la constante) y evalúa en los límites.`,
        r`\left[${antiTex}\right]_{${d0}}^{${d1}} = ${fmt.num(I)}`,
        { prompt: r`¿Cuánto vale la integral $\int_{${d0}}^{${d1}} h\,w(h)\,\dd h$?`, answer: ans.frac(I) },
      ),
      step(r`Multiplica por el peso específico.`, r`F = ${thou(liq.delta)}\cdot ${fmt.num(I)} = ${thou(F)}\ \text{N}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: placa circular                                                 */
/* -------------------------------------------------------------------------- */

function placaCircular(rng: Rng, level: Level): Problem {
  const liq = level === 2 ? WATER : rng.pick(LIQUIDS);
  const R = level === 2 ? rng.pick([1, 2]) : rng.pick([1, 1.5, 2, 2.5]);
  const gap = level === 2 ? rng.int(1, 4) : rng.int(0, 4) / 2 + 0.5;
  const c = half(R).add(half(gap)).toNumber(); // profundidad del centro > radio
  const Rf = half(R);
  const cf = half(c);
  const coef = Rf.mul(Rf).mul(cf).mul(liq.delta); // F = coef·π
  const circ = `${R}`;
  const sx = Math.max(R, 1) + 1.2;
  const X = Math.ceil(R) + 3;
  const Y = Math.ceil(c + R) + 1;
  return {
    variant: 'placa-circular',
    statement: r`Una ventana circular de observación, de radio $${fmt.num(R)}\ \text{m}$, está en una pared vertical de un tanque. Su centro está a $${fmt.num(c)}\ \text{m}$ por debajo de la superficie del líquido, que es ${liquidTex(liq)}. Calcula la fuerza hidrostática sobre la ventana. Da el valor exacto, en newtons y en términos de $\pi$.`,
    figure: graph({
      x: [-X, X],
      y: [-Y, 1],
      equalAspect: true,
      axes: false,
      grid: false,
      areas: [{ expr: '0', expr2: String(-Y), from: -X, to: X, color: 'cian' }],
      implicit: [{ expr: `x^2 + (y + ${c})^2 - ${R * R}`, color: 'naranja' }],
      hlines: [{ at: 0, color: 'azul', label: r`\text{superficie}` }],
      segments: [
        { from: [sx + 0.5, 0], to: [sx + 0.5, -c], color: 'verde', label: m(c) },
        { from: [0, -c], to: [R, -c], color: 'rojo', label: m(R) },
      ],
      points: [{ x: 0, y: -c, color: 'rojo' }],
      alt: `Círculo naranja de radio ${mts(R)} sumergido en un líquido azul claro, con su centro a ${mts(c)} de la superficie.`,
    }),
    answer: ans.exact(ex.pi(coef.n, coef.d), { unit: 'N' }),
    oracle: { kind: 'integral', f: `${liq.delta}*x*2*sqrt(${circ}^2 - (x - ${c})^2)`, a: c - R, b: c + R },
    traps: [
      {
        answer: ex.pi(Rf.mul(Rf).mul(half(c + R)).mul(liq.delta).n, Rf.mul(Rf).mul(half(c + R)).mul(liq.delta).d),
        message: r`Usaste la presión del borde inferior de la ventana. La fuerza equivale a la presión en el **centro** (profundidad $${fmt.num(c)}$) por el área.`,
      },
    ],
    calc: true,
    seconds: level === 2 ? 150 : 180,
    hints: [
      r`A la profundidad $h$, el ancho de la ventana es $w(h) = 2\sqrt{r^{2} - (h - c)^{2}}$, con $c$ la profundidad del centro.`,
      r`Cambia de variable a $u = h - c$ (distancia vertical al centro): $h = c + u$ y $u$ va de $-r$ a $r$. Una integral vale $\pi r^{2}$ (el área del círculo) y la otra es impar.`,
    ],
    solution: [
      step(
        r`Toma $h$ como la profundidad. A esa profundidad, la franja horizontal de la ventana es una cuerda del círculo, de ancho:`,
        r`w(h) = 2\sqrt{${fmt.num(R * R)} - (h - ${fmt.num(c)})^{2}}`,
      ),
      step(
        r`La fuerza es la suma de $\delta\,h\,w(h)\,\dd h$ para $h$ desde $${fmt.num(c - R)}$ hasta $${fmt.num(c + R)}$. Para simplificar, usa $u = h - ${fmt.num(c)}$ (entonces $h = ${fmt.num(c)} + u$, y $u$ va de $-${fmt.num(R)}$ a $${fmt.num(R)}$).`,
        r`F = ${thou(liq.delta)}\int_{-${fmt.num(R)}}^{${fmt.num(R)}} \left(${fmt.num(c)} + u\right)\,2\sqrt{${fmt.num(R * R)} - u^{2}}\,\dd u`,
      ),
      step(
        r`Separa en dos integrales. La primera es $${fmt.num(c)}$ por el área del círculo (porque $\int_{-r}^{r} 2\sqrt{r^{2} - u^{2}}\,\dd u$ es el área de un círculo de radio $r$); la segunda es una integral de una función **impar** en un intervalo simétrico, y vale $0$.`,
        r`F = ${thou(liq.delta)}\left[${fmt.num(c)}\cdot \pi\cdot ${fmt.num(R)}^{2} + 0\right]`,
        { prompt: r`¿Cuánto vale $\int_{-${fmt.num(R)}}^{${fmt.num(R)}} 2\sqrt{${fmt.num(R * R)} - u^{2}}\,\dd u$? (el área de un círculo de radio $${fmt.num(R)}$, exacta)`, answer: ans.exact(ex.pi(Rf.mul(Rf).n, Rf.mul(Rf).d)) },
      ),
      step(r`Multiplica.`, r`F = ${thou(liq.delta)}\cdot ${c}\cdot ${R * R}\,\pi = ${fmt.pi(coef.n, coef.d)}\ \text{N}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'mas-aplicaciones-integral/presion-hidrostatica',

  lesson: {
    intro: r`Un líquido en reposo empuja contra todo lo que toca, y ese empuje crece con la profundidad: a la profundidad $h$ la **presión** es $P = \delta\,h$, con $\delta$ el peso específico del líquido. Si la placa es horizontal, la fuerza es simplemente $P\cdot A$; pero si es vertical, la presión cambia de arriba abajo y hay que **integrar** la presión por el área de franjas horizontales.`,

    visual: {
      text: r`Mide la profundidad $h$ hacia abajo desde la \azul{superficie}. Mira las franjas horizontales de la placa \naranja{naranja}: cada una está a una profundidad casi constante, así que en ella la presión es $\delta\,h$. Su área es el ancho $w(h)$ de la placa a esa profundidad por su grosor $\dd h$:

$$\dd F = \underbrace{\delta\,h}_{\text{presión}}\;\cdot\;\underbrace{\naranja{w(h)}\,\verde{\dd h}}_{\text{área de la franja}}$$

La fuerza total es la suma de todas las franjas, del borde superior ($h = d_{0}$) al inferior ($h = d_{1}$). La segunda figura compara la presión en la parte alta y en la parte baja: abajo es mayor, por eso no basta multiplicar una sola presión por el área.`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-8, 1],
            equalAspect: true,
            axes: false,
            grid: false,
            areas: [
              { expr: '0', expr2: '-8', from: -5, to: 5, color: 'cian' },
              { expr: '-2', expr2: '-6', from: -2, to: 2, color: 'naranja' },
            ],
            hlines: [{ at: 0, color: 'azul', label: r`\text{superficie}` }],
            segments: [
              { from: [-2, -4], to: [2, -4], color: 'verde', label: r`\dd h` },
              { from: [3.6, 0], to: [3.6, -4], color: 'rojo', label: r`h` },
            ],
            labels: [{ x: 0, y: -3.2, text: r`w`, color: 'naranja' }],
            alt: 'Un rectángulo naranja sumergido en un líquido azul claro. Una franja delgada verde atraviesa el rectángulo a cierta profundidad, y una flecha roja mide la distancia desde la superficie hasta esa franja.',
          }),
          caption: r`La franja \verde{$\dd h$} está a la profundidad \rojo{$h$}: su fuerza es $\delta\,\rojo{h}\cdot w\,\verde{\dd h}$.`,
        },
        {
          figure: graph({
            x: [0, 6],
            y: [-6, 1],
            axes: false,
            grid: false,
            segments: [
              { from: [0.5, 0], to: [0.5, -5], color: 'gris' },
              { from: [0.5, -1], to: [1.5, -1], color: 'verde', arrow: true, label: r`P = \delta\cdot 1` },
              { from: [0.5, -2.5], to: [3, -2.5], color: 'naranja', arrow: true, label: r`P = \delta\cdot 2.5` },
              { from: [0.5, -4.5], to: [5, -4.5], color: 'rojo', arrow: true, label: r`P = \delta\cdot 4.5` },
            ],
            hlines: [{ at: 0, color: 'azul', label: r`\text{superficie}` }],
            alt: 'Una pared vertical con tres flechas horizontales que apuntan hacia la derecha; las flechas son más largas conforme están más profundas, para indicar que la presión aumenta con la profundidad.',
          }),
          caption: r`Las flechas crecen con la profundidad: la presión es proporcional a $h$.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando te sumerges en una alberca, sientes más presión en los oídos entre más profundo bajas. La presión es el peso específico del líquido por la profundidad. Cuanto más abajo, más presión. ' +
        'Si la placa fuera horizontal, como el fondo de la alberca, toda ella está a la misma profundidad y la fuerza es presión por área. Pero una compuerta vertical tiene arriba poca presión y abajo mucha. ' +
        'Entonces la cortamos en tiras horizontales muy delgadas. Cada tira está casi a una sola profundidad. Su fuerza es la presión, peso específico por profundidad, multiplicada por su área, que es el ancho por el grosor. ' +
        'Sumas todas las tiras con una integral, desde el borde de arriba hasta el de abajo, midiendo siempre la profundidad desde la superficie. ' +
        'Y un truco de comprobación: la fuerza total es la presión en el centro de la placa por su área completa. Si tu resultado no cuadra con eso, revisa tus límites.',
      mnemonic: 'Presión es peso específico por profundidad; fuerza es presión por área, tira por tira.',
      selfTalk: '¿Por qué no puedes multiplicar una sola presión por el área de una compuerta vertical, pero sí lo puedes hacer con el fondo horizontal de un tanque?',
    },

    reading: {
      text: r`**Definición.** En un líquido en reposo de peso específico $\delta$ (en N/m³), la **presión** a la profundidad $h$ es $P = \delta\,h$. El peso específico es $\delta = \rho\,g$ (densidad por gravedad); para el agua, $\delta \approx 9800\ \text{N/m}^{3}$. La **fuerza hidrostática** sobre una superficie plana horizontal a profundidad $h$ y área $A$ es $F = P\,A$.

Para una placa **vertical** sumergida que ocupa las profundidades $h = a$ a $h = b$, con ancho $w(h)$ a la profundidad $h$:

$$F = \int_{a}^{b} \delta\,h\,w(h)\,\dd h .$$

**Procedimiento.**

1. Fija $h$ como la profundidad medida hacia abajo desde la superficie del líquido.
2. Encuentra $w(h)$, el ancho de la placa a la profundidad $h$ (por semejanza de triángulos o con la ecuación de la curva).
3. Plantea $\dd F = \delta\,h\,w(h)\,\dd h$ y los límites $h = a$ y $h = b$.
4. Integra, evalúa y escribe la unidad (N si $\delta$ está en N/m³ y las longitudes en m).

**Notas.**

- Para una placa plana completamente sumergida, $F = \delta\,\bar{h}\,A$, con $\bar{h}$ la profundidad de su centroide: sirve para comprobar el resultado.
- La presión no depende de la forma del recipiente, solo de la profundidad.
- Si el eje $y$ se mide hacia arriba, la profundidad es $h = (\text{nivel de la superficie}) - y$; no mezcles ambos sistemas.`,
      terms: [
        { term: 'Peso específico', def: r`Peso por unidad de volumen del líquido, $\delta = \rho g$ (N/m³).` },
        { term: 'Presión hidrostática', def: r`Fuerza por unidad de área a la profundidad $h$: $P = \delta h$ (Pa = N/m²).` },
        { term: 'Fuerza hidrostática', def: r`Fuerza total del líquido sobre una superficie: $F = \int \delta\,h\,w(h)\,\dd h$.` },
      ],
    },

    kinesthetic: {
      activity: r`Sumerge una compuerta rectangular de $2\ \text{m}$ de ancho y $2\ \text{m}$ de alto y mueve el deslizador $d$ (la profundidad de su borde superior). **Predice** antes de mover: si bajas la compuerta al doble de profundidad, ¿la fuerza se duplica? Anota la fuerza para $d = 0$, $d = 1$ y $d = 3$. Luego comprueba que $F = \delta\cdot(\text{profundidad del centro})\cdot(\text{área})$ da lo mismo que la integral. ¿Qué observas en cómo cambia $F$ cada metro que bajas?`,
      explore: {
        params: [{ name: 'd', label: 'd', min: 0, max: 6, step: 0.5, value: 1 }],
        graph: graph({
          x: [-5, 5],
          y: [-10, 1],
          equalAspect: true,
          axes: false,
          grid: false,
          areas: [{ expr: '0', expr2: '-10', from: -5, to: 5, color: 'cian' }],
          segments: [
            { from: [-1, '-d'], to: [1, '-d'], color: 'naranja' },
            { from: [-1, '-d-2'], to: [1, '-d-2'], color: 'naranja' },
            { from: [-1, '-d'], to: [-1, '-d-2'], color: 'naranja' },
            { from: [1, '-d'], to: [1, '-d-2'], color: 'naranja' },
            { from: [3.5, 0], to: [3.5, '-d'], color: 'verde' },
          ],
          hlines: [{ at: 0, color: 'azul', label: r`\text{superficie}` }],
          alt: 'Un rectángulo naranja de dos metros de ancho y dos de alto, sumergido en un líquido azul claro; el deslizador cambia la profundidad a la que está su borde superior.',
        }),
        readouts: [
          { label: r`Fuerza (N): $F = 9800\cdot 2\cdot\dfrac{(d+2)^{2} - d^{2}}{2}$`, expr: '9800*2*((d + 2)^2 - d^2)/2', decimals: 0 },
          { label: r`Profundidad del centro (m)`, expr: 'd + 1', decimals: 1 },
          { label: r`Comprobación: $\delta\,\bar{h}\,A$ (N)`, expr: '9800*(d + 1)*4', decimals: 0 },
        ],
        prompt: r`El borde superior está a \verde{$d$} metros de la superficie. Observa que las dos lecturas de fuerza coinciden siempre.`,
      },
    },

    formulas: [
      r`P = \delta\,h`,
      r`F = P\,A \quad (\text{placa horizontal})`,
      r`F = \int_{a}^{b} \delta\,h\,w(h)\,\dd h \quad (\text{placa vertical})`,
      r`F = \delta\,\bar{h}\,A`,
    ],

    mistakes: [
      {
        wrong: r`$F = \delta\,h_{\text{fondo}}\cdot A$ para una compuerta vertical`,
        right: r`$F = \int_{a}^{b} \delta\,h\,w(h)\,\dd h$`,
        why: r`La presión no es la misma en toda la placa: crece con la profundidad. Usar la presión del borde inferior sobreestima la fuerza.`,
      },
      {
        wrong: r`Integrar de $0$ a la altura $H$ de la placa cuando su borde superior está a $d > 0$ bajo la superficie`,
        right: r`Integrar de $h = d$ a $h = d + H$`,
        why: r`$h$ es la profundidad desde la **superficie**, no desde el borde de la placa. Dibuja la superficie y marca los dos límites sobre ese eje.`,
      },
      {
        wrong: r`Olvidar el factor $h$ y calcular $F = \int \delta\,w(h)\,\dd h$`,
        right: r`$F = \int \delta\,h\,w(h)\,\dd h$`,
        why: r`Sin $h$ no hay presión: $\delta\,w\,\dd h$ da newtons por metro, no newtons. La fuerza sobre cada franja es la presión $\delta\,h$ por su área.`,
      },
    ],

    realWorld: r`Los ingenieros usan estas integrales para diseñar presas, compuertas de canales, ventanas de acuarios y submarinos: calculan cuánta fuerza debe soportar cada pared antes de decidir el espesor y los materiales.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const opts: Variant[] = level === 1 ? ['presion-fondo', 'placa-rectangular'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(opts);
    switch (v) {
      case 'placa-rectangular':
        return placaRectangular(rng, level);
      case 'placa-lineal':
        return placaLineal(rng, level === 1 ? 2 : level);
      case 'placa-circular':
        return placaCircular(rng, level === 1 ? 2 : level);
      default:
        return presionFondo(rng, level);
    }
  },
});
