import { Preferences } from '@capacitor/preferences';
import { defaultProfile, migrate, type Profile } from '../meta/profile';

export type Save = Profile;
const KEY = 'math-royale-save-v2';
const KEY_V1 = 'duelo-save-v1';   // formato anterior (se migra al abrir)
export const defaults = defaultProfile;
export const save: Save = defaultProfile();

async function read(key: string): Promise<string | null> {
  let raw: string | null = null;
  try { raw = (await Preferences.get({ key })).value; } catch { /* sin plugin */ }
  if (!raw) { try { raw = localStorage.getItem(key); } catch { /* bloqueado */ } }
  return raw;
}
export async function loadSave(): Promise<void> {
  const raw = (await read(KEY)) ?? (await read(KEY_V1));
  if (!raw) return;
  try { Object.assign(save, migrate(JSON.parse(raw))); } catch { /* dato corrupto: perfil nuevo */ }
}
export function persist(): void {
  const raw = JSON.stringify(save);
  try { localStorage.setItem(KEY, raw); } catch { /* ignorar */ }
  Preferences.set({ key: KEY, value: raw }).catch(() => {});
}
export function resetRecords(): void {
  const s = defaultProfile(); save.rec = s.rec; save.duo = s.duo; save.stats = s.stats; persist();
}
/** Borra todo el progreso (conserva sonido y vibración). */
export function resetAll(): void {
  const s = defaultProfile(); s.sound = save.sound; s.vib = save.vib;
  Object.assign(save, s); persist();
}
