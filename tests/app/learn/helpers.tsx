import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { EngineProvider } from '@/app/engine';
import { createEngine, type Engine, type TopicSession } from '@/core/engine';
import { createRng } from '@/core/gen';
import { canonicalAnswer, checkAnswer, isAnswerComplete } from '@/core/math';
import { hasTopicContent, loadTopic } from '@/content/registry';
import type { Problem, StudentAnswer, TopicContent } from '@/core/types';
import { vi } from 'vitest';
import { ManualClock, MemoryStorage, mulberry32, styleMix } from '../../core/engine/helpers';

export { ManualClock, MemoryStorage };

export interface Rig {
  engine: Engine;
  clock: ManualClock;
  storage: MemoryStorage;
}

/** Motor real (contenido real, verificador real) con almacenamiento en memoria y reloj manual. */
export async function learnRig(opts: { counts?: Parameters<typeof styleMix>[0]; approach?: string; pacing?: string; seed?: number; generate?: TopicContent['generate']; /** Tema que se finge sin escribir (ya no falta ninguno). */ missing?: string } = {}): Promise<Rig> {
  const clock = new ManualClock(Date.now());
  const storage = new MemoryStorage();
  const engine = await createEngine({
    storage,
    content: {
      loadTopic: async (id) => {
        const c = await loadTopic(id);
        return opts.generate ? { ...c, generate: opts.generate } : c;
      },
      hasTopic: (id) => id !== opts.missing && hasTopicContent(id),
    },
    check: checkAnswer,
    createRng,
    entropy: mulberry32(opts.seed ?? 7),
    now: clock.now,
    uptime: clock.uptime,
  });
  engine.acceptPledge();
  engine.setStyleResult(styleMix(opts.counts ?? { reading: 6, visual: 3 }, opts.approach ?? 'theory-first', opts.pacing ?? 'sequential'));
  engine.setGoal(['precalculo']);
  engine.skipPlacement();
  return { engine, clock, storage };
}

export const canon = (p: Problem): StudentAnswer => canonicalAnswer(p.answer);

/** Aprende un tema por la vía rápida con respuestas reales. */
export async function learn(rig: Rig, id: string): Promise<void> {
  const s: TopicSession = await rig.engine.startTopic(id);
  for (let i = 0; i < 6; i++) {
    const r = s.submit(canon(s.getView().problem), { elapsedMs: 150_000 });
    if (r.learned) break;
    if (r.verificationRequired) throw new Error('verificación inesperada');
    s.next();
  }
  s.finish();
}

function Where() {
  const l = useLocation();
  return <div data-testid="where">{l.pathname}</div>;
}

export function Shell({ engine, at, children, path }: { engine: Engine; at: string; path: string; children: ReactNode }) {
  return (
    <EngineProvider engine={engine}>
      <MemoryRouter initialEntries={['/inicio', at]} initialIndex={1}>
        <Routes>
          <Route path={path} element={children} />
          <Route path="*" element={null} />
        </Routes>
        <Where />
      </MemoryRouter>
    </EngineProvider>
  );
}

/** Orden de las secciones visibles (atributo `data-section`). */
export function sectionOrder(root: ParentNode = document): string[] {
  return [...root.querySelectorAll('[data-section]')].map((e) => e.getAttribute('data-section')!);
}

/** Reloj de `performance.now` controlable (el cronómetro de los ejercicios lo usa). */
export function mockPerf() {
  let t = 1_000_000;
  const spy = vi.spyOn(performance, 'now').mockImplementation(() => t);
  return {
    advance(ms: number) {
      t += ms;
    },
    restore() {
      spy.mockRestore();
    },
  };
}

type Dominio = { fillAnswer?: (a: StudentAnswer) => void; currentProblem?: () => Problem | null };
const dom = () => (window as unknown as { __dominio?: Dominio }).__dominio ?? ((window as unknown as { __dominio: Dominio }).__dominio = {});

/** Rellena la respuesta del ejercicio activo (la pantalla lo registra en modo prueba). */
export function fillAnswer(a: StudentAnswer): void {
  const d = dom();
  if (!d.fillAnswer) throw new Error('No hay ejercicio activo');
  d.fillAnswer(a);
}

export function currentProblem(): Problem {
  const p = dom().currentProblem?.();
  if (!p) throw new Error('No hay ejercicio activo');
  return p;
}

/** Una respuesta completa pero incorrecta para cualquier tipo de ejercicio (se comprueba con el verificador). */
export function wrongFor(p: Problem): StudentAnswer {
  const a = p.answer;
  const cands: StudentAnswer[] = [];
  const partial = (spec: Problem['answer']): StudentAnswer[] => {
    switch (spec.kind) {
      case 'number': return [String(spec.value + 7), '9991'];
      case 'tuple': return [spec.values.map(() => '9991')];
      case 'matrix': return [spec.rows.map((r) => r.map(() => '9991'))];
      case 'choice': return [(spec.correct + 1) % spec.options.length, (spec.correct + 2) % spec.options.length];
      case 'multichoice': return spec.options.map((_, i) => [i]).concat([spec.options.map((_, i) => i)]);
      case 'order': return [spec.items.map((_, i) => spec.items.length - 1 - i), spec.items.map((_, i) => (i + 1) % spec.items.length)];
      case 'plot': return [[[spec.x[0], spec.y[0]]], [[spec.x[1], spec.y[1]]]];
      case 'multi': return [spec.parts.map((q) => partial(q.answer)[0] ?? '9991')];
      case 'set': return ['9991', { none: true }];
      case 'interval': return ['(0, 0.5)', '[9991, 9992]'];
      case 'equation': return ['y = 9991', 'x = 9991'];
      default: return ['9991', 'x + 9991', '0'];
    }
  };
  cands.push(...partial(a), '9991');
  for (const c of cands) {
    try {
      if (isAnswerComplete(a, c) && checkAnswer(a, c).verdict === 'incorrect') return c;
    } catch {
      /* siguiente candidato */
    }
  }
  return cands[0]!;
}

/** Temas disponibles y listos para empezar (el contenido crece: no se fijan ids a ciegas). */
export function readyTopics(engine: Engine): string[] {
  const s = engine.getSnapshot();
  return Object.keys(s.status).filter((id) => (s.status[id] === 'ready' || s.status[id] === 'learning') && s.available[id] !== false);
}

export function firstReady(engine: Engine, exclude: string[] = []): string {
  const id = readyTopics(engine).find((t) => !exclude.includes(t));
  if (!id) throw new Error('No hay temas listos');
  return id;
}

/**
 * Generador sintético para probar la mecánica de la práctica (la lección sigue siendo la real):
 * «escribe p/4», con pasos preguntables y dos pistas. `p` es impar, así que p/4 ya está simplificada.
 */
export const fractionGen: TopicContent['generate'] = (rng) => {
  const p = rng.pick([1, 3, 5, 7, 9, 11, 13]);
  return {
    variant: 'a',
    statement: `Escribe ${p} entre 4 como fracción irreducible.`,
    answer: { kind: 'number', value: p / 4, fraction: true },
    solution: [
      { text: 'El numerador es el número dado.', math: String(p), ask: { prompt: '¿Cuál es el numerador?', answer: { kind: 'number', value: p } } },
      { text: 'El denominador es 4.', math: '4', ask: { prompt: '¿Cuál es el denominador?', answer: { kind: 'number', value: 4 } } },
      { text: `Resultado: ${p}/4.`, math: `${p}/4` },
    ],
    hints: ['Pista uno', 'Pista dos'],
    seconds: 60,
  };
};
