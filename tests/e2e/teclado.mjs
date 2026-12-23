/**
 * Prueba E2E de contestar en el teléfono: node tests/e2e/teclado.mjs
 *
 * Con el teclado abierto, un solo toque (o clic) actúa a la primera; la respuesta que no se puede leer deja el teclado
 * y la calificada lo cierra; en horizontal (y con letra Muy grande) se ve lo que se escribe y el teclado completo.
 * `E2E_ROOT=/otra/copia` corre el mismo recorrido contra otra versión de la app.
 * Capturas en tests/e2e/screenshots/teclado/.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ROOT = process.env.E2E_ROOT ?? HERE;
const OUT_DIR = 'node_modules/.e2e-dist-teclado';
const PORT = 4324;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(HERE, 'tests/e2e/screenshots/teclado');
rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

console.log('> Compilando en modo e2e…');
const build = spawnSync('npx', ['vite', 'build', '--bypass-lock', '--mode', 'e2e', '--outDir', OUT_DIR, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' });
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

const failures = [];
const check = (ok, what) => {
  console.log(`  ${ok ? 'bien ' : 'FALLA'} ${what}`);
  if (!ok) failures.push(what);
};
const step = (s) => console.log(`> ${s}`);
const wait = (page, ms = 500) => page.waitForTimeout(ms);
const go = async (page, hash) => {
  await page.evaluate((h) => (location.hash = h), hash);
  await wait(page);
};
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' }).first();
const click = (page, name) => button(page, name).click();
const field = (page) => page.getByRole('textbox').first();
const kbd = (page) => page.getByRole('group', { name: 'Teclado matemático' });
const kbdOpen = async (page) => (await kbd(page).count()) > 0;
const inField = (page) => page.evaluate(() => document.activeElement?.getAttribute('role') === 'textbox');
const dialogs = (page) => page.locator('[role=dialog], [role=alertdialog]').count();
const seen = (page, re) => page.getByText(re).first().isVisible().catch(() => false);

/** UN toque real (o un clic de ratón) en el centro de lo que se ve, sin desplazar antes nada. */
async function press(page, locator, mouse = false) {
  const b = await locator.boundingBox({ timeout: 4000 });
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  if (mouse) await page.mouse.click(x, y);
  else await page.touchscreen.tap(x, y);
  await wait(page);
}

/** Deja el campo activo con exactamente `keys`, usando las teclas en pantalla. */
async function type(page, keys, mouse = false) {
  if (!(await inField(page))) await press(page, field(page), mouse);
  for (let i = 0; i < 8; i++) await kbd(page).getByRole('button', { name: 'Borrar' }).dispatchEvent('pointerdown').then(() => kbd(page).getByRole('button', { name: 'Borrar' }).dispatchEvent('pointerup'));
  for (const k of keys) await press(page, kbd(page).getByRole('button', { name: k, exact: true }), mouse);
}

const browser = await chromium.launch();
const errors = [];
let page;

/** Persona nueva hasta la pantalla donde se elige cómo empezar. */
async function newPerson({ touch = true, evaluate = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    window.__skew = 0;
    const perf = performance.now.bind(performance);
    const date = Date.now.bind(Date);
    performance.now = () => perf() + window.__skew;
    Date.now = () => date() + window.__skew;
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && errors.push(`console.error: ${m.text()}`));
  await p.goto(URL_BASE);
  await p.waitForSelector('text=Bienvenido a Dominio');
  for (let i = 0; i < 3; i++) {
    await click(p, 'Siguiente');
    await wait(p, 450);
  }
  await p.getByRole('checkbox', { name: /Me comprometo/ }).click();
  await click(p, 'Comenzar');
  const total = Number((await p.locator('text=/Pregunta 1 de \\d+/').first().textContent()).match(/de (\d+)/)[1]);
  for (let i = 1; i <= total; i++) {
    await p.getByRole('radio').first().click();
    await wait(p, 330);
  }
  await click(p, 'Continuar');
  if (!evaluate) {
    await p.getByRole('radio', { name: /Empezar desde cero/ }).click();
    await click(p, 'Continuar');
    await p.waitForFunction(() => !!window.__dominio);
  }
  return p;
}

/** Tema listo cuyo primer ejercicio es de respuesta numérica. */
const numericTopic = (p) =>
  p.evaluate(async () => {
    const e = window.__dominio.engine;
    const s = e.getSnapshot();
    for (const id of Object.keys(s.status).filter((x) => s.status[x] === 'ready' && s.available[x] !== false)) {
      const ses = await e.startTopic(id);
      const kind = ses.getView().problem.answer.kind;
      ses.finish();
      if (kind === 'number') return id;
    }
    return null;
  });

async function openPractice(p, topic) {
  await go(p, '#/mapa');
  const leave = button(p, /Salir/);
  if (await leave.count()) await leave.click();
  await go(p, `#/practica/${topic}`);
  await field(p).waitFor();
  await wait(p);
}

