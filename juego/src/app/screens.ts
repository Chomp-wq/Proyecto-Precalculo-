import { CARDS, CARD_IDS } from '../core/cards';
import { DIFS, type Dif } from '../core/control';
import { type BattleResult } from './battle';
import { cardIcon, COL } from './draw';
import { resetRecords, save } from './storage';
import { persist } from './storage';
import { sfx } from './audio';

export interface Nav { go(name: string, p?: unknown): void; back(): void; start(mode: 'bot' | 'duo', dif: Dif): void }

const h = (tag: string, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const btn = (txt: string, cls: string, fn: () => void) => { const b = h('button', 'btn ' + cls, txt) as HTMLButtonElement; b.type = 'button'; b.addEventListener('click', () => { sfx('ui'); fn(); }); return b; };
const top = (nav: Nav, title: string) => { const t = h('div', 'topbar'); const b = btn('‹', 'icon', () => nav.back()); b.setAttribute('aria-label', 'Atrás'); t.append(b, h('h2', '', title)); return t; };
const screen = (cls: string) => h('div', 'screen ' + cls);

export function menuScreen(nav: Nav): HTMLElement {
  const s = screen('menu');
  const tot = Object.values(save.rec).reduce((a, r) => a + r.w, 0);
  s.append(
    h('div', 'logo', `<div class="logo-top">DUELO DE</div><div class="logo-main"><span>f</span><span class="paren">(</span><span>x</span><span class="paren">)</span></div><div class="logo-sub">FUNCIONES</div>`),
    h('p', 'tag', 'Batalla de cartas con precálculo: acierta retos para ganar energía.'),
  );
  const col = h('div', 'stack');
  col.append(
    btn('Contra el bot', 'primary', () => nav.go('dif')),
    btn('2 jugadores <small>(mismo teléfono)</small>', 'magenta', () => nav.start('duo', 'normal')),
    btn('Mazo', '', () => nav.go('deck')),
    btn('Cómo jugar', '', () => nav.go('howto')),
    btn('Ajustes', 'ghost', () => nav.go('settings')),
  );
  s.append(col, h('p', 'foot', `Victorias contra el bot: ${tot} · Duelos 2J: ${save.duo.p1}–${save.duo.p2}`));
  return s;
}

export function difScreen(nav: Nav): HTMLElement {
  const s = screen('dif'); s.append(top(nav, 'Dificultad'));
  const col = h('div', 'stack');
  (Object.keys(DIFS) as Dif[]).forEach((d) => {
    const r = save.rec[d];
    const b = btn(`${DIFS[d].nombre}<small>${DIFS[d].desc}</small><em>Récord: ${r.w} V · ${r.l} D · ${r.d} E</em>`, d === 'normal' ? 'primary tall' : 'tall', () => nav.start('bot', d));
    col.append(b);
  });
  s.append(col); return s;
}

export function deckScreen(nav: Nav): HTMLElement {
  const s = screen('deck'); s.append(top(nav, 'Tu mazo'));
  const list = h('div', 'cards');
  const tgt = { tierra: 'Terrestres', todo: 'Tierra y aire', estructuras: 'Solo estructuras' };
  for (const id of CARD_IDS) {
    const d = CARDS[id];
    const stats = d.kind === 'hechizo'
      ? `<span>Daño ${d.dmg}</span><span>Radio ${d.splash}</span><span>Cualquier punto</span>`
      : d.kind === 'muro' ? `<span>Vida ${d.hp}</span><span>Dura 30 s</span><span>Frena a los enemigos</span>`
        : `<span>Vida ${d.hp * (d.count || 1) > d.hp ? d.hp + '×' + d.count : d.hp}</span><span>Daño ${d.dmg}</span><span>Vel. ${d.speed}</span><span>Alcance ${d.range}</span><span>${tgt[d.hits]}</span>${d.air ? '<span>Aérea</span>' : ''}`;
    const c = h('article', 'fcard', `
      <div class="fi"><img src="${cardIcon(id, 64, COL.cyan)}" alt=""><b>${d.cost}</b></div>
      <div class="fb"><h3>${d.nombre} <code>${d.formula}</code></h3><p class="rol">${d.rol}</p><div class="chips">${stats}</div><p class="idea">${d.idea}</p></div>`);
    list.append(c);
  }
  s.append(list); return s;
}

export function howScreen(nav: Nav): HTMLElement {
  const s = screen('how'); s.append(top(nav, 'Cómo jugar'));
  const L = h('div', 'cards');
  const tiles: Array<[string, string, string]> = [
    ['1', 'Resuelve retos, gana energía', 'Abajo siempre hay un reto de precálculo con 4 opciones. Si aciertas ganas +2 de energía al instante (+3 con racha de 3). Si fallas, se bloquea 4 s y verás la respuesta.'],
    ['2', 'Juega cartas', 'Toca una carta de tu mano y luego un punto de TU mitad de la arena (los hechizos van en cualquier punto). La carta cuesta energía: la barra llena 1 punto cada 2.8 s.'],
    ['3', 'Derriba el Origen', 'Cada bando tiene un Origen (O) y dos Vértices (V). Si cae tu Origen, pierdes. A los 3 minutos gana quien haya derribado más Vértices; si hay empate, 1 minuto de muerte súbita.'],
    ['4', 'Modo 2 jugadores', 'Deja el teléfono en la mesa: cada jugador se sienta en un extremo. Cada uno tiene su mano, su energía y su propio reto, y pueden tocar a la vez. El de arriba despliega en la mitad superior.'],
  ];
  tiles.forEach(([n, t, d]) => L.append(h('article', 'fcard how', `<div class="fi num">${n}</div><div class="fb"><h3>${t}</h3><p class="idea">${d}</p></div>`)));
  s.append(L); return s;
}

export function settingsScreen(nav: Nav): HTMLElement {
  const s = screen('settings'); s.append(top(nav, 'Ajustes'));
  const col = h('div', 'stack');
  const toggle = (label: string, key: 'sound' | 'vib') => {
    const b = h('button', 'btn toggle', '') as HTMLButtonElement; b.type = 'button';
    const paint = () => { b.innerHTML = `${label}<em class="${save[key] ? 'on' : ''}">${save[key] ? 'Sí' : 'No'}</em>`; b.setAttribute('aria-pressed', String(save[key])); };
    paint(); b.addEventListener('click', () => { save[key] = !save[key]; persist(); paint(); sfx('ui'); }); return b;
  };
  const del = h('button', 'btn danger', 'Borrar récords') as HTMLButtonElement; del.type = 'button';
  let armed = false;
  del.addEventListener('click', () => { if (!armed) { armed = true; del.textContent = 'Toca otra vez para confirmar'; setTimeout(() => { armed = false; del.textContent = 'Borrar récords'; }, 3000); } else { resetRecords(); armed = false; del.textContent = 'Récords borrados'; } });
  col.append(toggle('Sonido', 'sound'), toggle('Vibración', 'vib'), del);
  const st = save.stats;
  col.append(h('p', 'foot', `Partidas: ${st.games} · Retos: ${st.retosOk}/${st.retosTotal} (${st.retosTotal ? Math.round((100 * st.retosOk) / st.retosTotal) : 0} %) · Mejor racha: ${st.bestStreak}`));
  s.append(col); return s;
}

export function resultScreen(nav: Nav, r: BattleResult, again: () => void): HTMLElement {
  const acc = (x: BattleResult['stats'][0]) => (x.retosTotal ? Math.round((100 * x.retosOk) / x.retosTotal) : 0);
  const block = (t: 0 | 1, title: string, sub: string) => {
    const x = r.stats[t];
    return h('div', `rblock t${t}`, `<h1>${title}</h1><p class="sub">${sub}</p><div class="grid"><div><b>${x.vertices}<small>/2</small></b><span>Vértices derribados</span></div><div><b>${x.retosOk}<small>/${x.retosTotal}</small></b><span>Retos resueltos</span></div><div><b>${acc(x)}<small> %</small></b><span>Precisión</span></div></div>`);
  };
  const s = screen('result ' + r.mode);
  const why = r.reason === 'origen' ? 'Origen derribado' : r.reason === 'vertices' ? 'Más Vértices derribados' : 'Sin ganador';
  if (r.mode === 'bot') {
    const win = r.winner === 0, draw = r.winner === null;
    s.classList.add(win ? 'win' : draw ? 'draw' : 'lose');
    s.append(block(0, win ? 'Victoria' : draw ? 'Empate' : 'Derrota', why + ` · ${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')}`));
    const col = h('div', 'stack');
    col.append(btn('Jugar de nuevo', 'primary', again), btn('Menú', '', () => nav.go('menu', 'reset')));
    s.append(col);
  } else {
    const t = (w: Team01) => (r.winner === null ? 'Empate' : r.winner === w ? 'Ganaste' : 'Perdiste');
    s.classList.add('duo');
    const topB = block(1, t(1), why); topB.classList.add('rot');
    const mid = h('div', 'rmid');
    mid.append(btn('Revancha', 'primary', again), btn('Menú', '', () => nav.go('menu', 'reset')));
    s.append(topB, mid, block(0, t(0), why));
  }
  return s;
}
type Team01 = 0 | 1;
