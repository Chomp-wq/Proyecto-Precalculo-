/**
 * Prueba E2E de examen y simulacro (2.2) con el motor real: node tests/e2e/examen.mjs
 *
 * Preparar un examen → tarjeta en Inicio → simulacro (responder, ir y volver, salir, retomar, terminar) →
 * resultados → simulacro que termina por tiempo → letra Muy grande.
 * Capturas (360 px, claro y oscuro) en tests/e2e/screenshots/examen/.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = 'node_modules/.e2e-dist-examen';
const PORT = 4323;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'tests/e2e/screenshots/examen');
rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

console.log('> Compilando en modo e2e…');
const build = spawnSync('npx', ['vite', 'build', '--bypass-lock', '--mode', 'e2e', '--outDir', OUT_DIR, '--emptyOutDir', '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit' });
if (build.status !== 0) process.exit(1);
const server = spawn('npx', ['vite', 'preview', '--outDir', OUT_DIR, '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stopServer = () => {
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch {
    /* ya cerrado */
  }
};
process.on('exit', stopServer);
for (let i = 0; i < 100; i++) {
  if (await fetch(URL_BASE).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 200));
}

let shotN = 0;
async function shot(page, name, height = 740) {
  await page.setViewportSize({ width: 360, height });
  await page.waitForTimeout(200);
  const n = String(++shotN).padStart(2, '0');
  // Nada se sale del ancho del teléfono (la tira de preguntas se desplaza por dentro).
  const over = await page.evaluate(() =>
    [...document.querySelectorAll('main, main *, [class*="_scroll_"], [class*="_scroll_"] *, [role="alertdialog"] *')]
      .filter((el) => !el.closest('nav[aria-label="Preguntas"], .katex') && el.getBoundingClientRect().right > window.innerWidth + 1)
      .map((el) => `${el.tagName}.${el.getAttribute('class')}`)
      .slice(0, 3),
  );
  assert.deepEqual(over, [], `${name}: algo se sale a lo ancho`);
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOTS, `${n}-${name}-${scheme}.png`) });
  }
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 360, height: 740 });
  console.log(`  captura ${n}-${name}`);
}
const step = (s) => console.log(`> ${s}`);
const go = async (page, hash) => {
  await page.evaluate((h) => (location.hash = h), hash);
  await page.waitForTimeout(400);
};
const click = (page, name) => page.getByRole('button', { name }).first().click();
/** Deja pasar el margen contra el doble toque. */
const settle = (page) => page.waitForTimeout(450);

/** Rellena la pregunta abierta con su respuesta correcta. */
async function fill(page) {
  await page.waitForFunction(() => !!window.__dominio.currentProblem?.());
  await settle(page);
  await page.evaluate(() => {
    const d = window.__dominio;
    d.fillAnswer(d.canonicalAnswer(d.currentProblem().answer));
  });
  const hide = page.getByRole('button', { name: 'Ocultar teclado' });
  if (await hide.count()) await hide.click();
}

