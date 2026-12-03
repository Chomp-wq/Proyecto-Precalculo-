import { leagueProgress, LEAGUES } from '../../meta/leagues';
import { THEMES } from '../art/themes';
import { save } from '../storage';
import { btn, coinSvg, h, screen, type Nav } from './common';

export function menuScreen(nav: Nav): HTMLElement {
  const s = screen('menu');
  const inner = h('div', 'menu-in');
  const lp = leagueProgress(save.rank), lg = LEAGUES[lp.idx];
  const th = THEMES[lg.theme];
  inner.append(
    h('div', 'logo', `<div class="logo-top">MATH</div><div class="logo-main"><span>f</span><span class="paren">(</span><span>x</span><span class="paren">)</span></div><div class="logo-sub">ROYALE</div>`),
  );
  const card = h('button', 'leaguecard');
  (card as HTMLButtonElement).type = 'button';
  card.style.setProperty('--lc', th.accent);
  card.innerHTML = `<div class="lrow"><b>${lg.nombre}</b><span class="coins">${coinSvg(16)} ${save.coins}</span></div>
    <div class="lrow sm"><span>Rango ${save.rank}</span><span>${lp.next ? `Faltan ${lp.missing} para ${lp.next.nombre}` : 'Liga máxima'}</span></div>
    <div class="pbar"><i style="width:${Math.round(lp.pct * 100)}%"></i></div>`;
  card.addEventListener('click', () => nav.go('leagues'));
  inner.append(card);
  const col = h('div', 'stack');
  col.append(
    btn('Jugar contra el bot', 'primary', () => nav.go('dif')),
    btn('2 jugadores <small>(mismo teléfono)</small>', 'magenta', () => nav.go('duo')),
  );
  const grid = h('div', 'mgrid');
  grid.append(
    btn('Mazos', '', () => nav.go('decks')), btn('Colección', '', () => nav.go('collection')),
    btn('Ligas', '', () => nav.go('leagues')), btn('Cómo jugar', '', () => nav.go('how')),
    btn('Ajustes', 'ghost wide', () => nav.go('settings')),
  );
  col.append(grid);
  inner.append(col);
  s.append(inner);
  return s;
}
