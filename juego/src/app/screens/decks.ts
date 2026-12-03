import { CARDS, type CardId } from '../../core/cards';
import { avgCost, DECK_SIZE, setSlot } from '../../meta/decks';
import { LEAGUES, leagueOfCard } from '../../meta/leagues';
import { levelOf, unlockedOf } from '../../meta/profile';
import { persist, save } from '../storage';
import { sfx } from '../audio';
import { btn, cardTile, fmt1, h, screen, top, type Nav } from './common';

export function decksScreen(nav: Nav): HTMLElement {
  const s = screen('decks'); s.append(top(nav, 'Mazos'));
  let slot = save.active, sel = -1;
  const root = h('div', 'dk');
  s.append(root);

  const paint = () => {
    root.innerHTML = '';
    const un = unlockedOf(save), deck = save.decks[slot];
    const tabs = h('div', 'tabs');
    save.decks.forEach((_, i) => {
      const t = h('button', `tab ${i === slot ? 'on' : ''}`, `Mazo ${i + 1}${save.active === i ? '<i>activo</i>' : ''}`) as HTMLButtonElement; t.type = 'button';
      t.addEventListener('click', () => { slot = i; sel = -1; sfx('ui'); paint(); });
      tabs.append(t);
    });
    const avg = avgCost(deck);
    const info = h('div', 'dkinfo', `<span>Costo promedio <b>${fmt1(avg)}</b></span><span class="${save.active === slot ? 'okk' : ''}">${save.active === slot ? 'Mazo activo' : ''}</span>`);
    const hand = h('div', 'tgrid four');
    deck.forEach((id, i) => hand.append(cardTile(id, { small: true, selected: sel === i, mark: String(levelOf(save, id)) }, () => { sel = sel === i ? -1 : i; paint(); })));
    const tip = h('p', 'hint', sel >= 0 ? `Elige una carta de abajo para reemplazar a ${CARDS[deck[sel]].nombre}.` : 'Toca una carta del mazo y luego una de la colección para cambiarlas.');
    root.append(tabs, info, hand, tip);
    if (save.active !== slot) root.append(btn('Usar este mazo', 'primary', () => { save.active = slot; persist(); paint(); }));
    const gl = h('div', 'tgrid four');
    const all: CardId[] = LEAGUES.flatMap((l) => l.unlocks);
    for (const id of all) {
      const owned = un.includes(id);
      const inDeck = deck.includes(id);
      gl.append(cardTile(id, owned ? { small: true, mark: String(levelOf(save, id)), selected: false, level: undefined } : { small: true, locked: LEAGUES[leagueOfCard(id)].nombre }, owned ? () => {
        if (sel < 0) { sfx('nope'); return; }
        save.decks[slot] = setSlot(deck, sel, id, un);
        if (save.decks[slot].length !== DECK_SIZE) save.decks[slot] = deck;
        persist(); sel = -1; paint();
      } : undefined));
      if (inDeck) gl.lastElementChild!.classList.add('indeck');
    }
    root.append(h('h3', 'sub', 'Colección'), gl);
  };
  paint();
  return s;
}
