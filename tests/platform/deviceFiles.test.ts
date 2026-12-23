// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

const { native, plugin } = vi.hoisted(() => {
  const native = { on: false, plugin: true };
  const plugin = {
    saveText: vi.fn(async () => ({ result: 'saved' })),
    openText: vi.fn(async (): Promise<{ text: string | null; failed?: boolean }> => ({ text: 'abc' })),
    shareText: vi.fn(async () => ({ ok: true })),
    copyText: vi.fn(async () => ({ ok: true })),
    readClipboard: vi.fn(async () => ({ text: 'pegado' as string | null })),
    openVoiceInstall: vi.fn(async () => ({ ok: true })),
  };
  return { native, plugin };
});
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => native.on, isPluginAvailable: () => native.plugin },
  registerPlugin: () => plugin,
}));

import { canUseFiles, copyText, openFile, openText, readClipboard, saveText, shareText } from '@/platform/deviceFiles';

afterEach(() => {
  native.on = false;
  native.plugin = true;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('en Android', () => {
  it('usa el plugin', async () => {
    native.on = true;
    expect(canUseFiles()).toBe(true);
    expect(await saveText('a.txt', 'x')).toBe('saved');
    expect(plugin.saveText).toHaveBeenCalledWith({ name: 'a.txt', text: 'x' });
    expect(await openText()).toBe('abc');
    expect(await shareText('t', 'x')).toBe(true);
    expect(await copyText('x')).toBe(true);
    expect(await readClipboard()).toBe('pegado');
  });

  it('nunca lanza', async () => {
    native.on = true;
    const boom = async () => {
      throw new Error('x');
    };
    plugin.saveText.mockImplementationOnce(boom);
    plugin.openText.mockImplementationOnce(boom);
    plugin.shareText.mockImplementationOnce(boom);
    expect(await saveText('a.txt', 'x')).toBe('failed');
    expect(await openText()).toBeNull();
    expect(await shareText('t', 'x')).toBe(false);
  });

  it('con un APK anterior no hay archivos', async () => {
    native.on = true;
    native.plugin = false;
    expect(canUseFiles()).toBe(false);
    expect(await saveText('a.txt', 'x')).toBe('failed');
    expect(await openText()).toBeNull();
  });
});

describe('en el navegador', () => {
  it('guardar descarga un archivo', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    expect(canUseFiles()).toBe(true);
    expect(await saveText('respaldo.txt', 'contenido')).toBe('saved');
    expect(click).toHaveBeenCalledOnce();
  });

  const pick = (file: File | null) =>
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) {
      if (file) Object.defineProperty(this, 'files', { value: [file] });
      this.dispatchEvent(new Event(file ? 'change' : 'cancel'));
    });

  it('abrir lee el archivo elegido; cancelar da null', async () => {
    pick(new File(['hola ñ'], 'r.txt'));
    expect(await openText()).toBe('hola ñ');
    pick(null);
    expect(await openText()).toBeNull();
  });

  it('rechaza más de 2 MB y lo que no es UTF-8', async () => {
    pick(new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'grande.txt'));
    expect(await openText()).toBeNull();
    pick(new File([new Uint8Array([0xff, 0xfe, 0x00])], 'binario'));
    expect(await openText()).toBeNull();
  });

  it('abrir distingue cancelar de no poder leer', async () => {
    pick(null);
    expect(await openFile()).toEqual({ text: null, failed: false });
    pick(new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'grande.txt'));
    expect(await openFile()).toEqual({ text: null, failed: true });
    pick(new File([new Uint8Array([0xff, 0xfe, 0x00])], 'binario'));
    expect(await openFile()).toEqual({ text: null, failed: true });
    native.on = true;
    plugin.openText.mockResolvedValueOnce({ text: null, failed: true });
    expect(await openFile()).toEqual({ text: null, failed: true });
    plugin.openText.mockResolvedValueOnce({ text: null });
    expect(await openFile()).toEqual({ text: null, failed: false });
  });

  it('compartir y portapapeles dicen la verdad si no se puede', async () => {
    vi.stubGlobal('navigator', {});
    expect(await shareText('t', 'x')).toBe(false);
    expect(await readClipboard()).toBeNull();
    expect(await copyText('x')).toBe(false);
  });

  it('copiar usa navigator.clipboard', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await copyText('x')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('x');
  });
});
