// @vitest-environment happy-dom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LessonScreen } from '@/app/lesson/LessonScreen';
import { resetTrackers } from '@/app/lesson/usage';
import type { Engine } from '@/core/engine';
import { MODALITY_INFO } from '@/curriculum/styleTest';
import { Shell, firstReady, learn, learnRig, mockPerf, sectionOrder, type Rig } from './helpers';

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
});

const renderLesson = (engine: Engine, id = TOPIC) =>
  render(
    <Shell engine={engine} at={`/tema/${id}`} path="/tema/:unitId/:slug">
      <LessonScreen />
    </Shell>,
  );

async function setup(prefs: Parameters<Engine['setPreference']>[0]): Promise<Rig> {
  const rig = await learnRig();
  rig.engine.setPreference(prefs);
  return rig;
}

/** Pulsa «Continuar» hasta revelar toda la lección y devuelve el orden de secciones. */
async function revealAll(): Promise<string[]> {
  for (let i = 0; i < 12; i++) {
    const c = screen.queryByRole('button', { name: 'Continuar' });
    if (!c) break;
    await act(async () => {
      fireEvent.click(c);
    });
  }
  return sectionOrder();
}

describe('lección: orden según el perfil', () => {
  it('visual + teoría primero + panorama: todo a la vista, bloque visual abierto y recomendado', async () => {
    const rig = await setup({ modality: 'visual', approach: 'theory-first', pacing: 'global' });
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    const order = sectionOrder();
    expect(order[0]).toBe('intro');
    expect(order).toContain('formulas');
    expect(order.indexOf('block:visual')).toBeGreaterThan(order.indexOf('formulas'));
    expect(order.indexOf('block:visual')).toBeLessThan(order.indexOf('example:0'));
    expect(order.indexOf('alternatives')).toBeGreaterThan(order.indexOf('block:visual'));
    expect(order.indexOf('mistakes')).toBeGreaterThan(order.indexOf('example:0'));
    // El principal está abierto y trae la etiqueta; hay un índice del panorama.
    const visual = document.querySelector('[data-section="block:visual"]')!;
    expect(visual.getAttribute('data-open')).toBe('true');
    expect(within(visual as HTMLElement).getByText('Recomendado para ti')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Contenido de la lección' })).toBeTruthy();
    // El secundario viene plegado.
    const plan = rig.engine.planLesson(TOPIC);
    expect(plan.primary).toBe('visual');
    expect(document.querySelector(`[data-section="block:${plan.secondary}"]`)?.getAttribute('data-open')).toBe('false');
    expect(screen.getByRole('button', { name: 'Practicar' })).toBeTruthy();
  });

  it('kinestésico + práctica primero + por pasos: corta, ejemplo guiado y teoría a un toque', async () => {
    const rig = await setup({ modality: 'kinesthetic', approach: 'practice-first', pacing: 'sequential' });
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    expect(sectionOrder()).toEqual(['intro']);
    expect(screen.getByText(/^Paso 1 de \d$/)).toBeTruthy();
    const order = await revealAll();
    expect(order.slice(0, 2)).toEqual(['intro', 'example:0']);
    expect(order).toContain('theory');
    expect(order).not.toContain('mistakes');
    // Ejemplo guiado: hay un campo de respuesta o una pregunta del ejemplo.
    expect(screen.getByRole('heading', { name: 'Ejemplo guiado' })).toBeTruthy();
    const plan0 = rig.engine.planLesson(TOPIC);
    // Sin teoría a la vista (salvo el bloque que el plan sugiera explorar).
    expect(document.querySelectorAll('[data-section^="block:"]').length).toBe(plan0.explore ? 1 : 0);
    // Al final aparece «Practicar» y la teoría completa está a un toque.
    expect(screen.getByRole('button', { name: 'Practicar' })).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ver la teoría completa' }));
    });
    const after = sectionOrder();
    expect(after).toContain('theory-content');
    const plan = rig.engine.planLesson(TOPIC);
    // Toda la teoría: los bloques a un toque (más, si hay, el bloque que el plan sugiere explorar).
    for (const m of plan.theoryOnTap) expect(after).toContain(`block:${m}`);
  });

  it('auditivo + equilibrado + panorama: el bloque auditivo va antes del ejemplo', async () => {
    const rig = await setup({ modality: 'auditory', approach: 'balanced', pacing: 'global' });
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    const order = sectionOrder();
    expect(order.indexOf('block:auditory')).toBeGreaterThan(-1);
    expect(order.indexOf('block:auditory')).toBeLessThan(order.indexOf('example:0'));
    expect(order).not.toContain('mistakes'); // el plan equilibrado no trae errores comunes
    // Los tres perfiles producen órdenes distintos.
    const kin = await setup({ modality: 'kinesthetic', approach: 'practice-first', pacing: 'sequential' });
    cleanup();
    renderLesson(kin.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    expect(await revealAll()).not.toEqual(order);
  });

  it('respeta el modo de ejemplo del plan (auditivo = narrado, visual = lectura)', async () => {
    const rig = await setup({ modality: 'auditory', approach: 'balanced', pacing: 'global' });
    expect(rig.engine.planLesson(TOPIC).stages.find((s) => s.kind === 'example')).toMatchObject({ mode: 'narrated' });
    renderLesson(rig.engine);
    expect(await screen.findByRole('heading', { name: 'Ejemplo narrado' })).toBeTruthy();
  });
});

