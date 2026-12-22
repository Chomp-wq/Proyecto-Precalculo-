# Guía para escribir el contenido de un tema

Cada tema del mapa curricular (`src/curriculum/curriculum.ts`) tiene un archivo
`src/content/<unidad>/<tema>.ts` que exporta por omisión un `TopicContent`:
**una lección** adaptada a las cuatro formas de aprender y **un generador** de ejercicios.

El listón: que un estudiante que nunca vio el tema pueda aprenderlo solo con este
archivo, y que no pueda aprobarlo sin haberlo aprendido.

```ts
import { defineTopic, r, ans, step, fmt, ex, tex, Frac, Poly } from '@/content/kit';

export default defineTopic({
  id: 'plano/pendiente',          // = ruta del archivo; debe existir en el currículo
  lesson: { /* … */ },
  variants: ['dos-puntos', 'desde-grafica', 'coordenada-faltante'],
  generate(rng, { level, variant }) { /* … */ },
});
```

Todo lo que necesitas se importa de `@/content/kit` (lee ese archivo: cada función tiene
JSDoc con ejemplo). Lee también `src/core/types.ts`: los comentarios de `Lesson`, `Problem`,
`AnswerSpec` y `Figure` son parte de esta guía.

**Antes de escribir**, lee el tema ejemplar `src/content/plano/pendiente.ts` completo e imita
su nivel de cuidado, y lee en el currículo la `goal` de tu tema y las de sus vecinos: la `goal`
delimita EXACTAMENTE qué se pregunta (no invadas el tema siguiente ni repitas el anterior).

---

## 1. Regla de oro del LaTeX

Toda cadena con LaTeX se escribe con `r` (= `String.raw`):

```ts
r`La pendiente es $m = \frac{y_2 - y_1}{x_2 - x_1}$.`      // ✔
`La pendiente es $m = \frac{y_2 - y_1}{x_2 - x_1}$.`       // ✘  \f se vuelve un carácter de control
```

- Interpolar es normal: r`$m = \frac{${dy}}{${dx}}$`.
- Cuidado con `$` seguido de `{`: en una plantilla eso abre una interpolación. Para empezar una
  fórmula con un valor interpolado escribe r`$${valor}$` (primer `$` = delimitador, `${valor}` = interpolación).
- Matemática en línea `$…$`; destacada `$$…$$` (en su propio párrafo).
- Se muestra **sen**, no «sin»: escribe `\sen`, `\arcsen`. Límite: `\lim` (se muestra «lím»).
- Colores (úsalos para conectar la fórmula con la figura): `\azul{…}`, `\rojo{…}`, `\verde{…}`,
  `\naranja{…}`, `\morado{…}`.
- Conjuntos: `\R`, `\Z`, `\N`, `\Q`. Diferencial: `\dd x`.
- Formato: `**negrita**`, `*cursiva*`, listas con `- ` o `1. `, párrafos separados por línea en blanco.
- Punto decimal. Miles sin separador o con `fmt.thousands`. Unidades en texto: `$5\ \text{m/s}$`.

Nunca construyas a mano signos y coeficientes: `fmt.terms`, `fmt.linear`, `fmt.coef`, `fmt.signed`,
`fmt.paren`, `Poly#toLatex` y `tex()` existen para que jamás aparezca `1x`, `+ -3`, `0x^2` o `x^1`.

---

## 2. La lección

Escribe en español neutro de México, de **tú**, con frases cortas y tono de buen tutor: claro,
directo y sin relleno. Nada de «¡Genial!», «En esta lección aprenderemos…» ni de repetir el título.
Las cuatro versiones explican **la misma idea** por cuatro canales distintos: no son resúmenes unas
de otras, y cada una debe bastar por sí sola.

