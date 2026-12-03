const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  const out = (n) => p.screenshot({ path: `capturas/${n}.png` });
  const T = (f, a) => p.evaluate(f, a);
  await p.goto('http://127.0.0.1:4330/'); await p.waitForTimeout(600);
  await out('01-menu');
  await T(() => window.__trazo.unlockAll()); await p.reload(); await p.waitForTimeout(400);
  await T(() => window.__trazo.go({ n: 'worlds' })); await p.waitForTimeout(300); await out('02-mundos');
  const lvl = async (w, l, near, name) => {
    await T(([w, l]) => window.__trazo.go({ n: 'game', w, l }), [w, l]); await p.waitForTimeout(400);
    await T((n) => window.__trazo.game().nearSolution(n), near); await p.waitForTimeout(900); await out(name);
  };
  await lvl(0, 3, 0, '03-nivel-recta');
  await lvl(1, 4, 1, '04-nivel-parabola');
  await lvl(4, 5, 2, '05-nivel-senoidal');
  await T(() => window.__trazo.go({ n: 'game', w: 0, l: 2 })); await p.waitForTimeout(300);
  await T(() => window.__trazo.game().solve()); await p.waitForTimeout(3400); await out('06-victoria');
  await T(() => window.__trazo.go({ n: 'timed' })); await p.waitForTimeout(300);
  await T(() => window.__trazo.game().nearSolution(0)); await p.waitForTimeout(1500); await out('07-contrarreloj');
  await T(() => window.__trazo.go({ n: 'howto' })); await p.waitForTimeout(300); await out('08-como-jugar');
  await b.close();
})();
