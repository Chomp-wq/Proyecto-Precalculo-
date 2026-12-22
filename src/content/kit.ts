/**
 * KIT DE AUTORÍA DE CONTENIDO
 * ---------------------------------------------------------------------------
 * Único punto de importación para los archivos de `src/content/<unidad>/<tema>.ts`.
 *
 *   import { defineTopic, r, ans, step, graph, fmt, ex, tex, Frac, Poly } from '@/content/kit';
 *
 * Reexporta el kit de generadores (`@/core/gen`) y las utilidades del motor
 * matemático (`@/core/math`), y añade los constructores de respuestas (`ans`),
 * de pasos (`step`) y de figuras (`graph`, `numberline`, `table`, `space`).
 * Guía completa: docs/GUIA_CONTENIDO.md.
 */
import type {
  AnswerSpec,
  ChoiceAnswer,
  ChoiceOption,
  ComplexAnswer,
  EquationAnswer,
  ExprAnswer,
  ExprForm,
  GraphSpec,
  IntervalAnswer,
  MatrixAnswer,
  MultiAnswer,
  MultiChoiceAnswer,
  NumberAnswer,
  NumberLineSpec,
  OrderAnswer,
  PlotAnswer,
  RichText,
  SetAnswer,
  SimpleAnswer,
  SolutionStep,
  SpaceSpec,
  TableSpec,
  TopicContent,
  TupleAnswer,
  Figure,
} from '@/core/types';
import { evaluate } from '@/core/math';
import { Frac, ex, roundTo } from '@/core/gen';

export * from '@/core/gen';
export {
  tex,
  toLatex,
  toExpr,
  evaluate,
  compile,
  variables,
  equivalent,
  simplify,
  diff,
  nDeriv,
  nIntegrate,
  nLimit,
  formatNumber,
  checkProblem,
} from '@/core/math';
export type * from '@/core/types';

/** `String.raw`: úsalo en TODA cadena que contenga LaTeX. r`$\frac{1}{2}$` */
export const r = String.raw;

/** Declara un tema (solo aporta comprobación de tipos). */
export function defineTopic(topic: TopicContent): TopicContent {
  return topic;
}

/**
 * Paso de una solución.
 * @param text  Qué se hace y por qué (RichText).
 * @param math  Resultado del paso en LaTeX, sin `$` (se muestra destacado).
 * @param ask   Convierte el paso en pregunta para la práctica guiada.
 * @example step(r`Suma los exponentes.`, r`x^{2} \cdot x^{3} = x^{5}`, { prompt: r`¿Cuál es el exponente?`, answer: ans.num(5) })
 */
export function step(
  text: RichText,
  math?: string,
  ask?: { prompt: RichText; answer: SimpleAnswer },
  figure?: Figure,
): SolutionStep {
  const s: SolutionStep = { text };
  if (math !== undefined) s.math = math;
  if (ask !== undefined) s.ask = ask;
  if (figure !== undefined) s.figure = figure;
  return s;
}

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

/** Plano cartesiano. @example graph({ x: [-5, 5], y: [-5, 5], fns: [{ expr: 'x^2', color: 'azul' }], alt: 'Parábola que abre hacia arriba.' }) */
export function graph(spec: Omit<GraphSpec, 'type'>): GraphSpec {
  return { type: 'graph', ...spec };
}

/** Recta numérica. @example numberline({ range: [-5, 5], intervals: [{ from: '-inf', to: 2, toClosed: true }], alt: '…' }) */
export function numberline(spec: Omit<NumberLineSpec, 'type'>): NumberLineSpec {
  return { type: 'numberline', ...spec };
}

/** Tabla. @example table({ headers: [r`$x$`, r`$f(x)$`], rows: [['1', '3'], ['2', '5']], alt: '…' }) */
export function table(spec: Omit<TableSpec, 'type'>): TableSpec {
  return { type: 'table', ...spec };
}

/** Escena 3D. @example space({ x: [-2, 2], y: [-2, 2], z: [0, 4], surfaces: [{ expr: 'x^2 + y^2' }], alt: '…' }) */
export function space(spec: Omit<SpaceSpec, 'type'>): SpaceSpec {
  return { type: 'space', ...spec };
}

/* -------------------------------------------------------------------------- */
/*  Respuestas                                                                 */
/* -------------------------------------------------------------------------- */

type Value = number | string | Frac;

/** Convierte un valor a sintaxis del motor. */
function toExprString(v: Value): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' && !Number.isFinite(v)) {
    throw new Error(`Valor no finito en una respuesta: ${v}`);
  }
  return ex.num(v);
}

function optionText(o: RichText | ChoiceOption): string {
  return typeof o === 'string' ? o : JSON.stringify(o);
}

