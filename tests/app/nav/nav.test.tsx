// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { canonicalAnswer } from '@/core/math';
import type { Engine } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Providers, onboard, realEngine } from '../helpers';
import { ROOT, learnTopo, onboarded } from '../../core/engine/helpers';

afterEach(cleanup);

function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>;
}
const where = () => screen.getByTestId('where').textContent;

function mount(engine: Engine, at: string) {
  render(
    <Providers engine={engine} at={at}>
      <Where />
      <AppRoutes />
    </Providers>,
  );
}

const clickTitle = (re: RegExp) => fireEvent.click(screen.getByRole('button', { name: re }));

describe('Inicio: tarjeta principal', () => {
  it('evaluación inicial pendiente', async () => {
    const engine = await realEngine();
    onboard(engine);
    mount(engine, '/inicio');
    expect(await screen.findByRole('heading', { name: 'Haz tu evaluación inicial' })).toBeTruthy();
    clickTitle(/Empezar evaluación/);
    await waitFor(() => expect(where()).toBe('/evaluacion'));
  });

  it('comprobación obligatoria con su explicación', async () => {
    const rig = await onboarded();
    for (let i = 0; i < 20 && !rig.engine.getSnapshot().knowledgeCheck.mandatory; i++) await learnTopoStep(rig, i);
    expect(rig.engine.getSnapshot().knowledgeCheck.mandatory).toBe(true);
    mount(rig.engine, '/inicio');
    expect(await screen.findByRole('heading', { name: /comprobación de conocimiento/ })).toBeTruthy();
    expect(screen.getByText(/antes de seguir con temas nuevos|antes de avanzar/)).toBeTruthy();
    clickTitle(/Empezar comprobación/);
    await waitFor(() => expect(where()).toBe('/comprobacion'));
  });

  it('continuar el tema en curso', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    // Un solo acierto no basta para aprenderlo: queda «en curso».
    s.submit('999999', { elapsedMs: 30_000 });
    s.finish();
    expect(rig.engine.getSnapshot().continueLearning[0]?.id).toBe(ROOT);
    mount(rig.engine, '/inicio');
    expect(await screen.findByRole('heading', { name: TOPIC_BY_ID.get(ROOT)!.title })).toBeTruthy();
    clickTitle(/^Continuar$/);
    const t = TOPIC_BY_ID.get(ROOT)!;
    await waitFor(() => expect(where()).toBe(`/tema/${t.unit}/${t.slug}`));
  });

  it('siguiente tema recomendado', async () => {
    const rig = await onboarded();
    const next = rig.engine.getSnapshot().next!;
    mount(rig.engine, '/inicio');
    expect(await screen.findByRole('heading', { name: TOPIC_BY_ID.get(next)!.title })).toBeTruthy();
    expect(screen.getByText('Lo que sigue')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Listos para aprender' })).toBeTruthy();
    clickTitle(/^Empezar$/);
    const t = TOPIC_BY_ID.get(next)!;
    await waitFor(() => expect(where()).toBe(`/tema/${t.unit}/${t.slug}`));
  });
});

async function learnTopoStep(rig: Awaited<ReturnType<typeof onboarded>>, i: number) {
  await learnTopo(rig, 1, i);
}

describe('Mapa y Unidad', () => {
  it('un curso pedido en la URL abre su pestaña y avisa si no está en la meta', async () => {
    const rig = await onboarded();
    mount(rig.engine, '/mapa?curso=multivariable');
    const tabs = await screen.findAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.textContent).toMatch(/[Mm]ultivariable/);
    expect(await screen.findByText(/no está en tu meta/)).toBeTruthy();
  });

  it('un tema bloqueado abre la hoja con los prerrequisitos que faltan', async () => {
    const rig = await onboarded();
    const locked = [...TOPIC_BY_ID.values()].find((t) => t.unit === 'reales' && t.prereqs.length > 0 && rig.engine.getSnapshot().status[t.id] === 'locked')!;
    mount(rig.engine, `/mapa/${locked.unit}`);
    fireEvent.click((await screen.findAllByRole('button', { name: new RegExp(locked.title) })).find((b) => !/Ruta/.test(b.getAttribute('aria-label') ?? b.textContent ?? ''))!);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Para desbloquearlo/)).toBeTruthy();
    const pre = TOPIC_BY_ID.get(locked.prereqs[0])!;
    fireEvent.click(within(dialog).getByRole('button', { name: new RegExp(pre.title) }));
    await waitFor(() => expect(where()).toBe(`/tema/${pre.unit}/${pre.slug}`));
  });

  it('el buscador filtra los temas de la unidad', async () => {
    const rig = await onboarded();
    mount(rig.engine, '/mapa/reales');
    fireEvent.change(await screen.findByRole('searchbox', { name: /Buscar un tema/ }), { target: { value: 'fracciones' } });
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /Clasificación/ })).toBeNull();
  });
});

