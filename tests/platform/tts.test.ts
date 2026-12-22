// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { native, api, openVoiceInstallNative, hidden } = vi.hoisted(() => {
  const native = { on: true };
  const api = {
    speak: vi.fn(() => new Promise<void>(() => {})),
    stop: vi.fn(async () => {}),
    openInstall: vi.fn(async () => {}),
    getSupportedLanguages: vi.fn(async () => ({ languages: ['en-US', 'es-MX'] })),
  };
  const openVoiceInstallNative = vi.fn(async () => ({ ok: true }));
  const hidden: (() => void)[] = [];
  return { native, api, openVoiceInstallNative, hidden };
});
vi.mock('@capacitor-community/text-to-speech', () => ({ TextToSpeech: api }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => native.on, isPluginAvailable: () => true },
  registerPlugin: () => ({ openVoiceInstall: openVoiceInstallNative }),
}));
vi.mock('@/platform/lifecycle', () => ({ onAppHidden: (cb: () => void) => (hidden.push(cb), () => {}) }));

import { hasSpanishVoice, isSpeaking, openVoiceInstall, speak, stop } from '@/platform/tts';

beforeEach(() => {
  native.on = true;
  vi.clearAllMocks();
});

describe('voz', () => {
  it('se detiene al ocultarse la app (y solo se suscribe una vez)', async () => {
    void speak('Hola.');
    void speak('Adiós.');
    await vi.waitFor(() => expect(api.speak).toHaveBeenCalled());
    expect(hidden).toHaveLength(1);
    api.stop.mockClear();
    hidden[0]!();
    expect(api.stop).toHaveBeenCalled();
    expect(isSpeaking()).toBe(false);
  });

  it('avisa a quien leía si la app se oculta; no si se detiene a mano', async () => {
    const onInterrupted = vi.fn();
    const onEnd = vi.fn();
    void speak('Hola.', { onInterrupted, onEnd });
    hidden[0]!();
    expect(onInterrupted).toHaveBeenCalledTimes(1);
    hidden[0]!();
    void speak('Otra.', { onInterrupted });
    stop();
    hidden[0]!();
    expect(onInterrupted).toHaveBeenCalledTimes(1);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('dice si hay voz en español', async () => {
    expect(await hasSpanishVoice()).toBe(true);
    api.getSupportedLanguages.mockResolvedValueOnce({ languages: ['en-US'] });
    expect(await hasSpanishVoice()).toBe(false);
  });

  it('abre la instalación de voces', async () => {
    expect(await openVoiceInstall()).toBe(true);
    expect(openVoiceInstallNative).toHaveBeenCalled();
    native.on = false;
    expect(await openVoiceInstall()).toBe(false);
  });
});
