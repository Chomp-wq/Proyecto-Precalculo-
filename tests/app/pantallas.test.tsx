// @vitest-environment happy-dom
/** Correcciones de la revisión 2.2: simulacro a medias, franja de avisos, reloj, examen y respaldo. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppRoutes } from '@/app/App';
import { ExamForm } from '@/app/exam/ExamForm';
import { MockSetup } from '@/app/exam/MockSetup';
import { MockScreen } from '@/app/exam/MockScreen';
import { SafetyBanner } from '@/app/safety/SafetyBanner';
import { mainAction } from '@/app/home/mainAction';
import type { Engine, EngineSnapshot, ExamView, MockView, SafetyView } from '@/core/engine';
import type { Problem, StudentAnswer } from '@/core/types';
import { UNIT_BY_ID, UNITS } from '@/curriculum/curriculum';
import { ToastProvider } from '@/ui';
import { Providers, onboard, realEngine } from './helpers';

const device = vi.hoisted(() => ({ failed: false }));
vi.mock('@/platform/deviceFiles', () => ({
  canUseFiles: () => true,
  copyText: async () => true,
  readClipboard: async () => null,
  openFile: async () => ({ text: null, failed: device.failed }),
  openText: async () => null,
  saveText: async () => 'saved',
  shareText: async () => true,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  device.failed = false;
  localStorage.clear();
});

async function ready(patch: (s: EngineSnapshot) => Partial<EngineSnapshot> = () => ({})): Promise<Engine> {
  const engine = await realEngine();
  onboard(engine);
  const get = engine.getSnapshot.bind(engine);
  let last: EngineSnapshot | null = null;
  let out: EngineSnapshot;
  vi.spyOn(engine, 'getSnapshot').mockImplementation(() => {
    const s = get();
    if (s !== last) {
      last = s;
      out = { ...s, needsPlacement: false, ...patch(s) };
    }
    return out;
  });
  return engine;
}
const safety = (p: Partial<SafetyView>) => (s: EngineSnapshot) => ({ safety: { ...s.safety, ...p } });
const app = (engine: Engine, at: string) =>
  render(
    <ToastProvider>
      <Providers engine={engine} at={at}>
        <AppRoutes />
      </Providers>
    </ToastProvider>,
  );

describe('simulacro a medias en Inicio', () => {
  it('es la acción principal, antes que todo lo demás', async () => {
    const engine = await ready(() => ({ mockInProgress: true }));
    expect(mainAction(engine.getSnapshot())).toMatchObject({ kind: 'mock', href: '/examen/simulacro' });
    app(engine, '/inicio');
    expect(await screen.findByRole('button', { name: 'Volver al simulacro' })).toBeTruthy();
  });
});

describe('franja de avisos en pantallas de ejercicio', () => {
  const banner = async (at: string) => {
    const engine = await ready(safety({ storageFailing: true, clockAheadDays: 9 }));
    return render(
      <ToastProvider>
        <Providers engine={engine} at={at}>
          <SafetyBanner />
        </Providers>
      </ToastProvider>,
    );
  };

  it('fuera de un ejercicio se ve completa', async () => {
    await banner('/inicio');
    expect(screen.getByRole('button', { name: 'Corregir la fecha' })).toBeTruthy();
  });

  it('en un ejercicio es una línea que se despliega', async () => {
    await banner('/practica/reales/x');
    expect(screen.queryByRole('button', { name: 'Corregir la fecha' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toMatch(/No se guarda tu avance y la fecha va adelantada/);
    fireEvent.click(screen.getByRole('button', { name: 'Ver' }));
    expect(screen.getByRole('button', { name: 'Corregir la fecha' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copiar respaldo' })).toBeTruthy();
  });

  it('con el teclado matemático abierto no ocupa lugar', async () => {
    const { container } = await banner('/practica/reales/x');
    const strip = () => container.querySelector('[data-safety-banner]')!;
    expect(strip().hasAttribute('data-hidden')).toBe(false);
    const dock = document.createElement('div');
    dock.setAttribute('data-kbd-dock', '');
    document.body.appendChild(dock);
    await waitFor(() => expect(strip().hasAttribute('data-hidden')).toBe(true));
    dock.remove();
    await waitFor(() => expect(strip().hasAttribute('data-hidden')).toBe(false));
  });
});

describe('se acaba el tiempo del simulacro', () => {
  const problem: Problem = { statement: 'Elige', answer: { kind: 'choice', options: ['uno', 'dos'], correct: 1 }, solution: [], variant: 'v' };

  const open = async (leftMs: number, saved: StudentAnswer | null = null) => {
    let left = leftMs;
    const answers: StudentAnswer[] = [];
    let stored = saved;
    const view = (): MockView => ({
      total: 5,
      current: 0,
      items: Array.from({ length: 5 }, (_, i) => ({ topicId: UNITS[0].topics[0].id, answered: i === 0 && stored !== null, locked: false })),
      locked: false,
      topicId: UNITS[0].topics[0].id,
      problem,
      answer: stored,
      leftMs: left,
      voided: 0,
      done: false,
      timeUp: false,
      summary: null,
    });
    const session = {
      getView: view,
      answer: (a: StudentAnswer) => (answers.push((stored = a)), { invalid: false, view: view() }),
      goTo: view,
      finish: view,
      reportFocusLost: () => {},
    };
    const engine = await ready(() => ({ mockInProgress: true }));
    vi.spyOn(engine, 'startMock').mockResolvedValue(session);
    vi.useFakeTimers();
    await act(async () => {
      render(
        <Providers engine={engine} at="/examen/simulacro">
          <MockScreen />
        </Providers>,
      );
    });
    const tick = async (ms: number) => {
      left = ms;
      await act(async () => {
        vi.advanceTimersByTime(500);
      });
    };
    return { answers, tick };
  };
  const pick = (name: string) => fireEvent.click(screen.getByRole('radio', { name: new RegExp(name) }));

  it('avisa a la vista y guarda lo escrito antes de que venza', async () => {
    const f = await open(600_000);
    pick('dos');
    expect(screen.queryByText(/Queda menos de 1 minuto/)).toBeNull();
    await f.tick(50_000);
    expect(screen.getByText(/Queda menos de 1 minuto/)).toBeTruthy();
    expect(f.answers).toEqual([]);
    await f.tick(1500);
    expect(f.answers).toEqual([1]);
  });

  it('no cambia una respuesta que ya estaba guardada', async () => {
    const f = await open(600_000, 1);
    pick('uno');
    await f.tick(1500);
    expect(f.answers).toEqual([]);
    expect(screen.getByText(/guarda tu cambio/)).toBeTruthy();
  });
});

describe('examen con unidades fuera de la meta', () => {
  const units = ['reales', 'limites'];
  const exam = { name: 'Parcial', day: 0, units } as ExamView;
  const precalculo = () => ({ goal: ['precalculo'] as EngineSnapshot['goal'] });

  it('al cambiar el examen se conservan', async () => {
    const engine = await ready(precalculo);
    const setExam = vi.spyOn(engine, 'setExam').mockImplementation(() => {});
    render(
      <Providers engine={engine}>
        <ExamForm initial={exam} onDone={() => {}} />
      </Providers>,
    );
    const box = screen.getByRole('checkbox', { name: UNIT_BY_ID.get('limites')!.title }) as HTMLInputElement;
    expect(box.checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'En 1 semana' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(setExam.mock.calls[0]![0]!.units.sort()).toEqual([...units].sort());
  });

  it('el simulacro del examen también las incluye', async () => {
    const engine = await ready(precalculo);
    render(
      <Providers engine={engine}>
        <MockSetup initialUnits={units} onCancel={() => {}} />
      </Providers>,
    );
    expect((screen.getByRole('checkbox', { name: UNIT_BY_ID.get('limites')!.title }) as HTMLInputElement).checked).toBe(true);
  });
});

describe('respaldo', () => {
  it('dice que no se pudo leer el archivo; cancelar no dice nada', async () => {
    app(await ready(), '/ajustes');
    const open = await screen.findByRole('button', { name: 'Abrir archivo' });
    await act(async () => void fireEvent.click(open));
    expect(screen.queryByText(/No pudimos leer ese archivo/)).toBeNull();
    device.failed = true;
    fireEvent.click(open);
    expect(await screen.findByText(/No pudimos leer ese archivo/)).toBeTruthy();
  });

  it('la fecha del último respaldo no termina en doble punto', async () => {
    app(await ready(safety({ lastBackupAt: new Date(2026, 11, 22, 17, 56).getTime() })), '/ajustes');
    const line = (await screen.findByText(/Último respaldo/)).textContent!;
    expect(line).toMatch(/[^.]\.$/);
  });

  it('un examen lejano no calla el aviso de respaldo; uno cercano sí', async () => {
    const exam = (daysLeft: number) => (s: EngineSnapshot) => ({
      exam: { name: 'Final', day: 0, units: ['reales'], date: '2027-12-01', daysLeft, topics: [], ready: 0, pending: [], extra: 0, perDay: 0, reviewDays: 0, status: 'on-track', today: { done: 0, target: 0 }, byUnit: [], readiness: 0 } as ExamView,
      ...safety({ backupDue: true })(s),
    });
    app(await ready(exam(200)), '/inicio');
    expect(await screen.findByText('Guarda un respaldo')).toBeTruthy();
    cleanup();
    app(await ready(exam(3)), '/inicio');
    await screen.findByText('Hoy toca');
    expect(screen.queryByText('Guarda un respaldo')).toBeNull();
  });
});
