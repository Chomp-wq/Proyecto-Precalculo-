/**
 * CONTRATO CENTRAL DE DOMINIO
 * ---------------------------------------------------------------------------
 * Todos los módulos (motor matemático, motor de aprendizaje, interfaz y
 * contenido) dependen de estos tipos. No cambies una firma sin actualizar
 * a todos los que la usan.
 *
 * Convenciones:
 *  - Identificadores en inglés, textos visibles en español (es-MX).
 *  - "Sintaxis del motor" = la notación lineal que entiende `@/core/math`
 *    (p. ej. `3x^2 - sin(2x)/(x+1)`, `sqrt(2)/2`, `pi/6`, `e^(2x)`, `ln(x)`).
 */

/* ========================================================================== */
/*  Texto enriquecido                                                          */
/* ========================================================================== */

/**
 * Markdown mínimo + LaTeX (KaTeX).
 *  - Párrafos separados por una línea en blanco.
 *  - `$...$` matemática en línea; `$$...$$` matemática destacada.
 *  - `**negrita**`, `*cursiva*`.
 *  - Listas: líneas que empiezan con `- ` o con `1. `.
 *  - Colores dentro de LaTeX: `\azul{..}`, `\rojo{..}`, `\verde{..}`,
 *    `\naranja{..}`, `\morado{..}` (macros propias, adaptadas al tema).
 *
 * IMPORTANTE: en archivos .ts escribe SIEMPRE el LaTeX con `String.raw`
 * (alias `r`) para que `\f`, `\t`, `\n`, `\b`, `\r`, `\v` no se conviertan
 * en caracteres de control.
 */
export type RichText = string;

export type ColorName =
  | 'azul'
  | 'rojo'
  | 'verde'
  | 'naranja'
  | 'morado'
  | 'rosa'
  | 'cian'
  | 'gris';

/* ========================================================================== */
/*  Figuras                                                                    */
/* ========================================================================== */

export interface GraphFn {
  /** y = expr(x), en sintaxis del motor. Puede usar parámetros de una exploración. */
  expr: string;
  color?: ColorName;
  dashed?: boolean;
  /** Restringe el trazo a [a, b]. */
  domain?: [number, number];
  /** Etiqueta LaTeX corta que se dibuja junto a la curva. */
  label?: string;
}

export interface GraphParametric {
  /** x(t), y(t) en sintaxis del motor (variable `t`). */
  x: string;
  y: string;
  t: [number, number];
  color?: ColorName;
  dashed?: boolean;
  label?: string;
}

export interface GraphPolar {
  /** r(theta) en sintaxis del motor (variable `theta`). */
  r: string;
  theta: [number, number];
  color?: ColorName;
  label?: string;
}

export interface GraphImplicit {
  /** Curva F(x, y) = 0; `expr` es F en sintaxis del motor. Ej.: `x^2/9 + y^2/4 - 1`. */
  expr: string;
  color?: ColorName;
  dashed?: boolean;
  label?: string;
}

export interface GraphPoint {
  x: number | string;
  y: number | string;
  /** Etiqueta LaTeX. */
  label?: string;
  color?: ColorName;
  /** Punto abierto (hueco). */
  open?: boolean;
}

export interface GraphSegment {
  from: [number | string, number | string];
  to: [number | string, number | string];
  color?: ColorName;
  dashed?: boolean;
  /** Dibuja punta de flecha en `to` (vectores). */
  arrow?: boolean;
  label?: string;
}

export interface GraphLine {
  /** Posición: x para verticales, y para horizontales. */
  at: number | string;
  color?: ColorName;
  dashed?: boolean;
  label?: string;
}

export interface GraphArea {
  /** Región entre `expr` y `expr2` (por omisión 0) para x en [from, to]. */
  expr: string;
  expr2?: string;
  from: number | string;
  to: number | string;
  color?: ColorName;
}

export interface GraphLabel {
  x: number | string;
  y: number | string;
  /** LaTeX. */
  text: string;
  color?: ColorName;
}