| Campo | Qué es | Criterio |
| --- | --- | --- |
| `intro` | La idea clave | 2–4 oraciones (150–700 caracteres). Qué es y para qué sirve, sin tecnicismos innecesarios. |
| `visual` | Para quien aprende **viendo** | `text` (≥ 120 caracteres) guía la mirada: «la recta azul…», «el punto rojo…», con los mismos colores en las fórmulas. Al menos una figura que *muestre* la idea, no que la decore; `caption` dice qué observar. Si el tema no tiene gráfica natural, usa una tabla de patrones o una recta numérica. |
| `auditory` | Para quien aprende **escuchando** | `script`: 90–180 palabras que leerá una voz sintética. Como hablaría un tutor: analogías, ritmo, repetir la idea central. **Sin símbolos ni LaTeX**: «equis al cuadrado», «efe de equis», «tres cuartos», «menor o igual que». `mnemonic` (opcional): frase para recordar. `selfTalk`: una pregunta para que el estudiante lo explique en voz alta. |
| `reading` | Para quien aprende **leyendo** | Texto formal y completo (400–2000 caracteres): **Definición.**, **Procedimiento.** en lista numerada, **Notas.** con casos especiales. Notación precisa. `terms`: 1–4 términos de glosario. |
| `kinesthetic` | Para quien aprende **haciendo** | `activity` (≥ 120 caracteres): una tarea concreta con pasos («mueve…», «elige dos puntos y…», «predice antes de…»), que termine en un descubrimiento. `explore`: exploración con deslizadores siempre que el tema tenga una gráfica que dependa de parámetros. |
| `formulas` | Formulario | 1–5 fórmulas en LaTeX (sin `$`). Solo lo que vale la pena memorizar. |
| `mistakes` | Errores comunes | 1–3 errores **reales** de estudiantes: `wrong` (lo que escriben), `right`, `why` (por qué pasa y cómo evitarlo). |
| `realWorld` | Para qué sirve | 1–2 oraciones concretas (opcional pero recomendable). |

Rigor: todo enunciado matemático debe ser correcto y con sus condiciones (p. ej. «si $x \neq 0$»).
Si dudas de una afirmación, no la escribas.

---

## 3. El generador

```ts
generate(rng, { level, variant }) {
  const v = variant ?? rng.pick(['dos-puntos', 'desde-grafica', 'coordenada-faltante']);
  …
  return { statement, answer, solution, hints, variant: v, seconds: 60, oracle };
}
```

### Reglas

1. **Determinista**: toda aleatoriedad sale de `rng`. Nunca `Math.random()`, fechas ni estado global.
2. **Variantes**: 2–4 variantes de estructura distinta (no solo otros números). Respeta `opts.variant`
   si viene. Si una variante no aplica a un nivel, usa otra, pero devuelve en `variant` la que realmente generaste.
3. **Niveles**: 1 = aplicación directa con números amables; 2 = ejercicio estándar de libro (es el
   que acredita el dominio); 3 = reto dentro de la misma meta (fracciones, signos, un paso extra).
4. **Variedad**: el espacio de parámetros debe dar decenas de ejercicios distintos por variante.
5. **Sin casos degenerados**: evita coeficientes 0, divisiones entre 0, respuestas triviales
   repetidas (0, 1), raíces iguales cuando el tema supone distintas, datos que no cierran.
   Si hace falta, regenera dentro de un bucle acotado (`for (let i = 0; i < 50; i++)`).
6. **Números amables**: diseña «de atrás hacia adelante» (elige primero la respuesta y construye
   el ejercicio) para que el resultado sea limpio, salvo que el tema trate de decimales.
7. **Enunciado**: completo, sin ambigüedad y diciendo el formato esperado cuando no sea obvio
   («Escribe la respuesta como fracción simplificada», «en notación de intervalos», «redondea a
   dos decimales»). Los problemas verbales usan contextos y nombres variados (`NAMES`).

### Respuestas (`ans.*`)

Prefiere **respuesta abierta**. Usa opción múltiple solo para lo conceptual o para reconocer
gráficas, con 4 opciones y distractores que salgan de errores típicos (nunca absurdos).

