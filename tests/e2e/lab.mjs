/**
 * E2E del Laboratorio, el formulario y el mapa (Playwright, 360x740 táctil, claro y oscuro).
 *
 *   node tests/e2e/lab.mjs
 *
 * Compila en modo e2e con los 4 cursos a node_modules/.e2e-dist-lab, lo sirve en el puerto 4319,
 * completa el arranque, aprende algunos temas por programa (window.__dominio) y recorre el Laboratorio
 * (teclado, ejemplos, herramientas de cálculo), el formulario (favoritas, glosario, tarjetas) y el mapa.
 * Capturas en tests/e2e/screenshots/lab/ (ignoradas por git).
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
const OUT_DIR = 'node_modules/.e2e-dist-lab';
const PORT = 4319;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'tests/e2e/screenshots/lab');
const ONLY = process.env.ONLY ?? '';

rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

console.log('> Compilando en modo e2e (4 cursos)…');
rmSync(path.join(ROOT, OUT_DIR), { recursive: true, force: true });
const build = spawnSync('npx', ['vite', 'build', '--bypass-lock', '--mode', 'e2e', '--outDir', OUT_DIR, '--emptyOutDir'], {
  cwd: ROOT, stdio: 'inherit', env: { ...process.env, VITE_DOMINIO_COURSES: 'all' },
});
if (build.status !== 0) {
  console.error('La compilación falló.');
  process.exit(1);
}

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock', '--outDir', OUT_DIR], {
  cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));
const stopServer = () => {
  try { process.kill(-server.pid, 'SIGTERM'); } catch { /* ya cerrado */ }
};
process.on('exit', stopServer);

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(URL_BASE)).ok) return; } catch { /* aún no */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`El servidor no arrancó:\n${serverLog}`);
}

let shotN = 0;
const shot = async (page, name) => {
  const file = path.join(SHOTS, `${String(++shotN).padStart(2, '0')}-${name}.png`);
  await page.screenshot({ path: file });
};
const step = (s) => console.log(`> ${s}`);
const hashOf = (page) => new URL(page.url()).hash;
const go = async (page, hash, ready) => {
  await page.evaluate((h) => (location.hash = h), hash);
  if (ready) await page.waitForSelector(ready, { timeout: 8000 });
  await page.waitForTimeout(250);
};
const scheme = async (page, s) => {
  await page.emulateMedia({ colorScheme: s });
  await page.waitForTimeout(350);
};

async function onboarding(page) {
  await page.goto(URL_BASE);
  await page.waitForSelector('text=Bienvenido a Dominio');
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
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.waitForFunction(() => location.hash === '#/meta');
  await page.waitForFunction(() => !!window.__dominio);
  await page.evaluate(() => {
    const e = window.__dominio.engine;
    e.setGoal(['precalculo', 'diferencial']);
    e.skipPlacement();
  });
  await page.evaluate(() => (location.hash = '#/inicio'));
  await page.waitForSelector('text=Hola');
}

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

const field = (page, i = 0) => page.getByRole('textbox').nth(i);
/**
 * Toca una tecla: apoya y suelta. Sin el `pointerup`, «Borrar» y las flechas se quedan repitiendo, como
 * con el dedo puesto, y borran lo que se escriba después.
 */
const key = async (page, name) => {
  // Con el elemento en la mano: una tecla de función cambia de página y desaparece al apoyarla.
  const k = await page.getByRole('button', { name, exact: true }).elementHandle({ timeout: 5000 });
  await k.dispatchEvent('pointerdown', { button: 0 });
  await k.dispatchEvent('pointerup', { button: 0 });
};
/** Espera a que el primer campo (ya sin espacios) cumpla el patrón. */
const fieldShows = (page, re) =>
  page.waitForFunction(([src]) => new RegExp(src).test(document.querySelector('[role=textbox]').textContent), [re.source], { timeout: 5000 });
const pathOf = (page, i = 0) => page.locator('[data-testid="lab-plot"] path[stroke-width="2.6"]').nth(i).getAttribute('d');

