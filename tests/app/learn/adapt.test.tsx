// @vitest-environment happy-dom
/** Adaptación en lección y práctica, con planes y sesiones simuladas sobre el motor real. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LessonScreen } from '@/app/lesson/LessonScreen';
import { resetTrackers } from '@/app/lesson/usage';
import { PracticeRoute } from '@/app/practice/PracticeScreen';
import type { Engine, LessonPlan, SubmitResult, TopicSession, TopicSessionView } from '@/core/engine';
import { canonicalAnswer } from '@/core/math';
import type { TopicContent } from '@/core/types';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Shell, currentProblem, fillAnswer, firstReady, fractionGen, learnRig, mockPerf, wrongFor } from './helpers';

let TOPIC = '';
let PREV = '';
beforeAll(async () => {
  const { engine } = await learnRig();
  TOPIC = firstReady(engine);
  PREV = firstReady(engine, [TOPIC]);
});
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', undefined);
  resetTrackers();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>)['__dominio'];
});

/** Sin `ask`: el modo guiado solo pide avanzar por los pasos. */
const plainGen: TopicContent['generate'] = (rng, o) => {
  const p = fractionGen(rng, o);
  return { ...p, solution: p.solution.map(({ ask: _ask, ...step }) => step) };
};

function withPlan(engine: Engine, patch: (p: LessonPlan) => Partial<LessonPlan>): Engine {
  const e = Object.create(engine) as Engine;
  e.planLesson = (id) => {
    const p = engine.planLesson(id);
    return { ...p, ...patch(p) };
  };
  return e;
}

const renderLesson = (engine: Engine) =>
  render(
    <Shell engine={engine} at={`/tema/${TOPIC}`} path="/tema/:unitId/:slug">
      <LessonScreen />
    </Shell>,
  );
const renderPractice = (engine: Engine) =>
  render(
    <Shell engine={engine} at={`/practica/${TOPIC}`} path="/practica/:unitId/:slug">
      <PracticeRoute />
    </Shell>,
  );

const click = async (name: string | RegExp) => {
  await act(async () => {
    fireEvent.click(await screen.findByRole('button', { name }));
  });
};
async function answer(right: boolean) {
  await screen.findByLabelText('Ejercicio');
  await waitFor(() => void currentProblem());
  const p = currentProblem();
  await act(async () => fillAnswer(right ? canonicalAnswer(p.answer) : wrongFor(p)));
  const perf = mockPerf(); // sin prisa: no pide verificar el proceso
  const btn = await screen.findByRole('button', { name: 'Comprobar' });
  perf.advance(150_000);
  await act(async () => void fireEvent.click(btn));
  perf.restore();
}