export interface GraphArc {
  /** Arco de ángulo con centro (cx, cy), radio r, de `from` a `to` en radianes. */
  cx: number;
  cy: number;
  r: number;
  from: number | string;
  to: number | string;
  color?: ColorName;
  label?: string;
}

/** Plano cartesiano. Con `axes: false` sirve como lienzo para diagramas (triángulos, círculo unitario…). */
export interface GraphSpec {
  type: 'graph';
  x: [number, number];
  y: [number, number];
  fns?: GraphFn[];
  parametric?: GraphParametric[];
  polar?: GraphPolar[];
  implicit?: GraphImplicit[];
  points?: GraphPoint[];
  segments?: GraphSegment[];
  vlines?: GraphLine[];
  hlines?: GraphLine[];
  areas?: GraphArea[];
  labels?: GraphLabel[];
  arcs?: GraphArc[];
  /** Campo de pendientes de y' = expr(x, y). */
  slopeField?: { expr: string; color?: ColorName };
  /** Campo vectorial F = <p(x,y), q(x,y)>. */
  vectorField?: { p: string; q: string; color?: ColorName };
  /** Curvas de nivel f(x, y) = c para cada c en `levels`. */
  contours?: { expr: string; levels: number[]; color?: ColorName };
  axes?: boolean;
  grid?: boolean;
  /** Misma escala en ambos ejes (círculos, ángulos, cónicas). */
  equalAspect?: boolean;
  /** Marcas del eje x en múltiplos de π/2 (gráficas trigonométricas). */
  piTicks?: boolean;
  xLabel?: string;
  yLabel?: string;
  /** Descripción accesible, en español llano (también la lee el narrador). */
  alt: string;
}

export interface NumberLineInterval {
  from: number | '-inf';
  to: number | 'inf';
  fromClosed?: boolean;
  toClosed?: boolean;
  color?: ColorName;
}

export interface NumberLineSpec {
  type: 'numberline';
  range: [number, number];
  intervals?: NumberLineInterval[];
  points?: { x: number; label?: string; open?: boolean; color?: ColorName }[];
  alt: string;
}

export interface TableSpec {
  type: 'table';
  headers: RichText[];
  rows: RichText[][];
  alt: string;
}

/** Escena 3D sencilla (rotable con el dedo): superficies, curvas, vectores y puntos. */
export interface SpaceSpec {
  type: 'space';
  x: [number, number];
  y: [number, number];
  z: [number, number];
  /** z = expr(x, y). */
  surfaces?: { expr: string; color?: ColorName }[];
  /** Curvas r(t) = <x(t), y(t), z(t)>. */
  curves?: { x: string; y: string; z: string; t: [number, number]; color?: ColorName }[];
  vectors?: { from: [number, number, number]; to: [number, number, number]; color?: ColorName; label?: string }[];
  points?: { at: [number, number, number]; label?: string; color?: ColorName }[];
  alt: string;
}

export type Figure = GraphSpec | NumberLineSpec | TableSpec | SpaceSpec;

/** Exploración interactiva: deslizadores que controlan una gráfica y lecturas en vivo. */
export interface ExploreSpec {
  params: {
    name: string;
    /** LaTeX corto para la etiqueta del deslizador; por omisión, el nombre. */
    label?: string;
    min: number;
    max: number;
    step: number;
    value: number;
  }[];
  /** Las expresiones pueden usar los parámetros por su nombre. */
  graph: GraphSpec;
  /** Valores calculados en vivo, p. ej. `{ label: 'Pendiente', expr: '2a' }`. */
  readouts?: { label: RichText; expr: string; decimals?: number }[];
  /** Qué debe intentar y observar el estudiante. */
  prompt: RichText;
}

/* ========================================================================== */
/*  Respuestas                                                                 */
/* ========================================================================== */

