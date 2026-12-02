// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { restrictGoalToRelease } from '@/app/engine/releaseGoal';
import { ENABLED_COURSES, COMING_SOON_LABEL, APP_VERSION } from '@/config/release';
import { hasTopicContent } from '@/content/registry';
import { scoreStyleTest } from '@/curriculum/styleTest';
import type { Engine } from '@/core/engine';
import { Providers, onboard, realEngine } from '../helpers';

afterEach(cleanup);

function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>;
}
function mount(engine: Engine, at: string) {
  render(
    <Providers engine={engine} at={at}>
      <Where />
      <AppRoutes />
    </Providers>,
  );
}

describe('versión 1.0', () => {
  it('solo precálculo habilitado y la versión coincide con package.json', () => {
    expect([...ENABLED_COURSES]).toEqual(['precalculo']);
    expect(APP_VERSION).toBe('1.0.0');
  });

  it('meta: Precálculo fijo, cálculo atenuado y solo se decide cómo empezar', async () => {
    const engine = await realEngine();
    engine.acceptPledge();
    engine.setStyleResult(scoreStyleTest({}));
    mount(engine, '/meta');
    expect(await screen.findByText('Precálculo')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getAllByText(COMING_SOON_LABEL)).toHaveLength(3);
    expect(COMING_SOON_LABEL).toBe('Llega en la versión 2.0');
    expect(screen.getByRole('radio', { name: /Empezar desde cero/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Empezar desde cero/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/inicio'));
    expect(engine.getSnapshot().goal).toEqual(['precalculo']);
  });

  it('mapa: sin selector de cursos, con la tarjeta de la versión 2.0', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo']);
    mount(engine, '/mapa');
    expect(await screen.findByText(/llegan en la versión 2\.0/)).toBeTruthy();
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByText('Diferencial')).toBeNull();
  });

  it('mapa: el buscador no ofrece temas de cálculo', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo']);
    mount(engine, '/mapa');
    const box = await screen.findByRole('searchbox');
    fireEvent.change(box, { target: { value: 'derivada' } });
    expect(await screen.findByText('No encontramos ese tema')).toBeTruthy();
  });

  it('una meta heredada con cálculo se recorta al arrancar', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo', 'diferencial', 'integral']);
    expect(restrictGoalToRelease(engine)).toBe(true);
    expect(engine.getSnapshot().goal).toEqual(['precalculo']);
    expect(restrictGoalToRelease(engine)).toBe(false);
  });

  it('una meta solo de cálculo queda en precálculo', async () => {
    const engine = await realEngine();
    onboard(engine, ['integral']);
    restrictGoalToRelease(engine);
    expect(engine.getSnapshot().goal).toEqual(['precalculo']);
  });

  it('el arnés de pruebas sí ve el contenido de cálculo', () => {
    expect(hasTopicContent('reglas-derivacion/producto')).toBe(true);
  });
});
