/**
 * Voz en español: `@capacitor-community/text-to-speech` en el dispositivo y
 * `speechSynthesis` en el navegador. Trocea los textos largos por oraciones.
 */
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { DeviceFilesNative, hasDeviceFiles } from './deviceFiles';
import { onAppHidden } from './lifecycle';

export interface SpeakOptions {
  /** 1 = normal. */
  rate?: number;
  /** Se llama al terminar de leer todo el texto (no si se cancela con `stop`). */
  onEnd?: () => void;
  /** Se llama si la lectura se corta porque la app se ocultó. */
  onInterrupted?: () => void;
}

const PREFERRED = ['es-MX', 'es-US', 'es-ES'];
let speaking = false;
/** Se incrementa en cada `speak`/`stop` para invalidar lecturas anteriores. */
let token = 0;
let interrupted: (() => void) | undefined;

const native = () => Capacitor.isNativePlatform();
let watching = false;

/** La lectura no sigue con la app oculta. Se conecta la primera vez que se lee. */
function stopWhenHidden(): void {
  if (watching || typeof document === 'undefined') return;
  watching = true;
  onAppHidden(() => {
    if (!speaking) return;
    const notify = interrupted;
    stop();
    notify?.();
  });
}

/** Parte un texto en trozos de a lo más `max` caracteres, cortando en oraciones. */
export function splitSentences(text: string, max = 200): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [clean];
  const out: string[] = [];
  let cur = '';
  const push = () => {
    if (cur.trim()) out.push(cur.trim());
    cur = '';
  };
  for (const s of sentences) {
    if (s.length > max) {
      push();
      // Oración enorme: cortar en comas o, si no hay, en palabras.
      let piece = '';
      for (const w of s.split(/(?<=,)\s+|\s+/)) {
        if ((piece + ' ' + w).length > max && piece) {
          out.push(piece.trim());
          piece = w;
        } else piece = piece ? piece + ' ' + w : w;
      }
      if (piece.trim()) out.push(piece.trim());
    } else if ((cur + s).length > max) {
      push();
      cur = s;
    } else cur += s;
  }
  push();
  return out;
}

function pickWebVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  for (const lang of PREFERRED) {
    const v = voices.find((x) => x.lang.replace('_', '-').toLowerCase() === lang.toLowerCase());
    if (v) return v;
  }
  return voices.find((v) => v.lang.toLowerCase().startsWith('es')) ?? null;
}

async function pickNativeLang(): Promise<string> {
  try {
    const { languages } = await TextToSpeech.getSupportedLanguages();
    for (const lang of PREFERRED) if (languages.some((l) => l.replace('_', '-').toLowerCase() === lang.toLowerCase())) return lang;
    const any = languages.find((l) => l.toLowerCase().startsWith('es'));
    if (any) return any;
  } catch {
    /* usa el valor por omisión */
  }
  return 'es-MX';
}

export function isAvailable(): boolean {
  if (native()) return true;
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function isSpeaking(): boolean {
  return speaking;
}

export function stop(): void {
  token++;
  speaking = false;
  try {
    if (native()) void TextToSpeech.stop().catch(() => {});
    else if (isAvailable()) window.speechSynthesis.cancel();
  } catch {
    /* se ignora */
  }
}

export async function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  stop();
  const chunks = splitSentences(text);
  if (chunks.length === 0 || !isAvailable()) {
    opts.onEnd?.();
    return;
  }
  stopWhenHidden();
  const mine = ++token;
  speaking = true;
  interrupted = opts.onInterrupted;
  const rate = opts.rate ?? 1;
  const finish = () => {
    if (mine !== token) return;
    speaking = false;
    opts.onEnd?.();
  };

  if (native()) {
    const lang = await pickNativeLang();
    try {
      for (const chunk of chunks) {
        if (mine !== token) return;
        await TextToSpeech.speak({ text: chunk, lang, rate, pitch: 1, volume: 1, category: 'playback', queueStrategy: 0 });
      }
    } catch {
      /* cancelado o sin motor de voz */
    }
    finish();
    return;
  }

  const synth = window.speechSynthesis;
  const voice = pickWebVoice();
  chunks.forEach((chunk, i) => {
    const u = new SpeechSynthesisUtterance(chunk);
    u.lang = voice?.lang ?? 'es-MX';
    if (voice) u.voice = voice;
    u.rate = rate;
    if (i === chunks.length - 1) {
      u.onend = finish;
      u.onerror = finish;
    }
    synth.speak(u);
  });
}

const isSpanish = (lang: string) => lang.toLowerCase().startsWith('es');
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** ¿Hay alguna voz en español? El motor de voz tarda en cargar: se le dan unos momentos. */
export async function hasSpanishVoice(): Promise<boolean> {
  if (!isAvailable()) return false;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await wait(500);
    try {
      const langs = native()
        ? (await TextToSpeech.getSupportedLanguages()).languages
        : window.speechSynthesis.getVoices().map((v) => v.lang);
      if (langs.length) return langs.some(isSpanish);
    } catch {
      /* todavía no está listo */
    }
  }
  return false;
}

/** Abre la instalación de voces de Android; false si no se puede (p. ej. en el navegador). */
export async function openVoiceInstall(): Promise<boolean> {
  if (!native()) return false;
  try {
    if (hasDeviceFiles()) return (await DeviceFilesNative.openVoiceInstall()).ok;
    await TextToSpeech.openInstall();
    return true;
  } catch {
    return false;
  }
}
