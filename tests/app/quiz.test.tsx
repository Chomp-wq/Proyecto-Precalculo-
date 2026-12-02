// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PLACEMENT_PARAMS } from '@/core/engine';
import { QuizScreen } from '@/app/quiz/QuizScreen';
import { MemoryStorage } from '../core/engine/helpers';
import { Providers, onboard, realEngine } from './helpers';

afterEach(() => {
  cleanup();
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
});

const T = 15_000;
const setVisibility = (state: 'hidden' | 'visible') => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};
const progressText = () => screen.findByText(/^\d+ de \d+$/);

describe('QuizScreen (evaluación inicial) con motor real', () => {
  it('muestra la introducción con las reglas del juego', async () => {
    const engine = await realEngine();
    onboard(engine);
    render(<Providers engine={engine}><QuizScreen kind="placement" /></Providers>);
    expect(screen.getByText(new RegExp(`Como máximo ${PLACEMENT_PARAMS.maxQuestions} preguntas`))).toBeTruthy();
    expect(screen.getByText('No hay calificación por pregunta')).toBeTruthy();
    expect(screen.getByText(/«No lo sé todavía» es una respuesta válida/)).toBeTruthy();
    expect(screen.getByText(/adivinar te colocaría/)).toBeTruthy();
    expect(screen.getByText(/Si sales de la app, esa pregunta se anula/)).toBeTruthy();
    expect(screen.getByText(/pausar y continuar/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Empezar' })).toBeTruthy();
  });

  it('responde «No lo sé todavía» hasta terminar y muestra el resumen', async () => {
    const engine = await realEngine();
    onboard(engine);
    render(<Providers engine={engine}><QuizScreen kind="placement" /></Providers>);
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await progressText();
    let n = 0;
    for (; n < 80; n++) {
      const asked = engine.getSnapshot().placement.asked;
      // Espera a que la pantalla refleje la pregunta actual (o el resumen) antes de volver a pulsar.
      await waitFor(
        () => expect(screen.queryByText(new RegExp(`^${asked} de \\d+$`)) ?? screen.queryByRole('button', { name: 'Ver mi ruta' })).toBeTruthy(),
        { timeout: T },
      );
      if (screen.queryByRole('button', { name: 'Ver mi ruta' })) break;
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'No lo sé todavía' }));
      });
      await waitFor(() => expect(engine.getSnapshot().placement.asked > asked || engine.getSnapshot().placement.state === 'done').toBe(true), { timeout: T });
    }
    expect(await screen.findByRole('button', { name: 'Ver mi ruta' }, { timeout: T })).toBeTruthy();
    expect(screen.getByText(/temas? que ya dominas/)).toBeTruthy();
    expect(screen.getByText('Tu avance por curso')).toBeTruthy();
    expect(engine.getSnapshot().needsPlacement).toBe(false);
    expect(n).toBeLessThanOrEqual(PLACEMENT_PARAMS.maxQuestions);
  }, 60_000);

  it('Enviar está deshabilitado hasta que la respuesta esté completa', async () => {
    const engine = await realEngine();
    onboard(engine);
    render(<Providers engine={engine}><QuizScreen kind="placement" /></Providers>);
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await progressText();
    expect((screen.getByRole('button', { name: 'Enviar' }) as HTMLButtonElement).disabled).toBe(true);
  }, T);

  it('la sesión se reanuda tras cerrar la app a la mitad', async () => {
    const storage = new MemoryStorage();
    const engine = await realEngine(storage);
    onboard(engine);
    const a = render(<Providers engine={engine}><QuizScreen kind="placement" /></Providers>);
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await progressText();
    for (let i = 0; i < 2; i++) {
      await screen.findByText(new RegExp(`^${i} de \\d+$`));
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'No lo sé todavía' }));
      });
      await waitFor(() => expect(engine.getSnapshot().placement.asked).toBe(i + 1));
    }
    await engine.flush();
    a.unmount();

    // «Reinicio»: motor nuevo sobre el mismo almacenamiento.
    const engine2 = await realEngine(storage);
    expect(engine2.getSnapshot().placement.asked).toBe(2);
    render(<Providers engine={engine2}><QuizScreen kind="placement" /></Providers>);
    expect(screen.getByText(/Retomemos donde te quedaste/)).toBeTruthy();
    expect(screen.getByText(/Ya respondiste 2 preguntas/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText(new RegExp(`^2 de ${PLACEMENT_PARAMS.maxQuestions}$`), {}, { timeout: T })).toBeTruthy();
  }, 60_000);

  it('salir de la app anula la pregunta y avisa sin acusar; tres anulaciones suspenden', async () => {
    const engine = await realEngine();
    onboard(engine);
    render(<Providers engine={engine}><QuizScreen kind="placement" /></Providers>);
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await progressText();

    setVisibility('hidden');
    setVisibility('visible');
    expect(await screen.findByText(/Saliste de la app, así que ese ejercicio se anuló\. Aquí tienes otro\./)).toBeTruthy();
    expect(screen.getByText(new RegExp(`^0 de ${PLACEMENT_PARAMS.maxQuestions}$`))).toBeTruthy();
    expect(engine.getSnapshot().placement.state).toBe('active');

    setVisibility('hidden');
    setVisibility('visible');
    setVisibility('hidden');
    setVisibility('visible');
    expect(await screen.findByText('Hicimos una pausa')).toBeTruthy();
    expect(engine.getSnapshot().placement.state).toBe('suspended');
    expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/Podrás continuar en/)).toBeTruthy();
  }, 60_000);

  it('pedir salir muestra la confirmación y no pierde el avance', async () => {
    const engine = await realEngine();
    onboard(engine);
    render(<Providers engine={engine}><QuizScreen kind="placement" /></Providers>);
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await progressText();
    fireEvent.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(screen.getByText('¿Salir por ahora?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Seguir' }));
    expect(screen.queryByText('¿Salir por ahora?')).toBeNull();
  }, T);
});
