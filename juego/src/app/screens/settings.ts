import { persist, resetAll, resetRecords, save } from '../storage';
import { sfx } from '../audio';
import { h, screen, top, type Nav } from './common';

function confirmBtn(label: string, done: string, run: () => void): HTMLButtonElement {
  const b = h('button', 'btn danger', label) as HTMLButtonElement; b.type = 'button';
  let armed = false;
  b.addEventListener('click', () => {
    if (!armed) { armed = true; b.textContent = 'Toca otra vez para confirmar'; setTimeout(() => { if (armed) { armed = false; b.textContent = label; } }, 3000); }
    else { armed = false; run(); b.textContent = done; }
  });
  return b;
}

export function settingsScreen(nav: Nav): HTMLElement {
  const s = screen('settings'); s.append(top(nav, 'Ajustes'));
  const col = h('div', 'stack');
  const toggle = (label: string, key: 'sound' | 'vib') => {
    const b = h('button', 'btn toggle', '') as HTMLButtonElement; b.type = 'button';
    const paint = () => { b.innerHTML = `${label}<em class="${save[key] ? 'on' : ''}">${save[key] ? 'Sí' : 'No'}</em>`; b.setAttribute('aria-pressed', String(save[key])); };
    paint(); b.addEventListener('click', () => { save[key] = !save[key]; persist(); paint(); sfx('ui'); }); return b;
  };
  col.append(toggle('Sonido', 'sound'), toggle('Vibración', 'vib'),
    confirmBtn('Borrar récords', 'Récords borrados', resetRecords),
    confirmBtn('Reiniciar todo el progreso', 'Progreso reiniciado', resetAll));
  const st = save.stats;
  col.append(h('p', 'foot', `Partidas: ${st.games} · Victorias vs bot: ${st.wins} · Coronas: ${st.crowns}<br>Retos: ${st.retosOk}/${st.retosTotal} (${st.retosTotal ? Math.round((100 * st.retosOk) / st.retosTotal) : 0} %) · Mejor racha: ${st.bestStreak}<br>Duelos 2J: ${save.duo.p1}–${save.duo.p2} · Rango máximo: ${save.bestRank}`));
  s.append(col); return s;
}