/** Un solo toque sobre cada control con el teclado abierto. */
async function exerciseControls(p, topic, mouse) {
  const how = mouse ? 'un clic' : 'un toque';
  await openPractice(p, topic);

  await type(p, ['7'], mouse);
  await press(p, button(p, 'Pista'), mouse);
  check((await dialogs(p)) === 1, `${how} en «Pista» abre su diálogo`);
  if (await dialogs(p)) await click(p, 'Ahora no');
  await wait(p);

  await type(p, ['7'], mouse);
  await press(p, button(p, 'Ver solución'), mouse);
  check((await dialogs(p)) === 1, `${how} en «Solución» abre su diálogo`);
  if (await dialogs(p)) await p.keyboard.press('Escape');
  await wait(p);

  await type(p, ['7'], mouse);
  // En versiones sin borrador no hay nada que tocar.
  if (await button(p, 'Borrador').count()) {
    await button(p, 'Borrador').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
    await press(p, button(p, 'Borrador'), mouse);
    check((await dialogs(p)) === 1, `${how} en «Borrador» (dentro del ejercicio) lo abre`);
    if (await dialogs(p)) await p.keyboard.press('Escape');
    await wait(p);
  } else check(false, 'hay botón «Borrador»');

  await type(p, ['7'], mouse);
  await press(p, button(p, 'Lección'), mouse);
  check((await dialogs(p)) === 1, `${how} en «Lección» (barra superior) la abre`);
  if (await dialogs(p)) await p.keyboard.press('Escape');
  await wait(p);

  await type(p, ['7', 'más'], mouse);
  await press(p, button(p, 'Comprobar'), mouse);
  check((await seen(p, /Revisa|No pud|entender|Falta|incompleta/i)) && (await kbdOpen(p)) && (await inField(p)), `${how} en «Comprobar» con una respuesta ilegible avisa y deja foco y teclado`);

  await type(p, ['9', '9', '9', '1'], mouse);
  await press(p, button(p, 'Comprobar'), mouse);
  check(await seen(p, /No es correcto/), `${how} en «Comprobar» califica`);
  check(!(await kbdOpen(p)), 'al calificar, el teclado se cierra');
}

