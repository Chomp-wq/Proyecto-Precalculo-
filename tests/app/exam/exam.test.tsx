// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { ExamCard } from '@/app/exam/ExamCard';
import { ExamScreen } from '@/app/exam/ExamScreen';
import { dayToIso, isoToDay, localDay } from '@/app/exam/examText';
import { MockScreen, TAP_LOCK_MS } from '@/app/exam/MockScreen';
import type { Engine, EngineSnapshot, ExamView, MockOptions, MockSession, MockView } from '@/core/engine';
import type { Problem, StudentAnswer } from '@/core/types';
import { TOPICS, UNITS } from '@/curriculum/curriculum';
import { onboard, Providers, realEngine } from '../helpers';

/* ------------------------------ motor falso ------------------------------ */

const UNIT = UNITS[0];
const TOPIC = UNIT.topics[0];

const problem = (n: number): Problem => ({
  statement: `Pregunta número ${n}`,
  answer: { kind: 'choice', options: ['uno', 'dos', 'tres'], correct: 0 },
  solution: [],
  variant: `v${n}`,
});

function examView(over: Partial<ExamView> = {}): ExamView {
  return {
    name: 'Parcial 1',
    day: localDay(Date.now()) + 6,
    units: [UNIT.id],
    date: dayToIso(localDay(Date.now()) + 6),
    daysLeft: 6,
    topics: UNIT.topics.map((t) => t.id),
    ready: 2,
    pending: [TOPIC.id],
    extra: 0,
    perDay: 3,
    reviewDays: 1,
    status: 'on-track',
    today: { done: 1, target: 3 },
    byUnit: [{ unit: UNIT.id, ready: 2, total: UNIT.topics.length, recall: 0.8 }],
    readiness: 0.3,
    ...over,
  };
}

class FakeMock implements MockSession {
  current = 0;
  answers: (StudentAnswer | null)[];
  done = false;
  timeUp = false;
  voided = 0;
  leftMs: number | null;
  constructor(total = 3, leftMs: number | null = 600_000) {
    this.answers = Array.from({ length: total }, () => null);
    this.leftMs = leftMs;
  }
  closed = new Set<number>();
  private problems = new Map<string, Problem>();
  getView(): MockView {
    const total = this.answers.length;
    const key = `${this.current}-${this.voided}`;
    if (!this.problems.has(key)) this.problems.set(key, problem(this.current + 1 + this.voided * 10));
    return {
      total,
      current: this.current,
      items: this.answers.map((a, i) => ({ topicId: TOPIC.id, answered: a !== null, locked: this.closed.has(i) })),
      locked: !this.done && this.closed.has(this.current),
      topicId: TOPIC.id,
      problem: this.done ? null : this.problems.get(key)!,
      answer: this.answers[this.current],
      leftMs: this.leftMs,
      voided: this.voided,
      done: this.done,
      timeUp: this.timeUp,
      summary: this.done
        ? {
            at: 1,
            units: [UNIT.id],
            total,
            correct: 1,
            minutes: 4,
            limit: 10,
            byUnit: [{ unit: UNIT.id, correct: 1, total }],
            questions: [{ topicId: TOPIC.id, problem: problem(1), result: 'wrong', answer: 1 }],
          }
        : null,
    };
  }
  answer(a: StudentAnswer) {
    this.answers[this.current] = a;
    const next = this.answers.findIndex((x) => x === null);
    if (next >= 0) this.current = next;
    return { invalid: false, view: this.getView() };
  }
  goTo(i: number) {
    this.current = i;
    return this.getView();
  }
  finish() {
    this.done = true;
    return this.getView();
  }
  reportFocusLost() {
    this.voided++;
    this.answers.forEach((a, i) => a !== null && this.closed.add(i));
  }
}

interface Fake {
  engine: Engine;
  set: (over: Partial<EngineSnapshot>) => void;
  setExam: ReturnType<typeof vi.fn>;
  startMock: ReturnType<typeof vi.fn>;
}

