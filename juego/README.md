# Math Royale

Videojuego Android (gratuito, sin conexión) de **estrategia en tiempo real con cartas** que enseña precálculo.
Dos bandos se enfrentan en un plano cartesiano de neón: el eje X es un río con dos puentes. Cada bando tiene un
**Origen** y dos **Vértices**. Resolver retos de precálculo te da energía, y saber matemáticas te da ventaja.

Se toman las *mecánicas* del género (mazos, colección, niveles, ligas, edificios, hechizos, coronas), pero el tema,
los nombres, el arte y los sonidos son propios.

## Cómo se juega

- **Energía** de 0 a 10 (1 punto cada 2.8 s; el doble en el último minuto y en el tiempo extra, con aviso en pantalla).
- **Retos de precálculo**: abajo siempre hay un reto con 4 opciones (polinomios, pendientes, vértices, ecuaciones,
  trigonometría exacta, logaritmos, exponentes, dominios, composición, inversas, valor absoluto, magnitud de vectores y
  determinantes). Acierto: +2 de energía (+3 con racha de 3). Fallo: se bloquea 4 s y se muestra la respuesta. Las
  respuestas son exactas y las verifican las pruebas.
- **Mazo de 8 cartas, mano de 4** y vista previa de la siguiente. Toca una carta y luego un punto de la arena, o
  **arrástrala**: mientras eliges se resalta la zona válida (y la ampliada).
- **Arena**: el río solo se cruza por los **dos puentes** (las unidades aéreas vuelan sobre él). El **Origen** empieza
  dormido y se activa (empieza a disparar) al recibir daño o al caer uno de tus Vértices. Al derribar un Vértice rival
  **se amplía tu zona de despliegue** en ese carril.
- **Coronas**: 1 por Vértice derribado; derribar el Origen vale 3 y gana al instante. A los 3 minutos gana quien tenga más
  coronas. Si hay empate: **tiempo extra** de 1 minuto en el que la siguiente corona gana; si sigue el empate, gana quien
  tenga menos daño en sus estructuras.
- **Contra el bot** (Fácil, Normal, Difícil) o **2 jugadores en el mismo teléfono**: el aparato queda en la mesa y el panel
  de arriba se dibuja girado 180°; cada uno tiene su mano, energía y reto, y pueden tocar a la vez.

## Cartas (18)

| Carta | Costo | Rareza | Rol |
| --- | --- | --- | --- |
| Puntos | 1 | Común | Enjambre de 3, cuerpo a cuerpo |
| Recta | 2 | Común | Corredora: solo ataca estructuras y edificios |
| Raíz | 2 | Común | A distancia barata, golpea tierra y aire |
| Asíntota | 2 | Común | Hechizo: ralentiza a los enemigos 7 s |
| Elipse | 3 | Común | Edificio: torreta defensiva (32 s) |
| Parábola | 3 | Especial | A distancia, daño en área con arco |
| Senoide | 3 | Especial | Aérea a distancia |
| Valor absoluto | 3 | Especial | Tanque ligero: devuelve 30 % del daño cuerpo a cuerpo |
| Derivada | 3 | Especial | Hechizo: acelera a tus unidades ×1.5 (6 s) |
| Traslación | 3 | Especial | Hechizo: empuja a los enemigos hacia atrás |
| Vector | 4 | Épica | Embiste: acelera y el primer golpe pega doble |
| Logaritmo | 4 | Épica | Tanque: comprime los golpes (máx. 24 por golpe) |
| Sucesión | 4 | Especial | Edificio generador: un Punto cada 4 s (26 s) |
| Integral | 4 | Épica | Hechizo: daño en área |
| Exponencial | 5 | Épica | Tanque: duplica vida y tamaño cada 4 s |
| Número π | 5 | Legendaria | Gira y golpea en círculo (daño en área) |
| Matriz | 6 | Épica | Tanque que solo ataca estructuras; al caer libera 3 Puntos |
| Infinito | 7 | Legendaria | Gigante aéreo lentísimo, golpea tierra y aire |

Cada carta explica su idea matemática en la ficha. Todo el equilibrio vive en la tabla `CARDS` (`src/core/cards.ts`).

## Mazos, colección y progresión

- **Colección**: todas las cartas, bloqueadas y desbloqueadas, con ficha de detalle (estadísticas por nivel).
- **Fichas de carta**: tocar cualquier carta (Colección, editor de mazos o elección de mazos en 2 jugadores) abre una ficha con descripción de juego, tabla de estadísticas (daño por segundo, alcance, objetivos, habilidad especial y «actual → siguiente nivel») e idea matemática; desde el editor se puede «Usar», «Cambiar» o «Mejorar».
- **3 ranuras de mazo** guardadas. En el editor tocas una carta del mazo y otra de la colección para cambiarlas (siempre
  quedan 8 cartas válidas, sin repetir y solo desbloqueadas). El costo promedio se ve en todo momento y el mazo activo se
  elige antes de jugar.
- **Rango y ligas** (puntos de rango según el resultado contra el bot): Plano Cartesiano, Valle de las Cónicas,
  Mar de Ondas, Torre Logarítmica y Cumbre del Infinito. Cada liga desbloquea cartas y cambia el tema visual de la arena.
