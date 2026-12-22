// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

const setLongPress = vi.fn((_o: { allowed: boolean }) => Promise.resolve());
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true },
  registerPlugin: () => ({ setLongPress }),
}));

describe('pulsación larga (pegar en los campos permitidos)', () => {
  it('se permite al tocar un campo con data-allow-select y se bloquea fuera', async () => {
    await import('@/platform/native/integrity');
    document.body.innerHTML = '<p id="p">ejercicio</p><div data-allow-select><textarea id="t"></textarea></div>';
    const touch = (id: string) => document.getElementById(id)!.dispatchEvent(new Event('touchstart', { bubbles: true }));
    touch('p');
    expect(setLongPress).toHaveBeenLastCalledWith({ allowed: false });
    touch('t');
    expect(setLongPress).toHaveBeenLastCalledWith({ allowed: true });
    touch('t');
    expect(setLongPress).toHaveBeenCalledTimes(2);
    touch('p');
    expect(setLongPress).toHaveBeenLastCalledWith({ allowed: false });
  });

  it('un APK anterior (sin el método) no rompe nada', async () => {
    setLongPress.mockImplementationOnce(() => Promise.reject(new Error('not implemented')));
    document.body.innerHTML = '<textarea data-allow-select id="t"></textarea>';
    document.getElementById('t')!.dispatchEvent(new Event('touchstart', { bubbles: true }));
    await Promise.resolve();
    expect(setLongPress).toHaveBeenLastCalledWith({ allowed: true });
  });
});