function fake(over: Partial<EngineSnapshot> = {}, mock = new FakeMock()): Fake {
  let snap = {
    version: 1,
    goal: ['precalculo'],
    available: Object.fromEntries(TOPICS.map((t) => [t.id, true])),
    exam: null,
    mockInProgress: false,
    mocks: [],
    recommended: [TOPIC.id],
    mistakes: { count: 1, items: [] },
    ...over,
  } as unknown as EngineSnapshot;
  const listeners = new Set<() => void>();
  const set = (o: Partial<EngineSnapshot>) => {
    snap = { ...snap, ...o, version: snap.version + 1 };
    listeners.forEach((l) => l());
  };
  const settings: Record<string, unknown> = {};
  const setExam = vi.fn();
  const startMock = vi.fn(async (_o: MockOptions) => {
    if (!mock.done) set({ mockInProgress: true });
    return mock;
  });
  const engine = {
    getSnapshot: () => snap,
    subscribe: (l: () => void) => (listeners.add(l), () => void listeners.delete(l)),
    getSetting: (k: string) => settings[k],
    setSetting: (k: string, v: unknown) => void (settings[k] = v),
    setExam,
    startMock,
    reportFocusLost: () => mock.reportFocusLost(),
    reportMultiWindow: () => {},
    reportAppHidden: () => {},
    flush: async () => {},
    tick: () => {},
  } as unknown as Engine;
  return { engine, set, setExam, startMock };
}

const app = (engine: Engine, at = '/examen') =>
  render(
    <Providers engine={engine} at={at}>
      <Routes>
        <Route path="/examen" element={<ExamScreen />} />
        <Route path="/examen/simulacro" element={<MockScreen />} />
        <Route path="*" element={<p>otra pantalla</p>} />
      </Routes>
    </Providers>,
  );

const button = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement;

/* --------------------------------- pruebas -------------------------------- */

let clock = 0;
beforeEach(() => {
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
});

/** Toque después del margen contra el doble toque. */
const tap = async (el: Element) => {
  clock += TAP_LOCK_MS + 1;
  await act(async () => {
    fireEvent.click(el);
  });
};

describe('fechas', () => {
  it('convierte entre día local y AAAA-MM-DD sin aceptar fechas imposibles', () => {
    const day = localDay(new Date(2027, 0, 5, 23, 30).getTime());
    expect(dayToIso(day)).toBe('2027-01-05');
    expect(isoToDay('2027-01-05')).toBe(day);
    expect(isoToDay('2027-02-31')).toBeNull();
    expect(isoToDay('')).toBeNull();
  });
});

