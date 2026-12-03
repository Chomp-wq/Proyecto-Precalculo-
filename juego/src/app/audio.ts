import { save } from './storage';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (!save.sound) return null;
  try {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctx) ctx = new C();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}
function tone(f: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, delay = 0, f2?: number) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  tap: () => tone(520, 0.06, 'triangle', 0.1),
  star: () => { tone(880, 0.12, 'sine', 0.13); tone(1320, 0.18, 'sine', 0.1, 0.07); },
  comet: () => tone(300, 1.4, 'sawtooth', 0.04, 0, 1400),
  collect: (i: number) => tone(660 + i * 110, 0.16, 'triangle', 0.12),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, i * 0.11)),
  error: () => tone(160, 0.18, 'sawtooth', 0.08, 0, 110),
};
export function buzz(strong = false): void {
  if (!save.vib) return;
  Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
}
