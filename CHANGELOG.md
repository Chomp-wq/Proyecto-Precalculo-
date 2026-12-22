# Cambios

Formato: cada versión empieza con `## [versión] — fecha — nombre`.
El flujo de publicación (`.github/workflows/release.yml`) usa la sección de la versión como notas.

## [2.0.0] — 2026-12-22 — Cálculo

Se suman los tres cursos de cálculo: la app pasa de 188 a **371 temas** en 46 unidades.

### Contenido
- **Cálculo diferencial** (65 temas): límites, continuidad, la derivada y sus reglas, derivación implícita y logarítmica,
  razones de cambio, análisis de funciones, optimización y antiderivadas.
- **Cálculo integral** (74 temas): la integral, áreas y volúmenes, técnicas de integración, otras aplicaciones, curvas
  paramétricas y polares, ecuaciones diferenciales de primer y segundo orden, series y series de Taylor.
- **Cálculo multivariable** (44 temas): geometría del espacio, funciones vectoriales, derivadas parciales, gradiente y
  optimización, integrales múltiples y cálculo vectorial hasta los teoremas de Stokes y de la divergencia.
- Cada tema trae lección en cuatro versiones y ejercicios al azar, con las mismas comprobaciones automáticas que precálculo.

### Motor matemático
- Acepta toda respuesta correcta cuando hay muchas: soluciones generales de ecuaciones diferenciales, funciones
  potenciales, vectores directores, rectas paramétricas y derivadas implícitas iguales sobre la curva.
- Explica el error probable («parece que cambiaste un signo») sin dar la respuesta, y avisa cuando solo faltan paréntesis.
- Límites y derivadas numéricas más fiables: resuelve cocientes 0/0 difíciles y límites lentos como 1/ln n, con los que se
  comprueban los ejercicios.

### Figuras y lectura
- Superficies, curvas y regiones en 3D que se giran con el dedo y abren desde un ángulo donde se entienden.
- Las tablas se acomodan al ancho del teléfono y avisan cuando se pueden deslizar.
- La puntuación ya no se separa de la fórmula al cambiar de renglón.

### Herramientas y estudio
- **Laboratorio**: graficador con tangentes, áreas, sumas de Riemann y superficies en 3D. Se bloquea durante las evaluaciones.
- Teclado con secante, cosecante, cotangente, hiperbólicas y constantes; glosario y tarjetas de memoria en el formulario.
- Mapa: «qué me falta para llegar a este tema». Inicio: meta diaria y «Corrige tus errores».
- «Mis apuntes», lectura en voz alta con el párrafo resaltado, tamaño de letra ajustable y respaldo del avance con un código.
- Evaluación inicial de 25 a 35 preguntas, según los cursos de tu meta.
- Quien ya tenía la app ve en Inicio un aviso para agregar los cursos nuevos a su meta; el avance no cambia.

## [1.0.0] — 2026-12-02 — Precálculo

Primera versión pública. Incluye el curso completo de **Precálculo**; el cálculo llega en la 2.0.

### Contenido
- 188 temas de precálculo en 23 unidades: números reales, exponentes y radicales, polinomios,
  expresiones racionales, ecuaciones, desigualdades, plano cartesiano, funciones, transformaciones,
  funciones polinomiales, números complejos, funciones racionales, exponenciales y logaritmos,
  trigonometría (triángulos, funciones y analítica), sistemas, matrices, coordenadas polares y
  paramétricas, vectores, cónicas, sucesiones y series, conteo y probabilidad.
- Cada tema tiene una lección en cuatro versiones (visual, auditiva, de lectura y práctica), fórmulas,
  errores comunes y ejercicios generados al azar con solución paso a paso.

### Aprendizaje adaptativo
- Cuestionario inicial de estilo de aprendizaje; la app ajusta el perfil con los resultados reales.
- Evaluación inicial adaptativa (máximo 30 preguntas) para no repetir lo que ya se sabe.
- Mapa de conocimiento con prerrequisitos: solo se ofrecen los temas para los que ya hay bases.
- Dominio por rachas de aciertos, repaso espaciado y comprobaciones periódicas de conocimiento.

### Actualizaciones
- Actualizaciones automáticas por internet (OTA): el código web nuevo se descarga solo, se verifica (sha256, tamaño, zip seguro,
  solo GitHub por HTTPS) y se estrena la próxima vez que se abre la app, sin APK nuevo; con reversión automática si falla.

### Contra las trampas
- Ejercicios distintos cada vez y respuestas abiertas con teclado matemático propio (sin pegar texto).
- Salir de la app, la multiventana o un intento de captura anulan el ejercicio en curso.
- Capturas y grabación de pantalla bloqueadas; texto no seleccionable.
- Verificaciones de proceso («muéstranos cómo lo hiciste») ante aciertos sospechosamente rápidos.
- Progreso firmado contra manipulación y reloj resistente a cambios manuales de fecha.

### Privacidad
- Funciona sin conexión. Sin cuentas, sin servidor: el progreso se queda en el dispositivo.