/** Restricción de forma para respuestas algebraicas equivalentes. */
export type ExprForm =
  /** Sin paréntesis por desarrollar: suma de términos. */
  | 'expanded'
  /** Producto de factores (no una suma en el nivel superior). */
  | 'factored'
  /** Una sola fracción (a lo más una barra de división en el nivel superior). */
  | 'single-fraction'
  /**
   * Una sola fracción con el numerador DESARROLLADO (términos semejantes combinados) y sin factor
   * polinomial común. El denominador puede quedar factorizado o como potencia.
   */
  | 'single-fraction-expanded'
  /** Sin exponentes negativos. */
  | 'positive-exponents'
  /** Sin radicales en el denominador. */
  | 'rationalized'
  /** Sin términos semejantes sin reducir ni fracciones numéricas sin simplificar. */
  | 'simplified'
  /**
   * Resultado algebraico ya terminado: sin logaritmos, exponenciales con variable en el exponente,
   * funciones trigonométricas (o sus inversas), variables en el denominador ni fracciones dentro de
   * fracciones, salvo los que la respuesta modelo ya traiga.
   */
  | 'algebraic';

export interface NumberAnswer {
  kind: 'number';
  /** Valor correcto. */
  value: number;
  /**
   * Tolerancia absoluta. Por omisión la respuesta debe ser exacta (≈1e-9 relativo):
   * `0.33` NO es aceptado para 1/3. Úsala solo cuando el enunciado pida redondear.
   */
  tol?: number;
  /** Forma exacta para mostrar como respuesta correcta, en sintaxis del motor (p. ej. `sqrt(3)/2`). */
  exact?: string;
  /** Exige fracción irreducible o entero (rechaza decimales y fracciones sin simplificar). */
  fraction?: boolean;
  /** Unidad que se muestra junto al campo: TEXTO PLANO corto, sin LaTeX (`km/h`, `cm²`, `kilómetros`). */
  unit?: string;
  /** Acepta además estas palabras especiales como correctas, p. ej. límite que diverge. */
  special?: 'inf' | '-inf' | 'dne';
}

export interface ExprAnswer {
  kind: 'expr';
  /** Expresión correcta en sintaxis del motor. */
  expr: string;
  /** Variables libres. Por omisión se detectan de `expr`. */
  vars?: string[];
  form?: ExprForm;
  /**
   * Antiderivada: se acepta cualquier expresión cuya diferencia con `expr`
   * sea constante, y se exige la constante de integración `C`.
   * En `expr` escribe la antiderivada SIN `+ C`.
   */
  plusC?: boolean;
  /**
   * Función potencial (o cualquier respuesta «salvo una constante»): se acepta toda expresión que
   * difiera de `expr` en una constante GLOBAL (se muestrean todas las variables a la vez).
   * La `+ C` es opcional. Escribe `expr` sin constante.
   */
  upToConstant?: boolean;
  /**
   * Solución general de una ecuación diferencial: `expr` es la solución modelo (con `C` o `C_1`, `C_2`).
   * Se acepta cualquier expresión que satisfaga la ecuación y dependa de exactamente `order`
   * constantes arbitrarias independientes (C, c, K, k, A, B, C_1, C_2, c_1, c_2).
   */
  ode?: {
    /** Ecuación igualada a 0 con `y`, `y1` (y′), `y2` (y″) y la variable independiente. */
    residual: string;
    order: 1 | 2;
    /** Variable independiente (por omisión `x`). */
    indep?: string;
  };
  /**
   * Derivación implícita: la respuesta solo tiene que coincidir con `expr` SOBRE la curva o superficie
   * `relation = 0`. Así, si xy = 5, se aceptan -y/x y también -5/x^2.
   * `solveFor` es la variable que se despeja numéricamente para muestrear (por omisión `y`).
   */
  on?: { relation: string; solveFor?: string };
  /** Intervalo de muestreo por variable, si la expresión no está definida en todo ℝ. */
  domain?: Record<string, [number, number]>;
}

