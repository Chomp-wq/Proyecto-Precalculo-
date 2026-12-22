# Cálculo (versión 2.0): cómo se construyó

La 1.0 publicó solo **Precálculo** (188 temas). La 2.0 suma los tres cursos de cálculo (183 temas):
**371 temas en 46 unidades**. Este documento explica cómo se escribió ese contenido, cómo se comprueba
y cómo repetir el proceso para corregirlo o ampliarlo.

## Estado

- **Escritos los 36 paquetes** (177 temas) más los 6 temas del piloto de `reglas-derivacion`.
- Cada paquete tuvo un autor, un revisor independiente y un repaso final a mano de los ejercicios sin
  comprobación automática y de las figuras.
- Los cuatro cursos están habilitados en `src/config/courses.ts`.

## Cómo se escribe el contenido

Cada paquete (4–6 temas de una unidad) pasa por dos agentes: un **autor** que escribe los temas
siguiendo `docs/GUIA_CONTENIDO.md` y los valida con el arnés, y un **revisor** independiente que
resuelve ejercicios a mano y corrige errores. Todo está automatizado en un flujo de Claude Code:

- `tools/contenido/packages.json` — los paquetes (id, unidad, curso, temas).
- `tools/contenido/notes.py` — notas específicas por unidad para los autores.
- `tools/contenido/build.py` — genera el flujo `.claude/workflows/contenido-dominio.js`
  (vuelve a ejecutarlo si cambias paquetes, notas o instrucciones).

Para lanzarlo, pídele a Claude Code que ejecute el flujo guardado `contenido-dominio` con estos
argumentos (cada flujo corre 2 agentes a la vez; lanza varios lotes en paralelo para ir más rápido):

```js
{ course: 'diferencial', shard: 0, of: 3, review: 'light' }   // y shard 1 y 2
{ course: 'integral', shard: 0, of: 3, review: 'light' }
{ course: 'multivariable', shard: 0, of: 2, review: 'light' }
```

- `review`: `'full'` (revisión matemática y pedagógica completa), `'light'` (solo corrección
  matemática: más barata; es la que se usó para cerrar la 1.0) o `'none'`.
- `model: '<id exacto>'` fija el modelo de autores y revisores. Lanza el flujo por su ruta
  (`scriptPath: '.claude/workflows/contenido-dominio.js'`), no por su nombre: dentro de una sesión el
  nombre puede quedarse con una copia vieja del archivo e ignorar los cambios. Comprueba el modelo en
  los registros de los agentes al arrancar.
- `only: ['limites-a', …]` lanza paquetes concretos; `resume: [ids]` retoma paquetes cuyo autor se
  interrumpió (aprovecha lo que haya en disco); `reports: { id: informe }` salta al revisor.
- Orden recomendado: diferencial → integral → multivariable (por los prerrequisitos).
- Costo aproximado observado: autor 300–550 mil tokens por paquete; revisor ligero 150–250 mil.

## Cómo se comprueba

1. Contenido por unidad (120 semillas por tema):
   `UNIT=limites,continuidad,derivada SEEDS=120 npx vitest run tests/content/validate.test.ts`
2. Que no falte ningún tema: `COVERAGE=strict npx vitest run tests/content/coverage.test.ts`.
3. Recorrido con los cuatro cursos en un navegador real: `node tests/e2e/cursos.mjs`.

Para probar con otros cursos sin cambiar la configuración: `VITE_DOMINIO_COURSES=precalculo npx vite`.

## Limitaciones conocidas

- No hay una forma de respuesta que exija «una sola fracción con numerador desarrollado» (`ExprForm`);
  en `cociente` se usó `single-fraction`.
- El oráculo `derivative` llega hasta la tercera derivada, y `taylor` rechaza funciones cuyas derivadas
  tengan más de 1000 caracteres.
- `ans.eq` no permite declarar dominios como r ≥ 0.
- Los ejercicios de opción múltiple no llevan oráculo: dependen de la revisión a mano.

## Paquetes

### Cálculo diferencial — 12 paquetes, 59 temas

| Paquete | Unidad | Temas |
| --- | --- | --- |
| `limites-a` | Límites | idea-limite, limites-graficos, leyes-limites, factorizacion, racionalizacion, laterales-partes |
| `limites-b` | Límites | infinitos, al-infinito, compresion, trigonometricos, epsilon-delta |
| `continuidad` | Continuidad | continuidad-punto, tipos-discontinuidad, continuidad-intervalos, parametros, valor-intermedio, limites-composicion |
| `derivada-a` | La derivada | pendiente-tangente, definicion, funcion-derivada, recta-tangente |
| `derivada-b` | La derivada | velocidad, grafica-derivada, derivabilidad |
| `reglas-derivacion` | Reglas de derivación | orden-superior, tangentes-reglas, cadena-potencias, cadena-general, cadena-combinada |
| `derivacion-avanzada-a` | Derivación implícita, logarítmica e inversas | implicita, tangente-implicita, logaritmicas, exponenciales-base-a |
| `derivacion-avanzada-b` | Derivación implícita, logarítmica e inversas | derivacion-logaritmica, trig-inversas, funcion-inversa, hiperbolicas |
| `aplicaciones-derivada` | Razones de cambio y aproximaciones | razones-ciencias, crecimiento-exponencial, razones-relacionadas-geometria, razones-relacionadas-triangulos, linealizacion, diferenciales |
| `analisis-funciones-a` | Análisis de funciones | puntos-criticos, extremos-absolutos, rolle-valor-medio, monotonia, primera-derivada, concavidad |
| `analisis-funciones-b` | Análisis de funciones | segunda-derivada, graficas-derivadas, lhopital, formas-indeterminadas, trazado-curvas |
| `optimizacion` | Optimización y antiderivadas | optimizacion-geometrica, optimizacion-aplicada, newton, antiderivadas, valor-inicial |

