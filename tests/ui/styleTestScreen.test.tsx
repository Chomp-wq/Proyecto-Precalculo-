// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StyleTestScreen } from '@/app/screens/StyleTestScreen';
import { StyleResultScreen } from '@/app/screens/StyleResultScreen';
import { GoalScreen } from '@/app/screens/GoalScreen';
import { WelcomeScreen } from '@/app/screens/WelcomeScreen';
import { seededShuffle } from '@/app/seededShuffle';
import { STYLE_QUESTIONS, scoreStyleTest, type StyleResult } from '@/curriculum/styleTest';

const N = STYLE_QUESTIONS.length;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Elige en cada pregunta la opción con la clave dada por `pick`. */
function answerAll(pick: (q: (typeof STYLE_QUESTIONS)[number]) => string) {
  for (const q of STYLE_QUESTIONS) {
    const text = (q.options as Record<string, string>)[pick(q)];
    fireEvent.click(screen.getByRole('radio', { name: text }));
    act(() => {
      vi.advanceTimersByTime(300);
    });
  }
}

describe('StyleTestScreen', () => {
  it('flujo completo: 20 preguntas, resultado = scoreStyleTest', () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(<StyleTestScreen onComplete={onComplete} />);
    expect(screen.getByText(new RegExp(`Pregunta 1 de ${N}`))).toBeTruthy();
    const expected: Record<string, string> = {};
    for (const q of STYLE_QUESTIONS) {
      const keys = Object.keys(q.options);
      expected[q.id] = q.kind === 'modality' ? 'kinesthetic' : keys[0];
    }
    answerAll((q) => expected[q.id]);
    expect(onComplete).toHaveBeenCalledTimes(1);
    const [result, answers] = onComplete.mock.calls[0];
    expect(answers).toEqual(expected);
    expect(result).toEqual(scoreStyleTest(expected));
    expect(result.ranking[0]).toBe('kinesthetic');
  });

  it('las opciones están barajadas, el orden es estable y no sigue el orden de las modalidades', () => {
    const { unmount } = render(<StyleTestScreen onComplete={() => {}} />);
    const first = screen.getAllByRole('radio').map((r) => r.textContent);
    unmount();
    render(<StyleTestScreen onComplete={() => {}} />);
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(first);
    // En al menos la mitad de las preguntas de modalidad, el orden barajado difiere del natural.
    const modality = STYLE_QUESTIONS.filter((q) => q.kind === 'modality');
    const differing = modality.filter((q) => seededShuffle(Object.keys(q.options), `dominio-style-${q.id}`).join() !== Object.keys(q.options).join());
    expect(differing.length).toBeGreaterThan(modality.length / 2);
    // Y la modalidad correcta no cae siempre en la misma posición.
    const positions = new Set(modality.map((q) => seededShuffle(Object.keys(q.options), `dominio-style-${q.id}`).indexOf('visual')));
    expect(positions.size).toBeGreaterThan(1);
  });

  it('el botón atrás vuelve a la pregunta anterior y permite cambiar la respuesta', () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(<StyleTestScreen onComplete={onComplete} />);
    const q0 = STYLE_QUESTIONS[0];
    fireEvent.click(screen.getByRole('radio', { name: (q0.options as Record<string, string>).visual }));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByText(new RegExp(`Pregunta 2 de ${N}`))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(screen.getByText(new RegExp(`Pregunta 1 de ${N}`))).toBeTruthy();
    // La respuesta previa sigue marcada.
    expect(screen.getByRole('radio', { checked: true }).textContent).toBe((q0.options as Record<string, string>).visual);
  });

  it('en la primera pregunta no hay atrás sin onExit; con onExit lo llama', () => {
    const onExit = vi.fn();
    const { rerender } = render(<StyleTestScreen onComplete={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Atrás' })).toBeNull();
    rerender(<StyleTestScreen onComplete={() => {}} onExit={onExit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(onExit).toHaveBeenCalled();
  });

  it('la barra de progreso avanza', () => {
    vi.useFakeTimers();
    render(<StyleTestScreen onComplete={() => {}} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('5');
    fireEvent.click(screen.getAllByRole('radio')[0]);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('10');
  });
});

describe('StyleResultScreen', () => {
  const answers: Record<string, string> = {};
  for (const q of STYLE_QUESTIONS) answers[q.id] = q.kind === 'modality' ? 'visual' : Object.keys(q.options)[0];
  const result: StyleResult = scoreStyleTest(answers);

  it('muestra el perfil y llama a los callbacks', () => {
    const onContinue = vi.fn();
    const onRetake = vi.fn();
    render(<StyleResultScreen result={result} onContinue={onContinue} onRetake={onRetake} />);
    expect(screen.getAllByText('Visual').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('progressbar')).toHaveLength(4);
    expect(screen.getByText(/punto de partida/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Repetir el cuestionario' }));
    expect(onContinue).toHaveBeenCalled();
    expect(onRetake).toHaveBeenCalled();
  });
});

describe('GoalScreen', () => {
  it('Precálculo viene elegido y se puede continuar de inmediato', () => {
    const onSelect = vi.fn();
    render(<GoalScreen onSelect={onSelect} />);
    expect(screen.getAllByRole('checkbox')).toHaveLength(4);
    expect(screen.getByRole('checkbox', { name: /Precálculo/ }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(onSelect).toHaveBeenCalledWith(['precalculo'], 'placement');
  });
  it('permite empezar desde cero', () => {
    const onSelect = vi.fn();
    render(<GoalScreen onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('radio', { name: /Empezar desde cero/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(onSelect).toHaveBeenCalledWith(['precalculo'], 'scratch');
  });
  it('entrega los cursos en el orden del currículo y muestra el total de temas', () => {
    const onSelect = vi.fn();
    render(<GoalScreen onSelect={onSelect} initialCourses={['integral', 'precalculo']} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /Cálculo diferencial/ }));
    expect(screen.getByRole('status').textContent).toMatch(/Tu meta: \d+ temas/);
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(onSelect).toHaveBeenCalledWith(['precalculo', 'diferencial', 'integral'], 'placement');
  });
  it('sin ningún curso no se puede continuar', () => {
    render(<GoalScreen onSelect={() => {}} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /Precálculo/ }));
    expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('WelcomeScreen', () => {
  it('exige el compromiso antes de comenzar', () => {
    const onStart = vi.fn();
    render(<WelcomeScreen onStart={onStart} />);
    // Avanzar por las láminas.
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    const start = screen.getByRole('button', { name: 'Comenzar' }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: /Me comprometo a resolver por mi cuenta/ }));
    expect(start.disabled).toBe(false);
    fireEvent.click(start);
    expect(onStart).toHaveBeenCalled();
  });
  it('explica las medidas de honestidad', () => {
    render(<WelcomeScreen onStart={() => {}} />);
    expect(screen.getByText(/Los ejercicios cambian cada vez/)).toBeTruthy();
    expect(screen.getByText(/Salir durante un ejercicio lo anula/)).toBeTruthy();
    expect(screen.getByText(/Sin capturas de pantalla/)).toBeTruthy();
    expect(screen.getByText(/Comprobaciones periódicas/)).toBeTruthy();
  });
});
