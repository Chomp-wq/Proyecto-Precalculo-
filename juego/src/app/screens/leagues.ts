import { CARDS } from '../../core/cards';
import { LEAGUES, leagueAt, leagueProgress } from '../../meta/leagues';
import { THEMES } from '../art/themes';
import { save } from '../storage';
import { h, icon, screen, top, type Nav } from './common';

export function leaguesScreen(nav: Nav): HTMLElement {
  const s = screen('leagues'); s.append(top(nav, 'Ligas'));
  const cur = leagueAt(save.rank), lp = leagueProgress(save.rank);
  const path = h('div', 'path');
  // la cima arriba: se recorre de la última liga a la primera
  for (let i = LEAGUES.length - 1; i >= 0; i--) {
    const l = LEAGUES[i], th = THEMES[l.theme];
    const reached = i <= save.bestLeague, here = i === cur;
    const node = h('div', `lnode ${reached ? 'reached' : 'locked'} ${here ? 'here' : ''}`);
    node.style.setProperty('--lc', th.accent);
    node.innerHTML = `<div class="dot">${i + 1}</div><div class="lbody">
      <h3>${l.nombre}</h3><p class="rolx">${l.lema}</p><p class="rk">Desde rango ${l.minRank}${here ? ` · Tú: ${save.rank}${lp.next ? ` (faltan ${lp.missing})` : ''}` : ''}</p>
      <div class="ucards">${l.unlocks.map((id) => `<span class="uc" title="${CARDS[id].nombre}">${icon(id, 30, reached ? '#38e8ff' : '#7f8fd0')}</span>`).join('')}</div></div>`;
    if (here) { const t = h('span', 'youtag', 'Estás aquí'); node.querySelector('.lbody')!.prepend(t); }
    path.append(node);
  }
  s.append(path); return s;
}
