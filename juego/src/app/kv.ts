// Almacenamiento clave–valor mínimo: Preferences en el dispositivo y localStorage como respaldo. Nunca lanza.
import { Preferences } from '@capacitor/preferences';

export const storage = {
  async get(key: string): Promise<string | null> {
    try { const v = (await Preferences.get({ key })).value; if (v !== null && v !== undefined) return v; } catch { /* sin plugin */ }
    try { return localStorage.getItem(key); } catch { return null; }
  },
  async set(key: string, value: string): Promise<void> {
    try { localStorage.setItem(key, value); } catch { /* bloqueado */ }
    try { await Preferences.set({ key, value }); } catch { /* sin plugin */ }
  },
};
