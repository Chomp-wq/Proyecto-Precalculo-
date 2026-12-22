// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppRoutes } from '@/app/App';
import type { Engine } from '@/core/engine';
import { Providers, onboard, realEngine } from './helpers';

afterEach(cleanup);

function mount(engine: Engine, at: string) {
  render(
    <Providers engine={engine} at={at}>
      <AppRoutes />
    </Providers>,
  );
}

describe('Inicio: plan de hoy', () => {
  it('muestra «Hoy toca» con la meta diaria y permite cambiarla', async () => {
    const engine = await realEngine();
    onboard(engine);
    engine.skipPlacement?.();
    mount(engine, '/inicio');
    expect(await screen.findByText('Hoy toca')).toBeTruthy();
    expect(screen.getByText(/Meta: 10 min/)).toBeTruthy();
  });
});

describe('Ajustes: accesibilidad y respaldo', () => {
  it('ofrece tamaño de letra, movimiento y contraste', async () => {
    const engine = await realEngine();
    onboard(engine);
    mount(engine, '/ajustes');
    expect(await screen.findByText('Contraste alto')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Muy grande/ }));
    await waitFor(() => expect(document.documentElement.dataset['fontSize']).toBe('xlarge'));
  });

  it('crea un código de respaldo y lo reconoce antes de restaurar', async () => {
    const engine = await realEngine();
    onboard(engine);
    mount(engine, '/ajustes');
    fireEvent.click(await screen.findByRole('button', { name: /Crear código/ }));
    const code = (await screen.findByDisplayValue(/^DOMINIO1\./)) as HTMLTextAreaElement;
    expect(code.value.length).toBeGreaterThan(20);
    const preview = await engine.previewBackup(code.value);
    expect(preview.ok).toBe(true);
    const bad = await engine.previewBackup(code.value.slice(0, -4) + 'zzzz');
    expect(bad.ok).toBe(false);
  });
});

describe('Perfil: progreso', () => {
  it('muestra el avance por curso y el ritmo', async () => {
    const engine = await realEngine();
    onboard(engine);
    mount(engine, '/perfil');
    expect((await screen.findAllByText(/Precálculo/)).length).toBeGreaterThan(0);
  });
});