function assertDistinct(options: (RichText | ChoiceOption)[]): void {
  const seen = new Set(options.map(optionText));
  if (seen.size !== options.length) {
    throw new Error(`Opciones repetidas en una respuesta de opción múltiple: ${options.map(optionText).join(' | ')}`);
  }
}

interface PlotWindow {
  x: [number, number];
  y: [number, number];
  snap?: number;
  background?: GraphSpec;
}

export const ans = {
  /**
   * Número exacto (entero o decimal). El estudiante debe dar un solo número:
   * `3/4 + 1/6` no se acepta aunque valga lo mismo.
   * @example ans.num(12)   ans.num(-2.5)   ans.num(40, { unit: 'km/h' })
   */
  num(value: number, opts: { unit?: string; tol?: number } = {}): NumberAnswer {
    if (!Number.isFinite(value)) throw new Error(`ans.num recibió un valor no finito: ${value}`);
    return { kind: 'number', value, ...opts };
  },

  /**
   * Fracción exacta: exige entero o fracción irreducible (rechaza decimales).
   * @example ans.frac(6, -8)  // −3/4      ans.frac(Frac.of(5, 2))
   */
  frac(n: number | Frac, d = 1, opts: { unit?: string } = {}): NumberAnswer {
    const f = n instanceof Frac ? n.div(d) : Frac.of(n, d);
    return { kind: 'number', value: f.toNumber(), fraction: true, ...opts };
  },

  /**
   * Valor exacto escrito en sintaxis del motor (radicales, π, e, logaritmos…).
   * El estudiante solo puede usar las funciones y constantes que aparezcan aquí.
   * @example ans.exact('sqrt(3)/2')   ans.exact('5pi/6')   ans.exact('ln(2)/3')
   */
  exact(expr: string, opts: { unit?: string } = {}): NumberAnswer {
    const value = evaluate(expr);
    if (!Number.isFinite(value)) throw new Error(`ans.exact: "${expr}" no evalúa a un número finito`);
    return { kind: 'number', value, exact: expr, ...opts };
  },

  /**
   * Decimal redondeado. El enunciado DEBE decir a cuántos decimales redondear.
   * @example ans.rounded(3.14159, 2)  // acepta 3.14
   */
  rounded(value: number, decimals: number, opts: { unit?: string } = {}): NumberAnswer {
    if (!Number.isFinite(value)) throw new Error(`ans.rounded recibió un valor no finito: ${value}`);
    return { kind: 'number', value: roundTo(value, decimals), tol: 0.5 * 10 ** -decimals + 1e-9, ...opts };
  },

  /** Límite que diverge o no existe. @example ans.special('inf')  ans.special('-inf')  ans.special('dne') */
  special(kind: 'inf' | '-inf' | 'dne'): NumberAnswer {
    return { kind: 'number', value: 0, special: kind };
  },

  /**
   * Expresión algebraica; acepta cualquier forma equivalente salvo que se indique `form`.
   * Para tareas de simplificar, factorizar o desarrollar, `form` es OBLIGATORIO.
   * @example ans.expr('3x^2 - 1')   ans.expr('(x - 2)(x + 3)', { form: 'factored' })
   */
  expr(
    expr: string,
    opts: { form?: ExprForm; vars?: string[]; domain?: Record<string, [number, number]> } = {},
  ): ExprAnswer {
    return { kind: 'expr', expr, ...opts };
  },

  /**
   * Antiderivada general: escribe la expresión SIN `+ C`; el estudiante debe incluirla.
   * @example ans.antiderivative('x^3/3 - cos(x)')
   */
  antiderivative(expr: string, opts: { vars?: string[]; domain?: Record<string, [number, number]> } = {}): ExprAnswer {
    return { kind: 'expr', expr, plusC: true, ...opts };
  },

  /**
   * Función potencial (o cualquier respuesta «salvo una constante»): acepta toda expresión que
   * difiera de `expr` en una constante global; la `+ C` es opcional. Escribe `expr` SIN constante.
   * @example ans.potential('x^2*y + sin(z)', { vars: ['x', 'y', 'z'] })
   */
  potential(expr: string, opts: { vars?: string[]; domain?: Record<string, [number, number]> } = {}): ExprAnswer {
    return { kind: 'expr', expr, upToConstant: true, ...opts };
  },

  /**
   * Derivada implícita: acepta toda expresión que coincida con `expr` SOBRE la curva `relation = 0`
   * (si xy = 5, valen -y/x y -5/x^2). `solveFor`: variable que se despeja para muestrear (`y` por omisión).
   * @example ans.implicit('-x/y', 'x^2 + y^2 - 25')   ans.implicit('-x/z', 'x^2 + y^2 + z^2 - 9', { solveFor: 'z' })
   */
  implicit(expr: string, relation: string, opts: { solveFor?: string; vars?: string[]; domain?: Record<string, [number, number]> } = {}): ExprAnswer {
    const { solveFor, ...rest } = opts;
    return { kind: 'expr', expr, on: solveFor ? { relation, solveFor } : { relation }, ...rest };
  },

  /**
   * Solución GENERAL de una ecuación diferencial. `expr` es la solución modelo con `C` (orden 1) o
   * `C_1`, `C_2` (orden 2); se acepta cualquier expresión que satisfaga `residual = 0` y lleve
   * exactamente `order` constantes arbitrarias independientes (C, c, K, k, A, B, C_1, C_2, c_1, c_2).
   * `residual` usa `y`, `y1` (y′), `y2` (y″) y la variable independiente (`x` por omisión).
   * @example ans.odeGeneral('C*exp(2x)', 'y1 - 2y', 1)   ans.odeGeneral('C_1*exp(x) + C_2*exp(-x)', 'y2 - y', 2)
   */
  odeGeneral(
    expr: string,
    residual: string,
    order: 1 | 2,
    opts: { indep?: string; vars?: string[]; domain?: Record<string, [number, number]> } = {},
  ): ExprAnswer {
    const { indep, ...rest } = opts;
    return { kind: 'expr', expr, ode: indep ? { residual, order, indep } : { residual, order }, ...rest };
  },

  /**
   * Vector director o normal: se acepta cualquier múltiplo escalar no nulo ('parallel', por omisión)
   * o solo los positivos ('same-direction').
   * @example ans.direction([1, -2, 3])   ans.direction([2, 0, 1], { match: 'same-direction' })
   */
  direction(
    values: Value[],
    opts: { match?: 'parallel' | 'same-direction'; brackets?: 'paren' | 'angle'; vars?: string[] } = {},
  ): TupleAnswer {
    const { match = 'parallel', brackets = 'angle', ...rest } = opts;
    return { kind: 'tuple', values: values.map(toExprString), brackets, match, ...rest };
  },

  /**
   * Parametrización de una recta: acepta cualquier parametrización de la misma recta (componentes
   * lineales en `param`, por omisión `t`). Da una parametrización cualquiera de la recta correcta.
   * @example ans.lineParam(['1 + 2t', '-t', '3 + t'])
   */
  lineParam(values: Value[], opts: { param?: string; brackets?: 'paren' | 'angle' } = {}): TupleAnswer {
    return { kind: 'tuple', values: values.map(toExprString), brackets: opts.brackets ?? 'angle', vars: [opts.param ?? 't'], match: 'line' };
  },

  /**
   * Ecuación. 'implicit' (por omisión) acepta cualquier ecuación equivalente;
   * 'explicit' exige la forma `lhs = …`.
   * @example ans.eq('y', '2x + 1', 'explicit')   ans.eq('(x - 1)^2 + (y + 2)^2', '9')
   */
  eq(lhs: string, rhs: string, form: 'explicit' | 'implicit' = 'implicit', vars?: string[]): EquationAnswer {
    return vars ? { kind: 'equation', lhs, rhs, form, vars } : { kind: 'equation', lhs, rhs, form };
  },

  /** Intervalos. @example ans.interval('(-inf, 2] U (3, inf)')   ans.interval('R')   ans.interval('vacio') */
  interval(value: string): IntervalAnswer {
    return { kind: 'interval', value };
  },

  /**
   * Conjunto de soluciones (sin importar el orden). Con `ordered: true`, lista ordenada.
   * `label` es el nombre de la incógnita en LaTeX: la respuesta se muestra como `x = 2, -3`.
   * @example ans.set([2, -3], { label: 'x' })   ans.set(['pi/6', '5pi/6'], { label: r`\theta` })   ans.set([1, 4, 9], { ordered: true })
   */
  set(
    values: Value[],
    opts: { ordered?: boolean; vars?: string[]; tol?: number; label?: string } = {},
  ): SetAnswer {
    return { kind: 'set', values: values.map(toExprString), ...opts };
  },

  /** «No tiene solución». @example ans.noSolution({ label: 'x' }) */
  noSolution(opts: { label?: string } = {}): SetAnswer {
    return { kind: 'set', values: [], ...opts };
  },

  /**
   * Punto o vector, un campo por componente.
   * @example ans.tuple([2, -3])   ans.tuple([1, 0, -2], { brackets: 'angle' })
   */
  tuple(values: Value[], opts: { brackets?: 'paren' | 'angle'; vars?: string[]; tol?: number } = {}): TupleAnswer {
    return { kind: 'tuple', values: values.map(toExprString), ...opts };
  },

  /** Vector ⟨a, b, …⟩. @example ans.vector([3, -4]) */
  vector(values: Value[], opts: { vars?: string[]; tol?: number } = {}): TupleAnswer {
    return { kind: 'tuple', values: values.map(toExprString), brackets: 'angle', ...opts };
  },

  /** Número complejo a + bi. @example ans.complex(3, -2)   ans.complex('1/2', 'sqrt(3)/2') */
  complex(re: Value, im: Value, opts: { tol?: number } = {}): ComplexAnswer {
    return { kind: 'complex', re: toExprString(re), im: toExprString(im), ...opts };
  },

  /** Matriz por filas. @example ans.matrix([[1, 2], [3, 4]]) */
  matrix(rows: Value[][], opts: { tol?: number } = {}): MatrixAnswer {
    return { kind: 'matrix', rows: rows.map((row) => row.map(toExprString)), ...opts };
  },

  /**
   * Opción múltiple (la app baraja las opciones). `correct` es el índice en `options`.
   * @example ans.choice([r`$x^5$`, r`$x^6$`, r`$2x^5$`, r`$x^9$`], 0)
   */
  choice(options: (RichText | ChoiceOption)[], correct: number, opts: { fixedOrder?: boolean } = {}): ChoiceAnswer {
    if (options.length < 2) throw new Error('ans.choice necesita al menos 2 opciones');
    if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) {
      throw new Error(`ans.choice: índice correcto fuera de rango (${correct})`);
    }
    assertDistinct(options);
    return { kind: 'choice', options, correct, ...opts };
  },

  /**
   * Opción múltiple a partir de la respuesta correcta y una lista de distractores
   * (descarta los repetidos y los que coincidan con la correcta; conserva hasta 3).
   * @example ans.choiceFrom(r`$x^5$`, [r`$x^6$`, r`$2x^5$`, r`$x^9$`])
   */
  choiceFrom(correct: RichText, distractors: RichText[], count = 4): ChoiceAnswer {
    const options: RichText[] = [correct];
    for (const d of distractors) {
      if (options.length >= count) break;
      if (!options.includes(d)) options.push(d);
    }
    if (options.length < 3) {
      throw new Error(`ans.choiceFrom: faltan distractores distintos (correcta: ${correct})`);
    }
    return { kind: 'choice', options, correct: 0 };
  },

  /** Verdadero / Falso. */
  trueFalse(value: boolean): ChoiceAnswer {
    return { kind: 'choice', options: ['Verdadero', 'Falso'], correct: value ? 0 : 1, fixedOrder: true };
  },

  /** Selecciona todas las que apliquen. @example ans.multichoice(['A', 'B', 'C', 'D'], [0, 2]) */
  multichoice(options: (RichText | ChoiceOption)[], correct: number[]): MultiChoiceAnswer {
    if (correct.length === 0) throw new Error('ans.multichoice necesita al menos una opción correcta');
    if (correct.some((i) => !Number.isInteger(i) || i < 0 || i >= options.length)) {
      throw new Error('ans.multichoice: índice correcto fuera de rango');
    }
    assertDistinct(options);
    return { kind: 'multichoice', options, correct: [...new Set(correct)].sort((a, b) => a - b) };
  },

  /** Ordenar: da los elementos en el orden CORRECTO; la app los baraja. */
  order(items: RichText[]): OrderAnswer {
    if (items.length < 3) throw new Error('ans.order necesita al menos 3 elementos');
    if (new Set(items).size !== items.length) throw new Error('ans.order: elementos repetidos');
    return { kind: 'order', items };
  },

  /**
   * Marcar puntos exactos en la cuadrícula.
   * @example ans.plotPoints([[1, 2], [-3, 0]], { x: [-6, 6], y: [-6, 6] })
   */
  plotPoints(points: [number, number][], window: PlotWindow): PlotAnswer {
    return { kind: 'plot', mode: 'points', points, ...window };
  },

  /**
   * Trazar una recta: el estudiante marca 2 puntos sobre y = expr y la app dibuja la recta.
   * @example ans.plotLine('2x - 1', { x: [-6, 6], y: [-6, 6] })
   */
  plotLine(expr: string, window: PlotWindow): PlotAnswer {
    return { kind: 'plot', mode: 'curve', expr, count: 2, connect: 'line', ...window };
  },

  /** Marcar `count` puntos sobre la curva y = expr. */
  plotCurve(expr: string, count: number, window: PlotWindow): PlotAnswer {
    return { kind: 'plot', mode: 'curve', expr, count, connect: 'none', ...window };
  },

  /**
   * Respuesta con varios campos.
   * @example ans.multi([[r`Vértice`, ans.tuple([1, -4])], [r`Eje de simetría: $x =$`, ans.num(1)]])
   */
  multi(parts: [label: RichText, answer: SimpleAnswer][]): MultiAnswer {
    if (parts.length < 2) throw new Error('ans.multi necesita al menos 2 partes');
    return { kind: 'multi', parts: parts.map(([label, answer]) => ({ label, answer })) };
  },
};

/** Tipo de conveniencia para funciones auxiliares de los temas. */
export type Answer = AnswerSpec;