describe('lección adaptada', () => {
  it('repaso previo: motivo amable y lo esencial solo al abrir', async () => {
    const rig = await learnRig();
    renderLesson(withPlan(rig.engine, () => ({ refresh: [{ topicId: PREV, reason: 'mistakes' }] })));
    const card = await screen.findByRole('region', { name: 'Antes de empezar, recuerda' });
    const title = TOPIC_BY_ID.get(PREV)!.title;
    expect(within(card).getByText(title)).toBeTruthy();
    expect(within(card).getByText('Aquí tuviste algún tropiezo.')).toBeTruthy();
    expect(within(card).queryByText('Idea clave')).toBeNull();
    await click(`Lo esencial de «${title}»`);
    await waitFor(() => expect(within(card).getByText('Idea clave')).toBeTruthy());
  });

  it('formato por área y bloque explorado abierto', async () => {
    const rig = await learnRig();
    renderLesson(
      withPlan(rig.engine, (p) => ({
        pacing: 'global',
        reveal: 'overview',
        primary: 'visual',
        area: 'algebra',
        areaBased: true,
        explore: 'auditory',
        stages: [...p.stages.filter((s) => s.kind !== 'block'), { kind: 'block', modality: 'auditory', open: true, explore: true }],
      })),
    );
    expect(await screen.findByText('En Álgebra te ayuda más el formato visual, por eso va primero.')).toBeTruthy();
    const block = document.querySelector('[data-section="block:auditory"]') as HTMLElement;
    expect(block.getAttribute('data-open')).toBe('true');
    expect(within(block).getByText('Probemos distinto')).toBeTruthy();
    expect(within(block).getByText(/Es una prueba: así vemos/)).toBeTruthy();
  });

  it('por pasos: al practicar reporta cuántos se vieron, una sola vez', async () => {
    const rig = await learnRig();
    const engine = withPlan(rig.engine, () => ({ reveal: 'steps' }));
    const usage = vi.fn();
    engine.reportLessonUsage = usage;
    const steps = () => usage.mock.calls.filter((c) => c[1].steps);
    const first = renderLesson(engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    await click('Continuar');
    await click('Ir a practicar');
    expect(steps()).toHaveLength(1);
    expect(steps()[0]![1].steps).toMatchObject({ seen: 2 });
    expect(steps()[0]![1].steps.total).toBeGreaterThan(2);
    first.unmount();
    renderLesson(engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    await click('Ir a practicar');
    expect(steps()).toHaveLength(1);
  });
});

/** Sesión real con lo adaptativo simulado. */
function doubled(engine: Engine, extra: { canGuide?: boolean; result?: Partial<SubmitResult> }) {
  const e = Object.create(engine) as Engine;
  const finished = vi.fn();
  e.startTopic = async (id, o) => {
    const real = await engine.startTopic(id, o);
    const s = Object.create(real) as TopicSession;
    let guided = false;
    let guidedNext = false;
    s.getView = (): TopicSessionView => {
      const v = real.getView.call(s);
      return { ...v, phase: guided ? 'guided' : v.phase, canGuide: extra.canGuide ?? false };
    };
    s.submit = (a, opts) => {
      const r = { ...real.submit.call(s, a, opts), ...extra.result };
      guidedNext = !!r.guidedNext;
      return r;
    };
    s.next = () => {
      real.next.call(s);
      guided = guidedNext;
      guidedNext = false;
      return s.getView();
    };
    s.startGuided = () => {
      guided = true;
      return s.getView();
    };
    s.finishGuided = () => {
      finished();
      guided = false;
      return real.next.call(s) && s.getView();
    };
    return s;
  };
  return { engine: e, finished };
}

async function walkGuided() {
  expect(await screen.findByRole('heading', { name: 'Este lo hacemos juntos' })).toBeTruthy();
  expect(screen.getByText('No suma ni resta: es para tomar impulso.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Ahora te toca' })).toBeNull();
  for (let i = 0; i < 6 && !screen.queryByRole('button', { name: 'Ahora te toca' }); i++) await click(/^(Siguiente paso|Terminar)$/);
}

describe('práctica adaptada', () => {
  it('aviso de hábito: descartable y no vuelve en la sesión', async () => {
    const rig = await learnRig({ generate: fractionGen });
    const watchFor = { kind: 'sign' as const, label: 'Pierdes el signo', tip: 'Revisa el signo al final.', count: 4, topics: 2, trend: 'steady' as const };
    renderPractice(withPlan(rig.engine, () => ({ watchFor })));
    const note = await screen.findByRole('complementary', { name: 'Ojo con esto' });
    expect(within(note).getByText('Revisa el signo al final.')).toBeTruthy();
    expect(screen.getByLabelText('Ejercicio')).toBeTruthy();
    await click('Entendido');
    expect(screen.queryByText('Ojo con esto')).toBeNull();
    await answer(true);
    await click('Siguiente');
    expect(screen.queryByText('Ojo con esto')).toBeNull();
  });

  it('descuido y guiado automático: «Vamos paso a paso» y «Ahora te toca»', async () => {
    const rig = await learnRig({ generate: plainGen });
    const d = doubled(rig.engine, { result: { slip: true, guidedNext: true } });
    renderPractice(d.engine);
    await answer(false);
    expect(await screen.findByText('Fue un descuido: conservas parte de tu avance.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Intentar otro' })).toBeNull();
    await click('Vamos paso a paso');
    await walkGuided();
    await click('Ahora te toca');
    expect(d.finished).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Comprobar' })).toBeTruthy();
  });

  it('guiado a petición: se puede salir sin confirmación', async () => {
    const rig = await learnRig({ generate: plainGen });
    renderPractice(doubled(rig.engine, { canGuide: true }).engine);
    await answer(false);
    await click('Hacer uno paso a paso');
    await screen.findByRole('heading', { name: 'Este lo hacemos juntos' });
    await click('Atrás');
    expect(screen.queryByText('¿Salir de la práctica?')).toBeNull();
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/inicio'));
  });

  it('tema aprendido: «¿Cómo se te hizo?» se puede cambiar', async () => {
    const rig = await learnRig({ generate: fractionGen });
    const { engine } = doubled(rig.engine, { result: { learned: true } });
    const rate = vi.fn();
    engine.rateTopic = rate;
    renderPractice(engine);
    await answer(true);
    await click('Difícil');
    expect(screen.getByText('Lo repasaremos mañana.')).toBeTruthy();
    await click('Fácil');
    expect(screen.getByText('Lo repasaremos un poco después.')).toBeTruthy();
    expect(rate.mock.calls).toEqual([[TOPIC, 'hard'], [TOPIC, 'easy']]);
  });
});
