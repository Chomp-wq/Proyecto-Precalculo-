// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { EngineProvider } from '@/app/engine';
import { FOCUS_GRACE_MS, GuardCore, installClipboardLocks, isAllowed, useExerciseGuard, isExerciseActive } from '@/app/integrity';
import type { Engine } from '@/core/engine';

function sink() {
  return { focusLost: vi.fn(), multiWindow: vi.fn(), voided: vi.fn() };
}

describe('GuardCore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('una pérdida de foco breve (≤ 1.5 s) no cuenta', () => {
    const s = sink();
    const g = new GuardCore(s);
    g.windowFocus(false);
    vi.advanceTimersByTime(FOCUS_GRACE_MS - 1);
    g.windowFocus(true);
    vi.advanceTimersByTime(5000);
    expect(s.focusLost).not.toHaveBeenCalled();
    expect(s.voided).not.toHaveBeenCalled();
  });

  it('una pérdida de foco de más de 1.5 s anula el ejercicio una sola vez', () => {
    const s = sink();
    const g = new GuardCore(s);
    g.windowFocus(false);
    vi.advanceTimersByTime(FOCUS_GRACE_MS + 1);
    expect(s.focusLost).toHaveBeenCalledTimes(1);
    expect(s.voided).toHaveBeenCalledWith('focus');
    g.windowFocus(false); // otro evento durante la misma salida
    vi.advanceTimersByTime(5000);
    expect(s.focusLost).toHaveBeenCalledTimes(1);
  });

  it('ocultar la app anula de inmediato y no duplica con el foco', () => {
    const s = sink();
    const g = new GuardCore(s);
    g.appHidden();
    g.windowFocus(false);
    vi.advanceTimersByTime(5000);
    expect(s.focusLost).toHaveBeenCalledTimes(1);
    expect(s.voided).toHaveBeenCalledWith('hidden');
  });

  it('al volver se rearma: una segunda salida vuelve a anular', () => {
    const s = sink();
    const g = new GuardCore(s);
    g.appHidden();
    g.appVisible();
    g.appHidden();
    expect(s.focusLost).toHaveBeenCalledTimes(2);
  });

  it('multiventana: informa al motor y anula al entrar; no repite', () => {
    const s = sink();
    const g = new GuardCore(s);
    g.multiWindow(true);
    g.multiWindow(true);
    expect(s.multiWindow).toHaveBeenCalledWith(true);
    expect(s.multiWindow).toHaveBeenCalledTimes(1);
    expect(s.focusLost).toHaveBeenCalledTimes(1);
    expect(s.voided).toHaveBeenCalledWith('multiwindow');
    g.multiWindow(false);
    expect(s.multiWindow).toHaveBeenLastCalledWith(false);
    expect(s.focusLost).toHaveBeenCalledTimes(1);
  });

  it('dispose cancela el temporizador pendiente', () => {
    const s = sink();
    const g = new GuardCore(s);
    g.windowFocus(false);
    g.dispose();
    vi.advanceTimersByTime(5000);
    expect(s.focusLost).not.toHaveBeenCalled();
  });
});

function fakeEngine() {
  return { reportFocusLost: vi.fn(), reportMultiWindow: vi.fn(), reportAppHidden: vi.fn(), subscribe: () => () => {}, getSnapshot: () => ({}), tick: vi.fn(), flush: vi.fn(async () => {}) } as unknown as Engine & {
    reportFocusLost: ReturnType<typeof vi.fn>;
    reportMultiWindow: ReturnType<typeof vi.fn>;
  };
}

function Probe({ active, onVoided }: { active: boolean; onVoided: () => void }) {
  useExerciseGuard({ active, onVoided });
  return null;
}

function setVisibility(state: 'hidden' | 'visible') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}

const wrap = (engine: Engine, ui: ReactNode) => render(<EngineProvider engine={engine}>{ui}</EngineProvider>);

describe('useExerciseGuard (navegador)', () => {
  afterEach(() => {
    cleanup();
    setVisibility('visible');
  });

  it('cambiar de pestaña con un ejercicio activo lo anula y avisa', () => {
    const engine = fakeEngine();
    const onVoided = vi.fn();
    wrap(engine, <Probe active onVoided={onVoided} />);
    expect(isExerciseActive()).toBe(true);
    setVisibility('hidden');
    expect(engine.reportFocusLost).toHaveBeenCalledTimes(1);
    expect(onVoided).toHaveBeenCalledWith('hidden');
    setVisibility('visible');
  });

  it('el `blur` de la ventana NO anula en navegador (se podría depurar)', () => {
    const engine = fakeEngine();
    vi.useFakeTimers();
    wrap(engine, <Probe active onVoided={() => {}} />);
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(10_000);
    vi.useRealTimers();
    expect(engine.reportFocusLost).not.toHaveBeenCalled();
  });

  it('sin ejercicio activo no hace nada y se desregistra al desmontar', () => {
    const engine = fakeEngine();
    const { unmount } = wrap(engine, <Probe active={false} onVoided={() => {}} />);
    setVisibility('hidden');
    expect(engine.reportFocusLost).not.toHaveBeenCalled();
    unmount();
    expect(isExerciseActive()).toBe(false);
  });
});

describe('bloqueos globales', () => {
  afterEach(() => cleanup());

  it('bloquea copiar/pegar/menú contextual salvo en [data-allow-select]', () => {
    const off = installClipboardLocks();
    document.body.innerHTML = '<div id="a">x</div><div data-allow-select><span id="b">y</span></div>';
    const fire = (id: string, type: string) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      document.getElementById(id)!.dispatchEvent(e);
      return e.defaultPrevented;
    };
    for (const t of ['copy', 'cut', 'paste', 'dragstart', 'drop', 'contextmenu']) {
      expect(fire('a', t), t).toBe(true);
      expect(fire('b', t), t).toBe(false);
    }
    expect(isAllowed(document.getElementById('b'))).toBe(true);
    off();
    expect(fire('a', 'copy')).toBe(false);
  });
});
