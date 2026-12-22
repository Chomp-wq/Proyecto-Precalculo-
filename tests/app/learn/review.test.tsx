// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { VOIDED_MESSAGE } from '@/app/integrity';
import { resetTrackers } from '@/app/lesson/usage';
import { tapGuard } from '@/app/problem';
import { ReviewRoute } from '@/app/review/ReviewRoute';
import { describeWhen } from '@/app/review/nextDue';
import { canonicalAnswer } from '@/core/math';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Shell, currentProblem, fillAnswer, firstReady, fractionGen, learn, learnRig, mockPerf, wrongFor, type Rig } from './helpers';

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', undefined);
  resetTrackers();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  tapGuard.ms = 0;
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  delete (window as unknown as Record<string, unknown>)['__dominio'];
});

const renderReview = (rig: Rig) =>
  render(
    <Shell engine={rig.engine} at="/repaso" path="/repaso">
      <ReviewRoute />
    </Shell>,
  );

const click = async (name: string | RegExp) => {
  await act(async () => {
    fireEvent.click(await screen.findByRole('button', { name }));
  });
};
const progress = async (text: string) => {
  const el = await screen.findByText(text);
  await waitFor(() => void currentProblem());
  return el;
};
const right = () => canonicalAnswer(currentProblem().answer);
const DAY = 86_400_000;

type Ans = Parameters<typeof fillAnswer>[0];
async function answer(perf: ReturnType<typeof mockPerf>, a: Ans | (() => Ans), elapsed = 150_000) {
  await waitFor(() => void currentProblem());
  const value = typeof a === 'function' ? a() : a;
  await act(async () => void fillAnswer(value));
  const btn = (await screen.findByRole('button', { name: 'Comprobar' })) as HTMLButtonElement;
  await waitFor(() => expect(btn.disabled).toBe(false));
  perf.advance(elapsed);
  await act(async () => void fireEvent.click(btn));
}

/** Aprende `n` temas (en cadena) y deja vencidos sus repasos. */
async function learnAndExpire(rig: Rig, n: number): Promise<string[]> {
  const ids: string[] = [];
  const skipped: string[] = [];
  while (ids.length < n) {
    const id = firstReady(rig.engine, [...ids, ...skipped]);
    try {
      await learn(rig, id);
      ids.push(id);
    } catch {
      skipped.push(id); // contenido que otro equipo está terminando: se salta
    }
  }
  return ids;
}

