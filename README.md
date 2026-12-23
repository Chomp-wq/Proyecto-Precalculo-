# Dominio

App Android **gratuita y sin conexión** para aprender precálculo y cálculo, inspirada
en sistemas de aprendizaje adaptativo como ALEKS pero pensada para mejorarlos:

- **Se adapta a tu forma de aprender.** Al empezar respondes un cuestionario de estilo (visual,
  auditivo, lectura y escritura, práctico) y de cómo prefieres combinar teoría y práctica. Cada tema se
  presenta empezando por tu forma principal, y la app ajusta tu perfil con lo que de verdad te funciona.
- **No repite lo que ya sabes.** Una evaluación inicial adaptativa te ubica en el mapa de conocimiento;
  solo se te ofrecen temas cuyos prerrequisitos ya dominas.
- **No se puede avanzar haciendo trampa.** Ejercicios distintos cada vez, respuestas abiertas con
  teclado matemático propio, anulación del ejercicio si sales de la app, capturas de pantalla
  bloqueadas, verificaciones de proceso y comprobaciones periódicas de lo aprendido.
- **Tus datos son tuyos.** Sin cuentas ni servidor: todo el progreso vive en el teléfono.

## Versiones

| Versión | Contenido | Estado |
| --- | --- | --- |
| **1.0** | Precálculo completo: 188 temas en 23 unidades | Incluida en la 2.2 |
| **2.0** | + Cálculo diferencial (65 temas), integral (74) y multivariable (44): 371 temas en 46 unidades | Incluida en la 2.2 |
| **2.1** | Adaptación con resultados reales: formato, memoria, ritmo, errores que se repiten y ejercicios guiados | Incluida en la 2.2 |
| **2.2** | Preparación de exámenes con simulacro, avance protegido, borrador, recordatorio y revisión completa de errores | Actual |

Detalle en [CHANGELOG.md](CHANGELOG.md).

## Proyecto hermano: Math Royale

En [`juego/`](juego/README.md) está **Math Royale**, un videojuego Android de estrategia en tiempo
real con cartas: armas tu mazo con cartas inspiradas en funciones y resuelves retos de precálculo para
ganar energía. Se juega contra el bot o entre dos personas en el mismo teléfono. Es un proyecto
independiente con su propio APK.

## Instalar

Descarga el APK de la página de *Releases* del repositorio e instálalo en Android 7.0 o superior
(hay que permitir la instalación desde esta fuente).

## Desarrollo

Requisitos: Node 22, JDK 21 y el SDK de Android (plataforma 36).

```bash
npm ci
npx vite                         # app en el navegador (http://127.0.0.1:5173)
npx vitest run                   # todas las pruebas
npx tsc --noEmit                 # tipos
npx vite build && npx cap sync android && (cd android && ./gradlew assembleDebug)   # APK de depuración
```

Los cursos que entran en una compilación los decide `src/config/courses.ts` (por omisión, los cuatro).
Para compilar solo algunos: `VITE_DOMINIO_COURSES=precalculo,diferencial npx vite`.

### Contenido

Cada tema es un archivo `src/content/<unidad>/<tema>.ts` con una lección en cuatro versiones y un
generador de ejercicios. La guía para escribirlos está en [docs/GUIA_CONTENIDO.md](docs/GUIA_CONTENIDO.md)
y el arnés de validación los comprueba automáticamente:

```bash
UNIT=plano npx vitest run tests/content/validate.test.ts         # valida una unidad
SAMPLE=plano/pendiente npx vitest run tests/content/sample.test.ts   # imprime ejercicios de muestra
```

### Estructura

| Ruta | Qué contiene |
| --- | --- |
| `src/curriculum/` | Mapa curricular (unidades, temas, prerrequisitos) y cuestionario de estilo |
| `src/core/math/` | Motor matemático: intérprete, LaTeX, equivalencia y calificación de respuestas |
| `src/core/gen/` | Herramientas para generar ejercicios (azar con semilla, fracciones, polinomios) |
| `src/core/engine/` | Motor de aprendizaje: evaluación, dominio, repaso, perfil e integridad |
| `src/content/` | Contenido de los temas |
| `src/content-ui/`, `src/ui/`, `src/app/` | Interfaz: fórmulas, gráficas, teclado matemático y pantallas |
| `android/` | Proyecto Android (Capacitor) con los plugins nativos de integridad y de actualización web (`LiveUpdatePlugin`) |