try {
  step('Toques con el teclado abierto (360×640)');
  page = await newPerson();
  const topic = await numericTopic(page);
  console.log(`  tema: ${topic}`);
  await exerciseControls(page, topic, false);

  step('Teclado físico');
  await openPractice(page, topic);
  await field(page).focus();
  await page.keyboard.type('7+');
  await page.keyboard.press('Enter');
  await wait(page);
  check((await inField(page)) && (await kbdOpen(page)), 'Enter con una respuesta ilegible deja foco y teclado');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('9991');
  await wait(page); // al borrar el aviso vuelve el margen contra el doble toque
  await page.keyboard.press('Enter');
  await wait(page);
  check((await seen(page, /No es correcto/)) && !(await kbdOpen(page)), 'Enter califica y el teclado se cierra');

  step('Simulacro: puntos y «Terminar»');
  await go(page, '#/examen');
  await click(page, 'Parcial 1');
  await click(page, 'En 2 semanas');
  await page.getByRole('checkbox').first().check();
  await click(page, 'Preparar examen');
  await click(page, 'Hacer un simulacro');
  await page.getByRole('radio', { name: '5', exact: true }).click();
  await page.getByRole('checkbox', { name: /Incluir temas/ }).check();
  await click(page, 'Empezar simulacro');
  await page.getByText('Pregunta 1 de 5').waitFor();
  let q = 1;
  for (; q <= 5 && !(await page.getByRole('textbox').count()); q++) {
    await wait(page);
    await click(page, `Pregunta ${q + 1}, pendiente`);
  }
  if (await page.getByRole('textbox').count()) {
    await wait(page);
    const other = q === 5 ? 1 : q + 1;
    await press(page, field(page));
    // La zona se desplaza hasta el campo: la persona regresa a los puntos sin cerrar el teclado.
    await button(page, `Pregunta ${other}, pendiente`).evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
    await press(page, button(page, `Pregunta ${other}, pendiente`));
    check(await seen(page, `Pregunta ${other} de 5`), 'un toque en un punto del simulacro cambia de pregunta');
    await wait(page);
    if (!(await page.getByRole('textbox').count())) await click(page, `Pregunta ${q}, pendiente`);
    await wait(page);
    await press(page, field(page));
    await press(page, button(page, 'Terminar'));
    check((await dialogs(page)) === 1, 'un toque en «Terminar» abre su diálogo');
  } else check(false, 'el simulacro no trajo ninguna pregunta con campo');
  await page.context().close();

  step('Ratón');
  page = await newPerson({ touch: false });
  await exerciseControls(page, await numericTopic(page), true);
  await page.context().close();

  step('Evaluación inicial: «Enviar» y «No lo sé todavía»');
  page = await newPerson({ evaluate: true });
  await page.getByRole('radio').filter({ hasNotText: 'desde cero' }).first().click();
  await click(page, 'Continuar');
  const start = button(page, /^(Empezar|Comenzar|Continuar)/);
  await wait(page);
  if (await start.count()) await start.click();
  await wait(page);
  for (let i = 0; i < 25 && !(await page.getByRole('textbox').count()); i++) {
    await click(page, 'No lo sé todavía');
    await wait(page);
  }
  const counter = () => page.getByText(/^\d+ de \d+$/).first().textContent();
  if ((await page.getByRole('textbox').count()) === 1) {
    await type(page, ['7', 'más']);
    await press(page, button(page, 'Enviar'));
    if (await kbdOpen(page)) check(await inField(page), 'una respuesta ilegible en la evaluación deja foco y teclado');
    else check(false, 'una respuesta ilegible en la evaluación deja foco y teclado');
  }
  const before = await counter();
  if (!(await kbdOpen(page))) await press(page, field(page));
  await press(page, button(page, 'No lo sé todavía'));
  check((await counter()) !== before, 'un toque en «No lo sé todavía» pasa de pregunta');
  await page.context().close();

  step('Teléfono en horizontal');
  page = await newPerson();
  const t2 = await numericTopic(page);
  await openPractice(page, t2);
  await type(page, ['1', '2']);
  const written = () => field(page).textContent();
  const text = await written();
  /** Qué parte de lo necesario queda fuera. */
  const layout = () =>
    page.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const el = document.querySelector('[role=textbox]');
      let box = el.parentElement;
      while (box && getComputedStyle(box).overflowY !== 'auto') box = box.parentElement;
      const clip = box.getBoundingClientRect();
      const inside = (n, c) => {
        const r = n.getBoundingClientRect();
        return r.height > 0 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1 && r.left >= -1 && r.right <= vw + 1;
      };
      const screen = { top: 0, bottom: vh };
      const keys = [...document.querySelectorAll('[aria-label="Teclado matemático"] button')];
      const inGrid = keys.filter((k) => !k.closest('[role=tablist]'));
      const actions = [...document.querySelectorAll('button')].filter((b) => /Comprobar/.test(b.textContent));
      return {
        zone: Math.round(clip.height),
        field: inside(el.parentElement, clip) && inside(el.parentElement, screen),
        preview: inside(document.querySelector('[data-testid=math-preview]'), clip),
        keys: keys.length > 20 && keys.every((k) => inside(k, screen)),
        small: Math.round(Math.min(...inGrid.map((k) => k.getBoundingClientRect().height))),
        actions: actions.length === 1 && inside(actions[0], screen),
        wide: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      };
    });
  for (const [width, height] of [[640, 360], [800, 360], [851, 393]]) {
    await page.setViewportSize({ width, height });
    await wait(page, 600);
    const l = await layout();
    await page.screenshot({ path: path.join(SHOTS, `horizontal-${width}x${height}.png`) });
    check(l.zone >= 120 && l.field && l.preview && l.keys && l.actions && l.wide && l.small >= 36, `${width}×${height}: enunciado, campo, vista previa, teclado y «Comprobar» a la vista ${JSON.stringify(l)}`);
    check((await written()) === text, `${width}×${height}: no se pierde lo escrito`);
  }
  // El enunciado se alcanza desplazando su zona, sin cerrar el teclado.
  const statement = await page.evaluate(() => {
    let box = document.querySelector('[role=textbox]').parentElement;
    while (box && getComputedStyle(box).overflowY !== 'auto') box = box.parentElement;
    box.scrollTop = 0;
    const card = box.querySelector('[aria-label=Ejercicio]').firstElementChild.getBoundingClientRect();
    return card.top >= box.getBoundingClientRect().top && card.top < box.getBoundingClientRect().bottom - 20;
  });
  check(statement, 'en horizontal el enunciado se puede leer');
  await press(page, button(page, 'Comprobar'));
  check(await seen(page, /No es correcto|Correcto/), 'en horizontal un toque en «Comprobar» califica');
  await page.screenshot({ path: path.join(SHOTS, 'horizontal-calificado.png') });
  await page.setViewportSize({ width: 360, height: 640 });

  step('Letra Muy grande (360×640)');
  await page.evaluate(() => window.__dominio.engine.setSetting('a11y', { fontSize: 'xlarge', reduceMotion: true, highContrast: false }));
  await openPractice(page, t2);
  await type(page, ['1', '2']);
  const big = await layout();
  await page.screenshot({ path: path.join(SHOTS, 'muy-grande.png') });
  check(big.field && big.keys && big.actions && big.wide, `Muy grande: campo, teclado y «Comprobar» a la vista ${JSON.stringify(big)}`);
  await page.setViewportSize({ width: 640, height: 360 });
  await wait(page, 600);
  const bigWide = await layout();
  await page.screenshot({ path: path.join(SHOTS, 'muy-grande-horizontal.png') });
  check(bigWide.field && bigWide.keys && bigWide.actions, `Muy grande en horizontal: campo, teclado y «Comprobar» a la vista ${JSON.stringify(bigWide)}`);

  assert.deepEqual(errors, []);
  assert.deepEqual(failures, []);
  console.log('E2E (teclado): todo correcto');
} catch (e) {
  console.error(`E2E (teclado): FALLO (${failures.length} comprobaciones)`, e.message.slice(0, 600), errors.slice(0, 5));
  await page?.screenshot({ path: path.join(SHOTS, 'fallo.png') }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  stopServer();
}