describe('repaso sin vencidos', () => {
  it('sin temas aprendidos: explica el repaso espaciado y qué pasa tras el primer tema', async () => {
    const rig = await learnRig({ generate: fractionGen });
    renderReview(rig);
    expect(await screen.findByText('Hoy no tienes repasos')).toBeTruthy();
    expect(screen.getByText(/Cuando aprendas tu primer tema/)).toBeTruthy();
    expect(screen.getByText('¿Cómo funciona el repaso espaciado?')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Empezar repaso' })).toBeNull();
  });

  it('con un tema recién aprendido: dice cuándo toca el siguiente repaso', async () => {
    const rig = await learnRig({ generate: fractionGen });
    await learn(rig, firstReady(rig.engine));
    expect(rig.engine.getSnapshot().dueReviews).toEqual([]);
    renderReview(rig);
    expect(await screen.findByText('Hoy no tienes repasos')).toBeTruthy();
    expect(screen.getByText('Tu próximo repaso será en 3 días.')).toBeTruthy();
  });

  it('describeWhen: menos de una hora, hoy, mañana y en N días', () => {
    const base = new Date(2026, 5, 10, 9, 0, 0).getTime();
    expect(describeWhen(base + 20 * 60_000, base)).toBe('en menos de una hora');
    expect(describeWhen(base + 5 * 3_600_000, base)).toBe('hoy más tarde');
    expect(describeWhen(base + DAY, base)).toBe('mañana');
    expect(describeWhen(base + 3 * DAY, base)).toBe('en 3 días');
  });
});

describe('repaso con vencidos', () => {
  it('un ejercicio por tema con retroalimentación, avance «n de m» y resumen final', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    const ids = await learnAndExpire(rig, 3);
    rig.clock.advance(4 * DAY);
    rig.engine.tick();
    expect(rig.engine.getSnapshot().dueReviews.length).toBe(3);
    renderReview(rig);
    expect(await screen.findByText('Tienes 3 repasos listos')).toBeTruthy();
    for (const id of ids) expect(screen.getByText(TOPIC_BY_ID.get(id)!.title)).toBeTruthy();
    await click('Empezar repaso');
    // 1.º: correcto.
    expect(await progress('1 de 3')).toBeTruthy();
    await answer(perf, right);
    expect((await screen.findByText('¡Correcto!')).closest('[data-verdict]')!.getAttribute('data-verdict')).toBe('correct');
    await click('Siguiente');
    // 2.º: incorrecto, con solución.
    expect(await progress('2 de 3')).toBeTruthy();
    await answer(perf, () => wrongFor(currentProblem()));
    expect(await screen.findByText('No es correcto')).toBeTruthy();
    expect(screen.getByText('Así se resuelve')).toBeTruthy();
    expect(screen.getByText('Respuesta correcta:')).toBeTruthy();
    await click('Siguiente');
    // 3.º: correcto y resumen.
    expect(await progress('3 de 3')).toBeTruthy();
    await answer(perf, right);
    await screen.findByText('¡Correcto!');
    await click('Ver resultado');
    expect(await screen.findByText('Repaso terminado')).toBeTruthy();
    expect(screen.getByText('Repasaste 3 temas.')).toBeTruthy();
    expect(screen.getByText('temas afianzados').previousElementSibling!.textContent).toBe('2');
    expect(screen.getByText('tema por reforzar').previousElementSibling!.textContent).toBe('1');
    expect(ids.reduce((n, id) => n + rig.engine.getTopic(id).lapses, 0)).toBe(1); // el fallado se reprograma corto
    perf.restore();
  });

  it('dos fallos seguidos devuelven el tema a aprendizaje, con enlace en el resumen', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    const [id] = await learnAndExpire(rig, 1);
    for (let round = 0; round < 2; round++) {
      rig.clock.advance(rig.engine.getTopic(id!).due! - rig.clock.wall + 1000);
      rig.engine.tick();
      const { unmount } = renderReview(rig);
      await click('Empezar repaso');
      await progress('1 de 1');
      await act(async () => void fillAnswer(wrongFor(currentProblem())));
      const btn = (await screen.findByRole('button', { name: 'Comprobar' })) as HTMLButtonElement;
      await waitFor(() => expect(btn.disabled).toBe(false));
      perf.advance(100_000);
      await act(async () => void fireEvent.click(btn));
      await screen.findByText('No es correcto');
      await click('Ver resultado');
      await screen.findByText('Repaso terminado');
      if (round === 1) {
        expect(screen.getByText('Vuelven a aprendizaje')).toBeTruthy();
        const link = screen.getByRole('link', { name: TOPIC_BY_ID.get(id!)!.title });
        expect(link.getAttribute('href')).toBe(`/tema/${id}`);
      }
      unmount();
    }
    expect(rig.engine.getSnapshot().status[id!]).toBe('review');
    perf.restore();
  });

  it('«Ver solución» cuenta como no recordado y pide confirmación', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    await learnAndExpire(rig, 1);
    rig.clock.advance(4 * DAY);
    rig.engine.tick();
    renderReview(rig);
    await click('Empezar repaso');
    await progress('1 de 1');
    await click('Ver solución');
    expect(await screen.findByText(/volverá a salir pronto|contará como no recordado/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Ver solución' }).at(-1)!);
    });
    expect(await screen.findByText(/Aquí tienes la solución/)).toBeTruthy();
    await click('Ver resultado');
    expect(await screen.findByText('tema por reforzar')).toBeTruthy();
    perf.restore();
  });

  it('salir de la app anula el ejercicio del repaso y avisa', async () => {
    const rig = await learnRig({ generate: fractionGen });
    await learnAndExpire(rig, 1);
    rig.clock.advance(4 * DAY);
    rig.engine.tick();
    renderReview(rig);
    await click('Empezar repaso');
    await progress('1 de 1');
    const first = currentProblem();
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    expect(await screen.findByText(VOIDED_MESSAGE)).toBeTruthy();
    expect(currentProblem()).not.toBe(first);
  });

  it('salir a medias pide confirmación y conserva el repaso', async () => {
    const rig = await learnRig({ generate: fractionGen });
    await learnAndExpire(rig, 1);
    rig.clock.advance(4 * DAY);
    rig.engine.tick();
    renderReview(rig);
    await click('Empezar repaso');
    await progress('1 de 1');
    await click('Atrás');
    expect(await screen.findByText('¿Salir del repaso?')).toBeTruthy();
    await click('Salir');
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/inicio'));
    expect(rig.engine.getSnapshot().dueReviews.length).toBe(1);
  });
});

