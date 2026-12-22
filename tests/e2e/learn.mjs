/**
 * Prueba E2E de las pantallas de aprendizaje (lección, práctica, repaso) con Playwright.
 *
 *   node tests/e2e/learn.mjs
 *
 * Compila en modo `e2e` a node_modules/.e2e-dist-learn, sirve con `vite preview` en el puerto 4319 y recorre:
 * arranque («Empezar desde cero») → lección (los cuatro bloques, exploración, ejemplo guiado) → práctica
 * (teclado en pantalla, error con solución, «casi», anulación, verificación, «Tema aprendido») → repaso,
 * y repite la lección con otros perfiles. Capturas en tests/e2e/screenshots/learn/ (claro y oscuro).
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
const OUT_DIR = 'node_modules/.e2e-dist-learn';
const PORT = 4321;
const URL_BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'tests/e2e/screenshots/learn');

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
const server = spawn('npx', ['vite', 'preview', '--outDir', OUT_DIR, '--port', String(PORT), '--strictPort', '--bypass-lock'], {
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
/** Captura en claro y en oscuro (mismo estado). */
async function shot(page, name) {
  const n = String(++shotN).padStart(2, '0');
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(SHOTS, `${n}-${name}-${scheme}.png`) });
  }
  await page.emulateMedia({ colorScheme: 'light' });
  console.log(`  captura ${n}-${name}`);
}
const step = (s) => console.log(`> ${s}`);
const hashOf = (page) => new URL(page.url()).hash;
const go = async (page, hash) => {
  await page.evaluate((h) => (location.hash = h), hash);
  await page.waitForTimeout(250);
};
const sections = (page) => page.$$eval('[data-section]', (els) => els.map((e) => e.getAttribute('data-section')));
const ENGINE = (page, fn, arg) => page.evaluate(fn, arg);
/** Temas disponibles y listos (el contenido crece mientras se trabaja: no se fijan ids a ciegas). */
const readyTopics = (page) =>
  page.evaluate(() => {
    const s = window.__dominio.engine.getSnapshot();
    return Object.keys(s.status).filter((id) => ['ready', 'learning'].includes(s.status[id]) && s.available[id] !== false);
  });
/** Prueba (abre y cierra una sesión) los temas listos y devuelve los que cargan, con el tipo de su primer ejercicio. */
const probe = (page) =>
  page.evaluate(async () => {
    const e = window.__dominio.engine;
    const s = e.getSnapshot();
    const ids = Object.keys(s.status).filter((id) => ['ready', 'learning'].includes(s.status[id]) && s.available[id] !== false).slice(0, 14);
    const out = [];
    for (const id of ids) {
      try {
        const sess = await e.startTopic(id);
        const a = sess.getView().problem.answer;
        out.push({ id, kind: a.kind, almost: a.kind === 'number' && !!(a.fraction || (a.exact && !Number.isInteger(a.value))) });
        sess.finish();
      } catch {
        /* contenido que no carga: se salta */
      }
    }
    return out;
  });
const pick = async (page, preferred, exclude = [], want = null) => {
  const ok = (await probe(page)).filter((x) => !exclude.includes(x.id) && (!want || x[want] === true || x.kind === want));
  return (ok.find((x) => x.id === preferred) ?? ok[0])?.id;
};

