import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { EngineProvider } from '@/app/engine';
import { createEngine, type Engine, type TopicSession } from '@/core/engine';
import { createRng } from '@/core/gen';
import { canonicalAnswer, checkAnswer } from '@/core/math';
import { hasTopicContent, loadTopic } from '@/content/registry';
import type { Problem, StudentAnswer } from '@/core/types';
import { ManualClock, MemoryStorage, styleMix } from '../../core/engine/helpers';

export { ManualClock, MemoryStorage };

export interface Rig {
  engine: Engine;
  clock: ManualClock;
  storage: MemoryStorage;
}

/** Motor real (contenido real, verificador real) con almacenamiento en memoria y reloj manual. */
export async function learnRig(opts: { counts?: Parameters<typeof styleMix>[0]; approach?: string; pacing?: string } = {}): Promise<Rig> {
  const clock = new ManualClock();
  const storage = new MemoryStorage();
  const engine = await createEngine({
    storage,
    content: { loadTopic, hasTopic: hasTopicContent },
    check: checkAnswer,
    createRng,
    entropy: Math.random,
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
          <Route path="*" element={<Where />} />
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
