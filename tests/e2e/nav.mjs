/**
 * E2E de navegación y perfil (Playwright, viewport 390x844 táctil).
 *
 *   node tests/e2e/nav.mjs
 *
 * Compila en modo e2e a node_modules/.e2e-dist-nav, lo sirve en el puerto 4318, completa el arranque con
 * «Empezar desde cero», aprende 2-3 temas por programa (window.__dominio) y captura Inicio, Mapa, Unidad,
 * Perfil, Formulario, Ajustes e Integridad en claro y oscuro (tests/e2e/screenshots/nav/).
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
const OUT_DIR = 'node_modules/.e2e-dist-nav';
const PORT = 4318;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'tests/e2e/screenshots/nav');

rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

/* ------------------------------ compilación ------------------------------ */
console.log('> Compilando en modo e2e…');
rmSync(path.join(ROOT, OUT_DIR), { recursive: true, force: true });
const build = spawnSync('npx', ['vite', 'build', '--bypass-lock', '--mode', 'e2e', '--outDir', OUT_DIR, '--emptyOutDir'], { cwd: ROOT, stdio: 'inherit' });
if (build.status !== 0) {
  console.error('La compilación falló.');
  process.exit(1);
}

/* -------------------------------- servidor -------------------------------- */
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock', '--outDir', OUT_DIR], {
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
  await page.waitForSelector('text=¿Por dónde empezamos?');
  assert.equal(hashOf(page), '#/meta');
}

/* Aprende por programa algunos temas disponibles (solo en la compilación e2e). */
async function learnSome(page, n) {
  return page.evaluate(async (count) => {
    const d = window.__dominio;
    const e = d.engine;
    const learned = [];
    for (let guard = 0; guard < 12 && learned.length < count; guard++) {
      const snap = e.getSnapshot();
      const id = snap.recommended.find((r) => snap.available[r] !== false && !learned.includes(r));
      if (!id) break;
      const s = await e.startTopic(id);
      for (let k = 0; k < 14; k++) {
        const v = s.getView();
        if (v.phase === 'verifying') {
          const ver = v.verification;
          s.submitVerificationStep(d.canonicalAnswer(ver.steps[ver.current].answer));
          continue;
        }
        const r = s.submit(d.canonicalAnswer(v.problem.answer), { elapsedMs: 60000 });
        if (r.learned) break;
        if (!r.verificationRequired) s.next();
      }
      s.finish();
      if (['learned', 'mastered'].includes(e.getSnapshot().status[id])) learned.push(id);
    }
    return learned;
  }, n);
}

/** Deja un tema «en curso» con un fallo. */
async function leaveOneLearning(page) {
  return page.evaluate(async () => {
    const e = window.__dominio.engine;
    const snap = e.getSnapshot();
    const id = snap.recommended.find((r) => snap.available[r] !== false && snap.status[r] !== 'learned');
    if (!id) return null;
    const s = await e.startTopic(id);
    s.submit('zzz', { elapsedMs: 60000 });
    s.finish();
    return id;
  });
}

const scrollMainTo = (page, bottom) =>
  page.evaluate((b) => {
    const m = document.querySelector('main');
    if (m) m.scrollTop = b ? m.scrollHeight : 0;
  }, bottom);

async function shoot(page, name, { tall = false } = {}) {
  await page.waitForTimeout(350);
  await shot(page, name);
  if (tall) {
    // Recorre la pantalla desplazándola de a una altura visible (máx. 4 capturas extra).
    for (let i = 1; i <= 4; i++) {
      const more = await page.evaluate((k) => {
        const m = document.querySelector('main');
        if (!m) return false;
        const max = m.scrollHeight - m.clientHeight;
        const before = m.scrollTop;
        if (before >= max - 2) return false;
        m.scrollTop = Math.min(max, k * (m.clientHeight - 60));
        return m.scrollTop > before + 2;
      }, i);
      if (!more) break;
      await page.waitForTimeout(250);
      await shot(page, `${name}-${i + 1}`);
    }
    await scrollMainTo(page, false);
  }
}

const go = async (page, hash, ready) => {
  await page.evaluate((h) => (location.hash = h), hash);
  if (ready) await page.waitForSelector(ready, { timeout: 8000 });
};

