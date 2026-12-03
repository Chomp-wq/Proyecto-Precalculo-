import { FAMILIES } from '../core/families';
import { App } from '@capacitor/app';
import { Game } from './game';
import { addFrame, starPath, fitCanvas, reduced } from './loop';
import { sfx } from './audio';
import { save, persist, resetSave, starsOf, worldDone, worldStars, worldUnlocked, levelUnlocked, recordLevel } from './storage';

export type Screen =
  | { n: 'menu' } | { n: 'worlds' } | { n: 'levels'; w: number } | { n: 'game'; w: number; l: number }
  | { n: 'timed' } | { n: 'howto' } | { n: 'settings' };

const root = () => document.getElementById('app')!;
const stack: Screen[] = [{ n: 'menu' }];
let cleanup: (() => void) | null = null;
export let game: Game | null = null;
const closers: (() => void)[] = [];

export const go = (s: Screen) => { stack.push(s); render(); };
export const replace = (s: Screen) => { stack[stack.length - 1] = s; render(); };
export function back() {
  const c = closers.pop();
  if (c) return c();
  if (stack.length <= 1) { App.exitApp().catch(() => {}); return; }
  stack.pop(); render();
}
export function initNav() { App.addListener('backButton', () => back()).catch(() => {}); }

const html = (s: string) => { const d = document.createElement('div'); d.className = 'screen'; d.innerHTML = s; return d; };
const header = (t: string) => `<div class="hdr"><button class="ibtn" data-back aria-label="Atrás">‹</button><h1>${t}</h1></div>`;
const STAR = (n: number, max = 3) => `<span class="st">${'★'.repeat(n)}<span class="off">${'★'.repeat(max - n)}</span></span>`;

export function render() {
  cleanup?.(); cleanup = null; game?.destroy(); game = null; closers.length = 0;
  const r = root(); r.innerHTML = '';
  const s = stack[stack.length - 1];
  let el: HTMLElement | null = null;
  switch (s.n) {
    case 'menu': el = menu(); break;
    case 'worlds': el = worlds(); break;
    case 'levels': el = levels(s.w); break;
    case 'howto': el = howto(); break;
    case 'settings': el = settings(); break;
    case 'game': startGame(r, s.w, s.l); break;
    case 'timed': startTimed(r); break;
  }
  if (el) {
    r.appendChild(el);
    el.querySelector('[data-back]')?.addEventListener('click', () => { sfx.tap(); back(); });
  }
}

function startGame(r: HTMLElement, w: number, l: number) {
  game = new Game(r, {
    mode: 'campaign', world: w, level: l,
    onExit: () => back(),
    onWon: (stars) => {
      const had = worldUnlocked(w + 1);
      recordLevel(w, l, stars);
      return w < 5 && !had && worldUnlocked(w + 1) ? w + 1 : null;
    },
    onNext: () => replace({ n: 'game', w, l: l + 1 }),
    onReplay: () => replace({ n: 'game', w, l }),
  });
}
function startTimed(r: HTMLElement) {
  game = new Game(r, { mode: 'timed', world: 0, level: 0, onExit: () => back(), onReplay: () => replace({ n: 'timed' }) });
}

function menu(): HTMLElement {
  const el = html(`
    <div class="menu">
      <div class="logo"><canvas></canvas><h1 class="title">Trazo</h1><p class="sub">Haz que la curva pase por las estrellas</p></div>
      <div class="mbtns">
        <button class="btn primary big" data-g="worlds">Campaña</button>
        <button class="btn big" data-g="timed">Contrarreloj <small>Récord: ${save.best}</small></button>
        <button class="btn" data-g="howto">Cómo jugar</button>
        <button class="btn" data-g="settings">Ajustes</button>
      </div></div>`);
  el.querySelectorAll<HTMLElement>('[data-g]').forEach((b) =>
    b.addEventListener('click', () => { sfx.tap(); go({ n: b.dataset.g } as Screen); }));
  const cv = el.querySelector('canvas')!;
  const W = Math.min(340, innerWidth - 32), H = 130;
  const g = fitCanvas(cv, W, H);
  const pts = [0.18, 0.5, 0.82];
  const fy = (u: number, ph: number) => H / 2 + Math.sin(u * Math.PI * 2 + ph) * H * 0.3;
  const draw = (t: number) => {
    g.clearRect(0, 0, W, H);
    const ph = reduced() ? 0 : t * 1.2;
    g.beginPath();
    for (let i = 0; i <= 120; i++) { const u = i / 120; i ? g.lineTo(u * W, fy(u, ph)) : g.moveTo(0, fy(0, ph)); }
    g.lineCap = 'round'; g.strokeStyle = '#4de1ff'; g.lineWidth = 4; g.shadowColor = '#4de1ff'; g.shadowBlur = 16; g.stroke();
    g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
    pts.forEach((u, i) => {
      starPath(g, u * W, fy(u, ph), 11 + (reduced() ? 0 : Math.sin(t * 3 + i) * 1.5));
      g.fillStyle = '#ffe27a'; g.shadowColor = '#ffd23f'; g.shadowBlur = 16; g.fill(); g.shadowBlur = 0;
    });
  };
  draw(0);
  cleanup = reduced() ? null : addFrame((t) => draw(t));
  return el;
}

