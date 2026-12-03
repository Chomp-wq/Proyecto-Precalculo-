# Cambios

Formato: cada versión empieza con `## [versión] — fecha — nombre`.
El flujo de publicación (`.github/workflows/release.yml`) usa la sección de la versión como notas.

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
