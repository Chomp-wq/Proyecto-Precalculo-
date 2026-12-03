import { App as CapApp } from '@capacitor/app';
import { Battle, type BattleOpts, type BattleResult } from './app/battle';
import { type Dif } from './core/control';
import { loadSave, persist, save } from './app/storage';
import { collectionScreen, decksScreen, difScreen, duoScreen, howScreen, leaguesScreen, menuScreen, resultScreen, settingsScreen, type DuoStart, type Nav, type Route } from './app/screens/index';
import { reduceMotion } from './app/draw';
import { liveUpdate, READY_TEXT } from './app/liveUpdate';
import { closeCardSheet } from './app/screens/cardinfo';
import { LEAGUES, leagueAt } from './meta/leagues';
import { activeDeck, levelsOf } from './meta/profile';
import { applyMatch } from './meta/progress';
import { makeRival } from './meta/rival';
import './style.css';

const app = document.getElementById('app')!;
const bg = document.getElementById('bg') as HTMLCanvasElement;
let stack: string[] = ['menu'];
let battle: Battle | null = null;
let last: { mode: 'bot'; dif: Dif } | { mode: 'duo'; cfg: DuoStart } = { mode: 'bot', dif: 'normal' };
let seedCounter = (Date.now() & 0x7fffffff) || 1;
const nextSeed = () => (seedCounter = (seedCounter * 1103515245 + 12345) & 0x7fffffff);

const nav: Nav = {
  go(name, p) { if (p === 'reset' || name === 'menu') stack = ['menu']; else stack.push(name); show(); },
  back() { if (stack.length > 1) stack.pop(); show(); },
  startBot(dif) { startBot(dif, nextSeed()); },
  startDuo(cfg) { startDuo(cfg, nextSeed()); },
};

function show() {
  battle?.destroy(); battle = null;
  const name = stack[stack.length - 1] as Route;
  document.body.classList.toggle('in-battle', false);
  app.innerHTML = '';
  bg.style.display = '';
  const f: Record<Route, () => HTMLElement> = {
    menu: () => menuScreen(nav), dif: () => difScreen(nav), duo: () => duoScreen(nav), decks: () => decksScreen(nav),
    collection: () => collectionScreen(nav), leagues: () => leaguesScreen(nav), how: () => howScreen(nav), settings: () => settingsScreen(nav),
  };
  app.append((f[name] ?? f.menu)());
}

let curSeed = 1;
function launch(opts: BattleOpts) {
  battle?.destroy();
  curSeed = opts.seed;
  stack = ['menu']; // el botón atrás desde la batalla pausa; salir vuelve al menú
  bg.style.display = 'none';
  document.body.classList.add('in-battle');
  app.innerHTML = '';
  battle = new Battle(app, opts, onEnd, () => { battle = null; show(); });
}
function startBot(dif: Dif, seed: number) {
  last = { mode: 'bot', dif };
  const deck = activeDeck(save), rival = makeRival(save.rank, dif, seed, deck.reduce((a, id) => a + levelsOf(save, deck)[id]!, 0) / deck.length);
  launch({ mode: 'bot', dif, seed, decks: [deck, rival.deck], levels: [levelsOf(save, deck), rival.levels], theme: LEAGUES[leagueAt(save.rank)].theme });
}
function startDuo(cfg: DuoStart, seed: number) {
  last = { mode: 'duo', cfg };
  launch({ mode: 'duo', dif: 'normal', seed, decks: cfg.decks, levels: cfg.levels, theme: cfg.theme });
}
const again = () => { if (last.mode === 'bot') startBot(last.dif, nextSeed()); else startDuo(last.cfg, nextSeed()); };