export interface EquationAnswer {
  kind: 'equation';
  /** Ecuación correcta `lhs = rhs` en sintaxis del motor. */
  lhs: string;
  rhs: string;
  vars?: string[];
  /**
   * 'explicit': el estudiante debe escribir `<lhs> = expresión` (p. ej. `y = 2x + 1`).
   * 'implicit': se acepta cualquier ecuación equivalente (mismo conjunto solución).
   */
  form?: 'explicit' | 'implicit';
}

export interface IntervalAnswer {
  kind: 'interval';
  /**
   * Notación de intervalos: `(-inf, 2] U (3, inf)`, `[1, 4)`, `{2}`, `R`, `vacio`.
   * Los extremos pueden ser expresiones del motor (`pi/2`, `sqrt(2)`).
   */
  value: string;
}

export interface SetAnswer {
  kind: 'set';
  /** Valores correctos (sintaxis del motor). Lista vacía = "no tiene solución". */
  values: string[];
  /** Si el orden importa (lista ordenada, p. ej. términos de una sucesión). */
  ordered?: boolean;
  /** Variables libres si los elementos son expresiones. */
  vars?: string[];
  /** Tolerancia absoluta por elemento (si se pidió redondear). */
  tol?: number;
  /**
   * Nombre de la incógnita en LaTeX (`x`, `t`, `\theta`…). Si se indica, la respuesta
   * se muestra como `x = 2, -3` y el campo lleva ese prefijo; si no, solo la lista.
   */
  label?: string;
}

export interface TupleAnswer {
  kind: 'tuple';
  /** Componentes correctas (sintaxis del motor). */
  values: string[];
  /** 'paren' = punto (a, b); 'angle' = vector ⟨a, b⟩. */
  brackets?: 'paren' | 'angle';
  vars?: string[];
  tol?: number;
  /**
   * Cómo se compara con `values`:
   *  - 'exact' (por omisión): componente por componente.
   *  - 'parallel': cualquier múltiplo escalar no nulo (vector normal, vector director…).
   *  - 'same-direction': solo múltiplos positivos.
   *  - 'line': cualquier parametrización de la misma recta; las componentes son lineales en el
   *    parámetro `vars[0]` (por omisión `t`).
   */
  match?: 'exact' | 'parallel' | 'same-direction' | 'line';
}

export interface ComplexAnswer {
  kind: 'complex';
  /** Parte real e imaginaria (sintaxis del motor, deben evaluar a números reales). */
  re: string;
  im: string;
  tol?: number;
}

export interface MatrixAnswer {
  kind: 'matrix';
  /** Filas de entradas (sintaxis del motor). */
  rows: string[][];
  tol?: number;
}

export interface ChoiceOption {
  text?: RichText;
  figure?: Figure;
}

export interface ChoiceAnswer {
  kind: 'choice';
  /** La interfaz baraja las opciones; da el índice correcto respecto a este arreglo. */
  options: (RichText | ChoiceOption)[];
  correct: number;
  /** Mantiene el orden dado (p. ej. opciones "Verdadero / Falso" o valores ordenados). */
  fixedOrder?: boolean;
}

export interface MultiChoiceAnswer {
  kind: 'multichoice';
  options: (RichText | ChoiceOption)[];
  /** Índices de TODAS las opciones correctas (al menos una). */
  correct: number[];
}

export interface OrderAnswer {
  kind: 'order';
  /** Elementos en el orden CORRECTO; la interfaz los baraja. */
  items: RichText[];
}

export interface PlotAnswer {
  kind: 'plot';
  /** Ventana de la cuadrícula. */
  x: [number, number];
  y: [number, number];
  /** El estudiante coloca puntos en nodos de la cuadrícula con este paso (por omisión 1). */
  snap?: number;
  /**
   * 'points': debe marcar exactamente los puntos `points` (en cualquier orden).
   * 'curve':  debe marcar `count` puntos distintos sobre la curva y = `expr`;
   *           con `connect: 'line'` la interfaz traza la recta que pasa por ellos.
   */
  mode: 'points' | 'curve';
  points?: [number, number][];
  expr?: string;
  count?: number;
  connect?: 'none' | 'line';
  /** Figura de fondo opcional (p. ej. ejes con una curva de referencia). */
  background?: GraphSpec;
}

