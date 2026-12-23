/**
 * Gráficas de funciones básicas: lineal, cuadrática, cúbica, raíz cuadrada, valor absoluto y recíproca.
 * Reconocerlas (por figura, ecuación o propiedades), conocer su dominio y rango y bosquejarlas con puntos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { ChoiceOption, GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['reconocer', 'ecuacion-a-grafica', 'dominio-rango', 'marcar-puntos'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Modelo de las seis familias                                                */
/* -------------------------------------------------------------------------- */

type Fam = 'lineal' | 'cuadratica' | 'cubica' | 'raiz' | 'abs' | 'reciproca';
const FAMS: Fam[] = ['lineal', 'cuadratica', 'cubica', 'raiz', 'abs', 'reciproca'];
const NAME: Record<Fam, string> = {
  lineal: 'Lineal',
  cuadratica: 'Cuadrática',
  cubica: 'Cúbica',
  raiz: 'Raíz cuadrada',
  abs: 'Valor absoluto',
  reciproca: 'Recíproca',
};

interface Fn {
  fam: Fam;
  /** Factor (pendiente en la lineal). */
  a: Frac;
  /** Ordenada al origen (solo la lineal). */
  b: Frac;
}

const mk = (fam: Fam, a: number | Frac = 1, b: number = 0): Fn => ({ fam, a: a instanceof Frac ? a : Frac.of(a), b: Frac.of(b) });

/** Lado derecho en LaTeX. */
function fnTex(f: Fn): string {
  switch (f.fam) {
    case 'lineal':
      return fmt.terms([[f.a, 'x'], [f.b, '']]);
    case 'cuadratica':
      return fmt.coef(f.a, 'x^{2}');
    case 'cubica':
      return fmt.coef(f.a, 'x^{3}');
    case 'raiz':
      return fmt.coef(f.a, r`\sqrt{x}`);
    case 'abs':
      return fmt.coef(f.a, r`\left| x \right|`);
    default: {
      const num = f.a.abs();
      return `${f.a.n < 0 ? '-' : ''}\\frac{${fmt.num(num)}}{x}`;
    }
  }
}

/** Lado derecho en sintaxis del motor. */
function fnEx(f: Fn): string {
  switch (f.fam) {
    case 'lineal':
      return ex.terms([[f.a, 'x'], [f.b, '']]);
    case 'cuadratica':
      return ex.coef(f.a, 'x^2');
    case 'cubica':
      return ex.coef(f.a, 'x^3');
    case 'raiz':
      return ex.coef(f.a, 'sqrt(x)');
    case 'abs':
      return ex.coef(f.a, 'abs(x)');
    default:
      return `(${ex.num(f.a)})/x`;
  }
}

/** f(x) exacto (null si no está definida o no es racional). */
function fnAt(f: Fn, x: Frac): Frac | null {
  switch (f.fam) {
    case 'lineal':
      return f.a.mul(x).add(f.b);
    case 'cuadratica':
      return f.a.mul(x.pow(2));
    case 'cubica':
      return f.a.mul(x.pow(3));
    case 'raiz': {
      if (x.n < 0) return null;
      const sn = Math.sqrt(x.n);
      const sd = Math.sqrt(x.d);
      return Number.isInteger(sn) && Number.isInteger(sd) ? f.a.mul(Frac.of(sn, sd)) : null;
    }
    case 'abs':
      return f.a.mul(x.abs());
    default:
      return x.isZero() ? null : f.a.div(x);
  }
}

/** Dominio y rango en notación del motor. */
function domRange(f: Fn): { dom: string; ran: string; domTex: string; ranTex: string } {
  const pos = f.a.n > 0;
  const ALL = { e: 'R', t: r`\R` };
  const NONNEG = { e: '[0, inf)', t: r`[0, \infty)` };
  const NONPOS = { e: '(-inf, 0]', t: r`(-\infty, 0]` };
  const NOZERO = { e: '(-inf, 0) U (0, inf)', t: r`(-\infty, 0) \cup (0, \infty)` };
  switch (f.fam) {
    case 'lineal':
    case 'cubica':
      return { dom: ALL.e, ran: ALL.e, domTex: ALL.t, ranTex: ALL.t };
    case 'cuadratica':
    case 'abs': {
      const rg = pos ? NONNEG : NONPOS;
      return { dom: ALL.e, ran: rg.e, domTex: ALL.t, ranTex: rg.t };
    }
    case 'raiz': {
      const rg = pos ? NONNEG : NONPOS;
      return { dom: NONNEG.e, ran: rg.e, domTex: NONNEG.t, ranTex: rg.t };
    }
    default:
      return { dom: NOZERO.e, ran: NOZERO.e, domTex: NOZERO.t, ranTex: NOZERO.t };
  }
}

