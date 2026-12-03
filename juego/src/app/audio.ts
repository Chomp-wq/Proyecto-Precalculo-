import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { save } from './storage';

let ac: AudioContext | null = null;
let last: Record<string, number> = {};
function ctx(): AudioContext | null {
  if (!ac) { try { const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; ac = new C(); } catch { return null; } }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
function tone(f: number, dur: number, type: OscillatorType, vol: number, to = f, delay = 0) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur: number, vol: number, delay = 0) {
  const a = ctx(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 1400; g.gain.value = vol; s.buffer = b;
  s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + delay);
}
export type Sfx = 'play' | 'shot' | 'hit' | 'boom' | 'fall' | 'good' | 'bad' | 'win' | 'lose' | 'tick' | 'go' | 'ui' | 'nope';
export function sfx(n: Sfx) {
  if (!save.sound) return;
  const now = performance.now();
  if ((last[n] ?? 0) + (n === 'hit' || n === 'shot' ? 70 : 0) > now) return;
  last[n] = now;
  switch (n) {
    case 'play': tone(330, 0.12, 'triangle', 0.18, 660); break;
    case 'shot': tone(900, 0.07, 'square', 0.04, 500); break;
    case 'hit': noise(0.06, 0.12); break;
    case 'boom': noise(0.28, 0.3); tone(120, 0.25, 'sine', 0.25, 40); break;
    case 'fall': noise(0.7, 0.4); tone(180, 0.7, 'sawtooth', 0.15, 30); break;
    case 'good': tone(523, 0.1, 'sine', 0.2); tone(784, 0.16, 'sine', 0.2, 784, 0.09); break;
    case 'bad': tone(200, 0.25, 'sawtooth', 0.12, 120); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, f, i * 0.12)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, f, i * 0.16)); break;
    case 'tick': tone(660, 0.08, 'sine', 0.15); break;
    case 'go': tone(990, 0.3, 'triangle', 0.2); break;
    case 'ui': tone(500, 0.05, 'sine', 0.1); break;
    case 'nope': tone(150, 0.1, 'square', 0.08); break;
  }
}
export function buzz(ms = 20) {
  if (!save.vib) return;
  Haptics.impact({ style: ms > 40 ? ImpactStyle.Heavy : ImpactStyle.Light }).catch(() => { try { navigator.vibrate?.(ms); } catch { /* nada */ } });
}
