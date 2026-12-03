import { CARDS, type CardId, type Levels } from '../../core/cards';
import type { Dif } from '../../core/control';
import type { ThemeId } from '../art/themes';
import { cardIcon } from '../draw';
import { sfx } from '../audio';
import { RARITY_TINT } from '../../meta/rarity';
import type { MatchOutcome } from '../../meta/progress';

export type Route = 'menu' | 'dif' | 'duo' | 'decks' | 'collection' | 'leagues' | 'how' | 'settings';
export interface DuoStart { decks: [CardId[], CardId[]]; levels: [Levels, Levels]; theme: ThemeId }
export interface Nav {
  go(name: Route, p?: unknown): void;
  back(): void;
  startBot(dif: Dif): void;
  startDuo(cfg: DuoStart): void;
}
export interface EndInfo {
  mode: 'bot' | 'duo'; dif: Dif; winner: 0 | 1 | null; reason: string; crowns: [number, number]; time: number;
  stats: Array<{ retosOk: number; retosTotal: number; bestStreak: number }>; out: MatchOutcome;
}

export const h = (tag: string, cls = '', html = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
export const btn = (txt: string, cls: string, fn: () => void): HTMLButtonElement => {
  const b = h('button', 'btn ' + cls, txt) as HTMLButtonElement; b.type = 'button';
  b.addEventListener('click', () => { sfx('ui'); fn(); }); return b;
};
export const top = (nav: Nav, title: string): HTMLElement => {
  const t = h('div', 'topbar'); const b = btn('‹', 'icon', () => nav.back()); b.setAttribute('aria-label', 'Atrás');
  t.append(b, h('h2', '', title)); return t;
};
export const screen = (cls: string): HTMLElement => h('div', 'screen ' + cls);

export const fmt1 = (n: number): string => (Math.round(n * 10) / 10).toFixed(1);
export const icon = (id: CardId, size: number, color = '#38e8ff'): string => `<img src="${cardIcon(id, size, color)}" width="${size}" height="${size}" alt="">`;

/** Moneda, corona y cofre como SVG en línea (sin emojis). */
export const coinSvg = (s = 16): string => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#ffb02e" stroke="#fff3c4" stroke-width="1.5"/><text x="10" y="14.2" text-anchor="middle" font-size="11" font-weight="800" fill="#6a3d00" font-family="Georgia,serif">π</text></svg>`;
export const crownSvg = (s = 22, on = true): string => `<svg class="ico crown ${on ? 'on' : 'off'}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 L2 7 L8 12 L12 4 L16 12 L22 7 L21 18 Z" fill="${on ? '#ffc23d' : 'none'}" stroke="${on ? '#fff0b3' : '#5a6aa8'}" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="19.5" width="18" height="2.2" rx="1" fill="${on ? '#ffc23d' : '#3a4780'}"/></svg>`;
export const crownsRow = (n: number, s = 22): string => [0, 1, 2].map((i) => crownSvg(s, i < n)).join('');
export const chestSvg = (open: boolean, color = '#38e8ff'): string => `<svg class="chest ${open ? 'open' : ''}" viewBox="0 0 120 100" width="130" height="108" aria-hidden="true">
<g class="glow"><path d="M30 44 L18 6 M60 44 V-2 M90 44 L102 6" stroke="#ffe48a" stroke-width="3" stroke-linecap="round"/></g>
<rect x="14" y="44" width="92" height="46" rx="8" fill="#12205a" stroke="${color}" stroke-width="3"/>
<path d="M14 62 H106" stroke="${color}" stroke-width="2" opacity=".7"/>
<g class="lid"><path d="M14 44 C14 18 106 18 106 44 Z" fill="#1a2c78" stroke="${color}" stroke-width="3"/><path d="M60 24 V44" stroke="${color}" stroke-width="2" opacity=".7"/></g>
<rect x="50" y="52" width="20" height="22" rx="5" fill="#ffc23d" stroke="#fff0b3" stroke-width="2"/><circle cx="60" cy="63" r="3" fill="#6a3d00"/></svg>`;

export const DIF_COLOR: Record<Dif, string> = { facil: '#3dffa0', normal: '#38e8ff', dificil: '#ff3d9a' };

/** Casilla de carta: icono, costo, rareza por color de borde y nivel con barra de copias. */
export interface TileOpts { level?: number; copies?: number; need?: number | null; locked?: string; selected?: boolean; mark?: string; small?: boolean }
export function cardTile(id: CardId, o: TileOpts, onTap?: () => void): HTMLButtonElement {
  const d = CARDS[id];
  const b = h('button', `tile ${o.locked ? 'locked' : ''} ${o.selected ? 'sel' : ''} ${o.small ? 'small' : ''}`) as HTMLButtonElement;
  b.type = 'button'; b.style.setProperty('--rar', RARITY_TINT[d.rarity]);
  let lower = '';
  if (o.locked) lower = `<span class="lk">${o.locked}</span>`;
  else if (o.level !== undefined) {
    const pct = o.need ? Math.min(1, (o.copies ?? 0) / o.need) : 1;
    lower = `<span class="lv">Nv ${o.level}</span><span class="cbar ${!o.need || (o.copies ?? 0) >= o.need ? 'full' : ''}"><i style="width:${Math.round(pct * 100)}%"></i><em>${o.need ? `${o.copies ?? 0}/${o.need}` : 'MAX'}</em></span>`;
  }
  b.innerHTML = `<span class="tc">${d.cost}</span>${o.mark ? `<span class="tm">${o.mark}</span>` : ''}${icon(id, o.small ? 40 : 52, o.locked ? '#7f8fd0' : '#38e8ff')}<span class="tn">${d.nombre}</span>${lower}`;
  if (onTap) b.addEventListener('click', () => { sfx('ui'); onTap(); });
  return b;
}
