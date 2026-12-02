// @vitest-environment happy-dom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { EngineProvider } from '@/app/engine';
import { VOIDED_MESSAGE } from '@/app/integrity';
import { resetTrackers } from '@/app/lesson/usage';
import { PracticeRoute } from '@/app/practice/PracticeScreen';
import { EngineError, type Engine } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Shell, currentProblem, fillAnswer, firstReady, fractionGen, learn, learnRig, mockPerf, wrongFor, type Rig } from './helpers';

let TOPIC = '';
beforeAll(async () => {
  TOPIC = firstReady((await learnRig()).engine);
});
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', undefined);
  resetTrackers();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  delete (window as unknown as Record<string, unknown>)['__dominio'];
});

const renderPractice = (engine: Engine, id = TOPIC) =>
  render(
    <Shell engine={engine} at={`/practica/${id}`} path="/practica/:unitId/:slug">
      <PracticeRoute />
    </Shell>,
  );

const exercise = async () => {
  const el = await screen.findByLabelText('Ejercicio');
  await waitFor(() => void currentProblem()); // la pantalla registra el ejercicio activo tras montarse
  return el;
};
const meter = () => screen.getByText(/^Dominio: \d de \d aciertos seguidos$/).textContent;

/** Rellena y comprueba. `elapsed` es el tiempo (ms) que el cronómetro de la pantalla mide hasta comprobar. */
type Ans = Parameters<typeof fillAnswer>[0];
async function answer(perf: ReturnType<typeof mockPerf>, a: Ans | (() => Ans), elapsed = 150_000) {
  await waitFor(() => void currentProblem()); // la pantalla registra el ejercicio activo tras montarse
  const value = typeof a === 'function' ? a() : a;
  await act(async () => {
    fillAnswer(value);
  });
  const btn = (await screen.findByRole('button', { name: 'Comprobar' })) as HTMLButtonElement;
  await waitFor(() => expect(btn.disabled).toBe(false));
  perf.advance(elapsed);
  await act(async () => {
    fireEvent.click(btn);
  });
}

const click = async (name: string | RegExp) => {
  await act(async () => {
    fireEvent.click(await screen.findByRole('button', { name }));
  });
};

/** Respuesta canónica del ejercicio activo. */
import { canonicalAnswer } from '@/core/math';
const right = () => canonicalAnswer(currentProblem().answer);
const fraction = () => {
  const [p, q] = String(right()).split('/');
  return { p: Number(p), q: Number(q), text: String(right()) };
};

