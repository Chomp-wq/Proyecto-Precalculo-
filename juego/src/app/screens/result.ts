import { CARDS } from '../../core/cards';
import { LEAGUES } from '../../meta/leagues';
import { sfx } from '../audio';
import { canUpgradeAny } from './upgradehint';
import { btn, chestSvg, coinSvg, crownsRow, DIF_COLOR, h, icon, screen, type EndInfo, type Nav } from './common';

const REASON: Record<string, string> = { origen: 'Origen derribado', coronas: 'Más coronas', extra: 'Tiempo extra', dano: 'Más daño al Origen', empate: 'Empate' };
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const pct = (ok: number, tot: number) => (tot ? Math.round((100 * ok) / tot) : 0);

export function resultScreen(nav: Nav, r: EndInfo, again: () => void): HTMLElement {
  return r.mode === 'bot' ? botResult(nav, r, again) : duoResult(nav, r, again);
}

function botResult(nav: Nav, r: EndInfo, again: () => void): HTMLElement {
  const o = r.out, win = o.outcome === 'win', draw = o.outcome === 'draw';
  const s = screen(`result bot ${win ? 'win' : draw ? 'draw' : 'lose'}`);
  const st = r.stats[0];
  const title = win ? 'Victoria' : draw ? 'Empate' : 'Derrota';
  s.append(h('div', 'rhead', `<h1>${title}</h1><p class="sub">${REASON[r.reason] ?? ''} · ${mmss(r.time)}</p>
    <div class="crowns2"><div class="side"><small>Tú</small><div>${crownsRow(r.crowns[0], 26)}</div></div><b>${r.crowns[0]} – ${r.crowns[1]}</b><div class="side"><small>Bot</small><div>${crownsRow(r.crowns[1], 26)}</div></div></div>`));
  const rk = h('div', 'rankbox');
  const sign = o.delta > 0 ? '+' : o.delta < 0 ? '−' : '±';
  rk.innerHTML = `<div class="rkrow"><span>Rango</span><b class="${o.delta > 0 ? 'up' : o.delta < 0 ? 'down' : ''}">${sign}${Math.abs(o.delta)}</b></div><div class="rkrow sm"><span>${o.rankBefore} → ${o.rankAfter}</span><span style="color:${DIF_COLOR[r.dif]}">${LEAGUES[o.leagueAfter].nombre}</span></div>`;
  s.append(rk);
  if (o.promoted) {
    const l = LEAGUES[o.leagueAfter];
    s.append(h('div', 'promo', `<b>¡Subiste a ${l.nombre}!</b><div class="ucards">${o.newCards.map((id) => `<span class="uc" title="${CARDS[id].nombre}">${icon(id, 34)}</span>`).join('')}</div><small>${o.newCards.length} cartas nuevas desbloqueadas</small>`));
  }
  const rw = o.reward;
  if (rw) {
    const box = h('div', 'chestbox');
    const label = rw.chest ? rw.chestName : 'Sin cofre esta vez';
    const open = h('button', 'chestbtn', rw.chest ? `${chestSvg(false)}<span>${label}</span><em>Toca para abrir</em>` : `<span>${label}</span>`) as HTMLButtonElement;
    open.type = 'button'; open.disabled = !rw.chest && true;
    const loot = h('div', 'loot hidden');
    const coinsLine = `<div class="lootcoins">${coinSvg(20)} <b>+${rw.coins}</b> monedas${rw.chest ? `<small>base ${rw.coinParts.base} · coronas ${rw.coinParts.crowns}${rw.coinParts.bonus ? ` · triple corona ${rw.coinParts.bonus}` : ''}</small>` : ''}</div>`;
    loot.innerHTML = coinsLine + (rw.cards.length ? `<div class="lootcards">${rw.cards.map(([id, n], i) => `<div class="lc" style="animation-delay:${i * 0.12}s">${icon(id, 44)}<b>×${n}</b><span>${CARDS[id].nombre}</span></div>`).join('')}</div>` : '');
    if (rw.chest) {
      open.addEventListener('click', () => { sfx('good'); open.innerHTML = `${chestSvg(true)}<span>${label}</span>`; open.disabled = true; loot.classList.remove('hidden'); open.classList.add('opened'); });
      box.append(open, loot);
    } else { open.classList.add('nochest'); box.append(open); loot.classList.remove('hidden'); box.append(loot); }
    s.append(box);
  }
  s.append(h('div', 'rgrid', `<div><b>${st.retosOk}<small>/${st.retosTotal}</small></b><span>Retos resueltos</span></div><div><b>${pct(st.retosOk, st.retosTotal)}<small> %</small></b><span>Precisión</span></div><div><b>${st.bestStreak}</b><span>Mejor racha</span></div>`));
  const col = h('div', 'stack');
  col.append(btn('Jugar de nuevo', 'primary', again));
  if (canUpgradeAny()) col.append(btn('Mejorar cartas', 'magenta', () => { nav.go('menu', 'reset'); nav.go('collection'); }));
  col.append(btn('Menú', '', () => nav.go('menu', 'reset')));
  s.append(col);
  return s;
}

function duoResult(nav: Nav, r: EndInfo, again: () => void): HTMLElement {
  const block = (t: 0 | 1) => {
    const x = r.stats[t], txt = r.winner === null ? 'Empate' : r.winner === t ? 'Ganaste' : 'Perdiste';
    return h('div', `rblock t${t}`, `<h1>${txt}</h1><p class="sub">${REASON[r.reason] ?? ''}</p>
      <div class="crowns2 one">${crownsRow(r.crowns[t], 28)}<b>${r.crowns[t]}</b></div>
      <div class="grid"><div><b>${x.retosOk}<small>/${x.retosTotal}</small></b><span>Retos resueltos</span></div><div><b>${pct(x.retosOk, x.retosTotal)}<small> %</small></b><span>Precisión</span></div><div><b>${x.bestStreak}</b><span>Mejor racha</span></div></div>`);
  };
  const s = screen('result duo');
  const topB = block(1); topB.classList.add('rot');
  const mid = h('div', 'rmid'); mid.append(btn('Revancha', 'primary', again), btn('Menú', '', () => nav.go('menu', 'reset')));
  s.append(topB, mid, block(0));
  return s;
}
