import { persist, resetAll, resetRecords, save } from '../storage';
import { sfx } from '../audio';
import { liveUpdate, NEEDS_APK_TEXT, READY_TEXT, type UpdateStatus } from '../liveUpdate';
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

const statusText = (st: UpdateStatus): string => {
  switch (st.kind) {
    case 'checking': return 'Buscando…';
    case 'uptodate': return 'Estás al día';
    case 'downloading': return `Descargando ${st.pct} %`;
    case 'ready': return READY_TEXT;
    case 'needs-apk': return NEEDS_APK_TEXT;
    case 'offline': return 'Sin conexión';
    case 'error': return 'No se pudo actualizar. Inténtalo más tarde.';
    default: return '';
  }
};

/** Versión instalada, búsqueda manual e interruptor de actualizaciones automáticas. */
function updatesBox(): HTMLElement {
  const box = h('div', 'stack updates');
  const ver = h('p', 'foot'), state = h('p', 'foot'); state.setAttribute('role', 'status');
  const check = h('button', 'btn', 'Buscar actualizaciones') as HTMLButtonElement; check.type = 'button';
  check.addEventListener('click', () => { sfx('ui'); void liveUpdate.checkNow(); });
  const auto = h('button', 'btn toggle', '') as HTMLButtonElement; auto.type = 'button';
  auto.addEventListener('click', () => { sfx('ui'); void liveUpdate.setAuto(!liveUpdate.getState().auto); });
  const link = h('a', 'foot') as HTMLAnchorElement; link.target = '_blank'; link.rel = 'noreferrer'; link.textContent = 'Abrir la página de descarga';
  const paint = () => {
    const st = liveUpdate.getState();
    ver.textContent = `Versión instalada: ${st.installed}`;
    if (!st.supported) { box.replaceChildren(ver, h('p', 'foot', 'Las actualizaciones automáticas funcionan en la app instalada.')); return; }
    const busy = st.status.kind === 'checking' || st.status.kind === 'downloading';
    check.disabled = busy;
    state.textContent = statusText(st.status);
    auto.innerHTML = `Actualizar automáticamente<em class="${st.auto ? 'on' : ''}">${st.auto ? 'Sí' : 'No'}</em>`;
    auto.setAttribute('aria-pressed', String(st.auto));
    if (st.status.kind === 'needs-apk') link.href = st.status.url;
    box.replaceChildren(ver, check, state, ...(st.status.kind === 'needs-apk' ? [link] : []), auto);
  };
  paint();
  let mounted = false;
  const off = liveUpdate.subscribe(() => {
    if (box.isConnected) mounted = true; else if (mounted) { off(); return; }
    paint();
  });
  return box;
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
  col.append(updatesBox());
  const st = save.stats;
  col.append(h('p', 'foot', `Partidas: ${st.games} · Victorias vs bot: ${st.wins} · Coronas: ${st.crowns}<br>Retos: ${st.retosOk}/${st.retosTotal} (${st.retosTotal ? Math.round((100 * st.retosOk) / st.retosTotal) : 0} %) · Mejor racha: ${st.bestStreak}<br>Duelos 2J: ${save.duo.p1}–${save.duo.p2} · Rango máximo: ${save.bestRank}`));
  s.append(col); return s;
}