describe('repaso: tope, repaso a medias y aciertos sin crédito', () => {
  const expired = async (n: number) => {
    const rig = await learnRig({ generate: fractionGen });
    const ids = await learnAndExpire(rig, n);
    rig.clock.advance(4 * DAY);
    rig.engine.tick();
    return { rig, ids };
  };
  /** La instantánea con algunos campos cambiados. */
  const withSnap = (rig: Rig, extra: object) => {
    const get = rig.engine.getSnapshot.bind(rig.engine);
    let last: ReturnType<typeof get> | null = null;
    let merged: ReturnType<typeof get> | null = null;
    vi.spyOn(rig.engine, 'getSnapshot').mockImplementation(() => {
      const snap = get();
      if (snap !== last) merged = { ...(last = snap), ...extra };
      return merged!;
    });
  };

  it('con el tope diario alcanzado dice cuántos quedan para mañana', async () => {
    const { rig } = await expired(2);
    withSnap(rig, { dueReviews: [], dueTotal: 3, catchUpDays: 2 });
    renderReview(rig);
    expect(await screen.findByText('Ya hiciste los repasos de hoy; quedan 3 para mañana.')).toBeTruthy();
    expect(screen.queryByText(/Cuando aprendas tu primer tema/)).toBeNull();
    expect(screen.getByText(/te pones al corriente en 2 días/)).toBeTruthy();
  });

  it('con un repaso a medias anuncia lo que falta de esa sesión, no los vencidos', async () => {
    const { rig, ids } = await expired(3);
    withSnap(rig, { reviewQueue: [ids[1]!], reviewInProgress: true });
    renderReview(rig);
    expect(await screen.findByText('Tienes un repaso a medias')).toBeTruthy();
    expect(screen.getByText('Queda 1 ejercicio. Sigue donde te quedaste.')).toBeTruthy();
    expect(screen.getByText(TOPIC_BY_ID.get(ids[1]!)!.title)).toBeTruthy();
    expect(screen.queryByText(TOPIC_BY_ID.get(ids[0]!)!.title)).toBeNull();
    expect(screen.getByRole('button', { name: 'Continuar repaso' })).toBeTruthy();
  });

  it('el resumen cuenta los aciertos que no sumaron', async () => {
    const { rig } = await expired(1);
    const start = rig.engine.startReview.bind(rig.engine);
    vi.spyOn(rig.engine, 'startReview').mockImplementation(async () => {
      const sess = await start();
      const view = sess.getView.bind(sess);
      sess.getView = () => ({ ...view(), phase: 'done', problem: null, summary: { correct: 0, lapsed: 0, toReview: [], promoted: [], implicit: 0, fixed: [], uncredited: 2 } });
      return sess;
    });
    renderReview(rig);
    await click('Empezar repaso');
    expect(screen.getByText('Repasaste 2 temas.')).toBeTruthy();
    expect(screen.getByText(/^2 aciertos no sumaron esta vez/)).toBeTruthy();
  });

  it('un doble toque en «Comprobar» no pasa al siguiente; se puede reportar ya contestado', async () => {
    tapGuard.ms = 400;
    const perf = mockPerf();
    const { rig } = await expired(2);
    renderReview(rig);
    await click('Empezar repaso');
    await progress('1 de 2');
    await act(() => new Promise<void>((r) => setTimeout(r, 450)));
    expect(screen.queryByRole('button', { name: 'Reportar este ejercicio' })).toBeNull();
    await answer(perf, () => wrongFor(currentProblem()));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText('No es correcto')).toBeTruthy();
    expect(screen.getByText('1 de 2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reportar este ejercicio' })).toBeTruthy();
    perf.restore();
  });
});