/** Respuesta con varios campos; todos deben ser correctos. */
export interface MultiAnswer {
  kind: 'multi';
  parts: { label: RichText; answer: SimpleAnswer }[];
}

export type SimpleAnswer =
  | NumberAnswer
  | ExprAnswer
  | EquationAnswer
  | IntervalAnswer
  | SetAnswer
  | TupleAnswer
  | ComplexAnswer
  | MatrixAnswer
  | ChoiceAnswer
  | MultiChoiceAnswer
  | OrderAnswer
  | PlotAnswer;

export type AnswerSpec = SimpleAnswer | MultiAnswer;

/**
 * Lo que el estudiante envía, según `AnswerSpec.kind`:
 *  - number, expr, equation, interval, complex → string (texto lineal del teclado)
 *  - set      → string con valores separados por comas, o `{ none: true }` ("no tiene solución")
 *  - tuple    → string[] (una entrada por componente)
 *  - matrix   → string[][]
 *  - choice   → number (índice en `options` ORIGINAL, no el barajado)
 *  - multichoice → number[] (índices originales)
 *  - order    → number[] (permutación: índices originales en el orden elegido)
 *  - plot     → [number, number][]
 *  - multi    → StudentAnswer[] (una por parte)
 */
export type StudentAnswer =
  | string
  | string[]
  | string[][]
  | number
  | number[]
  | [number, number][]
  | { none: true }
  | StudentAnswer[];

export type Verdict =
  /** Correcta. */
  | 'correct'
  /** Incorrecta. */
  | 'incorrect'
  /**
   * Casi: valor correcto pero con un detalle de forma (sin simplificar, falta `+ C`,
   * decimal en vez de valor exacto…). Permite UN reintento sobre el mismo ejercicio.
   */
  | 'almost'
  /** No se pudo interpretar lo escrito. No penaliza; se pide corregir la entrada. */
  | 'invalid';

/**
 * Tipo de descuido reconocido en una respuesta que no fue correcta. No revela el valor correcto; el motor de
 * aprendizaje los acumula para descubrir hábitos («sueles perder el signo») y anticiparse a ellos.
 */
export type ErrorKind =
  /** Signo contrario (o conjugado, u opuesto). */
  | 'sign'
  /** Factor o coeficiente numérico de más o de menos (incluye π). */
  | 'factor'
  /** Término independiente distinto. */
  | 'constant'
  /** Recíproco: numerador y denominador invertidos. */
  | 'reciprocal'
  /** Grados por radianes. */
  | 'angle-unit'
  /** Coordenadas, componentes, filas o lista en otro orden. */
  | 'order'
  /** Escribió el complemento o la desigualdad al revés. */
  | 'complement'
  /** Faltan soluciones. */
  | 'missing-solutions'
  /** Sobran soluciones (extrañas). */
  | 'extra-solutions'
  /** Derivó en vez de integrar o al revés. */
  | 'derive-integrate'
  /** Olvidó la constante de integración. */
  | 'missing-c'
  /** Correcta pero sin simplificar o en otra forma. */
  | 'form'
  /** Redondeo. */
  | 'rounding';

export interface CheckResult {
  verdict: Verdict;
  /** Tipo de descuido, si se reconoció uno con seguridad ('incorrect' o 'almost'). */
  kind?: ErrorKind;
  /** Mensaje breve en español para el estudiante (obligatorio salvo en 'correct'). */
  message?: RichText;
  /** En respuestas 'multi': veredicto por parte. */
  parts?: Verdict[];
}

/* ========================================================================== */
/*  Problemas                                                                  */
/* ========================================================================== */

