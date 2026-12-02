import { describe, expect, it } from 'vitest';
import { onboarded, solveOk, ROOT } from './helpers';

describe('humo', () => {
  it('aprende un tema raíz por la vía normal', async () => {
    const rig = await onboarded();
    const snap = rig.engine.getSnapshot();
    expect(snap.needsPledge).toBe(false);
    expect(snap.next).not.toBeNull();
    const s = await rig.engine.startTopic(ROOT);
    // ej1 con una pista => sin crédito: obliga a la vía normal
    s.hint();
    solveOk(s);
    s.next();
    solveOk(s); s.next();
    solveOk(s); s.next();
    const r = solveOk(s);
    expect(r.learned).toBe(true);
    expect(rig.engine.getTopic(ROOT).status).toBe('learned');
  });
});