const browser = await chromium.launch();
const errors = [];
let page;
try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  // Reloj adelantable para probar el fin del tiempo.
  await ctx.addInitScript(() => {
    window.__skew = 0;
    const perf = performance.now.bind(performance);
    const date = Date.now.bind(Date);
    performance.now = () => perf() + window.__skew;
    Date.now = () => date() + window.__skew;
  });
  page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console.error: ${m.text()}`));

  step('Persona nueva');
  await page.goto(URL_BASE);
  await page.waitForSelector('text=Bienvenido a Dominio');
  for (let i = 0; i < 3; i++) {
    await click(page, 'Siguiente');
    await page.waitForTimeout(450);
  }
  await page.getByRole('checkbox', { name: /Me comprometo/ }).click();
  await click(page, 'Comenzar');
  const total = Number((await page.locator('text=/Pregunta 1 de \\d+/').first().textContent()).match(/de (\d+)/)[1]);
  for (let i = 1; i <= total; i++) {
    await page.getByRole('radio').first().click();
    await page.waitForTimeout(330);
  }
  await click(page, 'Continuar');
  await page.getByRole('radio', { name: /Empezar desde cero/ }).click();
  await click(page, 'Continuar');
  await page.waitForFunction(() => !!window.__dominio);

  step('Preparar un examen');
  await go(page, '#/examen');
  await page.getByRole('button', { name: 'Preparar examen' }).waitFor();
  await shot(page, 'sin-examen');
  await click(page, 'Parcial 1');
  await click(page, 'En 2 semanas');
  await page.getByRole('checkbox').first().check();
  await page.getByRole('checkbox').nth(1).check();
  await shot(page, 'formulario', 1100);
  await click(page, 'Preparar examen');
  await page.getByText('Faltan 14 días').waitFor();
  await shot(page, 'plan', 1300);
  await go(page, '#/inicio');
  await page.getByRole('button', { name: /Parcial 1/ }).waitFor();
  await shot(page, 'inicio-tarjeta');
  await click(page, /Parcial 1/);

  step('Simulacro');
  await click(page, 'Hacer un simulacro');
  await page.getByRole('radio', { name: '5', exact: true }).click();
  await page.getByRole('checkbox', { name: /Incluir temas/ }).check();
  await shot(page, 'armar-simulacro', 1100);
  await click(page, 'Empezar simulacro');
  await page.getByText('Pregunta 1 de 5').waitFor();
  await shot(page, 'pregunta');
  await fill(page);
  await click(page, 'Guardar y seguir');
  await page.getByText('Pregunta 2 de 5').waitFor();
  await settle(page);
  await click(page, 'Pregunta 1, contestada');
  await page.getByText(/Respuesta guardada/).waitFor();
  await settle(page);
  await click(page, 'Pregunta 3, pendiente');

  step('Salir de la app cambia la pregunta');
  await page.evaluate(() => {
    const set = (v) => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
    set('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    set('visible');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.getByText(/sale con otros números/).waitFor();
  await shot(page, 'pregunta-cambiada');

  step('Salir de la pantalla y volver');
  await click(page, 'Atrás');
  await page.getByRole('alertdialog').waitFor();
  await shot(page, 'confirmar-salida');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Salir' }).click();
  await page.getByRole('button', { name: 'Volver al simulacro' }).waitFor();
  await go(page, '#/formulario');
  await page.getByText('Tienes un simulacro a medias').waitFor();
  await go(page, '#/examen');
  await click(page, 'Volver al simulacro');
  await page.getByText(/Pregunta \d de 5/).waitFor();
  await settle(page);

  step('Terminar y ver resultados');
  await click(page, 'Terminar');
  await page.getByRole('alertdialog').getByText(/por contestar/).waitFor();
  await shot(page, 'confirmar-terminar');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Terminar' }).click();
  await page.getByRole('heading', { name: 'Simulacro terminado' }).waitFor();
  await shot(page, 'resultados', 1400);
  await click(page, 'Listo');
  await page.getByText('Últimos simulacros').waitFor();

  step('El tiempo se acaba solo, con letra Muy grande');
  await page.evaluate(() => window.__dominio.engine.setSetting('a11y', { fontSize: 'xlarge', reduceMotion: true, highContrast: false }));
  await page.waitForTimeout(300);
  await shot(page, 'plan-muy-grande', 1600);
  await click(page, 'Hacer un simulacro');
  await page.getByRole('radio', { name: '5', exact: true }).click();
  await page.getByRole('radio', { name: '2 min' }).click();
  await page.getByRole('checkbox', { name: /Incluir temas/ }).check();
  await shot(page, 'armar-muy-grande', 1600);
  await click(page, 'Empezar simulacro');
  await page.getByText('Pregunta 1 de 5').waitFor();
  await page.evaluate(() => (window.__skew += 9.2 * 60_000));
  await page.getByRole('timer').filter({ hasText: /^0:/ }).waitFor();
  await shot(page, 'ultimo-minuto-muy-grande');
  await page.evaluate(() => (window.__skew += 60_000));
  await page.getByRole('heading', { name: 'Se acabó el tiempo' }).waitFor();
  await shot(page, 'tiempo-muy-grande', 1400);

  assert.deepEqual(errors, []);
  console.log('E2E (examen): todo correcto');
} catch (e) {
  console.error('E2E (examen): FALLO', e.message, errors.slice(0, 5));
  await page?.screenshot({ path: path.join(SHOTS, 'fallo.png') }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  stopServer();
}
