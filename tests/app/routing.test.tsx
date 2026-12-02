// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { guardGeneral, guardPlacement, guardStyleResult, guardWelcome, startRoute, type PhaseFlags } from '@/app/guards';
import { scoreStyleTest, STYLE_QUESTIONS } from '@/curriculum/styleTest';
import { Providers, onboard, realEngine } from './helpers';

afterEach(cleanup);

const flags = (o: Partial<PhaseFlags> = {}): PhaseFlags => ({
  needsPledge: false,
  needsStyleTest: false,
  needsGoal: false,
  needsPlacement: false,
  placement: { state: 'done' },
  ...o,
});

describe('guards (decisiones puras)', () => {
  it('ruta de arranque según la primera fase pendiente', () => {
    expect(startRoute(flags({ needsPledge: true, needsStyleTest: true, needsGoal: true, needsPlacement: true }))).toBe('/bienvenida');
    expect(startRoute(flags({ needsStyleTest: true, needsGoal: true, needsPlacement: true }))).toBe('/estilo');
    expect(startRoute(flags({ needsGoal: true, needsPlacement: true }))).toBe('/meta');
    expect(startRoute(flags({ needsPlacement: true, placement: { state: 'active' } }))).toBe('/evaluacion');
    expect(startRoute(flags())).toBe('/inicio');
  });

  it('las rutas protegidas redirigen a la fase que falta', () => {
    expect(guardGeneral(flags({ needsPledge: true }))).toBe('/bienvenida');
    expect(guardGeneral(flags({ needsStyleTest: true }))).toBe('/estilo');
    expect(guardGeneral(flags({ needsGoal: true }))).toBe('/meta');
    expect(guardGeneral(flags({ needsPlacement: true }))).toBeNull();
    expect(guardWelcome(flags())).toBe('/inicio');
    expect(guardWelcome(flags({ needsPledge: true }))).toBeNull();
    expect(guardStyleResult(flags({ needsStyleTest: true }))).toBe('/estilo');
    expect(guardPlacement(flags({ placement: { state: 'skipped' } }))).toBe('/inicio');
    expect(guardPlacement(flags({ placement: { state: 'none' } }))).toBeNull();
  });
});

function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>;
}
const where = () => screen.getByTestId('where').textContent;

async function mountAt(engine: Awaited<ReturnType<typeof realEngine>>, at: string) {
  render(
    <Providers engine={engine} at={at}>
      <Where />
      <AppRoutes />
    </Providers>,
  );
}

describe('redirecciones de arranque con motor real', () => {
  it('motor nuevo: cualquier ruta cae en la bienvenida', async () => {
    const engine = await realEngine();
    await mountAt(engine, '/inicio');
    await waitFor(() => expect(where()).toBe('/bienvenida'));
    expect(screen.getByText('Bienvenido a Dominio')).toBeTruthy();
  });

  it('con compromiso: raíz → cuestionario; /mapa → cuestionario', async () => {
    const engine = await realEngine();
    engine.acceptPledge();
    await mountAt(engine, '/');
    await waitFor(() => expect(where()).toBe('/estilo'));
    cleanup();
    await mountAt(engine, '/mapa');
    await waitFor(() => expect(where()).toBe('/estilo'));
  });

  it('con estilo y sin meta → /meta; /estilo/resultado muestra el resultado guardado', async () => {
    const engine = await realEngine();
    engine.acceptPledge();
    engine.setStyleResult(scoreStyleTest({}));
    await mountAt(engine, '/perfil');
    await waitFor(() => expect(where()).toBe('/meta'));
    expect(screen.getByText('¿Qué quieres aprender?')).toBeTruthy();
    cleanup();
    await mountAt(engine, '/estilo/resultado');
    expect(await screen.findByText('Tu forma principal de aprender')).toBeTruthy();
  });

  it('con meta y evaluación pendiente: raíz → /evaluacion; con evaluación omitida → /inicio', async () => {
    const engine = await realEngine();
    onboard(engine);
    await mountAt(engine, '/');
    await waitFor(() => expect(where()).toBe('/evaluacion'));
    expect(screen.getByText(/No hay calificación por pregunta/)).toBeTruthy();
    cleanup();
    engine.skipPlacement();
    await mountAt(engine, '/evaluacion');
    await waitFor(() => expect(where()).toBe('/inicio'));
    cleanup();
    await mountAt(engine, '/');
    await waitFor(() => expect(where()).toBe('/inicio'));
  });

  it('/bienvenida con el compromiso aceptado redirige adelante', async () => {
    const engine = await realEngine();
    onboard(engine);
    engine.skipPlacement();
    await mountAt(engine, '/bienvenida');
    await waitFor(() => expect(where()).toBe('/inicio'));
  });

  it('repetir el cuestionario con perfil existente: /estilo accesible y vuelve a /perfil', async () => {
    const engine = await realEngine();
    onboard(engine);
    engine.skipPlacement();
    const before = engine.getSnapshot().profile.declared;
    await mountAt(engine, '/estilo');
    expect(await screen.findByText(/Pregunta 1 de/)).toBeTruthy();
    expect(where()).toBe('/estilo');
    // Contesta todo siempre con la primera opción visible.
    for (let i = 0; i < STYLE_QUESTIONS.length; i++) {
      const opts = screen.getAllByRole('radio');
      fireEvent.click(opts[0]!);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 260));
      });
    }
    await waitFor(() => expect(where()).toBe('/perfil'));
    expect(engine.getSnapshot().profile.declared).not.toEqual(before);
  }, 20_000);
});

describe('recorrido inicial conectado al motor', () => {
  it('bienvenida → compromiso; cuestionario → resultado → meta (empezar desde cero) → inicio', async () => {
    const engine = await realEngine();
    await mountAt(engine, '/');
    await waitFor(() => expect(where()).toBe('/bienvenida'));
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Me comprometo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Comenzar' }));
    await waitFor(() => expect(where()).toBe('/estilo'));
    expect(engine.getSnapshot().pledgeAccepted).toBe(true);

    for (let i = 0; i < STYLE_QUESTIONS.length; i++) {
      fireEvent.click(screen.getAllByRole('radio')[0]!);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 260));
      });
    }
    await waitFor(() => expect(where()).toBe('/estilo/resultado'));
    expect(engine.getSnapshot().needsStyleTest).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(where()).toBe('/meta'));
    fireEvent.click(screen.getByRole('checkbox', { name: /Precálculo/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Empezar desde cero/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(where()).toBe('/inicio'));
    const snap = engine.getSnapshot();
    expect(snap.goal).toEqual(['precalculo']);
    expect(snap.placement.state).toBe('skipped');
    expect(snap.needsPlacement).toBe(false);
  }, 30_000);

  it('meta con evaluación inicial → /evaluacion', async () => {
    const engine = await realEngine();
    engine.acceptPledge();
    engine.setStyleResult(scoreStyleTest({}));
    await mountAt(engine, '/meta');
    fireEvent.click(await screen.findByRole('checkbox', { name: /Precálculo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(where()).toBe('/evaluacion'));
    expect(engine.getSnapshot().goal).toEqual(['precalculo']);
    expect(engine.getSnapshot().needsPlacement).toBe(true);
  });
});
