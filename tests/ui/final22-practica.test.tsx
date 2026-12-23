// @vitest-environment happy-dom
/** Zona PRÁCTICA (cierre 2.2): comprobación, glosarios, listas, lección, deslizadores y simulacro. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MockScreen } from '@/app/exam/MockScreen';
import { LessonScreen } from '@/app/lesson/LessonScreen';
import { PracticeRunner } from '@/app/practice/PracticeRunner';
import { VerificationBody } from '@/app/practice/VerificationBody';
import { FormulaGlossary } from '@/app/screens/FormulaGlossary';
import { buildGlossary, initialOf } from '@/app/screens/formulaData';
import { ReadingContent } from '@/app/lesson/blocks';
import { ExploreView } from '@/content-ui/figures';
import { MathInputProvider } from '@/content-ui/input';
import { RichTextView } from '@/content-ui/richtext';
import { hasTopicContent, loadTopic } from '@/content/registry';
import type { TopicContent } from '@/core/types';
import { TOPICS, TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Shell, currentProblem, canon, fillAnswer, firstReady, fractionGen, learnRig, mockPerf } from '../app/learn/helpers';
import { MemoryRouter } from 'react-router-dom';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const noop = () => {};
const term = (t: string) => ({ term: t, def: 'Una definición.' });
const lessonWith = (terms: { term: string; def: string }[]) => ({ lesson: { reading: { text: 'Texto', terms } } }) as unknown as TopicContent;

describe('C1 y C2: la comprobación muestra lo que se necesita ver', () => {
  it('figura y opciones de solo lectura', () => {
    const { container } = render(
      <MathInputProvider>
        <VerificationBody
          view={{
            statement: '¿Cuál gráfica es?',
            figure: { type: 'table', headers: ['x'], rows: [['41']], alt: 'tabla del ejercicio' },
            options: [{ text: 'primera opción' }, { text: 'segunda opción' }],
            steps: [{ prompt: '¿Cuánto vale?', answer: { kind: 'number', value: 1 }, before: [] }],
            current: 0,
            reason: 'fast',
          }}
          value={undefined}
          onChange={noop}
          onSubmit={noop}
        />
      </MathInputProvider>,
    );
    expect(container.querySelector('table')?.textContent).toContain('41');
    const list = screen.getByRole('list', { name: 'Opciones' });
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Aprimera opción', 'Bsegunda opción']);
    expect(screen.queryByRole('radio')).toBeNull();
    expect(within(list).queryByRole('button')).toBeNull();
  });

  it('C3: el diálogo de salida dice que la comprobación queda pendiente', async () => {
    const perf = mockPerf();
    const rig = await learnRig({ generate: fractionGen });
    const id = firstReady(rig.engine);
    vi.stubGlobal('IntersectionObserver', undefined);
    render(
      <Shell engine={rig.engine} at={`/practica/${id}`} path="/practica/:unitId/:slug">
        <PracticeRunner topicId={id} />
      </Shell>,
    );
    await screen.findByRole('button', { name: 'Comprobar' });
    act(() => fillAnswer(canon(currentProblem())));
    perf.advance(500);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    });
    expect(screen.getByRole('heading', { name: 'Muéstranos cómo lo hiciste' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /atrás|volver|regresar/i }));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain('La comprobación queda pendiente');
    expect(dialog.textContent).not.toContain('no se calificará');
  });
});

describe('C4 y D3: términos con fórmulas', () => {
  const terms = [term(String.raw`$\binom{n}{k}$`), term('$P(n,k)$'), term('Agrupación'), term(String.raw`Sustitución $u$`), term('$n$-ésimo término'), term('Zona')];

  it('el orden y la inicial ignoran las fórmulas', () => {
    expect(initialOf(String.raw`$\binom{n}{k}$`)).toBe('#');
    expect(initialOf('$P(n,k)$')).toBe('#');
    expect(initialOf('$n$-ésimo término')).toBe('E');
    expect(initialOf(String.raw`Forma indeterminada $\frac{0}{0}$`)).toBe('F');
    const g = buildGlossary(new Map([['a/b', lessonWith(terms)]]), ['a/b']);
    expect(g.map((e) => initialOf(e.term))).toEqual(['A', 'E', 'S', 'Z', '#', '#']);
  });

  it('los términos en griego quedan en su letra, sin abrir un grupo repetido al final', () => {
    const g = buildGlossary(new Map([['a/b', lessonWith([term('Delta'), term('δ (delta)'), term('Zona')])]]), ['a/b']);
    expect(g.map((e) => initialOf(e.term))).toEqual(['D', 'D', 'Z']);
  });

  it('el glosario del formulario compone las fórmulas de los títulos y la búsqueda las encuentra', () => {
    const contents = new Map([[TOPICS[0].id, lessonWith(terms)]]);
    const { container } = render(
      <MemoryRouter>
        <FormulaGlossary ids={[TOPICS[0].id]} contents={contents} loading={false} onLesson={noop} />
      </MemoryRouter>,
    );
    const titles = [...container.querySelectorAll('h3')];
    expect(titles).toHaveLength(6);
    expect(titles.some((h) => h.textContent!.includes('$'))).toBe(false);
    expect(container.querySelectorAll('h3 .katex').length).toBe(4);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'sustitucion' } });
    expect(container.querySelectorAll('h3')).toHaveLength(1);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'binom' } });
    expect(container.querySelectorAll('h3')).toHaveLength(1);
  });

  it('el glosario de la lección también', async () => {
    const rig = await learnRig();
    const block = { text: 'Texto', terms: [term(String.raw`Sistema $3 \times 3$`)] };
    const { container } = render(
      <Shell engine={rig.engine} at="/x" path="/x">
        <ReadingContent block={block} topicId="a/b" />
      </Shell>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Glosario/ }));
    const dt = container.querySelector('dt')!;
    expect(dt.textContent).not.toContain('$');
    expect(dt.querySelector('.katex')).toBeTruthy();
  });
});

describe('D2: las listas numeradas respetan el número del autor', () => {
  it('«2. Intersecciones» no sale como «1.»', () => {
    const { container } = render(<RichTextView text="2. Intersecciones" />);
    expect(container.querySelector('ol')!.getAttribute('start')).toBe('2');
    expect(container.querySelector('li')!.textContent).toBe('Intersecciones');
  });
  it('las que empiezan en 1 quedan igual', () => {
    const { container } = render(<RichTextView text={'1. uno\n2. dos'} />);
    expect(container.querySelector('ol')!.hasAttribute('start')).toBe(false);
    expect(container.querySelectorAll('li')).toHaveLength(2);
  });
});

describe('C5: «Retomas donde te quedaste»', () => {
  it('no sale al tocar «Continuar»; sí al volver a una lección empezada, y solo al abrir', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const rig = await learnRig();
    rig.engine.setPreference({ pacing: 'sequential' });
    const id = firstReady(rig.engine);
    const open = () =>
      render(
        <Shell engine={rig.engine} at={`/tema/${id}`} path="/tema/:unitId/:slug">
          <LessonScreen />
        </Shell>,
      );
    const go = () =>
      act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      });
    open();
    await screen.findByRole('heading', { name: 'Idea clave' });
    await go();
    expect(screen.queryByText(/Retomas donde te quedaste/)).toBeNull();
    cleanup();
    open();
    await screen.findByRole('heading', { name: 'Idea clave' });
    expect(screen.getByText(/Retomas donde te quedaste \(paso 2 de/)).toBeTruthy();
    await go();
    expect(screen.queryByText(/Retomas donde te quedaste/)).toBeNull();
  });
});

describe('D1: los deslizadores de las lecciones', () => {
  it('llegan exactamente a su máximo y a todo lo que piden las actividades', { timeout: 120_000 }, async () => {
    const { sliderCount, sliderValue, sliderIndex } = await import('@/content-ui/figures');
    const { sliderIssues } = await import('../content/lib/sliders');
    let explores = 0;
    const bad: string[] = [];
    for (const t of TOPICS) {
      if (!hasTopicContent(t.id)) continue;
      const k = (await loadTopic(t.id)).lesson.kinesthetic;
      if (!k.explore) continue;
      explores++;
      for (const p of k.explore.params) {
        const n = sliderCount(p.min, p.max, p.step);
        if (sliderValue(p.min, p.max, p.step, n) !== p.max) bad.push(`${t.id} ${p.name}: máximo`);
        if (sliderValue(p.min, p.max, p.step, 0) !== p.min) bad.push(`${t.id} ${p.name}: mínimo`);
        for (let i = 1; i < n; i++) {
          const v = sliderValue(p.min, p.max, p.step, i);
          if (Math.abs(v - (p.min + i * p.step)) > 1e-9 || v >= p.max || sliderIndex(p.min, p.max, p.step, v) !== i) bad.push(`${t.id} ${p.name}: paso ${i}`);
        }
      }
      // Con la rejilla completa alcanzable, lo que piden los textos se comprueba con la regla del validador.
      bad.push(...sliderIssues(k.explore, k.activity).map((f) => `${t.id}: ${f.rule}`));
    }
    expect(explores).toBeGreaterThan(300);
    expect(bad).toEqual([]);
  });

  it('cicloide: el último paso es 2π, con texto para el lector de pantalla y el valor inicial intacto', async () => {
    const { lesson } = await loadTopic('parametricas-polares-calculo/area-longitud-parametricas');
    const spec = lesson.kinesthetic.explore!;
    const at = spec.params.findIndex((p) => p.label === 't');
    const { container } = render(<ExploreView spec={spec} />);
    const input = container.querySelectorAll<HTMLInputElement>('input[type=range]')[at]!;
    expect([input.min, input.step, input.max]).toEqual(['0', '1', '32']);
    const initial = spec.params[at]!.value;
    expect(input.getAttribute('aria-valuetext')).toBe(initial.toFixed(2));
    fireEvent.change(input, { target: { value: input.max } });
    expect(input.getAttribute('aria-valuetext')).toBe('6.28');
  });
});

describe('simulacro: ocultar la app no borra lo escrito', () => {
  it('lo escrito completo se guarda antes de que cambie la pregunta abierta', async () => {
    const rig = await learnRig();
    const unit = TOPIC_BY_ID.get(firstReady(rig.engine))!.unit;
    const session = await rig.engine.startMock({ units: [unit], count: 5, minutes: 10, includeNew: true });
    render(
      <Shell engine={rig.engine} at="/examen/simulacro" path="/examen/simulacro">
        <MockScreen />
      </Shell>,
    );
    await screen.findByRole('button', { name: 'Guardar y seguir' });
    const first = session.getView().problem!.statement;
    const typed = canon(currentProblem());
    act(() => fillAnswer(typed));
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('blur'));
    });
    visibility.mockRestore();
    const view = session.getView();
    expect(view.items.filter((i) => i.answered)).toHaveLength(1);
    expect(view.items[0].answered).toBe(true);
    expect(view.current).toBe(0);
    expect(view.locked).toBe(true);
    const back = session.goTo(0);
    expect(back.answer).toEqual(typed);
    expect(back.problem!.statement).toBe(first);
  });
});

describe('simulacro: el aviso de «cerrada» no se queda pegado', () => {
  it('en la pregunta siguiente ya no sale, y otra salida cambia sus números', async () => {
    const rig = await learnRig();
    const unit = TOPIC_BY_ID.get(firstReady(rig.engine))!.unit;
    await rig.engine.startMock({ units: [unit], count: 5, minutes: 10, includeNew: true });
    render(
      <Shell engine={rig.engine} at="/examen/simulacro" path="/examen/simulacro">
        <MockScreen />
      </Shell>,
    );
    await screen.findByRole('button', { name: 'Guardar y seguir' });
    const visibility = vi.spyOn(document, 'visibilityState', 'get');
    const leaveApp = async () => {
      await act(async () => {
        visibility.mockReturnValue('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await act(async () => {
        visibility.mockReturnValue('visible');
        document.dispatchEvent(new Event('visibilitychange'));
      });
    };
    act(() => fillAnswer(canon(currentProblem())));
    await leaveApp();
    expect(screen.getByText(/Esta respuesta se cerró/)).toBeTruthy();
    rig.clock.advance(5000);
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 60_000);
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Pregunta 2, pendiente' })));
    expect(screen.queryByText(/Esta respuesta se cerró/)).toBeNull();
    await leaveApp();
    expect(screen.getByText(/sale con otros números/)).toBeTruthy();
  });
});
