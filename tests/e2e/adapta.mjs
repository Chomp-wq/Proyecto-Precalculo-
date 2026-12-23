/**
 * Prueba E2E de la adaptación (2.1) con el motor real: node tests/e2e/adapta.mjs
 *
 * Fallo → ejercicio guiado → aprender y decir cómo se hizo → atorarse y ver el rodeo en Inicio → hábito de error y
 * aviso antes de practicar → «Cómo me adapto a ti» y deshacer un cambio.
 * Capturas (360 px, claro y oscuro) en tests/e2e/screenshots/adapta/.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = 'node_modules/.e2e-dist-adapta';
const PORT = 4322;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'tests/e2e/screenshots/adapta');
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
  const n = String(++shotN).padStart(2, '0');
  // Nada se sale del ancho del teléfono.
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(over <= 0, `${name}: se desborda ${over}px a lo ancho`);
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOTS, `${n}-${name}-${scheme}.png`), fullPage: true });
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

/** Responde el ejercicio en pantalla. */
async function answer(page, right) {
  await page.waitForFunction(() => !!window.__dominio.currentProblem());
  await page.evaluate((ok) => {
    window.__skew += 45_000;
    const d = window.__dominio;
    const a = d.currentProblem().answer;
    const canon = d.canonicalAnswer(a);
    if (ok) return d.fillAnswer(canon);
    const wrong = {
      number: () => String(a.value + 7),
      choice: () => (a.correct + 1) % a.options.length,
      tuple: () => a.values.map(() => '9991'),
      multi: () => a.parts.map(() => '9991'),
      multichoice: () => [[...Array(a.options.length).keys()].find((i) => !a.correct.includes(i)) ?? 0],
      order: () => [...canon].reverse(),
    }[a.kind];
    return d.fillAnswer(wrong ? wrong() : a.kind === 'interval' ? '(0, 0.5)' : a.kind === 'equation' ? 'y = 9991' : '9991');
  }, right);
  const hide = page.getByRole('button', { name: 'Ocultar teclado' });
  if (await hide.count()) await hide.click();
  await click(page, 'Comprobar');
  await page.getByText(right ? /Correcto|Tema aprendido|Ya lo sabías/ : /No es correcto/).first().waitFor({ timeout: 8000 });
}

/** Tema listo cuyo primer ejercicio es de respuesta numérica. */
const numericTopic = (page, exclude = []) =>
  page.evaluate(async (skip) => {
    const e = window.__dominio.engine;
    const s = e.getSnapshot();
    for (const id of Object.keys(s.status).filter((x) => s.status[x] === 'ready' && s.available[x] !== false && !skip.includes(x))) {
      const ses = await e.startTopic(id);
      const kind = ses.getView().problem.answer.kind;
      ses.finish();
      if (kind === 'number') return id;
    }
    return null;
  }, exclude);

