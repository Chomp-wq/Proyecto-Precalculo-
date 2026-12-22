// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { restrictGoalToRelease } from '@/app/engine/releaseGoal';
import { newCourses } from '@/app/release/newCourses';
import { ENABLED_COURSES, APP_VERSION } from '@/config/release';
import { scoreStyleTest } from '@/curriculum/styleTest';
import type { Engine } from '@/core/engine';
import { MemoryStorage } from '../../core/engine/helpers';
import pkg from '../../../package.json';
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

describe('versión con los cuatro cursos', () => {
  it('todos los cursos habilitados y la versión coincide con package.json', () => {
    expect([...ENABLED_COURSES]).toEqual(['precalculo', 'diferencial', 'integral', 'multivariable']);
    expect(APP_VERSION).toBe(pkg.version);
  });

  it('meta: se eligen cursos y se decide cómo empezar', async () => {
    const engine = await realEngine();
    engine.acceptPledge();
    engine.setStyleResult(scoreStyleTest({}));
    mount(engine, '/meta');
    expect(await screen.findAllByRole('checkbox')).toHaveLength(4);
    expect(screen.queryByText('Próximamente')).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: /Cálculo diferencial/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Empezar desde cero/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/inicio'));
    expect(engine.getSnapshot().goal).toEqual(['precalculo', 'diferencial']);
    // Acaba de elegir entre todos los cursos: no hay nada nuevo que anunciar.
    expect(screen.queryByTestId('new-courses')).toBeNull();
  });

  it('mapa: una pestaña por curso y sin avisos de «próximamente»', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo']);
    mount(engine, '/mapa');
    expect(await screen.findAllByRole('tab')).toHaveLength(4);
    expect(screen.queryByTestId('coming-soon')).toBeNull();
  });

  it('mapa: el buscador ofrece temas de cálculo', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo']);
    mount(engine, '/mapa');
    const box = await screen.findByRole('searchbox');
    fireEvent.change(box, { target: { value: 'regla de la cadena' } });
    await waitFor(() => expect(screen.getAllByText(/[Rr]egla de la cadena/).length).toBeGreaterThan(0));
    expect(screen.queryByText('No encontramos ese tema')).toBeNull();
  });

  it('una meta guardada con cálculo se respeta al arrancar', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo', 'diferencial', 'integral']);
    expect(restrictGoalToRelease(engine)).toBe(false);
    expect(engine.getSnapshot().goal).toEqual(['precalculo', 'diferencial', 'integral']);
  });
});

describe('aviso de cursos nuevos para quien viene de la 1.0', () => {
  it('se ofrece todo lo que la 1.0 no traía y no está en la meta', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo']);
    expect(newCourses(engine)).toEqual(['diferencial', 'integral', 'multivariable']);
    engine.setGoal(['precalculo', 'diferencial']);
    expect(newCourses(engine)).toEqual(['integral', 'multivariable']);
  });

  it('antes de elegir la meta no hay aviso', async () => {
    const engine = await realEngine();
    expect(newCourses(engine)).toEqual([]);
  });

  it('en Inicio lleva a elegir cursos y «Ahora no» lo quita para siempre', async () => {
    const storage = new MemoryStorage();
    const engine = await realEngine(storage);
    onboard(engine, ['precalculo']);
    engine.skipPlacement();
    mount(engine, '/inicio');
    expect(await screen.findByText('Hay cursos nuevos')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ahora no' }));
    await waitFor(() => expect(screen.queryByTestId('new-courses')).toBeNull());
    expect(engine.getSnapshot().goal).toEqual(['precalculo']);
    await engine.flush();
    cleanup();
    const again = await realEngine(storage);
    expect(newCourses(again)).toEqual([]);
  });

  it('«Elegir cursos» abre la meta y al guardarla desaparece el aviso', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo']);
    engine.skipPlacement();
    mount(engine, '/inicio');
    fireEvent.click(await screen.findByRole('button', { name: 'Elegir cursos' }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/ajustes/meta'));
    fireEvent.click(await screen.findByRole('checkbox', { name: /Cálculo diferencial/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar meta' }));
    expect(engine.getSnapshot().goal).toEqual(['precalculo', 'diferencial']);
    expect(newCourses(engine)).toEqual([]);
  });
});
