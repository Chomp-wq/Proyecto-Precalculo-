/**
 * Almacenamiento clave–valor: `@capacitor/preferences` en el dispositivo y
 * `localStorage` en el navegador. `get` y `set` propagan el error: confundir un fallo de lectura con «no hay nada»
 * borraría el avance, y uno de escritura callado lo perdería. Quien no lo necesite lo captura en su sitio.
 */
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export interface KeyValueStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

const native = () => Capacitor.isNativePlatform();

/** En Android `Preferences` guarda con `apply()`, que no avisa: cada tanto se relee lo del avance. */
const READBACK_PREFIX = 'dominio.state.';
const READBACK_EVERY = 20;
let stateWrites = 0;

export const storage: KeyValueStorage = {
  async get(key) {
    if (native()) return (await Preferences.get({ key })).value ?? null;
    return window.localStorage.getItem(key);
  },
  async set(key, value) {
    if (!native()) {
      window.localStorage.setItem(key, value);
      return;
    }
    await Preferences.set({ key, value });
    if (key.startsWith(READBACK_PREFIX) && stateWrites++ % READBACK_EVERY === 0) {
      if ((await Preferences.get({ key })).value !== value) throw new Error('No se guardó el avance.');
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
