/**
 * Comprobaciones sobre los archivos nativos y de configuración (no hay emulador: se revisa el código fuente).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const MAIN = 'android/app/src/main';

describe('actualizaciones: la red no ocupa el hilo de plugins (nat5)', () => {
  const tpl = read('tools/ota/LiveUpdatePlugin.java.tpl');
  it.each(['check', 'download'])('%s entrega el trabajo a un hilo propio', (method) => {
    expect(tpl).toMatch(new RegExp(`void ${method}\\(final PluginCall call\\) \\{\\s*NET\\.execute\\(`));
  });
  it('un reset() durante la descarga no deja la versión pendiente', () => {
    expect(tpl).toContain('if (startedAt != resets)');
  });
  it.each([
    ['app.dominio.calculo', 'dominio', `${MAIN}/java/app/dominio/calculo/LiveUpdatePlugin.java`],
    ['app.dominio.mathroyale', 'mathroyale', 'juego/android/app/src/main/java/app/dominio/mathroyale/LiveUpdatePlugin.java'],
  ])('el plugin de %s está generado desde la plantilla', (pkg, app, path) => {
    expect(read(path)).toBe(tpl.replace('__PKG__', pkg).replace('__APP__', app));
  });
});

describe('WebView antiguo (nat7)', () => {
  const config = read('capacitor.config.ts');
  it('exige Chrome 90 y muestra una página de error que existe', () => {
    expect(config).toMatch(/minWebViewVersion: 90/);
    const page = /errorPath: '([^']+)'/.exec(config)?.[1];
    expect(page).toBeDefined();
    expect(existsSync(join(ROOT, 'public', page!))).toBe(true);
    const html = read(`public/${page}`);
    expect(html).toContain('Android System WebView');
    expect(html).not.toContain('<script');
  });
  it('en Android 7 manda la versión de Chrome: la página lo explica', () => {
    const html = read('public/webview.html');
    expect(html).toMatch(/Android 7/);
    expect(html).toMatch(/activa[^.]*Google Chrome/i);
  });
});

describe('manifiesto y app', () => {
  it('quita el permiso de alarmas exactas', () => {
    expect(read(`${MAIN}/AndroidManifest.xml`)).toMatch(/SCHEDULE_EXACT_ALARM"\s+tools:node="remove"/);
  });
  it('registra DeviceFiles y el complemento de notificaciones', () => {
    expect(read(`${MAIN}/java/app/dominio/calculo/MainActivity.java`)).toContain('registerPlugin(DeviceFilesPlugin.class)');
    expect(read('android/app/capacitor.build.gradle')).toContain(':capacitor-local-notifications');
    expect(read('android/capacitor.settings.gradle')).toContain(':capacitor-local-notifications');
  });
  it('el ícono de los avisos existe y no lo quita shrinkResources', () => {
    expect(existsSync(join(ROOT, `${MAIN}/res/drawable/ic_stat_dominio.xml`))).toBe(true);
    expect(read(`${MAIN}/res/raw/keep.xml`)).toContain('@drawable/ic_stat_dominio');
  });
  it('la pulsación larga solo se consume fuera de los campos permitidos', () => {
    expect(read(`${MAIN}/java/app/dominio/calculo/IntegrityPlugin.java`)).toContain('setOnLongClickListener(v -> !longPressAllowed)');
  });
  it('el título es el de la app completa', () => {
    expect(read('index.html')).toContain('<title>Dominio — Precálculo y cálculo</title>');
  });
});
