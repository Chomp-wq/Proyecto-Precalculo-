// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { mainAction } from '@/app/home/mainAction';
import { markCoursesSeen } from '@/app/release/newCourses';
import { memoryText, paceText, relativeDate } from '@/app/profile/adaptText';
import type { AdaptationNotice, AdaptView, EngineSnapshot } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { ToastProvider } from '@/ui';
import { Providers, onboard, realEngine } from './helpers';

afterEach(cleanup);

const [A, B] = [...TOPIC_BY_ID.values()].map((t) => t.id) as [string, string];
const title = (id: string) => TOPIC_BY_ID.get(id)!.title;

const notice: AdaptationNotice = { id: 'n1', at: Date.now() - 86_400_000, kind: 'area', text: 'En álgebra ahora empiezo con figuras.', undoable: true, seen: false };
const empty: AdaptView = { pace: null, memory: null, areas: [], habits: [], notices: [], unseen: null };
const full: AdaptView = {
  pace: { factor: 0.8, samples: 20 },
  memory: { factor: 1.3, samples: 9, successRate: 0.9 },
  areas: [{ area: 'algebra', title: 'Álgebra', primary: 'visual', differs: true, topics: 3, accuracy: 0.8 }],
  habits: [{ kind: 'sign', label: 'Se escapa el signo', tip: 'Revisa el signo antes de enviar.', count: 4, topics: 2, trend: 'improving' }],
  notices: [notice],
  unseen: notice,
};

/** Motor real con la instantánea sustituida, para probar la pantalla sin depender de la adaptación. */
async function mount(at: string, patch: Partial<EngineSnapshot> = {}, news = false) {
  const engine = await realEngine();
  onboard(engine);
  engine.skipPlacement();
  if (!news) markCoursesSeen(engine);
  let snap: EngineSnapshot = { ...engine.getSnapshot(), ...patch };
  const listeners = new Set<() => void>();
  const update = (p: Partial<EngineSnapshot>) => {
    snap = { ...snap, ...p, version: snap.version + 1 };
    listeners.forEach((l) => l());
  };
  engine.getSnapshot = () => snap;
  engine.subscribe = (l) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  };
  const see = vi.spyOn(engine, 'seeAdaptation').mockImplementation(() => update({ adapt: { ...snap.adapt, unseen: null } }));
  const undo = vi.spyOn(engine, 'undoAdaptation').mockImplementation(() => update({ adapt: { ...snap.adapt, unseen: null } }));
  const goal = vi.spyOn(engine, 'answerGoalHint').mockImplementation(() => update({ goalHint: null }));
  function Where() {
    return <span data-testid="where">{useLocation().pathname}</span>;
  }
  render(
    <ToastProvider>
      <Providers engine={engine} at={at}>
        <Where />
        <AppRoutes />
      </Providers>
    </ToastProvider>,
  );
  return { engine, see, undo, goal };
}
const where = () => screen.getByTestId('where').textContent;
const click = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));

