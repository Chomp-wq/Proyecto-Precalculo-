// Capturas de Math Royale (390×844, escala 2). Uso: ver README (compilar en modo e2e y levantar `vite preview` en el 4331).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../capturas');
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  for (const f of fs.readdirSync(DIR)) if (f.endsWith('.png')) fs.unlinkSync(path.join(DIR, f));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const wait = (ms) => p.waitForTimeout(ms);
  const out = (n) => p.screenshot({ path: path.join(DIR, n + '.png') });
  const ev = (fn, arg) => p.evaluate(fn, arg);
  await p.goto('http://127.0.0.1:4331/'); await wait(700);
  // perfil de ejemplo: liga 2, monedas y copias para mejorar
  await ev(() => {
    const s = window.__duelo.save();
    s.rank = 520; s.bestRank = 520; s.bestLeague = 1; s.coins = 640;
    for (const [k, n, l] of [['puntos', 12, 3], ['recta', 9, 2], ['parabola', 6, 2], ['senoide', 3, 1], ['vector', 5, 2], ['asintota', 4, 1], ['exponencial', 1, 1], ['integral', 8, 3], ['raiz', 7, 1], ['elipse', 3, 1], ['valorabs', 2, 1]]) { s.collection[k].copies = n; s.collection[k].level = l; }
    s.decks[1] = ['puntos', 'raiz', 'recta', 'elipse', 'valorabs', 'parabola', 'vector', 'integral'];
  });
  await ev(() => window.__duelo.go('menu')); await wait(300); await out('01-menu');
  await ev(() => window.__duelo.go('collection')); await wait(300); await out('02-coleccion');
  await ev(() => window.__duelo.go('decks')); await wait(300);
  await p.locator('.tab').nth(1).click(); await wait(150);
  await p.locator('.dk .tgrid').first().locator('.tile').nth(5).click(); await wait(250); await out('03-editor-mazo'); // ficha de la Parábola
  await p.locator('.overlay .btn', { hasText: 'Cerrar' }).click(); await wait(150);
  await ev(() => window.__duelo.go('leagues')); await wait(300); await out('04-ligas');

  // batalla contra el bot
  await ev(() => window.__duelo.start('bot', 'normal', 7)); await wait(400);
  await ev(() => window.__duelo.battle().advance(1.2)); await wait(250); await out('05-batalla-inicio');
  await ev(() => {
    const bt = window.__duelo.battle(), s = bt.sim;
    bt.advance(1);
    s.sides[0].hand = ['parabola', 'recta', 'senoide', 'integral']; s.sides[0].energy = 8;
    s.spawn(0, 'elipse', 270, 335); s.spawn(0, 'vector', 90, 292); s.spawn(0, 'puntos', 100, 318); s.spawn(0, 'parabola', 80, 360); s.spawn(0, 'senoide', 250, 300);
    s.spawn(1, 'sucesion', 90, 165); s.spawn(1, 'recta', 270, 215); s.spawn(1, 'valorabs', 95, 215); s.spawn(1, 'puntos', 120, 200); s.spawn(1, 'raiz', 260, 150);
    for (let i = 0; i < 10; i++) bt.advance(0.1);
    const v = s.structs.find((x) => x.team === 1 && x.kind === 'vertex' && x.lane === 0); s.hit(v, v.hp + 1, 0); // cae un Vértice: corona y zona ampliada
    bt.advance(1.3);
    s.spawn(0, 'integral', 105, 215); s.spawn(1, 'derivada', 262, 190);
    bt.panels[0].sel = 1; bt.advance(0.55);
  });
  await wait(250); await out('06-batalla-accion');
  // reto resuelto
  await ev(() => { const bt = window.__duelo.battle(); bt.panels[0].sel = -1; bt.sim.sides[0].energy = 3; });
  const idx = await ev(() => window.__duelo.battle().panels[0].reto.correct);
  await p.locator('.mrb-panel.t0 .mrb-opt').nth(idx).dispatchEvent('pointerdown', { pointerId: 1, bubbles: true });
  await wait(120); await out('07-reto');
  // victoria con tres coronas
  await ev(() => {
    const bt = window.__duelo.battle(), s = bt.sim;
    for (const x of s.structs) if (x.team === 1) s.hit(x, x.hp + 1, 0);
    bt.advance(0.2);
  });
  await wait(2800);
  const chest = p.locator('.chestbtn'); if (await chest.count()) await chest.click({ force: true });
  await wait(900); await out('08-victoria');
  // 2 jugadores
  await ev(() => window.__duelo.start('duo', 'normal', 11)); await wait(400);
  await ev(() => {
    const bt = window.__duelo.battle(), s = bt.sim; bt.advance(4);
    s.spawn(0, 'vector', 90, 330); s.spawn(0, 'puntos', 100, 350); s.spawn(0, 'parabola', 270, 370); s.spawn(0, 'senoide', 260, 330);
    s.spawn(1, 'recta', 90, 190); s.spawn(1, 'parabola', 270, 130); s.spawn(1, 'puntos', 120, 215); s.spawn(1, 'exponencial', 270, 200);
    s.sides[0].energy = 6.4; s.sides[1].energy = 8.2; bt.panels[1].sel = 0;
    for (let i = 0; i < 60; i++) { bt.advance(0.1); if (s.projs.some((q) => q.kind === 'arc')) break; }
  });
  await wait(250); await out('09-dos-jugadores');
  await ev(() => window.__duelo.go('how')); await wait(300); await out('10-como-jugar');
  await ev(() => window.__duelo.go('duo')); await wait(300);
  await p.locator('.pick.p2 .tile').nth(4).click(); await wait(250); await out('11-ficha-dos-jugadores');
  await b.close();
  if (errs.length) { console.log('ERRORES', errs.join('\n')); process.exit(1); }
  console.log('capturas listas:', fs.readdirSync(DIR).join(' '));
})();
