import { CARDS, MAX_LEVEL, type CardId } from '../../core/cards';
import { avgCost, deckSummary, replaceCard } from '../../meta/decks';
import { LEAGUES, leagueOfCard } from '../../meta/leagues';
import { upgradeCost } from '../../meta/levels';
import { canUpgrade, upgradeCard } from '../../meta/progress';
import { levelOf, unlockedOf } from '../../meta/profile';
import { persist, save } from '../storage';
import { sfx } from '../audio';
import { openCardSheet, type SheetOpts } from './cardinfo';
import { btn, cardTile, coinSvg, fmt1, h, screen, top, type Nav } from './common';

export function decksScreen(nav: Nav): HTMLElement {
  const s = screen('decks'); s.append(top(nav, 'Mazos'));
  let slot = save.active;
  /** Carta de la colección que se va a usar: se espera que el jugador elija cuál del mazo reemplaza. */
  let pending: CardId | null = null;
  /** Ranura del mazo que se quiere cambiar: se espera que elija una carta de la colección. */
  let swapSlot = -1;
  const root = h('div', 'dk');
  s.append(root);

  /** Ficha de una carta del mazo o de la colección, con las acciones que tocan en cada caso. */
  const sheet = (id: CardId, from: 'deck' | 'collection', idx = -1) => {
    const opts = (): SheetOpts => {
      const un = unlockedOf(save), owned = un.includes(id);
      const lv = levelOf(save, id), cost = owned ? upgradeCost(id, lv) : null;
      const o: SheetOpts = { level: lv, next: cost ? lv + 1 : undefined, actions: [], onClose: paint };
      if (!owned) { o.locked = `Se desbloquea en ${LEAGUES[leagueOfCard(id)].nombre} (rango ${LEAGUES[leagueOfCard(id)].minRank}).`; return o; }
      if (from === 'collection') {
        if (save.decks[slot].includes(id)) o.extra = h('p', 'lockmsg ok', 'Ya está en este mazo.');
        else o.actions.push({ label: 'Usar', kind: 'primary', run: (sh) => { pending = id; swapSlot = -1; sh.close(); } });
      } else {
        o.actions.push({ label: 'Cambiar', kind: 'primary', run: (sh) => { swapSlot = idx; pending = null; sh.close(); } });
      }
      if (cost) {
        const own = save.collection[id].copies, can = canUpgrade(save, id, un);
        o.extra = h('div', 'needs', `<span class="${own >= cost.copies ? 'ok' : 'no'}">Copias ${own}/${cost.copies}</span><span class="${save.coins >= cost.coins ? 'ok' : 'no'}">${coinSvg(14)} ${save.coins}/${cost.coins}</span>`);
        o.actions.push({ label: `Mejorar a nivel ${lv + 1}`, kind: can.ok ? 'primary' : 'disabled', run: (sh) => {
          if (!can.ok) { sfx('nope'); return; }
          upgradeCard(save, id, un); persist(); sfx('good'); sh.refresh();
        } });
      } else if (lv >= MAX_LEVEL) o.extra = h('p', 'lockmsg ok', 'Nivel máximo alcanzado.');
      return o;
    };
    openCardSheet(id, opts, s);
  };

  const paint = () => {
    root.innerHTML = '';
    const un = unlockedOf(save), deck = save.decks[slot];
    const tabs = h('div', 'tabs');
    save.decks.forEach((_, i) => {
      const t = h('button', `tab ${i === slot ? 'on' : ''}`, `Mazo ${i + 1}${save.active === i ? '<i>activo</i>' : ''}`) as HTMLButtonElement; t.type = 'button';
      t.addEventListener('click', () => { slot = i; pending = null; swapSlot = -1; sfx('ui'); paint(); });
      tabs.append(t);
    });
    const avg = avgCost(deck), sm = deckSummary(deck);
    const info = h('div', 'dkinfo', `<span>Costo promedio <b>${fmt1(avg)}</b></span><span class="${save.active === slot ? 'okk' : ''}">${save.active === slot ? 'Mazo activo' : ''}</span>`);
    const summary = h('div', 'dksum', `<span>Aéreas <b>${sm.air}</b></span><span>Hechizos <b>${sm.spells}</b></span><span>Edificios <b>${sm.buildings}</b></span><span>Atacan aire <b>${sm.antiAir}</b></span>`);
    const hand = h('div', `tgrid four ${pending ? 'choosing' : ''}`);
    deck.forEach((id, i) => {
      const t = cardTile(id, { small: true, selected: swapSlot === i, mark: String(levelOf(save, id)) }, () => {
        if (pending) {
          save.decks[slot] = replaceCard(deck, i, pending, un);
          persist(); pending = null; sfx('good'); paint();
        } else { sheet(id, 'deck', i); }
      });
      if (pending) t.classList.add('target');
      hand.append(t);
    });
    root.append(tabs, info, summary, hand);
    if (pending) {
      const bar = h('div', 'pendbar', `<p>Elige qué carta del mazo reemplaza <b>${CARDS[pending].nombre}</b>.</p>`);
      bar.append(btn('Cancelar', 'ghost', () => { pending = null; paint(); }));
      root.append(bar);
    } else if (swapSlot >= 0) {
      const bar = h('div', 'pendbar', `<p>Elige de la colección la carta que sustituye a <b>${CARDS[deck[swapSlot]].nombre}</b>.</p>`);
      bar.append(btn('Cancelar', 'ghost', () => { swapSlot = -1; paint(); }));
      root.append(bar);
    } else root.append(h('p', 'hint', 'Toca una carta para ver su ficha. Desde ahí puedes usarla, cambiarla o mejorarla.'));
    if (save.active !== slot && !pending && swapSlot < 0) root.append(btn('Usar este mazo', 'primary', () => { save.active = slot; persist(); paint(); }));
    const gl = h('div', 'tgrid four');
    const all: CardId[] = LEAGUES.flatMap((l) => l.unlocks);
    for (const id of all) {
      const owned = un.includes(id);
      const inDeck = deck.includes(id);
      gl.append(cardTile(id, owned ? { small: true, mark: String(levelOf(save, id)) } : { small: true, locked: LEAGUES[leagueOfCard(id)].nombre }, () => {
        if (owned && swapSlot >= 0 && !inDeck) {
          save.decks[slot] = replaceCard(deck, swapSlot, id, un);
          persist(); swapSlot = -1; sfx('good'); paint();
        } else sheet(id, 'collection');
      }));
      if (inDeck) gl.lastElementChild!.classList.add('indeck');
    }
    root.append(h('h3', 'sub', 'Colección'), gl);
  };
  paint();
  return s;
}