## Publicar una versión

1. Actualiza `version` en `package.json` y añade su sección en `CHANGELOG.md`.
2. Crea una sola vez el almacén de claves de firma y guárdalo en un lugar seguro (si se pierde, la app
   ya no se podrá actualizar):
   ```bash
   keytool -genkeypair -v -keystore dominio.jks -alias dominio -keyalg RSA -keysize 4096 -validity 10000
   base64 -w0 dominio.jks   # copia el resultado
   ```
3. En GitHub → *Settings* → *Secrets and variables* → *Actions*, crea los secretos
   `DOMINIO_KEYSTORE_BASE64`, `DOMINIO_KEYSTORE_PASSWORD`, `DOMINIO_KEY_ALIAS` y `DOMINIO_KEY_PASSWORD`.
4. Crea y sube la etiqueta (`git tag v1.0.0 && git push origin v1.0.0`). El flujo
   `.github/workflows/release.yml` prueba, compila, firma y publica el APK y el AAB.

## Actualizaciones automáticas

Dominio se actualiza sola: el estudiante instala el APK una vez y cada versión nueva del código web (JS, CSS,
contenido) llega cuando hay internet, sin reinstalar. Sin conexión no pasa nada: se usa lo ya instalado.
Nunca se recarga la pantalla en uso: el paquete se descarga, se verifica y se estrena la **próxima vez que se abra
la app** (aviso: «Actualización lista: se aplicará la próxima vez que abras la app»). En Ajustes hay «Buscar
actualizaciones» y el interruptor «Actualizar automáticamente» (activado por omisión). Se busca al abrir y al volver,
como máximo cada 6 h.
Las medidas de integridad se respetan: una actualización jamás anula ni reinicia un ejercicio ni el progreso
(el aviso no sale mientras haya un ejercicio en pantalla).

**Publicar una actualización web** (no necesita APK ni secretos de firma):

1. Sube `version` en `package.json` (semver) y haz *commit*.
2. Crea y sube la etiqueta: `git tag dominio-web-v<versión> && git push origin dominio-web-v<versión>`.
   El flujo `.github/workflows/ota.yml` prueba, compila, arma `bundle-<versión>.zip` + `manifest.json` y los sube con
   `gh release upload --clobber` a la release fija `dominio-ota` (prerelease, se crea sola la primera vez). La etiqueta
   debe coincidir con la versión de `package.json` o el flujo falla. También se puede lanzar a mano (*Run workflow*).
3. Probar el paquete en local: `npx vite build && node tools/ota/bundle.mjs dominio` (deja la salida en `ota-out/dominio/`).

**Cuándo hace falta un APK nuevo:** cuando cambia el código nativo (plugins, permisos, `AndroidManifest`, `MainActivity`,
versión de Capacitor). Entonces sube `nativeMin` en `ota.json` al `versionCode` del APK nuevo
(mayor·10000 + menor·100 + parche). Los teléfonos con un APK más viejo no descargan ese paquete: muestran «Hay una
versión nueva que requiere instalar la app» con el enlace a la release. Un APK nuevo siempre descarta lo descargado y
vuelve a su web integrada.

**Seguridad y límites**
- Solo HTTPS y solo `github.com`, `objects.githubusercontent.com` y `release-assets.githubusercontent.com` (redirecciones solo entre ellos); el manifiesto debe
  venir de las releases de este repo. El nativo repite estas comprobaciones, no solo el JavaScript.
- Se verifican `app`, `sha256` y tamaño; el zip debe traer `index.html` en la raíz y no puede tener rutas con `..`,
  absolutas ni fuera de su carpeta (zip slip), ni pasar de 150 MB (400 MB descomprimido).
- **Reversión automática:** si la versión nueva no llama a `ready()` en 15 s, el siguiente arranque vuelve a la anterior
  que funcionaba (o a la integrada) y marca la mala para no volver a bajarla. Se conservan como máximo 2 versiones.
- **Límite conocido:** la confianza es la de TLS + la cuenta de GitHub del repo (sin firma propia del paquete); quien pueda
  escribir en las releases puede publicar código. Protege esa cuenta con verificación en dos pasos.
- El progreso del estudiante vive en el almacenamiento del dispositivo y la actualización no lo toca.

## Licencia de terceros

KaTeX (MIT), React (MIT), Capacitor (MIT), Lucide (ISC).