/** Generador pseudoaleatorio determinista (misma semilla ⇒ mismo problema). */
export interface Rng {
  /** Real uniforme en [0, 1). */
  next(): number;
  /** Entero uniforme en [min, max], ambos incluidos. */
  int(min: number, max: number): number;
  /** Entero uniforme en [min, max] distinto de 0 (y de los valores en `exclude`). */
  intNZ(min: number, max: number, exclude?: number[]): number;
  /** Elemento al azar. */
  pick<T>(items: readonly T[]): T;
  /** `n` elementos distintos al azar. */
  pickN<T>(items: readonly T[], n: number): T[];
  /** Copia barajada. */
  shuffle<T>(items: readonly T[]): T[];
  /** `true` con probabilidad `p` (por omisión 0.5). */
  bool(p?: number): boolean;
  /** 1 o -1. */
  sign(): 1 | -1;
  /** `n` enteros distintos en [min, max] (sin los de `exclude`). */
  distinctInts(n: number, min: number, max: number, exclude?: number[]): number[];
  /** Decimal en [min, max] con `decimals` cifras. */
  decimal(min: number, max: number, decimals: number): number;
}

export type Level = 1 | 2 | 3;

export interface GenOpts {
  /** 1 = básico, 2 = estándar (el que acredita dominio), 3 = reto. */
  level: Level;
  /** Fuerza una variante concreta (una de `TopicContent.variants`). */
  variant?: string;
}

export interface SolutionStep {
  /** Qué se hace en este paso y por qué. */
  text: RichText;
  /** Resultado del paso en LaTeX (se muestra destacado). */
  math?: string;
  figure?: Figure;
  /**
   * Convierte el paso en pregunta durante la práctica guiada y la verificación
   * de proceso: el estudiante debe producir este resultado intermedio.
   */
  ask?: { prompt: RichText; answer: SimpleAnswer };
}

/**
 * Oráculo numérico: información para que el arnés de validación compruebe de forma
 * independiente que la respuesta del generador es matemáticamente correcta.
 * `part` indica a qué parte de una respuesta 'multi' se refiere.
 */
