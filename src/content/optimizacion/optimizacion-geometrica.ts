/**
 * Optimización: áreas y volúmenes con una restricción.
 * Cercas y corrales, cajas hechas con una lámina, envases de volumen fijo y rectángulos bajo una parábola.
 * (Distancia, costo e ingreso son del tema siguiente.)
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly, NAMES } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng, SolutionStep, StudentAnswer } from '@/core/types';
import { OR, calculusSteps, factoredTex, finish, num, type Ask, type Qty } from './_optimizacion';

const VARIANTS = ['cerca', 'caja-abierta', 'volumen-fijo', 'bajo-parabola'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

/** Figura de una cerca rectangular. */
function fenceFigure(sub: 'muro' | 'dos-corrales' | 'divisoria' | 'area-fija'): GraphSpec {
  const river = sub === 'area-fija';
  const W = 6;
  const H = 3;
  const wall = sub !== 'divisoria';
  const segments: NonNullable<GraphSpec['segments']> = [];
  if (wall) segments.push({ from: [-0.8, 0], to: [W + 0.8, 0], color: 'gris' });
  else segments.push({ from: [0, 0], to: [W, 0], color: 'naranja' });
  segments.push({ from: [0, 0], to: [0, H], color: 'verde' }, { from: [W, 0], to: [W, H], color: 'verde' }, { from: [0, H], to: [W, H], color: 'naranja' });
  const labels: NonNullable<GraphSpec['labels']> = [
    { x: -0.55, y: H / 2, text: 'x', color: 'verde' },
    { x: W + 0.55, y: H / 2, text: 'x', color: 'verde' },
    { x: W / 2, y: H + 0.55, text: 'y', color: 'naranja' },
  ];
  if (sub === 'dos-corrales' || sub === 'divisoria') {
    segments.push({ from: [W / 2, 0], to: [W / 2, H], color: 'verde' });
    labels.push({ x: W / 2 + 0.5, y: H / 2, text: 'x', color: 'verde' });
  }
  if (wall) labels.push({ x: W / 2, y: -0.6, text: river ? r`\text{río}` : r`\text{muro}`, color: 'gris' });
  else labels.push({ x: W / 2, y: -0.55, text: 'y', color: 'naranja' });
  return graph({
    x: [-1.8, W + 1.8],
    y: [-1.2, H + 1.1],
    axes: false,
    grid: false,
    equalAspect: true,
    segments,
    labels,
    alt:
      sub === 'area-fija'
        ? 'Rectángulo apoyado en un río, dibujado como una línea gris en su lado inferior. Los dos lados verdes perpendiculares al río miden equis y el lado naranja paralelo al río mide ye.'
        : sub === 'muro'
        ? 'Rectángulo apoyado en un muro gris en su lado inferior. Los dos lados verdes perpendiculares al muro miden equis y el lado naranja paralelo al muro mide ye.'
        : sub === 'dos-corrales'
          ? 'Dos corrales rectangulares contiguos apoyados en un muro gris. Hay tres cercas verdes perpendiculares al muro, cada una de longitud equis, y una cerca naranja paralela al muro de longitud ye.'
          : 'Terreno rectangular dividido en dos partes por una cerca vertical. Hay tres segmentos verdes verticales de longitud equis y dos segmentos naranjas horizontales de longitud ye.',
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: cercas                                                         */
/* -------------------------------------------------------------------------- */

function cerca(rng: Rng, level: Level): Problem {
  const sub = level === 1 ? 'muro' : rng.pick(level === 2 ? (['muro', 'dos-corrales', 'area-fija'] as const) : (['divisoria', 'dos-corrales', 'area-fija'] as const));
  const who = rng.pick(NAMES);
  if (sub === 'area-fija') return cercaAreaFija(rng, level, who);

  // n·x + m·y = P  →  y = (P − n·x)/m;  A = x·y;  x* = P/(2n), y* = P/(2m)
  const [n, m] = sub === 'muro' ? [2, 1] : sub === 'dos-corrales' ? [3, 1] : [3, 2];
  const xStar = sub === 'divisoria' ? 2 * rng.int(level === 3 ? 3 : 2, level === 3 ? 12 : 8) : rng.int(level === 1 ? 5 : 6, level === 1 ? 15 : level === 2 ? 32 : 40);
  const P = 2 * n * xStar;
  const yStar = (n * xStar) / m;
  const aStar = xStar * yStar;
  const xMax = P / n;
  const f = Poly.of(Frac.of(-n, m), Frac.of(P, m), 0);
  const yEx = m === 1 ? `${P} - ${n}*x` : `(${P} - ${n}*x)/${m}`;
  const obj = `x*(${yEx})`;

  const place = rng.pick([
    ['un huerto', 'de la casa'],
    ['un corral', 'de un establo'],
    ['un jardín', 'de una bodega'],
  ]);
  const places2 = rng.pick([
    ['dos corrales iguales y contiguos', 'de un establo'],
    ['dos jardineras iguales y contiguas', 'de una bodega'],
    ['dos huertos iguales y contiguos', 'de la casa'],
  ]);
  const xName =
    sub === 'divisoria'
      ? { ask: 'la longitud de la cerca divisoria', label: r`Cerca divisoria, $x$`, yAsk: 'la longitud de los otros dos lados', yLabel: r`Otros lados, $y$` }
      : { ask: 'la medida del lado perpendicular al muro', label: r`Lado perpendicular al muro, $x$`, yAsk: 'la medida del lado paralelo al muro', yLabel: r`Lado paralelo al muro, $y$` };

  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: xName.ask, label: xName.label, unit: 'm', value: xStar, expr: 'x', inv: 'w' },
    y: { key: 'y', ask: xName.yAsk, label: xName.yLabel, unit: 'm', value: yStar, expr: yEx, inv: m === 1 ? `(${P} - w)/${n}` : `(${P} - ${m}*w)/${n}` },
    val: { key: 'val', ask: 'el área máxima', label: r`Área máxima`, unit: 'm²', value: aStar, expr: obj, closed: `${P}^2/${4 * n * m}` },
  };
  const ask: Ask = level === 1 ? 'dim' : level === 2 ? rng.pick(['ambas', 'valor', 'dim'] as const) : 'todo';
  const qs = ask === 'dim' ? [Q.x] : ask === 'ambas' ? [Q.x, Q.y] : ask === 'valor' ? [Q.val] : [Q.x, Q.y, Q.val];
  const fin = finish(qs, obj, xStar);

  const intro =
    sub === 'muro'
      ? r`${who} tiene ${P} m de malla para cercar ${place[0]} rectangular que se apoya en el muro ${place[1]}; el lado que toca el muro no lleva malla. Se quiere el área más grande posible.`
      : sub === 'dos-corrales'
        ? r`${who} quiere construir ${places2[0]} junto al muro ${places2[1]}. Dispone de ${P} m de cerca para las tres cercas perpendiculares al muro y la cerca paralela de enfrente (el cuarto lado es el muro). Se quiere el área total más grande posible.`
        : r`Un terreno rectangular se va a cercar y a dividir en dos partes iguales con una cerca paralela a uno de sus lados. Se dispone de ${P} m de cerca en total, contando la divisoria. Se quiere el área total más grande posible.`;

  const constraint = fmt.terms([[n, 'x'], [m, 'y']]);
  const yTex = m === 1 ? r`${P} - ${n}x` : r`\frac{${P} - ${n}x}{${m}}`;

  const solution: SolutionStep[] = [
    step(
      sub === 'divisoria'
        ? r`Dibuja el terreno. Sea $x$ la longitud de la cerca divisoria (hay tres cercas de ese largo: la divisoria y los dos lados paralelos a ella) y $y$ la longitud de los otros dos lados. Toda la cerca disponible se usa.`
        : sub === 'muro'
          ? r`Dibuja el terreno. Sea $x$ el lado perpendicular al muro (hay dos) y $y$ el lado paralelo. El lado del muro no lleva malla, así que la cerca disponible se reparte entre esos tres lados.`
          : r`Dibuja los corrales. Sea $x$ el largo de cada cerca perpendicular al muro (hay tres) y $y$ el de la cerca paralela. Toda la cerca disponible se usa.`,
      r`${constraint} = ${P}`,
      undefined,
      fenceFigure(sub),
    ),
    step(
      r`Lo que se quiere hacer máximo es el área $A = x\,y$. Despeja $y$ de la restricción y sustitúyelo para que $A$ quede en función de $x$ solamente (la medida $y$ debe ser positiva, así que $0 < x < ${xMax}$).`,
      r`y = ${yTex} \;\Rightarrow\; A(x) = x\cdot ${m === 1 ? `\\left(${yTex}\\right)` : yTex} = ${f.toLatex('x')}`,
      { prompt: r`Despeja $y$ de la restricción. ¿Cuánto vale $y$ en términos de $x$?`, answer: ans.expr(yEx) },
    ),
    ...calculusSteps('A', f, Frac.of(xStar), { tex: `0 < x < ${xMax}`, lo: 0, hi: xMax }),
    step(
      r`Con $x = ${xStar}$ calcula $y$ con la restricción y el área máxima.`,
      r`y = ${m === 1 ? `${P} - ${n}(${xStar})` : r`\frac{${P} - ${n}(${xStar})}{${m}}`} = ${yStar}, \qquad A = ${xStar}\cdot ${yStar} = ${aStar}\ \text{m}^{2}`,
    ),
  ];

  const traps = ask === 'dim' && yStar !== xStar ? [{ answer: String(yStar) as StudentAnswer, message: r`Ese valor es el otro lado ($y$). Pide la medida del lado que llamamos $x$.` }] : undefined;

  return {
    variant: 'cerca',
    statement: `${intro} ${fin.statementTail}`,
    answer: fin.answer,
    oracle: fin.oracle,
    traps,
    seconds: level === 1 ? 100 : level === 2 ? 140 : 190,
    hints: [
      r`Escribe la restricción con las dos medidas ($${constraint} = ${P}$) y despeja una en función de la otra. Después escribe el área con una sola variable.`,
      r`Deriva el área, iguala a cero y comprueba que el valor esté entre $0$ y $${xMax}$.`,
    ],
    solution,
  };
}

/** Área fija junto a un río: menor cantidad de cerca. */
function cercaAreaFija(rng: Rng, level: Level, who: string): Problem {
  const k = rng.int(level === 2 ? 4 : 5, level === 2 ? 14 : 18);
  const A0 = 2 * k * k;
  const L = (x: string): string => `2*${x} + ${A0}/${x}`;
  const obj = L('x');
  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'la medida del lado perpendicular al río', label: r`Lado perpendicular al río, $x$`, unit: 'm', value: k, expr: 'x', inv: 'w' },
    y: { key: 'y', ask: 'la medida del lado paralelo al río', label: r`Lado paralelo al río, $y$`, unit: 'm', value: 2 * k, expr: `${A0}/x`, inv: `${A0}/w` },
    val: { key: 'val', ask: 'la menor longitud de cerca necesaria', label: r`Cerca mínima`, unit: 'm', value: 4 * k, expr: obj, closed: `2*sqrt(2*${A0})` },
  };
  const ask: Ask = level === 2 ? rng.pick(['ambas', 'valor', 'dim'] as const) : 'todo';
  const qs = ask === 'dim' ? [Q.x] : ask === 'ambas' ? [Q.x, Q.y] : ask === 'valor' ? [Q.val] : [Q.x, Q.y, Q.val];
  const fin = finish(qs, obj, k);
  const dStr = r`2 - \frac{${A0}}{x^{2}}`;
  return {
    variant: 'cerca',
    statement: r`${who} necesita cercar un terreno rectangular de ${A0} m² junto a un río; el lado del río no lleva cerca. Se quiere gastar la menor cantidad de cerca posible. ${fin.statementTail}`,
    answer: fin.answer,
    oracle: fin.oracle,
    seconds: level === 2 ? 150 : 200,
    hints: [
      r`Aquí la restricción es el área: $x\,y = ${A0}$. Lo que se quiere minimizar es la cerca, $L = 2x + y$.`,
      r`Despeja $y = \frac{${A0}}{x}$, deriva $L(x) = 2x + \frac{${A0}}{x}$ e iguala a cero.`,
    ],
    solution: [
      step(
        r`Sea $x$ el lado perpendicular al río (hay dos) y $y$ el lado paralelo. La restricción es el área; lo que se minimiza es la longitud de cerca, que cubre solo tres lados.`,
        r`x\,y = ${A0}, \qquad L = 2x + y`,
        undefined,
        fenceFigure('area-fija'),
      ),
      step(r`Despeja $y$ de la restricción y sustitúyelo en $L$ para tener una sola variable ($x > 0$).`, r`y = \frac{${A0}}{x} \;\Rightarrow\; L(x) = 2x + \frac{${A0}}{x}`, {
        prompt: r`¿Cuál es la expresión de $L(x)$?`,
        answer: ans.expr(L('x'), { domain: { x: [0.5, 30] } }),
      }),
      step(r`Deriva (recuerda que $\frac{${A0}}{x} = ${A0}x^{-1}$).`, r`L'(x) = ${dStr}`, {
        prompt: r`¿Cuánto vale $L'(x)$?`,
        answer: ans.expr(`2 - ${A0}/x^2`, { domain: { x: [0.5, 30] } }),
      }),
      step(r`Iguala a cero y despeja; solo cuenta la solución positiva.`, r`2 = \frac{${A0}}{x^{2}} \;\Rightarrow\; x^{2} = ${k * k} \;\Rightarrow\; x = ${k}`, {
        prompt: r`¿Cuánto vale $x$?`,
        answer: ans.num(k),
      }),
      step(r`Comprueba que es un mínimo: $L''(x) = \frac{${2 * A0}}{x^{3}} > 0$ para todo $x > 0$, así que la gráfica es cóncava hacia arriba y el punto crítico es el mínimo.`),
      step(r`Calcula $y$ y la cerca mínima.`, r`y = \frac{${A0}}{${k}} = ${2 * k}, \qquad L = 2(${k}) + ${2 * k} = ${4 * k}\ \text{m}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: caja abierta con una lámina                                    */
/* -------------------------------------------------------------------------- */

function sheetFigure(a: number, b: number): GraphSpec {
  const W = 7;
  const H = (7 * a) / b;
  const c = Math.min(0.2 * H, 1.1);
  const outline: NonNullable<GraphSpec['segments']> = [
    { from: [0, 0], to: [W, 0], color: 'azul' },
    { from: [W, 0], to: [W, H], color: 'azul' },
    { from: [W, H], to: [0, H], color: 'azul' },
    { from: [0, H], to: [0, 0], color: 'azul' },
    { from: [c, c], to: [W - c, c], color: 'verde', dashed: true },
    { from: [W - c, c], to: [W - c, H - c], color: 'verde', dashed: true },
    { from: [W - c, H - c], to: [c, H - c], color: 'verde', dashed: true },
    { from: [c, H - c], to: [c, c], color: 'verde', dashed: true },
  ];
  return graph({
    x: [-0.8, W + 0.8],
    y: [-0.8, H + 0.8],
    axes: false,
    grid: false,
    equalAspect: true,
    areas: [
      { expr: String(c), from: 0, to: c, color: 'naranja' },
      { expr: String(c), from: W - c, to: W, color: 'naranja' },
      { expr: String(H), expr2: String(H - c), from: 0, to: c, color: 'naranja' },
      { expr: String(H), expr2: String(H - c), from: W - c, to: W, color: 'naranja' },
    ],
    segments: outline,
    labels: [
      { x: c / 2, y: c / 2, text: 'x', color: 'naranja' },
      { x: W - c / 2, y: H - c / 2, text: 'x', color: 'naranja' },
    ],
    alt: `Lámina rectangular azul con un cuadrado naranja de lado equis recortado en cada esquina. Las líneas verdes punteadas muestran por dónde se dobla para formar una caja sin tapa.`,
  });
}

function cajaAbierta(rng: Rng, level: Level): Problem {
  let a: number;
  let b: number;
  let xStar: number;
  if (level < 3) {
    xStar = rng.int(2, level === 1 ? 5 : 8);
    a = b = 6 * xStar;
  } else {
    a = b = 0;
    xStar = 2;
    for (let i = 0; i < 80; i++) {
      xStar = rng.int(2, 4);
      const divs: number[] = [];
      for (let d = 1; d * d < 4 * xStar * xStar; d++) if ((4 * xStar * xStar) % d === 0) divs.push(d);
      const d = rng.pick(divs);
      a = 4 * xStar + d;
      b = 4 * xStar + (4 * xStar * xStar) / d;
      if (b <= 45 && a > 2 * xStar) break;
    }
  }
  const square = a === b;
  const f = Poly.of(4, -2 * (a + b), a * b, 0); // x(a − 2x)(b − 2x)
  const vStar = f.evalNum(xStar);
  const obj = `x*(${a} - 2*x)*(${b} - 2*x)`;
  const xOther = Frac.of(a * b, 12 * xStar);
  const aHalf = a / 2;

  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'la medida del corte $x$', label: r`Lado del corte, $x$`, unit: 'cm', value: xStar, expr: 'x', inv: 'w' },
    val: {
      key: 'val',
      ask: 'el volumen máximo de la caja',
      label: r`Volumen máximo`,
      unit: 'cm³',
      value: vStar,
      expr: obj,
      closed: square ? `2*${a}^3/27` : undefined,
    },
  };
  const ask: Ask = level === 1 ? 'dim' : level === 2 ? 'valor' : 'ambas';
  const qs = ask === 'dim' ? [Q.x] : ask === 'valor' ? [Q.val] : [Q.x, Q.val];
  const fin = finish(qs, obj, xStar);
  const who = rng.pick(NAMES);

  const sheet = square ? r`una lámina cuadrada de ${a} cm de lado` : r`una lámina rectangular de ${a} cm por ${b} cm`;
  const baseTex = r`\left(${a} - 2x\right)\left(${b} - 2x\right)`;
  const d = f.deriv();
  const roots = d.rationalRoots();
  const dFactored = factoredTex(d.lead, roots);

  const solution: SolutionStep[] = [
    step(
      r`Al recortar cuadrados de lado $x$ y doblar, la altura de la caja es $x$ y la base mide $${a} - 2x$ por $${b} - 2x$ (se pierde $x$ en cada extremo). Como las medidas deben ser positivas, $0 < x < ${a / 2}$.`,
      r`\text{altura} = x, \qquad \text{base} = ${baseTex}`,
      undefined,
      sheetFigure(a, b),
    ),
    step(
      r`El volumen es altura por área de la base. Escríbelo en función de $x$ y desarróllalo.`,
      r`V(x) = x\left(${a} - 2x\right)\left(${b} - 2x\right) = ${f.toLatex('x')}`,
      { prompt: r`Desarrolla el volumen de la caja, $V(x)$. ¿Cuál es su expresión?`, answer: ans.expr(f.toExpr('x'), { form: 'expanded' }) },
    ),
    step(r`Deriva $V$ con respecto a $x$.`, r`V'(x) = ${d.toLatex('x')}`, {
      prompt: r`¿Cuánto vale $V'(x)$?`,
      answer: ans.expr(d.toExpr('x'), { form: 'expanded' }),
    }),
    step(
      r`Resuelve $V'(x) = 0$ ${square ? '(se factoriza)' : '(factoriza o usa la fórmula general)'}. Solo cuenta la solución dentro de $0 < x < ${aHalf}$${square ? `; la otra, $x = ${a / 2}$, hace que la caja no tenga base y su volumen sea $0$` : r`; la otra, $x = ${num(xOther)}$, está fuera del dominio`}.`,
      r`V'(x) = ${dFactored} = 0 \;\Rightarrow\; ${roots.map((q) => `x = ${num(q)}`).join(OR)}`,
      { prompt: r`¿Qué valor de $x$ dentro del dominio anula $V'$?`, answer: ans.num(xStar) },
    ),
    step(
      r`Comprueba que es un máximo con la segunda derivada: $V''(x) = ${d.deriv().toLatex('x')}$.`,
      r`V''(${xStar}) = ${num(d.deriv().eval(xStar))} < 0`,
    ),
    step(
      r`Con $x = ${xStar}$ la base mide $${a - 2 * xStar}$ por $${b - 2 * xStar}$ y la altura $${xStar}$.`,
      r`V = ${xStar}\cdot ${a - 2 * xStar}\cdot ${b - 2 * xStar} = ${vStar}\ \text{cm}^{3}`,
    ),
  ];

  const traps = ask === 'valor' ? [{ answer: String(xStar) as StudentAnswer, message: r`Ese es el tamaño del corte $x$, no el volumen. Sustituye $x$ en $V(x)$.` }] : undefined;

  return {
    variant: 'caja-abierta',
    statement: r`${who} recorta un cuadrado de lado $x$ en cada esquina de ${sheet} y dobla los bordes hacia arriba para armar una caja sin tapa. ${fin.statementTail}`,
    answer: fin.answer,
    oracle: fin.oracle,
    traps,
    seconds: level === 1 ? 110 : level === 2 ? 150 : 210,
    hints: [
      r`La altura de la caja es $x$; la base es un rectángulo de lados $${a} - 2x$ y $${b} - 2x$. El volumen es altura por base.`,
      r`Desarrolla $V(x)$, deriva, iguala a cero y descarta la solución que quede fuera de $0 < x < ${a / 2}$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: volumen fijo, material mínimo                                  */
/* -------------------------------------------------------------------------- */

function volumenFijo(rng: Rng, level: Level): Problem {
  const sub = level === 1 ? 'cerrada' : rng.pick(level === 2 ? (['cerrada', 'abierta'] as const) : (['abierta', 'cilindro', 'cilindro'] as const));
  if (sub === 'cilindro') return cilindro(rng);
  const closed = sub === 'cerrada';
  // cerrada: S = 2x² + 4V/x, x³ = V.  abierta: S = x² + 4V/x, x³ = 2V.
  const k = closed ? rng.int(2, level === 1 ? 5 : 6) : rng.int(1, level === 2 ? 4 : 5);
  const xStar = closed ? k : 2 * k;
  const V = closed ? k * k * k : 4 * k * k * k;
  const h = closed ? k : k;
  const S = closed ? 6 * k * k : 12 * k * k;
  const ctx = rng.pick(closed ? [['una caja de cartón cerrada', 'cm'], ['un contenedor cerrado', 'm']] : [['una caja de cartón sin tapa', 'cm'], ['un depósito de agua sin tapa', 'm']]);
  const u = ctx[1];
  const obj = closed ? `2*x^2 + ${4 * V}/x` : `x^2 + ${4 * V}/x`;
  const hEx = `${V}/x^2`;
  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'la medida del lado de la base', label: r`Lado de la base, $x$`, unit: u, value: xStar, expr: 'x', inv: 'w' },
    h: { key: 'h', ask: 'la altura', label: r`Altura, $h$`, unit: u, value: h, expr: hEx, inv: `sqrt(${V}/w)` },
    val: {
      key: 'val',
      ask: 'la menor cantidad de material (el área total)',
      label: r`Material mínimo`,
      unit: `${u}²`,
      value: S,
      expr: obj,
      closed: closed ? `6*${V}^(2/3)` : `3*(2*${V})^(2/3)`,
    },
  };
  const ask: Ask = level === 1 ? 'dim' : level === 2 ? rng.pick(['ambas', 'valor'] as const) : 'todo';
  const qs = ask === 'dim' ? [Q.x] : ask === 'ambas' ? [Q.x, Q.h] : ask === 'valor' ? [Q.val] : [Q.x, Q.h, Q.val];
  const fin = finish(qs, obj, xStar);

  const sTex = closed ? r`2x^{2} + \frac{${4 * V}}{x}` : r`x^{2} + \frac{${4 * V}}{x}`;
  const dTex = closed ? r`4x - \frac{${4 * V}}{x^{2}}` : r`2x - \frac{${4 * V}}{x^{2}}`;
  const dEx = closed ? `4x - ${4 * V}/x^2` : `2x - ${4 * V}/x^2`;
  const d2Tex = closed ? r`4 + \frac{${8 * V}}{x^{3}}` : r`2 + \frac{${8 * V}}{x^{3}}`;
  const eqTex = closed ? r`4x = \frac{${4 * V}}{x^{2}} \;\Rightarrow\; x^{3} = ${V}` : r`2x = \frac{${4 * V}}{x^{2}} \;\Rightarrow\; x^{3} = ${2 * V}`;

  return {
    variant: 'volumen-fijo',
    statement: r`Se va a fabricar ${ctx[0]} de base cuadrada con un volumen de ${V} ${u}³. Se quiere usar la menor cantidad de material posible. ${fin.statementTail}`,
    answer: fin.answer,
    oracle: fin.oracle,
    seconds: level === 1 ? 110 : level === 2 ? 160 : 210,
    hints: [
      r`Sea $x$ el lado de la base y $h$ la altura. El volumen es $x^{2}h = ${V}$, de donde $h = \frac{${V}}{x^{2}}$.`,
      closed
        ? r`El material es el área total: dos bases de área $x^{2}$ y cuatro caras laterales de área $xh$ cada una. Sustituye $h$ y deriva.`
        : r`Como no tiene tapa, el material es una base de área $x^{2}$ y cuatro caras laterales de área $xh$. Sustituye $h$ y deriva.`,
    ],
    solution: [
      step(
        r`Sea $x$ el lado de la base y $h$ la altura. El volumen es fijo, y eso permite despejar $h$ en términos de $x$.`,
        r`x^{2}h = ${V} \;\Rightarrow\; h = \frac{${V}}{x^{2}}`,
      ),
      step(
        closed
          ? r`El material es el área total: dos bases cuadradas y cuatro caras laterales. Sustituye $h$ para que $S$ quede en función de $x$ ($x > 0$).`
          : r`El material es el área sin tapa: una base cuadrada y cuatro caras laterales. Sustituye $h$ para que $S$ quede en función de $x$ ($x > 0$).`,
        closed ? r`S = 2x^{2} + 4xh = 2x^{2} + \frac{${4 * V}}{x}` : r`S = x^{2} + 4xh = x^{2} + \frac{${4 * V}}{x}`,
        { prompt: r`¿Cuál es el área de material, $S(x)$, en términos de $x$?`, answer: ans.expr(obj, { domain: { x: [0.5, 30] } }) },
      ),
      step(r`Deriva (escribe $\frac{${4 * V}}{x} = ${4 * V}x^{-1}$).`, r`S'(x) = ${dTex}`, {
        prompt: r`¿Cuánto vale $S'(x)$?`,
        answer: ans.expr(dEx, { domain: { x: [0.5, 30] } }),
      }),
      step(r`Iguala a cero, pasa el término con $x^{2}$ al otro lado y despeja.`, r`${eqTex} \;\Rightarrow\; x = ${xStar}`, {
        prompt: r`¿Cuánto vale $x$?`,
        answer: ans.num(xStar),
      }),
      step(
        r`Comprueba que es un mínimo: $S''(x) = ${d2Tex}$ es positiva para todo $x > 0$, así que $S$ es cóncava hacia arriba y el punto crítico es el mínimo.`,
      ),
      step(
        r`Con $x = ${xStar}$ calcula la altura y el material mínimo.`,
        r`h = \frac{${V}}{${xStar}^{2}} = ${h}, \qquad S = ${closed ? `2\\cdot ${xStar}^{2}` : `${xStar}^{2}`} + \frac{${4 * V}}{${xStar}} = ${S}\ \text{${u}}^{2}`,
      ),
    ],
  };
}

