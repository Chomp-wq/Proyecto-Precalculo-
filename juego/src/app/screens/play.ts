import { MAX_LEVEL } from '../../core/cards';
import { DIFS, type Dif } from '../../core/control';
import { avgCost } from '../../meta/decks';
import { duoSetup } from '../../meta/duo';
import { LEAGUES, RANK_LOSS, RANK_WIN } from '../../meta/leagues';
import { rivalLevel } from '../../meta/rival';
import { THEMES, type ThemeId } from '../art/themes';
import { persist, save } from '../storage';
import { openCardSheet } from './cardinfo';
import { btn, cardTile, DIF_COLOR, fmt1, h, icon, screen, top, type Nav } from './common';

const miniDeck = (deck: readonly string[]) => `<span class="mini">${deck.map((id) => icon(id as never, 26)).join('')}</span>`;

/** Antes de jugar contra el bot: elegir dificultad (ajusta el rival y lo que se gana). */
export function difScreen(nav: Nav): HTMLElement {
  const s = screen('dif'); s.append(top(nav, 'Contra el bot'));
  const deck = save.decks[save.active];
  const mine = h('div', 'deckline', `<div><b>Tu mazo ${save.active + 1}</b><small>Costo promedio ${fmt1(avgCost(deck))}</small></div>${miniDeck(deck)}`);
  s.append(mine, h('p', 'hint', 'Elige la dificultad: cambia el nivel del rival y tu premio.'));
  const col = h('div', 'stack');
  const mult: Record<Dif, string> = { facil: '×0.6', normal: '×1', dificil: '×1.5' };
  (Object.keys(DIFS) as Dif[]).forEach((d) => {
    const r = save.rec[d];
    const b = btn(`${DIFS[d].nombre}<small>${DIFS[d].desc}</small>
      <span class="difinfo"><i>Rival nivel ${rivalLevel(save.rank, d)}</i><i>Victoria +${RANK_WIN[d]} · Derrota −${RANK_LOSS[d]}</i><i>Monedas ${mult[d]}</i></span>
      <em>Récord: ${r.w} V · ${r.l} D · ${r.d} E</em>`, d === 'normal' ? 'primary tall' : 'tall', () => nav.startBot(d));
    b.style.setProperty('--dc', DIF_COLOR[d]); b.classList.add('difbtn');
    col.append(b);
  });
  s.append(col, btn('Cambiar mazo', 'ghost', () => nav.go('decks')));
  return s;
}

/** Preparar el modo 2 jugadores: mazo de cada uno, nivel igualado y tema. */
export function duoScreen(nav: Nav): HTMLElement {
  const s = screen('duo'); s.append(top(nav, '2 jugadores'));
  const slots: [number, number] = [0, save.decks.length > 1 ? 1 : 0];   // [abajo (J1), arriba (J2)]
  let level = Math.min(MAX_LEVEL, Math.max(1, save.duoLevel));
  let theme: ThemeId = LEAGUES[save.bestLeague].theme;
  const body = h('div', 'stack');
  s.append(body);

  const picker = (who: 0 | 1, title: string, cls: string) => {
    const box = h('div', `pick ${cls}`, `<h3>${title}</h3>`);
    const row = h('div', 'chips2');
    save.decks.forEach((d, i) => {
      const b = h('button', `chip ${slots[who] === i ? 'on' : ''}`, `Mazo ${i + 1}<small>costo ${fmt1(avgCost(d))}</small>`) as HTMLButtonElement; b.type = 'button';
      b.addEventListener('click', () => { slots[who] = i; paint(); });
      row.append(b);
    });
    // las 8 cartas del mazo: al tocar una se abre su ficha (solo lectura, al nivel igualado)
    const cards = h('div', 'tgrid four');
    for (const id of save.decks[slots[who]]) cards.append(cardTile(id, { small: true, mark: String(level) }, () => openCardSheet(id, { level, actions: [] }, s)));
    box.append(row, cards, h('p', 'hint tiny', 'Toca una carta para ver su ficha.'));
    return box;
  };
  const paint = () => {
    body.innerHTML = '';
    body.append(picker(1, 'Jugador 2 (arriba)', 'p2'));
    const lv = h('div', 'lvbox');
    lv.append(h('h3', '', 'Nivel igualado'), h('p', 'hint', 'Todas las cartas de ambos mazos juegan al mismo nivel.'));
    const row = h('div', 'stepper');
    const minus = btn('−', 'icon', () => { level = Math.max(1, level - 1); paint(); });
    const plus = btn('+', 'icon', () => { level = Math.min(MAX_LEVEL, level + 1); paint(); });
    row.append(minus, h('b', '', `Nivel ${level}`), plus);
    lv.append(row);
    body.append(lv, picker(0, 'Jugador 1 (abajo)', 'p1'));
    const tb = h('div', 'pick', '<h3>Arena</h3>');
    const tr = h('div', 'chips2 wrap');
    LEAGUES.slice(0, save.bestLeague + 1).forEach((l) => {
      const b = h('button', `chip ${theme === l.theme ? 'on' : ''}`, THEMES[l.theme].nombre) as HTMLButtonElement; b.type = 'button';
      b.addEventListener('click', () => { theme = l.theme; paint(); });
      tr.append(b);
    });
    tb.append(tr); body.append(tb);
    body.append(btn('Empezar duelo', 'magenta', () => {
      save.duoLevel = level; persist();
      // en la partida el bando 0 es el de abajo (J1) y el 1 el de arriba (J2)
      nav.startDuo(duoSetup(save, [slots[0], slots[1]], level, theme));
    }));
  };
  paint();
  return s;
}
