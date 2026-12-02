/**
 * Concepto de función: decidir si una relación (tabla, pares, ecuación o gráfica) es función,
 * con la definición y con la prueba de la recta vertical.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table } from '@/content/kit';
import type { ChoiceOption, GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['tabla', 'ecuacion', 'grafica', 'valor-k'] as const;
type Variant = (typeof VARIANTS)[number];


const yesNo = (isFn: boolean) => ans.trueFalse(isFn);

/* -------------------------------------------------------------------------- */
/*  Variante 1: tabla o conjunto de pares                                      */
/* -------------------------------------------------------------------------- */

function tabla(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 4 : level === 2 ? 5 : 6;
  const isFn = rng.bool();
  // n pares; si no es función, un valor de x aparece dos veces con salidas distintas.
  const nx = isFn ? n : n - 1;
  const xs = rng.distinctInts(nx, level === 1 ? 1 : -5, level === 1 ? 8 : 9);
  const ys: number[] = [];
  for (let i = 0; i < nx; i++) ys.push(rng.int(level === 1 ? 1 : -6, 9));
  // En los niveles 2 y 3 una función repite alguna salida (permitido): es la trampa típica.
  if (isFn && level >= 2) {
    const a = rng.int(0, nx - 1);
    let b = rng.int(0, nx - 1);
    if (b === a) b = (a + 1) % nx;
    ys[b] = ys[a];
  }
  let pairs: [number, number][] = xs.map((x, i) => [x, ys[i]]);
  let dupX = 0;
  let dupY: [number, number] = [0, 0];
  if (!isFn) {
    const i = rng.int(0, nx - 1);
    dupX = xs[i];
    const other = rng.int(level === 1 ? 1 : -6, 9);
    const y2 = other === ys[i] ? ys[i] + rng.pick([1, 2, 3]) : other;
    dupY = [ys[i], y2];
    pairs.push([dupX, y2]);
    // Nivel 1 deja los repetidos juntos; en los demás se barajan.
    if (level === 1) {
      pairs = pairs.slice().sort((p, q) => p[0] - q[0]);
    } else {
      pairs = rng.shuffle(pairs);
    }
  } else if (level >= 2) {
    pairs = rng.shuffle(pairs);
  } else {
    pairs = pairs.slice().sort((p, q) => p[0] - q[0]);
  }

  const asTable = level < 3 && rng.bool(0.6);
  const setTex = r`\{${pairs.map(([x, y]) => fmt.point(x, y)).join(', ')}\}`;
  const statement = asTable
    ? r`La tabla muestra la salida $y$ que corresponde a cada entrada $x$. Verdadero o falso: $y$ es una función de $x$.`
    : r`Una relación está formada por los pares $(x, y)$ siguientes: $${setTex}$. Verdadero o falso: $y$ es una función de $x$.`;
  const figure = asTable
    ? table({
        headers: [r`$x$`, r`$y$`],
        rows: pairs.map(([x, y]) => [`$${x}$`, `$${y}$`]),
        alt: `Tabla con ${pairs.length} filas; cada fila da un valor de x y el valor de y que le corresponde.`,
      })
    : undefined;

  const sortedX = pairs.map(([x]) => x).slice().sort((a, b) => a - b);
  const xsTex = sortedX.join(', ');
  const solution: SolutionStep[] = isFn
    ? [
        step(
          r`Una relación es función cuando **cada entrada** $x$ tiene **una sola** salida $y$. Mira solo las entradas y revisa si alguna se repite.`,
          r`x:\ ${xsTex}`,
          { prompt: r`¿Cuántas entradas $x$ distintas hay?`, answer: ans.num(pairs.length) },
        ),
        step(
          r`Ninguna entrada se repite, así que cada $x$ tiene una sola salida.${
            level >= 2 ? r` Que dos entradas distintas compartan la misma salida $y$ no es problema: lo que se prohíbe es que una **misma entrada** dé **dos salidas distintas**.` : ''
          }`,
        ),
        step(r`Por lo tanto, $y$ **sí** es una función de $x$.`),
      ]
    : [
        step(
          r`Una relación es función cuando **cada entrada** $x$ tiene **una sola** salida $y$. Mira solo las entradas y busca alguna que se repita.`,
          r`x:\ ${xsTex}`,
          { prompt: r`¿Qué valor de $x$ aparece dos veces?`, answer: ans.num(dupX) },
        ),
        step(
          r`La entrada $x = ${dupX}$ aparece con dos salidas distintas: $y = ${dupY[0]}$ y $y = ${dupY[1]}$.`,
          r`${fmt.point(dupX, dupY[0])}\quad\text{y}\quad ${fmt.point(dupX, dupY[1])}`,
        ),
        step(r`Una misma entrada produce dos salidas, así que $y$ **no** es una función de $x$.`),
      ];

  return {
    variant: 'tabla',
    statement,
    figure,
    answer: yesNo(isFn),
    seconds: level === 1 ? 30 : 45,
    hints: [
      r`Ignora por un momento los valores de $y$ y fíjate solo en la lista de valores de $x$.`,
      r`Una función puede repetir una salida, pero no puede repetir una entrada con salidas distintas.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ecuación                                                       */
/* -------------------------------------------------------------------------- */

interface EqCase {
  tex: string;
  isFn: boolean;
  solution: SolutionStep[];
}

const absTex = (inner: string): string => r`\left| ${inner} \right|`;

function eqCase(rng: Rng, level: Level): EqCase {
  type Kind = 'lineal' | 'parabola' | 'implicita' | 'abs' | 'raiz' | 'cubica' | 'hiperbola' | 'x-y2' | 'circulo' | 'y2-x' | 'abs-y';
  const pools: Record<Level, Kind[]> = {
    1: ['lineal', 'parabola', 'x-y2', 'circulo'],
    2: ['parabola', 'implicita', 'abs', 'raiz', 'x-y2', 'circulo', 'y2-x'],
    3: ['abs', 'raiz', 'cubica', 'hiperbola', 'circulo', 'y2-x', 'abs-y'],
  };
  const kind = rng.pick(pools[level]);

  const fnSteps = (rule: string, rulMath: string, x0: number, y0: number, why: string): SolutionStep[] => [
    step(r`Una relación es función cuando **cada** $x$ da **un solo** $y$. ${rule}`, rulMath),
    step(
      r`Prueba con un valor concreto, por ejemplo $x = ${x0}$: ¿cuántos valores de $y$ salen?`,
      r`x = ${x0} \;\Rightarrow\; y = ${y0}`,
      { prompt: r`¿Cuántos valores de $y$ corresponden a $x = ${x0}$?`, answer: ans.num(1) },
    ),
    step(r`${why} Para cualquier $x$ pasa lo mismo, así que $y$ **sí** es función de $x$.`),
  ];
  const notSteps = (subst: string, solveMath: string, x0: number, t: number, why: string): SolutionStep[] => [
    step(
      r`Una relación es función cuando **cada** $x$ da **un solo** $y$. Para ver si falla, sustituye un valor concreto de $x$, por ejemplo $x = ${x0}$.`,
      subst,
    ),
    step(
      r`${why}`,
      solveMath,
      { prompt: r`¿Cuántos valores de $y$ salen para $x = ${x0}$?`, answer: ans.num(2) },
    ),
    step(r`A la misma entrada $x = ${x0}$ le tocan dos salidas, $y = ${t}$ y $y = ${-t}$. Entonces $y$ **no** es función de $x$.`),
  ];

  switch (kind) {
    case 'lineal': {
      const m = rng.intNZ(-4, 4);
      const b = rng.intNZ(-6, 6);
      const x0 = rng.int(1, 4);
      return {
        tex: `y = ${fmt.linear(m, b)}`,
        isFn: true,
        solution: fnSteps(r`Aquí $y$ ya está despejada: el lado derecho es un cálculo que da un único número para cada $x$.`, `y = ${fmt.linear(m, b)}`, x0, m * x0 + b, r`Con $x = ${x0}$ se hacen las operaciones indicadas y sale un solo resultado.`),
      };
    }
    case 'parabola': {
      const a = rng.pick([1, 1, 2, -1]);
      const c = rng.intNZ(-5, 5);
      const x0 = rng.int(1, 3);
      const poly = fmt.terms([[a, 'x^{2}'], [c, '']]);
      return {
        tex: `y = ${poly}`,
        isFn: true,
        solution: fnSteps(
          r`Aquí $y$ ya está despejada: el lado derecho da un único número para cada $x$.`,
          `y = ${poly}`,
          x0,
          a * x0 * x0 + c,
          r`Al elevar al cuadrado y operar sale un solo resultado. (Que $x = ${x0}$ y $x = ${-x0}$ den la misma $y$ no es problema.)`,
        ),
      };
    }
    case 'implicita': {
      const a = rng.intNZ(-3, 3);
      const b = rng.pick([2, 3, 4]);
      const c = rng.intNZ(-8, 8);
      const x0 = rng.int(1, 3);
      const rhs = fmt.terms([[-a, 'x'], [c, '']]);
      const num = c - a * x0;
      return {
        tex: `${fmt.terms([[a, 'x'], [b, 'y']])} = ${c}`,
        isFn: true,
        solution: [
          step(r`Una relación es función cuando **cada** $x$ da **un solo** $y$. Despeja $y$ para ver qué pasa.`, `y = \\frac{${rhs}}{${b}}`),
          step(
            r`Prueba con $x = ${x0}$: el numerador es un único número y el denominador no es cero.`,
            r`y = \frac{${num}}{${b}} = ${fmt.frac(num, b)}`,
            { prompt: r`¿Cuántos valores de $y$ corresponden a $x = ${x0}$?`, answer: ans.num(1) },
          ),
          step(r`Para cada $x$ sale un único valor de $y$, así que $y$ **sí** es función de $x$.`),
        ],
      };
    }
    case 'abs': {
      const c = rng.intNZ(-4, 4);
      const x0 = rng.int(-3, 3);
      const inner = fmt.terms([[1, 'x'], [-c, '']]);
      return {
        tex: `y = ${absTex(inner)}`,
        isFn: true,
        solution: fnSteps(
          r`Aquí $y$ ya está despejada: el lado derecho es un valor absoluto, que siempre da un solo número.`,
          `y = ${absTex(inner)}`,
          x0,
          Math.abs(x0 - c),
          r`El valor absoluto de un número es un único número no negativo.`,
        ),
      };
    }
    case 'raiz': {
      const c = rng.intNZ(-4, 4);
      const t = rng.int(1, 3);
      const x0 = c + t * t;
      const inner = fmt.terms([[1, 'x'], [-c, '']]);
      return {
        tex: `y = \\sqrt{${inner}}`,
        isFn: true,
        solution: fnSteps(
          r`Aquí $y$ ya está despejada. El símbolo $\sqrt{\ }$ denota la raíz cuadrada **principal**, que es una sola cantidad (la no negativa).`,
          `y = \\sqrt{${inner}}`,
          x0,
          t,
          r`La raíz principal de $${t * t}$ es $${t}$, no $\pm ${t}$. (Hay valores de $x$ sin salida, como los que hacen negativo el radicando; eso tampoco impide que sea función.)`,
        ),
      };
    }
    case 'cubica': {
      const c = rng.intNZ(-5, 5);
      const t = rng.pick([2, -2, 3, -1]);
      const x0 = t * t * t - c;
      return {
        tex: `y^{3} = ${fmt.terms([[1, 'x'], [c, '']])}`,
        isFn: true,
        solution: [
          step(
            r`Una relación es función cuando **cada** $x$ da **un solo** $y$. Despeja $y$ con raíz cúbica.`,
            `y = \\sqrt[3]{${fmt.terms([[1, 'x'], [c, '']])}}`,
          ),
          step(
            r`Prueba con $x = ${x0}$. A diferencia de la raíz cuadrada, un número real tiene **una sola** raíz cúbica real (no hay $\pm$).`,
            r`y = \sqrt[3]{${x0 + c}} = ${t}`,
            { prompt: r`¿Cuántos valores reales de $y$ corresponden a $x = ${x0}$?`, answer: ans.num(1) },
          ),
          step(r`Para cada $x$ sale un único valor de $y$, así que $y$ **sí** es función de $x$.`),
        ],
      };
    }
    case 'hiperbola': {
      const k = rng.intNZ(-6, 6, [1, -1]);
      const x0 = rng.pick([2, -2, 3, -3]);
      return {
        tex: `xy = ${k}`,
        isFn: true,
        solution: [
          step(
            r`Una relación es función cuando **cada** $x$ da **un solo** $y$. Despeja $y$ (se puede dividir entre $x$ cuando $x \neq 0$).`,
            r`y = \frac{${k}}{x}, \qquad x \neq 0`,
          ),
          step(
            r`Prueba con $x = ${x0}$: sale un único valor.`,
            r`y = \frac{${k}}{${fmt.paren(x0)}} = ${fmt.frac(k, x0)}`,
            { prompt: r`¿Cuántos valores de $y$ corresponden a $x = ${x0}$?`, answer: ans.num(1) },
          ),
          step(r`Para $x = 0$ no hay ninguna $y$ (no es un problema: la función simplemente no está definida ahí). A cada $x \neq 0$ le toca un único $y$, así que $y$ **sí** es función de $x$.`),
        ],
      };
    }
    case 'x-y2': {
      const c = rng.intNZ(-4, 4);
      const t = rng.int(2, 3);
      const x0 = c + t * t;
      return {
        tex: `x = ${fmt.terms([[1, 'y^{2}'], [c, '']])}`,
        isFn: false,
        solution: notSteps(
          r`${x0} = y^{2} ${fmt.signed(c)}`,
          r`y^{2} = ${t * t} \;\Rightarrow\; y = ${t} \ \text{ o } \ y = ${-t}`,
          x0,
          t,
          r`Despeja $y^2$ y saca raíz cuadrada: un cuadrado igual a ${t * t} tiene dos soluciones.`,
        ),
      };
    }
    case 'circulo': {
      const [R, x0, t] = rng.pick([[5, 3, 4], [5, 4, 3], [10, 6, 8], [13, 5, 12], [10, 8, 6]] as const);
      return {
        tex: `x^{2} + y^{2} = ${R * R}`,
        isFn: false,
        solution: notSteps(
          r`${x0}^{2} + y^{2} = ${R * R}`,
          r`y^{2} = ${R * R} - ${x0 * x0} = ${t * t} \;\Rightarrow\; y = ${t} \ \text{ o } \ y = ${-t}`,
          x0,
          t,
          r`Despeja $y^2$ y saca raíz cuadrada: hay dos soluciones. (Es una circunferencia: la recta vertical $x = ${x0}$ la corta en dos puntos.)`,
        ),
      };
    }
    case 'y2-x': {
      const c = rng.intNZ(-4, 4);
      const t = rng.int(2, 4);
      const x0 = t * t - c;
      return {
        tex: `y^{2} = ${fmt.terms([[1, 'x'], [c, '']])}`,
        isFn: false,
        solution: notSteps(
          r`y^{2} = ${x0} ${fmt.signed(c)}`,
          r`y^{2} = ${t * t} \;\Rightarrow\; y = ${t} \ \text{ o } \ y = ${-t}`,
          x0,
          t,
          r`Sustituye y saca raíz cuadrada: un cuadrado igual a ${t * t} tiene dos soluciones.`,
        ),
      };
    }
    default: {
      // abs-y:  |y| = x + c
      const c = rng.intNZ(-3, 3);
      const t = rng.int(2, 5);
      const x0 = t - c;
      return {
        tex: `${absTex('y')} = ${fmt.terms([[1, 'x'], [c, '']])}`,
        isFn: false,
        solution: notSteps(
          r`${absTex('y')} = ${x0} ${fmt.signed(c)} = ${t}`,
          r`${absTex('y')} = ${t} \;\Rightarrow\; y = ${t} \ \text{ o } \ y = ${-t}`,
          x0,
          t,
          r`El valor absoluto de $y$ vale ${t} cuando $y$ es ${t} o es ${-t}: hay dos soluciones.`,
        ),
      };
    }
  }
}

function ecuacion(rng: Rng, level: Level): Problem {
  let c = eqCase(rng, level);
  // Mantiene el equilibrio entre funciones y no funciones.
  const wantFn = rng.bool();
  for (let i = 0; i < 12 && c.isFn !== wantFn; i++) c = eqCase(rng, level);
  return {
    variant: 'ecuacion',
    statement: r`Verdadero o falso: la ecuación $${c.tex}$ define a $y$ como una función de $x$.`,
    answer: yesNo(c.isFn),
    seconds: level === 3 ? 75 : 55,
    hints: [
      r`Elige un valor de $x$ y averigua cuántos valores de $y$ cumplen la ecuación.`,
      r`Si para algún $x$ salen dos valores de $y$ (por ejemplo, por un $\pm$ al sacar raíz cuadrada), no es función.`,
    ],
    solution: c.solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: gráfica (prueba de la recta vertical)                          */
/* -------------------------------------------------------------------------- */

type GraphParts = Omit<GraphSpec, 'type' | 'alt' | 'x' | 'y'>;

interface Shape {
  parts: GraphParts;
  alt: string;
  isFn: boolean;
  /** Recta vertical de prueba y puntos donde corta la gráfica (solo los que pertenecen a ella). */
  x0: number;
  ys: number[];
  /** Nombre corto para el texto de la solución. */
  name: string;
  /** Ver «Sí es función» abajo. */
  extra?: string;
}

const WIN: [number, number] = [-6, 6];
const FIG = (s: Shape, cut = false): GraphSpec =>
  graph({
    x: WIN,
    y: WIN,
    equalAspect: true,
    ...s.parts,
    ...(cut
      ? {
          vlines: [{ at: s.x0, color: 'naranja' as const, dashed: true }],
          points: [
            ...(s.parts.points ?? []),
            ...s.ys.map((y) => ({ x: s.x0, y, color: 'rojo' as const })),
          ],
        }
      : {}),
    alt: cut
      ? `${s.alt} Una recta vertical punteada en x igual a ${s.x0} la corta en ${s.ys.length === 1 ? 'un punto' : `${s.ys.length} puntos`}, marcad${s.ys.length === 1 ? 'o' : 'os'} en rojo.`
      : s.alt,
  });

function shapeFn(rng: Rng, level: Level): Shape {
  const kinds: string[] = level === 1 ? ['parabola', 'recta', 'raiz'] : ['parabola', 'raiz', 'cubica', 'abs', 'saltos', 'saltos'];
  const k = rng.pick(kinds);
  switch (k) {
    case 'parabola': {
      const a = rng.pick([1, -1]);
      const c = rng.int(-2, 2);
      const x0 = rng.intNZ(-2, 2);
      return {
        parts: { fns: [{ expr: ex.terms([[a, 'x^2'], [c, '']]), color: 'azul' }] },
        alt: `Parábola azul que abre hacia ${a > 0 ? 'arriba' : 'abajo'}.`,
        isFn: true, x0, ys: [a * x0 * x0 + c], name: 'parábola',
      };
    }
    case 'recta': {
      const m = rng.pick([-2, -1, 1, 2]);
      const b = rng.int(-2, 2);
      const x0 = rng.intNZ(-2, 2);
      return {
        parts: { fns: [{ expr: ex.terms([[m, 'x'], [b, '']]), color: 'azul' }] },
        alt: `Recta azul que ${m > 0 ? 'sube' : 'baja'} de izquierda a derecha.`,
        isFn: true, x0, ys: [m * x0 + b], name: 'recta',
      };
    }
    case 'raiz': {
      const c = rng.int(-3, 2);
      const t = rng.int(1, 2);
      return {
        parts: { fns: [{ expr: `sqrt(${ex.terms([[1, 'x'], [-c, '']])})`, color: 'azul' }] },
        alt: `Curva azul que empieza en el punto ${c} coma 0 y sube hacia la derecha, cada vez más despacio.`,
        isFn: true, x0: c + t * t, ys: [t], name: 'media parábola acostada hacia la derecha',
      };
    }
    case 'cubica': {
      const x0 = rng.pick([-2, 2]);
      return {
        parts: { fns: [{ expr: 'x^3/2', color: 'azul' }] },
        alt: `Curva azul en forma de S que baja a la izquierda y sube a la derecha, pasando por el origen.`,
        isFn: true, x0, ys: [(x0 * x0 * x0) / 2], name: 'curva en S',
      };
    }
    case 'abs': {
      const h = rng.int(-2, 2);
      const kk = rng.int(-3, 0);
      const t = rng.int(1, 3);
      return {
        parts: { fns: [{ expr: ex.terms([[1, `abs(${ex.terms([[1, 'x'], [-h, '']])})`], [kk, '']]), color: 'azul' }] },
        alt: `Curva azul en forma de V con la punta hacia abajo, en el punto ${h} coma ${kk}.`,
        isFn: true, x0: h + t, ys: [t + kk], name: 'V',
      };
    }
    default: {
      // Dos tramos con un salto: un punto cerrado y uno abierto en la misma x.
      const c = rng.int(-2, 2);
      let p1 = 1, q1 = 0, p2 = -1, q2 = 0;
      for (let i = 0; i < 100; i++) {
        p1 = rng.pick([-1, 0, 1, 2]);
        p2 = rng.pick([-1, 0, 1, 2]);
        q1 = rng.int(-3, 3);
        q2 = rng.int(-3, 3);
        const v1 = p1 * c + q1;
        const v2 = p2 * c + q2;
        if (v1 !== v2 && Math.abs(v1) <= 5 && Math.abs(v2) <= 5 && Math.abs(p1 * -5 + q1) <= 6 && Math.abs(p2 * 5 + q2) <= 6) break;
      }
      const v1 = p1 * c + q1;
      const v2 = p2 * c + q2;
      const closedLeft = rng.bool();
      return {
        parts: {
          fns: [
            { expr: ex.terms([[p1, 'x'], [q1, '']]), color: 'azul', domain: [-5, c] },
            { expr: ex.terms([[p2, 'x'], [q2, '']]), color: 'azul', domain: [c, 5] },
          ],
          points: [
            { x: c, y: v1, color: 'azul', open: !closedLeft },
            { x: c, y: v2, color: 'azul', open: closedLeft },
          ],
        },
        alt: `Dos tramos azules que se separan en x igual a ${c}: en ese valor hay un punto cerrado y, a otra altura, un punto abierto.`,
        isFn: true, x0: c, ys: [closedLeft ? v1 : v2], name: 'dos tramos con un punto abierto y uno cerrado',
        extra: r`En $x = ${c}$ hay un punto cerrado y uno abierto: el abierto **no** pertenece a la gráfica, así que la recta solo toca un punto.`,
      };
    }
  }
}

function shapeNot(rng: Rng, kind?: string): Shape {
  const k = kind ?? rng.pick(['circulo', 'lateral', 'elipse', 'dos-cerrados']);
  switch (k) {
    case 'circulo': {
      const R = rng.int(2, 3);
      const h = rng.int(-2, 2);
      const kk = rng.int(-2, 2);
      return {
        parts: { implicit: [{ expr: `(x - (${h}))^2 + (y - (${kk}))^2 - ${R * R}`, color: 'azul' }] },
        alt: `Circunferencia azul de radio ${R}, centrada en el punto ${h} coma ${kk}.`,
        isFn: false, x0: h, ys: [kk + R, kk - R], name: 'circunferencia',
      };
    }
    case 'lateral': {
      const a = rng.pick([1, -1]);
      const c = a > 0 ? rng.int(-3, 1) : rng.int(-1, 3);
      const t = rng.int(1, 2);
      return {
        parts: { implicit: [{ expr: `x - (${ex.terms([[a, 'y^2'], [c, '']])})`, color: 'azul' }] },
        alt: `Parábola azul acostada que abre hacia la ${a > 0 ? 'derecha' : 'izquierda'}, con su vértice sobre el eje x.`,
        isFn: false, x0: c + a * t * t, ys: [t, -t], name: 'parábola acostada',
      };
    }
    case 'elipse': {
      const a = rng.pick([3, 4, 5]);
      const b = rng.pick([2, 3]);
      return {
        parts: { implicit: [{ expr: `x^2/${a * a} + y^2/${b * b} - 1`, color: 'azul' }] },
        alt: `Óvalo azul centrado en el origen, más ancho que alto.`,
        isFn: false, x0: 0, ys: [b, -b], name: 'óvalo',
      };
    }
    default: {
      const c = rng.int(-2, 2);
      let p1 = 1, q1 = 0, p2 = -1, q2 = 0;
      for (let i = 0; i < 100; i++) {
        p1 = rng.pick([-1, 0, 1, 2]);
        p2 = rng.pick([-1, 0, 1, 2]);
        q1 = rng.int(-3, 3);
        q2 = rng.int(-3, 3);
        const v1 = p1 * c + q1;
        const v2 = p2 * c + q2;
        if (v1 !== v2 && Math.abs(v1) <= 5 && Math.abs(v2) <= 5 && Math.abs(p1 * -5 + q1) <= 6 && Math.abs(p2 * 5 + q2) <= 6) break;
      }
      const v1 = p1 * c + q1;
      const v2 = p2 * c + q2;
      return {
        parts: {
          fns: [
            { expr: ex.terms([[p1, 'x'], [q1, '']]), color: 'azul', domain: [-5, c] },
            { expr: ex.terms([[p2, 'x'], [q2, '']]), color: 'azul', domain: [c, 5] },
          ],
          points: [
            { x: c, y: v1, color: 'azul' },
            { x: c, y: v2, color: 'azul' },
          ],
        },
        alt: `Dos tramos azules que se separan en x igual a ${c}: en ese valor hay dos puntos cerrados, uno sobre otro.`,
        isFn: false, x0: c, ys: [v1, v2], name: 'dos tramos con dos puntos cerrados en la misma x',
      };
    }
  }
}

function grafica(rng: Rng, level: Level): Problem {
  const pick4 = level >= 2 && rng.bool(0.5);
  if (pick4) {
    const good = shapeFn(rng, 3);
    const kinds = rng.pickN(['circulo', 'lateral', 'elipse', 'dos-cerrados'], 3);
    const bad = kinds.map((kd) => shapeNot(rng, kd));
    const options: ChoiceOption[] = [good, ...bad].map((s) => ({ figure: FIG(s) }));
    return {
      variant: 'grafica',
      statement: r`¿Cuál de las siguientes gráficas representa a $y$ como una función de $x$?`,
      answer: ans.choice(options, 0),
      seconds: 50,
      hints: [
        r`Imagina una recta vertical que se desliza de izquierda a derecha sobre cada gráfica.`,
        r`Si en algún momento la recta toca la gráfica en dos puntos, esa gráfica no es de una función.`,
      ],
      solution: [
        step(
          r`Usa la **prueba de la recta vertical**: una gráfica es de una función si ninguna recta vertical la corta en más de un punto.`,
        ),
        step(
          r`Descarta las que fallan: ${bad.map((b) => b.name).join('; ')}. En cada una hay una recta vertical que toca dos puntos.`,
          undefined,
          { prompt: r`¿Cuántas de las cuatro gráficas fallan la prueba de la recta vertical?`, answer: ans.num(3) },
        ),
        step(r`La única que pasa la prueba es la gráfica de tipo «${good.name}»: toda recta vertical la toca a lo más una vez.`, undefined, undefined, FIG(good, true)),
      ],
    };
  }

  const isFn = rng.bool();
  const s = isFn ? shapeFn(rng, level) : shapeNot(rng, level === 1 ? rng.pick(['circulo', 'lateral', 'elipse']) : undefined);
  const n = s.ys.length;
  return {
    variant: 'grafica',
    statement: r`Observa la gráfica. Verdadero o falso: $y$ es una función de $x$.`,
    figure: FIG(s),
    answer: yesNo(isFn),
    seconds: 35,
    hints: [
      r`Imagina rectas verticales que cruzan la gráfica, una para cada valor de $x$.`,
      r`Busca una recta vertical que toque la gráfica en dos puntos: si existe, no es función.`,
    ],
    solution: isFn
      ? [
          step(
            r`Usa la **prueba de la recta vertical**: si alguna recta vertical corta la gráfica en dos o más puntos, hay una entrada con dos salidas y no es función.`,
          ),
          step(
            r`Traza rectas verticales sobre la gráfica. Por ejemplo, la recta $x = ${s.x0}$ la toca en ${n === 1 ? 'un solo punto' : `${n} puntos`}.${s.extra ? ' ' + s.extra : ''}`,
            undefined,
            { prompt: r`¿En cuántos puntos corta la gráfica la recta vertical $x = ${s.x0}$?`, answer: ans.num(1) },
            FIG(s, true),
          ),
          step(r`Ninguna recta vertical la toca más de una vez, así que $y$ **sí** es función de $x$.`),
        ]
      : [
          step(
            r`Usa la **prueba de la recta vertical**: si alguna recta vertical corta la gráfica en dos o más puntos, hay una entrada con dos salidas y no es función.`,
          ),
          step(
            r`Mira la recta vertical $x = ${s.x0}$: corta la gráfica en ${n} puntos, en $y = ${s.ys[0]}$ y $y = ${s.ys[1]}$.`,
            undefined,
            { prompt: r`¿En cuántos puntos corta la gráfica la recta vertical $x = ${s.x0}$?`, answer: ans.num(2) },
            FIG(s, true),
          ),
          step(r`La entrada $x = ${s.x0}$ tiene dos salidas, así que $y$ **no** es función de $x$.`),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor de k                                                     */
/* -------------------------------------------------------------------------- */

function valorK(rng: Rng, level: Level): Problem {
  const m = level === 1 ? 2 : level === 2 ? 3 : 4; // pares fijos
  const xs = rng.distinctInts(m, -5, 9);
  const v = rng.int(-4, 9);
  const ys: number[] = [];
  for (let i = 0; i < m; i++) {
    let y = rng.int(-4, 9);
    if (y === v) y += rng.pick([1, 2]);
    ys.push(y);
  }
  // Nivel 3: un par ya tiene la misma salida v, así que k puede ser su x sin romper la función.
  let trap = -1;
  if (level === 3) {
    trap = rng.int(0, m - 1);
    ys[trap] = v;
  }
  const kPos = rng.int(0, m); // posición de (k, v) en la lista
  const items: string[] = xs.map((x, i) => fmt.point(x, ys[i]));
  items.splice(kPos, 0, r`(k, ${v})`);
  const bad = xs.filter((_, i) => i !== trap).sort((a, b) => a - b);

  return {
    variant: 'valor-k',
    statement: r`Considera la relación $\{${items.join(', ')}\}$, donde cada par es $(x, y)$. Halla **todos** los valores de $k$ para los que $y$ **no** es función de $x$.`,
    answer: ans.set(bad, { label: 'k' }),
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`Para que no sea función, la entrada $x = k$ debe coincidir con la entrada de otro par que tenga una salida distinta de $${v}$.`,
      level === 3
        ? r`Si el otro par ya tiene salida $${v}$, repetirlo no crea un conflicto: sería el mismo par.`
        : r`Revisa uno por uno los valores de $x$ de los otros pares.`,
    ],
    solution: [
      step(
        r`El par $(k, ${v})$ tiene entrada $k$ y salida $${v}$. Habrá un problema solo si $k$ coincide con la entrada de otro par que tenga **otra** salida.`,
      ),
      step(
        r`Compara con cada par: $k = x$ crea conflicto cuando la salida de ese par es distinta de ${v}.`,
        r`\begin{array}{l} ${xs
          .map((x, i) => r`${fmt.point(x, ys[i])}:\ ${ys[i] === v ? r`\text{misma salida: sin conflicto}` : r`\text{conflicto si } k = ${x}`}`)
          .join(r` \\ `)} \end{array}`,
        { prompt: r`¿Cuántos valores de $k$ hacen que no sea función?`, answer: ans.num(bad.length) },
      ),
      step(
        r`${trap >= 0 ? `El valor $k = ${xs[trap]}$ no cuenta: el par $(${xs[trap]}, ${v})$ ya está en la relación y no se crea una segunda salida. ` : ''}Los valores que rompen la función son:`,
        r`k = ${bad.join(', ')}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones/concepto',

  lesson: {
    intro: r`Una **función** es una regla que a cada entrada le asigna **exactamente una** salida. Si una misma entrada pudiera dar dos resultados distintos, no habría forma de predecir la salida, y por eso esa relación no es una función. Para decidirlo basta revisar que ninguna entrada $x$ se repita con salidas diferentes; en una gráfica, eso se ve con la prueba de la recta vertical.`,

    visual: {
      text: r`Piensa en una recta vertical que recorre la gráfica de izquierda a derecha. En la primera figura, la recta \naranja{$x = 1$} toca la curva \azul{$y = x^2 - 2$} en un solo punto \rojo{$(1, -1)$}: a esa entrada le toca una sola salida. En la segunda, la misma recta \naranja{$x = 2$} corta la circunferencia en **dos** puntos \rojo{rojos}: la entrada $x = 2$ tendría dos salidas, y por eso no es función. La tercera figura muestra lo mismo con tablas: lo que no puede repetirse es la entrada.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-4, 6],
            fns: [{ expr: 'x^2 - 2', color: 'azul' }],
            vlines: [{ at: 1, color: 'naranja', dashed: true }],
            points: [{ x: 1, y: -1, color: 'rojo', label: r`(1, -1)` }],
            alt: `Parábola azul que abre hacia arriba. Una recta vertical punteada naranja en x igual a uno la toca en un solo punto rojo, el punto uno coma menos uno.`,
          }),
          caption: r`La recta vertical \naranja{$x = 1$} toca la parábola \azul{$y = x^2 - 2$} una sola vez: **es función**.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-4, 4],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + y^2 - 9', color: 'azul' }],
            vlines: [{ at: 2, color: 'naranja', dashed: true }],
            points: [
              { x: 2, y: 'sqrt(5)', color: 'rojo', label: r`(2, \sqrt{5})` },
              { x: 2, y: '-sqrt(5)', color: 'rojo', label: r`(2, -\sqrt{5})` },
            ],
            alt: `Circunferencia azul de radio tres centrada en el origen. Una recta vertical punteada naranja en x igual a dos la corta en dos puntos rojos, uno arriba y otro abajo del eje x.`,
          }),
          caption: r`La recta \naranja{$x = 2$} corta la circunferencia \azul{$x^2 + y^2 = 9$} en dos puntos \rojo{rojos}: **no es función**.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$y$`],
            rows: [
              [r`$1$`, r`$5$`],
              [r`$2$`, r`$5$`],
              [r`$3$`, r`$7$`],
              [r`$\rojo{4}$`, r`$\rojo{2}$`],
              [r`$\rojo{4}$`, r`$\rojo{6}$`],
            ],
            alt: `Tabla de cinco filas. Las entradas uno y dos comparten la salida cinco, lo cual está permitido. La entrada cuatro aparece dos veces, con salidas dos y seis.`,
          }),
          caption: r`Que $x = 1$ y $x = 2$ den la misma salida $5$ está permitido. En cambio, la entrada \rojo{$4$} aparece con dos salidas distintas: **esta tabla no es función**.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una máquina expendedora. Marcas un código y siempre sale el mismo producto. Esa máquina es una función: a cada entrada le corresponde una sola salida. ' +
        'Ahora imagina que marcas el mismo código y a veces sale una bebida y a veces unas galletas. Esa máquina no es una función, porque no puedes saber qué va a salir. ' +
        'Con una tabla, revisas si algún número de entrada aparece dos veces con salidas distintas. Ojo: dos entradas diferentes sí pueden dar la misma salida; eso no es problema. Lo que no se vale es una misma entrada con dos salidas. ' +
        'Con una ecuación, despejas la ye y miras si queda un solo valor, o si aparece un más o menos. ' +
        'Con una gráfica, imagina una recta vertical que se desliza de izquierda a derecha. Si en algún momento toca la curva en dos puntos o más, no es función. Si siempre la toca a lo más una vez, sí lo es.',
      mnemonic: 'Una entrada, una salida. Si la recta vertical toca dos veces, no es función.',
      selfTalk: '¿Por qué está permitido que dos entradas distintas den la misma salida, pero no que una misma entrada dé dos salidas? Explícalo con la máquina expendedora.',
    },

    reading: {
      text: r`**Definición.** Una **función** es una regla que asigna a cada elemento $x$ de un conjunto, llamado **dominio**, **exactamente un** valor $y$. Cuando esto ocurre se dice que $y$ es función de $x$. De forma equivalente: si $x_1 = x_2$, entonces $y_1 = y_2$.