| Constructor | Úsalo para | Notas |
| --- | --- | --- |
| `ans.num(v)` | Un número entero o decimal exacto | Rechaza aritmética sin evaluar (anti-eco). |
| `ans.frac(n, d)` | Fracción exacta | Exige fracción irreducible o entero. |
| `ans.exact('sqrt(3)/2')` | Valor exacto con radicales, π, e, ln… | El estudiante solo puede usar las funciones que aparecen en la expresión. |
| `ans.rounded(v, 2)` | Decimal redondeado | El enunciado DEBE decir a cuántos decimales. |
| `ans.special('inf' \| '-inf' \| 'dne')` | Límites que divergen o no existen | |
| `ans.expr('3x^2 - 1')` | Expresión algebraica | Acepta cualquier forma equivalente. Con `{ form }` exige `'expanded'`, `'factored'`, `'simplified'`, `'single-fraction'`, `'single-fraction-expanded'`, `'positive-exponents'`, `'rationalized'`. **Si la tarea es simplificar, factorizar o desarrollar, `form` es obligatorio** (si no, el estudiante acertaría copiando el enunciado). |
| `ans.antiderivative('x^3/3')` | Integral indefinida | Sin `+ C` en la expresión; el estudiante debe escribirla. |
| `ans.implicit('-x/y', 'x^2 + y^2 - 25')` | dy/dx, y″ o ∂z/∂x por derivación implícita | Acepta toda expresión que coincida con `expr` **sobre la curva** `relation = 0` (con xy = 5 valen `-y/x` y `-5/x^2`). La relación va igualada a 0. Para ∂z/∂x: `{ solveFor: 'z', vars: ['x', 'y', 'z'] }`. |
| `ans.potential('x^2*y + sin(z)', { vars })` | Función potencial de un campo | Equivale a `expr` con `upToConstant`: se admite cualquier constante aditiva, con o sin `+ C`. Sin `+ C` en tu expresión. |
| `ans.odeGeneral('C_1*cos(2x) + C_2*sin(2x)', 'y2 + 4y', 2)` | Solución general de una EDO | Se acepta toda expresión que cumpla la ecuación (residual `= 0`; `y1`, `y2` son y′, y″) y tenga `order` constantes independientes. Se escribe `y = …`. |
| `ans.direction([1, -2, 3])` | Vector director (cualquier múltiplo) | `match: 'parallel'`; con `{ match: 'same-direction' }` solo múltiplos positivos. |
| `ans.lineParam(['1 + 2t', '-t', '3 + t'], { param: 't' })` | Ecuaciones paramétricas de una recta | `match: 'line'`: cualquier parametrización de la MISMA recta. Solo puede usar el parámetro. |
| `ans.eq('y', '2x + 1')` | Ecuación | `'explicit'` exige `y = …`; `'implicit'` acepta ecuaciones equivalentes. |
| `ans.interval('(-inf, 2] U (3, inf)')` | Intervalos | También `R`, `vacio`, `{2}`. |
| `ans.set(['2', '-3'])` / `ans.noSolution()` | Conjunto de soluciones | Sin importar el orden. `{ ordered: true }` para listas. |
| `ans.tuple(['2', '-3'])` | Punto o vector | `'angle'` para ⟨a, b⟩. `match`: `'exact'` (por omisión), `'parallel'`, `'same-direction'`, `'line'`. |
| `ans.complex('3', '-2')` | Complejo a + bi | |
| `ans.matrix([['1','2'],['3','4']])` | Matriz | |
| `ans.choice(opciones, correcta)` | Opción múltiple | Las opciones se barajan solas. `ans.trueFalse(b)`. |
| `ans.multichoice(opciones, correctas)` | Selecciona todas las que apliquen | |
| `ans.order(pasos)` | Ordenar pasos | En el orden correcto; la app los baraja. |
| `ans.plotPoints(puntos, ventana)` / `ans.plotLine(expr, ventana)` | Marcar puntos o trazar una recta | |
| `ans.multi([['Vértice', spec], ['Eje', spec]])` | Varios campos | 2–4 partes. |