describe('práctica: respuestas', () => {
  it('correcta: panel verde, avanza el medidor y se puede seguir con «Siguiente»', async () => {
    const perf = mockPerf();
    const rig = await learnRig();
    renderPractice(rig.engine);
    await exercise();
    expect(meter()).toBe('Dominio: 0 de 3 aciertos seguidos');
    await answer(perf, right);
    const panel = await screen.findByText('¡Correcto!');
    expect(panel.closest('[data-verdict]')!.getAttribute('data-verdict')).toBe('correct');
    expect(screen.getByText('Este acierto suma a tu dominio.')).toBeTruthy();
    expect(meter()).toBe('Dominio: 1 de 3 aciertos seguidos');
    // Se puede ver la solución sin penalización.
    await click('Ver solución');
    expect(await screen.findByText('Así se resuelve')).toBeTruthy();
    expect(meter()).toBe('Dominio: 1 de 3 aciertos seguidos');
    await click('Siguiente');
    await exercise();
    expect(screen.queryByText('¡Correcto!')).toBeNull();
    perf.restore();
  });

  it('incorrecta: panel rojo, solución progresiva con la respuesta correcta y «Intentar otro»', async () => {
    const perf = mockPerf();
    const rig = await learnRig();
    renderPractice(rig.engine);
    await exercise();
    await answer(perf, () => wrongFor(currentProblem()));
    const panel = await screen.findByText('No es correcto');
    expect(panel.closest('[data-verdict]')!.getAttribute('data-verdict')).toBe('incorrect');
    expect(screen.getByText('Así se resuelve')).toBeTruthy();
    expect(screen.getByText('Respuesta correcta:')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Intentar otro' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Comprobar' })).toBeNull();
    expect(meter()).toBe('Dominio: 0 de 3 aciertos seguidos');
    const before = currentProblem();
    await click('Intentar otro');
    await exercise();
    expect(currentProblem()).not.toBe(before);
    perf.restore();
  });

  it('«casi»: panel ámbar y se reintenta el MISMO ejercicio; «no legible» no cuenta', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    const first = currentProblem();
    const { p, q } = fraction();
    // Entrada ilegible: no cuenta.
    await answer(perf, `${p}/`);
    expect((await screen.findByText('No pudimos leer tu respuesta')).closest('[data-verdict]')!.getAttribute('data-verdict')).toBe('invalid');
    expect(meter()).toBe('Dominio: 0 de 3 aciertos seguidos');
    expect(rig.engine.getTopic(TOPIC).attempts).toBe(0);
    // Casi: fracción sin simplificar.
    await answer(perf, `${2 * p}/${2 * q}`);
    const almost = await screen.findByText('Casi');
    expect(almost.closest('[data-verdict]')!.getAttribute('data-verdict')).toBe('almost');
    expect(currentProblem()).toBe(first); // mismo ejercicio
    expect(screen.getByRole('button', { name: 'Comprobar' })).toBeTruthy();
    // Corrige y acierta.
    await answer(perf, right);
    expect(await screen.findByText('¡Correcto!')).toBeTruthy();
    perf.restore();
  });

  it('pistas: avisa que quitan crédito la primera vez y el acierto con pista no suma', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    await click('Pista');
    expect(await screen.findByText('¿Quieres una pista?')).toBeTruthy();
    expect(screen.getByText(/ya no contará para tu dominio/)).toBeTruthy();
    await click('Ver la pista');
    expect(await screen.findByText('Pista uno')).toBeTruthy();
    await click('Pista'); // la segunda ya no pregunta
    expect(screen.queryByText('¿Quieres una pista?')).toBeNull();
    expect(await screen.findByText('Pista dos')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Pista' }) as HTMLButtonElement).disabled).toBe(true);
    await answer(perf, right);
    expect(await screen.findByText(/Usaste una pista/)).toBeTruthy();
    expect(meter()).toBe('Dominio: 0 de 3 aciertos seguidos');
    perf.restore();
  });

  it('«Ver solución» confirma que contará como fallo', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    await click('Ver solución');
    expect(await screen.findByText(/contará como un fallo/)).toBeTruthy();
    await click('Seguir intentando');
    expect(screen.queryByText(/contará como un fallo/)).toBeNull();
    await click('Ver solución');
    await act(async () => {
      fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ver solución' }));
    });
    expect(await screen.findByText(/Este ejercicio cuenta como fallo/)).toBeTruthy();
    expect(screen.getByText('Respuesta correcta:')).toBeTruthy();
    expect(rig.engine.getLog().some((e) => e.type === 'incorrect' && e.data?.['why'] === 'solution')).toBe(true);
    perf.restore();
  });

  it('tras el primer fallo (enfoque equilibrado) ofrece el bloque secundario de la lección', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen, approach: 'balanced' });
    const plan = rig.engine.planLesson(TOPIC);
    expect(plan.afterFirstFailure.length).toBe(1);
    renderPractice(rig.engine);
    await exercise();
    await answer(perf, () => wrongFor(currentProblem()));
    await screen.findByText('No es correcto');
    await click('Ver otra explicación');
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText('Otra forma de verlo')).toBeTruthy();
    expect(sheet.querySelector(`[data-section="block:${plan.secondary}"]`)).toBeTruthy();
    perf.restore();
  });

  it('la lección se abre en una hoja sin perder el ejercicio', async () => {
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    const p = currentProblem();
    await click('Lección');
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByRole('heading', { name: 'Idea clave' })).toBeTruthy();
    await act(async () => void fireEvent.keyDown(document, { key: 'Escape' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(currentProblem()).toBe(p);
  });
});