function onEnd(r: BattleResult) {
  const duo = r.mode === 'duo';
  const crowns = r.crowns;
  const human = duo ? [r.stats[0], r.stats[1]] : [r.stats[0]];
  const out = applyMatch(save, {
    mode: r.mode, dif: r.dif, winner: r.winner, crowns,
    retosOk: human.reduce((a, x) => a + x.retosOk, 0), retosTotal: human.reduce((a, x) => a + x.retosTotal, 0),
    bestStreak: Math.max(...human.map((x) => x.bestStreak)),
  }, curSeed);
  persist();
  battle?.destroy(); battle = null;
  bg.style.display = '';
  document.body.classList.remove('in-battle');
  app.innerHTML = '';
  app.append(resultScreen(nav, { mode: r.mode, dif: r.dif, winner: r.winner, reason: r.reason, crowns, time: r.time, stats: r.stats, out }, again));
}

// fondo animado de curvas
function animateBg() {
  const c = bg.getContext('2d')!; const rm = reduceMotion();
  const loop = (t: number) => {
    if (bg.style.display !== 'none') {
      const w = (bg.width = innerWidth), hh = (bg.height = innerHeight);
      c.fillStyle = '#070b1e'; c.fillRect(0, 0, w, hh);
      c.lineWidth = 2;
      [['#38e8ff', 0.30, 40], ['#ff3d9a', 0.52, 55], ['#ffa534', 0.72, 30]].forEach(([col, y, a], i) => {
        c.strokeStyle = col as string; c.globalAlpha = 0.35; c.beginPath();
        for (let x = 0; x <= w; x += 6) { const yy = hh * (y as number) + Math.sin(x / 55 + (rm ? 0 : t / 900) * (1 + i * 0.3) + i) * (a as number); x ? c.lineTo(x, yy) : c.moveTo(x, yy); }
        c.stroke();
      });
      c.globalAlpha = 0.08; c.strokeStyle = '#7f95ff'; c.beginPath();
      for (let x = 0; x < w; x += 30) { c.moveTo(x, 0); c.lineTo(x, hh); } for (let y = 0; y < hh; y += 30) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke(); c.globalAlpha = 1;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/** Actualizaciones web: confirma el arranque, busca al abrir y al volver, y avisa sin interrumpir (nunca en batalla). */
function startLiveUpdate() {
  void liveUpdate.init();
  // Dos cuadros después de la primera pantalla = ya se pintó.
  requestAnimationFrame(() => requestAnimationFrame(() => void liveUpdate.markReady()));
  setTimeout(() => void liveUpdate.autoCheck(), 3000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void liveUpdate.autoCheck(); });
  CapApp.addListener('resume', () => void liveUpdate.autoCheck()).catch(() => {});
  let announced = '';
  const tryAnnounce = () => {
    const st = liveUpdate.getState().status;
    if (st.kind !== 'ready' || announced === st.version || battle || document.body.classList.contains('in-battle')) return;
    announced = st.version;
    const t = document.createElement('div'); t.className = 'ota-toast'; t.setAttribute('role', 'status'); t.textContent = READY_TEXT;
    document.body.append(t); setTimeout(() => t.remove(), 6000);
  };
  liveUpdate.subscribe(tryAnnounce);
  setInterval(tryAnnounce, 8000);
}

(async () => {
  await loadSave();
  animateBg(); show();
  startLiveUpdate();
  CapApp.addListener('backButton', () => {
    if (closeCardSheet()) return;
    if (battle) battle.back();
    else if (stack.length > 1) nav.back();
    else CapApp.exitApp();
  }).catch(() => {});
  if (import.meta.env.MODE === 'e2e') {
    (window as unknown as { __duelo: unknown }).__duelo = {
      go: (name: string) => { stack = ['menu']; if (name !== 'menu') stack.push(name); show(); },
      save: () => save,
      start: (mode: 'bot' | 'duo', dif: Dif, seed: number) => {
        if (mode === 'bot') startBot(dif, seed);
        else { const d = activeDeck(save); startDuo({ decks: [d, d.slice()], levels: [levelsOf(save, d), levelsOf(save, d)], theme: LEAGUES[save.bestLeague].theme }, seed); }
      },
      battle: () => battle,
      result: (r: BattleResult, again?: boolean) => { void again; onEnd(r); },
    };
  }
})();