const browser = await chromium.launch();
let failed = false;
try {
  await waitForServer();
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });

  step('Arranque');
  await onboarding(page);
  assert.equal(hashOf(page), '#/inicio');

  /* ----------------------------- Laboratorio ----------------------------- */
  step('Laboratorio: gráfica por defecto');
  await go(page, '#/laboratorio', '[data-testid="lab-plot"]');
  assert.ok((await pathOf(page)).length > 50, 'x² debe dibujarse');
  await shot(page, 'lab-inicio');

  step('Laboratorio: teclado y funciones nuevas');
  await field(page).click();
  await page.waitForSelector('[data-math-dock]');
  // La gráfica por defecto trae x²: con el campo vacío queda el texto de ayuda.
  for (let i = 0; i < 5; i++) await key(page, 'Borrar');
  await fieldShows(page, /^Escribe f\(x\)$/);
  await page.getByRole('tab', { name: 'Funciones' }).dispatchEvent('pointerdown');
  await shot(page, 'teclado-funciones');
  await key(page, 'secante');
  await fieldShows(page, /^sec\(\)$/);
  await page.getByRole('tab', { name: 'Números y operaciones' }).dispatchEvent('pointerdown');
  await key(page, 'variable x');
  await fieldShows(page, /^sec\(x\)$/);
  await page.getByRole('tab', { name: 'Funciones' }).dispatchEvent('pointerdown');
  await key(page, 'segunda página de funciones');
  await shot(page, 'teclado-2a');
  await page.getByRole('tab', { name: 'Constantes y letras griegas' }).dispatchEvent('pointerdown');
  await shot(page, 'teclado-constantes');
  await page.getByRole('button', { name: 'Ocultar teclado' }).dispatchEvent('pointerdown');

  step('Laboratorio: en horizontal se ve lo que se escribe');
  for (const [width, height, zoom] of [[640, 360, ''], [800, 360, ''], [851, 393, ''], [360, 640, '1.3'], [640, 360, '1.3']]) {
    await page.setViewportSize({ width, height });
    await page.evaluate((z) => {
      document.documentElement.style.zoom = z;
      document.documentElement.dataset.fontSize = z ? 'xlarge' : 'normal';
    }, zoom);
    await field(page).click();
    await page.waitForSelector('[data-math-dock]');
    // El campo activo y algo de la gráfica quedan destapados, y el teclado entero cabe.
    await page.waitForFunction(() => {
      const seen = (el, x, y) => el.contains(document.elementFromPoint(x, y));
      const f = document.querySelector('[data-math-field]:focus');
      const plot = document.querySelector('[data-testid="lab-plot"]');
      const dock = document.querySelector('[data-math-dock]');
      if (!f || !plot || !dock) return false;
      const a = f.getBoundingClientRect();
      const p = plot.getBoundingClientRect();
      const fieldOk = [a.top + 3, a.bottom - 3].every((y) => seen(f, a.left + a.width / 2, y));
      const plotOk = p.height > 50 && seen(plot, p.left + p.width / 2, p.bottom - 10);
      const keysOk = [...dock.querySelectorAll('button')].every((k) => {
        const r = k.getBoundingClientRect();
        return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.height >= 28;
      });
      return fieldOk && plotOk && keysOk;
    }, null, { timeout: 5000 });
    await shot(page, `teclado-${width}x${height}${zoom ? '-muy-grande' : ''}`);
    await page.getByRole('button', { name: 'Ocultar teclado' }).dispatchEvent('pointerdown');
    await page.waitForSelector('[data-math-dock]', { state: 'detached' });
  }
  await page.setViewportSize({ width: 360, height: 740 });
  await page.evaluate(() => {
    document.documentElement.style.zoom = '';
    document.documentElement.dataset.fontSize = 'normal';
  });

  step('Laboratorio: ejemplos y herramientas');
  await page.getByRole('button', { name: /Compara x² y su derivada/ }).click();
  await page.waitForTimeout(300);
  await page.getByRole('tab', { name: 'Tangente' }).click();
  assert.equal(await page.getByTestId('lab-slope').textContent(), '3');
  await scheme(page, 'dark');
  await shot(page, 'lab-derivada-oscuro');
  await scheme(page, 'light');
  await shot(page, 'lab-derivada');

  await page.getByRole('button', { name: /Área de sen x/ }).click();
  await page.getByRole('tab', { name: 'Área' }).click();
  // De 0 a 2π lo de arriba cancela lo de abajo.
  assert.equal(await page.getByTestId('lab-area').textContent(), '0');
  assert.match(await page.locator('body').textContent(), /b = 2π/);
  await shot(page, 'lab-area');

  await page.getByRole('button', { name: /Sumas de Riemann/ }).click();
  await page.getByRole('tab', { name: 'Riemann' }).click();
  const sum = Number((await page.getByTestId('lab-sum').textContent()).replace('−', '-'));
  assert.ok(sum > 0 && sum < 9, `suma de Riemann inesperada: ${sum}`);
  await shot(page, 'lab-riemann');

  await page.getByRole('button', { name: /Máximos, mínimos e inflexión/ }).click();
  await page.getByRole('tab', { name: 'Puntos' }).click();
  const pts = await page.getByTestId('lab-points').textContent();
  assert.ok(/Máximo local/.test(pts) && /Mínimo local/.test(pts) && /Inflexión/.test(pts) && /Cero/.test(pts), pts);
  await shot(page, 'lab-puntos');

  await page.getByRole('tab', { name: 'Tabla' }).click();
  await shot(page, 'lab-tabla');
  await page.getByRole('tab', { name: 'Límite' }).click();
  await shot(page, 'lab-limite');

  await page.getByRole('button', { name: /Asíntotas de tan x/ }).click();
  await page.waitForTimeout(300);
  await shot(page, 'lab-asintotas');
  const tanPath = await pathOf(page);
  assert.ok((tanPath.match(/M/g) ?? []).length >= 3, 'tan x debe romperse en ramas');

  await page.getByRole('button', { name: /Deslizador/ }).click();
  await page.waitForSelector('input[type=range]');
  await shot(page, 'lab-parametros');

  step('Laboratorio: límite en el infinito');
  await page.getByRole('button', { name: /Compara x² y su derivada/ }).click();
  await page.getByRole('tab', { name: 'Límite' }).click();
  await page.getByRole('button', { name: 'x tiende a infinito' }).click();
  assert.deepEqual((await page.locator('[data-testid="lab-limit"] td:first-child').allTextContents()).slice(0, 3), ['10', '100', '1000']);
  await page.getByText('El límite es ∞.').waitFor();
  await page.getByTestId('lab-limit').scrollIntoViewIfNeeded();
  await shot(page, 'lab-limite-infinito');

  step('Laboratorio: deshacer y gráficas guardadas');
  await page.getByRole('button', { name: 'Limpiar' }).click();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  assert.ok((await pathOf(page)).length > 50, 'al deshacer vuelve la gráfica');
  await page.getByRole('button', { name: 'Guardar esta gráfica' }).click();
  await page.getByRole('textbox', { name: 'Nombre' }).fill('Mi parábola');
  await shot(page, 'lab-guardar');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.getByRole('button', { name: 'Mi parábola', exact: true }).scrollIntoViewIfNeeded();
  await shot(page, 'lab-guardadas');
  assert.equal((await page.evaluate(() => window.__dominio.engine.getSetting('lab.saved'))).length, 1);

  step('Laboratorio: funciones difíciles sin errores');
  for (const expr of ['x^x^x', '1/x^9', 'e^(e^x)', 'tan(1/x)', 'x^x^x^x', 'ln(sin(x))', '10^300*x', 'sqrt(-1-x^2)']) {
    await page.evaluate((e) => {
      const eng = window.__dominio.engine;
      const st = eng.getSetting('lab.last');
      eng.setSetting('lab.last', { ...st, mode: 'fx', fns: [{ expr: e, expr2: '', color: 'azul', visible: true }], tools: { ...st.tools, tangent: true, x0: 2, area: true, a: 0, b: 3, riemann: true, points: true, deriv: true } });
    }, expr);
    // Al salir, el Laboratorio guarda lo suyo: se sale primero y se vuelve a fijar.
    await go(page, '#/inicio', 'text=Hola');
    await page.evaluate((e) => {
      const eng = window.__dominio.engine;
      const st = eng.getSetting('lab.last');
      eng.setSetting('lab.last', { ...st, fns: [{ expr: e, expr2: '', color: 'azul', visible: true }], tools: { ...st.tools, tangent: true, x0: 2, area: true, a: 0, b: 3, riemann: true, points: true, deriv: true } });
    }, expr);
    await go(page, '#/laboratorio', '[data-testid="lab-plot"]');
    for (const tab of ['Tangente', 'Derivada', 'Área', 'Puntos', 'Tabla', 'Límite']) await page.getByRole('tab', { name: tab }).click();
    const b = await page.getByTestId('lab-plot').boundingBox();
    await page.mouse.click(b.x + b.width * 0.8, b.y + 40);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(150);
    assert.deepEqual(errors, [], `errores con ${expr}`);
  }

  step('Laboratorio: tocar con letra Muy grande');
  await page.evaluate(() => {
    const eng = window.__dominio.engine;
    const st = eng.getSetting('lab.last');
    eng.setSetting('lab.last', { ...st, fns: [{ expr: 'x', expr2: '', color: 'azul', visible: true }], view: { xmin: -6, xmax: 6, ymin: -6, ymax: 6 }, tools: { ...st.tools, tangent: false, area: false, riemann: false, points: false, deriv: false } });
  });
  await go(page, '#/inicio', 'text=Hola');
  await page.evaluate(() => (document.documentElement.style.zoom = '1.3'));
  await page.evaluate(() => {
    const eng = window.__dominio.engine;
    const st = eng.getSetting('lab.last');
    eng.setSetting('lab.last', { ...st, fns: [{ expr: 'x', expr2: '', color: 'azul', visible: true }], view: { xmin: -6, xmax: 6, ymin: -6, ymax: 6 }, tools: { ...st.tools, tangent: false, area: false, riemann: false, points: false, deriv: false } });
  });
  await go(page, '#/laboratorio', '[data-testid="lab-plot"]');
  const big = await page.getByTestId('lab-plot').boundingBox();
  await page.mouse.click(big.x + big.width * 0.75, big.y + big.height * 0.25);
  await page.waitForTimeout(200);
  assert.match(await page.getByTestId('lab-readout').textContent(), /Punto en la curva: \((2\.9\d*|3(\.0\d*)?), /);
  const stage = await page.getByTestId('lab-plot').evaluate((el) => el.closest('[class*="stage"]').getBoundingClientRect().height / window.innerHeight);
  assert.ok(stage < 0.6, `la zona fija ocupa demasiado: ${stage}`);
  await shot(page, 'lab-letra-grande');
  await scheme(page, 'dark');
  await shot(page, 'lab-letra-grande-oscuro');
  await scheme(page, 'light');
  await page.evaluate(() => (document.documentElement.style.zoom = ''));

  step('Laboratorio: gestos');
  const box = await page.getByTestId('lab-plot').boundingBox();
  const before = await pathOf(page);
  await page.mouse.move(box.x + 100, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 130, { steps: 5 });
  await page.mouse.up();
  assert.notEqual(await pathOf(page), before, 'arrastrar debe mover la gráfica');
  await page.mouse.move(box.x + box.width / 2, box.y + 120);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(150);
  await page.getByRole('button', { name: 'Restablecer la vista' }).click();
  await page.mouse.click(box.x + 180, box.y + 100);
  await page.waitForTimeout(150);
  assert.match(await page.getByTestId('lab-readout').textContent(), /\(/);

  await page.getByRole('button', { name: /Curva paramétrica/ }).click();
  await page.waitForTimeout(300);
  await shot(page, 'lab-parametrica');
  await page.getByRole('button', { name: /Rosa polar/ }).click();
  await page.waitForTimeout(300);
  await shot(page, 'lab-polar');
  await page.getByRole('button', { name: /silla de montar/ }).click();
  await page.waitForTimeout(500);
  // Al elegir un ejemplo la gráfica debe quedar a la vista.
  const canvasBox = await page.locator('canvas').first().boundingBox();
  assert.ok(canvasBox && canvasBox.y >= 0 && canvasBox.y < 400, 'la superficie debe quedar visible tras elegir el ejemplo');
  await shot(page, 'lab-superficie');
  await scheme(page, 'dark');
  await shot(page, 'lab-superficie-oscuro');
  await scheme(page, 'light');

  step('Laboratorio: se guarda lo último');
  await page.waitForTimeout(900);
  const saved = await page.evaluate(() => window.__dominio.engine.getSetting('lab.last'));
  assert.equal(saved.mode, 'surface');

  /* ------------------------ formulario, glosario, tarjetas ------------------------ */
  step('Aprender temas por programa');
  const learned = await learnSome(page, 3);
  console.log(`  aprendidos: ${learned.join(', ')}`);
  assert.ok(learned.length >= 1, 'debió aprender al menos un tema');

  step('Formulario');
  await go(page, '#/formulario', '.katex');
  await shot(page, 'formulario');
  const firstTitle = (await page.locator('[data-testid^="formula-"] span').first().textContent()).trim();
  await page.getByRole('button', { name: /como favorita/ }).first().click();
  await page.waitForTimeout(200);
  const favs = await page.evaluate(() => window.__dominio.engine.getSetting('formulary.favs'));
  assert.equal(favs.length, 1, 'la favorita debe guardarse');
  await page.getByRole('button', { name: /^Favoritas/ }).click();
  assert.equal(await page.locator('[data-testid^="formula-"]').count(), 1);
  await shot(page, 'formulario-favoritas');
  await page.getByRole('button', { name: /^Favoritas/ }).click();
  const word = firstTitle.split(/\s+/).find((w) => w.length > 3) ?? firstTitle;
  await page.getByRole('searchbox').fill(word);
  await page.waitForTimeout(250);
  assert.ok((await page.locator('[data-testid^="formula-"]').count()) >= 1, `buscar «${word}» debe encontrar el tema`);
  await page.getByRole('searchbox').fill('zzzzqx');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('[data-testid^="formula-"]').count(), 0);
  await page.getByRole('searchbox').fill('');

  step('Glosario');
  await page.getByRole('tab', { name: 'Glosario' }).click();
  await page.waitForTimeout(500);
  await shot(page, 'glosario');
  await scheme(page, 'dark');
  await shot(page, 'glosario-oscuro');
  await scheme(page, 'light');

  step('Tarjetas de memoria');
  await page.getByRole('tab', { name: 'Tarjetas' }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await shot(page, 'tarjeta-frente');
  await page.getByRole('button', { name: 'Mostrar la fórmula' }).click();
  await shot(page, 'tarjeta-reverso');
  assert.match(await page.locator('body').textContent(), /no dan crédito de dominio/);
  for (let i = 0; i < 12; i++) {
    if (await page.getByText('Ronda terminada').count()) break;
    if (await page.getByRole('button', { name: 'Mostrar la fórmula' }).count()) await page.getByRole('button', { name: 'Mostrar la fórmula' }).click();
    await page.getByRole('button', { name: i % 2 ? 'No la sabía' : 'La sabía', exact: true }).click();
  }
  await page.waitForSelector('text=Ronda terminada');
  await shot(page, 'tarjetas-resultado');

  /* ----------------------------------- mapa ----------------------------------- */
  step('Mapa: búsqueda, filtros y ruta');
  await go(page, '#/mapa', 'role=searchbox');
  await page.getByRole('searchbox').fill('derivada');
  await page.waitForTimeout(300);
  const nDer = await page.locator('button[aria-label^="Ver la ruta de"]').count();
  assert.ok(nDer > 0, 'buscar «derivada» debe dar temas');
  await shot(page, 'mapa-busqueda');
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: /^Listos/ }).click();
  await page.waitForTimeout(250);
  assert.ok((await page.locator('button[aria-label^="Ver la ruta de"]').count()) > 0, 'debe haber temas listos');
  await shot(page, 'mapa-filtro-listos');
  await page.getByRole('button', { name: /^Todos/ }).click();
  await page.getByRole('searchbox').fill('derivada');
  await page.waitForTimeout(250);
  await page.locator('button[aria-label^="Ver la ruta de"]').nth(2).click();
  await page.waitForSelector('text=Tu camino');
  assert.ok(hashOf(page).startsWith('#/ruta/'));
  await shot(page, 'ruta');
  await scheme(page, 'dark');
  await shot(page, 'ruta-oscuro');
  await scheme(page, 'light');
  await page.goBack();

  const real = errors.filter((e) => !/speechSynthesis|favicon/i.test(e));
  assert.deepEqual(real, [], `errores de consola:\n${real.join('\n')}`);
  await context.close();
  console.log('\nE2E lab: todo correcto.');
} catch (e) {
  failed = true;
  console.error('\nE2E lab FALLÓ:', e);
} finally {
  await browser.close().catch(() => {});
  stopServer();
}
process.exit(failed ? 1 : 0);
