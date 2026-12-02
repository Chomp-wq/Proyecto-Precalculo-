# Dominio — app para aprender precálculo y cálculo

App Android gratuita, sin conexión y adaptativa (estilo ALEKS, mejorada): evaluación inicial,
mapa de conocimiento con prerrequisitos, lecciones adaptadas al estilo de aprendizaje de cada
estudiante, práctica con ejercicios generados al azar y medidas contra las trampas.

## Stack

- TypeScript estricto + React 19 + Vite 8; pruebas con Vitest 5; KaTeX para las matemáticas.
- Empaquetado Android con Capacitor 8 (`android/`). Sin servidor: todo corre en el dispositivo.
- Alias de importación: `@/` → `src/`.

## Mapa del código

| Ruta | Qué contiene |
| --- | --- |
| `src/core/types.ts` | **Contrato central** (temas, lecciones, problemas, respuestas). No cambiar firmas a la ligera. |
| `src/curriculum/` | Mapa curricular (unidades, temas, prerrequisitos) y cuestionario de estilo. |
| `src/core/math/` | Motor matemático: parser, evaluación, equivalencia, verificación de respuestas. |
| `src/core/gen/` | Kit para generadores: RNG con semilla, `Frac`, `Poly`, formato LaTeX. |
| `src/core/engine/` | Motor de aprendizaje: espacio de conocimiento, evaluación adaptativa, dominio, repaso, perfil, integridad. |
| `src/content/<unidad>/<tema>.ts` | Contenido: una lección + un generador de problemas por tema. |
| `src/content-ui/` | Renderizado de contenido: texto enriquecido, figuras, teclado y campos de respuesta. |
| `src/ui/`, `src/app/` | Sistema de diseño, navegación y pantallas. |
| `src/platform/` | Puentes con el dispositivo (voz, ciclo de vida, almacenamiento, seguridad). |
| `tests/` | `core/` (unitarias), `content/` (arnés de validación de contenido), `ui/`, `e2e/`. |

## Comandos

```bash
npx vitest run tests/core/math        # pruebas de una carpeta
npx vitest run                        # todas las pruebas
npx tsc --noEmit                      # tipos (TS 7, tarda < 1 s)
npx vite build                        # compila la web a dist/
UNIT=plano npx vitest run tests/content   # valida el contenido de una unidad
npx cap sync android && (cd android && ANDROID_HOME=/opt/android-sdk gradle assembleDebug)   # APK de depuración
```

## Convenciones

- Identificadores en inglés; **todo texto visible y los comentarios en español (es-MX)**.
- El seno se escribe **sen** en pantalla (`\sen` en LaTeX); la entrada del estudiante acepta `sin` y `sen`.
- Punto decimal (no coma). Intervalos con `(-inf, 2]`, unión con `U`.
- LaTeX dentro de `.ts`: siempre con `String.raw` (alias `r`), nunca en cadenas normales.
- El contenido es determinista: `generate(rng, opts)` solo usa el `rng` recibido (nunca `Math.random` ni fechas).
- CSS: módulos CSS (`*.module.css`) con las variables de `src/ui/tokens.css`. Compatible con Chrome 90
  (sin anidamiento, `:has`, container queries, `color-mix` ni unidades `dvh`).
- Sin dependencias nuevas sin justificarlo.

## Reglas para agentes que trabajan en paralelo

Varios agentes editan este árbol al mismo tiempo. Para no pisarse:

1. Escribe **solo** dentro de las rutas que te asignaron. No toques `package.json`, `tsconfig.json`,
   `vite.config.ts`, `src/core/types.ts` ni `src/curriculum/` salvo que tu encargo lo diga.
   Si necesitas un cambio fuera de tu zona, descríbelo en tu informe final en vez de hacerlo.
2. No ejecutes comandos de git que cambien estado (`add`, `commit`, `checkout`, `stash`, `reset`, `push`).
3. No instales paquetes. Si falta una dependencia, repórtalo.
4. `npx tsc --noEmit` puede mostrar errores de archivos ajenos que están a medio escribir:
   corrige solo los de tus rutas (filtra la salida con `grep`).
5. `curl` y `wget` están bloqueados; no hacen falta.
6. Termina con un informe breve (≤ 250 palabras): qué construiste, API pública, resultado de las
   pruebas (números reales) y limitaciones o desviaciones conocidas. Si algo no funciona, dilo.
