/**
 * Prueba E2E del núcleo de Dominio con Playwright (navegador real, viewport de teléfono).
 *
 *   node tests/e2e/run.mjs
 *
 * Compila en modo `e2e` (expone `window.__dominio`), sirve el resultado con `vite preview` y recorre:
 * bienvenida → compromiso → cuestionario → resultado → meta → evaluación inicial → inicio → recarga,
 * y una segunda pasada con «Empezar desde cero». Capturas en tests/e2e/screenshots/nucleo/.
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
const OUT_DIR = 'node_modules/.e2e-dist';
const PORT = 4317;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'tests/e2e/screenshots/nucleo');

mkdirSync(SHOTS, { recursive: true });

/* ------------------------------ compilación ------------------------------ */
console.log('> Compilando en modo e2e…');
rmSync(path.join(ROOT, OUT_DIR), { recursive: true, force: true });
const build = spawnSync('npx', ['vite', 'build', '--mode', 'e2e', '--outDir', OUT_DIR, '--emptyOutDir'], { cwd: ROOT, stdio: 'inherit' });
if (build.status !== 0) {
  console.error('La compilación falló.');
  process.exit(1);
}

/* -------------------------------- servidor -------------------------------- */
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--outDir', OUT_DIR], {
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true,
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));
const stopServer = () => {
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch {
    /* ya cerrado */
  }
};
process.on('exit', stopServer);

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(URL_BASE);
      if (r.ok) return;
    } catch {
      /* aún no */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`El servidor no arrancó:\n${serverLog}`);
}

/* --------------------------------- ayudas --------------------------------- */
let shotN = 0;
const shot = async (page, name) => {
  const file = path.join(SHOTS, `${String(++shotN).padStart(2, '0')}-${name}.png`);
  await page.screenshot({ path: file });
  console.log(`  captura ${path.relative(ROOT, file)}`);
};
const hashOf = (page) => new URL(page.url()).hash;
const step = (s) => console.log(`> ${s}`);

async function newPage(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  return { context, page, errors };
}

async function onboardingUntilGoal(page) {
  step('Bienvenida');
  await page.goto(URL_BASE);
  await page.waitForSelector('text=Bienvenido a Dominio');
  assert.equal(hashOf(page), '#/bienvenida');
  await shot(page, 'bienvenida');
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await page.waitForTimeout(450);
  }
  await page.getByRole('checkbox', { name: /Me comprometo/ }).click();
  await shot(page, 'compromiso');
  await page.getByRole('button', { name: 'Comenzar' }).click();

  step('Cuestionario de estilo');
  await page.waitForSelector('text=/Pregunta 1 de/');
  assert.equal(hashOf(page), '#/estilo');
  await shot(page, 'cuestionario-1');
  const total = Number((await page.locator('text=/Pregunta 1 de \\d+/').first().textContent()).match(/de (\d+)/)[1]);
  for (let i = 1; i <= total; i++) {
    await page.getByRole('radio').nth(i % 3 === 0 ? 1 : 0).click();
    if (i === 10) await shot(page, 'cuestionario-10');
    await page.waitForTimeout(330);
  }
  await page.waitForSelector('text=Tu forma principal de aprender');
  assert.equal(hashOf(page), '#/estilo/resultado');
  await shot(page, 'resultado-estilo');
  await page.getByRole('button', { name: 'Continuar' }).click();

  step('Meta');
  await page.waitForSelector('text=¿Qué quieres aprender?');
  assert.equal(hashOf(page), '#/meta');
}

/** Lee la respuesta canónica de la pregunta actual de la evaluación (solo en la compilación e2e). */
async function peek(page) {
  return page.evaluate(async () => {
    const d = window.__dominio;
    const q = await d.engine.startPlacement();
    const p = q.getView().problem;
    if (!p) return null;
    return { kind: p.answer.kind, canon: d.canonicalAnswer(p.answer) };
  });
}