### Cálculo integral — 15 paquetes, 74 temas

| Paquete | Unidad | Temas |
| --- | --- | --- |
| `integral-definida-a` | La integral | sumatorias, area-aproximada, sumas-riemann, integral-areas, propiedades, tfc-parte1 |
| `integral-definida-b` | La integral | tfc-parte2, integrales-indefinidas, cambio-neto, sustitucion, sustitucion-definidas, logaritmos-inversas |
| `aplicaciones-integral-a` | Aplicaciones de la integral | area-entre-curvas, area-respecto-y, volumen-discos, volumen-arandelas |
| `aplicaciones-integral-b` | Aplicaciones de la integral | volumen-cascarones, secciones-transversales, trabajo, valor-promedio |
| `tecnicas-integracion-a` | Técnicas de integración | por-partes, por-partes-avanzada, trig-senos-cosenos, trig-tangente-secante, sustitucion-trigonometrica, fracciones-parciales-lineales |
| `tecnicas-integracion-b` | Técnicas de integración | fracciones-parciales-cuadraticos, estrategia, numerica, impropias-infinitas, impropias-discontinuas |
| `mas-aplicaciones-integral` | Más aplicaciones de la integral | longitud-arco, superficie-revolucion, presion-hidrostatica, centros-masa, economia-biologia, probabilidad |
| `parametricas-polares-calculo` | Cálculo con curvas paramétricas y polares | tangentes-parametricas, area-longitud-parametricas, tangentes-polares, area-polares, longitud-polares |
| `ecuaciones-diferenciales-a` | Ecuaciones diferenciales de primer orden | concepto-edo, campos-direccionales, euler, separables |
| `ecuaciones-diferenciales-b` | Ecuaciones diferenciales de primer orden | aplicaciones-separables, logistica, lineales-primer-orden, depredador-presa |
| `series-a` | Sucesiones y series infinitas | sucesiones-limite, monotonas-acotadas, series-concepto, series-geometricas, divergencia, integral-p |
| `series-b` | Sucesiones y series infinitas | comparacion, alternantes, absoluta-condicional, razon-raiz, estrategia |
| `series-potencias-a` | Series de potencias y de Taylor | radio-intervalo, funciones-como-series, derivar-integrar-series, taylor-maclaurin |
| `series-potencias-b` | Series de potencias y de Taylor | series-conocidas, binomial, polinomios-taylor, aplicaciones-series |
| `edo-segundo-orden` | Ecuaciones diferenciales de segundo orden | homogeneas, valor-inicial-frontera, no-homogeneas, vibraciones, soluciones-series |

### Cálculo multivariable — 9 paquetes, 44 temas

| Paquete | Unidad | Temas |
| --- | --- | --- |
| `espacio` | Geometría del espacio | interseccion-rectas-planos, distancias-espacio, cilindros-cuadricas, cilindricas-esfericas |
| `funciones-vectoriales` | Funciones vectoriales | curvas-espacio, derivadas-integrales, longitud-arco, curvatura, movimiento, componentes-aceleracion |
| `derivadas-parciales-a` | Derivadas parciales | funciones-varias-variables, curvas-nivel, limites-continuidad, parciales |
| `derivadas-parciales-b` | Derivadas parciales | parciales-orden-superior, plano-tangente, regla-cadena, implicita-multivariable |
| `gradiente-extremos` | Gradiente y optimización | gradiente-direccional, gradiente-aplicaciones, extremos-locales, extremos-absolutos, lagrange |
| `integrales-multiples-a` | Integrales múltiples | dobles-rectangulos, regiones-generales, cambio-orden, dobles-polares, aplicaciones-dobles |
| `integrales-multiples-b` | Integrales múltiples | area-superficie, triples, triples-cilindricas, triples-esfericas, jacobiano |
| `calculo-vectorial-a` | Cálculo vectorial | campos-vectoriales, linea-escalares, linea-vectoriales, conservativos, green, rotacional-divergencia |
| `calculo-vectorial-b` | Cálculo vectorial | superficies-parametricas, superficie-escalares, flujo, stokes, divergencia-gauss |
