/**
 * Recorrido de la versión 1.0 (solo Precálculo) con Playwright, viewport 390×844.
 *   node tests/e2e/v1.mjs
 * Compila con `--mode e2e`, sirve con `vite preview` (puerto 4320) y captura en claro y oscuro
 * en tests/e2e/screenshots/v1/.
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
const OUT_DIR = 'node_modules/.e2e-dist-v1';
const PORT = 4320;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'tests/e2e/screenshots/v1');
rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

rmSync(path.join(ROOT, OUT_DIR), { recursive: true, force: true });
const build = spawnSync('npx', ['vite', 'build', '--mode', 'e2e', '--outDir', OUT_DIR, '--emptyOutDir'], { cwd: ROOT, stdio: 'inherit' });
if (build.status !== 0) process.exit(1);

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--outDir', OUT_DIR], { cwd: ROOT, stdio: 'ignore', detached: true });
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

  await page.waitForSelector('text=Llega en la versión 2.0');
  assert.equal(hashOf(page), '#/meta');
  assert.equal(await page.getByRole('checkbox').count(), 0, 'no hay casillas de curso');
  assert.equal(await page.getByText('Llega en la versión 2.0').count(), 3);
  assert.ok(await page.getByText('Precálculo', { exact: true }).first().isVisible());
  await shot('meta');
  await page.getByRole('radio', { name: /Empezar desde cero/ }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.waitForSelector('text=Avance de tu meta');
  assert.equal(hashOf(page), '#/inicio');
  await shot('inicio');

  await page.goto(URL_BASE + '#/mapa');
  await page.waitForSelector('text=llegan en la versión 2.0');
  assert.equal(await page.getByRole('tab').count(), 0);
  await shot('mapa');
  await page.locator('[data-testid=coming-soon]').scrollIntoViewIfNeeded();
  await shot('mapa-final');
  await page.getByRole('searchbox').fill('derivada');
  await page.waitForSelector('text=No encontramos ese tema');

  await page.goto(URL_BASE + '#/ajustes');
  await page.waitForSelector('text=Dominio, versión 1.0.0');
  await shot('ajustes');
  await page.goto(URL_BASE + '#/ajustes/meta');
  await page.waitForSelector('text=Llega en la versión 2.0');
  await shot('ajustes-meta');

  // Meta heredada con cálculo: se recorta al recargar.
  await page.evaluate(() => window.__dominio.engine.setGoal(['precalculo', 'integral']));
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForFunction(() => !!window.__dominio);
  assert.deepEqual(await page.evaluate(() => window.__dominio.engine.getSnapshot().goal), ['precalculo']);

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
