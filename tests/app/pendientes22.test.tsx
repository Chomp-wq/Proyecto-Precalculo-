// @vitest-environment happy-dom
/** Lo que la revisión 2.2 dejó pendiente entre zonas: práctica en pausa, permiso del recordatorio, «Pegar» y la comprobación forzada. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AppRoutes } from '@/app/App';
import { mainAction } from '@/app/home/mainAction';
import { BackupCard } from '@/app/profile/BackupCard';
import { ReminderCard } from '@/app/profile/ReminderCard';
import type { Engine, EngineSnapshot } from '@/core/engine';
import { ToastProvider } from '@/ui';
import { Providers, onboard, realEngine } from './helpers';

const device = vi.hoisted(() => ({ files: true, granted: true, asked: 'granted' as 'granted' | 'denied', synced: 0 }));
vi.mock('@/platform/deviceFiles', () => ({
  canUseFiles: () => device.files,
  copyText: async () => true,
  readClipboard: async () => null,
  openFile: async () => ({ text: null, failed: false }),
  openText: async () => null,
  saveText: async () => 'saved',
  shareText: async () => true,
}));
vi.mock('@/platform/reminder', async (original) => ({
  ...(await original<typeof import('@/platform/reminder')>()),
  reminderSupported: () => true,
  reminderPermissionGranted: async () => device.granted,
  requestReminderPermission: async () => device.asked,
  syncReminders: async () => {
    device.synced++;
  },
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Object.assign(device, { files: true, granted: true, asked: 'granted', synced: 0 });
  localStorage.clear();
});

const wrap = (engine: Engine, at: string, ui: React.ReactNode) =>
  render(
    <ToastProvider>
      <Providers engine={engine} at={at}>
        {ui}
      </Providers>
    </ToastProvider>,
  );

describe('práctica con una evaluación a medias', () => {
  it.each(['reviewInProgress', 'mockInProgress'] as const)('queda en pausa con %s', async (flag) => {
    const engine = await realEngine();
    onboard(engine);
    const snap = { ...engine.getSnapshot(), needsPlacement: false, [flag]: true } as EngineSnapshot;
    vi.spyOn(engine, 'getSnapshot').mockReturnValue(snap);
    wrap(engine, '/practica/reales/clasificacion', <AppRoutes />);
    expect(await screen.findByText(/a medias/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Comprobar/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Lección/ })).toBeNull();
  });
});

describe('recordatorio encendido sin permiso', () => {
  it('lo dice y permite pedirlo ahí mismo', async () => {
    const engine = await realEngine();
    engine.setSetting('reminder', { on: true, hour: 19, minute: 0 });
    device.granted = false;
    wrap(engine, '/', <ReminderCard />);
    const ask = await screen.findByRole('button', { name: 'Permitir notificaciones' });
    await act(async () => {
      fireEvent.click(ask);
    });
    expect(device.synced).toBe(1);
    expect(screen.queryByRole('button', { name: 'Permitir notificaciones' })).toBeNull();
  });
  it('si no se concede, explica dónde activarlo', async () => {
    const engine = await realEngine();
    engine.setSetting('reminder', { on: true, hour: 19, minute: 0 });
    Object.assign(device, { granted: false, asked: 'denied' });
    wrap(engine, '/', <ReminderCard />);
    const ask = await screen.findByRole('button', { name: 'Permitir notificaciones' });
    await act(async () => {
      fireEvent.click(ask);
    });
    expect(screen.getByRole('alert').textContent).toMatch(/ajustes del teléfono/);
    expect(device.synced).toBe(0);
  });
  it('con permiso o apagado no dice nada', async () => {
    const engine = await realEngine();
    engine.setSetting('reminder', { on: true, hour: 19, minute: 0 });
    wrap(engine, '/', <ReminderCard />);
    await act(async () => {});
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('respaldo en una app sin acceso a archivos', () => {
  it.each([
    [true, true],
    [false, false],
  ])('con acceso %s, el botón «Pegar» sale: %s', async (files, shown) => {
    device.files = files;
    const engine = await realEngine();
    wrap(engine, '/', <BackupCard />);
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar' }));
    expect(screen.queryByRole('button', { name: 'Pegar' }) !== null).toBe(shown);
    expect(screen.queryByText(/portapapeles de tu teclado/) === null).toBe(shown);
  });
});

describe('comprobación obligatoria', () => {
  const why = async (check: Partial<EngineSnapshot['knowledgeCheck']>) => {
    const s = (await realEngine()).getSnapshot();
    return (mainAction({ ...s, needsPlacement: false, knowledgeCheck: { ...s.knowledgeCheck, mandatory: true, inProgress: false, ...check } }) as { why: string }).why;
  };
  it('no inventa «0 temas» ni «0 días»', async () => {
    expect(await why({ reason: 'tamper', learnedSince: 0, daysSince: 0 })).toMatch(/^Antes de seguir con temas nuevos/);
    expect(await why({ reason: 'days', learnedSince: 2, daysSince: 9 })).toMatch(/^Pasaron 9 días/);
    expect(await why({ reason: 'learned-count', learnedSince: 12, daysSince: 3 })).toMatch(/^Aprendiste 12 temas/);
  });
});