describe('lección: bloques, ejemplo y apuntes', () => {
  it('«Verlo de otra forma» abre el bloque pedido y lo muestra con su identidad', async () => {
    const rig = await setup({ modality: 'visual', approach: 'theory-first', pacing: 'global' });
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    const plan0 = rig.engine.planLesson(TOPIC);
    const alt = plan0.alternatives.find((m) => !plan0.stages.some((s) => s.kind === 'block' && s.modality === m))!;
    expect(alt).toBeTruthy();
    expect(document.querySelector(`[data-section="block:${alt}"]`)).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: `Ver en formato ${MODALITY_INFO[alt].name}` }));
    });
    const block = document.querySelector(`[data-section="block:${alt}"]`)!;
    expect(block.getAttribute('data-open')).toBe('true');
    expect(block.className).toContain('mod_' + alt);
  });

  it('valorar un bloque llama a rateBlock una sola vez', async () => {
    const rig = await setup({ modality: 'visual', approach: 'theory-first', pacing: 'global' });
    const spy = vi.spyOn(rig.engine, 'rateBlock');
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    const visual = document.querySelector('[data-section="block:visual"]') as HTMLElement;
    const yes = within(visual).getByRole('button', { name: 'Sí me sirvió' });
    fireEvent.click(yes);
    fireEvent.click(yes);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(TOPIC, 'visual', true);
    expect(within(visual).getByText('Gracias, lo tendremos en cuenta.')).toBeTruthy();
  });

  it('«Otro ejemplo» regenera el ejemplo y no toca el dominio', async () => {
    const rig = await setup({ modality: 'visual', approach: 'theory-first', pacing: 'global' });
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    const before = rig.engine.getTopic(TOPIC);
    const ex = document.querySelector('[data-section="example:0"]') as HTMLElement;
    expect(within(ex).getAllByRole('list').length).toBeGreaterThan(0);
    fireEvent.click(within(ex).getByRole('button', { name: 'Otro ejemplo' }));
    expect(within(ex).getAllByRole('list').length).toBeGreaterThan(0);
    expect(rig.engine.getTopic(TOPIC)).toEqual(before);
  });

  it('los apuntes se guardan solos con retardo y se recuperan', async () => {
    const rig = await setup({ modality: 'reading', approach: 'theory-first', pacing: 'global' });
    const { unmount } = renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const area = screen.getByLabelText('Mis apuntes') as HTMLTextAreaElement;
    expect(area.hasAttribute('data-allow-select')).toBe(true);
    fireEvent.change(area, { target: { value: 'Pitágoras' } });
    expect(rig.engine.getNote(TOPIC)).toBe('');
    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    expect(rig.engine.getNote(TOPIC)).toBe('Pitágoras');
    vi.useRealTimers();
    unmount();
    renderLesson(rig.engine);
    expect(((await screen.findByLabelText('Mis apuntes')) as HTMLTextAreaElement).value).toBe('Pitágoras');
  });

  it('sin voz disponible, el bloque auditivo muestra el guion con un aviso', async () => {
    const rig = await setup({ modality: 'auditory', approach: 'balanced', pacing: 'global' });
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    const aud = document.querySelector('[data-section="block:auditory"]') as HTMLElement;
    expect(within(aud).getByText(/La voz no está disponible/)).toBeTruthy();
    expect(within(aud).getByTestId('transcript').textContent!.length).toBeGreaterThan(80);
    expect(within(aud).getByText('Dilo en voz alta')).toBeTruthy();
  });

  it('con voz: reproduce con la velocidad de ajustes, pausa y reinicia', async () => {
    const spoken: Array<{ text: string; rate: number }> = [];
    const cancel = vi.fn();
    vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; rate = 1; lang = ''; voice = null; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(t: string) { this.text = t; } });
    (window as unknown as Record<string, unknown>)['speechSynthesis'] = {
      speak: (u: { text: string; rate: number }) => spoken.push({ text: u.text, rate: u.rate }),
      cancel,
      getVoices: () => [],
    };
    const rig = await setup({ modality: 'auditory', approach: 'balanced', pacing: 'global' });
    rig.engine.setSetting('ttsRate', 1.25);
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    const aud = document.querySelector('[data-section="block:auditory"]') as HTMLElement;
    expect(within(aud).getByText(/Velocidad 1,25×/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(within(aud).getByRole('button', { name: 'Reproducir' }));
    });
    expect(spoken.length).toBeGreaterThan(0);
    expect(spoken[0]!.rate).toBe(1.25);
    expect(spoken[0]!.text.length).toBeGreaterThan(10);
    await act(async () => {
      fireEvent.click(within(aud).getByRole('button', { name: 'Pausar' }));
    });
    expect(within(aud).getByText('En pausa')).toBeTruthy();
    expect(within(aud).getByRole('button', { name: 'Continuar' })).toBeTruthy();
    const n = spoken.length;
    await act(async () => {
      fireEvent.click(within(aud).getByRole('button', { name: 'Reiniciar' }));
    });
    expect(spoken.length).toBeGreaterThan(n);
    expect(spoken.at(-1)!.text).toBe(spoken[0]!.text);
    delete (window as unknown as Record<string, unknown>)['speechSynthesis'];
  });
});

