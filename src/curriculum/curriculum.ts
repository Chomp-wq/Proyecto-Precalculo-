/**
 * MAPA CURRICULAR DE DOMINIO
 * ---------------------------------------------------------------------------
 * Fuente única de verdad sobre qué temas existen, a qué unidad y curso
 * pertenecen y de qué temas dependen (prerrequisitos directos).
 *
 * El grafo de prerrequisitos es la base del motor adaptativo: un tema está
 * "listo para aprender" cuando todos sus prerrequisitos están dominados.
 *
 * Notación de prerrequisitos dentro de `t(...)`:
 *   '^'            → el tema anterior de la misma unidad
 *   'slug'         → un tema de la misma unidad
 *   'unidad/slug'  → un tema de otra unidad
 */
import type { CourseId, CourseMeta, TopicMeta, UnitMeta } from '@/core/types';

type TopicDef = readonly [slug: string, title: string, goal: string, prereqs: readonly string[]];

const t = (slug: string, title: string, goal: string, prereqs: readonly string[] = []): TopicDef =>
  [slug, title, goal, prereqs] as const;

function unit(
  id: string,
  course: CourseId,
  title: string,
  description: string,
  defs: readonly TopicDef[],
): UnitMeta {
  const topics: TopicMeta[] = defs.map(([slug, topicTitle, goal, prereqs], i) => ({
    id: `${id}/${slug}`,
    unit: id,
    slug,
    title: topicTitle,
    goal,
    prereqs: prereqs.map((p) => {
      if (p === '^') {
        if (i === 0) throw new Error(`'^' sin tema anterior en ${id}/${slug}`);
        return `${id}/${defs[i - 1][0]}`;
      }
      return p.includes('/') ? p : `${id}/${p}`;
    }),
  }));
  return { id, course, title, description, topics };
}

export const COURSES: CourseMeta[] = [
  {
    id: 'precalculo',
    title: 'Precálculo',
    description:
      'Álgebra, funciones, trigonometría y geometría analítica: todo lo necesario para llegar al cálculo con bases firmes.',
  },
  {
    id: 'diferencial',
    title: 'Cálculo diferencial',
    description: 'Límites, continuidad, derivadas y sus aplicaciones.',
  },
  {
    id: 'integral',
    title: 'Cálculo integral',
    description:
      'Integrales, técnicas de integración, aplicaciones, ecuaciones diferenciales y series infinitas.',
  },
  {
    id: 'multivariable',
    title: 'Cálculo multivariable',
    description:
      'Funciones de varias variables, derivadas parciales, integrales múltiples y cálculo vectorial.',
  },
];