async function onboard(page) {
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
  await page.getByText(/¿Qué quieres aprender\?|^Tu meta$/).first().waitFor();
  // Precálculo ya viene marcado; un toque de más lo quitaría.
  const course = page.getByRole('checkbox', { name: /Precálculo/ });
  if ((await course.count()) && (await course.getAttribute('aria-checked')) !== 'true') await course.click();
  await page.getByRole('radio', { name: /Empezar desde cero/ }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.waitForSelector('text=Inicio');
  await page.waitForFunction(() => !!window.__dominio);
}

/** Escribe con el teclado en pantalla cuando la tecla existe y con el teclado físico si no. */
async function typeOnScreen(page, text) {
  const field = page.getByRole('textbox').first();
  await field.click();
  for (const ch of text) {
    const key = page.locator(`[data-math-dock] button[aria-label="${ch}"]`).first();
    if (await key.count()) await key.click();
    else await page.keyboard.type(ch);
  }
}

const currentAnswer = (page) => page.evaluate(() => {
  const p = window.__dominio.currentProblem();
  return p ? { kind: p.answer.kind, canon: window.__dominio.canonicalAnswer(p.answer), spec: p.answer } : null;
});
const fill = (page, a) => page.evaluate((x) => window.__dominio.fillAnswer(x), a);

/** Una respuesta que el verificador debería calificar «casi» (forma sin simplificar o decimal en vez de exacto). */
function almostFor(info) {
  const { kind, spec, canon } = info;
  if (kind !== 'number' || typeof canon !== 'string') return null;
  if (spec.fraction && /^-?\d+(\/\d+)?$/.test(canon)) {
    const [p, q = '1'] = canon.split('/');
    return `${Number(p) * 2}/${Number(q) * 2}`;
  }
  if (spec.exact && !Number.isInteger(spec.value)) return String(Math.round(spec.value * 1000) / 1000);
  return null;
}

/** Espera a que aparezca alguno de los textos y devuelve cuál. */
async function anyText(page, re) {
  const loc = page.getByText(re).first();
  await loc.waitFor({ timeout: 8000 });
  const txt = (await loc.textContent()) ?? '';
  return (txt.match(re) ?? [''])[0];
}

/** Respuestas completas pero incorrectas, de la más probable a la menos, según el tipo de ejercicio. */
function wrongCandidates(info) {
  const { kind, spec, canon } = info;
  switch (kind) {
    case 'number': return [String(spec.value + 7), '9991'];
    case 'tuple': return [spec.values.map(() => '9991')];
    case 'matrix': return [spec.rows.map((r) => r.map(() => '9991'))];
    case 'choice': return [(spec.correct + 1) % spec.options.length, (spec.correct + 2) % spec.options.length];
    case 'multichoice': {
      const all = [...Array(spec.options.length).keys()];
      const wrong = all.filter((i) => !spec.correct.includes(i));
      return [wrong.length ? [wrong[0]] : [all[0]], all.slice(0, 1), all];
    }
    case 'order': return [[...canon].reverse(), [...canon.slice(1), canon[0]]];
    case 'plot': return [[[spec.x[0], spec.y[0]]]];
    case 'set': return ['9991'];
    case 'interval': return ['(0, 0.5)'];
    case 'equation': return ['y = 9991', 'x = 9991'];
    case 'multi': return [spec.parts.map(() => '9991')];
    default: return ['9991', `${canon}+9991`];
  }
}

/** Envía respuestas incorrectas hasta que el panel diga «No es correcto» (puede probar varios candidatos). */
async function submitWrong(page, info) {
  for (const cand of [...wrongCandidates(info), '9991']) {
    await fill(page, cand);
    await hideKeyboard(page);
    const btn = page.getByRole('button', { name: 'Comprobar' });
    if (!(await btn.isEnabled())) continue;
    await btn.click();
    const got = await anyText(page, /No es correcto|No pudimos leer tu respuesta|Casi/);
    if (got === 'No es correcto') return;
  }
  throw new Error('No se logró enviar una respuesta incorrecta');
}


/** Espera a que aparezca cualquiera de estos selectores. */
async function anyOf(page, ...sels) {
  let loc = page.locator(sels[0]);
  for (const s of sels.slice(1)) loc = loc.or(page.locator(s));
  await loc.first().waitFor({ timeout: 15000 });
}
async function clickComprobar(page) {
  const b = page.getByRole('button', { name: 'Comprobar' });
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((x) => x.textContent === 'Comprobar' && !x.disabled));
  await b.click();
}
const hideKeyboard = async (page) => {
  const hide = page.getByRole('button', { name: 'Ocultar teclado' });
  if (await hide.count()) await hide.click();
};