async function runPlacement(page) {
  step('Evaluación inicial');
  await page.waitForSelector('text=No hay calificación por pregunta');
  assert.equal(hashOf(page), '#/evaluacion');
  await shot(page, 'evaluacion-intro');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.waitForSelector('text=/^\\d+ de \\d+$/');

  let answered = 0;
  let typed = 0;
  let skipped = 0;
  for (let n = 0; n < 40; n++) {
    if (await page.getByRole('button', { name: 'Ver mi ruta' }).count()) break;
    await page.waitForSelector('text=/^\\d+ de \\d+$/', { timeout: 15000 }).catch(() => {});
    if (await page.getByRole('button', { name: 'Ver mi ruta' }).count()) break;
    const label = await page.locator('text=/^\\d+ de \\d+$/').first().textContent();
    const before = Number(label.split(' ')[0]);
    if (n === 0) await shot(page, 'evaluacion-pregunta');

    const info = n % 3 === 2 ? null : await peek(page);
    if (info && typeof info.canon === 'string' && ['number', 'expr', 'equation'].includes(info.kind)) {
      const field = page.getByRole('textbox').first();
      await field.click();
      await page.keyboard.type(info.canon, { delay: 15 });
      if (typed === 0) await shot(page, 'evaluacion-escribiendo');
      const send = page.getByRole('button', { name: 'Enviar' });
      await page.waitForFunction(() => !document.querySelector('button[aria-busy]') );
      // El teclado acoplado tapa el botón: se oculta antes de enviar.
      const hide = page.getByRole('button', { name: 'Ocultar teclado' });
      if (await hide.count()) await hide.click();
      await send.click();
      typed++;
    } else {
      await page.getByRole('button', { name: 'No lo sé todavía' }).click();
      skipped++;
    }
    answered++;
    await page.waitForFunction(
      (b) => {
        const el = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && /^\d+ de \d+$/.test(e.textContent ?? ''));
        return !el || Number(el.textContent.split(' ')[0]) > b || !!document.body.innerText.includes('Ver mi ruta');
      },
      before,
      { timeout: 15000 },
    );
  }
  console.log(`  preguntas: ${answered} (escritas ${typed}, «No lo sé» ${skipped})`);
  await page.waitForSelector('text=Ver mi ruta', { timeout: 15000 });
  await shot(page, 'evaluacion-resumen');
  await page.getByRole('button', { name: 'Ver mi ruta' }).click();
  await page.waitForSelector('text=Inicio');
  assert.equal(hashOf(page), '#/inicio');
  await shot(page, 'inicio');
  return { typed, skipped };
}

const snapshotOf = (page) =>
  page.evaluate(() => {
    const s = window.__dominio.engine.getSnapshot();
    return { goal: s.goal, placement: s.placement, needsPlacement: s.needsPlacement, needsGoal: s.needsGoal, needsStyleTest: s.needsStyleTest, needsPledge: s.needsPledge, mastered: s.goalProgress.mastered };
  });

/* ----------------------------------- main ---------------------------------- */
const browser = await chromium.launch();
let failed = false;
try {
  await waitForServer();

  /* Pasada 1: evaluación inicial */
  {
    const { context, page, errors } = await newPage(browser);
    await onboardingUntilGoal(page);
    await page.getByRole('checkbox', { name: /Precálculo/ }).click();
    await page.getByRole('checkbox', { name: /Cálculo diferencial/ }).click();
    await shot(page, 'meta');
    await page.getByRole('button', { name: 'Continuar' }).click();
    const r = await runPlacement(page);
    assert.ok(r.skipped > 0, 'debió usar «No lo sé todavía»');

    const s1 = await snapshotOf(page);
    assert.deepEqual(s1.goal, ['precalculo', 'diferencial']);
    assert.equal(s1.needsPlacement, false);
    assert.equal(s1.placement.state, 'done');

    step('Recarga: el estado persiste');
    await page.reload();
    await page.waitForSelector('text=Inicio');
    await page.waitForFunction(() => !!window.__dominio);
    assert.equal(hashOf(page), '#/inicio');
    const s2 = await snapshotOf(page);
    assert.deepEqual(s2, s1);
    await shot(page, 'inicio-tras-recarga');

    // Una ruta raíz abre directamente el inicio.
    await page.goto(URL_BASE);
    await page.waitForFunction(() => location.hash === '#/inicio');

    assert.deepEqual(errors, [], `errores de consola:\n${errors.join('\n')}`);
    await context.close();
  }

  /* Pasada 2: empezar desde cero */
  {
    const { context, page, errors } = await newPage(browser);
    await onboardingUntilGoal(page);
    await page.getByRole('checkbox', { name: /Precálculo/ }).click();
    await page.getByRole('radio', { name: /Empezar desde cero/ }).click();
    await shot(page, 'meta-desde-cero');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.waitForSelector('text=Inicio');
    assert.equal(hashOf(page), '#/inicio');
    await page.waitForFunction(() => !!window.__dominio);
    const s = await snapshotOf(page);
    assert.deepEqual(s.goal, ['precalculo']);
    assert.equal(s.placement.state, 'skipped');
    assert.equal(s.needsPlacement, false);
    await shot(page, 'inicio-desde-cero');
    await page.reload();
    await page.waitForFunction(() => !!window.__dominio);
    assert.equal(hashOf(page), '#/inicio');
    assert.deepEqual(await snapshotOf(page), s);
    assert.deepEqual(errors, [], `errores de consola:\n${errors.join('\n')}`);
    await context.close();
  }
  console.log('\nE2E: todo correcto.');
} catch (e) {
  failed = true;
  console.error('\nE2E FALLÓ:', e);
} finally {
  await browser.close().catch(() => {});
  stopServer();
}
process.exit(failed ? 1 : 0);
