/**
 * Teorema de Green: convertir integrales de línea cerradas en integrales dobles.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, diff, toExpr } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { clean, exP, m, pd, rc, sub, subst, texP, valEx, valTex, type MP } from './_calculo-vectorial-a';

const VARIANTS = ['integrando', 'rectangulo', 'triangulo', 'circulo'] as const;
type Variant = (typeof VARIANTS)[number];

/** Términos que dependen de una sola variable: desaparecen al aplicar el teorema. */
const EXTRA_X = [
  { ex: 'e^(sin(x))', tex: r`e^{\sen x}` },
  { ex: 'ln(1 + x^4)', tex: r`\ln(1 + x^{4})` },
  { ex: 'sqrt(1 + x^4)', tex: r`\sqrt{1 + x^{4}}` },
];
const EXTRA_Y = [
  { ex: 'e^(cos(y))', tex: r`e^{\cos y}` },
  { ex: 'ln(1 + y^2)', tex: r`\ln(1 + y^{2})` },
  { ex: 'sqrt(1 + y^4)', tex: r`\sqrt{1 + y^{4}}` },
];

interface Field {
  P: MP;
  Q: MP;
  pex: string;
  qex: string;
  ptex: string;
  qtex: string;
}

function withExtras(rng: Rng, P: MP, Q: MP, extra: boolean): Field {
  const ax = extra ? rng.pick(EXTRA_X) : null;
  const ay = extra ? rng.pick(EXTRA_Y) : null;
  const join = (poly: string, add: string | undefined) => (add ? `${poly} + ${add}` : poly);
  return {
    P,
    Q,
    pex: join(exP(P), ax?.ex),
    qex: join(exP(Q), ay?.ex),
    ptex: join(texP(P), ax?.tex),
    qtex: join(texP(Q), ay?.tex),
  };
}

const curl = (f: Field): MP => sub(pd(f.Q, 0), pd(f.P, 1));
const lineTex = (f: Field) => r`\oint_C \left(${f.ptex}\right) \dd x + \left(${f.qtex}\right) \dd y`;

/** Campo con Q_x − P_y = αx + βy + γ (α, β, γ según el nivel). */
function linearCurl(rng: Rng, level: Level): Field {
  for (let i = 0; i < 100; i++) {
    let P: MP;
    let Q: MP;
    if (level === 1) {
      P = clean([m(rc(rng, 5), 0, 1), m(rc(rng, 4), 1)]);
      Q = clean([m(rc(rng, 5), 1), m(rc(rng, 4), 0, 1)]);
    } else {
      P = clean([m(rc(rng, 4), 0, 2), m(rc(rng, 4), 0, 1)]);
      Q = clean([m(rc(rng, 3), 2), m(rc(rng, 4), 1, 1)]);
    }
    const f = withExtras(rng, P, Q, level === 3);
    if (curl(f).length > 0) return f;
  }
  return withExtras(rng, [m(1, 0, 1)], [m(3, 1)], false);
}

const stepsHead = (f: Field) => {
  const Qx = pd(f.Q, 0);
  const Py = pd(f.P, 1);
  const g = curl(f);
  return [
    step(r`Identifica $P = ${f.ptex}$ y $Q = ${f.qtex}$. La curva es cerrada y va en sentido antihorario, así que aplica Green.`, r`${lineTex(f)} = \iint_D \left(Q_x - P_y\right) \dd A`),
    step(r`Calcula las parciales cruzadas; los términos que solo dependen de la otra variable desaparecen.`, r`Q_x = ${texP(Qx)}, \qquad P_y = ${texP(Py)}`),
    step(r`Resta para formar el integrando de la integral doble.`, r`Q_x - P_y = ${texP(g)}`, { prompt: r`¿Cuál es $Q_x - P_y$?`, answer: ans.expr(exP(g), { vars: ['x', 'y'] }) }),
  ];
};

/* -------------------------------------------------------------------------- */