Cómo califica el motor (tenlo presente al elegir el tipo y redactar el enunciado):

- Las fracciones deben ir **reducidas**: `6/8`, `4/2` o `5/1` reciben «casi» (un reintento), también en `ans.num`.
- Con `ans.exact` (raíces, π, e, logaritmos), un decimal recibe «casi: escribe el valor exacto».
  Si quieres aceptar decimales, pide redondeo y usa `ans.rounded`.
- `ans.set`: pasa `{ label: 'x' }` (o `t`, r`\theta`…) para que la respuesta se muestre como $x = 2, -3$.
  El estudiante puede escribir `±`. «No tiene solución» es `ans.noSolution({ label: 'x' })`.
- `ans.antiderivative`: la constante puede llamarse `C`, `c`, `K` o `k`; sin ella recibe «casi».
- `form: 'single-fraction'` es estricta (`1 + 1/x` no pasa); `'factored'` exige al menos tantos factores
  como tu expresión y que ninguno tenga un factor común sin extraer: escribe TU respuesta totalmente factorizada.
- `ln|x|` se escribe `ln(abs(x))` en sintaxis del motor (y `\ln|x|` en LaTeX).
- Una respuesta equivalente pero definida en un dominio menor (p. ej. `ln(x)` cuando la correcta es
  `ln(abs(x))`) recibe «casi».

Trampas detectadas en el piloto (léelas):

- `ans.eq` en modo `'implicit'` acepta cualquier ecuación equivalente, incluidos múltiplos y la propia forma
  del enunciado. Si la tarea es REESCRIBIR una ecuación en una forma concreta (p. ej. «forma general
  $Ax + By + C = 0$ con enteros»), pide los coeficientes con `ans.multi`, o usa `'explicit'` (`y = …`).
- `ans.plotLine` acepta cualquier par de puntos de la recta: no lo uses si el enunciado ya da dos puntos
  (bastaría copiarlos). Da la ecuación, o la pendiente y un punto.
- `unit` (en `ans.num`, `ans.frac`…) es **texto plano** corto: `'km/h'`, `'cm²'`, `'kilómetros'`. Sin LaTeX.
- En opción múltiple, todos los distractores deben ser incorrectos SIEMPRE: comprueba que ninguno coincida
  con la respuesta correcta para ningún valor de los parámetros (el constructor rechaza opciones repetidas,
  pero no detecta dos opciones distintas que valgan lo mismo, como `\frac{2}{4}` y `\frac{1}{2}`).
- Las pistas deben servir para el ejercicio generado: no menciones casos (exponentes negativos, fracciones…)
  que ese ejercicio no tiene.
- `form` admite UN solo valor: elige la exigencia más importante para la tarea.
- La expresión de la respuesta se le muestra al estudiante (con `tex`): escríbela LIMPIA, como la escribirías
  en el pizarrón — sin `1*`, sin `^1`, sin factores negativos sueltos (`a - 3x^3*b`, no `a + (-3x^3)*b`).
- En LaTeX deja un espacio después de un comando si sigue una letra: `\pi x`, no `\pix`.

Las expresiones de las respuestas van en **sintaxis del motor**: `3x^2 - sin(2x)/(x+1)`,
`sqrt(2)/2`, `5pi/6`, `e^(2x)`, `ln(abs(x))`, `log_2(x)`, `abs(x - 1)`, `root(3, x)`.
Constrúyelas con `ex.*`, `Poly#toExpr()`, `Frac#toExpr()`; para mostrarlas, `tex(expr)`.

### Trampas (`traps`): errores típicos con su mensaje