export const UNITS: UnitMeta[] = [
  /* ====================================================================== */
  /*  PRECÁLCULO                                                             */
  /* ====================================================================== */

  unit('reales', 'precalculo', 'Números reales', 'Los números con los que trabaja todo el cálculo: operaciones, orden, intervalos y valor absoluto.', [
    t('clasificacion', 'Clasificación de los números reales', 'Decidir si un número es natural, entero, racional o irracional, y ubicarlo en los conjuntos a los que pertenece.'),
    t('orden-operaciones', 'Jerarquía de operaciones', 'Evaluar expresiones numéricas con enteros, potencias, paréntesis y signos respetando el orden de las operaciones.'),
    t('fracciones', 'Operaciones con fracciones', 'Sumar, restar, multiplicar y dividir fracciones numéricas y dar el resultado simplificado.', ['orden-operaciones']),
    t('propiedades', 'Propiedades de los números reales', 'Reconocer y aplicar las propiedades conmutativa, asociativa, distributiva, de identidad y de inversos.', ['orden-operaciones']),
    t('recta-intervalos', 'Recta numérica e intervalos', 'Traducir entre desigualdades, notación de intervalos y su gráfica en la recta numérica.', ['clasificacion']),
    t('union-interseccion', 'Unión e intersección de intervalos', 'Calcular la unión y la intersección de dos intervalos y expresarlas en notación de intervalos.', ['^']),
    t('valor-absoluto', 'Valor absoluto y distancia', 'Evaluar expresiones con valor absoluto y calcular la distancia entre dos números de la recta.', ['recta-intervalos', 'orden-operaciones']),
    t('evaluar-expresiones', 'Evaluar expresiones algebraicas', 'Sustituir valores (enteros y fracciones, positivos y negativos) en expresiones con una o varias variables.', ['orden-operaciones', 'fracciones']),
    t('terminos-semejantes', 'Términos semejantes y propiedad distributiva', 'Simplificar expresiones lineales eliminando paréntesis y reduciendo términos semejantes.', ['propiedades', 'evaluar-expresiones']),
  ]),

  unit('exponentes', 'precalculo', 'Exponentes y radicales', 'Leyes de los exponentes, notación científica, raíces y exponentes racionales.', [
    t('leyes-exponentes', 'Leyes de los exponentes', 'Simplificar productos, cocientes y potencias de potencias con exponentes enteros positivos.', ['reales/terminos-semejantes']),
    t('exponentes-cero-negativos', 'Exponente cero y exponentes negativos', 'Simplificar expresiones con exponentes cero y negativos y escribir el resultado solo con exponentes positivos.', ['^']),
    t('notacion-cientifica', 'Notación científica', 'Convertir entre notación decimal y científica, y multiplicar o dividir números en notación científica.', ['^']),
    t('raices', 'Raíces cuadradas y n-ésimas', 'Evaluar raíces exactas de números y reconocer cuándo una raíz no es un número real.', ['leyes-exponentes']),
    t('simplificar-radicales', 'Simplificar radicales', 'Extraer factores de un radical (numéricos y con variables), p. ej. √72 = 6√2.', ['^']),
    t('operaciones-radicales', 'Operaciones con radicales', 'Sumar, restar y multiplicar expresiones con radicales, simplificando el resultado.', ['^']),
    t('exponentes-racionales', 'Exponentes racionales', 'Convertir entre radicales y exponentes fraccionarios, evaluar potencias como 8^(2/3) y simplificar con las leyes de los exponentes.', ['raices', 'exponentes-cero-negativos']),
    t('racionalizar', 'Racionalizar denominadores', 'Eliminar radicales del denominador con un monomio o con el conjugado de un binomio.', ['operaciones-radicales', 'polinomios/productos-notables']),
  ]),

  unit('polinomios', 'precalculo', 'Polinomios y factorización', 'Operar con polinomios y factorizarlos: la herramienta algebraica más usada en todo el cálculo.', [
    t('suma-resta', 'Suma y resta de polinomios', 'Identificar grado y coeficiente principal, y sumar o restar polinomios.', ['reales/terminos-semejantes', 'exponentes/leyes-exponentes']),
    t('multiplicacion', 'Multiplicación de polinomios', 'Multiplicar monomios, binomios y polinomios y escribir el resultado desarrollado.', ['^']),
    t('productos-notables', 'Productos notables', 'Desarrollar binomios al cuadrado, binomios conjugados y binomios al cubo usando las fórmulas.', ['^']),
    t('factor-comun', 'Factor común y agrupación', 'Factorizar extrayendo el máximo factor común y por agrupación de términos.', ['multiplicacion']),
    t('trinomios-simples', 'Factorizar trinomios x² + bx + c', 'Factorizar trinomios con coeficiente principal 1.', ['^']),
    t('trinomios-generales', 'Factorizar trinomios ax² + bx + c', 'Factorizar trinomios con coeficiente principal distinto de 1.', ['^']),
    t('diferencia-cuadrados', 'Diferencia de cuadrados y trinomio cuadrado perfecto', 'Reconocer y factorizar diferencias de cuadrados y trinomios cuadrados perfectos.', ['productos-notables', 'factor-comun']),
    t('cubos', 'Suma y diferencia de cubos', 'Factorizar a³ + b³ y a³ − b³.', ['^']),
    t('factorizacion-completa', 'Factorización completa', 'Elegir y combinar métodos para factorizar un polinomio por completo.', ['trinomios-generales', 'diferencia-cuadrados']),
  ]),

  unit('racionales-alg', 'precalculo', 'Expresiones racionales', 'Fracciones algebraicas: simplificarlas y operarlas.', [
    t('dominio-simplificar', 'Simplificar expresiones racionales', 'Hallar los valores excluidos y simplificar una expresión racional cancelando factores comunes.', ['polinomios/factorizacion-completa', 'reales/fracciones']),
    t('multiplicar-dividir', 'Multiplicar y dividir expresiones racionales', 'Multiplicar y dividir fracciones algebraicas, simplificando el resultado.', ['^']),
    t('sumar-restar', 'Sumar y restar expresiones racionales', 'Sumar y restar fracciones algebraicas usando el mínimo común denominador.', ['^']),
    t('fracciones-compuestas', 'Fracciones compuestas', 'Simplificar fracciones cuyo numerador o denominador contienen fracciones.', ['^']),
  ]),

  unit('ecuaciones', 'precalculo', 'Ecuaciones', 'Resolver ecuaciones lineales, cuadráticas, racionales, con radicales y con valor absoluto, y usarlas para modelar.', [
    t('lineales', 'Ecuaciones lineales', 'Resolver ecuaciones lineales con paréntesis y coeficientes fraccionarios.', ['reales/terminos-semejantes', 'reales/fracciones']),
    t('despejar-formulas', 'Despejar una variable', 'Despejar la variable indicada en una fórmula con varias literales.', ['^']),
    t('problemas-lineales', 'Modelar con ecuaciones lineales', 'Plantear y resolver problemas verbales (números, mezclas, distancia-tiempo, interés) con una ecuación lineal.', ['lineales']),
    t('cuadraticas-factorizacion', 'Ecuaciones cuadráticas por factorización', 'Resolver ecuaciones cuadráticas factorizando y usando la propiedad del producto cero.', ['lineales', 'polinomios/trinomios-generales']),
    t('raiz-cuadrada-completar', 'Raíz cuadrada y completar el cuadrado', 'Resolver ecuaciones cuadráticas con la propiedad de la raíz cuadrada y completando el cuadrado.', ['^', 'exponentes/simplificar-radicales']),
    t('formula-general', 'Fórmula general y discriminante', 'Resolver con la fórmula general y usar el discriminante para saber cuántas soluciones reales hay.', ['^']),
    t('problemas-cuadraticos', 'Modelar con ecuaciones cuadráticas', 'Plantear y resolver problemas verbales (áreas, movimiento vertical, números) con una ecuación cuadrática.', ['^', 'problemas-lineales']),
    t('racionales', 'Ecuaciones racionales', 'Resolver ecuaciones con fracciones algebraicas y descartar soluciones extrañas.', ['cuadraticas-factorizacion', 'racionales-alg/sumar-restar']),
    t('radicales', 'Ecuaciones con radicales', 'Resolver ecuaciones con raíces cuadradas o cúbicas y verificar soluciones extrañas.', ['formula-general', 'exponentes/exponentes-racionales']),
    t('tipo-cuadratico', 'Ecuaciones polinomiales y de tipo cuadrático', 'Resolver ecuaciones polinomiales por factorización y ecuaciones reducibles a cuadráticas con un cambio de variable.', ['formula-general', 'polinomios/factorizacion-completa']),
    t('valor-absoluto', 'Ecuaciones con valor absoluto', 'Resolver ecuaciones de la forma |ax + b| = c y |ax + b| = |cx + d|.', ['lineales', 'reales/valor-absoluto']),
    t('variacion', 'Variación directa, inversa y conjunta', 'Escribir el modelo de variación, hallar la constante de proporcionalidad y calcular valores.', ['despejar-formulas']),
  ]),

  unit('desigualdades', 'precalculo', 'Desigualdades', 'Resolver desigualdades y expresar el conjunto solución en notación de intervalos.', [
    t('lineales', 'Desigualdades lineales y compuestas', 'Resolver desigualdades lineales y dobles, y escribir la solución como intervalo.', ['ecuaciones/lineales', 'reales/union-interseccion']),
    t('valor-absoluto', 'Desigualdades con valor absoluto', 'Resolver desigualdades de la forma |ax + b| < c y |ax + b| > c.', ['^', 'ecuaciones/valor-absoluto']),
    t('cuadraticas', 'Desigualdades cuadráticas y polinomiales', 'Resolver desigualdades polinomiales con puntos críticos y tabla de signos.', ['lineales', 'ecuaciones/cuadraticas-factorizacion']),
    t('racionales', 'Desigualdades racionales', 'Resolver desigualdades con cocientes usando una tabla de signos.', ['^', 'racionales-alg/dominio-simplificar']),
  ]),

  unit('plano', 'precalculo', 'Plano cartesiano y rectas', 'Puntos, distancias, rectas y circunferencias en el plano coordenado.', [
    t('puntos-distancia', 'Distancia y punto medio', 'Ubicar puntos en el plano y calcular la distancia y el punto medio entre dos puntos.', ['exponentes/simplificar-radicales']),
    t('graficas-ecuaciones', 'Gráficas de ecuaciones: intersecciones y simetría', 'Hallar las intersecciones con los ejes y determinar la simetría de la gráfica de una ecuación.', ['^', 'ecuaciones/cuadraticas-factorizacion']),
    t('pendiente', 'Pendiente de una recta', 'Calcular e interpretar la pendiente a partir de dos puntos o de la gráfica.', ['puntos-distancia', 'reales/fracciones']),
    t('ecuacion-recta', 'Ecuaciones de la recta', 'Escribir la ecuación de una recta en forma punto-pendiente, pendiente-intersección y general.', ['^', 'ecuaciones/despejar-formulas']),
    t('graficar-rectas', 'Graficar rectas', 'Trazar una recta a partir de su ecuación usando la pendiente y la intersección, o dos puntos.', ['^']),
    t('paralelas-perpendiculares', 'Rectas paralelas y perpendiculares', 'Decidir si dos rectas son paralelas o perpendiculares y hallar la ecuación de la paralela o perpendicular por un punto.', ['ecuacion-recta']),
    t('modelos-lineales', 'Modelos lineales', 'Construir e interpretar un modelo lineal: pendiente como razón de cambio e intersección como valor inicial.', ['ecuacion-recta', 'ecuaciones/problemas-lineales']),
    t('circunferencia', 'Ecuación de la circunferencia', 'Escribir la ecuación de una circunferencia y hallar centro y radio completando cuadrados.', ['puntos-distancia', 'ecuaciones/raiz-cuadrada-completar']),
  ]),

  unit('funciones', 'precalculo', 'Funciones', 'El concepto central del cálculo: qué es una función, cómo se evalúa, su dominio y su gráfica.', [
    t('concepto', 'Concepto de función', 'Decidir si una relación (tabla, diagrama, ecuación o gráfica) es una función, usando la definición y la prueba de la recta vertical.', ['plano/graficas-ecuaciones']),
    t('evaluar', 'Notación y evaluación de funciones', 'Evaluar f en números y en expresiones como f(a + h) o f(2x), y simplificar.', ['^', 'reales/evaluar-expresiones', 'polinomios/productos-notables']),
    t('por-partes', 'Funciones definidas por partes', 'Evaluar funciones definidas por partes e identificar su gráfica.', ['^', 'desigualdades/lineales']),
    t('dominio', 'Dominio de una función', 'Hallar algebraicamente el dominio de funciones con cocientes y raíces, en notación de intervalos.', ['evaluar', 'desigualdades/cuadraticas', 'racionales-alg/dominio-simplificar']),
    t('graficas-basicas', 'Gráficas de funciones básicas', 'Reconocer y bosquejar las gráficas de las funciones lineal, cuadrática, cúbica, raíz cuadrada, valor absoluto y recíproca.', ['concepto', 'plano/graficar-rectas']),
    t('leer-graficas', 'Leer la gráfica de una función', 'Obtener valores, dominio, rango e intersecciones a partir de la gráfica.', ['^', 'reales/recta-intervalos']),
    t('crecimiento-extremos', 'Crecimiento, decrecimiento y extremos locales', 'Identificar en una gráfica los intervalos donde la función crece o decrece y sus máximos y mínimos locales.', ['^']),
    t('tasa-cambio-promedio', 'Tasa de cambio promedio', 'Calcular la tasa de cambio promedio de una función en un intervalo e interpretarla como pendiente de la secante.', ['evaluar', 'plano/pendiente']),
    t('cociente-diferencias', 'Cociente de diferencias', 'Calcular y simplificar (f(x + h) − f(x)) / h para funciones polinomiales, racionales y con raíz.', ['^', 'racionales-alg/fracciones-compuestas']),
    t('modelado', 'Modelar con funciones', 'Expresar una cantidad (área, volumen, costo, distancia) como función de una sola variable.', ['evaluar', 'ecuaciones/problemas-cuadraticos']),
  ]),

  unit('transformaciones', 'precalculo', 'Transformaciones, composición e inversas', 'Construir funciones nuevas a partir de otras: mover, estirar, combinar, componer e invertir.', [
    t('desplazamientos', 'Desplazamientos verticales y horizontales', 'Relacionar y = f(x − h) + k con el desplazamiento de la gráfica de f.', ['funciones/graficas-basicas', 'funciones/evaluar']),
    t('reflexiones-estiramientos', 'Reflexiones y estiramientos', 'Aplicar reflexiones, estiramientos y compresiones verticales y horizontales.', ['^']),
    t('combinadas', 'Transformaciones combinadas', 'Describir y aplicar en el orden correcto una secuencia de transformaciones, y escribir la ecuación de la gráfica transformada.', ['^']),
    t('pares-impares', 'Funciones pares e impares', 'Determinar algebraicamente y por simetría si una función es par, impar o ninguna.', ['funciones/evaluar', 'plano/graficas-ecuaciones']),
    t('algebra-funciones', 'Operaciones con funciones', 'Hallar f + g, f − g, fg y f/g junto con sus dominios.', ['funciones/dominio']),
    t('composicion', 'Composición de funciones', 'Evaluar y obtener la fórmula de f∘g y g∘f, y hallar su dominio.', ['^']),
    t('descomposicion', 'Descomponer una función compuesta', 'Expresar una función dada como composición de dos o tres funciones más simples.', ['^']),
    t('uno-a-uno', 'Funciones uno a uno', 'Decidir si una función es uno a uno con la definición y con la prueba de la recta horizontal.', ['funciones/leer-graficas']),
    t('inversa', 'Función inversa', 'Hallar la inversa de una función uno a uno y verificarla con la composición.', ['^', 'composicion', 'ecuaciones/despejar-formulas']),
    t('grafica-inversa', 'Gráfica, dominio y rango de la inversa', 'Relacionar la gráfica, el dominio y el rango de f con los de su inversa.', ['^']),
  ]),

  unit('polinomiales', 'precalculo', 'Funciones cuadráticas y polinomiales', 'Parábolas, gráficas de polinomios, división y búsqueda de ceros.', [
    t('forma-vertice', 'Forma estándar de una función cuadrática', 'Escribir f(x) = ax² + bx + c en la forma a(x − h)² + k completando el cuadrado.', ['transformaciones/combinadas', 'ecuaciones/raiz-cuadrada-completar']),
    t('vertice-extremo', 'Vértice y valor máximo o mínimo', 'Hallar el vértice, el eje de simetría y el valor máximo o mínimo de una función cuadrática.', ['^']),
    t('graficar-parabolas', 'Graficar parábolas', 'Trazar la gráfica de una función cuadrática con su vértice e intersecciones.', ['^', 'ecuaciones/formula-general']),
    t('optimizacion-cuadratica', 'Máximos y mínimos con cuadráticas', 'Resolver problemas de optimización (ingreso, área, altura) modelados por una función cuadrática.', ['vertice-extremo', 'funciones/modelado']),
    t('comportamiento-extremo', 'Comportamiento en los extremos', 'Determinar el comportamiento de un polinomio cuando x → ±∞ a partir de su grado y coeficiente principal.', ['funciones/graficas-basicas', 'polinomios/suma-resta']),
    t('ceros-multiplicidad', 'Ceros, multiplicidad y gráfica', 'Hallar los ceros de un polinomio factorizado, su multiplicidad y usarla para bosquejar la gráfica.', ['^', 'polinomios/factorizacion-completa']),
    t('division-larga', 'División larga de polinomios', 'Dividir polinomios y expresar el resultado como cociente y residuo.', ['polinomios/multiplicacion']),
    t('division-sintetica', 'División sintética, residuo y factor', 'Dividir entre x − c con división sintética y aplicar los teoremas del residuo y del factor.', ['^', 'funciones/evaluar']),
    t('ceros-racionales', 'Ceros racionales de un polinomio', 'Usar el teorema de los ceros racionales para hallar todos los ceros reales y factorizar.', ['^', 'ceros-multiplicidad']),
    t('descartes-cotas', 'Regla de los signos de Descartes y cotas', 'Acotar el número de ceros positivos y negativos y verificar cotas superior e inferior de los ceros reales.', ['^']),
  ]),

  unit('complejos', 'precalculo', 'Números complejos', 'La unidad imaginaria, operaciones con complejos y ceros complejos de polinomios.', [
    t('unidad-imaginaria', 'Unidad imaginaria', 'Escribir raíces de números negativos con i y simplificar potencias de i.', ['exponentes/simplificar-radicales']),
    t('suma-producto', 'Suma, resta y multiplicación de complejos', 'Operar números complejos y dar el resultado en la forma a + bi.', ['^', 'polinomios/multiplicacion']),
    t('conjugado-division', 'Conjugado, módulo y división', 'Dividir números complejos con el conjugado y calcular el módulo.', ['^', 'exponentes/racionalizar']),
    t('soluciones-complejas', 'Ecuaciones cuadráticas con soluciones complejas', 'Resolver ecuaciones cuadráticas con discriminante negativo.', ['^', 'ecuaciones/formula-general']),
    t('ceros-complejos', 'Ceros complejos y teorema fundamental del álgebra', 'Hallar todos los ceros (reales y complejos) de un polinomio y factorizarlo por completo.', ['^', 'polinomiales/ceros-racionales']),
    t('conjugados-polinomio', 'Polinomios con ceros dados', 'Construir un polinomio con coeficientes reales a partir de sus ceros, usando el teorema de los ceros conjugados.', ['^']),
  ]),

  unit('funciones-racionales', 'precalculo', 'Funciones racionales', 'Asíntotas, huecos y gráficas de cocientes de polinomios.', [
    t('dominio-interceptos', 'Dominio, intersecciones y huecos', 'Hallar el dominio, las intersecciones con los ejes y los huecos de una función racional.', ['funciones/dominio', 'polinomios/factorizacion-completa']),
    t('asintotas-verticales', 'Asíntotas verticales', 'Hallar las asíntotas verticales y describir el comportamiento de la función a cada lado.', ['^']),
    t('asintotas-horizontales', 'Asíntotas horizontales', 'Determinar la asíntota horizontal comparando los grados del numerador y el denominador.', ['dominio-interceptos', 'polinomiales/comportamiento-extremo']),
    t('asintotas-oblicuas', 'Asíntotas oblicuas', 'Hallar la asíntota oblicua mediante división de polinomios.', ['^', 'polinomiales/division-larga']),
    t('graficar', 'Analizar y graficar funciones racionales', 'Reunir intersecciones, asíntotas y signos para identificar la gráfica de una función racional.', ['asintotas-verticales', 'asintotas-horizontales']),
    t('aplicaciones', 'Aplicaciones de las funciones racionales', 'Resolver problemas de costo promedio, concentración y trabajo conjunto con funciones racionales.', ['^', 'ecuaciones/racionales']),
  ]),

  unit('exponenciales', 'precalculo', 'Funciones exponenciales y logarítmicas', 'Crecimiento y decaimiento, el número e, logaritmos y sus ecuaciones.', [
    t('funcion-exponencial', 'Funciones exponenciales', 'Evaluar y reconocer gráficas de f(x) = a·bˣ, distinguiendo crecimiento de decaimiento y sus transformaciones.', ['exponentes/exponentes-racionales', 'transformaciones/combinadas']),
    t('numero-e', 'El número e e interés compuesto', 'Usar las fórmulas de interés compuesto n veces al año y de capitalización continua.', ['^']),
    t('logaritmo-definicion', 'Definición de logaritmo', 'Convertir entre forma exponencial y logarítmica y evaluar logaritmos exactos.', ['funcion-exponencial', 'transformaciones/inversa']),
    t('funcion-logaritmica', 'Funciones logarítmicas', 'Hallar el dominio y la asíntota de funciones logarítmicas y reconocer sus gráficas; logaritmo común y natural.', ['^', 'funciones/dominio']),
    t('leyes-logaritmos', 'Leyes de los logaritmos', 'Desarrollar y combinar expresiones logarítmicas con las leyes del producto, cociente y potencia.', ['logaritmo-definicion', 'exponentes/leyes-exponentes']),
    t('cambio-base', 'Fórmula de cambio de base', 'Evaluar logaritmos de cualquier base con la fórmula de cambio de base.', ['^']),
    t('ecuaciones-exponenciales', 'Ecuaciones exponenciales', 'Resolver ecuaciones exponenciales igualando bases, tomando logaritmos o por tipo cuadrático.', ['leyes-logaritmos', 'ecuaciones/tipo-cuadratico']),
    t('ecuaciones-logaritmicas', 'Ecuaciones logarítmicas', 'Resolver ecuaciones logarítmicas y descartar soluciones fuera del dominio.', ['leyes-logaritmos', 'ecuaciones/cuadraticas-factorizacion']),
    t('crecimiento-decaimiento', 'Modelos de crecimiento y decaimiento', 'Resolver problemas de población, vida media y ley de enfriamiento de Newton.', ['ecuaciones-exponenciales', 'numero-e']),
    t('escalas-logaritmicas', 'Escalas logarítmicas', 'Aplicar las escalas de pH, Richter y decibeles.', ['ecuaciones-logaritmicas']),
  ]),

  unit('trig-triangulos', 'precalculo', 'Trigonometría del triángulo', 'Ángulos, razones trigonométricas y resolución de triángulos.', [
    t('angulos-medidas', 'Medida de ángulos: grados y radianes', 'Convertir entre grados y radianes y hallar ángulos coterminales.', ['reales/fracciones']),
    t('arco-sector', 'Longitud de arco y área de sector', 'Calcular longitud de arco, área de un sector circular y rapidez lineal y angular.', ['^', 'ecuaciones/despejar-formulas']),
    t('razones-trigonometricas', 'Razones trigonométricas en el triángulo rectángulo', 'Calcular las seis razones trigonométricas de un ángulo agudo a partir de los lados.', ['angulos-medidas', 'exponentes/simplificar-radicales']),
    t('triangulos-especiales', 'Triángulos especiales: 30°, 45° y 60°', 'Obtener los valores exactos de las razones trigonométricas de 30°, 45° y 60°.', ['^', 'exponentes/racionalizar']),
    t('resolver-rectangulos', 'Resolver triángulos rectángulos', 'Hallar lados y ángulos de un triángulo rectángulo y resolver problemas de elevación y depresión.', ['razones-trigonometricas']),
    t('angulos-cualquier', 'Funciones trigonométricas de cualquier ángulo', 'Evaluar funciones trigonométricas usando el ángulo de referencia y el signo por cuadrante.', ['triangulos-especiales', 'plano/puntos-distancia']),
    t('ley-senos', 'Ley de senos', 'Resolver triángulos oblicuángulos con la ley de senos, incluido el caso ambiguo.', ['resolver-rectangulos', 'angulos-cualquier']),
    t('ley-cosenos', 'Ley de cosenos', 'Resolver triángulos con la ley de cosenos (LAL y LLL).', ['^']),
    t('area-triangulo', 'Área de un triángulo', 'Calcular el área con ½·ab·sen C y con la fórmula de Herón.', ['^']),
  ]),

  unit('trig-funciones', 'precalculo', 'Funciones trigonométricas', 'El círculo unitario, las gráficas trigonométricas y las funciones inversas.', [
    t('circulo-unitario', 'El círculo unitario', 'Hallar el punto terminal de un número real t y su número de referencia.', ['trig-triangulos/angulos-cualquier', 'plano/circunferencia']),
    t('valores-exactos', 'Valores exactos en el círculo unitario', 'Evaluar las seis funciones trigonométricas en múltiplos de π/6 y π/4.', ['^']),
    t('identidades-basicas', 'Identidades fundamentales', 'Usar las identidades recíprocas, de cociente y pitagóricas para hallar todas las funciones a partir de una.', ['^']),
    t('grafica-seno-coseno', 'Gráficas de seno y coseno: amplitud y periodo', 'Determinar amplitud y periodo de y = a·sen(bx) y y = a·cos(bx) y reconocer su gráfica.', ['valores-exactos', 'transformaciones/reflexiones-estiramientos']),
    t('desfase', 'Desfase y desplazamiento vertical', 'Analizar y = a·sen(b(x − c)) + d: amplitud, periodo, desfase y línea media; escribir la ecuación de una gráfica.', ['^', 'transformaciones/combinadas']),
    t('grafica-tangente', 'Gráficas de tangente, cotangente, secante y cosecante', 'Determinar periodo y asíntotas de las otras cuatro funciones trigonométricas y reconocer sus gráficas.', ['grafica-seno-coseno', 'funciones-racionales/asintotas-verticales']),
    t('inversas', 'Funciones trigonométricas inversas', 'Evaluar arcsen, arccos y arctan en valores exactos respetando sus rangos.', ['valores-exactos', 'transformaciones/inversa']),
    t('composicion-inversas', 'Composición con funciones inversas', 'Evaluar y simplificar expresiones como sen(arccos x) o arcsen(sen θ).', ['^', 'trig-triangulos/razones-trigonometricas']),
    t('movimiento-armonico', 'Movimiento armónico simple', 'Modelar fenómenos periódicos con funciones senoidales: amplitud, periodo y frecuencia.', ['desfase']),
  ]),

  unit('trig-analitica', 'precalculo', 'Trigonometría analítica', 'Identidades, fórmulas de suma y de ángulo doble, y ecuaciones trigonométricas.', [
    t('simplificar', 'Simplificar expresiones trigonométricas', 'Simplificar expresiones usando las identidades fundamentales y álgebra de fracciones.', ['trig-funciones/identidades-basicas', 'racionales-alg/sumar-restar']),
    t('verificar-identidades', 'Demostrar identidades', 'Elegir y ordenar los pasos que transforman un lado de una identidad en el otro.', ['^']),
    t('suma-resta', 'Fórmulas de suma y resta', 'Usar las fórmulas de suma y resta para hallar valores exactos y simplificar.', ['simplificar', 'trig-funciones/valores-exactos']),
    t('angulo-doble', 'Fórmulas de ángulo doble', 'Aplicar las fórmulas de ángulo doble para evaluar y reescribir expresiones.', ['^']),
    t('angulo-mitad', 'Ángulo mitad y reducción de potencias', 'Aplicar las fórmulas de ángulo mitad y de reducción de potencias.', ['^']),
    t('producto-suma', 'Fórmulas de producto a suma y suma a producto', 'Convertir productos en sumas y sumas en productos de senos y cosenos.', ['suma-resta']),
    t('ecuaciones-basicas', 'Ecuaciones trigonométricas básicas', 'Resolver ecuaciones lineales en una función trigonométrica en el intervalo [0, 2π).', ['trig-funciones/valores-exactos', 'trig-funciones/inversas', 'ecuaciones/lineales']),
    t('ecuaciones-factorizacion', 'Ecuaciones trigonométricas por factorización', 'Resolver ecuaciones trigonométricas factorizando o de tipo cuadrático.', ['^', 'ecuaciones/tipo-cuadratico']),
    t('ecuaciones-identidades', 'Ecuaciones con identidades y ángulos múltiples', 'Resolver ecuaciones que requieren identidades o tienen argumento múltiple como sen 2x.', ['^', 'angulo-doble']),
  ]),

  unit('sistemas', 'precalculo', 'Sistemas de ecuaciones y desigualdades', 'Sistemas lineales y no lineales, regiones factibles y fracciones parciales.', [
    t('sustitucion-eliminacion', 'Sistemas lineales 2×2', 'Resolver sistemas de dos ecuaciones lineales por sustitución y por eliminación.', ['ecuaciones/lineales', 'plano/ecuacion-recta']),
    t('clasificar-sistemas', 'Número de soluciones de un sistema', 'Clasificar un sistema como consistente, inconsistente o dependiente e interpretarlo geométricamente.', ['^', 'plano/paralelas-perpendiculares']),
    t('problemas-sistemas', 'Modelar con sistemas lineales', 'Plantear y resolver problemas verbales con dos incógnitas.', ['sustitucion-eliminacion', 'ecuaciones/problemas-lineales']),
    t('sistemas-3x3', 'Sistemas lineales con tres variables', 'Resolver sistemas de tres ecuaciones con tres incógnitas por eliminación.', ['sustitucion-eliminacion']),
    t('no-lineales', 'Sistemas no lineales', 'Resolver sistemas con ecuaciones cuadráticas por sustitución o eliminación.', ['sustitucion-eliminacion', 'ecuaciones/formula-general']),
    t('desigualdades-dos-variables', 'Desigualdades con dos variables', 'Identificar la región solución de una desigualdad o de un sistema de desigualdades lineales.', ['plano/graficar-rectas', 'desigualdades/lineales']),
    t('programacion-lineal', 'Programación lineal', 'Maximizar o minimizar una función objetivo evaluándola en los vértices de la región factible.', ['^', 'sustitucion-eliminacion']),
    t('fracciones-parciales', 'Fracciones parciales', 'Descomponer una expresión racional en fracciones parciales (factores lineales y cuadráticos).', ['sistemas-3x3', 'racionales-alg/sumar-restar', 'polinomiales/division-larga']),
  ]),

  unit('matrices', 'precalculo', 'Matrices y determinantes', 'Resolver sistemas con matrices, operar matrices y calcular determinantes.', [
    t('matriz-aumentada', 'Matriz aumentada y operaciones de fila', 'Representar un sistema con su matriz aumentada y aplicar operaciones elementales de fila.', ['sistemas/sistemas-3x3']),
    t('gauss-jordan', 'Eliminación de Gauss-Jordan', 'Resolver sistemas llevando la matriz a forma escalonada reducida, incluidos los casos sin solución o con infinitas.', ['^', 'sistemas/clasificar-sistemas']),
    t('operaciones', 'Suma y producto por escalar', 'Sumar y restar matrices y multiplicarlas por un escalar.', ['matriz-aumentada']),
    t('producto', 'Multiplicación de matrices', 'Decidir si un producto está definido y calcularlo.', ['^']),
    t('determinantes', 'Determinantes', 'Calcular determinantes 2×2 y 3×3 por cofactores.', ['operaciones']),
    t('inversa', 'Inversa de una matriz', 'Hallar la inversa de una matriz 2×2 y 3×3 y resolver ecuaciones matriciales AX = B.', ['producto', 'gauss-jordan', 'determinantes']),
    t('cramer', 'Regla de Cramer', 'Resolver sistemas con la regla de Cramer y calcular áreas de triángulos con determinantes.', ['determinantes', 'sistemas/sustitucion-eliminacion']),
  ]),

  unit('polares-parametricas', 'precalculo', 'Coordenadas polares y ecuaciones paramétricas', 'Otra forma de ubicar puntos y describir curvas; forma polar de los números complejos.', [
    t('coordenadas-polares', 'Coordenadas polares', 'Ubicar puntos en coordenadas polares y convertir entre polares y rectangulares.', ['trig-funciones/valores-exactos', 'plano/puntos-distancia']),
    t('ecuaciones-polares', 'Convertir ecuaciones polares y rectangulares', 'Reescribir una ecuación de una forma a la otra.', ['^', 'trig-analitica/simplificar']),
    t('graficas-polares', 'Gráficas polares', 'Reconocer círculos, cardioides, caracoles (limaçon), rosas y lemniscatas a partir de su ecuación.', ['^', 'trig-funciones/grafica-seno-coseno']),
    t('forma-polar-complejos', 'Forma polar de un número complejo', 'Escribir un complejo en forma polar y multiplicar o dividir en esa forma.', ['coordenadas-polares', 'complejos/conjugado-division']),
    t('de-moivre', 'Teorema de De Moivre y raíces', 'Calcular potencias y raíces n-ésimas de números complejos.', ['^']),
    t('parametricas', 'Ecuaciones paramétricas', 'Trazar la curva de unas ecuaciones paramétricas y eliminar el parámetro.', ['trig-funciones/identidades-basicas', 'funciones/graficas-basicas']),
    t('parametrizar', 'Parametrizar curvas', 'Escribir ecuaciones paramétricas de rectas, circunferencias, elipses y del movimiento de un proyectil.', ['^', 'plano/ecuacion-recta']),
  ]),

  unit('vectores', 'precalculo', 'Vectores', 'Vectores en el plano y en el espacio, producto punto y cruz, rectas y planos.', [
    t('vectores-2d', 'Vectores en el plano', 'Hallar componentes y magnitud, y sumar, restar y multiplicar vectores por escalares.', ['plano/puntos-distancia']),
    t('direccion-unitarios', 'Dirección y vectores unitarios', 'Hallar el ángulo de dirección, vectores unitarios y componentes a partir de magnitud y dirección.', ['^', 'trig-triangulos/angulos-cualquier']),
    t('aplicaciones-2d', 'Aplicaciones: velocidad y fuerza', 'Resolver problemas de velocidad resultante y equilibrio de fuerzas con vectores.', ['^']),
    t('producto-punto', 'Producto punto', 'Calcular el producto punto, el ángulo entre dos vectores y decidir si son ortogonales.', ['vectores-2d', 'trig-funciones/inversas']),
    t('proyecciones', 'Proyecciones y trabajo', 'Calcular la componente y la proyección de un vector sobre otro, y el trabajo de una fuerza.', ['^']),
    t('espacio-3d', 'Coordenadas en tres dimensiones', 'Ubicar puntos en el espacio, calcular distancias y escribir ecuaciones de esferas.', ['plano/circunferencia']),
    t('vectores-3d', 'Vectores en el espacio', 'Operar vectores en tres dimensiones: magnitud, producto punto y ángulos.', ['^', 'producto-punto']),
    t('producto-cruz', 'Producto cruz', 'Calcular el producto cruz y usarlo para hallar áreas de paralelogramos y volúmenes de paralelepípedos.', ['^', 'matrices/determinantes']),
    t('rectas-espacio', 'Rectas en el espacio', 'Escribir ecuaciones paramétricas y simétricas de una recta en el espacio.', ['vectores-3d', 'polares-parametricas/parametrizar']),
    t('planos', 'Planos en el espacio', 'Escribir la ecuación de un plano a partir de un punto y un vector normal, o de tres puntos.', ['producto-cruz', 'rectas-espacio']),
  ]),

  unit('conicas', 'precalculo', 'Secciones cónicas', 'Parábolas, elipses e hipérbolas: ecuaciones, elementos y gráficas.', [
    t('parabolas', 'Parábolas', 'Hallar foco, directriz y vértice de una parábola con vértice en el origen, y escribir su ecuación.', ['plano/graficas-ecuaciones']),
    t('elipses', 'Elipses', 'Hallar vértices, focos y excentricidad de una elipse centrada en el origen, y escribir su ecuación.', ['plano/circunferencia']),
    t('hiperbolas', 'Hipérbolas', 'Hallar vértices, focos y asíntotas de una hipérbola centrada en el origen, y escribir su ecuación.', ['^']),
    t('conicas-desplazadas', 'Cónicas desplazadas', 'Completar cuadrados para llevar una cónica a su forma estándar y hallar su centro o vértice.', ['parabolas', 'hiperbolas', 'transformaciones/desplazamientos']),
    t('clasificar-conicas', 'Identificar cónicas', 'Clasificar una cónica a partir de su ecuación general, con y sin término xy (discriminante).', ['^']),
    t('rotacion-ejes', 'Rotación de ejes', 'Hallar el ángulo de rotación que elimina el término xy y aplicar las fórmulas de rotación.', ['^', 'trig-analitica/angulo-doble']),
    t('conicas-polares', 'Ecuaciones polares de las cónicas', 'Identificar la cónica, su excentricidad y su directriz a partir de la ecuación polar.', ['clasificar-conicas', 'polares-parametricas/graficas-polares']),
  ]),

  unit('sucesiones', 'precalculo', 'Sucesiones y series', 'Sucesiones aritméticas y geométricas, notación sigma, inducción y teorema del binomio.', [
    t('sucesiones', 'Sucesiones', 'Calcular términos de una sucesión dada por fórmula explícita o recursiva y hallar el término general de un patrón.', ['funciones/evaluar']),
    t('notacion-sigma', 'Sumas parciales y notación sigma', 'Desarrollar, evaluar y escribir sumas con notación sigma.', ['^']),
    t('aritmeticas', 'Sucesiones aritméticas', 'Hallar la diferencia común, el término n-ésimo y el número de términos.', ['sucesiones', 'ecuaciones/lineales']),
    t('series-aritmeticas', 'Sumas aritméticas', 'Calcular la suma de los primeros n términos de una sucesión aritmética.', ['^', 'notacion-sigma']),
    t('geometricas', 'Sucesiones geométricas', 'Hallar la razón común y el término n-ésimo de una sucesión geométrica.', ['sucesiones', 'exponenciales/funcion-exponencial']),
    t('series-geometricas', 'Sumas geométricas finitas e infinitas', 'Calcular sumas geométricas finitas y la suma de una serie geométrica infinita convergente.', ['^', 'notacion-sigma']),
    t('finanzas', 'Matemáticas financieras', 'Calcular el valor futuro y presente de una anualidad y pagos de préstamos.', ['^', 'exponenciales/numero-e']),
    t('induccion', 'Inducción matemática', 'Identificar y ordenar los pasos de una demostración por inducción.', ['notacion-sigma']),
    t('binomio', 'Teorema del binomio', 'Desarrollar (a + b)ⁿ con el triángulo de Pascal y coeficientes binomiales, y hallar un término específico.', ['notacion-sigma', 'polinomios/productos-notables']),
  ]),

  unit('conteo-probabilidad', 'precalculo', 'Conteo y probabilidad', 'Técnicas de conteo y probabilidad básica.', [
    t('principio-conteo', 'Principio fundamental de conteo', 'Contar resultados posibles con el principio de multiplicación.', ['reales/orden-operaciones']),
    t('permutaciones', 'Permutaciones', 'Contar ordenaciones, incluidas permutaciones con elementos repetidos.', ['^']),
    t('combinaciones', 'Combinaciones', 'Contar selecciones sin importar el orden y distinguir entre permutación y combinación.', ['^']),
    t('probabilidad', 'Probabilidad de un evento', 'Calcular probabilidades con resultados igualmente probables y con el complemento.', ['^', 'reales/fracciones']),
    t('union-interseccion', 'Unión, intersección e independencia', 'Calcular la probabilidad de la unión de eventos, de eventos independientes y la probabilidad condicional.', ['^']),
    t('binomial', 'Probabilidad binomial', 'Calcular la probabilidad de exactamente k éxitos en n ensayos independientes.', ['^', 'sucesiones/binomio']),
    t('valor-esperado', 'Valor esperado', 'Calcular el valor esperado de un juego o experimento.', ['probabilidad']),
  ]),

  /* ====================================================================== */
  /*  CÁLCULO DIFERENCIAL                                                    */
  /* ====================================================================== */

  unit('limites', 'diferencial', 'Límites', 'La idea que da origen al cálculo: a qué valor se acerca una función.', [
    t('idea-limite', 'La idea de límite', 'Estimar un límite con una tabla de valores y relacionarlo con la pendiente de la tangente y la velocidad instantánea.', ['funciones/tasa-cambio-promedio']),
    t('limites-graficos', 'Límites a partir de la gráfica', 'Leer límites, límites laterales y valores de la función en una gráfica.', ['^', 'funciones/por-partes', 'funciones/leer-graficas']),
    t('leyes-limites', 'Leyes de los límites', 'Calcular límites con las leyes de los límites y por sustitución directa.', ['^']),
    t('factorizacion', 'Límites indeterminados por factorización', 'Resolver límites de la forma 0/0 factorizando y cancelando.', ['^', 'racionales-alg/dominio-simplificar']),
    t('racionalizacion', 'Límites con conjugado y fracciones compuestas', 'Resolver límites 0/0 racionalizando o simplificando fracciones compuestas.', ['^', 'exponentes/racionalizar', 'racionales-alg/fracciones-compuestas']),
    t('laterales-partes', 'Límites laterales y existencia del límite', 'Calcular límites laterales de funciones por partes y con valor absoluto, y decidir si el límite existe.', ['leyes-limites']),
    t('infinitos', 'Límites infinitos y asíntotas verticales', 'Determinar si un límite es +∞ o −∞ y hallar asíntotas verticales.', ['^', 'funciones-racionales/asintotas-verticales']),
    t('al-infinito', 'Límites al infinito y asíntotas horizontales', 'Calcular límites cuando x → ±∞ de funciones racionales y con radicales.', ['leyes-limites', 'funciones-racionales/asintotas-horizontales']),
    t('compresion', 'Teorema de compresión', 'Aplicar el teorema de compresión (del sándwich) para calcular límites.', ['leyes-limites', 'desigualdades/lineales']),
    t('trigonometricos', 'Límites trigonométricos especiales', 'Calcular límites usando lím sen(x)/x = 1 y lím (1 − cos x)/x = 0.', ['^', 'trig-analitica/simplificar']),
    t('epsilon-delta', 'Definición precisa de límite', 'Hallar δ para un ε dado y comprender la definición ε–δ.', ['leyes-limites', 'desigualdades/valor-absoluto']),
  ]),

  unit('continuidad', 'diferencial', 'Continuidad', 'Cuándo una función no tiene saltos ni huecos, y qué garantiza eso.', [
    t('continuidad-punto', 'Continuidad en un punto', 'Verificar las tres condiciones de continuidad en un punto.', ['limites/laterales-partes']),
    t('tipos-discontinuidad', 'Tipos de discontinuidad', 'Clasificar discontinuidades como removibles, de salto o infinitas.', ['^', 'limites/infinitos']),
    t('continuidad-intervalos', 'Continuidad en intervalos', 'Determinar los intervalos donde una función es continua.', ['continuidad-punto', 'funciones/dominio']),
    t('parametros', 'Constantes que hacen continua una función', 'Hallar el valor de una constante para que una función por partes sea continua.', ['continuidad-punto', 'ecuaciones/lineales']),
    t('valor-intermedio', 'Teorema del valor intermedio', 'Usar el teorema del valor intermedio para garantizar la existencia de raíces.', ['continuidad-intervalos']),
    t('limites-composicion', 'Límites de funciones compuestas', 'Calcular límites pasando el límite dentro de funciones continuas (raíces, exponenciales, logaritmos, trigonométricas).', ['continuidad-intervalos', 'exponenciales/funcion-logaritmica', 'trig-funciones/valores-exactos']),
  ]),

  unit('derivada', 'diferencial', 'La derivada', 'La derivada como pendiente y como razón de cambio instantánea, a partir de su definición.', [
    t('pendiente-tangente', 'Pendiente de la recta tangente', 'Calcular la pendiente de la tangente en un punto como límite de pendientes de secantes.', ['limites/factorizacion', 'funciones/cociente-diferencias']),
    t('definicion', 'Derivada en un punto por definición', 'Calcular f′(a) con la definición de derivada como límite.', ['^', 'limites/racionalizacion']),
    t('funcion-derivada', 'La derivada como función', 'Obtener f′(x) con la definición para funciones polinomiales, racionales y con raíz.', ['^']),
    t('recta-tangente', 'Ecuación de la recta tangente', 'Escribir la ecuación de la recta tangente y de la normal en un punto.', ['definicion', 'plano/ecuacion-recta']),
    t('velocidad', 'Velocidad y razones de cambio instantáneas', 'Interpretar la derivada como velocidad instantánea y razón de cambio, con sus unidades.', ['definicion']),
    t('grafica-derivada', 'La gráfica de f y la de f′', 'Relacionar la gráfica de una función con la de su derivada.', ['funcion-derivada', 'funciones/crecimiento-extremos']),
    t('derivabilidad', 'Derivabilidad y continuidad', 'Identificar dónde una función no es derivable (picos, saltos, tangentes verticales).', ['funcion-derivada', 'continuidad/tipos-discontinuidad']),
  ]),

  unit('reglas-derivacion', 'diferencial', 'Reglas de derivación', 'Las reglas que permiten derivar casi cualquier función sin usar límites.', [
    t('potencia', 'Regla de la potencia', 'Derivar potencias de x con exponentes enteros, negativos y fraccionarios.', ['derivada/funcion-derivada', 'exponentes/exponentes-racionales']),
    t('suma-multiplo', 'Derivada de sumas y múltiplos constantes', 'Derivar polinomios y sumas de potencias reescribiendo radicales y cocientes simples.', ['^']),
    t('exponencial-natural', 'Derivada de la función exponencial', 'Derivar funciones que incluyen eˣ.', ['^', 'exponenciales/numero-e']),
    t('producto', 'Regla del producto', 'Derivar productos de funciones.', ['suma-multiplo']),
    t('cociente', 'Regla del cociente', 'Derivar cocientes de funciones y simplificar.', ['^', 'racionales-alg/dominio-simplificar']),
    t('trigonometricas', 'Derivadas de funciones trigonométricas', 'Derivar las seis funciones trigonométricas y combinarlas con producto y cociente.', ['^', 'limites/trigonometricos']),
    t('orden-superior', 'Derivadas de orden superior', 'Calcular segundas y terceras derivadas e interpretar la aceleración.', ['suma-multiplo', 'derivada/velocidad']),
    t('tangentes-reglas', 'Rectas tangentes con reglas de derivación', 'Hallar tangentes, normales y puntos con tangente horizontal usando las reglas.', ['suma-multiplo', 'derivada/recta-tangente', 'ecuaciones/cuadraticas-factorizacion']),
    t('cadena-potencias', 'Regla de la cadena con potencias', 'Derivar potencias de funciones: [g(x)]ⁿ.', ['producto', 'transformaciones/descomposicion']),
    t('cadena-general', 'Regla de la cadena general', 'Derivar composiciones con exponenciales y trigonométricas, incluidas cadenas anidadas.', ['^', 'trigonometricas', 'exponencial-natural']),
    t('cadena-combinada', 'Cadena combinada con producto y cociente', 'Derivar funciones que requieren varias reglas a la vez.', ['^', 'cociente']),
  ]),

  unit('derivacion-avanzada', 'diferencial', 'Derivación implícita, logarítmica e inversas', 'Derivar cuando y no está despejada, y derivadas de logaritmos y funciones inversas.', [
    t('implicita', 'Derivación implícita', 'Hallar dy/dx derivando implícitamente una ecuación en x y y.', ['reglas-derivacion/cadena-general']),
    t('tangente-implicita', 'Tangentes a curvas implícitas', 'Hallar la recta tangente a una curva implícita y la segunda derivada implícita.', ['^', 'reglas-derivacion/tangentes-reglas']),
    t('logaritmicas', 'Derivadas de funciones logarítmicas', 'Derivar funciones con logaritmo natural, usando las leyes de los logaritmos para simplificar antes.', ['reglas-derivacion/cadena-general', 'exponenciales/leyes-logaritmos']),
    t('exponenciales-base-a', 'Derivadas de aˣ y log_a x', 'Derivar exponenciales y logaritmos de cualquier base.', ['^', 'exponenciales/cambio-base']),
    t('derivacion-logaritmica', 'Derivación logarítmica', 'Derivar funciones como xˣ y productos o cocientes complicados tomando logaritmos.', ['logaritmicas', 'implicita']),
    t('trig-inversas', 'Derivadas de funciones trigonométricas inversas', 'Derivar arcsen, arccos y arctan con la regla de la cadena.', ['implicita', 'trig-funciones/composicion-inversas']),
    t('funcion-inversa', 'Derivada de una función inversa', 'Calcular (f⁻¹)′(a) sin hallar la inversa explícitamente.', ['implicita', 'transformaciones/inversa']),
    t('hiperbolicas', 'Funciones hiperbólicas', 'Evaluar funciones hiperbólicas, usar sus identidades y derivarlas.', ['reglas-derivacion/cadena-general']),
  ]),

  unit('aplicaciones-derivada', 'diferencial', 'Razones de cambio y aproximaciones', 'La derivada en acción: movimiento, razones relacionadas y aproximación lineal.', [
    t('razones-ciencias', 'Razones de cambio en las ciencias', 'Analizar movimiento rectilíneo (velocidad, aceleración, cambio de dirección) y costo marginal.', ['reglas-derivacion/orden-superior']),
    t('crecimiento-exponencial', 'Crecimiento y decaimiento exponencial', 'Resolver problemas donde la razón de cambio es proporcional a la cantidad: dy/dt = ky.', ['reglas-derivacion/exponencial-natural', 'exponenciales/crecimiento-decaimiento']),
    t('razones-relacionadas-geometria', 'Razones relacionadas: áreas y volúmenes', 'Resolver problemas de razones relacionadas con círculos, esferas, cubos y conos.', ['derivacion-avanzada/implicita']),
    t('razones-relacionadas-triangulos', 'Razones relacionadas: triángulos', 'Resolver problemas de razones relacionadas con el teorema de Pitágoras, triángulos semejantes y ángulos.', ['^', 'trig-triangulos/resolver-rectangulos']),
    t('linealizacion', 'Aproximación lineal', 'Hallar la linealización de una función y usarla para aproximar valores.', ['reglas-derivacion/tangentes-reglas', 'reglas-derivacion/cadena-general']),
    t('diferenciales', 'Diferenciales y estimación de errores', 'Calcular dy y usarlo para estimar cambios y errores propagados.', ['^']),
  ]),

  unit('analisis-funciones', 'diferencial', 'Análisis de funciones', 'Usar la primera y la segunda derivada para entender por completo el comportamiento de una función.', [
    t('puntos-criticos', 'Números críticos', 'Hallar los números críticos de una función.', ['reglas-derivacion/cociente', 'reglas-derivacion/cadena-potencias']),
    t('extremos-absolutos', 'Extremos absolutos en un intervalo cerrado', 'Aplicar el método del intervalo cerrado para hallar el máximo y el mínimo absolutos.', ['^', 'funciones/crecimiento-extremos']),
    t('rolle-valor-medio', 'Teoremas de Rolle y del valor medio', 'Verificar las hipótesis y hallar los valores c que garantizan estos teoremas.', ['^', 'continuidad/continuidad-intervalos', 'derivada/derivabilidad']),
    t('monotonia', 'Intervalos de crecimiento y decrecimiento', 'Determinar con el signo de f′ dónde la función crece y dónde decrece.', ['puntos-criticos', 'desigualdades/cuadraticas']),
    t('primera-derivada', 'Criterio de la primera derivada', 'Clasificar los puntos críticos como máximos o mínimos locales.', ['^']),
    t('concavidad', 'Concavidad y puntos de inflexión', 'Determinar con el signo de f″ los intervalos de concavidad y los puntos de inflexión.', ['monotonia', 'reglas-derivacion/orden-superior']),
    t('segunda-derivada', 'Criterio de la segunda derivada', 'Clasificar extremos locales con la segunda derivada.', ['^', 'primera-derivada']),
    t('graficas-derivadas', 'Interpretar las gráficas de f′ y f″', 'Deducir crecimiento, extremos y concavidad de f a partir de las gráficas de sus derivadas.', ['concavidad', 'derivada/grafica-derivada']),
    t('lhopital', 'Regla de L’Hôpital', 'Calcular límites de las formas 0/0 e ∞/∞ con la regla de L’Hôpital.', ['reglas-derivacion/cadena-general', 'limites/al-infinito']),
    t('formas-indeterminadas', 'Otras formas indeterminadas', 'Resolver límites de las formas 0·∞, ∞ − ∞, 1^∞, 0⁰ e ∞⁰.', ['^', 'derivacion-avanzada/derivacion-logaritmica']),
    t('trazado-curvas', 'Trazado de curvas', 'Reunir dominio, asíntotas, crecimiento y concavidad para identificar la gráfica de una función.', ['segunda-derivada', 'limites/infinitos', 'limites/al-infinito']),
  ]),

  unit('optimizacion', 'diferencial', 'Optimización y antiderivadas', 'Hallar el mejor valor posible, el método de Newton y el camino de regreso: las antiderivadas.', [
    t('optimizacion-geometrica', 'Optimización: áreas y volúmenes', 'Maximizar o minimizar áreas, perímetros y volúmenes con una restricción.', ['analisis-funciones/primera-derivada', 'funciones/modelado']),
    t('optimizacion-aplicada', 'Optimización: distancia, costo e ingreso', 'Resolver problemas de distancia mínima, costo mínimo e ingreso o ganancia máximos.', ['^']),
    t('newton', 'Método de Newton', 'Aproximar raíces de ecuaciones con iteraciones del método de Newton.', ['reglas-derivacion/tangentes-reglas']),
    t('antiderivadas', 'Antiderivadas', 'Hallar la antiderivada general de funciones básicas.', ['reglas-derivacion/trigonometricas', 'reglas-derivacion/exponencial-natural']),
    t('valor-inicial', 'Problemas de valor inicial', 'Determinar una función a partir de su derivada y una condición inicial; movimiento rectilíneo.', ['^', 'reglas-derivacion/orden-superior']),
  ]),

  /* ====================================================================== */
  /*  CÁLCULO INTEGRAL                                                       */
  /* ====================================================================== */

  unit('integral-definida', 'integral', 'La integral', 'De las áreas bajo curvas al teorema fundamental del cálculo y la regla de sustitución.', [
    t('sumatorias', 'Fórmulas de sumatorias', 'Evaluar sumas con las propiedades de la sumatoria y las fórmulas de ∑i, ∑i² y ∑i³.', ['sucesiones/notacion-sigma']),
    t('area-aproximada', 'Aproximar áreas con rectángulos', 'Estimar el área bajo una curva y la distancia recorrida con extremos izquierdos, derechos y puntos medios.', ['^', 'funciones/evaluar']),
    t('sumas-riemann', 'Sumas de Riemann y la integral definida', 'Expresar una integral definida como límite de sumas de Riemann y calcularla con ese límite.', ['^', 'limites/al-infinito']),
    t('integral-areas', 'Integrales como áreas', 'Evaluar integrales definidas interpretándolas como áreas con signo de figuras geométricas.', ['^', 'plano/circunferencia']),
    t('propiedades', 'Propiedades de la integral definida', 'Aplicar linealidad, aditividad de intervalos y propiedades de comparación.', ['^']),
    t('tfc-parte1', 'Teorema fundamental del cálculo, parte 1', 'Derivar funciones definidas mediante integrales, incluso con límites variables.', ['^', 'reglas-derivacion/cadena-general']),
    t('tfc-parte2', 'Teorema fundamental del cálculo, parte 2', 'Evaluar integrales definidas con una antiderivada.', ['propiedades', 'optimizacion/antiderivadas']),
    t('integrales-indefinidas', 'Integrales indefinidas', 'Calcular integrales indefinidas con la tabla básica, reescribiendo el integrando cuando haga falta.', ['^']),
    t('cambio-neto', 'Teorema del cambio neto', 'Calcular desplazamiento, distancia total y otros cambios netos a partir de una razón de cambio.', ['tfc-parte2', 'optimizacion/valor-inicial']),
    t('sustitucion', 'Regla de sustitución', 'Calcular integrales indefinidas con un cambio de variable.', ['integrales-indefinidas', 'reglas-derivacion/cadena-general']),
    t('sustitucion-definidas', 'Sustitución en integrales definidas y simetría', 'Aplicar sustitución cambiando los límites de integración y usar la simetría de funciones pares e impares.', ['^', 'transformaciones/pares-impares']),
    t('logaritmos-inversas', 'Integrales con logaritmos y trigonométricas inversas', 'Calcular integrales que producen ln|u|, arctan y arcsen.', ['sustitucion', 'derivacion-avanzada/logaritmicas', 'derivacion-avanzada/trig-inversas']),
  ]),

  unit('aplicaciones-integral', 'integral', 'Aplicaciones de la integral', 'Áreas, volúmenes, trabajo y valor promedio.', [
    t('area-entre-curvas', 'Área entre curvas', 'Calcular el área de la región limitada por dos curvas integrando respecto a x.', ['integral-definida/tfc-parte2', 'ecuaciones/cuadraticas-factorizacion']),
    t('area-respecto-y', 'Área integrando respecto a y', 'Elegir la variable de integración adecuada y manejar regiones cuyas curvas se cruzan.', ['^', 'transformaciones/inversa']),
    t('volumen-discos', 'Volúmenes por discos', 'Calcular el volumen de un sólido de revolución con el método de discos.', ['area-entre-curvas']),
    t('volumen-arandelas', 'Volúmenes por arandelas', 'Calcular volúmenes con el método de arandelas, incluso alrededor de ejes desplazados.', ['^']),
    t('volumen-cascarones', 'Volúmenes por cascarones cilíndricos', 'Calcular volúmenes con el método de cascarones y elegir el método más conveniente.', ['^']),
    t('secciones-transversales', 'Volúmenes por secciones transversales', 'Calcular el volumen de sólidos con secciones transversales conocidas (cuadrados, triángulos, semicírculos).', ['volumen-discos']),
    t('trabajo', 'Trabajo', 'Calcular el trabajo de una fuerza variable: resortes, cables y bombeo de líquidos.', ['integral-definida/tfc-parte2']),
    t('valor-promedio', 'Valor promedio de una función', 'Calcular el valor promedio de una función y aplicar el teorema del valor medio para integrales.', ['integral-definida/tfc-parte2']),
  ]),

  unit('tecnicas-integracion', 'integral', 'Técnicas de integración', 'El arsenal completo: partes, integrales trigonométricas, sustitución trigonométrica, fracciones parciales e integrales impropias.', [
    t('por-partes', 'Integración por partes', 'Aplicar ∫u dv = uv − ∫v du eligiendo u y dv adecuadamente.', ['integral-definida/sustitucion', 'reglas-derivacion/producto']),
    t('por-partes-avanzada', 'Integración por partes repetida y definida', 'Aplicar partes varias veces, resolver integrales cíclicas y evaluar integrales definidas por partes.', ['^']),
    t('trig-senos-cosenos', 'Integrales de potencias de seno y coseno', 'Integrar productos de potencias de seno y coseno.', ['integral-definida/sustitucion', 'trig-analitica/angulo-mitad']),
    t('trig-tangente-secante', 'Integrales de potencias de tangente y secante', 'Integrar productos de potencias de tangente y secante.', ['^']),
    t('sustitucion-trigonometrica', 'Sustitución trigonométrica', 'Integrar expresiones con √(a² − x²), √(a² + x²) y √(x² − a²).', ['^', 'trig-funciones/composicion-inversas']),
    t('fracciones-parciales-lineales', 'Fracciones parciales con factores lineales', 'Integrar funciones racionales con factores lineales distintos o repetidos.', ['integral-definida/logaritmos-inversas', 'sistemas/fracciones-parciales']),
    t('fracciones-parciales-cuadraticos', 'Fracciones parciales con factores cuadráticos', 'Integrar funciones racionales con factores cuadráticos irreducibles o que requieren división previa.', ['^']),
    t('estrategia', 'Estrategia de integración', 'Elegir la técnica adecuada para una integral dada.', ['fracciones-parciales-lineales', 'sustitucion-trigonometrica', 'por-partes-avanzada']),
    t('numerica', 'Integración aproximada', 'Aproximar integrales con las reglas del punto medio, del trapecio y de Simpson, y acotar el error.', ['integral-definida/area-aproximada', 'integral-definida/tfc-parte2']),
    t('impropias-infinitas', 'Integrales impropias en intervalos infinitos', 'Decidir si una integral impropia de tipo 1 converge y calcular su valor.', ['integral-definida/sustitucion-definidas', 'limites/al-infinito', 'analisis-funciones/lhopital']),
    t('impropias-discontinuas', 'Integrales impropias con discontinuidades', 'Evaluar integrales impropias de tipo 2 y usar el criterio de comparación.', ['^', 'limites/infinitos']),
  ]),

  unit('mas-aplicaciones-integral', 'integral', 'Más aplicaciones de la integral', 'Longitud de arco, superficies de revolución, física, economía y probabilidad.', [
    t('longitud-arco', 'Longitud de arco', 'Calcular la longitud de una curva y = f(x).', ['integral-definida/sustitucion-definidas', 'reglas-derivacion/cadena-general']),
    t('superficie-revolucion', 'Área de una superficie de revolución', 'Calcular el área de la superficie generada al girar una curva.', ['^']),
    t('presion-hidrostatica', 'Presión y fuerza hidrostática', 'Calcular la fuerza hidrostática sobre una placa sumergida.', ['aplicaciones-integral/trabajo']),
    t('centros-masa', 'Momentos y centros de masa', 'Hallar el centro de masa de un sistema de partículas y el centroide de una región plana.', ['aplicaciones-integral/area-entre-curvas']),
    t('economia-biologia', 'Aplicaciones a la economía y la biología', 'Calcular el excedente del consumidor, el flujo sanguíneo y el gasto cardiaco.', ['aplicaciones-integral/area-entre-curvas']),
    t('probabilidad', 'Probabilidad con integrales', 'Usar funciones de densidad de probabilidad para calcular probabilidades y medias.', ['tecnicas-integracion/impropias-infinitas']),
  ]),

  unit('parametricas-polares-calculo', 'integral', 'Cálculo con curvas paramétricas y polares', 'Tangentes, áreas y longitudes de curvas dadas en forma paramétrica o polar.', [
    t('tangentes-parametricas', 'Tangentes a curvas paramétricas', 'Calcular dy/dx y d²y/dx² de una curva paramétrica y hallar sus tangentes.', ['polares-parametricas/parametricas', 'reglas-derivacion/cadena-general']),
    t('area-longitud-parametricas', 'Área y longitud de curvas paramétricas', 'Calcular áreas bajo curvas paramétricas y su longitud de arco.', ['^', 'mas-aplicaciones-integral/longitud-arco']),
    t('tangentes-polares', 'Tangentes a curvas polares', 'Hallar la pendiente de la tangente a una curva polar.', ['tangentes-parametricas', 'polares-parametricas/graficas-polares']),
    t('area-polares', 'Áreas en coordenadas polares', 'Calcular el área encerrada por una curva polar o entre dos curvas polares.', ['polares-parametricas/graficas-polares', 'tecnicas-integracion/trig-senos-cosenos']),
    t('longitud-polares', 'Longitud de arco en coordenadas polares', 'Calcular la longitud de una curva polar.', ['^', 'area-longitud-parametricas']),
  ]),

  unit('ecuaciones-diferenciales', 'integral', 'Ecuaciones diferenciales de primer orden', 'Ecuaciones cuya incógnita es una función: campos de pendientes, método de Euler y ecuaciones separables y lineales.', [
    t('concepto-edo', 'Qué es una ecuación diferencial', 'Identificar el orden de una ecuación diferencial y verificar si una función es solución.', ['reglas-derivacion/cadena-general', 'optimizacion/valor-inicial']),
    t('campos-direccionales', 'Campos direccionales', 'Relacionar una ecuación diferencial con su campo de pendientes y sus curvas solución.', ['^']),
    t('euler', 'Método de Euler', 'Aproximar la solución de un problema de valor inicial con el método de Euler.', ['^', 'aplicaciones-derivada/linealizacion']),
    t('separables', 'Ecuaciones separables', 'Resolver ecuaciones diferenciales separables, con y sin condición inicial.', ['concepto-edo', 'integral-definida/logaritmos-inversas']),
    t('aplicaciones-separables', 'Aplicaciones: mezclas y enfriamiento', 'Resolver problemas de mezclas, ley de enfriamiento y trayectorias ortogonales.', ['^', 'aplicaciones-derivada/crecimiento-exponencial']),
    t('logistica', 'Modelo logístico', 'Analizar y resolver el modelo logístico de crecimiento poblacional.', ['separables', 'tecnicas-integracion/fracciones-parciales-lineales']),
    t('lineales-primer-orden', 'Ecuaciones lineales de primer orden', 'Resolver ecuaciones lineales con un factor integrante.', ['separables', 'tecnicas-integracion/por-partes']),
    t('depredador-presa', 'Sistemas depredador-presa', 'Hallar soluciones de equilibrio e interpretar las trayectorias de fase de un sistema de Lotka-Volterra.', ['concepto-edo']),
  ]),

  unit('series', 'integral', 'Sucesiones y series infinitas', 'Cuándo una suma infinita tiene sentido: criterios de convergencia.', [
    t('sucesiones-limite', 'Límite de una sucesión', 'Determinar si una sucesión converge y hallar su límite.', ['sucesiones/sucesiones', 'limites/al-infinito', 'analisis-funciones/lhopital']),
    t('monotonas-acotadas', 'Sucesiones monótonas y acotadas', 'Decidir si una sucesión es monótona y acotada y aplicar el teorema de la sucesión monótona.', ['^']),
    t('series-concepto', 'Series y sumas parciales', 'Calcular sumas parciales y la suma de series telescópicas.', ['sucesiones-limite', 'sucesiones/notacion-sigma', 'sistemas/fracciones-parciales']),
    t('series-geometricas', 'Series geométricas', 'Decidir si una serie geométrica converge, hallar su suma y expresar decimales periódicos como fracción.', ['^', 'sucesiones/series-geometricas']),
    t('divergencia', 'Prueba de la divergencia', 'Aplicar la prueba de la divergencia y las propiedades de las series convergentes.', ['series-concepto']),
    t('integral-p', 'Prueba de la integral y series p', 'Aplicar la prueba de la integral, reconocer series p y estimar el residuo.', ['^', 'tecnicas-integracion/impropias-infinitas']),
    t('comparacion', 'Pruebas de comparación', 'Aplicar las pruebas de comparación directa y de comparación en el límite.', ['^', 'series-geometricas']),
    t('alternantes', 'Series alternantes', 'Aplicar la prueba de la serie alternante y estimar el error de una suma parcial.', ['divergencia', 'monotonas-acotadas']),
    t('absoluta-condicional', 'Convergencia absoluta y condicional', 'Clasificar una serie como absolutamente convergente, condicionalmente convergente o divergente.', ['^', 'comparacion']),
    t('razon-raiz', 'Pruebas de la razón y de la raíz', 'Aplicar las pruebas de la razón y de la raíz.', ['^']),
    t('estrategia', 'Estrategia para probar series', 'Elegir la prueba de convergencia adecuada para una serie dada.', ['^']),
  ]),

  unit('series-potencias', 'integral', 'Series de potencias y de Taylor', 'Representar funciones como polinomios infinitos y aproximarlas.', [
    t('radio-intervalo', 'Radio e intervalo de convergencia', 'Hallar el radio y el intervalo de convergencia de una serie de potencias.', ['series/razon-raiz', 'desigualdades/valor-absoluto']),
    t('funciones-como-series', 'Funciones como series de potencias', 'Representar funciones racionales como series de potencias a partir de la serie geométrica.', ['^', 'series/series-geometricas']),
    t('derivar-integrar-series', 'Derivar e integrar series de potencias', 'Obtener nuevas series derivando o integrando término a término.', ['^']),
    t('taylor-maclaurin', 'Series de Taylor y de Maclaurin', 'Construir la serie de Taylor de una función a partir de sus derivadas.', ['^', 'reglas-derivacion/orden-superior']),
    t('series-conocidas', 'Series de Maclaurin importantes', 'Usar las series de eˣ, sen x, cos x, ln(1 + x) y arctan x para obtener otras por sustitución y multiplicación.', ['^']),
    t('binomial', 'Serie binomial', 'Desarrollar (1 + x)ᵏ como serie binomial.', ['^', 'sucesiones/binomio']),
    t('polinomios-taylor', 'Polinomios de Taylor y error', 'Aproximar funciones con polinomios de Taylor y acotar el error con la desigualdad de Taylor.', ['taylor-maclaurin', 'series/alternantes']),
    t('aplicaciones-series', 'Límites e integrales con series', 'Calcular límites y aproximar integrales definidas usando series.', ['series-conocidas']),
  ]),

  unit('edo-segundo-orden', 'integral', 'Ecuaciones diferenciales de segundo orden', 'Ecuaciones lineales de segundo orden y sus aplicaciones a vibraciones.', [
    t('homogeneas', 'Ecuaciones lineales homogéneas', 'Resolver ay″ + by′ + cy = 0 con la ecuación característica (raíces reales, repetidas y complejas).', ['ecuaciones-diferenciales/concepto-edo', 'complejos/soluciones-complejas']),
    t('valor-inicial-frontera', 'Problemas de valor inicial y de frontera', 'Determinar las constantes de la solución general a partir de condiciones iniciales o de frontera.', ['^', 'sistemas/sustitucion-eliminacion']),
    t('no-homogeneas', 'Ecuaciones no homogéneas', 'Resolver ecuaciones no homogéneas con coeficientes indeterminados y variación de parámetros.', ['^']),
    t('vibraciones', 'Aplicaciones: resortes y circuitos', 'Modelar vibraciones libres, amortiguadas y forzadas, y circuitos eléctricos.', ['^', 'trig-funciones/movimiento-armonico']),
    t('soluciones-series', 'Soluciones en series de potencias', 'Resolver ecuaciones diferenciales con series de potencias y relaciones de recurrencia.', ['homogeneas', 'series-potencias/taylor-maclaurin']),
  ]),

  /* ====================================================================== */
  /*  CÁLCULO MULTIVARIABLE                                                  */
  /* ====================================================================== */

  unit('espacio', 'multivariable', 'Geometría del espacio', 'Superficies, distancias y sistemas de coordenadas en tres dimensiones.', [
    t('interseccion-rectas-planos', 'Intersecciones y ángulos entre rectas y planos', 'Hallar puntos y rectas de intersección y el ángulo entre dos planos; decidir si son paralelos o perpendiculares.', ['vectores/planos']),
    t('distancias-espacio', 'Distancias en el espacio', 'Calcular la distancia de un punto a un plano, de un punto a una recta y entre planos paralelos.', ['^', 'vectores/proyecciones']),
    t('cilindros-cuadricas', 'Cilindros y superficies cuádricas', 'Identificar una superficie cuádrica por su ecuación y sus trazas.', ['vectores/planos', 'conicas/conicas-desplazadas']),
    t('cilindricas-esfericas', 'Coordenadas cilíndricas y esféricas', 'Convertir puntos y ecuaciones entre coordenadas rectangulares, cilíndricas y esféricas.', ['vectores/espacio-3d', 'polares-parametricas/coordenadas-polares']),
  ]),

  unit('funciones-vectoriales', 'multivariable', 'Funciones vectoriales', 'Curvas en el espacio y el movimiento a lo largo de ellas.', [
    t('curvas-espacio', 'Funciones vectoriales y curvas en el espacio', 'Hallar el dominio y los límites de una función vectorial e identificar la curva que describe.', ['vectores/rectas-espacio', 'polares-parametricas/parametricas']),
    t('derivadas-integrales', 'Derivadas e integrales de funciones vectoriales', 'Derivar e integrar funciones vectoriales y hallar el vector y la recta tangentes.', ['^', 'reglas-derivacion/cadena-general', 'integral-definida/sustitucion']),
    t('longitud-arco', 'Longitud de arco de curvas en el espacio', 'Calcular la longitud de una curva en el espacio y reparametrizarla por longitud de arco.', ['^', 'parametricas-polares-calculo/area-longitud-parametricas']),
    t('curvatura', 'Curvatura y vectores normal y binormal', 'Calcular la curvatura y los vectores unitarios tangente, normal y binormal.', ['^', 'vectores/producto-cruz']),
    t('movimiento', 'Movimiento en el espacio', 'Calcular velocidad, rapidez y aceleración, y resolver problemas de proyectiles.', ['derivadas-integrales', 'optimizacion/valor-inicial']),
    t('componentes-aceleracion', 'Componentes tangencial y normal de la aceleración', 'Descomponer la aceleración en sus componentes tangencial y normal.', ['^', 'curvatura']),
  ]),

  unit('derivadas-parciales', 'multivariable', 'Derivadas parciales', 'Funciones de varias variables, sus límites y sus derivadas.', [
    t('funciones-varias-variables', 'Funciones de varias variables', 'Evaluar funciones de dos y tres variables y hallar su dominio y rango.', ['funciones/dominio', 'espacio/cilindros-cuadricas']),
    t('curvas-nivel', 'Curvas de nivel', 'Relacionar una función con sus curvas de nivel y su mapa de contorno.', ['^', 'conicas/clasificar-conicas']),
    t('limites-continuidad', 'Límites y continuidad en varias variables', 'Calcular límites de funciones de dos variables o demostrar que no existen comparando trayectorias.', ['funciones-varias-variables', 'limites/factorizacion']),
    t('parciales', 'Derivadas parciales', 'Calcular derivadas parciales de primer orden e interpretarlas como pendientes.', ['funciones-varias-variables', 'reglas-derivacion/cadena-combinada']),
    t('parciales-orden-superior', 'Derivadas parciales de orden superior', 'Calcular segundas derivadas parciales y aplicar el teorema de Clairaut.', ['^']),
    t('plano-tangente', 'Planos tangentes y aproximación lineal', 'Hallar el plano tangente a una superficie, la linealización y la diferencial total.', ['parciales', 'vectores/planos', 'aplicaciones-derivada/linealizacion']),
    t('regla-cadena', 'Regla de la cadena en varias variables', 'Aplicar la regla de la cadena con diagramas de árbol para una o varias variables independientes.', ['parciales']),
    t('implicita-multivariable', 'Derivación implícita con derivadas parciales', 'Hallar dy/dx y derivadas parciales de funciones definidas implícitamente.', ['^', 'derivacion-avanzada/implicita']),
  ]),

  unit('gradiente-extremos', 'multivariable', 'Gradiente y optimización', 'Derivadas direccionales, gradiente, extremos y multiplicadores de Lagrange.', [
    t('gradiente-direccional', 'Derivadas direccionales y gradiente', 'Calcular el gradiente y la derivada direccional en la dirección de un vector.', ['derivadas-parciales/parciales', 'vectores/direccion-unitarios', 'vectores/producto-punto']),
    t('gradiente-aplicaciones', 'Máxima razón de cambio y superficies de nivel', 'Hallar la dirección y el valor de la máxima razón de cambio, y el plano tangente a una superficie de nivel.', ['^', 'derivadas-parciales/plano-tangente']),
    t('extremos-locales', 'Extremos locales y puntos silla', 'Hallar puntos críticos y clasificarlos con el criterio de las segundas derivadas.', ['derivadas-parciales/parciales-orden-superior', 'sistemas/no-lineales', 'analisis-funciones/segunda-derivada']),
    t('extremos-absolutos', 'Extremos absolutos en regiones cerradas', 'Hallar el máximo y el mínimo absolutos de una función en una región cerrada y acotada.', ['^', 'analisis-funciones/extremos-absolutos']),
    t('lagrange', 'Multiplicadores de Lagrange', 'Optimizar una función sujeta a una restricción con multiplicadores de Lagrange.', ['gradiente-direccional', 'extremos-locales']),
  ]),

  unit('integrales-multiples', 'multivariable', 'Integrales múltiples', 'Integrales dobles y triples en distintos sistemas de coordenadas.', [
    t('dobles-rectangulos', 'Integrales dobles sobre rectángulos', 'Evaluar integrales iteradas sobre rectángulos con el teorema de Fubini.', ['derivadas-parciales/parciales', 'integral-definida/sustitucion-definidas']),
    t('regiones-generales', 'Integrales dobles sobre regiones generales', 'Plantear y evaluar integrales dobles sobre regiones de tipo I y tipo II.', ['^', 'aplicaciones-integral/area-respecto-y']),
    t('cambio-orden', 'Cambiar el orden de integración', 'Invertir el orden de integración de una integral iterada.', ['^']),
    t('dobles-polares', 'Integrales dobles en coordenadas polares', 'Convertir y evaluar integrales dobles en coordenadas polares.', ['regiones-generales', 'parametricas-polares-calculo/area-polares']),
    t('aplicaciones-dobles', 'Aplicaciones de las integrales dobles', 'Calcular volúmenes, masa, centro de masa y valor promedio.', ['regiones-generales', 'mas-aplicaciones-integral/centros-masa']),
    t('area-superficie', 'Área de una superficie', 'Calcular el área de la superficie z = f(x, y) sobre una región.', ['dobles-polares', 'mas-aplicaciones-integral/superficie-revolucion']),
    t('triples', 'Integrales triples', 'Plantear y evaluar integrales triples en coordenadas rectangulares.', ['regiones-generales', 'espacio/cilindros-cuadricas']),
    t('triples-cilindricas', 'Integrales triples en coordenadas cilíndricas', 'Convertir y evaluar integrales triples en coordenadas cilíndricas.', ['^', 'dobles-polares', 'espacio/cilindricas-esfericas']),
    t('triples-esfericas', 'Integrales triples en coordenadas esféricas', 'Convertir y evaluar integrales triples en coordenadas esféricas.', ['^']),
    t('jacobiano', 'Cambio de variables y jacobiano', 'Calcular el jacobiano de una transformación y usarlo para cambiar variables en una integral múltiple.', ['dobles-polares', 'matrices/determinantes']),
  ]),

  unit('calculo-vectorial', 'multivariable', 'Cálculo vectorial', 'Campos vectoriales, integrales de línea y de superficie, y los grandes teoremas: Green, Stokes y la divergencia.', [
    t('campos-vectoriales', 'Campos vectoriales', 'Reconocer campos vectoriales, relacionarlos con su gráfica y calcular campos gradiente.', ['gradiente-extremos/gradiente-direccional']),
    t('linea-escalares', 'Integrales de línea de funciones escalares', 'Calcular integrales de línea respecto a la longitud de arco.', ['^', 'funciones-vectoriales/longitud-arco']),
    t('linea-vectoriales', 'Integrales de línea de campos vectoriales', 'Calcular el trabajo de un campo vectorial a lo largo de una curva.', ['^', 'vectores/proyecciones']),
    t('conservativos', 'Campos conservativos y función potencial', 'Decidir si un campo es conservativo, hallar su potencial y aplicar el teorema fundamental de las integrales de línea.', ['^', 'derivadas-parciales/parciales-orden-superior']),
    t('green', 'Teorema de Green', 'Aplicar el teorema de Green para convertir integrales de línea en integrales dobles.', ['^', 'integrales-multiples/regiones-generales']),
    t('rotacional-divergencia', 'Rotacional y divergencia', 'Calcular el rotacional y la divergencia de un campo vectorial.', ['campos-vectoriales', 'vectores/producto-cruz']),
    t('superficies-parametricas', 'Superficies paramétricas', 'Parametrizar superficies y calcular su plano tangente y su área.', ['integrales-multiples/area-superficie', 'funciones-vectoriales/derivadas-integrales']),
    t('superficie-escalares', 'Integrales de superficie de funciones escalares', 'Calcular integrales de superficie de funciones escalares.', ['^']),
    t('flujo', 'Flujo de un campo vectorial', 'Calcular integrales de superficie de campos vectoriales (flujo).', ['^', 'linea-vectoriales']),
    t('stokes', 'Teorema de Stokes', 'Aplicar el teorema de Stokes para relacionar integrales de línea y de superficie.', ['flujo', 'rotacional-divergencia', 'green']),
    t('divergencia-gauss', 'Teorema de la divergencia', 'Aplicar el teorema de la divergencia para calcular el flujo a través de superficies cerradas.', ['flujo', 'rotacional-divergencia', 'integrales-multiples/triples-esfericas']),
  ]),
];

/* -------------------------------------------------------------------------- */
/*  Índices derivados                                                          */
/* -------------------------------------------------------------------------- */

export const TOPICS: TopicMeta[] = UNITS.flatMap((u) => u.topics);

export const TOPIC_BY_ID: ReadonlyMap<string, TopicMeta> = new Map(TOPICS.map((tp) => [tp.id, tp]));

export const UNIT_BY_ID: ReadonlyMap<string, UnitMeta> = new Map(UNITS.map((u) => [u.id, u]));

export const COURSE_BY_ID: ReadonlyMap<CourseId, CourseMeta> = new Map(COURSES.map((c) => [c.id, c]));

export function unitsOfCourse(course: CourseId): UnitMeta[] {
  return UNITS.filter((u) => u.course === course);
}

export function topicsOfCourse(course: CourseId): TopicMeta[] {
  return unitsOfCourse(course).flatMap((u) => u.topics);
}