function worlds(): HTMLElement {
  const cards = FAMILIES.map((f, w) => {
    const un = worldUnlocked(w);
    return `<button class="card world${un ? '' : ' locked'}" data-w="${w}" style="--c:${f.color}" ${un ? '' : 'disabled'}>
      <span class="wnum">${w + 1}</span>
      <span class="wmain"><b>${f.name}</b>
        <small>${un ? `${worldDone(w)}/8 niveles` : `Bloqueado · supera 5 niveles de ${FAMILIES[w - 1]?.name ?? ''}`}</small></span>
      <span class="wst">${un ? `★ ${worldStars(w)}/24` : '🔒'}</span></button>`;
  }).join('');
  const el = html(`${header('Campaña')}<div class="list">${cards}</div>`);
  el.querySelectorAll<HTMLElement>('[data-w]').forEach((b) => b.addEventListener('click', () => { sfx.tap(); go({ n: 'levels', w: +b.dataset.w! }); }));
  return el;
}

function levels(w: number): HTMLElement {
  const f = FAMILIES[w];
  const tiles = Array.from({ length: 8 }, (_, l) => {
    const ok = levelUnlocked(w, l), st = starsOf(w, l);
    return `<button class="tile${ok ? '' : ' locked'}" data-l="${l}" ${ok ? '' : 'disabled'}>
      <span class="tn">${ok ? l + 1 : '🔒'}</span>${ok ? STAR(st) : ''}</button>`;
  }).join('');
  const el = html(`${header(f.name)}<div class="lv-head" style="--c:${f.color}"><div class="eqs">${f.eq(f.params.map((p) => p.vals[Math.min(p.vals.length - 1, f.id === 4 ? 1 : 4)]))}</div>
    <small>Estrellas: ${worldStars(w)}/24</small></div><div class="grid" style="--c:${f.color}">${tiles}</div>`);
  el.querySelectorAll<HTMLElement>('[data-l]').forEach((b) => b.addEventListener('click', () => { sfx.tap(); go({ n: 'game', w, l: +b.dataset.l! }); }));
  return el;
}

function howto(): HTMLElement {
  return html(`${header('Cómo jugar')}<div class="list">
    <div class="card how"><span class="wnum">1</span><div><b>Mira las estrellas</b><p>Cada nivel muestra estrellas en el plano. Tu curva debe pasar por todas.</p></div></div>
    <div class="card how"><span class="wnum">2</span><div><b>Ajusta los parámetros</b><p>Con los botones <b>−</b> y <b>+</b> cambias números como la pendiente o el desplazamiento. Cada toque es un movimiento. La ecuación se actualiza al instante.</p></div></div>
    <div class="card how"><span class="wnum">3</span><div><b>Enciende todas</b><p>Cuando una estrella brilla, tu curva ya pasa por ella. Gana más estrellas ★ si te acercas al «par», el mínimo de movimientos. Una pista te cuesta una estrella.</p></div></div>
  </div>`);
}

function settings(): HTMLElement {
  const el = html(`${header('Ajustes')}<div class="list">
    <button class="card row" data-t="sound"><span>Sonido</span><b class="sw"></b></button>
    <button class="card row" data-t="vib"><span>Vibración</span><b class="sw"></b></button>
    <button class="btn danger" data-reset>Reiniciar progreso</button>
    <p class="dim center">Trazo 1.0 · sin conexión, sin anuncios</p></div>`);
  const sync = () => el.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => {
    const on = save[b.dataset.t as 'sound' | 'vib'];
    b.querySelector('.sw')!.textContent = on ? 'Sí' : 'No';
    b.classList.toggle('on', on);
  });
  sync();
  el.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.t as 'sound' | 'vib'; save[k] = !save[k]; persist(); sync(); sfx.tap();
  }));
  el.querySelector('[data-reset]')!.addEventListener('click', () => {
    const m = document.createElement('div');
    m.className = 'overlay';
    m.innerHTML = `<div class="card"><h2>¿Reiniciar progreso?</h2><p>Se borrarán tus niveles, estrellas y récord. No se puede deshacer.</p>
      <div class="btns"><button class="btn danger" data-y>Sí, borrar todo</button><button class="btn" data-n>Cancelar</button></div></div>`;
    el.appendChild(m);
    const close = () => { m.remove(); const i = closers.indexOf(close); if (i >= 0) closers.splice(i, 1); };
    closers.push(close);
    m.querySelector('[data-n]')!.addEventListener('click', close);
    m.querySelector('[data-y]')!.addEventListener('click', () => { resetSave(); close(); sync(); });
  });
  return el;
}