const browser = await chromium.launch();
const errors = [];
let page;
try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  // Reloj adelantable: responder al instante activaría (con razón) las medidas contra las trampas.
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
  await go(page, '#/perfil/adaptacion');
  await page.getByText('Todavía no he cambiado nada').waitFor();
  await shot(page, 'adaptacion-vacia');

  step('Dos fallos seguidos → ejercicio guiado');
  const A = await numericTopic(page);
  console.log(`  tema: ${A}`);
  await go(page, `#/practica/${A}`);
  await answer(page, false);
  await page.getByRole('button', { name: 'Hacer uno paso a paso' }).waitFor();
  await shot(page, 'fallo-ofrece-guiado');
  await click(page, 'Intentar otro');
  await answer(page, false);
  await click(page, 'Vamos paso a paso');
  await page.getByText('Este lo hacemos juntos').waitFor();
  await shot(page, 'guiado', 1000);
  for (let i = 0; i < 40 && !(await page.getByRole('button', { name: 'Ahora te toca' }).count()); i++) {
    const nextBtn = page.getByRole('button', { name: /^(Siguiente paso|Terminar)$/ });
    if (await nextBtn.count()) {
      await nextBtn.first().click();
      continue;
    }
    // Pregunta del paso: se responde mal dos veces y se muestra.
    const radios = page.getByRole('radio');
    if (await radios.count()) await radios.first().click();
    else {
      const fields = page.getByRole('textbox');
      for (let k = 0; k < (await fields.count()); k++) {
        await fields.nth(k).click();
        await page.keyboard.type('9991');
      }
      const hide = page.getByRole('button', { name: 'Ocultar teclado' });
      if (await hide.count()) await hide.click();
    }
    await click(page, 'Comprobar');
    await page.waitForTimeout(80);
  }
  await page.getByRole('button', { name: 'Ahora te toca' }).waitFor();
  await shot(page, 'guiado-completo');
  const before = await page.evaluate((id) => window.__dominio.engine.getSnapshot().stats.totalExercises, A);
  assert.equal(before, 2, 'el guiado no cuenta como ejercicio');
  await click(page, 'Ahora te toca');

  step('Aprender y decir cómo se hizo');
  for (let i = 0; i < 10; i++) {
    await answer(page, true);
    if (await page.getByText('¿Cómo se te hizo?').count()) break;
    await page.getByText(/¿Cómo se te hizo\?|Siguiente/).first().waitFor();
    if (await page.getByText('¿Cómo se te hizo?').count()) break;
    await click(page, 'Siguiente');
  }
  await page.getByText('¿Cómo se te hizo?').waitFor();
  await click(page, 'Difícil');
  await page.getByText('Lo repasaremos mañana.').waitFor();
  await shot(page, 'como-se-te-hizo');

  step('Atorarse → rodeo en Inicio');
  const B = await numericTopic(page, [A]);
  await page.evaluate(async (id) => {
    const e = window.__dominio.engine;
    const s = await e.startTopic(id);
    for (let i = 0; i < 6; i++) {
      s.showSolution();
      s.next();
      s.finishGuided();
    }
    s.finish();
  }, B);
  await go(page, '#/');
  await page.getByText(/Para destrabarte|Cambio de aire/).first().waitFor();
  await page.getByRole('button', { name: /^Seguir con / }).waitFor();
  await shot(page, 'inicio-rodeo');

  step('Error que se repite y formato que funciona mejor');
  await page.evaluate(async () => {
    const d = window.__dominio;
    const e = d.engine;
    let signs = 0;
    for (let n = 0; n < 60 && e.getSnapshot().adapt.habits.length === 0; n++) {
      const s = e.getSnapshot();
      const ids = Object.keys(s.status).filter((x) => ['ready', 'learned', 'learning'].includes(s.status[x]) && s.available[x] !== false);
      // Puede haber menos de 12 temas abiertos.
      const id = ids[n % Math.min(12, ids.length)];
      const ses = await e.startTopic(id);
      const p = ses.getView().problem;
      if (p.answer.kind === 'number' && p.answer.value !== 0) {
        const c = String(d.canonicalAnswer(p.answer));
        ses.submit(c.startsWith('-') ? c.slice(1) : `-${c}`, { elapsedMs: 60000 });
        signs++;
      }
      ses.finish();
    }
    const worst = ['kinesthetic', 'reading', 'auditory', 'visual'].find((m) => m !== e.getSnapshot().profile.primary);
    for (let i = 0; i < 14 && e.getSnapshot().profile.primary !== worst; i++) e.rateBlock('plano/puntos-distancia', worst, true);
    return signs;
  });
  const adapt = await page.evaluate(() => window.__dominio.engine.getSnapshot().adapt);
  console.log('  hábitos:', adapt.habits.map((h) => h.kind).join(', '), '· avisos:', adapt.notices.map((n) => n.kind).join(', '));
  assert.equal(adapt.habits[0]?.kind, 'sign');
  assert.ok(adapt.notices.some((n) => n.kind === 'modality'));
  await go(page, '#/mapa');
  await go(page, '#/');
  await page.getByRole('button', { name: 'Entendido' }).waitFor();
  await shot(page, 'inicio-aviso', 1300);

  const C = await page.evaluate(async () => {
    const e = window.__dominio.engine;
    const s = e.getSnapshot();
    for (const id of Object.keys(s.status)) {
      if (!['ready', 'learning'].includes(s.status[id]) || s.available[id] === false || !e.planLesson(id).watchFor) continue;
      const ses = await e.startTopic(id);
      const kind = ses.getView().problem.answer.kind;
      ses.finish();
      if (kind === 'number') return id;
    }
    return null;
  });
  assert.ok(C, 'hay un tema donde el hábito aplica');
  await go(page, `#/practica/${C}`);
  // En los de opción múltiple el aviso no sale: espera al primero de cálculo.
  for (let i = 0; i < 6 && !(await page.getByText('Ojo con esto').count()); i++) {
    await answer(page, false);
    await page.getByRole('button', { name: /^(Intentar otro|Vamos paso a paso)$/ }).click();
    await page.waitForTimeout(200);
    if (await page.getByText('Este lo hacemos juntos').count()) break;
  }
  await page.getByText('Ojo con esto').waitFor();
  await shot(page, 'ojo-con-esto');
  await click(page, 'Entendido');
  assert.equal(await page.getByText('Ojo con esto').count(), 0);

  step('Pantalla «Cómo me adapto a ti» y deshacer');
  await page.evaluate(() => (location.hash = '#/perfil/adaptacion'));
  const leave = page.getByRole('button', { name: /Salir/ });
  await page.waitForTimeout(400);
  if (await leave.count()) await leave.first().click();
  await go(page, '#/perfil/adaptacion');
  await page.getByText('Cambios que hice').waitFor();
  await shot(page, 'adaptacion-con-datos', 2000);
  const prev = await page.evaluate(() => window.__dominio.engine.getSnapshot().profile.primary);
  // Puede haber otros cambios que deshacer (p. ej. el orden de la lección): aquí interesa el del formato.
  await page.locator('li', { hasText: 'El formato' }).getByRole('button', { name: 'Prefiero como antes' }).first().click();
  const after = await page.evaluate(() => window.__dominio.engine.getSnapshot().profile);
  assert.notEqual(after.primary, prev);
  assert.equal(after.locked.modality, true);

  step('Lección con repaso previo');
  const R = await page.evaluate(async () => {
    const e = window.__dominio.engine;
    const s = e.getSnapshot();
    return Object.keys(s.status).find((id) => ['ready', 'learning'].includes(s.status[id]) && s.available[id] !== false && e.planLesson(id).refresh.length);
  });
  if (R) {
    await go(page, `#/tema/${R}`);
    await page.getByText('Antes de empezar, recuerda').waitFor();
    await click(page, /Lo esencial de/);
    await page.waitForTimeout(500);
    await shot(page, 'leccion-recuerda');
  } else console.log('  (ningún tema listo necesita repaso previo en este recorrido)');

  assert.deepEqual(errors, []);
  console.log('E2E (adaptación): todo correcto');
} catch (e) {
  console.error('E2E (adaptación): FALLO', e.message, errors.slice(0, 5));
  await page?.screenshot({ path: path.join(SHOTS, 'fallo.png') }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  stopServer();
}