describe('práctica: dominio, verificación e integridad', () => {
  it('3 aciertos seguidos aprenden el tema: pantalla de logro, desbloqueos y siguiente tema', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    const before = { ...rig.engine.getSnapshot().status };
    renderPractice(rig.engine);
    await exercise();
    // El primer acierto llega tras un «casi»: no es limpio, así que no hay vía rápida.
    const { p, q } = fraction();
    await answer(perf, `${2 * p}/${2 * q}`);
    await screen.findByText('Casi');
    await answer(perf, right);
    await screen.findByText('¡Correcto!');
    expect(meter()).toBe('Dominio: 1 de 3 aciertos seguidos');
    await click('Siguiente');
    await exercise();
    await answer(perf, right);
    await screen.findByText('¡Correcto!');
    expect(meter()).toBe('Dominio: 2 de 3 aciertos seguidos');
    await click('Siguiente');
    await exercise();
    await answer(perf, right);
    expect(await screen.findByRole('heading', { name: 'Tema aprendido' })).toBeTruthy();
    expect(['learned', 'mastered']).toContain(rig.engine.getSnapshot().status[TOPIC]);
    // Desbloqueos: los temas que estaban bloqueados y ya no lo están.
    const after = rig.engine.getSnapshot();
    const expected = Object.keys(after.status).filter((id) => before[id] === 'locked' && after.status[id] !== 'locked' && after.available[id] !== false);
    const section = screen.queryByLabelText('Temas desbloqueados');
    if (expected.length === 0) expect(section).toBeNull();
    else {
      for (const id of expected.slice(0, 6)) expect(within(section!).getByText(TOPIC_BY_ID.get(id)!.title)).toBeTruthy();
    }
    if (after.next && after.next !== TOPIC) expect(screen.getByRole('button', { name: 'Siguiente tema' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Volver al inicio' })).toBeTruthy();
    // Modo reto: ejercicios de nivel 3 que no afectan el dominio.
    await click('Modo reto');
    await exercise();
    expect(screen.getByText('Modo reto · no afecta tu dominio')).toBeTruthy();
    perf.restore();
  });

  it('dos aciertos limpios seguidos: «Ya lo sabías» (vía rápida)', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    await answer(perf, right);
    await screen.findByText('¡Correcto!');
    await click('Siguiente');
    await exercise();
    await answer(perf, right);
    expect(await screen.findByRole('heading', { name: 'Ya lo sabías' })).toBeTruthy();
    perf.restore();
  });

  it('salir de la app anula el ejercicio y se muestra el aviso con otro ejercicio', async () => {
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    const first = currentProblem();
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    const note = await screen.findByText(VOIDED_MESSAGE);
    expect(note.closest('[data-verdict]')!.getAttribute('data-verdict')).toBe('voided');
    expect(currentProblem()).not.toBe(first);
    expect(rig.engine.getLog().some((e) => e.type === 'voided')).toBe(true);
    expect(rig.engine.getTopic(TOPIC).attempts).toBe(0); // no cuenta a favor ni en contra
    // Al comprobar el nuevo ejercicio el aviso desaparece.
    await exercise();
  });

  it('verificación de proceso: «Muéstranos cómo lo hiciste», paso a paso y sin acusar', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    await answer(perf, right, 100); // casi instantáneo: se pide verificar el proceso
    expect(await screen.findByText('Muéstranos cómo lo hiciste')).toBeTruthy();
    expect(screen.getByText(/No es un examen/)).toBeTruthy();
    expect(screen.queryByText(/trampa|sospech|acus/i)).toBeNull();
    expect(screen.getByText('Paso 1 de 2')).toBeTruthy();
    expect(screen.getByText('¿Cuál es el numerador?')).toBeTruthy();
    // Un paso ilegible no cuenta.
    await act(async () => void fillAnswer('('));
    await click('Continuar');
    expect(await screen.findByText('No pudimos leer tu respuesta')).toBeTruthy();
    await act(async () => void fillAnswer(String(right())));
    await click('Continuar');
    expect(await screen.findByText('Paso 2 de 2')).toBeTruthy();
    await act(async () => void fillAnswer(String(right())));
    await click('Terminar');
    expect(await screen.findByText(/Gracias: así confirmamos tu avance/)).toBeTruthy();
    await click('Continuar');
    await exercise();
    expect(meter()).toBe('Dominio: 1 de 3 aciertos seguidos'); // el acierto en espera ya cuenta
    perf.restore();
  });

  it('verificación fallida: mensaje neutro y el acierto no suma', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    await answer(perf, right, 100);
    await screen.findByText('Muéstranos cómo lo hiciste');
    await act(async () => void fillAnswer('9991'));
    await click('Continuar');
    await act(async () => void fillAnswer('9991'));
    await click('Terminar');
    expect(await screen.findByText(/no pudimos confirmar el proceso completo/)).toBeTruthy();
    expect(screen.queryByText(/trampa|sospech|acus/i)).toBeNull();
    await click('Continuar');
    await exercise();
    expect(meter()).toBe('Dominio: 0 de 3 aciertos seguidos');
    perf.restore();
  });

  it('salir con un ejercicio a medias pide confirmación', async () => {
    const rig = await learnRig({ generate: fractionGen });
    renderPractice(rig.engine);
    await exercise();
    await click('Atrás');
    expect(await screen.findByText('¿Salir de la práctica?')).toBeTruthy();
    await click('Seguir');
    expect(screen.queryByText('¿Salir de la práctica?')).toBeNull();
    await click('Atrás');
    await click('Salir');
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/inicio'));
  });

  it('al salir reporta el uso de la lección pendiente y cierra la sesión', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen, approach: 'theory-first' });
    const usage = vi.spyOn(rig.engine, 'reportLessonUsage');
    const { unmount } = renderPractice(rig.engine);
    await exercise();
    await click('Lección');
    await screen.findByRole('dialog');
    perf.advance(4_000);
    await act(async () => void fireEvent.keyDown(document, { key: 'Escape' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    perf.advance(10_000); // sin lección abierta: no cuenta
    unmount();
    expect(usage).toHaveBeenCalledTimes(1);
    const blocks = usage.mock.calls[0]![1].blocks;
    expect(Object.values(blocks).reduce((a, b) => a + (b ?? 0), 0)).toBe(4_000);
    perf.restore();
  });
});

