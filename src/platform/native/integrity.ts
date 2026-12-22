// Puente con el plugin nativo de integridad (Android). En navegador usa respaldos seguros.
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';

export interface IntegrityStatus {
  secure: boolean;
  overlaysHidden: boolean;
  multiWindow: boolean;
  sdkInt: number;
  debuggable: boolean;
}

export interface IntegrityClock {
  /** Hora de pared en ms (manipulable por el usuario). */
  wallClock: number;
  /** Milisegundos desde el arranque, incluido el sueño (no manipulable). */
  elapsedRealtime: number;
  /** Contador de arranques del sistema, o -1 si no se puede leer. */
  bootCount: number;
}

export interface IntegrityPlugin {
  getStatus(): Promise<IntegrityStatus>;
  getClock(): Promise<IntegrityClock>;
  setSecure(options: { enabled: boolean }): Promise<{ secure: boolean }>;
  setLongPress(options: { allowed: boolean }): Promise<void>;
  addListener(
    eventName: 'multiWindowChanged',
    cb: (e: { active: boolean }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'windowFocusChanged',
    cb: (e: { hasFocus: boolean }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'screenCaptureAttempt',
    cb: (e: { at: number }) => void,
  ): Promise<PluginListenerHandle>;
}

export const IntegrityNative = registerPlugin<IntegrityPlugin>('Integrity');

const isNative = (): boolean => {
  try {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Integrity');
  } catch {
    return false;
  }
};

/**
 * La app nativa consume la pulsación larga (así no salen menús sobre los ejercicios). Al tocar un campo marcado
 * con `data-allow-select` se le pide que la deje pasar, para poder pegar y seleccionar ahí. Los APK anteriores no
 * tienen el método y siguen igual.
 */
function followLongPress(): void {
  // null: aún no se le ha dicho nada a la app (que puede recordar el valor de antes de recargar la página).
  let allowed: boolean | null = null;
  const onTouch = (e: Event) => {
    const next = e.target instanceof Element && !!e.target.closest('[data-allow-select]');
    if (next === allowed) return;
    allowed = next;
    try {
      void IntegrityNative.setLongPress({ allowed: next }).catch(() => undefined);
    } catch {
      /* sin plugin */
    }
  };
  document.addEventListener('touchstart', onTouch, { capture: true, passive: true });
}

if (typeof document !== 'undefined' && isNative()) followLongPress();

/** Suscribe de forma segura; devuelve la función para cancelar. */
function listen(
  event: 'multiWindowChanged' | 'windowFocusChanged' | 'screenCaptureAttempt',
  cb: (e: never) => void,
): () => void {
  let handle: PluginListenerHandle | undefined;
  let cancelled = false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    void (IntegrityNative.addListener as any)(event, cb)
      .then((h: PluginListenerHandle) => {
        if (cancelled) void h.remove();
        else handle = h;
      })
      .catch(() => undefined);
  } catch {
    /* sin plugin */
  }
  return () => {
    cancelled = true;
    try {
      void handle?.remove();
    } catch {
      /* nada */
    }
  };
}

export async function getStatus(): Promise<IntegrityStatus> {
  if (isNative()) {
    try {
      return await IntegrityNative.getStatus();
    } catch {
      /* cae al respaldo */
    }
  }
  return { secure: false, overlaysHidden: false, multiWindow: false, sdkInt: 0, debuggable: false };
}

export async function getClock(): Promise<IntegrityClock> {
  if (isNative()) {
    try {
      return await IntegrityNative.getClock();
    } catch {
      /* cae al respaldo */
    }
  }
  return { wallClock: Date.now(), elapsedRealtime: performance.now(), bootCount: -1 };
}

export function onMultiWindowChanged(cb: (active: boolean) => void): () => void {
  if (!isNative()) return () => undefined;
  return listen('multiWindowChanged', ((e: { active: boolean }) => cb(e.active)) as (e: never) => void);
}

export function onWindowFocusChanged(cb: (hasFocus: boolean) => void): () => void {
  if (isNative()) {
    return listen('windowFocusChanged', ((e: { hasFocus: boolean }) => cb(e.hasFocus)) as (e: never) => void);
  }
  if (typeof window === 'undefined') return () => undefined;
  const onBlur = () => cb(false);
  const onFocus = () => cb(true);
  window.addEventListener('blur', onBlur);
  window.addEventListener('focus', onFocus);
  return () => {
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('focus', onFocus);
  };
}

export function onScreenCaptureAttempt(cb: () => void): () => void {
  if (!isNative()) return () => undefined;
  return listen('screenCaptureAttempt', (() => cb()) as (e: never) => void);
}

/** Solo surte efecto en compilaciones de depuración; en release siempre queda activo. */
export async function setSecure(enabled: boolean): Promise<boolean> {
  if (isNative()) {
    try {
      return (await IntegrityNative.setSecure({ enabled })).secure;
    } catch {
      /* nada */
    }
  }
  return false;
}