export type Oracle = (
  /**
   * La respuesta (expr) es la derivada de orden `order` de f respecto a `var`.
   * Con `at`, la respuesta es el NÚMERO f⁽ⁿ⁾(at) (derivada evaluada en un punto).
   */
  | { kind: 'derivative'; f: string; var?: string; order?: number; at?: number | string }
  /** La derivada de la respuesta (expr, plusC) es f. */
  | { kind: 'antiderivative'; f: string; var?: string }
  /** La respuesta (number) es la integral definida de f en [a, b]. */
  | { kind: 'integral'; f: string; var?: string; a: number | string; b: number | string }
  /** La respuesta (number) es el límite de f cuando var → at. */
  | { kind: 'limit'; f: string; var?: string; at: number | string; side?: 'left' | 'right' }
  /** Cada valor de la respuesta (set / number) satisface lhs = rhs. */
  | { kind: 'roots'; lhs: string; rhs?: string; var?: string }
  /** La respuesta (number) es el valor de expr con las sustituciones `at`. */
  | { kind: 'value'; expr: string; at?: Record<string, number> }
  /** La respuesta (expr) es equivalente a expr (simplificar, factorizar, desarrollar…). */
  | { kind: 'equiv'; expr: string; vars?: string[] }
  /** La respuesta (number o expr) es la derivada parcial (orden ≤ 3, mixtas) de f, opcionalmente en el punto `at`. */
  | { kind: 'partial'; f: string; wrt: string[]; at?: Record<string, number | string> }
  /** La respuesta (number) es la integral iterada de f; `vars[0]` es la variable INTERIOR y `limits[i]` puede usar las variables posteriores. */
  | { kind: 'multi-integral'; f: string; vars: string[]; limits: [number | string, number | string][] }
  /** La respuesta (number) es la suma de `term` para var = from…to (`'inf'` = serie). */
  | { kind: 'sum'; term: string; var?: string; from: number; to: number | 'inf' }
  /**
   * La respuesta (expr) satisface la EDO `residual = 0` (con `y`, `y1`, `y2`); con `initial` es una
   * solución particular con esas condiciones; sin `initial` y con `ans.odeGeneral`, la solución general.
   */
  | {
      kind: 'ode';
      residual: string;
      order: 1 | 2;
      indep?: string;
      initial?: { x: number | string; order: 0 | 1; value: number | string }[];
    }
  /** La respuesta (expr) es el polinomio de Taylor de f en `at` con ese grado. */
  | { kind: 'taylor'; f: string; at: number | string; degree: number; var?: string }
  /** La respuesta (equation o expr) es la recta/plano tangente a y = f(x) / z = f(x, y), o a `implicit = 0`, en `at`. */
  | { kind: 'tangent'; f: string; at: Record<string, number | string> }
  | { kind: 'tangent'; implicit: string; at: Record<string, number | string> }
  /** La respuesta (expr) es la derivada de `dep` (por omisión `y`) respecto a `wrt` sobre `relation = 0`, de orden 1 o 2. */
  | { kind: 'implicit'; relation: string; wrt: string; dep?: string; order?: 1 | 2 }
  /** La ecuación (o el punto) satisface la ecuación en esos puntos (rectas, planos, cónicas, cuádricas). */
  | { kind: 'through'; points: Record<string, number | string>[] }
  /** La respuesta (interval) es EXACTAMENTE donde `expr` cumple el signo `is` (opcionalmente dentro de `within`). */
  | { kind: 'sign'; expr: string; is: '>0' | '<0' | '>=0' | '<=0'; var?: string; within?: string }
  /** La respuesta (interval) es el dominio de f. */
  | { kind: 'domain'; f: string; var?: string }
  /** La respuesta (interval o number) es el intervalo de convergencia (o el radio) de la serie con coeficiente `coef` (en n). */
  | { kind: 'power-series'; coef: string; center: number | string; from?: number }
  /** Cada solución (tuple/set/multi) es un punto crítico: ∇f = 0 (o f′ = 0). */
  | { kind: 'critical'; f: string; vars: string[] }
  /** Los puntos o la curva de la respuesta (plot) satisfacen `expr`. */
  | { kind: 'on-curve'; expr: string; vars?: string[] }
) & {
  part?: number;
  /** Componente de una respuesta `tuple` (o elemento en orden por filas de una `matrix`) a la que se aplica. */
  component?: number;
};

export interface Problem {
  /** Enunciado. */
  statement: RichText;
  figure?: Figure;
  answer: AnswerSpec;
  /** Solución paso a paso de ESTE ejercicio (mínimo 2 pasos; el último llega a la respuesta). */
  solution: SolutionStep[];
  /** Pistas graduales (no revelan la respuesta). */
  hints?: RichText[];
  /** Respuesta correcta en LaTeX para mostrar. Si falta, se deriva de `answer`. */
  answerLatex?: string;
  /** Variante generada (una de `TopicContent.variants`). */
  variant: string;
  /** Tiempo razonable de resolución, en segundos, para alguien que ya domina el tema. */
  seconds?: number;
  /** Permite la calculadora integrada. */
  calc?: boolean;
  oracle?: Oracle | Oracle[];
  /**
   * Errores previstos por el autor: si la respuesta del estudiante equivale a `answer` (y es
   * incorrecta), `checkProblem` muestra `message`. `answer` debe calificarse 'incorrect'.
   */
  traps?: { answer: StudentAnswer; message: RichText }[];
}

/* ========================================================================== */
/*  Lecciones                                                                  */
/* ========================================================================== */

export type Modality = 'visual' | 'auditory' | 'reading' | 'kinesthetic';

export interface VisualBlock {
  /** Explicación apoyada en la(s) figura(s): qué mirar y qué significa. Usa colores. */
  text: RichText;
  figures: { figure: Figure; caption: RichText }[];
}