`Problem.traps` lista errores previstos del estudiante con una explicación a medida (es lo que ve en lugar
del mensaje genérico). El arnés exige que cada trampa califique **incorrecta** y que su mensaje sea RichText válido:

```ts
traps: [
  { answer: String(a * b), message: r`Multiplicaste los exponentes: $x^a \cdot x^b = x^{a+b}$.` },
  { answer: ex.neg(res),   message: 'Cuida el signo: al pasar restando cambia.' },
],
```

- La respuesta es lo que TECLEARÍA el estudiante (cadena, o la forma de `StudentAnswer` del tipo de respuesta).
- Si la trampa coincide con la respuesta correcta para alguna semilla (p. ej. a = b), no la incluyas en ese caso.
- Máximo 8; las que no se enumeran caen en el diagnóstico automático (`diagnoseWrong`: signo, factor,
  recíproco, derivada/antiderivada, complemento de intervalo, transpuesta, conjugado…).
- `checkProblem(problem, answer)` (en `@/content/kit`) califica y añade el mensaje de la trampa o del diagnóstico.

### Solución paso a paso (`step`)

La solución es lo que más enseña: es el «ejemplo resuelto» de la lección y lo que el estudiante
lee cuando falla. De 2 a 6 pasos; cada uno dice **qué se hace y por qué** (`text`) y muestra el
resultado (`math`). El último paso llega a la respuesta final.

```ts
solution: [
  step(r`Identifica las coordenadas: $(x_1, y_1) = ${fmt.point(x1, y1)}$ y $(x_2, y_2) = ${fmt.point(x2, y2)}$.`),
  step(r`Sustituye en la fórmula de la pendiente.`, r`m = \frac{${y2} - ${fmt.paren(y1)}}{${x2} - ${fmt.paren(x1)}}`,
       { prompt: r`¿Cuánto vale $y_2 - y_1$?`, answer: ans.num(y2 - y1) }),
  step(r`Simplifica la fracción.`, r`m = ${fmt.frac(dy, dx)}`),
],
```

- En ejercicios de 3 o más pasos, pon `ask` en al menos un paso intermedio: un resultado parcial
  que el estudiante pueda calcular. Así funcionan la práctica guiada (para quien aprende haciendo)
  y la verificación de proceso (anti-trampas).
- `hints`: 1–2 pistas graduales que orientan sin dar la respuesta.
- `seconds`: tiempo realista para alguien que ya domina el tema (30–240).
- `calc: true` solo si la aritmética es pesada (decimales, problemas aplicados).

### Oráculo (`oracle`) — obligatorio cuando aplique

El arnés comprueba numéricamente y de forma independiente que tu respuesta es correcta:

```ts
oracle: { kind: 'derivative', f: 'x^2*sin(x)' }                    // la respuesta es f′ (expresión)
oracle: { kind: 'derivative', f: 'x^2*sin(x)', at: 2 }             // la respuesta es el número f′(2)  (order: 2 → f″)
oracle: { kind: 'derivative', f: 'x^2*y^3', var: 'y' }             // derivada parcial respecto a y
oracle: { kind: 'antiderivative', f: '3x^2' }                       // la derivada de la respuesta es f
oracle: { kind: 'integral', f: 'x^2', a: 0, b: 2 }                  // la respuesta es ∫₀² f
oracle: { kind: 'limit', f: '(x^2-1)/(x-1)', at: 1 }                // la respuesta es el límite
oracle: { kind: 'roots', lhs: 'x^2 - 5x + 6', rhs: '0' }            // cada solución satisface la ecuación
oracle: { kind: 'value', expr: '3x^2 - 1', at: { x: 2 } }           // la respuesta es ese valor
oracle: { kind: 'equiv', expr: '(x^2-1)/(x-1)' }                    // simplificar/factorizar: equivalente al original
```

Oráculos de cálculo (todos admiten `part` en respuestas `multi` y `component` para apuntar a una
componente de una tupla o a un elemento de una matriz, contado desde 0 por filas):

