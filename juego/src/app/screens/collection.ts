import type { CardId } from '../../core/cards';
import { LEAGUES, leagueOfCard } from '../../meta/leagues';
import { upgradeCost } from '../../meta/levels';
import { canUpgrade, upgradeCard } from '../../meta/progress';
import { levelOf, unlockedOf } from '../../meta/profile';
import { sfx } from '../audio';
import { persist, save } from '../storage';
import { openCardSheet, type SheetOpts } from './cardinfo';
import { cardTile, coinSvg, h, screen, top, type Nav } from './common';

const order = (): CardId[] => LEAGUES.flatMap((l) => l.unlocks);

export function collectionScreen(nav: Nav): HTMLElement {
  const s = screen('collection');
  const bar = top(nav, 'Colección');
  const coins = h('span', 'coins', '');
  bar.append(coins);
  const grid = h('div', 'tgrid');
  s.append(bar, grid);

  const paint = () => {
    coins.innerHTML = `${coinSvg(16)} ${save.coins}`;
    grid.innerHTML = '';
    const un = unlockedOf(save);
    for (const id of order()) {
      const owned = un.includes(id);
      const lv = levelOf(save, id), cost = upgradeCost(id, lv);
      grid.append(cardTile(id, owned
        ? { level: lv, copies: save.collection[id].copies, need: cost ? cost.copies : null }
        : { locked: `Se desbloquea en ${LEAGUES[leagueOfCard(id)].nombre}` }, () => sheet(id)));
    }
  };

  const sheet = (id: CardId) => {
    const opts = (): SheetOpts => {
      const un = unlockedOf(save).includes(id);
      const lv = levelOf(save, id), cost = upgradeCost(id, lv);
      const o: SheetOpts = { level: lv, next: cost && un ? lv + 1 : undefined, actions: [], onClose: paint };
      if (!un) { o.locked = `Se desbloquea en ${LEAGUES[leagueOfCard(id)].nombre} (rango ${LEAGUES[leagueOfCard(id)].minRank}).`; return o; }
      if (!cost) { o.extra = h('p', 'lockmsg ok', 'Nivel máximo alcanzado.'); return o; }
      const own = save.collection[id].copies, can = canUpgrade(save, id, unlockedOf(save));
      o.extra = h('div', 'needs', `<span class="${own >= cost.copies ? 'ok' : 'no'}">Copias ${own}/${cost.copies}</span><span class="${save.coins >= cost.coins ? 'ok' : 'no'}">${coinSvg(14)} ${save.coins}/${cost.coins}</span>`);
      o.actions.push({ label: `Mejorar a nivel ${lv + 1}`, kind: can.ok ? 'primary' : 'disabled', run: (sh) => {
        if (!can.ok) { sfx('nope'); return; }
        upgradeCard(save, id, unlockedOf(save)); persist(); sfx('good'); sh.refresh();
      } });
      return o;
    };
    openCardSheet(id, opts, s);
  };
  paint();
  return s;
}