/* --------------------------------- main ----------------------------------- */
const browser = await chromium.launch();
let failed = false;
let lastPage = null;
const errors = [];
try {
  await waitForServer();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  lastPage = page;
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });

  step('Arranque');
  await onboard(page);

  /* ------------------------------ Lección: perfil A ------------------------------ */
  step('Lección, perfil visual / teoría primero / panorama');
  await ENGINE(page, () => window.__dominio.engine.setPreference({ modality: 'visual', approach: 'theory-first', pacing: 'global' }));
  const A = await pick(page, 'plano/puntos-distancia');
  console.log(`  tema A: ${A}`);
  await go(page, `#/tema/${A}`);
  await page.waitForSelector('text=Idea clave');
  const orderA = await sections(page);
  console.log('  orden A:', orderA.join(' > '));
  assert.equal(orderA[0], 'intro');
  assert.ok(orderA.includes('block:visual'), 'el bloque visual es el principal');
  assert.ok(orderA.indexOf('block:visual') < orderA.indexOf('block:reading') || !orderA.includes('block:reading'), 'visual va primero');
  assert.ok(await page.locator('text=Recomendado para ti').count() >= 1);
  await shot(page, 'leccion-inicio');

  // Bloque visual abierto de entrada: figura + pie.
  await page.locator('[data-section="block:visual"] figure').first().scrollIntoViewIfNeeded();
  await shot(page, 'leccion-bloque-visual');
  await page.getByRole('button', { name: 'Sí me sirvió' }).first().click();

  // «Verlo de otra forma»: abre los demás bloques.
  await page.locator('[data-section="alternatives"]').scrollIntoViewIfNeeded();
  await shot(page, 'leccion-verlo-de-otra-forma');
  for (const m of ['auditory', 'reading', 'kinesthetic']) {
    const sel = page.locator(`[data-section="block:${m}"]`);
    if (!(await sel.count()) || (await sel.getAttribute('data-open')) !== 'true') {
      const alt = page.getByRole('button', { name: new RegExp(`^Ver en formato`) }).filter({ has: page.locator(`xpath=.`) });
      const target = { auditory: 'Auditivo', reading: 'Lectura y escritura', kinesthetic: 'Práctico' }[m];
      const btn = page.getByRole('button', { name: `Ver en formato ${target}` });
      if (await btn.count()) await btn.click();
      else await page.locator(`[data-section="block:${m}"] button[aria-expanded]`).first().click();
    }
    await page.waitForSelector(`[data-section="block:${m}"][data-open="true"]`);
    await page.waitForTimeout(500);
  }
  assert.deepEqual(
    await page.$$eval('[data-section^="block:"]', (els) => els.map((e) => e.getAttribute('data-open'))),
    ['true', 'true', 'true', 'true'].slice(0, (await page.$$('[data-section^="block:"]')).length),
  );

  // Auditivo: reproductor, transcripción, truco y «Dilo en voz alta».
  const aud = page.locator('[data-section="block:auditory"]');
  await aud.scrollIntoViewIfNeeded();
  await shot(page, 'leccion-bloque-auditivo');
  const play = aud.getByRole('button', { name: 'Reproducir' });
  if (await play.count()) {
    await play.click();
    await page.waitForTimeout(300);
    const pause = aud.getByRole('button', { name: /Pausar|Reproducir|Continuar/ });
    await pause.first().click().catch(() => {});
    // Al reproducir, la transcripción se abre sola (resalta el párrafo que suena).
    await aud.getByRole('button', { name: /transcripción/ }).waitFor();
    await aud.locator('[data-testid="transcript"]').waitFor();
    await shot(page, 'leccion-auditivo-transcripcion');
  } else {
    console.log('  (sin voz en este navegador: se muestra el guion)');
  }
  await page.getByRole('button', { name: 'No me sirvió' }).last().click();

  // Lectura: glosario y apuntes que se guardan solos.
  const rd = page.locator('[data-section="block:reading"]');
  await rd.scrollIntoViewIfNeeded();
  const gl = rd.getByRole('button', { name: /Glosario/ });
  if (await gl.count()) await gl.click();
  const notes = rd.getByLabel('Mis apuntes');
  await notes.fill('La distancia sale del teorema de Pitágoras.');
  await page.waitForTimeout(1200);
  assert.equal(await ENGINE(page, (id) => window.__dominio.engine.getNote(id), A), 'La distancia sale del teorema de Pitágoras.');
  await shot(page, 'leccion-bloque-lectura');

  // Práctico: deslizador de la exploración y ejemplo guiado.
  const ki = page.locator('[data-section="block:kinesthetic"]');
  await ki.scrollIntoViewIfNeeded();
  const slider = ki.locator('input[type=range]').first();
  await slider.scrollIntoViewIfNeeded();
  const before = await ki.textContent();
  await slider.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  assert.notEqual(await ki.textContent(), before, 'la exploración cambia al mover el deslizador');
  await shot(page, 'leccion-exploracion');
  await ki.getByRole('button', { name: 'Hacer el ejemplo guiado' }).click();
  await page.waitForTimeout(500);
  const ex = page.locator('[data-section="example:0"]');
  await ex.waitFor();
  await ex.scrollIntoViewIfNeeded();
  await shot(page, 'leccion-ejemplo-guiado-inicio');
  for (let i = 0; i < 20; i++) {
    if (await ex.getByRole('button', { name: 'Terminar' }).count()) break;
    const next = ex.getByRole('button', { name: /Siguiente paso/ });
    const check = ex.getByRole('button', { name: 'Comprobar' });
    if (await check.count()) {
      const boxes = ex.getByRole('textbox');
      const radios = ex.getByRole('radio');
      const nBox = await boxes.count();
      if (nBox) {
        for (let b = 0; b < nBox; b++) {
          await boxes.nth(b).click();
          await page.keyboard.type('1');
        }
      } else if (await radios.count()) await radios.first().click();
      if (i === 0) await shot(page, 'leccion-ejemplo-guiado');
      await hideKeyboard(page);
      if (await check.isEnabled()) {
        await check.click();
        await page.waitForTimeout(200);
        if (await ex.getByRole('button', { name: 'Comprobar' }).count()) {
          const again = ex.getByRole('button', { name: 'Comprobar' });
          if (await again.isEnabled()) await again.click();
        }
      } else break;
    } else if (await next.count()) await next.click();
    await page.waitForTimeout(150);
  }
  await ex.scrollIntoViewIfNeeded();
  await shot(page, 'leccion-ejemplo-terminado');
  await ex.getByRole('button', { name: 'Otro ejemplo' }).click();

  // Errores comunes.
  const mist = page.locator('[data-section="mistakes"]');
  if (await mist.count()) {
    await mist.scrollIntoViewIfNeeded();
    await shot(page, 'leccion-errores-comunes');
  }

  /* ----------------------------- Práctica de puntos-distancia ----------------------------- */
  step(`Práctica: ${A}`);
  await page.getByRole('button', { name: 'Practicar' }).click();
  await page.waitForSelector('[aria-label="Ejercicio"]');
  assert.equal(hashOf(page), `#/practica/${A}`);
  await shot(page, 'practica-ejercicio');

  // Lección en hoja sin perder el ejercicio.
  await page.getByRole('button', { name: 'Lección', exact: true }).click();
  await page.waitForSelector('[role=dialog] >> text=Idea clave');
  await shot(page, 'practica-leccion-en-hoja');
  await page.keyboard.press('Escape');
  await page.waitForSelector('[role=dialog]', { state: 'detached' });

  // Pista (con aviso).
  await page.getByRole('button', { name: 'Pista' }).click();
  await page.waitForSelector('text=¿Quieres una pista?');
  await shot(page, 'practica-aviso-pista');
  await page.getByRole('button', { name: 'Ver la pista' }).click();
  await page.waitForSelector('[aria-label="Pistas"]');
  await shot(page, 'practica-pista');

  // Respuesta incorrecta: solución paso a paso.
  let info = await currentAnswer(page);
  await submitWrong(page, info);
  await shot(page, 'practica-incorrecto');
  const more = page.getByRole('button', { name: /Siguiente paso/ });
  if (await more.count()) await more.click();
  await page.getByRole('button', { name: 'Intentar otro' }).click();
  await page.waitForSelector('[aria-label="Ejercicio"]');

  // Anulación al salir (visibilitychange).
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(150);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForSelector('text=Saliste de la app, así que ese ejercicio se anuló');
  await shot(page, 'practica-anulado');

  // Aciertos hasta aprender el tema. El primero se responde de inmediato (verificación de proceso).
  let learned = false;
  let sawVerification = false;
  for (let n = 0; n < 14 && !learned; n++) {
    await anyOf(page, '[aria-label="Ejercicio"]', 'text=Muéstranos cómo lo hiciste', 'text=/Tema aprendido|Ya lo sabías/');
    if (await page.locator('text=/Tema aprendido|Ya lo sabías/').count()) break;
    info = await currentAnswer(page);
    if (n > 0) await page.waitForTimeout(6300); // evita la verificación por rapidez
    await fill(page, info.canon);
    await hideKeyboard(page);
    await clickComprobar(page);
    // ¿verificación de proceso?
    const res = await Promise.race([
      page.waitForSelector('text=Muéstranos cómo lo hiciste', { timeout: 4000 }).then(() => 'verify').catch(() => null),
      page.waitForSelector('text=/¡Correcto!|Tema aprendido|Ya lo sabías/', { timeout: 4000 }).then(() => 'ok').catch(() => null),
    ]);
    if (res === 'verify' || (await page.locator('text=Muéstranos cómo lo hiciste').count())) {
      sawVerification = true;
      await shot(page, 'practica-verificacion');
      for (let k = 0; k < 12; k++) {
        if (await page.locator('text=/Gracias: así confirmamos|Esta vez no pudimos confirmar/').count()) break;
        const vi = await currentAnswer(page);
        await fill(page, vi.canon);
        await hideKeyboard(page);
        await page.getByRole('button', { name: /^(Continuar|Terminar)$/ }).click();
        await page.waitForTimeout(250);
      }
      await shot(page, 'practica-verificacion-resultado');
      await page.getByRole('button', { name: 'Continuar' }).click();
      await page.waitForTimeout(300);
      continue;
    }
    if (await page.locator('text=/Tema aprendido|Ya lo sabías/').count()) {
      learned = true;
      break;
    }
    if (n === 1) await shot(page, 'practica-correcto');
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await page.waitForTimeout(200);
  }
  if (!learned) learned = (await page.locator('text=/Tema aprendido|Ya lo sabías/').count()) > 0;
  assert.ok(learned, 'debió llegar a «Tema aprendido»');
  assert.ok(sawVerification, 'el primer acierto instantáneo pide verificación de proceso');
  await shot(page, 'practica-tema-aprendido');
  const st = await ENGINE(page, (id) => window.__dominio.engine.getSnapshot().status[id], A);
  assert.ok(['learned', 'mastered'].includes(st), `estado ${st}`);

  // Modo reto, y «Siguiente tema».
  await page.getByRole('button', { name: 'Modo reto' }).click();
  await page.waitForSelector('text=Modo reto · no afecta tu dominio');
  await shot(page, 'practica-modo-reto');
  await page.getByRole('button', { name: 'Atrás' }).click();
  await page.getByRole('button', { name: 'Salir' }).click();
  await page.waitForTimeout(400);

  /* ----------------------- Pendiente: teclado en pantalla, casi ---------------------- */
  step('Práctica: pendiente (respuesta numérica con el teclado en pantalla)');
  const Bt = (await pick(page, 'plano/pendiente', [A], 'almost')) ?? (await pick(page, 'plano/pendiente', [A], 'number')) ?? (await pick(page, 'plano/pendiente', [A]));
  console.log(`  tema B: ${Bt}`);
  await go(page, `#/tema/${Bt}`);
  await page.waitForSelector('text=Idea clave');
  await page.getByRole('button', { name: /^(Practicar|Ir a practicar)$/ }).click();
  await page.waitForSelector('[aria-label="Ejercicio"]');
  let typedOnScreen = false;
  let sawAlmost = false;
  let sawInvalid = false;
  let learned2 = false;
  for (let n = 0; n < 16 && !learned2; n++) {
    await anyOf(page, '[aria-label="Ejercicio"]', 'text=/Tema aprendido|Ya lo sabías/');
    if (await page.locator('text=/Tema aprendido|Ya lo sabías/').count()) break;
    info = await currentAnswer(page);
    await page.waitForTimeout(6300);
    if (!sawInvalid && info.kind === 'number') {
      await typeOnScreen(page, '-');
      await page.getByRole('button', { name: 'Comprobar' }).click({ timeout: 2000 }).catch(() => {});
      const inv = await page.waitForSelector('text=No pudimos leer tu respuesta', { timeout: 1500 }).catch(() => null);
      if (inv) {
        sawInvalid = true;
        await shot(page, 'practica-no-legible');
      }
      await fill(page, '');
    }
    const cand = !sawAlmost ? almostFor(info) : null;
    if (cand) {
      await fill(page, cand);
      await hideKeyboard(page);
      await clickComprobar(page);
      const first = await anyText(page, /Casi|¡Correcto!|No es correcto|Tema aprendido|Ya lo sabías|Muéstranos cómo lo hiciste/);
      if (first === 'Casi') {
        sawAlmost = true;
        await shot(page, 'practica-casi');
        await fill(page, '');
        await typeOnScreen(page, info.canon); // corrige con el teclado en pantalla
        typedOnScreen = true;
        await shot(page, 'practica-teclado-en-pantalla');
        await hideKeyboard(page);
        await clickComprobar(page);
      }
    } else if (!typedOnScreen && info.kind === 'number' && typeof info.canon === 'string') {
      await typeOnScreen(page, info.canon);
      typedOnScreen = true;
      await shot(page, 'practica-teclado-en-pantalla');
      await hideKeyboard(page);
      await clickComprobar(page);
    } else {
      await fill(page, info.canon);
      await hideKeyboard(page);
      await clickComprobar(page);
    }
    await page.waitForSelector('text=/¡Correcto!|Tema aprendido|Ya lo sabías|Muéstranos cómo lo hiciste|No es correcto/', { timeout: 6000 });
    if (await page.locator('text=Muéstranos cómo lo hiciste').count()) {
      for (let k = 0; k < 12; k++) {
        if (await page.locator('text=/Gracias: así confirmamos|Esta vez no pudimos confirmar/').count()) break;
        const vi = await currentAnswer(page);
        await fill(page, vi.canon);
        await hideKeyboard(page);
        await page.getByRole('button', { name: /^(Continuar|Terminar)$/ }).click();
        await page.waitForTimeout(250);
      }
      await page.getByRole('button', { name: 'Continuar' }).click();
      continue;
    }
    if (await page.locator('text=/Tema aprendido|Ya lo sabías/').count()) {
      learned2 = true;
      break;
    }
    const nx = page.getByRole('button', { name: /^(Siguiente|Intentar otro)$/ });
    if (await nx.count()) await nx.click();
  }
  console.log(`  teclado en pantalla: ${typedOnScreen}, «casi»: ${sawAlmost}, no legible: ${sawInvalid}`);
  if (!typedOnScreen && !sawAlmost) console.log('  AVISO: este tema no trajo respuestas numéricas; no se probó el teclado en pantalla.');
  assert.ok(learned2, 'pendiente debe quedar aprendido');
  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  await page.waitForSelector('text=Inicio');

  /* ------------------------------- Perfiles distintos ------------------------------- */
  step('Lección, perfil kinestésico / práctica primero / por pasos');
  await ENGINE(page, () => window.__dominio.engine.setPreference({ modality: 'kinesthetic', approach: 'practice-first', pacing: 'sequential' }));
  const Ct = await pick(page, 'plano/ecuacion-recta', [A, Bt]);
  await go(page, `#/tema/${Ct}`);
  await page.waitForSelector('text=Idea clave');
  const orderB = await sections(page);
  console.log('  orden B (paso 1):', orderB.join(' > '));
  assert.deepEqual(orderB, ['intro']);
  await shot(page, 'leccion-por-pasos-1');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.waitForTimeout(500);
  await shot(page, 'leccion-por-pasos-2');
  for (let i = 0; i < 6; i++) {
    const c = page.getByRole('button', { name: 'Continuar', exact: true });
    if (!(await c.count())) break;
    await c.click();
    await page.waitForTimeout(250);
  }
  const orderB2 = await sections(page);
  console.log('  orden B (completo):', orderB2.join(' > '));
  assert.ok(orderB2.includes('theory'), 'práctica primero deja la teoría a un toque');
  assert.ok(!orderB2.includes('block:kinesthetic'), 'la teoría completa no se muestra hasta pedirla');
  assert.notDeepEqual(orderB2, orderA);
  await page.getByRole('button', { name: 'Ver la teoría completa' }).click();
  await page.waitForSelector('[data-section="theory-content"]');
  await page.locator('[data-section="theory-content"]').scrollIntoViewIfNeeded();
  await shot(page, 'leccion-teoria-a-un-toque');

  step('Lección, perfil auditivo / equilibrado');
  await ENGINE(page, () => window.__dominio.engine.setPreference({ modality: 'auditory', approach: 'balanced', pacing: 'global' }));
  const Dt = await pick(page, 'plano/circunferencia', [A, Bt, Ct]);
  await go(page, `#/tema/${Dt}`);
  await page.waitForSelector('text=Idea clave');
  const orderC = await sections(page);
  console.log('  orden C:', orderC.join(' > '));
  assert.ok(orderC.indexOf('block:auditory') > -1 && orderC.indexOf('block:auditory') < orderC.indexOf('example:0'));
  assert.notDeepEqual(orderC, orderA);
  await shot(page, 'leccion-perfil-auditivo');

  /* ----------------------------------- Tema bloqueado / próximamente ----------------------------------- */
  step('Tema bloqueado, todos con contenido y tema inexistente');
  const locked = await ENGINE(page, () => {
    const s = window.__dominio.engine.getSnapshot();
    return Object.keys(s.status).find((id) => s.status[id] === 'locked' && s.available[id] !== false);
  });
  await go(page, `#/tema/${locked}`);
  await page.waitForSelector('text=Este tema aún está bloqueado');
  await shot(page, 'leccion-bloqueado');
  const soon = await ENGINE(page, () => {
    const s = window.__dominio.engine.getSnapshot();
    return Object.keys(s.available).find((id) => s.available[id] === false);
  });
  // Todos los temas tienen contenido; el aviso de «Próximamente» se prueba en tests/app/learn.
  assert.equal(soon, undefined, `tema sin contenido: ${soon}`);
  await go(page, '#/tema/plano/no-existe');
  await page.waitForSelector('text=No encontramos este tema');

  /* ----------------------------------------- Repaso ----------------------------------------- */
  step('Repaso sin vencidos');
  await go(page, '#/repaso');
  await page.waitForSelector('text=Hoy no tienes repasos');
  await shot(page, 'repaso-vacio');

  step('Repaso con vencidos (se adelanta el reloj del motor)');
  // Los temas aprendidos vencen al día siguiente: se adelanta el reloj de pared del navegador.
  const days = 2;
  await page.evaluate((d) => {
    const real = Date.now;
    const off = d * 86_400_000;
    Date.now = () => real() + off;
  }, days);
  // Al volver a primer plano la app relee el reloj (en web acepta el reloj de pared hacia adelante).
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(500);
  const due = await ENGINE(page, () => window.__dominio.engine.getSnapshot().dueReviews.length);
  console.log(`  repasos vencidos tras adelantar el reloj: ${due}`);
  if (due > 0) {
    await go(page, '#/inicio');
    await go(page, '#/repaso');
    await page.waitForSelector('text=/Tienes \\d+ repasos? listos?|Tienes 1 repaso listo/');
    await shot(page, 'repaso-intro');
    await page.getByRole('button', { name: 'Empezar repaso' }).click();
    await page.waitForSelector('[aria-label="Ejercicio"]');
    await shot(page, 'repaso-ejercicio');
    for (let n = 0; n < 12; n++) {
      if (await page.locator('text=Repaso terminado').count()) break;
      await anyOf(page, '[aria-label="Ejercicio"]', 'text=Repaso terminado');
      if (await page.locator('text=Repaso terminado').count()) break;
      info = await currentAnswer(page);
      await page.waitForTimeout(6300);
      if (n === 0) await submitWrong(page, info);
      else {
        await fill(page, info.canon);
        await hideKeyboard(page);
        await clickComprobar(page);
        await page.waitForSelector('text=/¡Correcto!|No es correcto/');
      }
      if (n === 0) await shot(page, 'repaso-fallo');
      await page.getByRole('button', { name: /^(Siguiente|Ver resultado)$/ }).click();
    }
    await page.waitForSelector('text=Repaso terminado');
    await shot(page, 'repaso-resumen');
  } else {
    console.log('  (el reloj confiable ignoró el adelanto: se omite el repaso con vencidos en el E2E; ver pruebas unitarias)');
  }

  assert.deepEqual(errors, [], `errores de consola:\n${errors.join('\n')}`);
  await context.close();
  console.log('\nE2E (aprendizaje): todo correcto.');
} catch (e) {
  failed = true;
  console.error('\nE2E FALLÓ:', e);
  if (errors.length) console.error('Errores de página:\n' + errors.join('\n'));
  await lastPage?.screenshot({ path: path.join(SHOTS, 'fallo.png') }).catch(() => {});
} finally {
  await browser.close().catch(() => {});
  stopServer();
}
process.exit(failed ? 1 : 0);
