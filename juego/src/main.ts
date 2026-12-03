import './style.css';
import { loadSave, save, persist } from './app/storage';
import { initBackground, startLoop } from './app/loop';
import { initNav, render, go, game, Screen } from './app/screens';

declare global { interface Window { __trazo?: unknown } }

async function boot() {
  await loadSave();
  initBackground();
  initNav();
  render();
  startLoop();
  if (import.meta.env.MODE === 'e2e') {
    window.__trazo = {
      go: (s: Screen) => go(s),
      game: () => game,
      unlockAll: () => { for (let w = 0; w < 6; w++) for (let l = 0; l < 8; l++) save.done[`${w}-${l}`] = 3 - (l % 3) ; save.tut = true; save.best = 840; persist(); },
      dismissTutorial: () => { save.tut = true; },
    };
  }
}
void boot();