const WIN: [number, number] = [-5, 5];

/** Gráfica de la función con ejes de −5 a 5 (descripción neutra, para no revelar la respuesta). */
function famGraph(f: Fn, alt = 'Gráfica azul de una función, trazada sobre ejes de menos cinco a cinco.'): GraphSpec {
  return graph({ x: WIN, y: WIN, equalAspect: true, fns: [{ expr: fnEx(f), color: 'azul' }], alt });
}

/** Un representante al azar de la familia: más variedad según el nivel. */
function randomFn(rng: Rng, fam: Fam, level: Level): Fn {
  if (level === 1) return fam === 'lineal' ? mk('lineal', rng.pick([1, 1, -1]), 0) : mk(fam, 1);
  const scales = level === 2 ? [1, 1, -1, 2] : [1, -1, 2, -2, Frac.of(1, 2), Frac.of(-1, 2)];
  const a = rng.pick(scales);
  if (fam === 'lineal') {
    const m = rng.pick(level === 2 ? [1, -1, 2, -2] : [1, -1, 2, -2, Frac.of(1, 2), Frac.of(-1, 2)]);
    return mk('lineal', m, rng.int(-2, 2));
  }
  if (fam === 'reciproca') return mk(fam, rng.pick([1, -1, 2, -2]));
  if (fam === 'cubica' || fam === 'cuadratica' || fam === 'abs') return mk(fam, a);
  return mk(fam, rng.pick([1, -1, 2]));
}

/** ¿Dos funciones tienen la misma gráfica? */
const sameFn = (p: Fn, q: Fn): boolean => p.fam === q.fam && p.a.equals(q.a) && p.b.equals(q.b);

/* -------------------------------------------------------------------------- */
/*  Variante 1: reconocer (figura o descripción)                               */
/* -------------------------------------------------------------------------- */

/** Descripciones de propiedades que identifican a cada familia (cualquiera de las dos). */
const CLUES: Record<Fam, string[]> = {
  lineal: [r`Su gráfica es una recta que pasa por el origen y por el punto $(1, 1)$.`, r`Su gráfica es una recta que pasa por $(0, 0)$, $(2, 2)$ y $(-3, -3)$.`],
  cuadratica: [r`Su gráfica es una parábola con vértice en el origen que abre hacia arriba, y pasa por $(2, 4)$.`, r`Es simétrica respecto al eje $y$, tiene forma de U suave y pasa por $(-3, 9)$.`],
  cubica: [r`Su gráfica pasa por el origen y por los puntos $(2, 8)$ y $(-2, -8)$.`, r`Su gráfica tiene forma de S: baja por la izquierda, se aplana en el origen y sube por la derecha; pasa por $(-1, -1)$ y $(2, 8)$.`],
  raiz: [r`Solo está definida para $x \ge 0$ y pasa por $(4, 2)$.`, r`Su gráfica empieza en el origen, solo existe a la derecha del eje $y$ y pasa por $(9, 3)$.`],
  abs: [r`Su gráfica tiene forma de V con la punta en el origen, y pasa por $(-3, 3)$ y $(3, 3)$.`, r`Es simétrica respecto al eje $y$, tiene una esquina en el origen y pasa por $(-2, 2)$.`],
  reciproca: [r`No está definida en $x = 0$, su gráfica tiene dos ramas y pasa por $(2, \frac{1}{2})$.`, r`Su gráfica tiene dos ramas que nunca tocan los ejes y pasa por $(1, 1)$ y por $(-1, -1)$.`],
};

const FAM_TRAIT: Record<Fam, string> = {
  lineal: r`una **recta**`,
  cuadratica: r`una **parábola** (forma de U, con vértice)`,
  cubica: r`una curva **en forma de S**, plana cerca del origen`,
  raiz: r`una **media parábola acostada**: nace en un punto y avanza hacia la derecha`,
  abs: r`una **V** con una esquina`,
  reciproca: r`**dos ramas** que se acercan a los ejes sin tocarlos`,
};