**Procedimiento.** Para decidir si una relación es función:

1. **Tabla o lista de pares:** revisa si algún valor de $x$ aparece más de una vez con valores de $y$ distintos.
2. **Ecuación:** despeja $y$, o sustituye un valor de $x$, y comprueba que siempre sale un solo valor de $y$. Una raíz par con $\pm$, como $y = \pm\sqrt{x}$, produce dos valores y por tanto no es función.
3. **Gráfica:** aplica la **prueba de la recta vertical**: si alguna recta vertical corta la gráfica en dos o más puntos, no es función.

**Notas.**

- Dos entradas distintas pueden compartir la misma salida; por ejemplo, $y = x^2$ da $y = 4$ para $x = 2$ y para $x = -2$, y sigue siendo función.
- Una entrada sin salida (como $x = 0$ en $y = \frac{1}{x}$) no impide que sea función: simplemente no pertenece al dominio.
- Una recta vertical $x = 3$ **no** es la gráfica de una función: la entrada $3$ tiene infinitas salidas.
- La raíz cuadrada $\sqrt{x}$ denota solo la raíz no negativa, por eso $y = \sqrt{x}$ sí es función.`,
      terms: [
        { term: 'Función', def: r`Regla que asigna a cada entrada $x$ del dominio exactamente una salida $y$.` },
        { term: 'Dominio', def: r`Conjunto de entradas $x$ para las que la regla produce una salida.` },
        { term: 'Prueba de la recta vertical', def: r`Una gráfica es la de una función si ninguna recta vertical la corta en más de un punto.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$: la recta vertical $x = a$ recorre la circunferencia. Antes de moverlo, **predice** cuántos puntos rojos habrá cuando $a = 0$ y cuando $a = 3$. Después comprueba. Anota para qué valores de $a$ la recta toca la circunferencia una sola vez y para cuáles la toca dos veces. Luego dibuja en papel una parábola $y = x^2$ y una parábola acostada $x = y^2$, y pasa un lápiz vertical sobre cada una: ¿en cuál el lápiz toca dos puntos a la vez? Concluye cuál es función y por qué.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 1 }],
        graph: graph({
          x: [-4, 4],
          y: [-4, 4],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - 9', color: 'azul' }],
          vlines: [{ at: 'a', color: 'naranja', dashed: true }],
          points: [
            { x: 'a', y: 'sqrt(9 - a^2)', color: 'rojo' },
            { x: 'a', y: '-sqrt(9 - a^2)', color: 'rojo' },
          ],
          alt: `Circunferencia azul de radio tres con una recta vertical punteada que se mueve según el deslizador a; los puntos rojos marcan donde la recta la corta.`,
        }),
        readouts: [
          { label: r`Valor de $x$ (la recta)`, expr: 'a', decimals: 1 },
          { label: r`Salida positiva $y$`, expr: 'sqrt(9 - a^2)', decimals: 2 },
          { label: r`Salida negativa $y$`, expr: '-sqrt(9 - a^2)', decimals: 2 },
        ],
        prompt: r`Mueve la recta \naranja{$x = a$}. Cuando corta en dos puntos \rojo{rojos}, la entrada $a$ tiene dos salidas. ¿Qué pasa en $a = 3$ y en $a = -3$?`,
      },
    },

    formulas: [
      r`\text{Función: a cada } x \text{ del dominio le corresponde un único } y`,
      r`x_1 = x_2 \;\Rightarrow\; y_1 = y_2`,
      r`\text{Prueba de la recta vertical: ninguna recta } x = a \text{ corta la gráfica en más de un punto}`,
    ],

    mistakes: [
      {
        wrong: r`La tabla con $x$: $1, 2, 3$ y $y$: $5, 5, 7$ no es función porque el $5$ se repite.`,
        right: r`Sí es función: ninguna **entrada** $x$ se repite.`,
        why: r`Lo que está prohibido es que una misma entrada tenga dos salidas distintas. Que dos entradas distintas den la misma salida está permitido. Mira siempre primero la columna de $x$.`,
      },
      {
        wrong: r`$x = y^2$ es función: para $x = 4$ sale $y = 2$.`,
        right: r`Para $x = 4$ salen $y = 2$ **y** $y = -2$; no es función.`,
        why: r`Al sacar raíz cuadrada en una ecuación aparecen dos soluciones, $\pm$. Para decidir hay que contar **todas** las salidas de una entrada, no solo la primera que encuentres.`,
      },
      {
        wrong: r`Una recta vertical como $x = 3$ es función porque es una recta.`,
        right: r`$x = 3$ no es función: la entrada $3$ tiene infinitas salidas.`,
        why: r`Ser recta no basta. La recta vertical $x = 3$ queda cortada en muchos puntos por sí misma: aplica la prueba de la recta vertical.`,
      },
    ],

    realWorld: r`Una tarifa de taxi según los kilómetros, el precio de un producto según su peso o la temperatura según la hora del día son funciones: cada entrada da un único resultado, y por eso se pueden predecir y calcular.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'ecuacion':
        return ecuacion(rng, level);
      case 'grafica':
        return grafica(rng, level);
      case 'valor-k':
        return valorK(rng, level);
      default:
        return tabla(rng, level);
    }
  },
});