- **Cofres y recompensas** al ganar: monedas (por dificultad y coronas) y copias de cartas.
- **Niveles de carta** (1 a 9): subir cuesta copias y monedas y da +9 % de vida y daño por nivel.
- **El bot se ajusta** al rango y a los niveles del jugador (mazo de cartas desbloqueadas y nivel parecido).
- **2 jugadores**: cada uno elige uno de sus mazos guardados y **todas las cartas juegan al mismo nivel** para ser justos.
- Todo se guarda en el dispositivo (`@capacitor/preferences` con respaldo en `localStorage`).

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/core/sim.ts` | Simulación determinista a 30 Hz sin DOM: río y puentes, zonas, Origen, coronas, tiempo extra, edificios, hechizos |
| `src/core/cards.ts` | Tabla de datos de las 18 cartas, rarezas y `levelMult` |
| `src/core/control.ts` | Bot (3 dificultades; usa edificios y hechizos), controlador humano y `Match` |
| `src/core/retos.ts` | Generadores de retos con respuestas exactas |
| `src/meta/` | Ligas, rango, perfil, mazos, niveles, recompensas, rival y modo 2 jugadores (lógica pura) |
| `src/app/art/` | Temas de arena, suelo, glifos de cartas y entidades dibujadas en Canvas 2D |
| `src/app/battle.ts`, `draw.ts` | Batalla (paneles, arrastre, marcador) y escena |
| `src/app/screens/` | Menú, colección, mazos, ligas, resultado con cofre, cómo jugar, ajustes |
| `tests/` | Vitest: simulación, retos, metajuego y arte |

## Compilar

```bash
npm install
npx tsc --noEmit && npx vitest run && npx vite build
npx cap sync android && cd android && ANDROID_HOME=/opt/android-sdk gradle assembleDebug --console=plain --max-workers=2
cp app/build/outputs/apk/debug/app-debug.apk ../math-royale-debug.apk
```

`android/local.properties` debe contener `sdk.dir=/opt/android-sdk`. Las capturas se generan con `node scripts/shots.cjs`
sobre `npx vite build --mode e2e --outDir dist-e2e` y `npx vite preview --mode e2e --outDir dist-e2e --port 4331 --strictPort`
(el gancho `window.__duelo` solo existe en modo `e2e`). El icono se regenera con `scripts/icons.cjs`.

## Actualizaciones automáticas

Math Royale se actualiza sola: el estudiante instala el APK una vez y cada versión nueva del código web (JS, CSS,
contenido) llega cuando hay internet, sin reinstalar. Sin conexión no pasa nada: se usa lo ya instalado.
Nunca se recarga la pantalla en uso: el paquete se descarga, se verifica y se estrena la **próxima vez que se abra
la app** (aviso: «Actualización lista: se aplicará la próxima vez que abras la app»). En Ajustes hay «Buscar
actualizaciones» y el interruptor «Actualizar automáticamente» (activado por omisión). Se busca al abrir y al volver,
como máximo cada 6 h.
Nunca se actualiza en medio de una batalla (el aviso no sale mientras haya una).

**Publicar una actualización web** (no necesita APK ni secretos de firma):

1. Sube `version` en `juego/package.json` (semver) y haz *commit*.
2. Crea y sube la etiqueta: `git tag mathroyale-web-v<versión> && git push origin mathroyale-web-v<versión>`.
   El flujo `.github/workflows/ota.yml` prueba, compila, arma `bundle-<versión>.zip` + `manifest.json` y los sube con
   `gh release upload --clobber` a la release fija `mathroyale-ota` (prerelease, se crea sola la primera vez). La etiqueta
   debe coincidir con la versión de `package.json` o el flujo falla. También se puede lanzar a mano (*Run workflow*).
3. Probar el paquete en local: `npx vite build && node tools/ota/bundle.mjs mathroyale` (deja la salida en `ota-out/mathroyale/`).

**Cuándo hace falta un APK nuevo:** cuando cambia el código nativo (plugins, permisos, `AndroidManifest`, `MainActivity`,
versión de Capacitor). Entonces sube `nativeMin` en `juego/ota.json` al `versionCode` del APK nuevo
(mayor·10000 + menor·100 + parche). Los teléfonos con un APK más viejo no descargan ese paquete: muestran «Hay una
versión nueva que requiere instalar la app» con el enlace a la release. Un APK nuevo siempre descarta lo descargado y
vuelve a su web integrada.

**Seguridad y límites**
- Solo HTTPS y solo `github.com` / `objects.githubusercontent.com` (redirecciones solo entre esos dos); el manifiesto debe
  venir de las releases de este repo. El nativo repite estas comprobaciones, no solo el JavaScript.
- Se verifican `app`, `sha256` y tamaño; el zip debe traer `index.html` en la raíz y no puede tener rutas con `..`,
  absolutas ni fuera de su carpeta (zip slip), ni pasar de 150 MB (400 MB descomprimido).
- **Reversión automática:** si la versión nueva no llama a `ready()` en 15 s, el siguiente arranque vuelve a la anterior
  que funcionaba (o a la integrada) y marca la mala para no volver a bajarla. Se conservan como máximo 2 versiones.
- **Límite conocido:** la confianza es la de TLS + la cuenta de GitHub del repo (sin firma propia del paquete); quien pueda
  escribir en las releases puede publicar código. Protege esa cuenta con verificación en dos pasos.
- El progreso del estudiante vive en el almacenamiento del dispositivo y la actualización no lo toca.

Siguiente paso (fuera de alcance): partida en línea entre dos teléfonos, que requiere un servidor.
