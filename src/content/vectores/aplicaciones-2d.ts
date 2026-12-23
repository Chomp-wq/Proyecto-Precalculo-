/**
 * Aplicaciones de vectores en el plano: velocidad resultante y equilibrio de fuerzas.
 */
import { defineTopic, r, ans, step, fmt, graph, trigExact } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type V2,
  type Q,
  nzVector,
  polarQ,
  pythVector,
  vadd,
  vecTex,
  vnorm2,
  vscale,
  vsub,
} from './_vectores-a';

const VARIANTS = ['velocidad-resultante', 'velocidad-direccion', 'equilibrio-fuerzas', 'cables'] as const;
type Variant = (typeof VARIANTS)[number];

/** Respuesta para un número a + b√s: entero/fracción si b = 0; exacta si lleva radical. */
function qAnswer(q: Q, unit?: string) {
  return q.b.isZero() ? ans.frac(q.a, 1, unit ? { unit } : {}) : ans.exact(q.expr(), unit ? { unit } : {});
}

/** `a + b` en LaTeX para sumar dos números ya escritos, con paréntesis si el segundo empieza con signo. */
const plus = (x: string, y: string): string => (y.startsWith('-') ? `${x} - ${y.slice(1)}` : `${x} + ${y}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: velocidad resultante a partir de componentes                   */
/* -------------------------------------------------------------------------- */

interface Ctx {
  thing: string;
  /** «respecto al aire» */
  own: string;
  /** Sujeto de la velocidad externa. */
  ext: string;
  /** «respecto al suelo» */
  ground: string;
  unit: string;
  scale: number;
}

const CONTEXTS: Ctx[] = [
  { thing: 'Un avión', own: 'respecto al aire', ext: 'El viento', ground: 'respecto al suelo', unit: 'km/h', scale: 10 },
  { thing: 'Un dron', own: 'respecto al aire', ext: 'El viento', ground: 'respecto al suelo', unit: 'm/s', scale: 1 },
  { thing: 'Una lancha', own: 'respecto al agua', ext: 'La corriente', ground: 'respecto a la orilla', unit: 'm/s', scale: 1 },
];

function velocidadResultante(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(CONTEXTS);
  const k = ctx.scale;
  let res: V2 = [0, 0];
  let mag = 0;
  let wind: V2 = [0, 0];
  let own: V2 = [0, 0];
  for (let i = 0; i < 200; i++) {
    const pv = pythVector(rng, k === 1 ? 25 : 30);
    res = vscale(k, pv.v);
    mag = pv.m * k;
    if (level === 1) {
      const c = k * rng.intNZ(-5, 5);
      wind = rng.bool() ? [c, 0] : [0, c];
    } else {
      wind = vscale(k, nzVector(rng, -6, 6));
    }
    own = vsub(res, wind);
    if (own[0] === 0 || own[1] === 0) continue;
    break;
  }
  const inverse = level === 3;
  const u = (v: V2): string => vecTex(v);

  if (inverse) {
    return {
      variant: 'velocidad-resultante',
      statement: r`${ctx.ext} tiene velocidad $\vec{w} = ${u(wind)}$ ${ctx.unit} (el eje $x$ apunta al este y el eje $y$ al norte). ${ctx.thing} debe tener, ${ctx.ground}, una velocidad $\vec{r} = ${u(res)}$ ${ctx.unit}. ¿Qué velocidad $\vec{u}$ ${ctx.own} necesita? Escribe tu respuesta como $\langle a, b \rangle$.`,
      answer: ans.vector(own),
      seconds: 90,
      hints: [
        r`La velocidad ${ctx.ground} es la suma de la velocidad propia y la del ${ctx.ext === 'El viento' ? 'viento' : 'corriente'}: $\vec{r} = \vec{u} + \vec{w}$.`,
        r`Despeja $\vec{u}$ restando $\vec{w}$ de los dos lados y opera componente por componente.`,
      ],
      solution: [
        step(
          r`La velocidad ${ctx.ground} es la suma de la velocidad ${ctx.own} y la ${ctx.ext === 'El viento' ? 'del viento' : 'de la corriente'}. Se conoce la suma y falta un sumando.`,
          r`\vec{r} = \vec{u} + \vec{w} \quad\Longrightarrow\quad \vec{u} = \vec{r} - \vec{w}`,
        ),
        step(
          r`Resta componente por componente.`,
          r`\vec{u} = \langle ${res[0]} - ${fmt.paren(wind[0])},\ ${res[1]} - ${fmt.paren(wind[1])} \rangle`,
          { prompt: r`¿Cuánto vale la primera componente de $\vec{u}$?`, answer: ans.num(own[0]) },
        ),
        step(r`Efectúa las restas.`, r`\vec{u} = ${u(own)}`),
        step(r`Comprobación: $\vec{u} + \vec{w}$ debe dar $\vec{r}$.`, r`${u(own)} + ${u(wind)} = ${u(res)}`),
      ],
    };
  }

  const n2 = vnorm2(res);
  return {
    variant: 'velocidad-resultante',
    statement: r`${ctx.thing} se mueve con velocidad $\vec{u} = ${u(own)}$ ${ctx.unit} ${ctx.own}. ${ctx.ext} tiene velocidad $\vec{w} = ${u(wind)}$ ${ctx.unit} (el eje $x$ apunta al este y el eje $y$ al norte). Halla su velocidad ${ctx.ground} y su rapidez ${ctx.ground}.`,
    answer: ans.multi([
      [r`Velocidad ${ctx.ground}`, ans.vector(res)],
      [r`Rapidez ${ctx.ground}`, ans.num(mag, { unit: ctx.unit })],
    ]),
    oracle: { kind: 'value', expr: `sqrt((${res[0]})^2 + (${res[1]})^2)`, part: 1 },
    seconds: 100,
    hints: [
      r`La velocidad ${ctx.ground} es la suma de las dos velocidades: $\vec{r} = \vec{u} + \vec{w}$.`,
      r`La rapidez es la magnitud de la velocidad resultante, no la suma de las rapideces.`,
    ],
    solution: [
      step(
        r`La velocidad ${ctx.ground} es la suma de la velocidad ${ctx.own} y la ${ctx.ext === 'El viento' ? 'del viento' : 'de la corriente'}.`,
        r`\vec{r} = \vec{u} + \vec{w} = ${u(own)} + ${u(wind)}`,
      ),
      step(
        r`Suma componente con componente.`,
        r`\vec{r} = \langle ${own[0]} ${fmt.signed(wind[0])},\ ${own[1]} ${fmt.signed(wind[1])} \rangle = ${u(res)}`,
        { prompt: r`¿Cuánto vale la primera componente de $\vec{r}$?`, answer: ans.num(res[0]) },
      ),
      step(
        r`La rapidez es la magnitud de $\vec{r}$: Pitágoras con sus componentes.`,
        r`\|\vec{r}\| = \sqrt{${fmt.paren(res[0])}^{2} + ${fmt.paren(res[1])}^{2}} = \sqrt{${n2}}`,
        { prompt: r`Si $\vec{r} = ${u(res)} = \langle a, b \rangle$, ¿cuánto vale $a^{2} + b^{2}$?`, answer: ans.num(n2) },
      ),
      step(r`Saca la raíz.`, r`\|\vec{r}\| = ${mag}\ \text{${ctx.unit}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: velocidad resultante con magnitud y ángulo                     */
/* -------------------------------------------------------------------------- */

const AXIS_DEGS = [0, 90, 180, 270];

/** Texto de una dirección: «hacia el este» para los ejes, o «con ángulo de dirección θ». */
function dirText(deg: number): string {
  switch (deg) {
    case 0:
      return 'hacia el este';
    case 90:
      return 'hacia el norte';
    case 180:
      return 'hacia el oeste';
    case 270:
      return 'hacia el sur';
    default:
      return `con ángulo de dirección $${fmt.deg(deg)}$`;
  }
}

function velocidadDireccion(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(CONTEXTS.slice(0, 2));
  const s = rng.pick([2, 3]);
  const family = s === 3 ? [30, 60, 120, 150, 210, 240, 300, 330] : [45, 135, 225, 315];
  const degs1 = level === 1 ? (s === 3 ? [30, 60, 120, 150] : [45, 135]) : family;
  const d1 = rng.pick(degs1);
  const d2 = level === 3 ? rng.pick(family.filter((d) => d !== d1)) : rng.pick(AXIS_DEGS);
  const m1 = ctx.scale === 10 ? 2 * rng.int(20, 120) : 2 * rng.int(4, 15);
  const m2 = ctx.scale === 10 ? 2 * rng.int(5, 20) : 2 * rng.int(1, 5);

  const [ax, ay] = polarQ(m1, d1, s);
  const [bx, by] = polarQ(m2, d2, s);
  const rx = ax.add(bx);
  const ry = ay.add(by);

  const thetaTxt = (deg: number): string => fmt.deg(deg);
  const whoWind = 'viento';

  return {
    variant: 'velocidad-direccion',
    statement: r`${ctx.thing} se mueve a $${m1}$ ${ctx.unit} ${ctx.own}, ${dirText(d1)}. ${ctx.ext} sopla a $${m2}$ ${ctx.unit}, ${dirText(d2)}. Los ángulos se miden desde el este (eje $x$ positivo) en sentido contrario a las manecillas del reloj. Halla la velocidad ${ctx.ground} como $\langle a, b \rangle$, con valores exactos.`,
    answer: ans.vector([rx.expr(), ry.expr()]),
    seconds: 150,
    hints: [
      r`Escribe cada velocidad en componentes: $\langle \|\vec{v}\|\cos\theta,\ \|\vec{v}\|\sen\theta \rangle$. Después suma componente con componente.`,
      r`Usa los ángulos notables: reconoce el ángulo de referencia y cuida los signos del cuadrante.`,
    ],
    solution: [
      step(
        r`Pasa cada velocidad a componentes con $\langle \|\vec{v}\|\cos\theta,\ \|\vec{v}\|\sen\theta \rangle$. Para la velocidad propia, $\theta = ${thetaTxt(d1)}$.`,
        r`\vec{u} = \langle ${m1}\cos ${thetaTxt(d1)},\ ${m1}\sen ${thetaTxt(d1)} \rangle = ${fmt.vec(ax.tex(), ay.tex())}`,
        { prompt: r`¿Cuánto vale la primera componente de $\vec{u}$, la velocidad ${ctx.own}? (valor exacto)`, answer: qAnswer(ax) },
      ),
      step(
        r`Haz lo mismo con la velocidad del ${whoWind}, con $\theta = ${thetaTxt(d2)}$.`,
        r`\vec{w} = \langle ${m2}\cos ${thetaTxt(d2)},\ ${m2}\sen ${thetaTxt(d2)} \rangle = ${fmt.vec(bx.tex(), by.tex())}`,
      ),
      step(
        r`La velocidad ${ctx.ground} es la suma: primeras componentes con primeras, segundas con segundas.`,
        r`\vec{r} = \vec{u} + \vec{w} = \langle ${plus(ax.tex(), bx.tex())},\ ${plus(ay.tex(), by.tex())} \rangle`,
      ),
      step(r`Reúne los términos semejantes: los que llevan radical se suman entre sí y los números sueltos, entre sí.`, r`\vec{r} = ${fmt.vec(rx.tex(), ry.tex())}\ \text{${ctx.unit}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: equilibrio de fuerzas                                          */
/* -------------------------------------------------------------------------- */

function equilibrioFuerzas(rng: Rng, level: Level): Problem {
  const count = level === 3 ? 4 : 3;
  // Se construye la fuerza buscada: nivel 1 aleatoria; niveles 2 y 3 con magnitud entera.
  let forces: V2[] = [];
  let missing: V2 = [0, 0];
  let mag = 0;
  for (let attempt = 0; attempt < 200; attempt++) {
    forces = [];
    if (level === 1) {
      for (let i = 0; i < count - 1; i++) forces.push([rng.int(-8, 8), rng.int(-8, 8)]);
      missing = vscale(-1, forces.reduce((acc, f) => vadd(acc, f), [0, 0] as V2));
    } else {
      const pv = pythVector(rng, 20);
      missing = pv.v;
      mag = pv.m;
      for (let i = 0; i < count - 2; i++) forces.push([rng.int(-9, 9), rng.int(-9, 9)]);
      const rest = vscale(-1, vadd(missing, forces.reduce((acc, f) => vadd(acc, f), [0, 0] as V2)));
      forces.push(rest);
    }
    if (forces.some((f) => f[0] === 0 && f[1] === 0)) continue;
    if (forces.some((f) => Math.abs(f[0]) > 11 || Math.abs(f[1]) > 11)) continue; // caben en la figura
    if (missing[0] === 0 || missing[1] === 0) continue;
    break;
  }

  const names = ['F_1', 'F_2', 'F_3'].slice(0, count - 1).map((n) => String.raw`\vec{${n}}`);
  const lastName = String.raw`\vec{F_${count}}`;
  const given = forces.map((f, i) => `$${names[i]} = ${vecTex(f)}$`);
  const givenText = given.join(', ');
  const sumF = forces.reduce((acc, f) => vadd(acc, f), [0, 0] as V2);
  const compSum = (idx: 0 | 1): string => forces.map((f, i) => (i === 0 ? fmt.num(f[idx]) : fmt.signed(f[idx]))).join(' ');
  const withMag = level >= 2;
  const n2 = vnorm2(missing);

  const answer = withMag
    ? ans.multi([
        [r`Fuerza $${lastName}$`, ans.vector(missing)],
        [r`Magnitud de $${lastName}$`, ans.num(mag, { unit: 'N' })],
      ])
    : ans.vector(missing);

  const solution = [
    step(
      r`El objeto está en equilibrio: la suma de todas las fuerzas es el vector cero.`,
      r`${names.join(' + ')} + ${lastName} = \vec{0} \quad\Longrightarrow\quad ${lastName} = -\left(${names.join(' + ')}\right)`,
    ),
    step(
      r`Suma las fuerzas conocidas componente por componente.`,
      r`${names.join(' + ')} = \langle ${compSum(0)},\ ${compSum(1)} \rangle = ${vecTex(sumF)}`,
      { prompt: r`¿Cuánto vale la primera componente de la suma de las fuerzas conocidas?`, answer: ans.num(sumF[0]) },
    ),
    step(
      r`La fuerza que falta es la opuesta de esa suma: cambia el signo de las dos componentes.`,
      r`${lastName} = -${vecTex(sumF)} = ${vecTex(missing)}`,
    ),
  ];
  if (withMag) {
    solution.push(
      step(
        r`Su magnitud sale de Pitágoras.`,
        r`\|${lastName}\| = \sqrt{${fmt.paren(missing[0])}^{2} + ${fmt.paren(missing[1])}^{2}} = \sqrt{${n2}} = ${mag}\ \text{N}`,
        { prompt: r`Si $${lastName} = ${vecTex(missing)} = \langle a, b \rangle$, ¿cuánto vale $a^{2} + b^{2}$?`, answer: ans.num(n2) },
      ),
    );
  }

  const fig = graph({
    x: [-12, 12],
    y: [-12, 12],
    equalAspect: true,
    segments: forces.slice(0, 2).map((f, i) => ({
      from: [0, 0] as [number, number],
      to: f,
      arrow: true,
      color: (i === 0 ? 'azul' : 'naranja') as 'azul' | 'naranja',
      label: i === 0 ? r`\vec{F_1}` : r`\vec{F_2}`,
    })),
    alt: `Dos fuerzas dibujadas como flechas desde el origen: la primera azul y la segunda naranja. Las demás fuerzas se dan por sus componentes en el enunciado.`,
  });

  return {
    variant: 'equilibrio-fuerzas',
    statement: r`Sobre un objeto actúan ${count === 3 ? 'tres' : 'cuatro'} fuerzas (en newtons): ${givenText} y la fuerza desconocida $${lastName}$. El objeto está en equilibrio. ${withMag ? `Halla $${lastName}$ y su magnitud.` : `Halla $${lastName}$.`} Escribe la fuerza como $\langle a, b \rangle$.`,
    figure: fig,
    answer,
    ...(withMag ? { oracle: { kind: 'value' as const, expr: `sqrt((${missing[0]})^2 + (${missing[1]})^2)`, part: 1 } } : {}),
    seconds: level === 3 ? 120 : 80,
    hints: [
      r`Equilibrio significa que la fuerza total es cero: la suma de todas las fuerzas, componente por componente, vale $0$.`,
      r`Suma las fuerzas que conoces; la que falta es el vector opuesto a esa suma.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: cables                                                         */
/* -------------------------------------------------------------------------- */

function cablesFigure(a1: number, a2: number) {
  const L = 3.2;
  const rad = (d: number): number => (d * Math.PI) / 180;
  const p1: V2 = [-L * Math.cos(rad(a1)), L * Math.sin(rad(a1))];
  const p2: V2 = [L * Math.cos(rad(a2)), L * Math.sin(rad(a2))];
  return graph({
    x: [-4.5, 4.5],
    y: [-3.8, 3.8],
    axes: false,
    grid: false,
    equalAspect: true,
    segments: [
      { from: [-4, 0], to: [4, 0], dashed: true, color: 'gris' },
      { from: [0, 0], to: p1, arrow: true, color: 'azul', label: r`\vec{T_1}` },
      { from: [0, 0], to: p2, arrow: true, color: 'naranja', label: r`\vec{T_2}` },
      { from: [0, 0], to: [0, -3.2], arrow: true, color: 'rojo', label: r`\vec{W}` },
    ],
    points: [{ x: 0, y: 0, color: 'gris' }],
    arcs: [
      { cx: 0, cy: 0, r: 1.2, from: rad(180 - a1), to: Math.PI, color: 'azul', label: r`${a1}^\circ` },
      { cx: 0, cy: 0, r: 1.2, from: 0, to: rad(a2), color: 'naranja', label: r`${a2}^\circ` },
    ],
    alt: `Un punto del que parten tres flechas: dos tensiones hacia arriba, una a cada lado, que forman ${a1} y ${a2} grados con la horizontal punteada, y el peso hacia abajo.`,
  });
}

function cables(rng: Rng, level: Level): Problem {
  const asym = level === 3;
  if (!asym) {
    const alpha = rng.pick(level === 1 ? [30, 60] : [30, 45, 60]);
    // Se elige la tensión exacta y se calcula el peso: 30° → T = W; 45° → T = k√2 con W = 2k; 60° → T = k√3 con W = 3k.
    const kk = 5 * rng.int(2, 30);
    const W = alpha === 30 ? 10 * rng.int(5, 30) : alpha === 45 ? 2 * kk : 3 * kk;
    const tAns = alpha === 30 ? ans.num(W, { unit: 'N' }) : alpha === 45 ? ans.exact(`${kk}sqrt(2)`, { unit: 'N' }) : ans.exact(`${kk}sqrt(3)`, { unit: 'N' });
    const tTex = alpha === 30 ? `${W}` : alpha === 45 ? r`${kk}\sqrt{2}` : r`${kk}\sqrt{3}`;
    const sinT = trigExact('sin', alpha, 180).latex;
    const sinRaw = alpha === 30 ? r`\frac{1}{2}` : sinT;
    const denom = alpha === 30 ? '1' : alpha === 45 ? r`\sqrt{2}` : r`\sqrt{3}`;

    return {
      variant: 'cables',
      statement: r`Un letrero que pesa $${W}$ N cuelga en equilibrio de dos cables que forman, cada uno, un ángulo de $${alpha}^\circ$ con la horizontal (ver figura). ¿Cuál es la tensión de cada cable? Escribe el valor exacto, en newtons.`,
      figure: cablesFigure(alpha, alpha),
      answer: tAns,
      oracle: { kind: 'roots', lhs: `2*x*sin(${alpha}*pi/180)`, rhs: `${W}`, var: 'x' },
      seconds: 120,
      hints: [
        r`Por simetría, las componentes horizontales de las dos tensiones se cancelan. Solo importa la componente vertical.`,
        r`La componente vertical de cada tensión es $T\sen ${alpha}^\circ$, y las dos juntas deben igualar el peso.`,
      ],
      solution: [
        step(
          r`El letrero está en equilibrio: $\vec{T_1} + \vec{T_2} + \vec{W} = \vec{0}$. Con ejes habituales y tensiones de igual magnitud $T$ (por simetría):`,
          r`\vec{T_1} = \langle -T\cos ${alpha}^\circ,\ T\sen ${alpha}^\circ \rangle,\quad \vec{T_2} = \langle T\cos ${alpha}^\circ,\ T\sen ${alpha}^\circ \rangle,\quad \vec{W} = \langle 0, -${W} \rangle`,
        ),
        step(
          r`Las componentes horizontales ya se cancelan ($-T\cos ${alpha}^\circ + T\cos ${alpha}^\circ = 0$). Iguala a cero las verticales.`,
          r`2T\sen ${alpha}^\circ - ${W} = 0`,
          { prompt: r`¿Cuánto vale $\sen ${alpha}^\circ$? (valor exacto)`, answer: alpha === 30 ? ans.frac(1, 2) : ans.exact(alpha === 45 ? 'sqrt(2)/2' : 'sqrt(3)/2') },
        ),
        step(
          r`Sustituye el seno y despeja $T$.`,
          r`2T \cdot ${sinRaw} = ${W} \quad\Longrightarrow\quad T = ${alpha === 30 ? `${W}` : r`\frac{${W}}{${denom}}`}`,
        ),
        step(
          alpha === 30 ? r`Como $2 \cdot \frac{1}{2} = 1$, la tensión es igual al peso.` : r`Racionaliza el denominador.`,
          r`T = ${tTex}\ \text{N}`,
        ),
      ],
    };
  }

  // Cables asimétricos: 30° y 60°. T(30°) = W/2 y T(60°) = (W/2)√3.
  const leftIs30 = rng.bool();
  const [a1, a2] = leftIs30 ? [30, 60] : [60, 30];
  const half = 5 * rng.int(2, 30);
  const W = 2 * half;
  const t30 = half;
  const t60: string = `${half}sqrt(3)`;
  const t1 = leftIs30 ? ans.num(t30, { unit: 'N' }) : ans.exact(t60, { unit: 'N' });
  const t2 = leftIs30 ? ans.exact(t60, { unit: 'N' }) : ans.num(t30, { unit: 'N' });
  const T1tex = leftIs30 ? `${t30}` : r`${half}\sqrt{3}`;
  const T2tex = leftIs30 ? r`${half}\sqrt{3}` : `${t30}`;

  return {
    variant: 'cables',
    statement: r`Un letrero que pesa $${W}$ N cuelga en equilibrio de dos cables: el de la izquierda forma $${a1}^\circ$ con la horizontal y el de la derecha $${a2}^\circ$ (ver figura). Halla la tensión de cada cable, con valores exactos y en newtons.`,
    figure: cablesFigure(a1, a2),
    answer: ans.multi([
      [r`Tensión $T_1$ (cable izquierdo)`, t1],
      [r`Tensión $T_2$ (cable derecho)`, t2],
    ]),
    oracle: [
      { kind: 'roots', lhs: `x*sin(${a1}*pi/180) + x*cos(${a1}*pi/180)/cos(${a2}*pi/180)*sin(${a2}*pi/180)`, rhs: `${W}`, var: 'x', part: 0 },
      { kind: 'roots', lhs: `x*sin(${a2}*pi/180) + x*cos(${a2}*pi/180)/cos(${a1}*pi/180)*sin(${a1}*pi/180)`, rhs: `${W}`, var: 'x', part: 1 },
    ],
    seconds: 240,
    hints: [
      r`Escribe $\vec{T_1}$ y $\vec{T_2}$ en componentes con $T_1$ y $T_2$ como incógnitas. Las componentes horizontales deben cancelarse y las verticales deben igualar el peso.`,
      r`De la ecuación horizontal sale una relación entre $T_1$ y $T_2$; sustitúyela en la ecuación vertical.`,
    ],
    solution: [
      step(
        r`En equilibrio, $\vec{T_1} + \vec{T_2} + \vec{W} = \vec{0}$. Escribe cada fuerza en componentes (el cable izquierdo apunta hacia la izquierda).`,
        r`\vec{T_1} = \langle -T_1\cos ${a1}^\circ,\ T_1\sen ${a1}^\circ \rangle,\quad \vec{T_2} = \langle T_2\cos ${a2}^\circ,\ T_2\sen ${a2}^\circ \rangle,\quad \vec{W} = \langle 0, -${W} \rangle`,
      ),
      step(
        r`Componentes horizontales: deben cancelarse.`,
        leftIs30
          ? r`-T_1\cdot\frac{\sqrt{3}}{2} + T_2\cdot\frac{1}{2} = 0 \quad\Longrightarrow\quad T_2 = \sqrt{3}\,T_1`
          : r`-T_1\cdot\frac{1}{2} + T_2\cdot\frac{\sqrt{3}}{2} = 0 \quad\Longrightarrow\quad T_1 = \sqrt{3}\,T_2`,
        { prompt: r`En la ecuación horizontal, ¿cuánto vale $\cos 30^\circ$? (valor exacto)`, answer: ans.exact('sqrt(3)/2') },
      ),
      step(
        r`Componentes verticales: deben sumar el peso. Sustituye la relación anterior.`,
        leftIs30
          ? r`T_1\cdot\frac{1}{2} + \sqrt{3}\,T_1\cdot\frac{\sqrt{3}}{2} = ${W} \quad\Longrightarrow\quad 2T_1 = ${W}`
          : r`\sqrt{3}\,T_2\cdot\frac{\sqrt{3}}{2} + T_2\cdot\frac{1}{2} = ${W} \quad\Longrightarrow\quad 2T_2 = ${W}`,
        { prompt: r`¿Cuánto vale la tensión del cable que forma $30^\circ$ con la horizontal?`, answer: ans.num(t30, { unit: 'N' }) },
      ),
      step(
        r`Despeja y calcula la otra tensión con la relación del paso anterior.`,
        r`T_1 = ${T1tex}\ \text{N}, \qquad T_2 = ${T2tex}\ \text{N}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/aplicaciones-2d',

  lesson: {
    intro: r`Las velocidades y las fuerzas son vectores, así que se combinan **sumando componentes**. La velocidad de un avión respecto al suelo es la suma de su velocidad en el aire y la del viento. Un objeto está en **equilibrio** cuando la suma de todas las fuerzas sobre él es el vector cero, y eso permite hallar fuerzas desconocidas, como la tensión de un cable.`,

    visual: {
      text: r`En la primera figura, el avión vuela con la velocidad \azul{azul} y el viento empuja con la \naranja{naranja}. Lo que ves desde el suelo es la flecha \morado{morada}: va de la cola de la primera a la punta de la segunda, y sus componentes son la suma de las componentes.

En la segunda, tres fuerzas actúan sobre un mismo objeto en equilibrio. Al dibujarlas una a continuación de otra, forman un **triángulo cerrado**: terminas donde empezaste, y por eso su suma es el vector cero. En la tercera, un letrero cuelga de dos cables: las tensiones \azul{$\vec{T_1}$} y \naranja{$\vec{T_2}$} tiran hacia arriba y su suma equilibra el peso \rojo{$\vec{W}$}.`,
      figures: [
        {
          figure: graph({
            x: [-1, 8],
            y: [-2, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [4, 2], arrow: true, color: 'azul', label: r`\vec{u}` },
              { from: [4, 2], to: [6, 1], arrow: true, color: 'naranja', label: r`\vec{w}` },
              { from: [0, 0], to: [6, 1], arrow: true, color: 'morado', label: r`\vec{r}` },
            ],
            points: [{ x: 6, y: 1, color: 'morado', label: r`(6, 1)` }],
            alt: `Un vector azul de cero coma cero a cuatro coma dos, el avión. Desde su punta, un vector naranja llega a seis coma uno, el viento. El vector morado, la velocidad resultante, va directo de cero coma cero a seis coma uno.`,
          }),
          caption: r`$\vec{u} = \langle 4, 2 \rangle$ (avión) y $\vec{w} = \langle 2, -1 \rangle$ (viento): $\morado{\vec{r} = \langle 6, 1 \rangle}$.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 6],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [3, 2], arrow: true, color: 'azul', label: r`\vec{F_1}` },
              { from: [3, 2], to: [2, 5], arrow: true, color: 'naranja', label: r`\vec{F_2}` },
              { from: [2, 5], to: [0, 0], arrow: true, color: 'rojo', label: r`\vec{F_3}` },
            ],
            alt: `Tres flechas encadenadas que forman un triángulo cerrado: la azul va de cero coma cero a tres coma dos, la naranja de ahí a dos coma cinco, y la roja regresa al origen.`,
          }),
          caption: r`\azul{$\langle 3, 2 \rangle$} $+$ \naranja{$\langle -1, 3 \rangle$} $+$ \rojo{$\langle -2, -5 \rangle$} $= \langle 0, 0 \rangle$: el polígono se cierra.`,
        },
        {
          figure: cablesFigure(30, 30),
          caption: r`Las dos tensiones forman $30^\circ$ con la horizontal. Sus partes horizontales se anulan y sus partes verticales sostienen el peso: $2T\sen 30^\circ = W$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un avión que quiere ir hacia el este, pero sopla un viento del sur. El avión tiene su propia velocidad respecto al aire, y el viento también es una velocidad. ' +
        'Lo que realmente ocurre, visto desde el suelo, es la suma de las dos. Sumas las componentes horizontales entre sí y las verticales entre sí. Ese resultado es la velocidad resultante, y su magnitud es la rapidez sobre el suelo. ' +
        'Con las fuerzas pasa lo mismo. Si un objeto está quieto, en equilibrio, todas las fuerzas se cancelan: su suma es el vector cero. ' +
        'Por eso, para hallar la fuerza que falta, sumas las que conoces y le cambias el signo al resultado. ' +
        'En un letrero colgado de dos cables, las partes horizontales de las tensiones se anulan entre sí, y las partes verticales juntas sostienen el peso.',
      mnemonic: 'Movimiento: sumo componentes. Equilibrio: la suma da cero.',
      selfTalk: 'Explica con tus palabras por qué la rapidez de un avión con viento no es la suma de las dos rapideces, y qué significa que un objeto esté en equilibrio.',
    },

    reading: {
      text: r`**Modelo.** Una velocidad o una fuerza se representa con un vector del plano. Se eligen ejes (por ejemplo, $x$ hacia el este y $y$ hacia el norte) y se escribe cada vector con sus componentes. Si un vector tiene magnitud $m$ y ángulo de dirección $\theta$, sus componentes son $\langle m\cos\theta,\ m\sen\theta \rangle$.

**Velocidad resultante.** Si un cuerpo se mueve con velocidad $\vec{u}$ respecto a un medio (aire o agua) que a su vez se mueve con velocidad $\vec{w}$ respecto al suelo, su velocidad respecto al suelo es $\vec{r} = \vec{u} + \vec{w}$. La **rapidez** respecto al suelo es $\|\vec{r}\|$.

**Equilibrio.** Un objeto está en equilibrio cuando la fuerza neta sobre él es nula: $\vec{F_1} + \vec{F_2} + \dots + \vec{F_n} = \vec{0}$. Esto equivale a dos ecuaciones, una por componente.

**Procedimiento.**

1. Dibuja un esquema y elige los ejes.
2. Escribe cada vector en componentes.
3. Suma las componentes (o iguala a cero, si hay equilibrio) y despeja las incógnitas.
4. Si piden magnitud o dirección, calcúlalas al final con Pitágoras y $\tan\theta$.

**Notas.** La rapidez resultante **no** es la suma de las rapideces, salvo que los vectores tengan la misma dirección y sentido. En un sistema en equilibrio con una fuerza desconocida $\vec{F}$, se cumple $\vec{F} = -(\text{suma de las demás})$.`,
      terms: [
        { term: 'Velocidad resultante', def: r`Suma vectorial de las velocidades que actúan sobre un cuerpo; su magnitud es la rapidez resultante.` },
        { term: 'Equilibrio', def: r`Situación en la que la suma de todas las fuerzas sobre un objeto es el vector cero.` },
        { term: 'Tensión', def: r`Fuerza que ejerce un cable o cuerda al ser estirado; actúa a lo largo del cable.` },
      ],
    },

    kinesthetic: {
      activity: r`Un avión vuela con velocidad $\vec{u} = \langle 4, 2 \rangle$ y tú controlas el viento $\vec{w} = \langle w_1, w_2 \rangle$ con los deslizadores $w_1$ y $w_2$. Intenta conseguir, sin mirar la respuesta: 1) una velocidad resultante que apunte exactamente al **este** (segunda componente $0$); 2) una que apunte exactamente al **norte** (primera componente $0$); 3) la mayor rapidez posible. Antes de cada intento, **predice** qué viento necesitas; después comprueba con las lecturas y explica qué operación hiciste.`,
      explore: {
        params: [
          { name: 'u', label: 'w_1', min: -4, max: 4, step: 1, value: 2 },
          { name: 'v', label: 'w_2', min: -4, max: 4, step: 1, value: -1 },
        ],
        graph: graph({
          x: [-5, 10],
          y: [-5, 8],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [4, 2], arrow: true, color: 'azul' },
            { from: [4, 2], to: ['4+u', '2+v'], arrow: true, color: 'naranja' },
            { from: [0, 0], to: ['4+u', '2+v'], arrow: true, color: 'morado' },
          ],
          alt: `Un vector azul fijo, el avión, de cero coma cero a cuatro coma dos. A continuación, un vector naranja, el viento, que el estudiante controla. El vector morado es la velocidad resultante.`,
        }),
        readouts: [
          { label: r`Primera componente de $\vec{r}$`, expr: '4 + u', decimals: 0 },
          { label: r`Segunda componente de $\vec{r}$`, expr: '2 + v', decimals: 0 },
          { label: r`Rapidez $\|\vec{r}\|$`, expr: 'sqrt((4 + u)^2 + (2 + v)^2)', decimals: 2 },
        ],
        prompt: r`La flecha \azul{azul} es el avión, la \naranja{naranja} es el viento y la \morado{morada} es la velocidad resultante. Observa que la rapidez resultante no es $\|\vec{u}\| + \|\vec{w}\|$.`,
      },
    },

    formulas: [
      r`\vec{r} = \vec{u} + \vec{w}, \qquad \text{rapidez} = \|\vec{r}\|`,
      r`\vec{v} = \langle m\cos\theta,\ m\sen\theta \rangle`,
      r`\sum \vec{F} = \vec{0} \;\Longrightarrow\; \vec{F_n} = -\left(\vec{F_1} + \dots + \vec{F_{n-1}}\right)`,
      r`2T\sen\alpha = W \quad \text{(dos cables con el mismo ángulo } \alpha \text{ con la horizontal)}`,
    ],

    mistakes: [
      {
        wrong: r`Un bote que avanza a $3$ m/s con una corriente perpendicular de $4$ m/s va a $3 + 4 = 7$ m/s.`,
        right: r`$\vec{r} = \langle 3, 4 \rangle$ y $\|\vec{r}\| = \sqrt{9 + 16} = 5$ m/s`,
        why: r`Las rapideces solo se suman si los vectores van en la misma dirección. En general se suman las componentes y después se calcula la magnitud del resultado.`,
      },
      {
        wrong: r`Si $\vec{F_1} + \vec{F_2} = \langle 3, 2 \rangle$ y hay equilibrio, entonces $\vec{F_3} = \langle 3, 2 \rangle$.`,
        right: r`$\vec{F_3} = -\langle 3, 2 \rangle = \langle -3, -2 \rangle$`,
        why: r`En equilibrio, la suma de las tres fuerzas es cero, así que la fuerza que falta es el **opuesto** de la suma de las otras dos: se cambia el signo de las dos componentes.`,
      },
      {
        wrong: r`Un letrero de $W$ N colgado de dos cables iguales: $T = \frac{W}{2}$.`,
        right: r`$T = \frac{W}{2\sen\alpha}$, mayor que $\frac{W}{2}$ porque $\sen\alpha < 1$`,
        why: r`Solo la componente **vertical** de cada tensión sostiene el peso, y esa componente es $T\sen\alpha$, menor que $T$. Por eso cada cable debe tirar con más de la mitad del peso.`,
      },
    ],

    realWorld: r`Los pilotos corrigen su rumbo para compensar el viento, los puentes colgantes se diseñan para que las tensiones de los cables equilibren el peso del tablero, y los remolcadores combinan fuerzas para mover un barco en la dirección deseada.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'velocidad-direccion':
        return velocidadDireccion(rng, level);
      case 'equilibrio-fuerzas':
        return equilibrioFuerzas(rng, level);
      case 'cables':
        return cables(rng, level);
      default:
        return velocidadResultante(rng, level);
    }
  },
});
