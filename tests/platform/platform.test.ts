// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { storage } from '@/platform/storage';
import { splitSentences, isAvailable, isSpeaking, stop } from '@/platform/tts';
import { onAppHidden, onAppVisible, onBackButton, exitApp } from '@/platform/lifecycle';
import { applyTheme, resolveTheme } from '@/platform/theme';
import { tapLight, success, error } from '@/platform/haptics';

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('storage (web)', () => {
  it('get/set/remove', async () => {
    expect(await storage.get('k')).toBeNull();
    await storage.set('k', 'v');
    expect(await storage.get('k')).toBe('v');
    await storage.remove('k');
    expect(await storage.get('k')).toBeNull();
  });
  it('get y set propagan el error', async () => {
    const full = () => {
      throw new Error('lleno');
    };
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(full);
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(full);
    await expect(storage.get('k')).rejects.toThrow('lleno');
    await expect(storage.set('k', 'v')).rejects.toThrow('lleno');
    vi.restoreAllMocks();
  });
});

describe('splitSentences', () => {
  it('parte por oraciones sin pasar del máximo', () => {
    const t = 'Primera oración. Segunda oración más larga; tercera parte: cuarta.';
    const parts = splitSentences(t, 25);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(30);
    expect(parts.join(' ').replace(/\s+/g, ' ')).toBe(t);
  });
  it('un texto corto queda en un solo trozo', () => {
    expect(splitSentences('Hola mundo.')).toEqual(['Hola mundo.']);
  });
  it('texto vacío', () => {
    expect(splitSentences('   ')).toEqual([]);
  });
  it('oración sin puntuación enorme se corta por palabras', () => {
    const t = Array(100).fill('palabra').join(' ');
    const parts = splitSentences(t, 50);
    expect(parts.every((p) => p.length <= 50)).toBe(true);
  });
});

describe('tts sin soporte', () => {
  it('no falla', () => {
    expect(typeof isAvailable()).toBe('boolean');
    stop();
    expect(isSpeaking()).toBe(false);
  });
});

describe('lifecycle (web)', () => {
  it('onAppHidden / onAppVisible reaccionan a visibilitychange y se desuscriben', () => {
    const hidden = vi.fn();
    const visible = vi.fn();
    const u1 = onAppHidden(hidden);
    const u2 = onAppVisible(visible);
    let state: DocumentVisibilityState = 'hidden';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(hidden).toHaveBeenCalledTimes(1);
    expect(visible).not.toHaveBeenCalled();
    state = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(visible).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('blur'));
    expect(hidden).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new Event('focus'));
    expect(visible).toHaveBeenCalledTimes(2);
    u1();
    u2();
    window.dispatchEvent(new Event('blur'));
    expect(hidden).toHaveBeenCalledTimes(2);
  });
  it('onBackButton y exitApp no hacen nada en web', async () => {
    const un = onBackButton(() => {});
    expect(typeof un).toBe('function');
    un();
    await expect(exitApp()).resolves.toBeUndefined();
  });
});

describe('theme', () => {
  it('aplica data-theme', () => {
    applyTheme('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    applyTheme('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    applyTheme('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
  it('resolveTheme respeta el modo explícito', () => {
    expect(resolveTheme('dark')).toBe('dark');
    expect(resolveTheme('light')).toBe('light');
  });
});

describe('haptics (web)', () => {
  it('son silenciosos', async () => {
    await expect(tapLight()).resolves.toBeUndefined();
    await expect(success()).resolves.toBeUndefined();
    await expect(error()).resolves.toBeUndefined();
  });
});
