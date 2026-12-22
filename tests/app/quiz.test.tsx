// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QuestionReviewList, tapGuard } from '@/app/problem';
import { QuizScreen } from '@/app/quiz/QuizScreen';
import type { ReviewedQuestion } from '@/core/engine';
import { MemoryStorage } from '../core/engine/helpers';
import { Providers, onboard, realEngine } from './helpers';

afterEach(() => {
  cleanup();
  tapGuard.ms = 0;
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
    expect(screen.getByText(/Como máximo \d+ preguntas/)).toBeTruthy();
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
    expect(n).toBeLessThanOrEqual(35);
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
    expect(await screen.findByText(/^2 de \d+$/, {}, { timeout: T })).toBeTruthy();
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
    expect(screen.getByText(/^0 de \d+$/)).toBeTruthy();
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

describe('evaluaciones: doble toque y revisión de preguntas', () => {
  it('dos toques seguidos en «No lo sé todavía» registran una sola respuesta', async () => {
    tapGuard.ms = 400;
    const engine = await realEngine();
    onboard(engine);
    render(<Providers engine={engine}><QuizScreen kind="placement" /></Providers>);
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await progressText();
    await act(() => new Promise<void>((r) => setTimeout(r, 450)));
    const skip = () => fireEvent.click(screen.getByRole('button', { name: 'No lo sé todavía' }));
    await act(async () => void skip());
    await screen.findByText(/^1 de \d+$/);
    await act(async () => void skip()); // el segundo toque del doble toque cae en la pregunta nueva
    await act(() => new Promise<void>((r) => setTimeout(r, 50)));
    expect(engine.getSnapshot().placement.asked).toBe(1);
  }, T);

  const questions: ReviewedQuestion[] = (['correct', 'wrong', 'skip'] as const).map((result, i) => ({
    topicId: 'reales/fracciones',
    result,
    answer: result === 'wrong' ? '7' : null,
    problem: {
      variant: 'a',
      statement: `Pregunta número ${i}`,
      answer: { kind: 'number', value: 3 },
      solution: [{ text: `Paso de la ${i}` }],
      hints: [],
      seconds: 30,
    },
  }));

  it('cada pregunta va plegada, con su resultado escrito, y la solución se dibuja al abrirla', () => {
    render(<QuestionReviewList questions={questions} />);
    for (const label of ['Correcta', 'Incorrecta', 'Sin contestar']) expect(screen.getByText(label)).toBeTruthy();
    expect(screen.queryByText(/Pregunta número/)).toBeNull();
    expect(screen.queryByText(/Paso de la/)).toBeNull();
    const second = screen.getByRole('button', { name: /^2\./ });
    fireEvent.click(second);
    expect(second.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Pregunta número 1')).toBeTruthy();
    expect(screen.getByText('Paso de la 1')).toBeTruthy();
    expect(screen.getByText('Así contestaste')).toBeTruthy();
    expect(screen.getByText('Respuesta correcta:')).toBeTruthy();
    expect(screen.queryByText('Paso de la 0')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Borrador' })).toBeNull();
    fireEvent.click(second);
    expect(screen.queryByText('Paso de la 1')).toBeNull();
  });

  it('el resultado de la comprobación deja revisar lo contestado', async () => {
    const engine = await realEngine();
    onboard(engine);
    const view = {
      kind: 'check', answered: 3, total: 3, topicId: null, problem: null, done: true, suspended: false, resumeAfter: null, voided: 0,
      summary: { asked: 3, confirmed: 1, toReview: 1, discovered: 0, byTopic: {}, questions },
    } as const;
    vi.spyOn(engine, 'startKnowledgeCheck').mockResolvedValue({ getView: () => view } as never);
    render(<Providers engine={engine}><QuizScreen kind="check" /></Providers>);
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Empezar' })));
    expect(screen.getByRole('region', { name: 'Revisa tus preguntas' })).toBeTruthy();
  });
});