describe('ExamScreen', () => {
  it('sin examen: el formulario pide fecha y unidades y guarda el examen', () => {
    const f = fake();
    app(f.engine);
    expect(button('Preparar examen').disabled).toBe(true);
    fireEvent.click(button('Parcial 1'));
    fireEvent.click(button('En 2 semanas'));
    expect(button('Preparar examen').disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: UNIT.title }));
    fireEvent.click(button('Preparar examen'));
    expect(f.setExam).toHaveBeenCalledWith({ name: 'Parcial 1', day: localDay(Date.now()) + 14, units: [UNIT.id] });
  });

  it('«Elegir todas» marca solo las unidades con temas disponibles de la meta', () => {
    const available = Object.fromEntries(TOPICS.map((t) => [t.id, t.unit === UNIT.id]));
    const f = fake({ available });
    app(f.engine);
    fireEvent.click(button('En 1 semana'));
    fireEvent.click(button('Elegir todas'));
    fireEvent.click(button('Preparar examen'));
    expect(f.setExam.mock.calls[0][0].units).toEqual([UNIT.id]);
  });

  it('con examen: cuenta regresiva, avance de hoy, siguiente tema y quitar con confirmación', () => {
    const f = fake({ exam: examView() });
    app(f.engine);
    expect(screen.getByText('Faltan 6 días')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Hoy: 3 temas' })).toBeTruthy();
    expect(screen.getByText('1 de 3')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Preparación: 30 por ciento' })).toBeTruthy();
    expect(button(`Estudiar: ${TOPIC.title}`)).toBeTruthy();
    fireEvent.click(button('Quitar'));
    expect(f.setExam).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Quitar' })[1]);
    expect(f.setExam).toHaveBeenCalledWith(null);
  });

  it('si no alcanza, lo dice y ofrece ajustar las unidades', () => {
    app(fake({ exam: examView({ status: 'late', perDay: 9 }) }).engine);
    expect(screen.getByText(/harían falta 9 temas nuevos al día/)).toBeTruthy();
    fireEvent.click(button('Ajustar unidades'));
    expect(button('Guardar cambios').disabled).toBe(false);
  });

  it('el examen que ya pasó solo pregunta y permite quitarlo', () => {
    const f = fake({ exam: examView({ status: 'past', daysLeft: -1 }) });
    app(f.engine);
    expect(screen.getByRole('heading', { name: '¿Cómo te fue en «Parcial 1»?' })).toBeTruthy();
    fireEvent.click(button('Quitar este examen'));
    expect(f.setExam).toHaveBeenCalledWith(null);
  });

  it('arma un simulacro sin tener examen', async () => {
    const f = fake();
    app(f.engine);
    fireEvent.click(button('Hacer un simulacro'));
    fireEvent.click(screen.getByRole('radio', { name: '5' }));
    fireEvent.click(screen.getByRole('radio', { name: '2 min' }));
    fireEvent.click(screen.getByRole('checkbox', { name: UNIT.title }));
    await act(async () => {
      fireEvent.click(button('Empezar simulacro'));
    });
    expect(f.startMock.mock.calls[0][0]).toEqual({ units: [UNIT.id], count: 5, minutes: 10, includeNew: false });
    expect(await screen.findByText('Pregunta número 1')).toBeTruthy();
  });

  it('el error del motor al empezar se muestra en el formulario', async () => {
    const f = fake({ exam: examView() });
    f.startMock.mockRejectedValueOnce(new Error('Todavía no hay temas suficientes.'));
    app(f.engine);
    fireEvent.click(button('Hacer un simulacro'));
    await act(async () => {
      fireEvent.click(button('Empezar simulacro'));
    });
    expect(screen.getByRole('alert').textContent).toBe('Todavía no hay temas suficientes.');
  });

  it('con un simulacro a medias ofrece volver, no empezar otro', () => {
    app(fake({ exam: examView(), mockInProgress: true }).engine);
    expect(button('Volver al simulacro')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hacer un simulacro' })).toBeNull();
  });
});

describe('ExamCard', () => {
  it('no dibuja nada sin examen y resume el día con uno', () => {
    const f = fake();
    const { container } = render(
      <Providers engine={f.engine}>
        <ExamCard />
      </Providers>,
    );
    expect(container.innerHTML).toBe('');
    act(() => f.set({ exam: examView() }));
    const card = button(/Parcial 1/);
    expect(card.textContent).toContain('Faltan 6 días');
    expect(card.textContent).toContain('Hoy: 1 de 3 temas');
    expect(card.textContent).toContain('Vas a buen ritmo');
  });
});

describe('MockScreen', () => {
  const open = async (mock = new FakeMock()) => {
    const f = fake({ mockInProgress: true }, mock);
    await act(async () => {
      app(f.engine, '/examen/simulacro');
    });
    return f;
  };
  const pick = (label: string) => tap(screen.getByRole('radio', { name: new RegExp(label) }));

  it('sin simulacro a medias regresa a /examen', () => {
    const f = fake();
    app(f.engine, '/examen/simulacro');
    expect(screen.getByRole('button', { name: 'Preparar examen' })).toBeTruthy();
    expect(f.startMock).not.toHaveBeenCalled();
  });

  it('guarda y sigue, permite volver y la tira dice qué está pendiente', async () => {
    const mock = new FakeMock();
    await open(mock);
    expect(button('Guardar y seguir').disabled).toBe(true);
    await pick('dos');
    await tap(button('Guardar y seguir'));
    expect(screen.getByText('Pregunta número 2')).toBeTruthy();
    expect(button('Pregunta 1, contestada')).toBeTruthy();
    expect(button('Pregunta 2, pendiente')).toBeTruthy();
    await tap(button('Pregunta 1, contestada'));
    expect(screen.getByText('Pregunta número 1')).toBeTruthy();
    expect(screen.getByText(/Respuesta guardada/)).toBeTruthy();
  });

  it('cambiar de pregunta desde la tira guarda lo que estaba escrito', async () => {
    const mock = new FakeMock();
    await open(mock);
    await pick('tres');
    await tap(button('Pregunta 3, pendiente'));
    expect(mock.answers[0]).not.toBeNull();
    expect(screen.getByText('Pregunta número 3')).toBeTruthy();
  });

  it('ignora los toques justo después de cambiar de pregunta', async () => {
    const mock = new FakeMock();
    await open(mock);
    await pick('dos');
    await tap(button('Guardar y seguir'));
    clock += TAP_LOCK_MS - 100;
    fireEvent.click(screen.getByRole('radio', { name: /uno/ }));
    fireEvent.click(button('Terminar'));
    fireEvent.click(button('Pregunta 3, pendiente'));
    expect(button('Guardar y seguir').disabled).toBe(true);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByText('Pregunta número 2')).toBeTruthy();
  });

  it('«Terminar» dice cuántas faltan y muestra resultados', async () => {
    await open();
    await pick('uno');
    await tap(button('Terminar'));
    expect(screen.getByRole('alertdialog').textContent).toContain('Te faltan 2 preguntas');
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Terminar' })[1]);
    });
    expect(screen.getByRole('heading', { name: 'Simulacro terminado' })).toBeTruthy();
    expect(screen.getByText('1 de 3', { selector: 'p' })).toBeTruthy();
    expect(button('Corrige tus errores')).toBeTruthy();
    expect(button(TOPIC.title)).toBeTruthy();
  });

  it('al acabarse el tiempo termina solo y avisa a los 5 y 1 minutos', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const mock = new FakeMock(3, 420_000);
    await open(mock);
    const clockOf = () => screen.getByRole('timer').textContent;
    const said = () => screen.getAllByRole('status').map((e) => e.textContent).join('');
    expect(clockOf()).toBe('7:00');
    expect(said()).not.toMatch(/Queda/);
    mock.leftMs = 299_000;
    act(() => void vi.advanceTimersByTime(500));
    expect(said()).toContain('Quedan 5 minutos.');
    mock.leftMs = 59_000;
    act(() => void vi.advanceTimersByTime(500));
    expect(said()).toContain('Queda 1 minuto');
    mock.done = true;
    mock.timeUp = true;
    act(() => void vi.advanceTimersByTime(500));
    expect(screen.getByRole('heading', { name: 'Se acabó el tiempo' })).toBeTruthy();
  });

  const hide = () => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
  };

  it('salir de la app cambia la pregunta y lo avisa', async () => {
    const mock = new FakeMock();
    await open(mock);
    hide();
    expect(screen.getByText(/lo que viste sin contestar sale con otros números/)).toBeTruthy();
    expect(screen.getByText('Pregunta número 11')).toBeTruthy();
    expect(button('Guardar y seguir').disabled).toBe(true);
  });

  it.each([600_000, null])('con o sin reloj (%s), lo escrito completo se guarda y queda cerrado al salir', async (left) => {
    const mock = new FakeMock(3, left);
    await open(mock);
    await pick('dos');
    hide();
    expect(mock.answers[0]).not.toBeNull();
    expect(mock.current).toBe(0);
    // Va antes que el enunciado: con preguntas largas, debajo quedaría fuera de la vista.
    const note = screen.getByText(/Esta respuesta se cerró porque saliste de la app/);
    expect(note.compareDocumentPosition(screen.getByText('Pregunta número 11')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect((screen.getByRole('radio', { name: /dos/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Guardar y seguir' })).toBeNull();
    expect(button('Pregunta 1, cerrada')).toBeTruthy();
    await tap(button('Siguiente pregunta'));
    expect(screen.getByText('Pregunta número 12')).toBeTruthy();
  });

  it('con todas cerradas solo ofrece terminar', async () => {
    const mock = new FakeMock(1, null);
    await open(mock);
    await pick('dos');
    hide();
    expect(screen.getByText(/ya puedes terminar/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Siguiente pregunta' })).toBeNull();
    await tap(button('Terminar'));
    expect(screen.getByRole('alertdialog').textContent).toContain('Contestaste todas');
  });

  it('salir por decisión propia confirma y avisa que el reloj sigue', async () => {
    await open();
    await tap(button('Atrás'));
    expect(screen.getByRole('alertdialog').textContent).toContain('el reloj sigue corriendo');
    await tap(button('Salir'));
    expect(button('Volver al simulacro')).toBeTruthy();
  });
});

describe('con el motor real', () => {
  it('prepara un examen, hace un simulacro, lo retoma y muestra los resultados', async () => {
    const engine = await realEngine();
    onboard(engine);
    engine.skipPlacement();
    const view = app(engine);
    fireEvent.click(button('En 2 semanas'));
    fireEvent.click(screen.getByRole('checkbox', { name: UNIT.title }));
    fireEvent.click(button('Preparar examen'));
    expect(screen.getByText('Faltan 14 días')).toBeTruthy();

    fireEvent.click(button('Hacer un simulacro'));
    fireEvent.click(screen.getByRole('radio', { name: '5' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Incluir temas/ }));
    await act(async () => {
      fireEvent.click(button('Empezar simulacro'));
    });
    await screen.findByText('Pregunta 1 de 5', {}, { timeout: 15_000 });
    expect(screen.getByRole('timer').textContent).toMatch(/^1[45]:\d\d$/);

    // Cerrar la pantalla y volver: se retoma el mismo.
    view.unmount();
    app(engine);
    await act(async () => {
      fireEvent.click(button('Volver al simulacro'));
    });
    await screen.findByText('Pregunta 1 de 5', {}, { timeout: 15_000 });
    await tap(button('Terminar'));
    expect(screen.getByRole('alertdialog').textContent).toContain('Te faltan 5 preguntas');
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Terminar' })[1]);
    });
    expect(screen.getByRole('heading', { name: 'Simulacro terminado' })).toBeTruthy();
    expect(screen.getByText('0 de 5', { selector: 'p' })).toBeTruthy();
    expect(engine.getSnapshot().mocks).toHaveLength(1);
  }, 60_000);
});