export interface AuditoryBlock {
  /**
   * Guion para escuchar (lo lee el sintetizador de voz). Español hablado, cercano,
   * SIN LaTeX ni símbolos: escribe "equis al cuadrado", "f de x", "raíz cuadrada de dos".
   * Entre 90 y 180 palabras.
   */
  script: string;
  /** Frase o truco para recordar la idea (opcional). */
  mnemonic?: string;
  /** Pregunta para que el estudiante se explique el tema en voz alta. */
  selfTalk: string;
}

export interface ReadingBlock {
  /** Texto formal y estructurado: definición, propiedades, procedimiento numerado, notas. */
  text: RichText;
  /** Términos clave para el glosario. */
  terms?: { term: string; def: RichText }[];
}

export interface KinestheticBlock {
  /** Actividad para "hacer": qué manipular o construir, y qué descubrir. */
  activity: RichText;
  /** Exploración interactiva (muy recomendable cuando el tema tiene gráfica). */
  explore?: ExploreSpec;
}

export interface CommonMistake {
  /** El error típico, tal como lo escribiría un estudiante. */
  wrong: RichText;
  /** La versión correcta. */
  right: RichText;
  /** Por qué ocurre y cómo evitarlo. */
  why: RichText;
}

export interface Lesson {
  /** Idea clave en 2–4 oraciones: qué es y para qué sirve. */
  intro: RichText;
  visual: VisualBlock;
  auditory: AuditoryBlock;
  reading: ReadingBlock;
  kinesthetic: KinestheticBlock;
  /** Fórmulas o reglas esenciales, en LaTeX (alimentan el formulario del estudiante). */
  formulas: string[];
  /** Errores frecuentes (1 a 3). */
  mistakes: CommonMistake[];
  /** Dónde aparece esto fuera del aula (1–2 oraciones). */
  realWorld?: RichText;
}

/* ========================================================================== */
/*  Temas y currículo                                                          */
/* ========================================================================== */

/** Contenido de un tema. Cada archivo de `src/content/<unidad>/<tema>.ts` exporta uno por omisión. */
export interface TopicContent {
  /** `<unidad>/<tema>`; debe coincidir con el currículo y con la ruta del archivo. */
  id: string;
  lesson: Lesson;
  /** Nombres de las variantes que produce `generate` (2 o más). */
  variants: string[];
  /**
   * Genera un ejercicio. Debe ser determinista respecto a `rng` y respetar
   * `opts.variant` si viene dada.
   */
  generate(rng: Rng, opts: GenOpts): Problem;
}

export type CourseId = 'precalculo' | 'diferencial' | 'integral' | 'multivariable';

export interface TopicMeta {
  /** `<unidad>/<tema>`. */
  id: string;
  unit: string;
  slug: string;
  title: string;
  /** Qué sabe hacer el estudiante al dominarlo (alcance exacto del tema). */
  goal: string;
  /** Ids de los temas prerrequisito directos. */
  prereqs: string[];
}

export interface UnitMeta {
  id: string;
  course: CourseId;
  title: string;
  description: string;
  topics: TopicMeta[];
}

export interface CourseMeta {
  id: CourseId;
  title: string;
  description: string;
}

/* ========================================================================== */
/*  Perfil de aprendizaje                                                      */
/* ========================================================================== */

/** Pesos por modalidad; suman 1. */
export type ModalityWeights = Record<Modality, number>;

export interface LearningProfile {
  /** Resultado del cuestionario inicial. */
  declared: ModalityWeights;
  /** Estimación actual: parte de `declared` y se ajusta con los resultados reales. */
  effective: ModalityWeights;
  /** Orden de trabajo preferido. */
  approach: 'theory-first' | 'practice-first' | 'balanced';
  /** 'sequential' = paso a paso; 'global' = primero el panorama. */
  pacing: 'sequential' | 'global';
}
