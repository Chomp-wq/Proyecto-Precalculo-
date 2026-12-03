import { Preferences } from '@capacitor/preferences';

export interface Save { done: Record<string, number>; best: number; sound: boolean; vib: boolean; tut: boolean }
const KEY = 'trazo-save-v1';
export const defaults = (): Save => ({ done: {}, best: 0, sound: true, vib: true, tut: false });
export const save: Save = defaults();

export async function loadSave(): Promise<void> {
  let raw: string | null = null;
  try { raw = (await Preferences.get({ key: KEY })).value; } catch { /* sin plugin */ }
  if (!raw) { try { raw = localStorage.getItem(KEY); } catch { /* bloqueado */ } }
  if (!raw) return;
  try { Object.assign(save, defaults(), JSON.parse(raw)); } catch { /* corrupto */ }
}
export function persist(): void {
  const raw = JSON.stringify(save);
  try { localStorage.setItem(KEY, raw); } catch { /* ignorar */ }
  Preferences.set({ key: KEY, value: raw }).catch(() => {});
}
export function resetSave(): void { Object.assign(save, defaults()); persist(); }

export const lvKey = (w: number, l: number) => `${w}-${l}`;
export const starsOf = (w: number, l: number) => save.done[lvKey(w, l)] ?? 0;
export const worldDone = (w: number) => { let c = 0; for (let l = 0; l < 8; l++) if (starsOf(w, l) > 0) c++; return c; };
export const worldStars = (w: number) => { let c = 0; for (let l = 0; l < 8; l++) c += starsOf(w, l); return c; };
export const worldUnlocked = (w: number) => w === 0 || worldDone(w - 1) >= 5;
export const levelUnlocked = (w: number, l: number) => worldUnlocked(w) && (l === 0 || starsOf(w, l - 1) > 0);
export const unlockedWorlds = (): number[] => [0, 1, 2, 3, 4, 5].filter(worldUnlocked);
export function recordLevel(w: number, l: number, stars: number): void {
  const k = lvKey(w, l);
  save.done[k] = Math.max(save.done[k] ?? 0, stars);
  persist();
}
