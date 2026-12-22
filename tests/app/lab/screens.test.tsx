// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import type { Engine } from '@/core/engine';
import { canonicalAnswer } from '@/core/math';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Providers } from '../helpers';
import { firstReady, learn, learnRig, type Rig } from '../learn/helpers';

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

let go: (to: string | number) => void = () => {};
function Where() {
  const l = useLocation();
  const navigate = useNavigate();
  go = (to) => void (typeof to === 'number' ? navigate(to) : navigate(to));
  return <span data-testid="where">{l.pathname + l.search}</span>;
}
const where = () => screen.getByTestId('where').textContent ?? '';

const mount = (engine: Engine, at: string) =>
  render(
    <Providers engine={engine} at={at}>
      <Where />
      <AppRoutes />
    </Providers>,
  );

/** Aprende un tema, deja vencer su repaso y lo empieza sin terminarlo. */
async function withReview(): Promise<{ rig: Rig; id: string }> {
  const rig = await learnRig();
  const id = firstReady(rig.engine);
  await learn(rig, id);
  rig.clock.advance(40 * 86_400_000);
  await rig.engine.startReview();
  expect(rig.engine.getSnapshot().reviewInProgress).toBe(true);
  return { rig, id };
}

async function finishReview(rig: Rig): Promise<void> {
  const r = await rig.engine.startReview();
  for (let i = 0; i < 20 && r.getView().phase !== 'done'; i++) {
    r.submit(canonicalAnswer(r.getView().problem!.answer), { elapsedMs: 150_000 });
    r.next();
  }
  expect(rig.engine.getSnapshot().reviewInProgress).toBe(false);
}

describe('consultas en pausa con un repaso a medias', () => {
  for (const [path, what] of [['/laboratorio', 'el Laboratorio'], ['/formulario', 'el Formulario']] as const) {
    it(`${path} explica qué pasa y lleva al repaso`, async () => {
      const { rig } = await withReview();
      mount(rig.engine, path);
      expect(await screen.findByRole('heading', { name: 'Tienes un repaso a medias' })).toBeTruthy();
      expect(screen.getByText(`Termina el repaso y ${what} vuelve a estar disponible.`)).toBeTruthy();
      expect(document.querySelectorAll('.katex')).toHaveLength(0);
      fireEvent.click(screen.getByRole('button', { name: 'Seguir el repaso' }));
      await waitFor(() => expect(where()).toBe('/repaso'));
    });
  }

  it('la lección se bloquea y abre normal al terminar el repaso', async () => {
    const { rig, id } = await withReview();
    mount(rig.engine, `/tema/${id}`);
    expect(await screen.findByRole('heading', { name: 'Tienes un repaso a medias' })).toBeTruthy();
    expect(screen.queryByText('Mis apuntes')).toBeNull();
    cleanup();
    await finishReview(rig);
    mount(rig.engine, `/tema/${id}`);
    expect(await screen.findByRole('heading', { name: TOPIC_BY_ID.get(id)!.title })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Tienes un repaso a medias' })).toBeNull();
  });
});

describe('la búsqueda, el filtro y la pestaña se conservan', () => {
  const searchbox = () => screen.getByRole('searchbox') as HTMLInputElement;

  it('mapa: al abrir un tema y volver', async () => {
    const rig = await learnRig();
    mount(rig.engine, '/mapa');
    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'operaciones fracciones' } });
    fireEvent.click(screen.getByRole('button', { name: /^Listos/ }));
    await waitFor(() => expect(where()).toContain('f=ready'));
    expect(where()).toContain('q=operaciones');
    act(() => go('/inicio'));
    act(() => go(-1));
    await waitFor(() => expect(searchbox().value).toBe('operaciones fracciones'));
    expect(screen.getByRole('button', { name: /^Listos/ }).getAttribute('aria-pressed')).toBe('true');
    // Tocar «Mapa» de nuevo limpia la búsqueda.
    act(() => go('/mapa'));
    await waitFor(() => expect(searchbox().value).toBe(''));
  });

  it('unidad: el buscador encuentra lo mismo que el del mapa y se conserva', async () => {
    const rig = await learnRig();
    mount(rig.engine, '/mapa/reales');
    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'operaciones fracciones' } });
    expect(screen.getAllByRole('button', { name: /Operaciones con fracciones/ }).length).toBeGreaterThan(0);
    expect(screen.queryByText('No encontramos ese tema')).toBeNull();
    act(() => go('/inicio'));
    act(() => go(-1));
    await waitFor(() => expect(searchbox().value).toBe('operaciones fracciones'));
  });

  it('formulario: pestaña y búsqueda; apuntes en la ficha, en la búsqueda y en la tarjeta', async () => {
    const rig = await learnRig();
    const id = firstReady(rig.engine);
    await learn(rig, id);
    rig.engine.setNote(id, 'Truco del murciélago');
    mount(rig.engine, '/formulario');
    const card = await screen.findByTestId(`formula-${id}`);
    expect(within(card).getByText('Truco del murciélago')).toBeTruthy();
    fireEvent.change(searchbox(), { target: { value: 'murcielago' } });
    expect(screen.getByTestId(`formula-${id}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Glosario' }));
    await waitFor(() => expect(where()).toContain('tab=glosario'));
    act(() => go('/inicio'));
    act(() => go(-1));
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Glosario' }).getAttribute('aria-selected')).toBe('true'));
    fireEvent.click(screen.getByRole('tab', { name: 'Fórmulas' }));
    expect(searchbox().value).toBe('murcielago');
    fireEvent.click(screen.getByRole('tab', { name: 'Tarjetas' }));
    const start = await screen.findByRole('button', { name: 'Empezar' }, { timeout: 5000 });
    fireEvent.click(start);
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar la fórmula' }));
    expect(within(screen.getByTestId('flashcard')).getByText('Truco del murciélago')).toBeTruthy();
  });
});
