// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import {
  getClock,
  getStatus,
  onMultiWindowChanged,
  onScreenCaptureAttempt,
  onWindowFocusChanged,
  setSecure,
} from '@/platform/native/integrity';

describe('integrity (respaldo web)', () => {
  it('getClock usa Date.now y performance.now', async () => {
    const antes = Date.now();
    const c = await getClock();
    expect(c.wallClock).toBeGreaterThanOrEqual(antes);
    expect(c.elapsedRealtime).toBeGreaterThanOrEqual(0);
    expect(c.bootCount).toBe(-1);
  });

  it('getStatus devuelve un estado neutro', async () => {
    const s = await getStatus();
    expect(s.secure).toBe(false);
    expect(s.multiWindow).toBe(false);
    expect(s.debuggable).toBe(false);
  });

  it('onWindowFocusChanged escucha blur/focus y se desuscribe', () => {
    const cb = vi.fn();
    const off = onWindowFocusChanged(cb);
    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new Event('focus'));
    expect(cb.mock.calls).toEqual([[false], [true]]);
    off();
    window.dispatchEvent(new Event('blur'));
    expect(cb).toHaveBeenCalledTimes(2);
  });

  it('los demás eventos son no-op en web', async () => {
    const cb = vi.fn();
    onMultiWindowChanged(cb)();
    onScreenCaptureAttempt(cb)();
    expect(cb).not.toHaveBeenCalled();
    expect(await setSecure(true)).toBe(false);
  });
});
