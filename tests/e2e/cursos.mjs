/**
 * Recorrido por los cuatro cursos con Playwright, viewport 390×844: elegir la meta, mapa por curso,
 * un tema de cálculo y el aviso de cursos nuevos para quien viene de la 1.0.
 *   node tests/e2e/cursos.mjs
 * Compila con `--mode e2e`, sirve con `vite preview` (puerto 4320) y captura en claro y oscuro
 * en tests/e2e/screenshots/cursos/.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = 'node_modules/.e2e-dist-cursos';
const PORT = 4320;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'tests/e2e/screenshots/cursos');
const VERSION = require('../../package.json').version;
rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

rmSync(path.join(ROOT, OUT_DIR), { recursive: true, force: true });
const build = spawnSync('npx', ['vite', 'build', '--bypass-lock', '--mode', 'e2e', '--outDir', OUT_DIR, '--emptyOutDir'], { cwd: ROOT, stdio: 'inherit' });
if (build.status !== 0) process.exit(1);

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock', '--outDir', OUT_DIR], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => {
  try { process.kill(-server.pid, 'SIGTERM'); } catch { /* cerrado */ }
};
process.on('exit', stop);
for (let i = 0; i < 100; i++) {
  try { if ((await fetch(URL_BASE)).ok) break; } catch { /* aún no */ }
  await new Promise((r) => setTimeout(r, 200));
}

const hashOf = (page) => new URL(page.url()).hash;
let n = 0;
async function run(scheme) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: scheme });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  let k = 0;
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${scheme}-${String(++k).padStart(2, '0')}-${name}.png`) });

  await page.goto(URL_BASE);
  await page.waitForSelector('text=Bienvenido a Dominio');
  await shot('bienvenida');
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await page.waitForTimeout(450);
  }
  await page.getByRole('checkbox', { name: /Me comprometo/ }).click();
  await page.getByRole('button', { name: 'Comenzar' }).click();
  await page.waitForSelector('text=/Pregunta 1 de/');
  const total = Number((await page.locator('text=/Pregunta 1 de \\d+/').first().textContent()).match(/de (\d+)/)[1]);
  for (let i = 1; i <= total; i++) {
    await page.getByRole('radio').nth(i % 3 === 0 ? 1 : 0).click();
    await page.waitForTimeout(330);
  }
  await page.waitForSelector('text=Tu forma principal de aprender');
  await shot('resultado');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.waitForSelector('text=¿Por dónde empezamos?');
  assert.equal(hashOf(page), '#/meta');
  assert.equal(await page.getByRole('checkbox').count(), 4, 'los cuatro cursos se pueden elegir');
  assert.equal(await page.getByText('Próximamente').count(), 0);
  await shot('meta');
  await page.getByRole('radio', { name: /Empezar desde cero/ }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.waitForSelector('text=Avance de tu meta');
  assert.equal(hashOf(page), '#/inicio');
  assert.equal(await page.getByTestId('new-courses').count(), 0, 'quien acaba de elegir no ve el aviso');
  await shot('inicio');

  // Cada curso tiene su pestaña, con todas sus unidades disponibles.
  for (const course of ['precalculo', 'diferencial', 'integral', 'multivariable']) {
    await page.goto(`${URL_BASE}#/mapa?curso=${course}`);
    await page.waitForSelector('[role=tab][aria-selected=true]');
    assert.equal(await page.getByRole('tab').count(), 4);
    assert.equal(await page.getByText('Próximamente').count(), 0, `${course}: ninguna unidad sin contenido`);
    await shot(`mapa-${course}`);
  }
  await page.getByRole('searchbox').fill('regla de la cadena');
  await page.getByRole('button', { name: /regla de la cadena/i }).first().waitFor();
  // La búsqueda se conserva al abrir algo y volver.
  await page.locator('button[aria-label^="Ver la ruta de"]').first().click();
  await page.waitForSelector('text=Tu camino');
  await page.goBack();
  await page.getByRole('searchbox').waitFor();
  assert.equal(await page.getByRole('searchbox').inputValue(), 'regla de la cadena');

  // La lección de un tema de cálculo se abre (bloqueado: solo se puede leer).
  await page.goto(URL_BASE + '#/tema/calculo-vectorial/stokes');
  await page.waitForTimeout(900);
  await shot('tema-calculo');

  await page.goto(URL_BASE + '#/ajustes');
  await page.waitForSelector(`text=Dominio, versión ${VERSION}`);

  // Quien viene de la 1.0: meta de precálculo y ningún registro de los cursos que ya vio.
  await page.evaluate(() => window.__dominio.engine.setSetting('coursesSeen', undefined));
  await page.waitForTimeout(600);
  await page.goto(URL_BASE + '#/inicio');
  await page.reload();
  await page.getByTestId('new-courses').waitFor();
  await shot('cursos-nuevos');
  await page.getByRole('button', { name: 'Elegir cursos' }).click();
  await page.waitForSelector('text=Guardar meta');
  await page.getByRole('checkbox', { name: /Cálculo diferencial/ }).click();
  await shot('ajustes-meta');
  await page.getByRole('button', { name: 'Guardar meta' }).click();
  await page.waitForSelector('text=Avance de tu meta');
  assert.equal(await page.getByTestId('new-courses').count(), 0);
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForFunction(() => !!window.__dominio);
  assert.deepEqual(await page.evaluate(() => window.__dominio.engine.getSnapshot().goal), ['precalculo', 'diferencial']);

  assert.deepEqual(errors, [], 'sin errores de consola');
  await browser.close();
}
try {
  await run('light');
  await run('dark');
  console.log('OK');
} finally {
  stop();
}