function reconocer(rng: Rng, level: Level): Problem {
  const fam = rng.pick(FAMS);
  const withClue = level === 3 && rng.bool(0.5);
  const others = rng.pickN(FAMS.filter((x) => x !== fam), 3);
  const options = [NAME[fam], ...others.map((o) => NAME[o])];

  if (withClue) {
    const clue = rng.pick(CLUES[fam]);
    return {
      variant: 'reconocer',
      statement: r`${clue} ¿De cuál de las funciones básicas se trata?`,
      answer: ans.choice(options, 0),
      seconds: 45,
      hints: [r`Piensa en las seis gráficas básicas y descarta las que no cumplen alguna de las propiedades que se mencionan.`, r`Comprueba si el punto indicado cumple la regla de cada candidata.`],
      solution: [
        step(r`Repasa lo que dice la descripción: ${clue}`),
        step(r`Compara con las seis gráficas básicas. Solo una cumple **todas** las propiedades: la función **${NAME[fam].toLowerCase()}**, cuya gráfica es ${FAM_TRAIT[fam]}.`),
      ],
    };
  }

  const f = randomFn(rng, fam, level);
  const shown = fnTex(f);
  return {
    variant: 'reconocer',
    statement: r`¿Qué tipo de función básica tiene esta gráfica?`,
    figure: famGraph(f),
    answer: ans.choice(options, 0),
    seconds: 30,
    hints: [r`Fíjate en la forma general: ¿es una recta, una U, una S, una V, una curva que nace en un punto o dos ramas separadas?`, r`Observa si la gráfica pasa por el origen, si es simétrica y si hay valores de $x$ donde no existe.`],
    solution: [
      step(r`Describe la forma que ves: ${FAM_TRAIT[fam]}.`),
      step(r`Esa forma corresponde a la función **${NAME[fam].toLowerCase()}**; en este caso su ecuación es $y = ${shown}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: de la ecuación a la gráfica                                    */
/* -------------------------------------------------------------------------- */

function ecuacionAGrafica(rng: Rng, level: Level): Problem {
  const fam = rng.pick(FAMS);
  const f = randomFn(rng, fam, level);
  const distract: Fn[] = [];
  const add = (g: Fn): void => {
    if (!sameFn(g, f) && !distract.some((d) => sameFn(d, g))) distract.push(g);
  };
  const otherFams = rng.shuffle(FAMS.filter((x) => x !== fam));
  if (level >= 2) {
    // Errores típicos: reflejar la gráfica o cambiar su inclinación.
    add({ ...f, a: f.a.neg() });
    const scaled = f.a.abs().equals(1) ? Frac.of(2).mul(f.a) : f.a.sign() === 1 ? Frac.of(1) : Frac.of(-1);
    if (f.fam !== 'lineal' || level === 3) add({ ...f, a: scaled });
  }
  for (const o of otherFams) {
    if (distract.length >= 3) break;
    add(randomFn(rng, o, level === 3 ? 2 : level));
  }
  const chosen = distract.slice(0, 3);
  const opts: ChoiceOption[] = [f, ...chosen].map((g) => ({ figure: famGraph(g) }));
  const eqTex = fnTex(f);

  const behaviour: Record<Fam, string> = {
    lineal: r`es una recta: ${f.a.n > 0 ? 'sube' : 'baja'} de izquierda a derecha${f.b.isZero() ? ' y pasa por el origen' : r` y corta el eje $y$ en $${fmt.num(f.b)}$`}`,
    cuadratica: r`es una parábola con vértice en el origen que abre hacia ${f.a.n > 0 ? 'arriba' : 'abajo'}`,
    cubica: r`es una curva en S, plana en el origen, que ${f.a.n > 0 ? 'sube' : 'baja'} de izquierda a derecha`,
    raiz: r`solo existe para $x \ge 0$: nace en el origen y ${f.a.n > 0 ? 'sube' : 'baja'} hacia la derecha`,
    abs: r`es una V con la punta en el origen, abierta hacia ${f.a.n > 0 ? 'arriba' : 'abajo'}`,
    reciproca: r`tiene dos ramas, en los cuadrantes ${f.a.n > 0 ? 'I y III' : 'II y IV'}, que nunca tocan los ejes`,
  };

  // Un punto de comprobación que quepa en la ventana.
  const candidates = (f.fam === 'raiz' ? [4, 1] : [2, 1, -2, -1, 3, -3]).map((v) => Frac.of(v));
  const test = candidates.find((c) => {
    const y = fnAt(f, c);
    return y !== null && Math.abs(y.toNumber()) <= 4.5;
  }) ?? Frac.of(1);
  const val = fnAt(f, test) as Frac;
  return {
    variant: 'ecuacion-a-grafica',
    statement: r`¿Cuál de las siguientes es la gráfica de $y = ${eqTex}$?`,
    answer: ans.choice(opts, 0),
    seconds: level === 1 ? 35 : 60,
    hints: [r`Primero identifica la familia (recta, parábola, V, S, media parábola o dos ramas) y después fíjate en el signo y en el tamaño del coeficiente.`, r`Sustituye un valor sencillo de $x$ para comprobar un punto de la gráfica.`],
    solution: [
      step(r`Reconoce la familia: $y = ${eqTex}$ es una función **${NAME[f.fam].toLowerCase()}**. Su gráfica ${behaviour[f.fam]}.`),
      step(
        r`Comprueba un punto para distinguir las gráficas parecidas (con otro signo o inclinación).`,
        r`x = ${fmt.num(test)} \;\Rightarrow\; y = ${fmt.num(val)}`,
        { prompt: r`¿Cuánto vale $y$ cuando $x = ${fmt.num(test)}$?`, answer: ans.frac(val) },
      ),
      step(r`Elige la gráfica que tiene esa forma y pasa por $(${fmt.num(test)}, ${fmt.num(val)})$.`, undefined, undefined, graph({ x: WIN, y: WIN, equalAspect: true, fns: [{ expr: fnEx(f), color: 'azul' }], points: [{ x: test.toNumber(), y: val.toNumber(), color: 'rojo' }], alt: `Gráfica azul de la función dada, con un punto rojo marcado sobre la curva.` })),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dominio y rango                                                */
/* -------------------------------------------------------------------------- */

function dominioRango(rng: Rng, level: Level): Problem {
  const fam = rng.pick(FAMS);
  const f = level === 1 ? mk(fam, 1) : fam === 'lineal' ? mk('lineal', rng.pick([2, -1, 3, Frac.of(1, 2)]), rng.int(-2, 2)) : mk(fam, rng.pick(level === 2 ? [1, -1, 2] : [-1, 2, -2, -1]));
  const dr = domRange(f);
  const eq = fnTex(f);
  const askWhich: 'dominio' | 'rango' | 'ambos' = level === 1 ? rng.pick(['dominio', 'rango']) : 'ambos';

  const x1 = fam === 'raiz' ? 4 : 2;
  const y1 = fnAt(f, Frac.of(x1)) as Frac;
  const tableFig = table({
    headers: [r`$x$`, r`$y$`],
    rows: (fam === 'raiz' ? [0, 1, 4, 9] : fam === 'reciproca' ? [-2, -1, 1, 2] : [-2, -1, 0, 1, 2]).map((x) => {
      const v = fnAt(f, Frac.of(x)) as Frac;
      return [`$${x}$`, `$${fmt.num(v)}$`];
    }),
    alt: `Tabla de valores de la función con algunas entradas x y sus salidas y.`,
  });

  const domReason: Record<Fam, string> = {
    lineal: r`No hay ninguna operación prohibida: se puede evaluar en cualquier número real.`,
    cuadratica: r`Elevar al cuadrado se puede hacer con cualquier número real.`,
    cubica: r`Elevar al cubo se puede hacer con cualquier número real.`,
    raiz: r`La raíz cuadrada solo está definida para números no negativos: $x \ge 0$.`,
    abs: r`El valor absoluto existe para cualquier número real.`,
    reciproca: r`No se puede dividir entre cero: $x \neq 0$.`,
  };
  const ranReason: Record<Fam, string> = {
    lineal: r`Al variar $x$ por todos los reales, la recta (no horizontal) recorre todos los valores de $y$.`,
    cuadratica: f.a.n > 0 ? r`Un cuadrado nunca es negativo, así que $y = ${eq} \ge 0$, y alcanza todos los valores desde $0$.` : r`Un cuadrado nunca es negativo, y al multiplicarlo por un número negativo queda $y \le 0$; alcanza todos los valores hasta $0$.`,
    cubica: r`Un cubo toma valores positivos y negativos tan grandes como se quiera: $y$ recorre todos los reales.`,
    raiz: f.a.n > 0 ? r`La raíz cuadrada principal nunca es negativa: $y \ge 0$, y alcanza todos los valores desde $0$.` : r`La raíz cuadrada principal nunca es negativa; con coeficiente negativo queda $y \le 0$, y alcanza todos los valores hasta $0$.`,
    abs: f.a.n > 0 ? r`Un valor absoluto nunca es negativo: $y \ge 0$, y alcanza todos los valores desde $0$.` : r`Un valor absoluto nunca es negativo; con coeficiente negativo queda $y \le 0$, y alcanza todos los valores hasta $0$.`,
    reciproca: r`Un cociente $\frac{k}{x}$ con $k \neq 0$ nunca vale $0$, y toma cualquier otro valor: $y \neq 0$.`,
  };

  const steps: SolutionStep[] = [
    step(
      r`Evalúa algunos puntos para ver cómo se comporta la función (no hace falta que sean muchos).`,
      undefined,
      { prompt: r`¿Cuánto vale $f(${x1})$?`, answer: ans.frac(y1) },
      undefined,
    ),
    step(r`**Dominio.** ${domReason[fam]}`, r`\text{Dominio: } ${dr.domTex}`),
    ...(askWhich === 'dominio' ? [] : [step(r`**Rango.** ${ranReason[fam]}`, r`\text{Rango: } ${dr.ranTex}`)]),
  ];
  const finalSteps = askWhich === 'rango' ? [steps[0], steps[2]] : steps;

  const base = {
    variant: 'dominio-rango',
    seconds: level === 1 ? 40 : 80,
    hints: [
      r`Piensa en la forma de la gráfica: ¿hay valores de $x$ donde no existe? ¿hay valores de $y$ que nunca se alcanzan?`,
      fam === 'reciproca' ? r`Hay un solo valor de $x$ prohibido, y un solo valor de $y$ que nunca se alcanza.` : r`Revisa si $y$ puede ser negativa o si hay una operación que restrinja a $x$.`,
    ],
    figure: level === 1 ? famGraph(f) : tableFig,
  };

  if (askWhich === 'ambos') {
    return {
      ...base,
      statement: r`Escribe el dominio y el rango de $f(x) = ${eq}$ en notación de intervalos (los números reales se escriben R). La tabla muestra algunos valores de la función.`,
      answer: ans.multi([
        [r`Dominio`, ans.interval(dr.dom)],
        [r`Rango`, ans.interval(dr.ran)],
      ]),
      solution: finalSteps,
    };
  }
  return {
    ...base,
    statement: r`Observa la gráfica de $f(x) = ${eq}$. ¿Cuál es el ${askWhich} de la función? Escríbelo en notación de intervalos (los números reales se escriben R).`,
    answer: ans.interval(askWhich === 'dominio' ? dr.dom : dr.ran),
    solution: finalSteps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: marcar puntos para bosquejar                                   */
/* -------------------------------------------------------------------------- */

function marcarPuntos(rng: Rng, level: Level): Problem {
  const fam = rng.pick(FAMS);
  const f = level === 1 ? mk(fam, 1, 0) : fam === 'lineal' ? mk('lineal', rng.pick([2, -1, -2, 1]), rng.int(-2, 2)) : mk(fam, rng.pick(level === 2 ? [1, -1] : [-1, 2, -2, 1]));
  const pool: Record<Fam, number[]> = {
    lineal: [-2, -1, 0, 1, 2, 3],
    cuadratica: [-2, -1, 0, 1, 2],
    cubica: [-2, -1, 0, 1, 2],
    raiz: [0, 1, 4, 9],
    abs: [-3, -2, -1, 0, 1, 2, 3],
    reciproca: [-2, -1, 1, 2],
  };
  const n = fam === 'raiz' || fam === 'reciproca' ? 3 : level === 1 ? 3 : 4;
  const xs = rng.pickN(pool[fam], Math.min(n, pool[fam].length)).sort((p, q) => p - q);
  const pts = xs.map((x) => [x, (fnAt(f, Frac.of(x)) as Frac).toNumber()] as [number, number]);

  const snap = pts.some(([, y]) => !Number.isInteger(y)) ? 0.5 : 1;
  const minX = Math.min(0, ...pts.map((p) => p[0])) - 1;
  const maxX = Math.max(0, ...pts.map((p) => p[0])) + 1;
  const minY = Math.min(0, ...pts.map((p) => p[1])) - 1;
  const maxY = Math.max(0, ...pts.map((p) => p[1])) + 1;
  const win = { x: [Math.floor(minX), Math.ceil(maxX)] as [number, number], y: [Math.floor(minY), Math.ceil(maxY)] as [number, number], snap };
  const eq = fnTex(f);
  const listX = xs.map((x) => `$${x}$`).join(', ').replace(/, ([^,]*)$/, ' y $1');

  const rowsTex = xs.map((x) => {
    const v = fnAt(f, Frac.of(x)) as Frac;
    return [`$${x}$`, `$${fmt.num(v)}$`];
  });
  const first = xs[0];
  const firstVal = fnAt(f, Frac.of(first)) as Frac;

  return {
    variant: 'marcar-puntos',
    statement: r`Marca en la cuadrícula los puntos de la gráfica de $f(x) = ${eq}$ que corresponden a estos valores de $x$: ${listX}.`,
    answer: ans.plotPoints(pts, win),
    seconds: 70,
    hints: [r`Para cada valor de $x$, sustitúyelo en la regla para obtener $y$; cada pareja $(x, y)$ es un punto.`, r`Si la gráfica tiene una forma conocida, comprueba que los puntos que marcaste la siguen.`],
    solution: [
      step(r`Sustituye cada valor de $x$ en la regla $f(x) = ${eq}$ para obtener la altura $y$ del punto.`, r`f(${first}) = ${fmt.num(firstVal)}`, {
        prompt: r`¿Cuánto vale $f(${first})$?`,
        answer: ans.frac(firstVal),
      }),
      step(
        r`Repite con los demás valores y organiza los resultados en una tabla.`,
        undefined,
        undefined,
        table({ headers: [r`$x$`, r`$f(x)$`], rows: rowsTex, alt: `Tabla con los valores de x pedidos y el valor de la función en cada uno.` }),
      ),
      step(
        r`Marca cada pareja $(x, f(x))$ en la cuadrícula. Los puntos siguen la forma característica de la función ${NAME[fam].toLowerCase()}.`,
        r`${pts.map(([x, y]) => fmt.point(x, y)).join(r`,\ `)}`,
        undefined,
        graph({
          x: win.x,
          y: win.y,
          fns: [{ expr: fnEx(f), color: 'azul' }],
          points: pts.map(([x, y]) => ({ x, y, color: 'rojo' as const })),
          alt: `Gráfica azul de la función con los puntos pedidos marcados en rojo sobre la curva.`,
        }),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones/graficas-basicas',

  lesson: {
    intro: r`Seis funciones aparecen una y otra vez: la **lineal**, la **cuadrática**, la **cúbica**, la **raíz cuadrada**, el **valor absoluto** y la **recíproca**. Cada una tiene una gráfica con forma inconfundible. Si las reconoces y sabes dónde existen, qué valores toman y por qué puntos pasan, puedes bosquejar casi cualquier gráfica a partir de ellas.`,

    visual: {
      text: r`En la primera figura, la recta \azul{$y = x$}, la parábola \rojo{$y = x^2$} y la curva en S \verde{$y = x^3$} pasan todas por el origen y por $(1, 1)$, pero se separan: la parábola nunca baja de $0$, mientras que la \verde{cúbica} sí baja cuando $x < 0$. En la segunda figura, \azul{$y = \sqrt{x}$} nace en el origen y solo avanza hacia la derecha, y la \rojo{V} de $y = |x|$ tiene una esquina en el origen. En la tercera, \naranja{$y = \frac{1}{x}$} tiene dos ramas que se acercan a los ejes sin tocarlos. La tabla resume dónde existe cada una (dominio) y qué valores toma (rango).`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 6],
            fns: [
              { expr: 'x', color: 'azul', label: r`y = x` },
              { expr: 'x^2', color: 'rojo', label: r`y = x^2` },
              { expr: 'x^3', color: 'verde', label: r`y = x^3` },
            ],
            points: [{ x: 1, y: 1, color: 'gris' }],
            alt: `Tres curvas que se cruzan en el origen y en el punto uno coma uno: una recta azul diagonal, una parábola roja en forma de U y una curva verde en forma de S.`,
          }),
          caption: r`Lineal \azul{$x$}, cuadrática \rojo{$x^2$} y cúbica \verde{$x^3$}: las tres pasan por $(0, 0)$ y $(1, 1)$.`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-1, 4],
            fns: [
              { expr: 'sqrt(x)', color: 'azul', label: r`y = \sqrt{x}` },
              { expr: 'abs(x)', color: 'rojo', label: r`y = |x|` },
            ],
            alt: `Una curva azul que nace en el origen y avanza hacia la derecha subiendo cada vez más despacio, y una V roja con la punta en el origen que sube a ambos lados.`,
          }),
          caption: r`\azul{$\sqrt{x}$} solo existe para $x \ge 0$; \rojo{$|x|$} existe para todo $x$ pero nunca baja de $0$.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-4, 4],
            equalAspect: true,
            fns: [{ expr: '1/x', color: 'naranja', label: r`y = \frac{1}{x}` }],
            alt: `Curva naranja con dos ramas: una en el primer cuadrante y otra en el tercero, que se acercan a los ejes sin tocarlos.`,
          }),
          caption: r`\naranja{$\frac{1}{x}$} no está definida en $x = 0$ y nunca vale $0$.`,
        },
        {
          figure: table({
            headers: [r`Función`, r`Dominio`, r`Rango`],
            rows: [
              [r`$y = x$`, r`$\R$`, r`$\R$`],
              [r`$y = x^2$`, r`$\R$`, r`$[0, \infty)$`],
              [r`$y = x^3$`, r`$\R$`, r`$\R$`],
              [r`$y = \sqrt{x}$`, r`$[0, \infty)$`, r`$[0, \infty)$`],
              [r`$y = |x|$`, r`$\R$`, r`$[0, \infty)$`],
              [r`$y = \frac{1}{x}$`, r`$(-\infty, 0) \cup (0, \infty)$`, r`$(-\infty, 0) \cup (0, \infty)$`],
            ],
            alt: `Tabla con el dominio y el rango de las seis funciones básicas.`,
          }),
          caption: r`Dominio y rango de las seis funciones básicas.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay seis gráficas que conviene reconocer a primera vista. La lineal es una recta: sube en diagonal pasando por el origen. La cuadrática es la parábola: una U que toca el origen y nunca baja de cero. ' +
        'La cúbica parece una S acostada: baja por la izquierda, se aplana en el origen y sube por la derecha. ' +
        'La raíz cuadrada nace en el origen y solo avanza hacia la derecha, subiendo cada vez más despacio. Las raíces de números negativos no existen. ' +
        'El valor absoluto dibuja una V con la punta en el origen: lo negativo se refleja hacia arriba. ' +
        'Y la recíproca, uno entre equis, tiene dos ramas separadas, una en cada esquina opuesta, que se acercan a los ejes sin tocarlos. No está definida en cero. ' +
        'Para bosquejar cualquiera, calcula tres o cuatro puntos y únelos siguiendo su forma.',
      mnemonic: 'Recta, U, S, media U acostada, V y dos ramas.',
      selfTalk: 'Describe en voz alta la forma de cada una de las seis gráficas y di, de cada una, qué valores de equis no se pueden usar y qué valores de ye nunca alcanza.',
    },

    reading: {
      text: r`**Las seis funciones básicas.**

- Lineal $f(x) = x$ (en general $mx + b$): recta. Dominio $\R$, rango $\R$.
- Cuadrática $f(x) = x^2$: parábola con vértice en el origen. Dominio $\R$, rango $[0, \infty)$.
- Cúbica $f(x) = x^3$: curva en S, creciente, que pasa por el origen. Dominio $\R$, rango $\R$.
- Raíz cuadrada $f(x) = \sqrt{x}$: parte del origen hacia la derecha. Dominio $[0, \infty)$, rango $[0, \infty)$.
- Valor absoluto $f(x) = |x|$: V con vértice en el origen. Dominio $\R$, rango $[0, \infty)$.
- Recíproca $f(x) = \dfrac{1}{x}$: dos ramas, en los cuadrantes I y III. Dominio y rango $(-\infty, 0) \cup (0, \infty)$.

**Procedimiento para bosquejar una gráfica.**

1. Identifica la familia por su ecuación.
2. Calcula una tabla con 3 a 5 valores de $x$ bien escogidos (incluye $0$, $\pm 1$ y, si hace falta, $\pm 2$).
3. Marca los puntos en el plano.
4. Únelos siguiendo la forma característica; respeta las zonas donde la función no existe.

**Notas.**

- $x^2$ y $|x|$ son simétricas respecto al eje $y$ (el mismo valor para $x$ y $-x$); $x$, $x^3$ y $\frac{1}{x}$ son simétricas respecto al origen (valores opuestos para $x$ y $-x$).
- La gráfica de $\frac{1}{x}$ nunca corta los ejes: no existe $f(0)$ y $\frac{1}{x}$ nunca vale $0$.
- Con coeficiente negativo, por ejemplo $y = -x^2$, la gráfica se refleja respecto al eje $x$.`,
      terms: [
        { term: 'Función básica', def: r`Cada una de las seis funciones $x$, $x^2$, $x^3$, $\sqrt{x}$, $|x|$ y $\frac{1}{x}$ cuyas gráficas sirven de modelo.` },
        { term: 'Rango', def: r`Conjunto de valores $y$ que la función alcanza.` },
        { term: 'Vértice', def: r`Punto donde la parábola o la V cambian de dirección.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $n$ para ver $y = x^n$ con $n = 1, 2, 3, 4$. **Predice** antes de cada cambio cómo será la curva. Observa los puntos de $x = 1.5$ y $x = -1.5$ y compara las lecturas $f(1.5)$ y $f(-1.5)$: ¿con qué valores de $n$ son iguales y con cuáles son opuestas? Después, en papel, elige una de las seis funciones, calcula una tabla de cinco valores y bosqueja su gráfica; luego dale tu tabla a otra persona para que adivine de cuál función se trata.`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 1, max: 4, step: 1, value: 2 }],
        graph: graph({
          x: [-3, 3],
          y: [-8, 8],
          fns: [{ expr: 'x^n', color: 'azul' }],
          points: [
            { x: 1.5, y: '1.5^n', color: 'rojo' },
            { x: -1.5, y: '(-1.5)^n', color: 'verde' },
          ],
          alt: `Gráfica azul de y igual a x elevada a n, con dos puntos: uno rojo en x igual a uno punto cinco y uno verde en x igual a menos uno punto cinco.`,
        }),
        readouts: [
          { label: r`$f(1.5)$`, expr: '1.5^n', decimals: 2 },
          { label: r`$f(-1.5)$`, expr: '(-1.5)^n', decimals: 2 },
        ],
        prompt: r`Con $n = 1$ y $n = 3$ la curva queda debajo del eje para $x < 0$ (como la lineal y la cúbica); con $n = 2$ y $n = 4$ queda siempre por encima de $0$. Compara el punto \rojo{rojo} con el \verde{verde}: ¿cuándo están a la misma altura?`,
      },
    },

    formulas: [
      r`y = x,\quad y = x^{2},\quad y = x^{3}`,
      r`y = \sqrt{x}: \ \text{dominio } [0, \infty), \ \text{rango } [0, \infty)`,
      r`y = |x|: \ \text{dominio } \R, \ \text{rango } [0, \infty)`,
      r`y = \frac{1}{x}: \ \text{dominio y rango } (-\infty, 0) \cup (0, \infty)`,
    ],

    mistakes: [
      {
        wrong: r`La gráfica de $y = x^3$ es como la de $x^2$ pero más ancha, siempre arriba del eje $x$.`,
        right: r`$y = x^3$ es negativa cuando $x < 0$: la curva baja por la izquierda.`,
        why: r`Un cubo conserva el signo de $x$: $(-2)^3 = -8$. Un cuadrado no: $(-2)^2 = 4$. Calcula siempre un punto con $x$ negativo para distinguirlas.`,
      },
      {
        wrong: r`El rango de $y = x^2$ es todos los reales.`,
        right: r`El rango de $y = x^2$ es $[0, \infty)$.`,
        why: r`El rango mira los valores de $y$, no de $x$. Un cuadrado nunca es negativo, así que $y$ no puede ser menor que $0$.`,
      },
      {
        wrong: r`La gráfica de $y = \frac{1}{x}$ pasa por el origen.`,
        right: r`No existe $f(0)$ y $\frac{1}{x}$ nunca vale $0$: la gráfica no toca ni el eje $x$ ni el eje $y$.`,
        why: r`Dividir entre $0$ no está permitido, y una fracción con numerador $1$ no puede ser cero. Por eso la gráfica tiene dos ramas separadas.`,
      },
    ],

    realWorld: r`El área de un cuadrado ($A = l^2$) es cuadrática, el volumen de un cubo ($V = l^3$) es cúbica, la distancia ($|x - a|$) usa valor absoluto y la presión de un gas a temperatura constante es recíproca de su volumen ($P = \frac{k}{V}$).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'ecuacion-a-grafica':
        return ecuacionAGrafica(rng, level);
      case 'dominio-rango':
        return dominioRango(rng, level);
      case 'marcar-puntos':
        return marcarPuntos(rng, level);
      default:
        return reconocer(rng, level);
    }
  },
});
