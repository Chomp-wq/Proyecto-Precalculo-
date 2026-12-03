const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  const out = (n) => p.screenshot({ path: `capturas/${n}.png` });
  const wait = (ms) => p.waitForTimeout(ms);
  await p.goto('http://127.0.0.1:4331/'); await wait(700);
  await out('01-menu');
  await p.evaluate(() => window.__duelo.go('deck')); await wait(300); await out('02-mazo');
  await p.evaluate(() => window.__duelo.start('bot', 'normal', 7)); await wait(300);
  await p.evaluate(() => window.__duelo.battle().advance(1)); await wait(200); await out('03-batalla-inicio');
  // acción: despliega unidades de ambos bandos
  await p.evaluate(() => {
    const bt = window.__duelo.battle(), s = bt.sim;
    bt.advance(2);
    s.spawn(0, 'vector', 90, 330); s.spawn(0, 'puntos', 100, 350); s.spawn(0, 'parabola', 270, 370); s.spawn(0, 'senoide', 260, 330); s.spawn(0, 'exponencial', 180, 400);
    s.spawn(1, 'recta', 90, 190); s.spawn(1, 'parabola', 270, 130); s.spawn(1, 'puntos', 120, 215); s.spawn(1, 'asintota', 270, 205); s.spawn(1, 'senoide', 100, 130);
    s.sides[0].energy = 7; bt.panels[0].sel = 2;
    for (let i = 0; i < 40; i++) { bt.advance(0.1); if (s.projs.some((q) => q.kind === 'arc')) break; }
  });
  await wait(250); await out('04-batalla-accion');
  // reto: respuesta correcta
  await p.evaluate(() => { const bt = window.__duelo.battle(); bt.sim.sides[0].energy = 3; bt.panels[0].sel = -1; });
  const idx = await p.evaluate(() => window.__duelo.battle().panels[0].reto.correct);
  await p.locator('.panel.t0 .opt').nth(idx).dispatchEvent('pointerdown', { pointerId: 1, bubbles: true });
  await wait(120); await out('05-reto');
  await p.evaluate(() => { const bt = window.__duelo.battle(); bt.forceEnd(); }); await wait(2500); await out('06-victoria');
  await p.evaluate(() => window.__duelo.go('how')); await wait(300); await out('07-como-jugar');
  // dos jugadores
  await p.evaluate(() => window.__duelo.start('duo', 'normal', 11)); await wait(300);
  await p.evaluate(() => {
    const bt = window.__duelo.battle(), s = bt.sim; bt.advance(3);
    s.spawn(0, 'vector', 90, 330); s.spawn(0, 'puntos', 100, 350); s.spawn(0, 'parabola', 270, 370); s.spawn(0, 'senoide', 260, 330);
    s.spawn(1, 'recta', 90, 190); s.spawn(1, 'parabola', 270, 130); s.spawn(1, 'puntos', 120, 215); s.spawn(1, 'exponencial', 270, 200);
    s.sides[0].energy = 6.4; s.sides[1].energy = 8.2; bt.panels[1].sel = 0;
    for (let i = 0; i < 60; i++) { bt.advance(0.1); if (s.projs.some((q) => q.kind === 'arc')) break; }
  });
  await wait(250); await out('08-dos-jugadores');
  await ctx.setDefaultTimeout(5000);
  const small = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, hasTouch: true });
  const q = await small.newPage(); await q.goto('http://127.0.0.1:4331/'); await q.waitForTimeout(500);
  await q.evaluate(() => window.__duelo.start('duo', 'normal', 11)); await q.waitForTimeout(300);
  await q.evaluate(() => window.__duelo.battle().advance(5)); await q.waitForTimeout(200);
  await q.screenshot({ path: 'capturas/tmp-360x740.png' });
  await p.evaluate(() => window.__duelo.start('duo', 'normal', 12)); await wait(300);
  await p.evaluate(() => { const bt = window.__duelo.battle(); bt.advance(1); bt.forceEnd(); }); await wait(2500); await out('tmp-resultado-2j');
  await b.close();
})();