describe('práctica: estados previos', () => {
  it('tema bloqueado: explica qué falta, con enlaces', async () => {
    const rig = await learnRig();
    const snap = rig.engine.getSnapshot();
    const locked = Object.keys(snap.status).find((id) => snap.status[id] === 'locked' && snap.available[id] !== false)!;
    renderPractice(rig.engine, locked);
    expect(await screen.findByText('Este tema aún está bloqueado')).toBeTruthy();
    expect(screen.getAllByRole('link')[0]!.getAttribute('href')).toMatch(/^\/tema\//);
  });

  it('tema sin contenido: «Próximamente»', async () => {
    const rig = await learnRig();
    const snap = rig.engine.getSnapshot();
    const soon = Object.keys(snap.available).find((id) => snap.available[id] === false)!;
    renderPractice(rig.engine, soon);
    expect(await screen.findByText('Próximamente')).toBeTruthy();
  });

  it('comprobación obligatoria: lleva a /comprobacion', async () => {
    const rig = await learnRig();
    const engine = Object.create(rig.engine) as Engine;
    engine.startTopic = () => Promise.reject(new EngineError('check-required', 'Toca una comprobación'));
    renderPractice(engine);
    expect(await screen.findByText('Toca una comprobación')).toBeTruthy();
    await click('Hacer la comprobación');
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/comprobacion'));
  });

  it('un tema ya aprendido se puede practicar de nuevo (consulta) sin perder el estado', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    await learn(rig, TOPIC);
    renderPractice(rig.engine);
    await exercise();
    await answer(perf, right);
    await screen.findByText('¡Correcto!');
    await click('Siguiente');
    await exercise();
    await answer(perf, right);
    expect(await screen.findByRole('heading', { name: 'Tema reafirmado' })).toBeTruthy();
    expect(['learned', 'mastered']).toContain(rig.engine.getSnapshot().status[TOPIC]);
    perf.restore();
  });
});

// Evita que TS marque MemoryRouter/Routes/EngineProvider/Rig como sin usar si se simplifican pruebas.
void [MemoryRouter, Routes, Route, EngineProvider, null as unknown as Rig];