```ts
oracle: { kind: 'partial', f: 'x^3*y', wrt: ['x', 'y'] }                      // parcial mixta (expresión)
oracle: { kind: 'partial', f: 'x^3*y', wrt: ['x'], at: { x: 2, y: 1 } }       // ... o su valor en un punto
oracle: { kind: 'multi-integral', f: 'x*y', vars: ['y', 'x'], limits: [['x^2', 'x'], [0, 1]] }  // vars[0] es la interior
oracle: { kind: 'sum', term: '1/n^2', from: 1, to: 'inf' }                    // suma numérica (divergente → ans.special)
oracle: { kind: 'ode', residual: 'y1 - 3y', order: 1, initial: [{ x: 0, order: 0, value: 2 }] }  // solución particular
oracle: { kind: 'taylor', f: 'ln(x)', at: 1, degree: 3 }                      // polinomio de Taylor
oracle: { kind: 'tangent', f: 'x^2 + y^2', at: { x: 1, y: 2 } }               // recta/plano tangente (ecuación o z = …)
oracle: { kind: 'tangent', implicit: 'x^2 + y^2 - 2', at: { x: 1, y: 1 } }    // tangente a una curva/superficie implícita
oracle: { kind: 'implicit', relation: 'x^2 + y^2 - 25', wrt: 'x' }            // dy/dx sobre la curva (con ans.implicit); ∂z/∂x: dep: 'z'; y″: order: 2
oracle: { kind: 'through', points: [{ x: 2, y: 1 }, { x: -1, y: 3 }] }        // la ecuación (o recta paramétrica) pasa por los puntos
oracle: { kind: 'sign', expr: '(x-2)/(x-3)', is: '>=0', within: '[0, 10]' }   // dónde f es >0, <0, >=0 o <=0 (intervalo EXACTO)
oracle: { kind: 'domain', f: 'sqrt(x-1)/(x-5)' }                              // dominio exacto, con extremos abiertos/cerrados
oracle: { kind: 'power-series', coef: '1/n', center: 0, from: 1 }             // intervalo (o radio) de convergencia, extremos incluidos
oracle: { kind: 'critical', f: 'x^2 - 2x + y^2', vars: ['x', 'y'] }           // el punto/valores dados anulan el gradiente
oracle: { kind: 'on-curve', expr: 'y - x^2' }                                  // los puntos o la curva graficados cumplen expr = 0
```

El oráculo `ode` sin `initial` pide solución general (rango de las constantes = `order`). `sign`, `domain` y
`power-series` comparan el conjunto con un barrido denso y una búsqueda de raíces y polos: la respuesta debe ser
el conjunto EXACTO, con sus extremos. Para `power-series` los extremos solo se comprueban cuando la serie
numérica los decide con claridad.

Ponlo siempre que la respuesta sea una derivada, antiderivada, integral, límite, solución de una
ecuación, valor de una expresión o una forma equivalente. En respuestas `multi`, usa `part` (índice de
la parte). Los oráculos solo aplican a respuestas `number`, `set` y `expr`; para puntos, ecuaciones,
intervalos o gráficas no hay oráculo, así que ahí la verificación a mano es todavía más importante.

---

## 4. Figuras

- `graph`: ventana `x`, `y` ajustada a lo que importa; `fns` con colores; `points` (con `open`
  para huecos), `vlines`/`hlines` punteadas para asíntotas, `areas` para regiones, `segments`
  (con `arrow` para vectores), `labels`, `arcs`. `equalAspect: true` para círculos y ángulos;
  `piTicks: true` en trigonométricas; `axes: false` para diagramas (triángulos…).
