/**
 * Ciclo de vida de la app unificado: navegador (visibilitychange, blur/focus)
 * y Capacitor (appStateChange, pause/resume, botón atrás de Android).
 */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

type Unsub = () => void;

/** Registra un listener de Capacitor y devuelve una función de baja síncrona. */
function nativeListener(register: () => Promise<{ remove: () => Promise<void> }>): Unsub {
  let handle: { remove: () => Promise<void> } | null = null;
  let cancelled = false;
  register()
    .then((h) => {
      if (cancelled) void h.remove();
      else handle = h;
    })
    .catch(() => {});
  return () => {
    cancelled = true;
    if (handle) void handle.remove();
  };
}

function bind(visibleWanted: boolean, cb: () => void): Unsub {
  const subs: Unsub[] = [];
  const onVis = () => {
    if ((document.visibilityState === 'visible') === visibleWanted) cb();
  };
  document.addEventListener('visibilitychange', onVis);
  subs.push(() => document.removeEventListener('visibilitychange', onVis));

  // En el dispositivo, `blur` también salta con diálogos del sistema o el panel de volumen;
  // ahí mandan los eventos de Capacitor (y el foco de ventana nativo, con su margen de gracia).
  if (!Capacitor.isNativePlatform()) {
    const evt = visibleWanted ? 'focus' : 'blur';
    window.addEventListener(evt, cb);
    subs.push(() => window.removeEventListener(evt, cb));
  }

  if (Capacitor.isNativePlatform()) {
    subs.push(
      nativeListener(() =>
        App.addListener('appStateChange', (s) => {
          if (s.isActive === visibleWanted) cb();
        }),
      ),
    );
    subs.push(nativeListener(() => (visibleWanted ? App.addListener('resume', cb) : App.addListener('pause', cb))));
  }
  return () => subs.forEach((u) => u());
}

/** La app deja de estar visible (segundo plano, cambio de app, ventana sin foco). */
export function onAppHidden(cb: () => void): Unsub {
  return bind(false, cb);
}

/** La app vuelve a estar visible. */
export function onAppVisible(cb: () => void): Unsub {
  return bind(true, cb);
}

/** Botón atrás de Android. En el navegador no hace nada. */
export function onBackButton(cb: () => void): Unsub {
  if (!Capacitor.isNativePlatform()) return () => {};
  return nativeListener(() => App.addListener('backButton', () => cb()));
}

/** Cierra la app (solo en el dispositivo). */
export async function exitApp(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await App.exitApp();
  } catch {
    /* se ignora */
  }
}
