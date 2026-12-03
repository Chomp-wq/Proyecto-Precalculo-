import { Preferences } from '@capacitor/preferences';

export interface Rec { w: number; l: number; d: number }
export interface Save {
  sound: boolean; vib: boolean;
  rec: Record<string, Rec>;          // por dificultad
  duo: { p1: number; p2: number; d: number };
  stats: { games: number; retosOk: number; retosTotal: number; bestStreak: number };
}
const KEY = 'duelo-save-v1';
export const defaults = (): Save => ({
  sound: true, vib: true,
  rec: { facil: { w: 0, l: 0, d: 0 }, normal: { w: 0, l: 0, d: 0 }, dificil: { w: 0, l: 0, d: 0 } },
  duo: { p1: 0, p2: 0, d: 0 },
  stats: { games: 0, retosOk: 0, retosTotal: 0, bestStreak: 0 },
});
export const save: Save = defaults();

export async function loadSave(): Promise<void> {
  let raw: string | null = null;
  try { raw = (await Preferences.get({ key: KEY })).value; } catch { /* sin plugin */ }
  if (!raw) { try { raw = localStorage.getItem(KEY); } catch { /* bloqueado */ } }
  if (!raw) return;
  try { Object.assign(save, defaults(), JSON.parse(raw)); } catch { /* dato corrupto */ }
}
export function persist(): void {
  const raw = JSON.stringify(save);
  try { localStorage.setItem(KEY, raw); } catch { /* ignorar */ }
  Preferences.set({ key: KEY, value: raw }).catch(() => {});
}
export function resetRecords(): void {
  const s = defaults(); save.rec = s.rec; save.duo = s.duo; save.stats = s.stats; persist();
}
