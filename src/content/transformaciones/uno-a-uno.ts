/**
 * Funciones uno a uno: decidir con la definición y con la prueba de la recta horizontal.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly } from '@/content/kit';
import type { ChoiceOption, GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Fn,
  absAff,
  compose,
  evInt,
  lin,
  polyFn,
  pow,
  recipAff,
  sqrtAff,
} from './_transformaciones-b';

const VARIANTS = ['grafica', 'formula', 'tabla', 'contraejemplo'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: reconocer la gráfica (prueba de la recta horizontal)           */
/* -------------------------------------------------------------------------- */

interface Shape {
  id: string;
  /** Con artículo, para frases («la parábola»). */
  name: string;
  expr: string;
  one: boolean;
  /** Recta horizontal que la corta varias veces (solo si no es uno a uno). */
  line?: { y: number; n: number };
}

const paren = (n: number): string => (n < 0 ? `(${n})` : `${n}`);

function shapeOf(rng: Rng, id: string): Shape {
  switch (id) {
    case 'recta': {
      const m = rng.pick([2, -2, 0.5, -0.5, 1.5, -1.5]);
      const b = rng.int(-2, 2);
      return { id, name: 'la recta', expr: `${paren(m)}*x+${paren(b)}`, one: true };
    }
    case 'cubica': {
      const h = rng.int(-1, 1);
      const k = rng.int(-1, 1);
      return { id, name: 'la curva cúbica que siempre crece', expr: `(x-${paren(h)})^3/4+${paren(k)}`, one: true };
    }
    case 'raiz': {
      const s = rng.sign();
      const h = rng.int(-2, 1);
      const k = rng.int(-2, 2);
      return { id, name: 'la curva de raíz cuadrada', expr: `${s}*sqrt(x-${paren(h)})+${paren(k)}`, one: true };
    }
    case 'exp': {
      const s = rng.sign();
      const k = rng.int(-2, 1);
      return { id, name: 'la curva exponencial', expr: `${s}*2^x+${paren(k)}`, one: true };
    }
    case 'parabola': {
      const s = rng.sign();
      const h = rng.int(-1, 1);
      const k = rng.int(-1, 1);
      return { id, name: 'la parábola', expr: `${s}*(x-${paren(h)})^2+${paren(k)}`, one: false, line: { y: k + s, n: 2 } };
    }
    case 'v': {
      const s = rng.sign();
      const h = rng.int(-1, 1);
      const k = rng.int(-1, 1);
      return { id, name: 'la curva en forma de V', expr: `${s}*abs(x-${paren(h)})+${paren(k)}`, one: false, line: { y: k + 2 * s, n: 2 } };
    }
    case 'cuartica': {
      const k = rng.int(-2, 1);
      return { id, name: 'la curva de grado cuatro en forma de U ancha', expr: `x^4/6+${paren(k)}`, one: false, line: { y: k + 1, n: 2 } };
    }
    case 'onda':
      return { id, name: 'la onda', expr: `2*sin(x)`, one: false, line: { y: 1, n: 3 } };
    default: {
      const k = rng.int(-1, 1);
      return { id, name: 'la cúbica con dos giros', expr: `x^3/4-x+${paren(k)}`, one: false, line: { y: k, n: 3 } };
    }
  }
}

const figWindow = (fns: { expr: string; color: 'azul' }[], alt: string, hy?: number): GraphSpec =>
  graph({
    x: [-4, 4],
    y: [-4, 4],
    equalAspect: true,
    fns,
    hlines: hy === undefined ? undefined : [{ at: hy, color: 'rojo', dashed: true }],
    alt,
  });

