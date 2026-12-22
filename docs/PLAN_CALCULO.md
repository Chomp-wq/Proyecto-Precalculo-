# Plan para la versión 2.0: Cálculo

La 1.0 publica solo **Precálculo** (188 temas). El contenido de cálculo se pausó el 2026-12-02 para
ahorrar uso; este documento dice exactamente qué falta y cómo retomarlo.

## Estado al pausar

- **Hecho (piloto):** 6 temas de `reglas-derivacion` — `potencia`, `suma-multiplo`,
  `exponencial-natural`, `producto`, `cociente`, `trigonometricas`. Pasan el arnés con 120 semillas.
- **Pendiente:** 177 temas en 36 paquetes (lista abajo). Los lotes de contenido se detuvieron antes de
  empezar cualquier paquete de cálculo, así que no hay archivos de cálculo a medias.
- La interfaz y los motores ya soportan los cuatro cursos: solo están ocultos por configuración.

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

## Al terminar el contenido

1. Validación completa del cálculo:
   `UNIT=limites,continuidad,derivada,… SEEDS=120 npx vitest run tests/content/validate.test.ts`
   y `COVERAGE=strict npx vitest run tests/content/coverage.test.ts`.
2. Habilita los cursos en `src/config/release.ts` (`courses`) y sube `version` a `2.0.0` en
   `package.json` (Android toma de ahí `versionName` y `versionCode`).
3. Añade la sección `## [2.0.0]` a `CHANGELOG.md`; revisa los textos de «Llega en la versión 2.0».
4. Pruebas (`npx vitest run`), recorrido E2E (`npm run e2e`) y APK; etiqueta `v2.0.0`.

Para desarrollar con todo el contenido visible sin cambiar la configuración:
`VITE_DOMINIO_COURSES=all npx vite`.

## Hallazgos de los pilotos que conviene resolver antes

- No hay una forma de respuesta que exija «una sola fracción con numerador desarrollado»
  (`ExprForm`); en `cociente` se usó `single-fraction`.
- Los oráculos solo cubren respuestas `number`, `set` y `expr`: las ecuaciones de rectas, planos y
  las respuestas gráficas dependen de la verificación a mano.
- En cálculo multivariable, las derivadas parciales usan `oracle: { kind: 'derivative', var: 'y' }`.

## Paquetes pendientes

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
