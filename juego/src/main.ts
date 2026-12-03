import { App as CapApp } from '@capacitor/app';
import { Battle, type BattleResult } from './app/battle';
import { type Dif } from './core/control';
import { loadSave, persist, save } from './app/storage';
import { deckScreen, difScreen, howScreen, menuScreen, resultScreen, settingsScreen, type Nav } from './app/screens';
import { reduceMotion } from './app/draw';
import './style.css';

const app = document.getElementById('app')!;
const bg = document.getElementById('bg') as HTMLCanvasElement;
let stack: string[] = ['menu'];
let battle: Battle | null = null;
let last: { mode: 'bot' | 'duo'; dif: Dif } = { mode: 'bot', dif: 'normal' };
let seedCounter = (Date.now() & 0x7fffffff) || 1;

const nav: Nav = {
  go(name, p) { if (p === 'reset') stack = ['menu']; else if (name === 'menu') stack = ['menu']; else stack.push(name); show(); },
  back() { if (stack.length > 1) stack.pop(); show(); },
  start(mode, dif) { startBattle(mode, dif, (seedCounter = (seedCounter * 1103515245 + 12345) & 0x7fffffff)); },
};

function show() {
  battle?.destroy(); battle = null;
  const name = stack[stack.length - 1];
  document.body.classList.toggle('in-battle', false);
  app.innerHTML = '';
  bg.style.display = '';
  const f: Record<string, () => HTMLElement> = { menu: () => menuScreen(nav), dif: () => difScreen(nav), deck: () => deckScreen(nav), how: () => howScreen(nav), settings: () => settingsScreen(nav) };
  app.append((f[name] ?? f.menu)());
}

function startBattle(mode: 'bot' | 'duo', dif: Dif, seed: number) {
  battle?.destroy();
  last = { mode, dif };
  stack = ['menu']; // el botón atrás desde la batalla pausa; salir vuelve al menú
  bg.style.display = 'none';
  document.body.classList.add('in-battle');
  app.innerHTML = '';
  battle = new Battle(app, { mode, dif, seed }, onEnd, () => { battle = null; show(); });
}

function onEnd(r: BattleResult) {
  const s = save;
  s.stats.games++;
  s.stats.retosOk += r.stats[0].retosOk + (r.mode === 'duo' ? r.stats[1].retosOk : 0);
  s.stats.retosTotal += r.stats[0].retosTotal + (r.mode === 'duo' ? r.stats[1].retosTotal : 0);
  s.stats.bestStreak = Math.max(s.stats.bestStreak, r.stats[0].bestStreak, r.mode === 'duo' ? r.stats[1].bestStreak : 0);
  if (r.mode === 'bot') { const rec = s.rec[r.dif]; if (r.winner === 0) rec.w++; else if (r.winner === 1) rec.l++; else rec.d++; }
  else if (r.winner === 0) s.duo.p1++; else if (r.winner === 1) s.duo.p2++; else s.duo.d++;
  persist();
  battle?.destroy(); battle = null;
  bg.style.display = '';
  document.body.classList.remove('in-battle');
  app.innerHTML = '';
  app.append(resultScreen(nav, r, () => nav.start(last.mode, last.dif)));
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

(async () => {
  await loadSave();
  animateBg(); show();
  CapApp.addListener('backButton', () => {
    if (battle) battle.back();
    else if (stack.length > 1) nav.back();
    else CapApp.exitApp();
  }).catch(() => {});
  if (import.meta.env.MODE === 'e2e') {
    (window as unknown as { __duelo: unknown }).__duelo = {
      go: (name: string) => { stack = ['menu']; if (name !== 'menu') stack.push(name); show(); },
      start: (mode: 'bot' | 'duo', dif: Dif, seed: number) => startBattle(mode, dif, seed),
      battle: () => battle,
      result: (r: BattleResult, again?: boolean) => { void again; onEnd(r); },
    };
  }
})();