function graficaProblem(rng: Rng, level: Level): Problem {
  const askOne = level === 1 ? true : level === 2 ? rng.bool() : false;
  const oneIds = ['recta', 'cubica', 'raiz', 'exp'];
  const notIds = level === 1 ? ['parabola', 'v', 'cuartica'] : ['parabola', 'v', 'cuartica', 'onda', 'giros'];
  const shapes: Shape[] = askOne
    ? [shapeOf(rng, rng.pick(oneIds)), ...rng.pickN(notIds, 3).map((i) => shapeOf(rng, i))]
    : [shapeOf(rng, rng.pick(level === 3 ? ['onda', 'giros', 'parabola', 'v'] : notIds)), ...rng.pickN(oneIds, 3).map((i) => shapeOf(rng, i))];
  const correct = shapes[0];
  const options: ChoiceOption[] = shapes.map((s) => ({
    figure: figWindow([{ expr: s.expr, color: 'azul' }], `Gráfica de ${s.name}, en una ventana de menos cuatro a cuatro en los dos ejes.`),
  }));
  const failing = shapes.filter((s) => !s.one);
  const demo = failing[0];
  const passing = shapes.filter((s) => s.one);
  const names = (list: Shape[]): string => fmt.list(list.map((s) => s.name));

  const solution: SolutionStep[] = [
    step(
      r`Una función es uno a uno si **ninguna recta horizontal corta su gráfica más de una vez**: así, cada valor de $y$ viene de una sola $x$. Revisa cada opción con rectas horizontales imaginarias.`,
    ),
    step(
      r`Veamos ${demo.name}: la recta horizontal $y = ${demo.line!.y}$ (punteada) la corta en varios puntos, así que dos o más valores de $x$ distintos tienen la misma $y$. **No** es uno a uno.`,
      undefined,
      { prompt: r`¿En cuántos puntos corta la recta punteada a esa curva (en la ventana mostrada)?`, answer: ans.num(demo.line!.n) },
      figWindow([{ expr: demo.expr, color: 'azul' }], `Gráfica de ${demo.name} con una recta horizontal punteada que la corta en ${demo.line!.n} puntos.`, demo.line!.y),
    ),
  ];
  if (askOne) {
    solution.push(
      step(
        r`Pasa lo mismo con ${names(failing.slice(1))}: alguna recta horizontal las corta dos o más veces. En cambio, ${correct.name} siempre sube o siempre baja: cualquier recta horizontal la corta una sola vez.`,
      ),
      step(r`La gráfica de una función uno a uno es la de ${correct.name}.`),
    );
  } else {
    solution.push(
      step(
        r`En cambio, ${names(passing)} siempre suben o siempre bajan: cualquier recta horizontal las corta una sola vez, así que sí son uno a uno.`,
      ),
      step(r`La gráfica que **no** es la de una función uno a uno es la de ${correct.name}.`),
    );
  }

  return {
    variant: 'grafica',
    statement: askOne
      ? r`¿Cuál de las siguientes gráficas es la de una función uno a uno?`
      : r`¿Cuál de las siguientes gráficas **no** es la de una función uno a uno?`,
    answer: ans.choice(options, 0),
    seconds: 50,
    hints: [
      r`Usa la prueba de la recta horizontal: imagina una recta horizontal que se desliza hacia arriba y hacia abajo sobre cada gráfica.`,
      r`Si en algún momento la recta toca la gráfica en dos o más puntos, la función no es uno a uno.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reconocer la fórmula                                           */
/* -------------------------------------------------------------------------- */

interface Fam {
  fn: Fn;
  /** Dominio restringido en LaTeX (`x \geq 2`). */
  domain?: string;
  one: boolean;
  /** Dos entradas distintas con la misma salida (solo si no es uno a uno). */
  counter?: [number, number];
  /** Si es uno a uno: la reducción algebraica de f(a) = f(b) (LaTeX) y por qué. */
  proof?: { red: string; why: string };
}

const sub = (v: string, h: number): string => fmt.linear(1, -h, v);

function famOf(rng: Rng, id: string): Fam {
  switch (id) {
    case 'lin': {
      const a = rng.pick([2, 3, -2, -3, 4]);
      const b = rng.intNZ(-6, 6);
      return {
        fn: lin(a, b),
        one: true,
        proof: { red: r`${fmt.coef(a, 'a')} = ${fmt.coef(a, 'b')}`, why: r`Resta $${b}$ en ambos lados y divide entre $${a}$ (que no es cero).` },
      };
    }
    case 'cubo': {
      const a = rng.pick([1, 2, -1, 3]);
      const c = rng.intNZ(-5, 5);
      return {
        fn: polyFn(Poly.of(a, 0, 0, c)),
        one: true,
        proof: { red: r`a^{3} = b^{3}`, why: r`Quita la constante y el coeficiente; si dos números tienen el mismo cubo, son iguales (la raíz cúbica es única).` },
      };
    }
    case 'raiz': {
      const h = rng.int(-3, 3);
      const k = rng.intNZ(-4, 4);
      return {
        fn: compose(lin(1, k), sqrtAff(1, -h)),
        one: true,
        proof: { red: r`${sub('a', h)} = ${sub('b', h)}`, why: r`Quita la constante y eleva al cuadrado los dos lados (que son no negativos).` },
      };
    }
    case 'recip': {
      const c = rng.pick([1, 2, 3, -2]);
      const h = rng.int(-3, 3);
      const k = rng.intNZ(-3, 3);
      return {
        fn: compose(lin(1, k), recipAff(c, 1, -h)),
        one: true,
        proof: { red: r`${sub('a', h)} = ${sub('b', h)}`, why: r`Quita la constante, invierte ambos lados (los denominadores no son cero) y divide entre $${c}$.` },
      };
    }
    case 'restr': {
      const h = rng.int(-3, 3);
      const k = rng.intNZ(-4, 4);
      const right = rng.bool();
      return {
        fn: compose(compose(lin(1, k), pow(2)), lin(1, -h)),
        domain: right ? r`x \geq ${h}` : r`x \leq ${h}`,
        one: true,
        proof: {
          red: r`(a ${fmt.signed(-h)})^{2} = (b ${fmt.signed(-h)})^{2}`,
          why: right
            ? r`Los dos números $a ${fmt.signed(-h)}$ y $b ${fmt.signed(-h)}$ son mayores o iguales que cero; si tienen el mismo cuadrado, son iguales.`
            : r`Los dos números $a ${fmt.signed(-h)}$ y $b ${fmt.signed(-h)}$ son menores o iguales que cero; si tienen el mismo cuadrado, son iguales.`,
        },
      };
    }
    case 'cuad': {
      const a = rng.pick([1, 1, 2, -1]);
      const h = rng.int(-3, 3);
      const k = rng.int(-5, 5);
      const d = rng.int(1, 3);
      return { fn: polyFn(Poly.of(a, -2 * a * h, a * h * h + k)), one: false, counter: [h - d, h + d] };
    }
    case 'v': {
      const a = rng.pick([1, 2, -1, -2]);
      const h = rng.int(-3, 3);
      const k = rng.int(-4, 4);
      const d = rng.int(1, 3);
      return { fn: compose(lin(a, k), absAff(1, -h)), one: false, counter: [h - d, h + d] };
    }
    case 'par4': {
      const a = rng.pick([1, 2, -1]);
      const c = rng.intNZ(-5, 5);
      const d = rng.int(1, 2);
      return { fn: polyFn(Poly.of(a, 0, 0, 0, c)), one: false, counter: [-d, d] };
    }
    default: {
      const m = rng.pick([4, 9]);
      return { fn: polyFn(Poly.of(1, 0, -m, 0)), one: false, counter: [0, Math.round(Math.sqrt(m))] };
    }
  }
}

const famTex = (f: Fam): string => r`$f(x) = ${f.fn.tex('x')}${f.domain ? r`, \quad ${f.domain}` : ''}$`;

function formulaProblem(rng: Rng, level: Level): Problem {
  const askOne = level !== 2 || rng.bool();
  let correct: Fam;
  let wrong: Fam[];
  if (level === 3) {
    // Mismo cuadrado: el dominio decide.
    const h = rng.int(-3, 3);
    const k = rng.intNZ(-4, 4);
    const right = rng.bool();
    const base = compose(compose(lin(1, k), pow(2)), lin(1, -h));
    const mkRestr = (dom: string, one: boolean): Fam => ({
      fn: base,
      domain: dom,
      one,
      counter: one ? undefined : [h - 1, h + 1],
      proof: one
        ? {
            red: r`(a ${fmt.signed(-h)})^{2} = (b ${fmt.signed(-h)})^{2}`,
            why: right
              ? r`Los dos números $a ${fmt.signed(-h)}$ y $b ${fmt.signed(-h)}$ son mayores o iguales que cero; si tienen el mismo cuadrado, son iguales.`
              : r`Los dos números $a ${fmt.signed(-h)}$ y $b ${fmt.signed(-h)}$ son menores o iguales que cero; si tienen el mismo cuadrado, son iguales.`,
          }
        : undefined,
    });
    correct = mkRestr(right ? r`x \geq ${h}` : r`x \leq ${h}`, true);
    const s = rng.int(1, 2);
    wrong = [
      { fn: base, one: false, counter: [h - 1, h + 1] },
      mkRestr(right ? r`x \geq ${h - s}` : r`x \leq ${h + s}`, false),
      { fn: compose(lin(1, k), absAff(1, -h)), one: false, counter: [h - 1, h + 1] },
    ];
  } else {
    const oneIds = level === 1 ? ['lin', 'cubo'] : ['lin', 'cubo', 'raiz', 'recip'];
    const notIds = level === 1 ? ['cuad', 'v', 'par4'] : ['cuad', 'v', 'par4', 'giros'];
    if (askOne) {
      correct = famOf(rng, rng.pick(oneIds));
      wrong = rng.pickN(notIds, 3).map((i) => famOf(rng, i));
    } else {
      correct = famOf(rng, rng.pick(notIds));
      wrong = rng.pickN(oneIds, 3).map((i) => famOf(rng, i));
    }
  }
  const options = [famTex(correct), ...wrong.map(famTex)];
  const criterion = step(
    r`Una función es uno a uno si dos entradas distintas nunca dan la misma salida: $f(a) = f(b)$ solo puede ocurrir si $a = b$. Para descartar una función basta **un** par de entradas distintas con la misma salida; para confirmar una hay que razonar con $a$ y $b$ generales.`,
  );
  const refute = (w: Fam, withAsk: boolean): SolutionStep => {
    const [p, q] = w.counter!;
    const v = evInt(w.fn, p)!;
    const vq = evInt(w.fn, q);
    if (vq !== v) throw new Error(`Contraejemplo incorrecto: f(${p}) = ${v}, f(${q}) = ${vq}`);
    return step(
      r`Descarta $f(x) = ${w.fn.tex('x')}${w.domain ? r`, \; ${w.domain}` : ''}$: dos entradas distintas, $${p}$ y $${q}$${w.domain ? ' (las dos están en el dominio)' : ''}, dan la misma salida.`,
      r`f(${p}) = ${w.fn.tex(String(p))} = ${v}, \qquad f(${q}) = ${w.fn.tex(String(q))} = ${v}`,
      withAsk ? { prompt: r`¿Cuánto vale $f(${p})$?`, answer: ans.num(v) } : undefined,
    );
  };
  const confirm = (c: Fam): SolutionStep =>
    step(
      r`Para $f(x) = ${c.fn.tex('x')}${c.domain ? r`, \; ${c.domain}` : ''}$ supón que $f(a) = f(b)$ y despeja. ${c.proof!.why}`,
      r`${c.fn.tex('a')} = ${c.fn.tex('b')} \;\Rightarrow\; ${c.proof!.red} \;\Rightarrow\; a = b`,
    );
  const solution: SolutionStep[] = askOne
    ? [
        criterion,
        ...wrong.map((w, i) => refute(w, i === 0)),
        confirm(correct),
        step(r`Solo esa función cumple $f(a) = f(b) \Rightarrow a = b$: es la única uno a uno.`),
      ]
    : [
        criterion,
        refute(correct, true),
        ...wrong.map(confirm),
        step(r`Las otras tres cumplen $f(a) = f(b) \Rightarrow a = b$; solo la que tiene un contraejemplo no es uno a uno.`),
      ];
  return {
    variant: 'formula',
    statement: askOne
      ? rng.pick([
          r`¿Cuál de las siguientes funciones es uno a uno?`,
          r`Solo una de estas funciones es uno a uno (y por eso admite inversa). ¿Cuál es?`,
          r`Una de las siguientes funciones es uno a uno y las demás no. Identifícala.`,
        ])
      : rng.pick([
          r`¿Cuál de las siguientes funciones **no** es uno a uno?`,
          r`Tres de estas funciones son uno a uno y una no. ¿Cuál no lo es?`,
        ]),
    answer: ans.choice(options, 0),
    seconds: level === 3 ? 90 : 60,
    hints: [
      askOne
        ? r`Busca la que **no** tenga dos entradas distintas con la misma salida. Para descartar, prueba con valores simétricos respecto al vértice o al eje.`
        : r`Busca la que sí tenga dos entradas distintas con la misma salida: prueba con valores simétricos respecto al vértice o al eje.`,
      level === 3
        ? r`Las opciones con el mismo cuadrado difieren en el dominio: pregúntate si el dominio incluye los dos lados del vértice.`
        : r`Una función de potencia par o con valor absoluto repite valores; una recta o una raíz cúbica nunca.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: tabla de valores                                               */
/* -------------------------------------------------------------------------- */

function tablaProblem(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 4 : level === 2 ? 5 : 6;
  const oneToOne = rng.bool();
  let xs: number[] = [];
  let ys: number[] = [];
  let dup: [number, number] = [0, 1];
  for (let t = 0; t < 100; t++) {
    xs = level === 1 ? [1, 2, 3, 4] : [...rng.distinctInts(n, -4, 6)].sort((a, b) => a - b);
    ys = rng.distinctInts(n, level === 1 ? 0 : -8, 9);
    if (!oneToOne) {
      const i = rng.int(0, n - 1);
      let j = rng.int(0, n - 1);
      while (j === i) j = rng.int(0, n - 1);
      ys[j] = ys[i];
      dup = i < j ? [i, j] : [j, i];
    }
    // En la tabla con repetición, solo un valor se repite (y solo dos veces).
    const counts = new Map<number, number>();
    ys.forEach((y) => counts.set(y, (counts.get(y) ?? 0) + 1));
    const reps = [...counts.values()].filter((c) => c > 1);
    if (oneToOne ? reps.length === 0 : reps.length === 1 && reps[0] === 2) break;
  }
  const cell = (v: number): string => r`$${v}$`;
  const fig = table({
    headers: [r`$x$`, ...xs.map(cell)],
    rows: [[r`$f(x)$`, ...ys.map(cell)]],
    alt: `Tabla con los valores de equis y los valores correspondientes de efe de equis.`,
  });
  // Afirmaciones falsas: parejas con salidas distintas.
  const falsePairs: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (ys[i] !== ys[j]) falsePairs.push([i, j]);
  const fakes = rng.pickN(falsePairs, oneToOne ? 3 : 2);
  const claimNo = (i: number, j: number): string => r`No es uno a uno: $f(${xs[i]}) = f(${xs[j]})$.`;
  const yes = r`Sí es uno a uno: todos los valores de $f(x)$ son distintos.`;
  const options = oneToOne
    ? [yes, ...fakes.map(([i, j]) => claimNo(i, j))]
    : [claimNo(dup[0], dup[1]), yes, ...fakes.map(([i, j]) => claimNo(i, j))];
  const distinct = new Set(ys).size;
  const repeated = ys[dup[0]];
  return {
    variant: 'tabla',
    statement: r`Una función $f$ está dada por la tabla. ¿Es uno a uno? Elige la afirmación correcta.`,
    figure: fig,
    answer: ans.choice(options, 0),
    seconds: 45,
    hints: [
      r`Una función es uno a uno si ningún valor de $f(x)$ se repite. Revisa la fila de $f(x)$.`,
      r`Si encuentras dos entradas distintas con la misma salida, la función no es uno a uno.`,
    ],
    solution: oneToOne
      ? [
          step(r`Una función dada por una tabla es uno a uno si **ningún valor** de la fila $f(x)$ aparece dos veces.`),
          step(
            r`Revisa la fila de $f(x)$: ${ys.map((y) => r`$${y}$`).join(', ')}. Cuenta cuántos valores distintos hay.`,
            undefined,
            { prompt: r`¿Cuántos valores distintos hay en la fila de $f(x)$?`, answer: ans.num(distinct) },
          ),
          step(r`Hay ${n} entradas y ${distinct} salidas distintas: ninguna se repite. Entonces $f$ **sí es uno a uno**.`),
        ]
      : [
          step(r`Una función dada por una tabla es uno a uno si **ningún valor** de la fila $f(x)$ aparece dos veces.`),
          step(
            r`Revisa la fila de $f(x)$: ${ys.map((y) => r`$${y}$`).join(', ')}. Busca un valor repetido.`,
            undefined,
            { prompt: r`¿Qué valor de $f(x)$ aparece dos veces?`, answer: ans.num(repeated) },
          ),
          step(
            r`El valor $${repeated}$ aparece para $x = ${xs[dup[0]]}$ y para $x = ${xs[dup[1]]}$: dos entradas distintas con la misma salida. Entonces $f$ **no es uno a uno**.`,
            r`f(${xs[dup[0]]}) = f(${xs[dup[1]]}) = ${repeated}`,
          ),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: contraejemplo (definición)                                     */
/* -------------------------------------------------------------------------- */

function contraejemploProblem(rng: Rng, level: Level): Problem {
  type K = 'cuad' | 'v' | 'par4' | 'cuad-gral';
  const kind: K = level === 1 ? 'cuad' : level === 2 ? rng.pick<K>(['cuad', 'v', 'par4']) : rng.pick<K>(['cuad-gral', 'v', 'cuad-gral']);
  const showValue = level === 1;

  if (kind === 'cuad' || kind === 'cuad-gral') {
    const a = kind === 'cuad' ? 1 : rng.pick([2, 3, -2, -1]);
    const h = rng.int(-4, 4);
    const k = rng.int(-6, 6);
    const f = Poly.of(a, -2 * a * h, a * h * h + k);
    let x0 = h + rng.intNZ(-4, 4);
    while (x0 === h) x0 = h + rng.intNZ(-4, 4);
    const other = 2 * h - x0;
    const v = f.eval(x0).toNumber();
    const q = f.sub(v);
    const fact = Poly.fromRoots([x0, other], a);
    if (!q.equals(fact)) throw new Error('Factorización incorrecta en contraejemplo');
    return {
      variant: 'contraejemplo',
      statement: r`La función $f(x) = ${f.toLatex()}$ no es uno a uno. ${showValue ? r`Se sabe que $f(${x0}) = ${v}$. ` : ''}Halla un valor $x \neq ${x0}$ tal que $f(x) = f(${x0})$.`,
      answer: ans.num(other),
      oracle: { kind: 'roots', lhs: f.toExpr(), rhs: String(v) },
      seconds: level === 1 ? 70 : 120,
      hints: [
        r`Resuelve la ecuación $f(x) = f(${x0})$. Una de las soluciones es $x = ${x0}$; la otra es la que buscas.`,
        r`Pasa todo a un lado para obtener $${q.toLatex()} = 0$ y factoriza, o usa la simetría de la parábola respecto a su eje.`,
      ],
      solution: [
        step(
          r`Calcula $f(${x0})$.`,
          r`f(${x0}) = ${polyFn(f).tex(String(x0))} = ${v}`,
          { prompt: r`¿Cuánto vale $f(${x0})$?`, answer: ans.num(v) },
        ),
        step(
          r`Plantea $f(x) = ${v}$ y pasa todo al lado izquierdo.`,
          r`${f.toLatex()} = ${v} \;\Rightarrow\; ${q.toLatex()} = 0`,
        ),
        step(
          r`Factoriza. Una raíz ya la conoces, $x = ${x0}$, porque $f(${x0}) = ${v}$.`,
          r`${a === 1 ? '' : `${a}`}(x ${fmt.signed(-x0)})(x ${fmt.signed(-other)}) = 0`,
        ),
        step(
          r`Las soluciones son $x = ${x0}$ y $x = ${other}$. La que buscas es la distinta de $${x0}$: $f(${other}) = f(${x0}) = ${v}$, con $${other} \neq ${x0}$. Por eso $f$ no es uno a uno.`,
          r`x = ${other}`,
        ),
      ],
    };
  }

  if (kind === 'v') {
    const a = rng.pick(level === 3 ? [2, 3, -2, -1] : [1, 2, -1]);
    const h = rng.int(-4, 4);
    const k = rng.int(-5, 5);
    const d = rng.int(1, 4);
    const x0 = h + rng.pick([-1, 1]) * d;
    const other = 2 * h - x0;
    const F = compose(lin(a, k), absAff(1, -h));
    const v = a * d + k;
    return {
      variant: 'contraejemplo',
      statement: r`La función $f(x) = ${F.tex('x')}$ no es uno a uno. Halla un valor $x \neq ${x0}$ tal que $f(x) = f(${x0})$.`,
      answer: ans.num(other),
      oracle: { kind: 'roots', lhs: F.ex('x'), rhs: String(v) },
      seconds: 100,
      hints: [
        r`Calcula primero $f(${x0})$ y luego busca las soluciones de $f(x) = f(${x0})$.`,
        r`Si $|u| = d$, entonces $u = d$ o $u = -d$. Aquí $u = x ${fmt.signed(-h)}$.`,
      ],
      solution: [
        step(
          r`Calcula $f(${x0})$.`,
          r`f(${x0}) = ${F.tex(String(x0))} = ${v}`,
          { prompt: r`¿Cuánto vale $f(${x0})$?`, answer: ans.num(v) },
        ),
        step(
          r`Plantea $f(x) = ${v}$ y aísla el valor absoluto.`,
          r`|x ${fmt.signed(-h)}| = ${d}`,
        ),
        step(
          r`Un valor absoluto igual a $${d}$ da dos casos: $x ${fmt.signed(-h)} = ${d}$ o $x ${fmt.signed(-h)} = -${d}$.`,
          r`x = ${h + d} \quad \text{o} \quad x = ${h - d}`,
        ),
        step(r`Una solución es $x = ${x0}$; la otra, $x = ${other}$. Entonces $f(${other}) = f(${x0}) = ${v}$ con $${other} \neq ${x0}$.`, r`x = ${other}`),
      ],
    };
  }

  // par4: x^4 + c
  const a = rng.pick([1, 2, -1]);
  const c = rng.intNZ(-6, 6);
  const x0 = rng.intNZ(-3, 3);
  const f = Poly.of(a, 0, 0, 0, c);
  const v = f.eval(x0).toNumber();
  return {
    variant: 'contraejemplo',
    statement: r`La función $f(x) = ${f.toLatex()}$ no es uno a uno. Halla un valor $x \neq ${x0}$ tal que $f(x) = f(${x0})$.`,
    answer: ans.num(-x0),
    oracle: { kind: 'roots', lhs: f.toExpr(), rhs: String(v) },
    seconds: 90,
    hints: [
      r`Observa que $x$ aparece solo con exponente par. ¿Qué otro número tiene la misma cuarta potencia que $${x0}$?`,
      r`Calcula $f(${x0})$ y resuelve $f(x) = f(${x0})$.`,
    ],
    solution: [
      step(
        r`Calcula $f(${x0})$.`,
        r`f(${x0}) = ${polyFn(f).tex(String(x0))} = ${v}`,
        { prompt: r`¿Cuánto vale $f(${x0})$?`, answer: ans.num(v) },
      ),
      step(
        r`Plantea $f(x) = ${v}$ y aísla la potencia.`,
        r`x^{4} = ${x0 ** 4}`,
      ),
      step(
        r`Un número y su opuesto tienen la misma cuarta potencia, así que las soluciones reales son $x = ${x0}$ y $x = ${-x0}$.`,
        r`x = ${-x0}`,
      ),
      step(r`Entonces $f(${-x0}) = f(${x0}) = ${v}$ con $${-x0} \neq ${x0}$: $f$ no es uno a uno.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/uno-a-uno',

  lesson: {
    intro: r`Una función es **uno a uno** cuando cada valor de salida viene de una sola entrada: dos valores distintos de $x$ nunca dan el mismo $y$. En la gráfica se reconoce con la **prueba de la recta horizontal**. Es la condición que hace falta para que una función tenga inversa.`,

    visual: {
      text: r`Mira las dos gráficas y la recta horizontal \rojo{punteada} que las cruza. En la primera, la parábola \azul{$y = x^2$} es cortada por la recta \rojo{$y = 4$} en **dos** puntos \verde{verdes}, $(-2, 4)$ y $(2, 4)$: dos entradas distintas, $-2$ y $2$, tienen la misma salida. Esa función **no** es uno a uno.

En la segunda, la curva \azul{$y = \tfrac{x^3}{2}$} siempre crece, y la misma recta \rojo{$y = 4$} la corta una sola vez, en el punto \verde{$(2, 4)$}. Da igual a qué altura pongas la recta: nunca la cortará dos veces. Esa función **sí** es uno a uno.

Regla visual: si alguna recta horizontal toca la gráfica en dos o más puntos, no es uno a uno.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-2, 7],
            fns: [{ expr: 'x^2', color: 'azul', label: r`y = x^2` }],
            hlines: [{ at: 4, color: 'rojo', dashed: true }],
            points: [
              { x: -2, y: 4, color: 'verde', label: r`(-2, 4)` },
              { x: 2, y: 4, color: 'verde', label: r`(2, 4)` },
            ],
            alt: `Parábola azul con vértice en el origen. Una recta horizontal punteada roja a altura cuatro la corta en dos puntos verdes, menos dos coma cuatro y dos coma cuatro.`,
          }),
          caption: r`La recta \rojo{$y = 4$} corta la parábola \azul{$y = x^2$} en dos puntos \verde{verdes}: **no** es uno a uno.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-6, 7],
            fns: [{ expr: 'x^3/2', color: 'azul', label: r`y = x^3/2` }],
            hlines: [{ at: 4, color: 'rojo', dashed: true }],
            points: [{ x: 2, y: 4, color: 'verde', label: r`(2, 4)` }],
            alt: `Curva azul que siempre sube, pasando por el origen. Una recta horizontal punteada roja a altura cuatro la corta en un solo punto verde, dos coma cuatro.`,
          }),
          caption: r`La recta \rojo{$y = 4$} corta la curva \azul{$y = x^3/2$} una sola vez: **sí** es uno a uno.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un salón con asientos numerados, donde cada persona tiene su propio asiento. Si nunca hay dos personas en el mismo asiento, la asignación es uno a uno. ' +
        'Con funciones pasa lo mismo: una función es uno a uno cuando dos entradas distintas nunca producen la misma salida. ' +
        'Por ejemplo, equis al cuadrado no es uno a uno, porque menos dos y dos dan los dos cuatro. Dos entradas, una sola salida. ' +
        'En cambio, equis al cubo sí lo es: cada número tiene un cubo distinto. ' +
        'En la gráfica hay un truco muy visual, la prueba de la recta horizontal. Imagina una regla acostada que subes y bajas sobre la gráfica. ' +
        'Si en algún momento la regla toca la curva en dos puntos o más, la función no es uno a uno. Si siempre la toca una sola vez, sí lo es. ' +
        'Y para demostrar que no lo es, basta un solo ejemplo de dos entradas distintas con la misma salida.',
      mnemonic: 'Uno a uno: una salida, una sola entrada. La regla horizontal toca la curva a lo más una vez.',
      selfTalk: 'Explica con tus palabras por qué una parábola completa no es uno a uno y qué podrías hacer con su dominio para que sí lo fuera.',
    },

    reading: {
      text: r`**Definición.** Una función $f$ es **uno a uno** (o inyectiva) si para cualesquiera $a$ y $b$ de su dominio,
$$f(a) = f(b) \;\Longrightarrow\; a = b,$$
o, de forma equivalente, $a \neq b \Rightarrow f(a) \neq f(b)$.

**Prueba de la recta horizontal.** Una función es uno a uno si y solo si toda recta horizontal corta su gráfica **a lo más una vez**.

**Procedimiento.**

1. *Para demostrar que no es uno a uno:* encuentra dos valores distintos $a \neq b$ del dominio con $f(a) = f(b)$ (un solo contraejemplo basta).
2. *Para demostrar que sí lo es:* supón que $f(a) = f(b)$, despeja y comprueba que necesariamente $a = b$.
3. *Con la gráfica:* aplica la prueba de la recta horizontal.
4. *Con una tabla:* revisa que ningún valor de $f(x)$ se repita.

**Notas.**

- Las rectas no horizontales, $x^3$, $\sqrt{x}$ y $2^x$ son uno a uno; $x^2$, $|x|$ y $x^4$ (con dominio $\mathbb{R}$) no lo son.
- El dominio importa: $f(x) = x^2$ **no** es uno a uno en $\mathbb{R}$, pero sí lo es si se restringe a $x \geq 0$.
- Probar con algunos valores y ver que no se repiten **no** demuestra que sea uno a uno; solo un contraejemplo demuestra lo contrario.
- No confundir con la prueba de la recta vertical, que decide si una gráfica es una función.`,
      terms: [
        { term: 'Uno a uno', def: r`Función en la que $f(a) = f(b)$ implica $a = b$: cada salida proviene de una sola entrada.` },
        { term: 'Prueba de la recta horizontal', def: r`Una función es uno a uno si ninguna recta horizontal corta su gráfica más de una vez.` },
        { term: 'Contraejemplo', def: r`Un par $a \neq b$ con $f(a) = f(b)$; demuestra que $f$ no es uno a uno.` },
      ],
    },

    kinesthetic: {
      activity: r`La curva es $y = x^3 - a x$ y la recta horizontal es $y = c$. Primero deja $a = 0$ y mueve $c$ de arriba abajo: ¿cuántas veces corta la recta a la curva? Luego sube $a$ a $2$ y repite. **Predice** antes de mover: ¿para qué alturas $c$ la recta cortará tres veces? Responde: 1) ¿con qué valores de $a$ la función es uno a uno? 2) ¿Qué le pasa a la gráfica cuando deja de serlo? 3) Elige $a = 3$ y busca una altura $c$ que corte tres veces: anota las tres coordenadas $x$ aproximadas.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 3, step: 1, value: 2 },
          { name: 'c', label: 'c', min: -4, max: 4, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-3, 3],
          y: [-5, 5],
          fns: [{ expr: 'x^3-a*x', color: 'azul', label: r`y = x^3 - ax` }],
          hlines: [{ at: 'c', color: 'rojo', dashed: true }],
          alt: `Curva cúbica azul y una recta horizontal punteada roja a altura c. Con a mayor que cero la curva tiene dos giros y la recta puede cortarla tres veces.`,
        }),
        readouts: [{ label: r`Altura de la recta $c$`, expr: 'c', decimals: 1 }],
        prompt: r`Con $a \leq 0$ la curva \azul{siempre crece} y la recta \rojo{la corta una vez}. Con $a > 0$ aparecen dos giros y algunas rectas la cortan tres veces: ya no es uno a uno.`,
      },
    },

    formulas: [
      r`f(a) = f(b) \;\Rightarrow\; a = b`,
      r`a \neq b \;\Rightarrow\; f(a) \neq f(b)`,
      r`\text{Uno a uno} \iff \text{toda recta horizontal corta la gráfica a lo más una vez}`,
    ],

    mistakes: [
      {
        wrong: r`«$y = x^2$ pasa la prueba de la recta vertical, así que es uno a uno».`,
        right: r`La recta vertical decide si es función; la **horizontal** decide si es uno a uno. $y = x^2$ no lo es: $f(-2) = f(2) = 4$.`,
        why: r`Se confunden las dos pruebas. Vertical: una $x$ con una sola $y$ (ser función). Horizontal: una $y$ con una sola $x$ (ser uno a uno).`,
      },
      {
        wrong: r`«$f(x) = x^2$ es uno a uno porque $f(2) = 4$ y $f(3) = 9$ son distintos».`,
        right: r`No lo es: $f(-3) = f(3) = 9$.`,
        why: r`Comprobar algunos valores no demuestra nada. Para descartar basta un contraejemplo; para confirmar, hay que razonar con $a$ y $b$ generales o usar la gráfica.`,
      },
      {
        wrong: r`«$f(x) = x^2$ con $x \geq 0$ tampoco es uno a uno, porque $x^2$ no lo es».`,
        right: r`Con dominio $x \geq 0$ sí es uno a uno.`,
        why: r`Ser uno a uno depende del dominio. Al quedarse solo con la rama derecha de la parábola ya no hay entradas opuestas que repitan la salida.`,
      },
    ],

    realWorld: r`Es la propiedad que tienen los códigos que se pueden descifrar sin ambigüedad: si dos mensajes distintos dieran el mismo código, no habría forma de recuperarlos. Por eso una matrícula, una CURP o una clave de cifrado debe ser uno a uno.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'formula':
        return formulaProblem(rng, level);
      case 'tabla':
        return tablaProblem(rng, level);
      case 'contraejemplo':
        return contraejemploProblem(rng, level);
      default:
        return graficaProblem(rng, level);
    }
  },
});

