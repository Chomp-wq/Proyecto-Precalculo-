import { CARDS, MAX_LEVEL, type CardId } from '../../core/cards';
import { LEAGUES, leagueOfCard } from '../../meta/leagues';
import { upgradeCost } from '../../meta/levels';
import { canUpgrade, upgradeCard } from '../../meta/progress';
import { levelOf, unlockedOf } from '../../meta/profile';
import { RARITY_LABEL, RARITY_TINT } from '../../meta/rarity';
import { sfx } from '../audio';
import { persist, save } from '../storage';
import { statChips } from './cardinfo';
import { btn, cardTile, coinSvg, h, icon, screen, top, type Nav } from './common';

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
    const ov = h('div', 'overlay');
    const close = () => { ov.remove(); paint(); };
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    const draw = () => {
      const d = CARDS[id], un = unlockedOf(save).includes(id);
      const lv = levelOf(save, id), cost = upgradeCost(id, lv);
      const box = h('div', 'sheet');
      box.style.setProperty('--rar', RARITY_TINT[d.rarity]);
      box.innerHTML = `
        <div class="shead"><div class="sic">${icon(id, 72, un ? '#38e8ff' : '#7f8fd0')}<b>${d.cost}</b></div>
          <div><h3>${d.nombre}</h3><span class="rar">${RARITY_LABEL[d.rarity]}</span><code>${d.formula}</code></div></div>
        <p class="rol">${d.rol}</p>
        <p class="idea">${d.idea}</p>
        <div class="slv">Nivel ${lv}${lv >= MAX_LEVEL ? ' (máximo)' : ''}</div>
        <div class="chips">${statChips(id, lv, cost && un ? lv + 1 : undefined).map((c) => `<span>${c}</span>`).join('')}</div>`;
      if (!un) box.append(h('p', 'lockmsg', `Se desbloquea en ${LEAGUES[leagueOfCard(id)].nombre} (rango ${LEAGUES[leagueOfCard(id)].minRank}).`));
      else if (!cost) box.append(h('p', 'lockmsg ok', 'Nivel máximo alcanzado.'));
      else {
        const own = save.collection[id].copies, can = canUpgrade(save, id, unlockedOf(save));
        const need = h('div', 'needs', `<span class="${own >= cost.copies ? 'ok' : 'no'}">Copias ${own}/${cost.copies}</span><span class="${save.coins >= cost.coins ? 'ok' : 'no'}">${coinSvg(14)} ${save.coins}/${cost.coins}</span>`);
        const b = btn(`Mejorar a nivel ${lv + 1}`, can.ok ? 'primary' : 'disabled', () => {
          if (!can.ok) { sfx('nope'); return; }
          upgradeCard(save, id, unlockedOf(save)); persist(); sfx('good'); draw();
        });
        if (!can.ok) b.setAttribute('aria-disabled', 'true');
        box.append(need, b);
      }
      box.append(btn('Cerrar', 'ghost', close));
      ov.innerHTML = ''; ov.append(box);
    };
    draw();
    s.append(ov);
  };
  paint();
  return s;
}