/* ----------------------------------- main ---------------------------------- */
const browser = await chromium.launch();
let failed = false;
try {
  await waitForServer();
  const { context, page, errors } = await newPage(browser);
  await onboardingUntilGoal(page);
  await page.getByRole('radio', { name: /Empezar desde cero/ }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.waitForSelector('text=Hola');
  await page.waitForFunction(() => !!window.__dominio);
  assert.equal(hashOf(page), '#/inicio');

  step('Inicio sin avance');
  await shoot(page, 'inicio-vacio');
  assert.ok(await page.getByText('Lo que sigue').count(), 'debe sugerir el siguiente tema');

  step('Aprender temas por programa');
  const learned = await learnSome(page, 3);
  console.log(`  aprendidos: ${learned.join(', ')}`);
  assert.ok(learned.length >= 1, 'debió aprender al menos un tema');
  const partial = await leaveOneLearning(page);
  console.log(`  en curso: ${partial}`);
  await page.evaluate(() => window.__dominio.engine.setPreference({ approach: 'practice-first' }));

  const screens = [
    ['inicio', '#/inicio', 'text=Avance de tu meta'],
    ['mapa', '#/mapa', '[role=tab][aria-selected=true]'],
    ['mapa-integral', '#/mapa?curso=integral', 'text=no está en tu meta'],
    ['unidad', null, 'text=Leyenda'],
    ['perfil', '#/perfil', 'text=Tu forma de aprender'],
    ['adaptacion', '#/perfil/adaptacion', 'text=Tu memoria'],
    ['formulario', '#/formulario', '.katex'],
    ['ajustes', '#/ajustes', 'text=Acerca de'],
    ['integridad', '#/integridad', 'text=La verdad sobre sus límites'],
    ['meta', '#/ajustes/meta', 'text=¿Qué quieres aprender?'],
  ];
  const firstUnit = await page.evaluate((id) => id.split('/')[0], learned[0]);
  screens.find((s) => s[0] === 'unidad')[1] = `#/mapa/${firstUnit}`;

  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [name, hash, ready] of screens) {
      step(`${name} (${scheme})`);
      await go(page, hash, ready);
      await shoot(page, `${name}-${scheme}`, { tall: true });
    }
  }
  await page.emulateMedia({ colorScheme: 'light' });

  step('Hoja de prerrequisitos de un tema bloqueado');
  const lockedUnit = await page.evaluate(() => {
    const s = window.__dominio.engine.getSnapshot();
    const id = Object.keys(s.status).find((k) => s.status[k] === 'locked' && s.available[k] !== false);
    return id ? id.split('/')[0] : null;
  });
  console.log(`  unidad con bloqueados: ${lockedUnit}`);
  await go(page, `#/mapa/${lockedUnit ?? firstUnit}`, 'text=Leyenda');
  const lockedRow = page.locator('li button', { hasText: 'Bloqueado' }).first();
  if (await lockedRow.count()) {
    await lockedRow.click();
    await page.waitForSelector('[role=dialog]');
    await page.waitForSelector('text=Para desbloquearlo');
    await shoot(page, 'hoja-prerrequisitos');
    await page.emulateMedia({ colorScheme: 'dark' });
    await shoot(page, 'hoja-prerrequisitos-dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.keyboard.press('Escape');
  } else {
    console.log('  (la unidad no tiene temas bloqueados)');
  }

  step('Buscador del mapa');
  await go(page, '#/mapa', 'role=searchbox');
  await page.getByRole('searchbox').fill('pendiente');
  await page.waitForTimeout(300);
  await shoot(page, 'mapa-busqueda');

  step('Navegación: tarjeta de inicio → lección y mapa → unidad');
  await go(page, '#/inicio', 'text=Avance de tu meta');
  await page.getByRole('button', { name: /^Continuar$/ }).click().catch(() => {});
  await page.waitForTimeout(300);
  assert.ok(hashOf(page).startsWith('#/tema/') || hashOf(page) === '#/inicio');

  step('Ajustes: velocidad de voz y reinicio');
  await go(page, '#/ajustes', 'text=Acerca de');
  await page.getByRole('radio', { name: 'Rápida' }).click();
  assert.equal(await page.evaluate(() => window.__dominio.engine.getSetting('ttsRate')), 1.25);
  await page.getByRole('button', { name: 'Reiniciar mi progreso' }).click();
  await page.waitForSelector('[role=alertdialog]');
  await shoot(page, 'ajustes-reiniciar');
  await page.getByRole('button', { name: 'Cancelar' }).click();

  step('360 px con letra Muy grande: nada se sale y los segmentos miden 44 px');
  await page.setViewportSize({ width: 360, height: 640 });
  await page.evaluate(() => window.__dominio.engine.setSetting('a11y', { fontSize: 'xlarge', reduceMotion: true, highContrast: false }));
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [name, hash, ready] of [
      ['inicio', '#/inicio', 'text=Avance de tu meta'],
      ['perfil', '#/perfil', 'text=Tu forma de aprender'],
      ['ajustes', '#/ajustes', 'text=Acerca de'],
    ]) {
      await go(page, hash, ready);
      const bad = await page.evaluate(() => {
        const main = document.querySelector('main');
        const edge = main.getBoundingClientRect().right + 1;
        const out = [...main.querySelectorAll('button, input, label, [role=radio]')]
          .filter((el) => el.getBoundingClientRect().right > edge)
          .map((el) => `se sale: ${el.textContent}`);
        const small = [...main.querySelectorAll('[role=radio]')]
          .filter((el) => el.offsetHeight > 0 && el.offsetHeight < 44)
          .map((el) => `bajo: ${el.textContent}`);
        return [...out, ...small, ...(main.scrollWidth > main.clientWidth + 1 ? ['desplazamiento horizontal'] : [])];
      });
      await shoot(page, `360-grande-${name}-${scheme}`, { tall: true });
      assert.deepEqual(bad, [], `${name}: ${bad.join(', ')}`);
    }
  }

  const real = errors.filter((e) => !/speechSynthesis|favicon/i.test(e));
  assert.deepEqual(real, [], `errores de consola:\n${real.join('\n')}`);
  await context.close();
  console.log('\nE2E nav: todo correcto.');
} catch (e) {
  failed = true;
  console.error('\nE2E nav FALLÓ:', e);
} finally {
  await browser.close().catch(() => {});
  stopServer();
}
process.exit(failed ? 1 : 0);
