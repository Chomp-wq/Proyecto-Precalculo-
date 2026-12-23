// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { AppRoutes } from '@/app/App';
import { LiveUpdateHost } from '@/app/LiveUpdateHost';
import { liveUpdate } from '@/platform/liveUpdate';
import { Providers, onboard, realEngine } from '../helpers';

const home = vi.hoisted(() => ({ broken: false }));
vi.mock('@/app/screens/HomeScreen', () => ({
  HomeScreen: () => {
    if (home.broken) throw new Error('versión rota');
    return <h1>Inicio de prueba</h1>;
  },
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Espera los dos cuadros en los que la app confirma el arranque. */
const painted = () => new Promise((r) => setTimeout(r, 200));

async function boot() {
  const engine = await realEngine();
  onboard(engine, ['precalculo']);
  engine.skipPlacement();
  const ready = vi.spyOn(liveUpdate, 'markReady').mockResolvedValue();
  render(
    <Providers engine={engine} at="/inicio">
      <LiveUpdateHost />
      <AppRoutes />
    </Providers>,
  );
  return ready;
}

describe('confirmar el arranque de una actualización', () => {
  it('con la primera pantalla bien dibujada se confirma', async () => {
    home.broken = false;
    const ready = await boot();
    await screen.findByText('Inicio de prueba');
    await painted();
    expect(ready).toHaveBeenCalledTimes(1);
  });

  it('si la primera pantalla truena no se confirma: el nativo regresa a la versión anterior', async () => {
    home.broken = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const ready = await boot();
    await screen.findByText('Algo salió mal en esta pantalla');
    await painted();
    expect(ready).not.toHaveBeenCalled();
  });
});
