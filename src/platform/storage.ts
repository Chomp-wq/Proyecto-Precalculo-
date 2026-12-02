/**
 * Almacenamiento clave–valor: `@capacitor/preferences` en el dispositivo y
 * `localStorage` en el navegador. Nunca lanza: si falla, se comporta como vacío.
 */
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export interface KeyValueStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

const native = () => Capacitor.isNativePlatform();

export const storage: KeyValueStorage = {
  async get(key) {
    try {
      if (native()) return (await Preferences.get({ key })).value ?? null;
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      if (native()) await Preferences.set({ key, value });
      else window.localStorage.setItem(key, value);
    } catch {
      /* sin espacio o bloqueado: se ignora */
    }
  },
  async remove(key) {
    try {
      if (native()) await Preferences.remove({ key });
      else window.localStorage.removeItem(key);
    } catch {
      /* se ignora */
    }
  },
};