describe('Cómo me adapto a ti', () => {
  it('persona nueva: cada sección dice qué falta', async () => {
    await mount('/perfil/adaptacion', { adapt: empty });
    expect(await screen.findByRole('heading', { name: 'Cómo me adapto a ti' })).toBeTruthy();
    expect(screen.getByText(/empiezo a compararlo por área/)).toBeTruthy();
    expect(screen.getByText(/ajusto los minutos/)).toBeTruthy();
    expect(screen.getByText(/primeros repasos/)).toBeTruthy();
    expect(screen.getByText(/no veo un error que se repita/)).toBeTruthy();
    expect(screen.getByText(/Todavía no he cambiado nada/)).toBeTruthy();
    expect(screen.getByText('Todo esto se calcula y se queda en tu teléfono.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: 'Atrás' })).toBeTruthy();
  });

  it('con datos: áreas, ritmo, memoria, hábitos y deshacer un cambio', async () => {
    const { undo } = await mount('/perfil/adaptacion', { adapt: full });
    const table = await screen.findByRole('table');
    expect(within(table).getByRole('rowheader', { name: 'Álgebra' })).toBeTruthy();
    expect(within(table).getByText('distinto al general')).toBeTruthy();
    expect(screen.getByText(/un 20 % menos/)).toBeTruthy();
    expect(screen.getByText(/1\.3 veces/)).toBeTruthy();
    expect(screen.getByText('Aciertas el 90 % de tus repasos.')).toBeTruthy();
    expect(screen.getByText('Cada vez aparece menos')).toBeTruthy();
    expect(screen.getByText('ayer')).toBeTruthy();
    click('Prefiero como antes');
    expect(undo).toHaveBeenCalledWith('n1');
    expect(await screen.findByText('Listo, volví a como estaba.')).toBeTruthy();
  });

  it('lleva a ajustar en Perfil y Perfil enlaza de regreso', async () => {
    await mount('/perfil/adaptacion');
    fireEvent.click(await screen.findByRole('button', { name: 'Ajustarlos en Perfil' }));
    await waitFor(() => expect(where()).toBe('/perfil'));
    click('Cómo me adapto a ti');
    await waitFor(() => expect(where()).toBe('/perfil/adaptacion'));
  });
});

describe('Inicio adaptado', () => {
  it('aviso: «Entendido» lo marca como visto', async () => {
    const { see } = await mount('/inicio', { adapt: full });
    expect(await screen.findByText(notice.text)).toBeTruthy();
    click('Entendido');
    expect(see).toHaveBeenCalledWith('n1');
    await waitFor(() => expect(screen.queryByText(notice.text)).toBeNull());
  });

  it('aviso: deshacer y ver más', async () => {
    const first = await mount('/inicio', { adapt: full });
    fireEvent.click(await screen.findByRole('button', { name: 'Prefiero como antes' }));
    expect(first.undo).toHaveBeenCalledWith('n1');
    cleanup();
    await mount('/inicio', { adapt: full });
    fireEvent.click(await screen.findByRole('button', { name: 'Ver más' }));
    await waitFor(() => expect(where()).toBe('/perfil/adaptacion'));
  });

  it('el aviso espera si hay cursos nuevos', async () => {
    const { engine } = await mount('/inicio', { adapt: full }, true);
    await screen.findByText('Hoy toca');
    expect(screen.getByTestId('new-courses')).toBeTruthy();
    expect(screen.queryByText(notice.text)).toBeNull();
    expect(engine.getSnapshot().adapt.unseen).toBeTruthy();
  });

  it('rodeo: encabezado, minutos y acceso al tema atorado', async () => {
    await mount('/inicio', {
      continueLearning: [{ id: A, lastActivity: 1 }],
      next: B,
      nextReason: { kind: 'change-of-air', why: 'Un tema distinto ayuda a volver con ideas frescas.' },
      plan: [
        { kind: 'topic', topicId: B, resume: false, minutes: 7 },
        { kind: 'review', count: 2, total: 2, minutes: 3 },
      ],
    });
    expect(await screen.findByText('Cambio de aire')).toBeTruthy();
    expect(screen.getByRole('heading', { name: title(B) })).toBeTruthy();
    expect(screen.getByText(/≈ 7 min/)).toBeTruthy();
    expect(screen.getByText('≈ 3 min')).toBeTruthy();
    click(`Seguir con ${title(A)}`);
    await waitFor(() => expect(where()).toContain('/tema/'));
  });

  it('propuesta de meta diaria', async () => {
    const { goal } = await mount('/inicio', {
      goalHint: { from: { kind: 'minutes', n: 30 }, to: { kind: 'minutes', n: 15 }, why: 'Sueles practicar unos 15 minutos.' },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar a 15 min' }));
    expect(goal).toHaveBeenCalledWith(true);
    await waitFor(() => expect(screen.queryByText('Sueles practicar unos 15 minutos.')).toBeNull());
  });
});

describe('mainAction con la razón del motor', () => {
  const input = {
    needsPlacement: false,
    knowledgeCheck: { mandatory: false },
    continueLearning: [{ id: A, lastActivity: 1 }],
    next: B,
    nextReason: null,
    plan: [{ kind: 'topic', topicId: A, resume: true, minutes: 8 }],
    status: {},
    available: {},
    goalProgress: { total: 1, pct: 0 },
    placement: { state: 'done' },
  } as unknown as Parameters<typeof mainAction>[0];

  it('sin razón continúa el tema en curso', () => {
    expect(mainAction(input)).toMatchObject({ kind: 'continue', topicId: A, minutes: 8, why: expect.stringContaining('a medias') });
  });
  it('usa la razón cuando habla del tema mostrado', () => {
    expect(mainAction({ ...input, next: A, nextReason: { kind: 'continue', why: 'Vas cerca.' } })).toMatchObject({ why: 'Vas cerca.' });
    expect(mainAction({ ...input, continueLearning: [], nextReason: { kind: 'unlocks', why: 'Abre más temas.' } })).toMatchObject({ topicId: B, why: 'Abre más temas.' });
  });
  it('reforzar: propone otro tema y guarda el atorado', () => {
    const a = mainAction({ ...input, nextReason: { kind: 'reinforce', why: 'Repasa esto primero.' }, status: { [B]: 'learned' } });
    expect(a).toMatchObject({ kind: 'next', topicId: B, detour: 'reinforce', cta: 'Reforzar', stuck: { topicId: A } });
  });
});

describe('frases', () => {
  it('nunca juzgan y manejan los bordes', () => {
    expect(paceText({ factor: 1.4, samples: 9 })).toMatch(/y está bien/);
    expect(paceText({ factor: 1.01, samples: 9 })).toMatch(/más o menos/);
    expect(memoryText({ factor: 1, samples: 3, successRate: 1 })).toMatch(/normal\.$/);
    const now = new Date(2026, 5, 20, 12).getTime();
    expect([0, 1, 5, 20, 90].map((d) => relativeDate(now - d * 86_400_000, now))).toEqual(['hoy', 'ayer', 'hace 5 días', 'hace 2 semanas', 'hace 3 meses']);
  });
});
