// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { SolutionStep } from '@/core/types';

const tts = vi.hoisted(() => ({
  available: true,
  spoken: [] as string[],
  ends: [] as Array<(() => void) | undefined>,
}));

vi.mock('@/platform/tts', () => ({
  isAvailable: () => tts.available,
  isSpeaking: () => false,
  stop: vi.fn(),
  speak: vi.fn(async (text: string, opts?: { onEnd?: () => void }) => {
    tts.spoken.push(text);
    tts.ends.push(opts?.onEnd);
  }),
  splitSentences: (t: string) => [t],
}));

import { SolutionSteps } from '@/app/problem';

const STEPS: SolutionStep[] = [
  { text: 'Primero sumamos **dos** números.', math: '2+3' },
  { text: 'Luego comparamos con el total.', math: '5' },
  { text: 'Por eso el resultado es cinco.' },
];

const ASK: SolutionStep[] = [
  {
    text: 'Calculamos la suma.',
    math: '2+3=5',
    ask: { prompt: '¿Cuánto es 2+3?', answer: { kind: 'choice', options: ['cuatro', 'cinco', 'seis'], correct: 1, fixedOrder: true } },
  },
  { text: 'Este paso no tiene pregunta.', math: 'x=5' },
  {
    text: 'Duplicamos.',
    ask: { prompt: '¿Cuánto es 5·2?', answer: { kind: 'choice', options: ['diez', 'doce'], correct: 0, fixedOrder: true } },
  },
];

beforeEach(() => {
  tts.available = true;
  tts.spoken.length = 0;
  tts.ends.length = 0;
});
afterEach(cleanup);

const stepItems = () => document.querySelectorAll('ol > li');

describe('SolutionSteps · read', () => {
  it('muestra todos los pasos numerados por omisión', () => {
    const done = vi.fn();
    render(<SolutionSteps steps={STEPS} mode="read" onComplete={done} />);
    expect(stepItems()).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /Siguiente paso/ })).toBeNull();
    expect(done).toHaveBeenCalledWith({ asked: 0, correctFirstTry: 0 });
  });

  it('con reveal progresivo avanza con «Siguiente paso»', () => {
    const done = vi.fn();
    render(<SolutionSteps steps={STEPS} mode="read" reveal="progressive" onComplete={done} />);
    expect(stepItems()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Siguiente paso/ }));
    expect(stepItems()).toHaveLength(2);
    expect(done).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Siguiente paso/ }));
    expect(stepItems()).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /Siguiente paso/ })).toBeNull();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('sin pasos muestra un estado vacío', () => {
    render(<SolutionSteps steps={[]} mode="read" />);
    expect(screen.getByText('Sin pasos')).toBeTruthy();
  });
});

describe('SolutionSteps · guided', () => {
  const pick = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));

  it('acierto al primer intento, paso sin pregunta y cuenta final', () => {
    const done = vi.fn();
    render(<SolutionSteps steps={ASK} mode="guided" onComplete={done} />);
    // Pregunta 1: aún no se ve el resultado del paso.
    expect(screen.getByText(/¿Cuánto es 2\+3\?/)).toBeTruthy();
    expect(screen.queryByText('Calculamos la suma.')).toBeNull();
    const check = screen.getByRole('button', { name: 'Comprobar' }) as HTMLButtonElement;
    expect(check.disabled).toBe(true);
    pick('cinco');
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.getByText('Calculamos la suma.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente paso' }));
    // Paso 2: sin pregunta, se muestra directo.
    expect(screen.getByText('Este paso no tiene pregunta.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente paso' }));
    // Paso 3: fallo, reintento, acierto en el segundo intento.
    pick('doce');
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    pick('diez');
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.getByText('Duplicamos.')).toBeTruthy();
    expect(done).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(done).toHaveBeenCalledWith({ asked: 2, correctFirstTry: 1 });
  });

  it('tras 2 intentos fallidos muestra la respuesta correcta y el paso', () => {
    const done = vi.fn();
    render(<SolutionSteps steps={ASK.slice(0, 1)} mode="guided" onComplete={done} />);
    pick('cuatro');
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.queryByText('Calculamos la suma.')).toBeNull();
    pick('seis');
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.getByText(/Respuesta correcta/)).toBeTruthy();
    expect(screen.getByText('Calculamos la suma.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(done).toHaveBeenCalledWith({ asked: 1, correctFirstTry: 0 });
  });
});

describe('SolutionSteps · narrated', () => {
  it('se comporta como lectura progresiva y narra cada paso resaltando el que suena', async () => {
    render(<SolutionSteps steps={STEPS} mode="narrated" />);
    expect(stepItems()).toHaveLength(1);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Escuchar' }));
    });
    expect(tts.spoken).toHaveLength(1);
    expect(tts.spoken[0]).toContain('sumamos');
    expect(stepItems()[0]!.getAttribute('aria-current')).toBe('step');
    await act(async () => {
      tts.ends[0]!();
    });
    expect(tts.spoken).toHaveLength(2);
    expect(stepItems()).toHaveLength(2);
    expect(stepItems()[1]!.getAttribute('aria-current')).toBe('step');
    expect(stepItems()[0]!.getAttribute('aria-current')).toBeNull();
    await act(async () => {
      tts.ends[1]!();
    });
    await act(async () => {
      tts.ends[2]!();
    });
    expect(stepItems()).toHaveLength(3);
    expect(document.querySelector('[aria-current="step"]')).toBeNull();
  });

  it('sin voz disponible no hay botón de escuchar y funciona como lectura', () => {
    tts.available = false;
    render(<SolutionSteps steps={STEPS} mode="narrated" />);
    expect(screen.queryByRole('button', { name: 'Escuchar' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Siguiente paso/ }));
    expect(stepItems()).toHaveLength(2);
  });
});