describe('Perfil', () => {
  it('muestra la preferencia fijada y permite soltarla', async () => {
    const rig = await onboarded();
    rig.engine.setPreference({ approach: 'practice-first' });
    mount(rig.engine, '/perfil');
    expect(await screen.findByText('Fijado por ti.')).toBeTruthy();
    expect(rig.engine.getSnapshot().profile.locked.approach).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Soltar/ }));
    await waitFor(() => expect(screen.queryByText('Fijado por ti.')).toBeNull());
    expect(rig.engine.getSnapshot().profile.locked.approach).toBe(false);
  });

  it('fijar una modalidad la bloquea', async () => {
    const rig = await onboarded();
    mount(rig.engine, '/perfil');
    const group = await screen.findByRole('radiogroup', { name: 'Modalidad principal' });
    fireEvent.click(within(group).getByRole('radio', { name: 'Escuchar' }));
    expect(rig.engine.getSnapshot().profile.primary).toBe('auditory');
    expect(rig.engine.getSnapshot().profile.locked.modality).toBe(true);
  });
});

describe('Formulario', () => {
  it('vacío al principio', async () => {
    const engine = await realEngine();
    onboard(engine);
    engine.skipPlacement();
    mount(engine, '/formulario');
    expect(await screen.findByText('Tu formulario está vacío')).toBeTruthy();
  });

  it('con temas aprendidos muestra sus fórmulas, agrupadas por unidad', async () => {
    const engine = await realEngine();
    onboard(engine, ['precalculo']);
    engine.skipPlacement();
    const learned: string[] = [];
    for (let i = 0; i < 4 && learned.length < 2; i++) {
      const id = engine.getSnapshot().recommended.find((r) => engine.getSnapshot().available[r] !== false && !learned.includes(r));
      if (!id) break;
      const s = await engine.startTopic(id);
      for (let k = 0; k < 12; k++) {
        const r = s.submit(canonicalAnswer(s.getView().problem.answer), { elapsedMs: 60_000 });
        if (r.learned) break;
        if (r.verificationRequired) break;
        s.next();
      }
      s.finish();
      if (['learned', 'mastered'].includes(engine.getSnapshot().status[id])) learned.push(id);
    }
    expect(learned.length).toBeGreaterThan(0);
    mount(engine, '/formulario');
    const first = TOPIC_BY_ID.get(learned[0])!;
    expect(await screen.findByText(first.title)).toBeTruthy();
    await waitFor(() => expect(document.querySelectorAll('.katex').length).toBeGreaterThan(0), { timeout: 5000 });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzz-no-existe' } });
    expect(screen.getByText('Nada coincide')).toBeTruthy();
  });
});

describe('Ajustes e integridad', () => {
  it('reiniciar el progreso pide confirmación', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 1);
    mount(rig.engine, '/ajustes');
    fireEvent.click(await screen.findByRole('button', { name: 'Reiniciar mi progreso' }));
    const d = await screen.findByRole('alertdialog');
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    expect(rig.engine.getSnapshot().goalProgress.pct).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar mi progreso' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sí, reiniciar' }));
    await waitFor(() => expect(rig.engine.getSnapshot().needsGoal).toBe(true));
  });

  it('la velocidad de voz se guarda en el motor', async () => {
    const rig = await onboarded();
    mount(rig.engine, '/ajustes');
    fireEvent.click(within(await screen.findByRole('radiogroup', { name: 'Velocidad de la narración' })).getByRole('radio', { name: 'Rápida' }));
    expect(rig.engine.getSetting('ttsRate')).toBe(1.25);
  });

  it('la página de integridad no muestra puntajes', async () => {
    const rig = await onboarded();
    mount(rig.engine, '/integridad');
    expect(await screen.findByText('Qué hace la app')).toBeTruthy();
    expect(screen.queryByText(/confianza/i)).toBeNull();
  });
});

