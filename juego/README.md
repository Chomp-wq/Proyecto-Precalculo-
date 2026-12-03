# Trazo

Videojuego Android (sin conexión) de rompecabezas de funciones de precálculo. Estrellas aparecen en el plano; ajusta los parámetros de la familia de funciones con los botones − / + hasta que la gráfica pase por todas. Un cometa recorre la curva y ganas de 1 a 3 estrellas según tus movimientos frente al «par».

- **Campaña:** 6 mundos (rectas, parábolas, valor absoluto, raíz cuadrada, senoidales, exponenciales), 8 niveles cada uno; 5 niveles superados abren el siguiente mundo.
- **Contrarreloj:** 90 s, niveles aleatorios de los mundos abiertos, con récord.
- Los niveles se generan de forma determinista y siempre son resolubles con solución única (ver `tests/`). En senoidales el eje x se mide en unidades de π/2 y las estrellas pueden caer en múltiplos de π/4.

## Desarrollo

```bash
npm install --no-audit --no-fund
npx vitest run && npx tsc --noEmit && npx vite build
```

Compilación `--mode e2e` expone `window.__trazo` (solo para capturas): `npx vite build --mode e2e --outDir dist-e2e`.

## APK de depuración

```bash
npx cap add android   # solo la primera vez; luego restaurar icono (scripts/icons.cjs) y screenOrientation="portrait"
npx cap sync android && cd android && ANDROID_HOME=/opt/android-sdk gradle assembleDebug
```
