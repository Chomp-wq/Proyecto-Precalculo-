/**
 * Trabajo de una fuerza variable: W = ∫ F(x) dx, con resortes (ley de Hooke),
 * cables que se suben y bombeo de líquidos por rebanadas.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';
import { bodyTex, bracketTex, defInt, fr, windowOf } from './_aplicaciones-integral-b';

const VARIANTS = ['fuerza-variable', 'resorte', 'cable', 'bombeo'] as const;
type Variant = (typeof VARIANTS)[number];

/** Peso específico del agua (N/m³). */
const DELTA = 9800;

/** Trampa numérica en texto plano. */
const numStr = (v: number): string => String(Number(v.toFixed(4)));

/* -------------------------------------------------------------------------- */
/*  Variante 1: fuerza variable F(x)                                           */
/* -------------------------------------------------------------------------- */

function fuerzaVariable(rng: Rng, level: Level): Problem {
  let F = Poly.of(2, 1);
  let inverse = 0;
  let a = 0;
  let b = 2;
  let W = fr(0);
  for (let i = 0; i < 300; i++) {
    inverse = 0;
    if (level === 1) {
      F = Poly.of(rng.int(1, 5), rng.int(0, 6));
      a = rng.int(0, 2);
      b = a + rng.int(2, 4);
    } else if (level === 2) {
      F = Poly.of(rng.int(1, 3), rng.int(0, 5), rng.int(0, 6));
      a = rng.int(0, 2);
      b = a + rng.int(1, 4);
    } else if (rng.bool(0.5)) {
      inverse = rng.int(2, 24);
      a = rng.int(1, 3);
      b = a + rng.int(1, 6);
    } else {
      F = Poly.of(rng.int(1, 3), rng.int(0, 4), rng.int(0, 6), rng.int(0, 5));
      a = rng.int(0, 2);
      b = a + rng.int(1, 3);
    }
    W = inverse ? fr(inverse).mul(fr(1, a).sub(fr(1, b))) : defInt(F, a, b);
    const okLimit = level === 1 ? W.isInt() : W.d <= (level === 2 ? 3 : 12);
    if (okLimit && !W.isZero() && W.toNumber() < 1500) break;
  }
  const fTex = inverse ? r`\frac{${inverse}}{x^{2}}` : F.toLatex('x');
  const fBody = inverse ? fTex : bodyTex(F, 'x');
  const fExpr = inverse ? `${inverse}/x^2` : F.toExpr('x');
  const H = inverse ? null : F.integ();
  const Hexpr = inverse ? `-${inverse}/x` : H!.toExpr('x');
  const Htex = inverse ? r`-\frac{${inverse}}{x}` : H!.toLatex('x');
  const Hb = inverse ? fr(-inverse, b) : H!.eval(b);
  const Ha = inverse ? fr(-inverse, a) : H!.eval(a);
  const Fb = inverse ? fr(inverse, b * b) : F.eval(b);
  const maxF = Math.max(inverse ? inverse / (a * a) : F.evalNum(a), inverse ? 0 : F.evalNum(b));
  const [, yHi] = windowOf([0, maxF]);

  const figure: Figure = graph({
    x: [Math.max(0, a - 1) - (a === 0 ? 0.5 : 0), b + 1],
    y: [0, yHi],
    fns: [{ expr: fExpr, color: 'verde', domain: [a, b] }],
    areas: [{ expr: fExpr, from: a, to: b, color: 'verde' }],
    xLabel: r`x`,
    yLabel: r`F`,
    alt: `Gráfica de la fuerza F en función de la posición x, entre x igual a ${a} y x igual a ${b}, con el área bajo la curva sombreada.`,
  });

  const traps: { answer: string; message: string }[] = [];
  const addTrap = (v: Frac, message: string): void => {
    if (!v.equals(W) && !v.isZero()) traps.push({ answer: v.toExpr(), message });
  };
  if (a !== 0) addTrap(Hb, r`Solo evaluaste la antiderivada en el límite superior. Hay que restar su valor en $x = ${a}$.`);
  addTrap(Fb.mul(b - a), r`Tratas la fuerza como constante (fuerza final por distancia). Como $F$ cambia con $x$, el trabajo es el área bajo la curva, es decir, una integral.`);

  return {
    variant: 'fuerza-variable',
    statement: r`Una fuerza $F(x) = ${fTex}$ newtons actúa sobre un objeto que se mueve a lo largo del eje $x$ (con $x$ en metros). ¿Cuánto trabajo realiza la fuerza al llevar el objeto de $x = ${a}$ m a $x = ${b}$ m? Escribe el resultado en joules${W.isInt() ? '' : ', como fracción simplificada'}.`,
    figure,
    answer: ans.frac(W, 1, { unit: 'J' }),
    oracle: { kind: 'integral', f: fExpr, a, b },
    traps,
    seconds: 70 + 25 * level,
    hints: [
      r`Cuando la fuerza cambia con la posición, el trabajo es la integral de la fuerza: $W = \int_{${a}}^{${b}} F(x)\,\dd x$.`,
      inverse ? r`Escribe $\frac{${inverse}}{x^{2}} = ${inverse}x^{-2}$ y usa la regla de la potencia.` : r`Integra término a término y evalúa la antiderivada en $x = ${b}$ y en $x = ${a}$.`,
    ],
    solution: [
      step(
        r`La fuerza no es constante, así que el trabajo es la integral de la fuerza respecto a la posición (el área bajo la gráfica de $F$).`,
        r`W = \int_{${a}}^{${b}} F(x)\,\dd x = \int_{${a}}^{${b}} ${fBody}\,\dd x`,
      ),
      step(
        r`Busca una antiderivada de $F$.`,
        r`\int ${fBody}\,\dd x = ${Htex}`,
        { prompt: r`¿Cuál es la antiderivada de $F(x) = ${fTex}$? (no olvides la $C$)`, answer: ans.antiderivative(Hexpr) },
      ),
      step(
        r`Evalúa en los límites: el valor en $x = ${b}$ menos el valor en $x = ${a}$.`,
        r`W = ${bracketTex(Htex, a, b)} = ${fmt.num(Hb)} - ${fmt.paren(Ha)} = ${fmt.num(W)}\ \text{J}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: resorte                                                        */
/* -------------------------------------------------------------------------- */

function resorte(rng: Rng, level: Level): Problem {
  const k = rng.pick([20, 30, 40, 50, 60, 80, 100, 120]);
  let n1 = 0;
  let n2 = rng.int(2, 8);
  const m0 = rng.int(2, 6);
  let n0 = 0;
  if (level >= 2) {
    n1 = rng.int(1, 5);
    n2 = n1 + rng.int(2, 5);
  }
  if (level === 3) n0 = rng.int(2, 6);
  const d = (n: number): string => (n / 10).toFixed(1);
  const F0 = (k * m0) / 10;
  const W100 = (k * (n2 * n2 - n1 * n1)) / 2;
  const W = W100 / 100;
  const s1 = n1 / 10;
  const lo = n1 === 0 ? '0' : d(n1);
  const s2 = n2 / 10;

  let statement: string;
  if (level === 1) {
    statement = r`Un resorte cumple la ley de Hooke con constante $k = ${k}$ N/m. ¿Cuánto trabajo se realiza al estirarlo $${d(n2)}$ m más allá de su longitud natural? Escribe el resultado en joules.`;
  } else if (level === 2) {
    statement = r`Un resorte cumple la ley de Hooke. Una fuerza de $${F0}$ N lo mantiene estirado $${d(m0)}$ m más allá de su longitud natural. ¿Cuánto trabajo se realiza al estirarlo de $${d(n1)}$ m a $${d(n2)}$ m más allá de su longitud natural? Escribe el resultado en joules.`;
  } else {
    statement = r`Un resorte cumple la ley de Hooke y su longitud natural es de $${d(n0)}$ m. Una fuerza de $${F0}$ N lo mantiene estirado hasta una longitud de $${d(n0 + m0)}$ m. ¿Cuánto trabajo se realiza al estirarlo de una longitud de $${d(n0 + n1)}$ m a una de $${d(n0 + n2)}$ m? Escribe el resultado en joules.`;
  }

  const traps: { answer: string; message: string }[] = [];
  const addTrap = (v: number, message: string): void => {
    if (Math.abs(v - W) > 1e-9 && v > 0) traps.push({ answer: numStr(v), message });
  };
  addTrap(k * s2 * (s2 - s1), r`La fuerza del resorte no es constante: crece con el estiramiento. No basta multiplicar la fuerza final por la distancia; hay que integrar $kx$.`);
  if (level === 3) {
    const l1 = (n0 + n1) / 10;
    const l2 = (n0 + n2) / 10;
    addTrap((k * (l2 * l2 - l1 * l1)) / 2, r`Usaste la longitud total como si fuera el estiramiento. En $F = kx$, $x$ se mide desde la **longitud natural**: resta ${d(n0)} m a cada longitud.`);
  }
  if (level >= 2) addTrap(k * (s2 - s1), r`Falta integrar: la fuerza $kx$ cambia con $x$, así que el trabajo es $\int kx\,\dd x = \frac{1}{2}kx^{2}$, no $k$ por el desplazamiento.`);
  addTrap((k * (n2 * n2 - n1 * n1)) / 100, r`Falta el $\frac{1}{2}$: la antiderivada de $kx$ es $\frac{1}{2}kx^{2}$.`);

  const kStep =
    level === 1
      ? step(r`La ley de Hooke dice que la fuerza para mantener el resorte estirado $x$ metros es $F(x) = kx$, donde $x$ se mide **desde la longitud natural**. Aquí $k$ ya es dato.`, r`F(x) = ${k}x`)
      : step(
          r`La ley de Hooke dice que $F(x) = kx$, con $x$ medido **desde la longitud natural**. Con la fuerza dada encuentra $k$.`,
          r`k = \frac{F}{x} = \frac{${F0}}{${d(m0)}} = ${k}\ \text{N/m}`,
          { prompt: r`¿Cuánto vale la constante $k$ (en N/m)?`, answer: ans.num(k) },
        );
  const solution = [
    kStep,
    ...(level === 3
      ? [
          step(
            r`Convierte las longitudes en estiramientos: resta la longitud natural.`,
            r`x_1 = ${d(n0 + n1)} - ${d(n0)} = ${d(n1)}, \qquad x_2 = ${d(n0 + n2)} - ${d(n0)} = ${d(n2)}`,
            { prompt: r`¿Cuánto vale el estiramiento final $x_2$ (en m)?`, answer: ans.num(s2) },
          ),
        ]
      : []),
    step(
      r`El trabajo es la integral de la fuerza entre los estiramientos inicial y final.`,
      r`W = \int_{${lo}}^{${d(n2)}} ${k}x\,\dd x = ${k} \left[ \frac{x^{2}}{2} \right]_{${lo}}^{${d(n2)}}`,
    ),
    step(
      r`Evalúa y calcula.`,
      n1 === 0
        ? r`W = \frac{${k}}{2}\left( ${d(n2)} \right)^{2} = ${fmt.num(W)}\ \text{J}`
        : r`W = \frac{${k}}{2}\left( ${d(n2)}^{2} - ${d(n1)}^{2} \right) = ${fmt.num(W)}\ \text{J}`,
      { prompt: r`Con los estiramientos inicial $x_1 = ${lo}$ y final $x_2 = ${d(n2)}$ (en m), ¿cuánto vale $x_2^{2} - x_1^{2}$?`, answer: ans.num(Number(((n2 * n2 - n1 * n1) / 100).toFixed(4))) },
    ),
  ];

  return {
    variant: 'resorte',
    statement,
    answer: ans.num(W, { unit: 'J' }),
    oracle: { kind: 'integral', f: `${k}*x`, a: s1, b: s2 },
    traps,
    seconds: 80 + 25 * level,
    calc: true,
    hints: [
      level === 1
        ? r`El trabajo es $\int F(x)\,\dd x$ con $F(x) = kx$, desde el estiramiento inicial (cero) hasta el final.`
        : r`Primero encuentra $k$ con $F = kx$. Después integra $kx$ entre el estiramiento inicial y el final.`,
      level === 3 ? r`Recuerda que $x$ es el estiramiento desde la longitud natural, no la longitud total del resorte.` : r`$\int kx\,\dd x = \frac{1}{2}kx^{2}$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cable que se sube                                              */
/* -------------------------------------------------------------------------- */

function cable(rng: Rng, level: Level): Problem {
  const L = rng.pick(level === 1 ? [6, 8, 10, 12] : [8, 10, 12, 15, 20]);
  const w = rng.int(2, 6);
  const h = level === 1 ? L : 2 * rng.int(Math.ceil(L / 6), Math.floor((L - 1) / 2));
  const P = level === 3 ? rng.int(2, 8) * 5 : 0;
  // Fuerza al subir el cable y m: w (L − y) + P
  const force = Poly.of(-w, w * L + P);
  const W = defInt(force, 0, h);
  const all = h === L;

  const traps: { answer: string; message: string }[] = [];
  const addTrap = (v: Frac, message: string): void => {
    if (!v.equals(W) && !v.isZero()) traps.push({ answer: v.toExpr(), message });
  };
  addTrap(fr((w * L + P) * h), r`Tomaste el peso inicial como constante. Al subir el cable, la parte que cuelga **disminuye**, y la fuerza también.`);
  addTrap(fr(w * h * h, 2).add(fr(P * h)), r`El peso del cable que cuelga a la altura $y$ es $w(L - y)$, no $w\,y$: es lo que **queda** colgando, no lo que ya subiste.`);

  const hasLoad = P > 0;
  const loadText = hasLoad ? ` y lleva atado en su extremo inferior un objeto de $${P}$ N` : '';
  const goal = all
    ? 'subir todo el cable hasta la azotea'
    : `subir $${h}$ m de cable hasta la azotea (es decir, el extremo inferior sube $${h}$ m)`;

  const forceTex = hasLoad ? r`F(y) = ${w}(${L} - y) + ${P}` : r`F(y) = ${w}(${L} - y)`;

  return {
    variant: 'cable',
    statement: r`Un cable uniforme de $${L}$ m de largo pesa $${w}$ N por cada metro${loadText}. Cuelga verticalmente desde la orilla de una azotea. ¿Cuánto trabajo se necesita para ${goal}? Escribe el resultado en joules.`,
    answer: ans.frac(W, 1, { unit: 'J' }),
    oracle: { kind: 'integral', f: `${w}*(${L} - y) + ${P}`, var: 'y', a: 0, b: h },
    traps,
    seconds: 80 + 25 * level,
    hints: [
      r`Llama $y$ a los metros de cable que ya subiste. La fuerza en ese momento es el peso de lo que todavía cuelga${hasLoad ? ' más el del objeto' : ''}.`,
      r`El trabajo es $\int_0^{${h}} F(y)\,\dd y$, con $F(y)$ el peso colgante.`,
    ],
    solution: [
      step(
        r`Sea $y$ la cantidad de cable (en m) que ya subiste. Quedan colgando $${L} - y$ m, que pesan $${w}(${L} - y)$ N${hasLoad ? r`, más el objeto de $${P}$ N` : ''}. Esa es la fuerza necesaria en ese instante.`,
        forceTex,
        { prompt: r`¿Qué fuerza (en N) hace falta al empezar a subir, con todo el cable colgando?`, answer: ans.num(w * L + P) },
      ),
      step(
        r`La fuerza cambia con $y$, así que el trabajo es la integral de $F$ desde $y = 0$ hasta $y = ${h}$.`,
        r`W = \int_{0}^{${h}} \left( ${force.toLatex('y')} \right) \dd y`,
      ),
      step(
        r`Integra y evalúa.`,
        r`W = ${bracketTex(force.integ().toLatex('y'), 0, h)} = ${fmt.num(W)}\ \text{J}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: bombeo de líquidos                                             */
/* -------------------------------------------------------------------------- */

type TankKind = 'caja' | 'cilindro' | 'cono';

interface Tank {
  kind: TankKind;
  /** Semianchura máxima del dibujo (m). */
  half: number;
  H: number;
  /** Profundidad del agua. */
  D: number;
  /** Altura de la salida sobre el borde superior. */
  d: number;
}

function tankFigure(t: Tank): Figure {
  const { kind, half, H, D, d } = t;
  const T = H + d;
  const y0 = D * 0.45;
  const dy = Math.max(0.15, H * 0.05);
  const walls =
    kind === 'cono'
      ? [
          { from: [0, 0] as [number, number], to: [-half, H] as [number, number], color: 'gris' as const },
          { from: [0, 0] as [number, number], to: [half, H] as [number, number], color: 'gris' as const },
        ]
      : [
          { from: [-half, H] as [number, number], to: [-half, 0] as [number, number], color: 'gris' as const },
          { from: [-half, 0] as [number, number], to: [half, 0] as [number, number], color: 'gris' as const },
          { from: [half, 0] as [number, number], to: [half, H] as [number, number], color: 'gris' as const },
        ];
  const sliceHalf = kind === 'cono' ? (half * y0) / H : half;
  return graph({
    x: [-half - 1.5, half + 1.5],
    y: [-0.8, T + 1.2],
    axes: false,
    grid: false,
    equalAspect: true,
    areas: [
      kind === 'cono'
        ? { expr: `${D}`, expr2: `${H / half}*abs(x)`, from: -half, to: half, color: 'azul' as const }
        : { expr: `${D}`, expr2: '0', from: -half, to: half, color: 'azul' as const },
      { expr: `${y0 + dy}`, expr2: `${y0}`, from: -sliceHalf, to: sliceHalf, color: 'naranja' as const },
    ],
    segments: [
      ...walls,
      { from: [half * 0.55, y0 + dy], to: [half * 0.55, T], color: 'rojo', arrow: true, label: r`\text{distancia}` },
    ],
    hlines: [{ at: T, dashed: true, color: 'gris' }],
    labels: [{ x: -half * 0.5, y: y0 + 0.5 * dy, text: r`\dd y`, color: 'naranja' }],
    alt: `Tanque ${kind === 'caja' ? 'rectangular' : kind === 'cilindro' ? 'cilíndrico' : 'cónico con el vértice abajo'} visto de lado, con agua azul, una rebanada horizontal naranja y una flecha roja que va de la rebanada al nivel de salida.`,
  });
}

function bombeo(rng: Rng, level: Level): Problem {
  let kind: TankKind;
  let H: number;
  let D: number;
  let d: number;
  let R = 0;
  let len = 0;
  let wid = 0;
  if (level === 1) {
    kind = 'caja';
    len = rng.int(2, 4);
    wid = rng.int(2, 3);
    H = rng.int(2, 4);
    D = H;
    d = 0;
  } else if (level === 2) {
    kind = 'cilindro';
    R = rng.int(1, 3);
    H = rng.pick([2, 4, 6]);
    D = H;
    d = rng.pick([0, 1, 2]);
  } else if (rng.bool(0.5)) {
    kind = 'cono';
    R = rng.pick([1, 2, 3, 4]);
    H = rng.pick([3, 6]);
    D = H;
    d = 0;
    if ((R * H) % 3 !== 0) R = 3;
  } else {
    kind = 'cilindro';
    R = rng.int(1, 3);
    H = rng.pick([4, 6]);
    D = H / 2 + (rng.bool() ? 0 : 1);
    d = rng.pick([1, 2]);
  }
  const T = H + d;
  const rc = kind === 'cono' ? fmt.coef(fr(R, H), 'y') : '';

  // Área de la sección a la altura y, sin el factor π (cilindro y cono lo llevan).
  const hasPi = kind !== 'caja';
  const area = kind === 'caja' ? Poly.constant(len * wid) : kind === 'cilindro' ? Poly.constant(R * R) : Poly.of(fr(R * R, H * H), 0, 0);
  const dist = Poly.of(-1, T);
  const integrand = area.mul(dist);
  const I = defInt(integrand, 0, D);
  const coef = I.mul(DELTA);
  const half = kind === 'caja' ? len / 2 : R;

  const piT = hasPi ? '\\pi' : '';
  const wTex = hasPi ? fmt.pi(coef) : fmt.num(coef);
  const answer = hasPi ? ans.exact(ex.pi(coef), { unit: 'J' }) : ans.frac(coef, 1, { unit: 'J' });

  const areaTex = kind === 'caja' ? `${len * wid}` : kind === 'cilindro' ? fmt.coef(R * R, r`\pi`) : r`\pi\left( ${rc} \right)^{2}`;
  const areaExpr = kind === 'caja' ? `${len * wid}` : kind === 'cilindro' ? `pi*${R * R}` : `pi*(${R}*y/${H})^2`;
  const areaSimpTex = kind === 'cono' ? r`\pi\,${fmt.coef(fr(R * R, H * H), 'y^{2}')}` : areaTex;

  const traps: { answer: string; message: string }[] = [];
  const pushTrap = (c: Frac, message: string): void => {
    if (c.isZero() || c.equals(coef)) return;
    traps.push({ answer: hasPi ? ex.pi(c) : c.toExpr(), message });
  };
  const volume = defInt(area, 0, D);
  pushTrap(volume.mul(DELTA).mul(T), r`Subiste **toda** el agua la misma distancia. Pero cada rebanada viaja una distancia distinta: las de arriba suben poco y las del fondo mucho.`);
  const wrongDist = defInt(area.mul(Poly.of(1, 0)), 0, D).mul(DELTA);
  pushTrap(wrongDist, r`Usaste $y$ (la altura de la rebanada) como distancia. La rebanada debe subir hasta la salida: la distancia es $${T} - y$.`);

  const statementTank =
    kind === 'caja'
      ? r`Un tanque en forma de caja tiene una base rectangular de $${len}$ m por $${wid}$ m y $${H}$ m de altura, y está lleno de agua.`
      : kind === 'cilindro'
        ? D === H
          ? r`Un tanque cilíndrico vertical de $${R}$ m de radio y $${H}$ m de altura está lleno de agua.`
          : r`Un tanque cilíndrico vertical de $${R}$ m de radio y $${H}$ m de altura contiene agua hasta una profundidad de $${D}$ m.`
        : r`Un tanque tiene forma de cono invertido (vértice hacia abajo) de $${R}$ m de radio en la parte superior y $${H}$ m de altura, y está lleno de agua.`;
  const target = d === 0 ? 'el borde superior del tanque' : `una salida que está $${d}$ ${d === 1 ? 'm' : 'm'} por encima del borde superior del tanque`;

  const sliceVol = r`${areaTex}\,\dd y`;

  const solution = [
    step(
      r`Mide $y$ hacia arriba desde el fondo. Una rebanada horizontal de grosor $\dd y$ a la altura $y$ tiene volumen $A(y)\,\dd y$${kind === 'cono' ? r`, y su radio es $${rc}$ (por semejanza de triángulos)` : ''}.`,
      r`A(y) = ${areaTex}, \qquad \text{volumen} = ${sliceVol}`,
      kind === 'caja' || kind === 'cilindro'
        ? undefined
        : { prompt: r`¿Cuál es el radio de la rebanada a la altura $y$ (en función de $y$)?`, answer: ans.expr(`${R}*y/${H}`, { vars: ['y'] }) },
    ),
    step(
      r`La rebanada pesa $9800\cdot A(y)\,\dd y$ N y hay que subirla desde la altura $y$ hasta ${target}: la distancia es $${T} - y$.`,
      r`\text{trabajo de la rebanada} = 9800\cdot ${areaSimpTex}\,(${T} - y)\,\dd y`,
      { prompt: r`¿Qué distancia hay que subir la rebanada que está a la altura $y$?`, answer: ans.expr(`${T} - y`, { vars: ['y'] }) },
    ),
    step(
      r`Suma las rebanadas desde el fondo hasta la superficie del agua ($y = 0$ a $y = ${D}$).`,
      r`W = 9800 ${hasPi ? r`\pi` : ''} \int_{0}^{${D}} ${bodyTexInt(integrand)} \,\dd y`,
    ),
    step(
      r`Integra y evalúa; escribe el resultado en joules.`,
      r`W = 9800${piT} ${bracketTex(integrand.integ().toLatex('y'), 0, D)} = 9800${piT}\cdot ${fmt.paren(I)} = ${wTex}\ \text{J}`,
      { prompt: r`¿Cuánto vale la integral $\int_{0}^{${D}} ${bodyTexInt(integrand)}\,\dd y$ (sin el $9800${piT}$)?`, answer: ans.frac(I) },
    ),
  ];

  return {
    variant: 'bombeo',
    statement: r`${statementTank} Calcula el trabajo necesario para bombear toda el agua hasta ${target}. El agua pesa $9800$ N/m³. Escribe el resultado en joules${hasPi ? ' (valor exacto, con $\\pi$)' : ''}.`,
    figure: tankFigure({ kind, half, H, D, d }),
    answer,
    oracle: { kind: 'integral', f: `${DELTA}*${areaExpr}*(${T} - y)`, var: 'y', a: 0, b: D },
    traps,
    seconds: 120 + 30 * level,
    calc: true,
    hints: [
      r`Corta el agua en rebanadas horizontales de grosor $\dd y$. Cada una pesa $9800\cdot(\text{volumen})$ y viaja una distancia distinta.`,
      kind === 'cono' ? r`El radio de la rebanada cambia con $y$: por semejanza de triángulos vale $${rc}$.` : r`El trabajo de una rebanada es (peso)(distancia). Suma todas con una integral.`,
    ],
    solution,
  };
}

/** Polinomio en y entre paréntesis si es suma, para integrales. */
function bodyTexInt(p: Poly): string {
  const t = p.toLatex('y');
  return /[+-]/.test(t.replace(/^-/, '')) ? r`\left( ${t} \right)` : t;
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-integral/trabajo',

  lesson: {
    intro: r`Cuando la fuerza es constante, el trabajo es fuerza por distancia. Si la fuerza cambia con la posición, $F(x)$, se divide el recorrido en tramos tan pequeños que en cada uno la fuerza casi no cambia: cada tramo aporta $F(x)\,\dd x$, y el total es $W = \int_a^b F(x)\,\dd x$. Con esta idea se resuelven resortes, cables que se suben y el bombeo de líquidos, donde cada parte se mueve una distancia distinta.`,

    visual: {
      text: r`En la primera figura, la \verde{fuerza $F(x)$} cambia al avanzar. Un tramo \naranja{muy delgado, de ancho $\dd x$} es casi un rectángulo: su área, \verde{$F(x)$} por \naranja{$\dd x$}, es el trabajo en ese tramo. Sumar todos los rectángulos es calcular el área bajo la curva:

$$W = \int_a^b \verde{F(x)}\,\naranja{\dd x}$$

En la segunda figura se bombea agua de un tanque. Cada \naranja{rebanada horizontal de grosor $\dd y$} pesa lo que pesa su volumen y debe subir la \rojo{distancia} que la separa de la salida; las rebanadas de arriba suben poco y las del fondo suben mucho. El trabajo de una rebanada es (peso)·(\rojo{distancia}) y el total es la integral.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 5],
            y: [0, 7],
            fns: [{ expr: '2 + x', color: 'verde', domain: [0, 4] }],
            areas: [
              { expr: '2 + x', from: 0, to: 4, color: 'verde' },
              { expr: '2 + x', from: 2, to: 2.3, color: 'naranja' },
            ],
            segments: [{ from: [2, 0], to: [2, 4], color: 'verde', label: r`F(x)` }],
            labels: [{ x: 2.6, y: 0.5, text: r`\dd x`, color: 'naranja' }],
            alt: 'Gráfica de una fuerza que crece de forma lineal con la posición, con el área bajo la recta sombreada en verde y una franja angosta naranja de ancho dx; un segmento vertical verde marca la altura F de x.',
          }),
          caption: r`El trabajo es el área bajo la gráfica de la fuerza: suma de rectángulos \verde{$F(x)$}·\naranja{$\dd x$}.`,
        },
        {
          figure: tankFigure({ kind: 'cilindro', half: 2, H: 4, D: 4, d: 0 }),
          caption: r`Cada rebanada \naranja{naranja} sube la \rojo{distancia} de la flecha. Su trabajo es peso × distancia, y el total es la integral sobre todas las rebanadas.`,
        },
        {
          figure: table({
            headers: [r`Situación`, r`Fuerza o peso de una parte`, r`Distancia`, r`Trabajo`],
            rows: [
              [r`Fuerza variable`, r`$F(x)$`, r`$\dd x$`, r`$\int_a^b F(x)\,\dd x$`],
              [r`Resorte (ley de Hooke)`, r`$kx$`, r`$\dd x$`, r`$\int_{x_1}^{x_2} kx\,\dd x$`],
              [r`Cable que se sube`, r`peso que aún cuelga`, r`$\dd y$`, r`$\int F(y)\,\dd y$`],
              [r`Bombeo de líquido`, r`$\delta\,A(y)\,\dd y$`, r`$h - y$`, r`$\int \delta\,A(y)\,(h - y)\,\dd y$`],
            ],
            alt: 'Tabla con cuatro situaciones: fuerza variable, resorte, cable y bombeo, y para cada una la fuerza o peso, la distancia y la integral del trabajo.',
          }),
          caption: r`Siempre es lo mismo: (fuerza o peso de una parte) × (distancia que recorre), sumado con una integral.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando empujas una caja con una fuerza que no cambia, el trabajo es sencillo: fuerza por distancia. Pero muchas veces la fuerza cambia mientras te mueves. Piensa en estirar un resorte: cuanto más lo estiras, más cuesta. ' +
        'La solución es partir el recorrido en tramos diminutos. En cada tramo la fuerza casi no cambia, así que el trabajo del tramo es la fuerza por lo que avanzas. Sumar todos esos pedacitos es una integral: el trabajo es la integral de la fuerza. ' +
        'Con un resorte, la fuerza es proporcional al estiramiento, y siempre se mide desde su longitud natural. ' +
        'Con un cable que subes, cada vez cuelga menos cable, así que el peso que sostienes va bajando. ' +
        'Con el bombeo de agua, imagina el tanque como una pila de rebanadas. Cada una pesa su volumen por el peso del agua, y debe subir hasta la salida. Las de arriba suben poco; las del fondo, mucho. Sumas todas y listo.',
      mnemonic: 'Trabajo: peso de la parte por la distancia que recorre, y sumas todas las partes con una integral.',
      selfTalk: '¿Cómo le explicarías en voz alta a alguien por qué, al bombear agua de un tanque, no puedes multiplicar el peso total por la altura del tanque?',
    },

    reading: {
      text: r`**Definición.** Si una fuerza $F(x)$, continua, actúa en la dirección del movimiento mientras un objeto se desplaza de $x = a$ a $x = b$, el trabajo realizado es

$$W = \int_a^b F(x)\,\dd x .$$

Con $F$ en newtons (N) y $x$ en metros (m), $W$ se mide en joules (J), donde $1\ \text{J} = 1\ \text{N}\cdot\text{m}$. Si $F$ es constante, la integral se reduce a $W = F\,(b - a)$.

**Resorte (ley de Hooke).** La fuerza necesaria para mantener un resorte estirado (o comprimido) $x$ metros desde su longitud natural es $F(x) = kx$, con $k$ la constante del resorte (N/m). El trabajo para llevarlo del estiramiento $x_1$ al $x_2$ es $W = \int_{x_1}^{x_2} kx\,\dd x = \frac{k}{2}\left( x_2^{2} - x_1^{2} \right)$.

**Cables y bombeo.** Se divide el objeto en partes pequeñas, se calcula el peso de cada una y la distancia que debe subir, y se suma: $W = \int (\text{peso de la parte})\,(\text{distancia})$. Para un líquido de peso específico $\delta$ (N/m³) en un tanque de sección $A(y)$ a la altura $y$, con la salida a la altura $h$:

$$W = \int_{y_1}^{y_2} \delta\,A(y)\,(h - y)\,\dd y .$$

**Procedimiento.**

1. Elige la variable y mide desde un origen claro (longitud natural, fondo del tanque, extremo del cable).
2. Escribe la fuerza (o el peso de la rebanada) y la distancia en términos de esa variable.
3. Determina los límites y plantea la integral.
4. Evalúa y escribe la unidad (J).

**Notas.**

- Para el agua, $\delta = 9800\ \text{N/m}^3$ (es $\rho g = 1000 \cdot 9.8$). Si te dan densidad de masa, multiplica por $g$.
- En un resorte, $x$ es el estiramiento, **no** la longitud total.`,
      terms: [
        { term: 'Trabajo', def: r`Energía transferida por una fuerza al mover un objeto; $W = \int F(x)\,\dd x$. Se mide en joules.` },
        { term: 'Ley de Hooke', def: r`$F = kx$: la fuerza de un resorte es proporcional a su estiramiento desde la longitud natural.` },
        { term: 'Peso específico', def: r`Peso por unidad de volumen, $\delta = \rho g$ (N/m³). Para el agua, $9800\ \text{N/m}^3$.` },
      ],
    },

    kinesthetic: {
      activity: r`Un resorte se estira con una fuerza $F = kx$. Mueve los deslizadores $k$ (rigidez) y $d$ (cuánto lo estiras) y mira el trabajo, que es el área del triángulo bajo la recta. **Predice** primero: si duplicas $d$ con el mismo $k$, ¿cuántas veces más trabajo se necesita: 2, 3 o 4? Compruébalo con la lectura. Después duplica $k$ con el mismo $d$ y compara. Escribe la regla que descubres: ¿de qué potencia de $d$ depende el trabajo?`,
      explore: {
        params: [
          { name: 'k', label: 'k', min: 2, max: 10, step: 1, value: 4 },
          { name: 'd', label: 'd', min: 0.5, max: 4, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-0.5, 5],
          y: [0, 46],
          fns: [{ expr: 'k*x', color: 'verde', domain: [0, 4.5] }],
          areas: [{ expr: 'k*x', from: 0, to: 'd', color: 'verde' }],
          segments: [{ from: ['d', 0], to: ['d', 'k*d'], color: 'rojo', label: r`F` }],
          alt: 'Recta verde que sale del origen, fuerza igual a k por equis. El área bajo la recta desde cero hasta d está sombreada; un segmento rojo vertical marca la fuerza al estirar d metros.',
        }),
        readouts: [
          { label: r`Fuerza al final $F = kd$ (N)`, expr: 'k*d', decimals: 1 },
          { label: r`Trabajo $W = \frac{1}{2}kd^{2}$ (J)`, expr: 'k*d^2/2', decimals: 2 },
        ],
        prompt: r`El trabajo es el área del triángulo \verde{verde}: base $d$ y altura $kd$. Observa cómo cambia al mover $d$ y al mover $k$.`,
      },
    },

    formulas: [
      r`W = \int_a^b F(x)\,\dd x`,
      r`F = kx \quad\Rightarrow\quad W = \frac{k}{2}\left( x_2^{2} - x_1^{2} \right)`,
      r`W = \int_{y_1}^{y_2} \delta\,A(y)\,(h - y)\,\dd y`,
    ],

    mistakes: [
      {
        wrong: r`Resorte de longitud natural $0.3$ m, estirado de $0.5$ a $0.8$ m: $W = \int_{0.5}^{0.8} kx\,\dd x$`,
        right: r`$W = \int_{0.2}^{0.5} kx\,\dd x$`,
        why: r`En $F = kx$, $x$ es el estiramiento desde la **longitud natural**, no la longitud total. Resta la longitud natural a cada medida.`,
      },
      {
        wrong: r`Bombear un tanque de altura $H$ lleno de agua: $W = (\text{peso total})\cdot H$`,
        right: r`$W = \int_0^H \delta\,A(y)\,(H - y)\,\dd y$`,
        why: r`Cada rebanada sube una distancia distinta: la de arriba casi nada y la del fondo $H$. Multiplicar el peso total por $H$ da demasiado.`,
      },
      {
        wrong: r`Cable de $L$ m que pesa $w$ N/m, se suben $h$ m: $W = wL\cdot h$`,
        right: r`$W = \int_0^h w\,(L - y)\,\dd y$`,
        why: r`Al subir cable, lo que cuelga disminuye y la fuerza también: es $w(L - y)$. El peso inicial $wL$ solo es la fuerza al principio.`,
      },
    ],

    realWorld: r`Se usa para dimensionar bombas y motores (cuánta energía gasta subir agua a un tinaco), grúas y malacates con cable, y amortiguadores y resortes.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'resorte':
        return resorte(rng, level);
      case 'cable':
        return cable(rng, level);
      case 'bombeo':
        return bombeo(rng, level);
      default:
        return fuerzaVariable(rng, level);
    }
  },
});