- `numberline`, `table`, `space` (3D). Ver `types.ts`.
- `alt` obligatorio: descripción llana de lo que se ve (también la lee el narrador).
- Exploraciones (`explore`): cada parámetro se llama con UNA sola letra (el motor leería `du` como `d·u`)
  que no sea `x`, `y`, `t`, `e` ni `i` (usa `a`, `b`, `c`, `h`, `k`, `m`, `n`, `p`…). La ventana debe contener todos los puntos y rótulos para
  CUALQUIER valor de los deslizadores (el arnés prueba el mínimo, el máximo y el valor inicial).
- Las figuras de los ejercicios deben coincidir con los números generados (constrúyelas con las
  mismas variables). No reveles la respuesta en la figura.

---

## 5. Validación (no entregues sin esto)

```bash
TOPIC=<unidad>/<tema> npx vitest run tests/content/validate.test.ts     # un tema (o varios separados por comas)
UNIT=<unidad> npx vitest run tests/content/validate.test.ts             # la unidad completa (falla si falta algún tema)
SAMPLE=<unidad>/<tema> LEVEL=2 N=3 npx vitest run tests/content/sample.test.ts   # imprime ejercicios de muestra (VARIANT=…, SEED=…, COMPACT=1 solo enunciado y respuesta)
VERBOSE=1 TOPIC=<unidad>/<tema> npx vitest run tests/content/validate.test.ts   # resumen: variantes, tipos de respuesta, % con oráculo
```

Antes de entregar, pasa el arnés una vez con más semillas para cazar ramas raras del generador:
`SEEDS=120 TOPIC=<unidad>/<tema> npx vitest run tests/content/validate.test.ts`.

Y los tipos, que el arnés NO revisa (deben quedar sin errores en tus archivos):

```bash
npx tsc --noEmit 2>&1 | grep "src/content/<unidad>/"
```

El arnés genera cientos de ejercicios por tema y revisa, entre otras cosas, que la respuesta
correcta sea aceptada, que respuestas equivocadas sean rechazadas, que todo el LaTeX compile,
que no aparezcan `undefined`, `NaN`, `1x`, `+ -`, que los oráculos coincidan y que haya variedad.

Además, **lee tú mismo** al menos 3 ejercicios de muestra por variante y pregúntate:
¿el enunciado se entiende sin contexto?, ¿resolví a mano y coincide?, ¿la solución explica o solo
calcula?, ¿algún número es feo sin necesidad?

## 6. Chuleta del kit (`@/content/kit`)

`fmt.*` produce **LaTeX para mostrar**; `ex.*` produce **sintaxis del motor para respuestas**;
`tex(expr)` convierte sintaxis del motor en LaTeX. Todas aceptan `number | Frac`.

**Azar (`rng`)** — `rng.int(a, b)` · `rng.intNZ(a, b, exclude?)` (≠ 0) · `rng.pick(lista)` ·
`rng.pickN(lista, n)` · `rng.shuffle(lista)` · `rng.bool(p?)` · `rng.sign()` ·
`rng.distinctInts(n, a, b, exclude?)` · `rng.decimal(a, b, decimales)`.

**Enteros** — `gcd` · `lcm` · `isPrime` · `primeFactors(72)`→`[[2,3],[3,2]]` · `divisors` ·
`isPerfectSquare` · `simplifySqrt(72)`→`{coef: 6, radicand: 2}` · `simplifyRoot(54, 3)` · `factorial` ·
`comb(n, k)` · `perm(n, k)` · `roundTo(x, d)` · `mod(a, n)`.

**`Frac`** (racional exacto, inmutable) — `Frac.of(6, -8)` (= −3/4) · `Frac.from('3/4')` ·
`add sub mul div neg inv pow abs sign cmp equals isInt isZero toNumber` · `.n` `.d` ·
`toLatex()`→`-\frac{3}{4}` · `toExpr()`→`-3/4`.