describe('lección: reporte de uso de bloques', () => {
  it('reporta el tiempo de cada bloque abierto al salir de la lección', async () => {
    const perf = mockPerf();
    const rig = await setup({ modality: 'visual', approach: 'theory-first', pacing: 'global' });
    const spy = vi.spyOn(rig.engine, 'reportLessonUsage');
    const { unmount } = renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    perf.advance(5_000); // bloque visual abierto
    const plan = rig.engine.planLesson(TOPIC);
    const alt = plan.alternatives.find((m) => !plan.stages.some((s) => s.kind === 'block' && s.modality === m))!;
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: `Ver en formato ${MODALITY_INFO[alt].name}` }));
    });
    perf.advance(2_000); // principal + alternativa abiertos
    unmount();
    expect(spy).toHaveBeenCalledTimes(1);
    const [id, usage] = spy.mock.calls[0]!;
    expect(id).toBe(TOPIC);
    expect(usage.blocks.visual).toBe(7_000);
    expect(usage.blocks[alt]).toBe(2_000);
    expect(usage.blocks[plan.secondary]).toBeUndefined(); // plegado: no cuenta
    perf.restore();
  });

  it('no cuenta el tiempo con la app oculta ni con el bloque cerrado', async () => {
    const perf = mockPerf();
    const rig = await setup({ modality: 'visual', approach: 'theory-first', pacing: 'global' });
    const spy = vi.spyOn(rig.engine, 'reportLessonUsage');
    const { unmount } = renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    perf.advance(1_000);
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    perf.advance(60_000); // oculta
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    perf.advance(500);
    // cierra el bloque visual
    fireEvent.click(document.querySelector('[data-section="block:visual"] button[aria-expanded]')!);
    perf.advance(30_000);
    unmount();
    expect(spy.mock.calls[0]![1].blocks.visual).toBe(1_500);
    perf.restore();
  });
});

describe('lección: estados del tema', () => {
  it('un tema bloqueado explica qué prerrequisitos faltan, con enlaces', async () => {
    const rig = await learnRig();
    const snap = rig.engine.getSnapshot();
    const locked = Object.keys(snap.status).find((id) => snap.status[id] === 'locked' && snap.available[id] !== false && snap.available[id] !== undefined)!;
    expect(locked).toBeTruthy();
    renderLesson(rig.engine, locked);
    expect(await screen.findByText('Este tema aún está bloqueado')).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]!.getAttribute('href')).toMatch(/^\/tema\//);
  });

  it('un tema sin contenido dice «Próximamente»', async () => {
    const rig = await learnRig();
    const soon = Object.keys(rig.engine.getSnapshot().available).find((id) => rig.engine.getSnapshot().available[id] === false)!;
    renderLesson(rig.engine, soon);
    expect(await screen.findByText('Próximamente')).toBeTruthy();
  });

  it('un tema inexistente no rompe la pantalla', async () => {
    const rig = await learnRig();
    renderLesson(rig.engine, 'plano/no-existe');
    expect(await screen.findByText('No encontramos este tema')).toBeTruthy();
  });

  it('un tema aprendido se puede volver a leer (modo consulta: todo a la vista)', async () => {
    const rig = await setup({ modality: 'reading', approach: 'theory-first', pacing: 'sequential' });
    await learn(rig, TOPIC);
    expect(rig.engine.getSnapshot().status[TOPIC]).toMatch(/learned|mastered/);
    renderLesson(rig.engine);
    // Primero «Lo esencial» en una pantalla; la lección completa queda a un toque.
    await screen.findByRole('heading', { name: 'Lo esencial' });
    expect(screen.queryByText(/Ya aprendiste este tema/)).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ver la lección completa' }));
    });
    await screen.findByRole('heading', { name: 'Idea clave' });
    expect(screen.getByText(/Ya aprendiste este tema/)).toBeTruthy();
    expect(sectionOrder().length).toBeGreaterThan(4); // no está por pasos
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Practicar de nuevo' })).toBeTruthy();
  });

  it('el botón «Practicar» lleva a la práctica del tema', async () => {
    const rig = await setup({ modality: 'visual', approach: 'theory-first', pacing: 'global' });
    renderLesson(rig.engine);
    await screen.findByRole('heading', { name: 'Idea clave' });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Practicar' }));
    });
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe(`/practica/${TOPIC}`));
  });
});
