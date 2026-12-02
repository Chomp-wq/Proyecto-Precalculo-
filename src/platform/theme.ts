/** Tema de la interfaz: sistema, claro u oscuro, y color de la barra de estado. */
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export type ThemeMode = 'system' | 'light' | 'dark';

const BG = { light: '#F6F6FB', dark: '#101020' };

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Aplica el tema a <html> y sincroniza la barra de estado en el dispositivo. */
export function applyTheme(mode: ThemeMode): 'light' | 'dark' {
  const root = document.documentElement;
  if (mode === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', mode);
  const resolved = resolveTheme(mode);

  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', BG[resolved]);

  if (Capacitor.isNativePlatform()) {
    // `Style.Dark` = texto claro (para fondos oscuros).
    StatusBar.setStyle({ style: resolved === 'dark' ? Style.Dark : Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: BG[resolved] }).catch(() => {});
  }
  return resolved;
}

/** Vuelve a aplicar el tema cuando cambia la preferencia del sistema (solo en modo `system`). */
export function watchSystemTheme(getMode: () => ThemeMode): () => void {
  let mq: MediaQueryList;
  try {
    mq = window.matchMedia('(prefers-color-scheme: dark)');
  } catch {
    return () => {};
  }
  const on = () => {
    if (getMode() === 'system') applyTheme('system');
  };
  mq.addEventListener?.('change', on);
  return () => mq.removeEventListener?.('change', on);
}