/** Lata cilíndrica cerrada de volumen fijo (V = 2πk³ → r = k, h = 2k). */
function cilindro(rng: Rng): Problem {
  const k = rng.int(2, 5);
  const Vk = 2 * k * k * k; // V = Vk·π
  const S = 6 * k * k; // S = Sπ
  const V = `2*pi*${k}^3`;
  const obj = `2*pi*x^2 + 2*${Vk}*pi/x`;
  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'el radio de la base', label: r`Radio, $r$`, unit: 'cm', value: k, expr: 'x', inv: 'w' },
    h: { key: 'h', ask: 'la altura', label: r`Altura, $h$`, unit: 'cm', value: 2 * k, expr: `${Vk}/x^2`, inv: `sqrt(${Vk}/w)` },
    val: {
      key: 'val',
      ask: 'el área total mínima (da el valor exacto, en términos de $\\pi$)',
      label: r`Área mínima`,
      unit: 'cm²',
      value: S * Math.PI,
      exact: `${S}pi`,
      expr: obj,
      closed: `6*pi*(${V}/(2*pi))^(2/3)`,
    },
  };
  const ask = rng.pick(['ambas', 'valor', 'todo'] as const);
  const qs = ask === 'ambas' ? [Q.x, Q.h] : ask === 'valor' ? [Q.val] : [Q.x, Q.h, Q.val];
  const fin = finish(qs, obj, k);
  return {
    variant: 'volumen-fijo',
    statement: r`Una lata cilíndrica cerrada debe contener ${Vk}$\pi$ cm³ de aceite. Se quiere usar la menor cantidad de lámina posible. ${fin.statementTail}`,
    answer: fin.answer,
    oracle: fin.oracle,
    seconds: 220,
    hints: [
      r`El volumen del cilindro es $\pi r^{2}h = ${Vk}\pi$, de donde $h = \frac{${Vk}}{r^{2}}$. El área total es $S = 2\pi r^{2} + 2\pi r h$.`,
      r`Sustituye $h$, deriva con respecto a $r$ y despeja $r^{3}$.`,
    ],
    solution: [
      step(r`Sea $r$ el radio y $h$ la altura. El volumen es fijo: despeja $h$.`, r`\pi r^{2}h = ${Vk}\pi \;\Rightarrow\; h = \frac{${Vk}}{r^{2}}`),
      step(
        r`El área total es la de dos tapas circulares y la de la pared lateral. Sustituye $h$ para dejarla en función de $r$ ($r > 0$).`,
        r`S = 2\pi r^{2} + 2\pi r h = 2\pi r^{2} + \frac{${2 * Vk}\pi}{r}`,
        { prompt: r`¿Cuál es el área de material, $S(r)$, en términos de $r$?`, answer: ans.expr(`2*pi*r^2 + ${2 * Vk}*pi/r`, { vars: ['r'], domain: { r: [0.5, 20] } }) },
      ),
      step(r`Deriva con respecto a $r$ ($\pi$ es una constante).`, r`S'(r) = 4\pi r - \frac{${2 * Vk}\pi}{r^{2}}`),
      step(r`Iguala a cero, divide entre $\pi$ y despeja $r^{3}$.`, r`4r = \frac{${2 * Vk}}{r^{2}} \;\Rightarrow\; r^{3} = ${Vk / 2} \;\Rightarrow\; r = ${k}`, {
        prompt: r`¿Cuánto vale $r$?`,
        answer: ans.num(k),
      }),
      step(r`Comprueba que es un mínimo: $S''(r) = 4\pi + \frac{${4 * Vk}\pi}{r^{3}} > 0$ para todo $r > 0$.`),
      step(
        r`Con $r = ${k}$ calcula la altura y el área mínima.`,
        r`h = \frac{${Vk}}{${k}^{2}} = ${2 * k} \ (\text{el doble del radio}), \qquad S = 2\pi\cdot ${k}^{2} + \frac{${2 * Vk}\pi}{${k}} = ${S}\pi\ \text{cm}^{2}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: rectángulo inscrito bajo una parábola                          */
/* -------------------------------------------------------------------------- */

function bajoParabola(rng: Rng, level: Level): Problem {
  const a = level === 3 ? rng.pick([2, 3, 4, 1]) : 1;
  const k = rng.int(1, level === 1 ? 3 : level === 2 ? 4 : 3);
  const c = 3 * a * k * k;
  const parab = a === 1 ? `${c} - x^2` : `${c} - ${a}*x^2`;
  const parabTex = a === 1 ? r`${c} - x^{2}` : r`${c} - ${a}x^{2}`;
  const f = Poly.of(-2 * a, 0, 2 * c, 0); // A(x) = 2x(c − a x²)
  const area = 4 * a * k * k * k;
  const xMax = 3 * k * k; // x² < c/a = 3k²
  const obj = `2*x*(${parab})`;
  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'la mitad de la base del rectángulo ($x$)', label: r`Mitad de la base, $x$`, unit: 'cm', value: k, expr: 'x', inv: 'w' },
    w: { key: 'w', ask: 'el ancho (la base) del rectángulo', label: r`Ancho`, unit: 'cm', value: 2 * k, expr: '2*x', inv: 'w/2' },
    hh: { key: 'hh', ask: 'su altura', label: r`Altura`, unit: 'cm', value: 2 * a * k * k, expr: parab, inv: `sqrt((${c} - w)/${a})` },
    val: { key: 'val', ask: 'el área máxima', label: r`Área máxima`, unit: 'cm²', value: area, expr: obj, closed: `(4*${c}/3)*sqrt(${c}/(3*${a}))` },
  };
  const ask: Ask = level === 1 ? 'dim' : level === 2 ? 'ambas' : rng.pick(['valor', 'todo'] as const);
  const qs = ask === 'dim' ? [Q.x] : ask === 'ambas' ? [Q.w, Q.hh] : ask === 'valor' ? [Q.val] : [Q.w, Q.hh, Q.val];
  const fin = finish(qs, obj, k);
  const d = f.deriv();
  const xd = 0.6 * k;

  const fig = graph({
    x: [-Math.sqrt(3) * k - 1, Math.sqrt(3) * k + 1],
    y: [-c * 0.12, c + c * 0.15],
    fns: [{ expr: parab, color: 'azul', domain: [-Math.sqrt(c / a), Math.sqrt(c / a)] }],
    segments: [
      { from: [-xd, 0], to: [xd, 0], color: 'naranja' },
      { from: [xd, 0], to: [xd, c - a * xd * xd], color: 'verde' },
      { from: [xd, c - a * xd * xd], to: [-xd, c - a * xd * xd], color: 'naranja' },
      { from: [-xd, c - a * xd * xd], to: [-xd, 0], color: 'verde' },
    ],
    points: [
      { x: xd, y: c - a * xd * xd, color: 'rojo' },
      { x: -xd, y: c - a * xd * xd, color: 'rojo' },
    ],
    labels: [
      { x: xd + 0.5 * k, y: (c - a * xd * xd) / 2, text: r`y`, color: 'verde' },
      { x: 0, y: -c * 0.07, text: r`2x`, color: 'naranja' },
    ],
    alt: 'Parábola azul que abre hacia abajo. Un rectángulo con su base sobre el eje horizontal, simétrico respecto al eje vertical, tiene sus dos vértices superiores sobre la parábola. La base mide dos equis y la altura ye.',
  });

  return {
    variant: 'bajo-parabola',
    statement: r`Un rectángulo tiene su base sobre el eje $x$ y sus dos vértices superiores sobre la parábola $y = ${parabTex}$, de modo que es simétrico respecto al eje $y$ (la base va de $-x$ a $x$). Se quiere el rectángulo de mayor área. ${fin.statementTail}`,
    figure: fig,
    answer: fin.answer,
    oracle: fin.oracle,
    seconds: level === 1 ? 110 : level === 2 ? 150 : 200,
    hints: [
      r`La base mide $2x$ y la altura es la ordenada de la parábola en $x$: $y = ${parabTex}$. El área es base por altura.`,
      r`Escribe $A(x) = 2x\,(${parabTex})$, desarróllala, deriva e iguala a cero; el dominio es $0 < x < ${fmt.sqrt(xMax)}$.`,
    ],
    solution: [
      step(
        r`El vértice superior derecho es $(x, y)$ con $y$ sobre la parábola. La base mide $2x$ y la altura es $y = ${parabTex}$. El dominio es $0 < x < ${fmt.sqrt(xMax)}$ (donde $y > 0$).`,
        r`\text{base} = 2x, \qquad \text{altura} = ${parabTex}`,
      ),
      step(r`El área es base por altura. Escríbela con una sola variable y desarróllala.`, r`A(x) = 2x\left(${parabTex}\right) = ${f.toLatex('x')}`, {
        prompt: r`Desarrolla el área del rectángulo, $A(x)$. ¿Cuál es su expresión?`,
        answer: ans.expr(f.toExpr('x'), { form: 'expanded' }),
      }),
      step(r`Deriva $A$ con respecto a $x$.`, r`A'(x) = ${d.toLatex('x')}`, {
        prompt: r`¿Cuánto vale $A'(x)$?`,
        answer: ans.expr(d.toExpr('x'), { form: 'expanded' }),
      }),
      step(
        r`Iguala a cero y despeja. Solo sirve la solución positiva (el ancho no puede ser negativo).`,
        r`${d.toLatex('x')} = 0 \;\Rightarrow\; x^{2} = ${k * k} \;\Rightarrow\; x = ${k}`,
        { prompt: r`¿Cuánto vale $x$ (positivo)?`, answer: ans.num(k) },
      ),
      step(r`Comprueba que es un máximo: $A''(x) = ${d.deriv().toLatex('x')}$ y en $x = ${k}$ vale $${num(d.deriv().eval(k))} < 0$. Además $A = 0$ en los extremos del dominio.`),
      step(
        r`Calcula las medidas del rectángulo y su área.`,
        r`\text{base} = 2(${k}) = ${2 * k}, \quad \text{altura} = ${c} - ${a === 1 ? '' : `${a}\\cdot `}${k}^{2} = ${2 * a * k * k}, \quad A = ${2 * k}\cdot ${2 * a * k * k} = ${area}\ \text{cm}^{2}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'optimizacion/optimizacion-geometrica',

  lesson: {
    intro: r`Optimizar es encontrar la mejor medida posible: el área más grande con una cantidad de cerca, o la menor cantidad de material para un envase. El método siempre es el mismo: escribes lo que quieres hacer máximo o mínimo, usas la restricción para que quede en función de una sola variable y buscas dónde su derivada vale cero.`,

    visual: {
      text: r`Un huerto rectangular se apoya en un muro y se cercan los otros tres lados con $40$ m de malla. Los dos lados \verde{perpendiculares al muro} miden $x$ y el lado \naranja{paralelo} mide $y$. La malla da la restricción $2\verde{x} + \naranja{y} = 40$, de donde $\naranja{y} = 40 - 2\verde{x}$.

El área es $A = \verde{x}\,\naranja{y} = x(40 - 2x)$. En la segunda figura la curva \azul{azul} es esa función: sube, llega a una cima y baja. En la cima la recta tangente \naranja{naranja} es horizontal, es decir, la derivada vale cero. Ese punto \rojo{rojo} es la mejor medida.`,
      figures: [
        {
          figure: fenceFigure('muro'),
          caption: r`Los dos lados \verde{$x$} y el lado \naranja{$y$} usan toda la malla: $2x + y = 40$.`,
        },
        {
          figure: graph({
            x: [-1, 22],
            y: [-25, 230],
            fns: [{ expr: 'x*(40-2*x)', color: 'azul', domain: [0, 20], label: r`A(x)` }],
            segments: [{ from: [5, 200], to: [15, 200], color: 'naranja', dashed: true }],
            points: [{ x: 10, y: 200, color: 'rojo', label: r`(10, 200)` }],
            xLabel: 'x',
            yLabel: 'A',
            alt: 'Curva azul en forma de arco que parte de cero, sube hasta un máximo de doscientos en equis igual a diez y baja hasta cero en equis igual a veinte. En la cima, un segmento naranja horizontal es la tangente.',
          }),
          caption: r`En la cima, $x = 10$, la tangente es horizontal: $A'(10) = 0$. El área máxima es $200$ m².`,
        },
      ],
    },

    auditory: {
      script:
        'Optimizar quiere decir buscar lo mejor: lo más grande o lo más pequeño. Piensa en cuarenta metros de malla para cercar un huerto junto a un muro. Si haces el huerto muy angosto, queda largo pero casi sin área. Si lo haces muy ancho, queda corto y también sin área. En medio hay una medida perfecta. ' +
        'Para encontrarla sigues siempre el mismo camino. Primero dibujas y nombras las medidas. Segundo, escribes lo que quieres hacer máximo o mínimo, en este caso el área. Tercero, usas la malla disponible para despejar una medida en términos de la otra, y así el área depende de una sola letra. ' +
        'Cuarto, derivas el área y la igualas a cero, porque en la cima la pendiente es cero. Quinto, comprueba con la segunda derivada que de verdad es un máximo y no un mínimo. ' +
        'Y al final, no te quedes en la letra: responde con la medida que te pidieron.',
      mnemonic: 'Dibuja, nombra, una sola variable, deriva igual a cero, comprueba y responde lo que pidieron.',
      selfTalk: '¿Por qué hay que usar la restricción antes de derivar? Explica en voz alta qué pasaría si derivaras el área con dos letras.',
    },

    reading: {
      text: r`**Problema de optimización.** Se busca el máximo o el mínimo de una cantidad (la **función objetivo**) sujeta a una condición (la **restricción**) que relaciona las variables.

**Procedimiento.**

1. Dibuja la situación y nombra las variables con sus unidades.
2. Escribe la función objetivo (área, volumen, material…) y la restricción.
3. Con la restricción despeja una variable y sustitúyela, de modo que la objetivo $f$ dependa de una sola variable $x$. Determina el dominio (las medidas deben ser positivas).
4. Calcula $f'(x)$ e iguala a cero; descarta las soluciones fuera del dominio.
5. Comprueba que es el máximo o el mínimo buscado: con la segunda derivada ($f''<0$ máximo, $f''>0$ mínimo) o comparando $f$ con sus valores en los extremos del dominio.
6. Calcula las demás cantidades y responde lo que se pregunta, con unidades.

**Notas.**

- Si la función es continua en un intervalo cerrado $[a, b]$, su máximo y su mínimo absolutos están en un punto crítico o en un extremo.
- Si el dominio es un intervalo abierto, es útil que $f$ valga $0$ en los extremos (máximo) o crezca sin límite en ellos (mínimo).
- Volumen fijo: se despeja una altura en función de la base. Cerca fija: se despeja un lado.`,
      terms: [
        { term: 'Función objetivo', def: r`La cantidad que se quiere hacer máxima o mínima, escrita como función de una sola variable.` },
        { term: 'Restricción', def: r`Condición que liga las variables (perímetro fijo, volumen fijo…) y permite eliminar una de ellas.` },
        { term: 'Punto crítico', def: r`Valor $x$ del dominio donde $f'(x) = 0$ o $f'$ no existe.` },
      ],
    },

    kinesthetic: {
      activity: r`Con $40$ m de malla y un muro, mueve el deslizador $a$ (el lado perpendicular al muro) y mira cómo cambian el área y la pendiente de la tangente. **Predice** primero: ¿el área más grande estará con $a$ pequeño, mediano o grande? Después encuentra el valor de $a$ donde la pendiente es $0$ y compara el área ahí con la de $a = 5$ y $a = 15$. ¿Qué lado del huerto resulta el doble del otro?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 1, max: 19, step: 1, value: 4 }],
        graph: graph({
          x: [-2, 22],
          y: [-100, 290],
          fns: [{ expr: 'x*(40-2*x)', color: 'azul', domain: [0, 20] }],
          segments: [{ from: ['a - 2', 'a*(40-2*a) - 2*(40-4*a)'], to: ['a + 2', 'a*(40-2*a) + 2*(40-4*a)'], color: 'naranja' }],
          points: [{ x: 'a', y: 'a*(40-2*a)', color: 'rojo' }],
          xLabel: 'a',
          yLabel: 'A',
          alt: 'Curva en forma de arco del área en función del lado a, con un punto rojo móvil y su tangente naranja.',
        }),
        readouts: [
          { label: r`Lado paralelo $y = 40 - 2a$`, expr: '40 - 2*a', decimals: 0 },
          { label: r`Área $A(a) = a(40 - 2a)$`, expr: 'a*(40-2*a)', decimals: 0 },
          { label: r`Pendiente $A'(a) = 40 - 4a$`, expr: '40 - 4*a', decimals: 0 },
        ],
        prompt: r`Busca el valor de $a$ donde la pendiente \naranja{naranja} se hace cero: ahí está la cima.`,
      },
    },

    formulas: [
      r`f'(x) = 0 \quad\text{(puntos críticos)}`,
      r`f''(x_0) < 0 \;\Rightarrow\; \text{máximo}, \qquad f''(x_0) > 0 \;\Rightarrow\; \text{mínimo}`,
      r`A = xy,\quad V = \text{base}\cdot\text{altura}`,
    ],

    mistakes: [
      {
        wrong: r`$A = xy \;\Rightarrow\; A' = y$`,
        right: r`$y = 40 - 2x$, $A = x(40 - 2x)$, $A' = 40 - 4x$`,
        why: r`$y$ no es una constante: depende de $x$ por la restricción. Si no la usas antes de derivar, el resultado no sirve.`,
      },
      {
        wrong: r`«El área máxima es $10$ m²» (porque $x = 10$)`,
        right: r`Con $x = 10$: $y = 20$ y $A = 10\cdot 20 = 200$ m²`,
        why: r`El valor de $x$ que anula la derivada no es el valor máximo de la función: hay que sustituirlo en la función objetivo y responder lo que preguntan.`,
      },
      {
        wrong: r`Con tres lados cercados, usar $x + y = 40$`,
        right: r`$2x + y = 40$`,
        why: r`Cuenta cada lado cercado: dos lados miden $x$ y uno mide $y$. Dibuja y cuenta antes de escribir la restricción.`,
      },
    ],

    realWorld: r`Las empresas buscan la caja o la lata que gasta menos material para cierto volumen, y los agricultores el corral de mayor área con la cerca disponible.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'caja-abierta':
        return cajaAbierta(rng, level);
      case 'volumen-fijo':
        return volumenFijo(rng, level);
      case 'bajo-parabola':
        return bajoParabola(rng, level);
      default:
        return cerca(rng, level);
    }
  },
});
