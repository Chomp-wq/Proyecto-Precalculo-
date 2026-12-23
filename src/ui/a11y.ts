/**
 * Accesibilidad: tamaño de letra (también en fórmulas), reducir animaciones y contraste alto.
 *
 * Las preferencias viven en los ajustes del motor (`setSetting('a11y', …)`) y, para aplicarse al arrancar sin
 * parpadeo, también en un espejo síncrono en `localStorage` que se lee antes del primer pintado (ver `bootA11y`).
 */

export type FontSize = 'normal' | 'large' | 'xlarge';

export interface A11yPrefs {
  fontSize: FontSize;
  reduceMotion: boolean;
  highContrast: boolean;
}

export const A11Y_SETTING = 'a11y';
const MIRROR_KEY = 'dominio.a11y';

/** Factor de ampliación de toda la interfaz (texto, fórmulas, controles). */
export const FONT_ZOOM: Record<FontSize, number> = { normal: 1, large: 1.15, xlarge: 1.3 };

export const FONT_LABEL: Record<FontSize, string> = { normal: 'Normal', large: 'Grande', xlarge: 'Muy grande' };

export function systemReducesMotion(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** `behavior` para los desplazamientos pedidos desde código: con «Reducir animaciones» se salta directo. */
export function scrollMotion(): 'auto' | 'smooth' {
  const set = typeof document === 'undefined' ? undefined : document.documentElement.dataset.motion;
  return set === 'reduce' || (set === undefined && systemReducesMotion()) ? 'auto' : 'smooth';
}

export const defaultA11y = (): A11yPrefs => ({ fontSize: 'normal', reduceMotion: systemReducesMotion(), highContrast: false });

/** Normaliza un valor guardado (tolera basura y campos que falten). */
export function parseA11y(raw: unknown): A11yPrefs {
  const base = defaultA11y();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<A11yPrefs>;
  return {
    fontSize: r.fontSize === 'large' || r.fontSize === 'xlarge' || r.fontSize === 'normal' ? r.fontSize : base.fontSize,
    reduceMotion: typeof r.reduceMotion === 'boolean' ? r.reduceMotion : base.reduceMotion,
    highContrast: typeof r.highContrast === 'boolean' ? r.highContrast : base.highContrast,
  };
}

export function readMirror(): A11yPrefs {
  try {
    const raw = localStorage.getItem(MIRROR_KEY);
    return parseA11y(raw ? JSON.parse(raw) : null);
  } catch {
    return defaultA11y();
  }
}

/** Aplica las preferencias al documento; con `persist` también al espejo síncrono. */
export function applyA11y(p: A11yPrefs, persist = true): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const z = FONT_ZOOM[p.fontSize];
  root.style.zoom = z === 1 ? '' : String(z);
  root.dataset.fontSize = p.fontSize;
  root.dataset.motion = p.reduceMotion ? 'reduce' : 'full';
  root.dataset.contrast = p.highContrast ? 'high' : 'normal';
  if (persist) {
    try {
      localStorage.setItem(MIRROR_KEY, JSON.stringify(p));
    } catch {
      /* sin almacenamiento: se aplica solo en esta sesión */
    }
  }
}

/** Se llama al importar la interfaz: aplica lo último guardado antes de que React pinte nada. */
export function bootA11y(): void {
  try {
    applyA11y(readMirror(), false);
  } catch {
    /* entorno sin documento */
  }
}