**`Poly`** (polinomio en una variable, inmutable) — `Poly.of(1, -3, 2)` (x² − 3x + 2) ·
`Poly.fromRoots([1, 2], lead)` · `Poly.x()` · `Poly.constant(c)` · `Poly.monomial(c, k)` ·
`degree` `lead` `coef(k)` (coeficiente de xᵏ) `coefs()` y `coefNums()` (en orden DESCENDENTE) · `add sub mul scale neg pow compose` ·
`eval(x): Frac` `evalNum(x)` · `deriv()` `integ()` · `divmod(d)`→`{q, r}` · `rationalRoots()` ·
`rootMultiplicities()` · `discriminant()` · `toLatex('x')`→`x^{2} - 3x + 2` · `toExpr('x')`→`x^2 - 3x + 2`.
`quadraticRoots(a, b, c)`→`{ kind: 'rational'|'irrational'|'double'|'complex', roots: [{ latex, expr, value?, re?, im? }] }`.

**`fmt` (LaTeX)** — `num(-3.5)` · `paren(-3)`→`(-3)` · `signed(-3)`→`- 3` · `coef(-1, 'x')`→`-x` ·
`terms([[3,'x^{2}'],[-1,'x'],[5,'']])`→`3x^{2} - x + 5` · `linear(2, -3, 't')`→`2t - 3` ·
`quadratic(1, 0, -4)`→`x^{2} - 4` · `frac(6, -8)`→`-\frac{3}{4}` · `fracRaw('x+1', '2')` ·
`sqrt(72)`→`6\sqrt{2}` · `sqrtFrac(8, 9)`→`\frac{2\sqrt{2}}{3}` · `pi(5, 6)`→`\frac{5\pi}{6}` ·
`deg(30)`→`30^\circ` · `point(2, -3)`→`(2, -3)` · `vec(1, -2, 3)`→`\langle 1, -2, 3 \rangle` ·
`set([1, 2])` · `interval('-inf', 2, false, true)`→`(-\infty, 2]` · `union(a, b)` · `dec(3.1, 3)`→`3.100` ·
`money(1250)` · `thousands(12500)` · `list(['a','b','c'])`→`a, b y c`.

**`ex` (sintaxis del motor)** — mismos nombres y semántica: `ex.terms([[3,'x^2'],[-1,'x'],[5,'']])`→`3x^2 - x + 5` ·
`ex.frac(6, -8)`→`-3/4` · `ex.coef(Frac.of(1, 2), 'x')`→`(1/2)x` · `ex.sqrt(72)`→`6sqrt(2)` ·
`ex.pi(5, 6)`→`5pi/6` · `ex.interval('-inf', 2, false, true)`→`(-inf, 2]` · `ex.union(a, b)`→`a U b`.

**Trigonometría exacta** — `trigExact('sin', 1, 3)`→`{ defined, value, latex: '\frac{\sqrt{3}}{2}', expr: 'sqrt(3)/2' }`
(ángulo nπ/d con d ∈ {1, 2, 3, 4, 6}) · `SPECIAL_ANGLES` (`{n, d, deg}`) · `degToPiFrac(150)`→`Frac 5/6`.

**Motor** — `tex(expr)` · `evaluate(expr, { x: 2 })` · `diff(expr, 'x')` + `toExpr(nodo)` (derivada simbólica) ·
`simplify` · `equivalent(a, b)` · `nDeriv(f, x)` · `nIntegrate(f, a, b)` · `nLimit(f, at)` · `formatNumber(n)`.

**Texto** — `NAMES` (40 nombres) · `plural(3, 'manzana')`→`3 manzanas` · `capitalize`.

## 7. Lista final

- [ ] `id` = ruta; `goal` del currículo respetada.
- [ ] Cuatro bloques de lección genuinamente distintos; guion auditivo sin símbolos.
- [ ] 2–4 variantes; tres niveles con sentido; sin casos degenerados.
- [ ] `form` en tareas de simplificar/factorizar/desarrollar; `oracle` donde aplique.
- [ ] Soluciones con el porqué de cada paso y al menos un `ask` en ejercicios largos.
- [ ] Arnés en verde y muestras leídas.
