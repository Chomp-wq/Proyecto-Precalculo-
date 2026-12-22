import { describe, expect, it } from 'vitest';
import { studyBlock } from '@/app/studyBlock';
import type { EngineSnapshot } from '@/core/engine';

const snap = (over: Record<string, unknown> = {}) =>
  ({ placement: { state: 'done' }, knowledgeCheck: { inProgress: false }, mockInProgress: false, reviewInProgress: false, ...over }) as unknown as EngineSnapshot;

describe('consultas en pausa durante una evaluación', () => {
  it('libre sin nada pendiente', () => expect(studyBlock(snap(), 'el Laboratorio')).toBeNull());
  it('cada tipo de evaluación a medias bloquea', () => {
    expect(studyBlock(snap({ placement: { state: 'active' } }), 'x')?.what).toBe('placement');
    expect(studyBlock(snap({ placement: { state: 'suspended' } }), 'x')?.what).toBe('placement');
    expect(studyBlock(snap({ knowledgeCheck: { inProgress: true } }), 'x')?.what).toBe('check');
    expect(studyBlock(snap({ mockInProgress: true }), 'x')?.what).toBe('mock');
    expect(studyBlock(snap({ reviewInProgress: true }), 'x')?.what).toBe('review');
  });
});