function integrando(rng: Rng, level: Level): Problem {
  let P: MP = [];
  let Q: MP = [];
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      P = clean([m(rc(rng, 5), 1, 1), m(rc(rng, 5), 0, 2)]);
      Q = clean([m(rc(rng, 5), 2), m(rc(rng, 5), 1, 1)]);
    } else {
      P = clean([m(rc(rng, 5), 2, 1), m(rc(rng, 5), 0, 3)]);
      Q = clean([m(rc(rng, 5), 1, 2), m(rc(rng, 5), 3)]);
    }
    if (sub(pd(Q, 0), pd(P, 1)).length > 0) break;
  }
  const f = withExtras(rng, P, Q, level === 3);
  const g = curl(f);
  const engine = `(${toExpr(diff(f.qex, 'x'))}) - (${toExpr(diff(f.pex, 'y'))})`;
  const wrong = exP(sub(pd(f.P, 1), pd(f.Q, 0)));
  const swapped = exP(sub(pd(f.P, 0), pd(f.Q, 1)));
  return {
    variant: 'integrando',
    statement: r`Sea $C$ una curva cerrada simple, recorrida en sentido antihorario, que encierra la región $D$. Por el teorema de Green, $$${lineTex(f)} = \iint_D h(x, y) \dd A.$$ ¿Cuál es $h(x, y)$?`,
    answer: ans.expr(exP(g), { vars: ['x', 'y'] }),
    oracle: { kind: 'equiv', expr: engine, vars: ['x', 'y'] },
    solution: [...stepsHead(f), step(r`Ese es el integrando de la integral doble.`, r`h(x, y) = ${texP(g)}`)],
    hints: [r`El integrando es $Q_x - P_y$: cuidado con qué se deriva respecto a qué.`],
    seconds: 75,
    traps: [
      { answer: wrong, message: r`Invertiste el orden: es $Q_x - P_y$, no $P_y - Q_x$.` },
      ...(swapped !== exP(g) && swapped !== wrong && swapped !== '0'
        ? [{ answer: swapped, message: r`Derivaste $P$ respecto a $x$ y $Q$ respecto a $y$; es al revés: $Q_x - P_y$.` }]
        : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */

/** Integral de línea sobre los lados de un polígono, como una sola integral en t (para el oráculo). */
function boundary(f: Field, vertices: [number, number][]): string {
  return vertices
    .map(([x0, y0], i) => {
      const [x1, y1] = vertices[(i + 1) % vertices.length];
      const by = { x: `${x0} + (${x1 - x0})t`, y: `${y0} + (${y1 - y0})t` };
      return `(${subst(f.pex, by)})*(${x1 - x0}) + (${subst(f.qex, by)})*(${y1 - y0})`;
    })
    .join(' + ');
}

function rectangulo(rng: Rng, level: Level): Problem {
  let f = linearCurl(rng, level);
  let x0 = 0;
  let y0 = 0;
  let a = 2;
  let b = 1;
  let W = Frac.of(1);
  for (let i = 0; i < 100; i++) {
    f = linearCurl(rng, level);
    x0 = level === 3 ? rng.int(-2, 0) : 0;
    y0 = level === 3 ? rng.int(-1, 1) : 0;
    a = x0 + rng.int(1, 4);
    b = y0 + rng.int(1, 4);
    const g = curl(f);
    // ∬ de un término c·x^i·y^j sobre el rectángulo.
    W = g.reduce(
      (s, t) => s.add(Frac.of(t.c * (a ** (t.e[0] + 1) - x0 ** (t.e[0] + 1)) * (b ** (t.e[1] + 1) - y0 ** (t.e[1] + 1)), (t.e[0] + 1) * (t.e[1] + 1))),
      Frac.of(0),
    );
    if (!W.isZero() && W.d <= 6 && Math.abs(W.n) <= 400) break;
  }
  const g = curl(f);
  // Integral interior respecto a y, como polinomio en x.
  const inner = g.reduce((s, t) => s.add(Poly.monomial(Frac.of(t.c * (b ** (t.e[1] + 1) - y0 ** (t.e[1] + 1)), t.e[1] + 1), t.e[0])), Poly.constant(0));
  return {
    variant: 'rectangulo',
    statement: r`Usa el teorema de Green para calcular $$${lineTex(f)},$$ donde $C$ es el borde del rectángulo $[${x0}, ${a}] \times [${y0}, ${b}]$, recorrido en sentido antihorario.`,
    answer: ans.frac(W),
    oracle: { kind: 'integral', f: boundary(f, [[x0, y0], [a, y0], [a, b], [x0, b]]), var: 't', a: 0, b: 1 },
    solution: [
      ...stepsHead(f),
      step(r`La región es un rectángulo: los límites son constantes. Integra primero respecto a $y$.`, r`\int_{${x0}}^{${a}} \int_{${y0}}^{${b}} \left(${texP(g)}\right) \dd y \dd x = \int_{${x0}}^{${a}} \left(${inner.toLatex('x')}\right) \dd x`),
      step(r`Integra respecto a $x$.`, r`\oint_C = ${W.toLatex()}`),
    ],
    hints: [r`Aplica $\oint_C P \dd x + Q \dd y = \iint_D (Q_x - P_y) \dd A$.`, 'En un rectángulo los límites de integración son constantes.'],
    seconds: 150,
  };
}

function triangulo(rng: Rng, level: Level): Problem {
  let f = linearCurl(rng, level);
  let a = 2;
  let b = 2;
  let W = Frac.of(1);
  let g: MP = [];
  for (let i = 0; i < 100; i++) {
    f = linearCurl(rng, level);
    a = rng.int(1, 6);
    b = rng.int(1, 6);
    g = curl(f);
    const coef = (i1: number, j1: number) => g.find((t) => t.e[0] === i1 && t.e[1] === j1)?.c ?? 0;
    // Área por el valor de la función lineal en el centroide.
    W = Frac.of(a * b, 2).mul(Frac.of(coef(1, 0) * a + coef(0, 1) * b + 3 * coef(0, 0), 3));
    if (!W.isZero() && W.d <= 6 && Math.abs(W.n) <= 400) break;
  }
  const c10 = g.find((t) => t.e[0] === 1)?.c ?? 0;
  const c01 = g.find((t) => t.e[1] === 1)?.c ?? 0;
  const c00 = g.find((t) => t.e[0] === 0 && t.e[1] === 0)?.c ?? 0;
  const top = Poly.of(Frac.of(-b, a), b);
  const inner = Poly.of(c10, c00).mul(top).add(top.pow(2).scale(Frac.of(c01, 2)));
  const hyp = fmt.terms([[Frac.of(-b, a), 'x'], [b, '']]);
  return {
    variant: 'triangulo',
    statement: r`Usa el teorema de Green para calcular $$${lineTex(f)},$$ donde $C$ es el borde del triángulo de vértices $(0, 0)$, $(${a}, 0)$ y $(0, ${b})$, recorrido en sentido antihorario.`,
    answer: ans.frac(W),
    oracle: { kind: 'integral', f: boundary(f, [[0, 0], [a, 0], [0, b]]), var: 't', a: 0, b: 1 },
    solution: [
      ...stepsHead(f),
      step(r`Describe el triángulo: para cada $x$ entre $0$ y $${a}$, $y$ va desde $0$ hasta la hipotenusa.`, r`D: \; 0 \le x \le ${a}, \quad 0 \le y \le ${hyp}`),
      step(r`Integra respecto a $y$ y evalúa en los límites.`, r`\int_0^{${a}} \int_0^{${hyp}} \left(${texP(g)}\right) \dd y \dd x = \int_0^{${a}} \left(${inner.toLatex('x')}\right) \dd x`),
      step(r`Integra respecto a $x$.`, r`\oint_C = ${W.toLatex()}`),
    ],
    hints: ['Dibuja el triángulo y halla la ecuación de la recta que une los dos vértices fuera del origen.', r`El integrando es $Q_x - P_y$.`],
    seconds: 180,
  };
}

/* -------------------------------------------------------------------------- */

function circulo(rng: Rng, level: Level): Problem {
  const R = rng.int(1, level === 1 ? 5 : 3);
  const c = rc(rng, level === 1 ? 6 : 4);
  const d = level === 1 ? rc(rng, 6) : c;
  const clockwise = level === 3;
  let P: MP;
  let Q: MP;
  if (level === 1) {
    P = [m(c, 0, 1)];
    Q = [m(d === c ? -c : d, 1)];
  } else {
    P = [m(-c, 0, 3)];
    Q = [m(c, 3)];
  }
  const f = withExtras(rng, P, Q, level >= 2);
  const g = curl(f);
  const k = level === 1 ? (g[0]?.c ?? 0) : 3 * c;
  const K = level === 1 ? Frac.of(k * R * R) : Frac.of(k * R ** 4, 2);
  const s = clockwise ? -1 : 1;
  const W = K.mul(s);
  const by = { x: `${R}cos(t)`, y: `${R}sin(t)` };
  const line = `(${subst(f.pex, by)})*(-${R}sin(t)) + (${subst(f.qex, by)})*(${R}cos(t))`;
  const sense = clockwise ? 'en sentido **horario**' : 'en sentido antihorario';
  const head = clockwise
    ? [
        step(r`La curva va en sentido horario, opuesto al del teorema: se aplica Green y se cambia el signo.`, r`\oint_C P \dd x + Q \dd y = -\iint_D (Q_x - P_y) \dd A`),
        step(r`Calcula las parciales cruzadas; los términos de una sola variable desaparecen.`, r`Q_x - P_y = ${texP(g)}`, { prompt: r`¿Cuál es $Q_x - P_y$?`, answer: ans.expr(exP(g), { vars: ['x', 'y'] }) }),
      ]
    : stepsHead(f);
  const integral =
    level === 1
      ? step(r`El integrando es constante, así que la integral es ese número por el área del disco, $\pi R^2$.`, r`\iint_D ${k} \dd A = ${k} \cdot \pi \cdot ${R}^2 = ${valTex(K, 1, 1)}`)
      : step(
          r`El integrando es $${fmt.coef(k, r`(x^2 + y^2)`)}$: en polares es $${fmt.coef(k, 'r^{2}')}$ y $\dd A = r \dd r \dd\theta$.`,
          r`\int_0^{2\pi} \int_0^{${R}} ${fmt.coef(k, 'r^{3}')} \dd r \dd\theta = 2\pi \cdot ${k < 0 ? `\\left(${Frac.of(k * R ** 4, 4).toLatex()}\\right)` : Frac.of(k * R ** 4, 4).toLatex()} = ${valTex(K, 1, 1)}`,
        );
  return {
    variant: 'circulo',
    statement: r`Usa el teorema de Green para calcular $$${lineTex(f)},$$ donde $C$ es la circunferencia $x^2 + y^2 = ${R * R}$ recorrida ${sense}. Da el valor exacto.`,
    answer: ans.exact(valEx(W, 1, 1)),
    oracle: { kind: 'integral', f: clockwise ? `-(${line})` : line, var: 't', a: 0, b: '2pi' },
    solution: [
      ...head,
      integral,
      step(clockwise ? r`Aplica el cambio de signo por la orientación.` : r`Ese es el valor de la integral de línea.`, r`\oint_C = ${valTex(W, 1, 1)}`),
    ],
    hints: [r`La región es un disco: conviene usar el área o coordenadas polares.`, clockwise ? 'Revisa la orientación antes de dar el resultado.' : r`El integrando es $Q_x - P_y$.`],
    seconds: level === 1 ? 90 : 160,
    traps: [{ answer: valEx(W.neg(), 1, 1), message: clockwise ? 'En sentido horario el resultado cambia de signo.' : r`Revisa el orden: el integrando es $Q_x - P_y$.` }],
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/green',
  lesson: {
    intro: r`El **teorema de Green** cambia una integral de línea alrededor de una curva cerrada por una integral doble sobre la región que encierra. En vez de recorrer cada tramo del borde, integras $Q_x - P_y$ en el interior. Ese integrando mide cuánto «gira» el campo en cada punto. Conviene cuando el borde tiene varios tramos o el campo se simplifica al derivar.`,
    visual: {
      text: r`Divide la región **azul** en cuadritos y piensa en el giro dentro de cada uno. En los lados que comparten dos cuadritos los recorridos van en sentidos opuestos y **se cancelan**: solo sobrevive el **borde rojo**. Por eso sumar el giro $\morado{Q_x - P_y}$ del interior equivale a la integral $\oint_C$ por el borde.`,
      figures: [
        {
          figure: graph({
            x: [-1, 3],
            y: [-1, 3],
            equalAspect: true,
            vectorField: { p: '-y', q: 'x', color: 'gris' },
            areas: [{ expr: '2', expr2: '0', from: 0, to: 2, color: 'azul' }],
            segments: [
              { from: [0, 0], to: [2, 0], color: 'rojo', arrow: true },
              { from: [2, 0], to: [2, 2], color: 'rojo', arrow: true },
              { from: [2, 2], to: [0, 2], color: 'rojo', arrow: true },
              { from: [0, 2], to: [0, 0], color: 'rojo', arrow: true },
              { from: [1, 0], to: [1, 2], color: 'morado', dashed: true },
              { from: [0, 1], to: [2, 1], color: 'morado', dashed: true },
            ],
            alt: 'Cuadrado azul dividido en cuatro cuadritos por líneas moradas punteadas, con su borde rojo recorrido en sentido antihorario sobre un campo de giro.',
          }),
          caption: r`Borde **rojo** en sentido antihorario. Para $\langle -y, x \rangle$ se tiene $\morado{Q_x - P_y} = 2$, así que la circulación es $2 \cdot 4 = 8$.`,
        },
        {
          figure: table({
            headers: ['Lado del cuadrado', r`$\int -y \dd x + x \dd y$`],
            rows: [['abajo', '0'], ['derecha', '4'], ['arriba', '4'], ['izquierda', '0'], ['**total**', '**8**']],
            alt: 'Tabla con la integral en cada lado del cuadrado: cero, cuatro, cuatro, cero; total ocho.',
          }),
          caption: 'Lado por lado se llega al mismo 8, con más trabajo.',
        },
      ],
    },
    auditory: {
      script: 'Imagina un estanque lleno de pequeños remolinos. Cada uno gira un poco. Si dos remolinos vecinos comparten una orilla, ahí el agua de uno va en un sentido y la del otro en sentido contrario, así que se anulan. Al sumar todos, lo único que queda es el movimiento a lo largo de la orilla exterior. Eso dice el teorema de Green: la circulación por el borde es igual a la suma del giro en el interior. Para usarlo, identifica las dos componentes del campo. Deriva la segunda respecto a equis, deriva la primera respecto a ye, y resta en ese orden. Luego integra el resultado sobre la región. Cuida la orientación: el borde se recorre en sentido contrario a las manecillas del reloj. Si va al revés, cambia el signo del resultado.',
      mnemonic: 'Cu en equis menos pe en ye, sobre toda la región.',
      selfTalk: 'Explica por qué los lados interiores se cancelan y solo queda el borde.',
    },
    reading: {
      text: r`**Teorema de Green.** Sea $C$ una curva cerrada simple, suave a trozos y con orientación **positiva** (antihoraria), y $D$ la región que encierra. Si $P$ y $Q$ tienen derivadas parciales continuas en una región abierta que contiene a $D$, entonces
$$\oint_C P \dd x + Q \dd y = \iint_D \left(\frac{\partial Q}{\partial x} - \frac{\partial P}{\partial y}\right) \dd A.$$

**Procedimiento.**
1. Verifica que la curva sea cerrada y anota su orientación.
2. Identifica $P$ (lo que acompaña a $\dd x$) y $Q$ (lo que acompaña a $\dd y$).
3. Calcula $Q_x - P_y$.
4. Describe $D$ (límites cartesianos o polares) e integra.

**Notas.** Con orientación horaria, cambia el signo. Los sumandos de $P$ que solo dependen de $x$ y los de $Q$ que solo dependen de $y$ no influyen. No se puede aplicar si $P$ o $Q$ fallan en algún punto de $D$. Como caso particular, el área de $D$ es $\frac{1}{2}\oint_C x \dd y - y \dd x$.`,
      terms: [
        { term: 'Curva cerrada simple', def: 'Curva que vuelve a su inicio sin cruzarse.' },
        { term: 'Orientación positiva', def: 'Recorrido en el que la región queda a la izquierda.' },
      ],
    },
    kinesthetic: {
      activity: r`Calcula $\oint_C -y \dd x + x \dd y$ sobre el cuadrado de lado 2 lado por lado, y después con Green. Cuenta cuántas operaciones hiciste cada vez. Luego predice el resultado para un cuadrado de lado 3 antes de calcular. Por último, mueve los deslizadores y observa cuándo la circulación se anula.`,
      explore: {
        params: [
          { name: 'a', min: -2, max: 2, step: 1, value: 1 },
          { name: 'b', min: -2, max: 2, step: 1, value: -1 },
        ],
        graph: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: 'b*y', q: 'a*x', color: 'morado' }, parametric: [{ x: '2cos(t)', y: '2sin(t)', t: [0, 6.28319], color: 'rojo' }], alt: 'Campo de flechas controlado por dos deslizadores y una circunferencia roja de radio dos.' }),
        readouts: [
          { label: r`$Q_x - P_y$`, expr: 'a - b', decimals: 0 },
          { label: 'Circulación', expr: '4pi*(a - b)', decimals: 2 },
        ],
        prompt: r`El campo es $\langle by,\; ax \rangle$. ¿Qué relación entre $a$ y $b$ hace que la circulación sea cero? ¿Cómo se ven las flechas entonces?`,
      },
    },
    formulas: [r`\oint_C P \dd x + Q \dd y = \iint_D (Q_x - P_y) \dd A`, r`A(D) = \tfrac{1}{2}\oint_C x \dd y - y \dd x`],
    mistakes: [
      { wrong: r`$P_y - Q_x$`, right: r`$Q_x - P_y$`, why: 'El orden invertido cambia el signo del resultado.' },
      { wrong: 'Aplicar el teorema a una curva abierta o en sentido horario sin ajustar nada.', right: 'La curva debe ser cerrada; si va en sentido horario, cambia el signo.', why: 'El teorema está enunciado para el borde con orientación positiva.' },
    ],
    realWorld: 'El planímetro, un instrumento que mide el área de un terreno en un mapa recorriendo su contorno, funciona gracias a este teorema.',
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'integrando') return integrando(rng, level);
    if (v === 'rectangulo') return rectangulo(rng, level);
    if (v === 'triangulo') return triangulo(rng, level);
    return circulo(rng, level);
  },
});

