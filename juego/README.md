# Duelo de Funciones

Videojuego Android (sin conexión, gratuito) de **estrategia en tiempo real con cartas** que enseña precálculo.
Dos bandos se enfrentan en un plano cartesiano de neón: el eje X parte la arena en dos campos con dos carriles.
Cada bando tiene un **Origen** (si cae, pierdes) y dos **Vértices**. Saber matemáticas te da ventaja.

## Cómo se juega

- **Energía** de 0 a 10 (1 punto cada 2.8 s; el doble en los últimos 60 s y en la muerte súbita).
- **Retos de precálculo**: abajo hay siempre un reto con 4 opciones (polinomios, pendientes, vértices, ecuaciones, trigonometría exacta, logaritmos, exponentes, dominios, composición, inversas). Acierto: +2 de energía (+3 con racha de 3). Fallo: el reto se bloquea 4 s y se muestra la respuesta.
- **Mazo de 8 cartas, mano de 4**: Puntos, Recta, Parábola, Senoide, Vector, Asíntota, Exponencial e Integral. Toca una carta y luego un punto de tu mitad (los hechizos, en cualquier punto).
- **Partida**: 3 minutos. Gana quien derribe el Origen rival; si se acaba el tiempo, quien derribó más Vértices; si empatan, 1 minuto de muerte súbita.
- **Contra el bot** (Fácil, Normal, Difícil) o **2 jugadores en el mismo teléfono**: el aparato queda en la mesa, cada jugador se sienta en un extremo; el panel de arriba se dibuja girado 180°. Cada uno tiene su mano, energía y reto propios, y pueden tocar a la vez.

Siguiente paso (fuera de alcance por ahora): partida en línea entre dos teléfonos, que requiere un servidor.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/core/sim.ts` | Simulación determinista a 30 Hz (sin DOM, con PRNG con semilla) |
| `src/core/control.ts` | Controladores de bando (`HumanController`, `Bot`) y `Match` |
| `src/core/cards.ts` | Tabla de datos de las cartas |
| `src/core/retos.ts` | Generadores de retos con respuestas exactas |
| `src/app/` | Dibujo en Canvas 2D, batalla, pantallas, audio (WebAudio), almacenamiento |
| `tests/` | Pruebas Vitest |

## Compilar

```bash
npm install
npx vitest run && npx tsc --noEmit && npx vite build
npx cap sync android && cd android && ANDROID_HOME=/opt/android-sdk gradle assembleDebug --console=plain --max-workers=2
cp app/build/outputs/apk/debug/app-debug.apk ../duelo-debug.apk
```

`android/local.properties` debe contener `sdk.dir=/opt/android-sdk`. Las capturas se generan con `scripts/shots.cjs` sobre
`npx vite build --mode e2e --outDir dist-e2e` y `npx vite preview --mode e2e --outDir dist-e2e --port 4331 --strictPort`
(el gancho `window.__duelo` solo existe en modo `e2e`). El icono se regenera con `scripts/icons.cjs`.
