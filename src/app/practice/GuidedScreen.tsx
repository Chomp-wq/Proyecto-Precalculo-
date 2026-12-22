import { useMemo, useState } from 'react';
import type { TopicSession, TopicSessionView } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button } from '@/ui';
import { AnswerReveal, ExerciseLayout, ProblemCard, SolutionSteps, problemSeed } from '../problem';
import s from './practice.module.css';

export interface GuidedScreenProps {
  session: TopicSession;
  view: TopicSessionView;
  topicId: string;
  onView: (v: TopicSessionView) => void;
  onBack: () => void;
}

/** Ejercicio paso a paso: no suma ni resta, así que se puede salir sin más. */
export function GuidedScreen({ session, view, topicId, onView, onBack }: GuidedScreenProps) {
  const { problem } = view;
  const seed = useMemo(() => problemSeed(problem), [problem]);
  const [done, setDone] = useState(problem.solution.length === 0);
  return (
    <ExerciseLayout
      title={TOPIC_BY_ID.get(topicId)?.title ?? 'Práctica'}
      onBack={onBack}
      step={done}
      actions={
        done ? (
          <Button size="lg" block onClick={() => onView(session.finishGuided())}>
            Ahora te toca
          </Button>
        ) : undefined
      }
    >
      <div className={s.guidedHead}>
        <h2>Este lo hacemos juntos</h2>
        <p className={s.muted}>No suma ni resta: es para tomar impulso.</p>
      </div>
      <ProblemCard problem={problem} value={undefined} onChange={() => {}} seed={seed} readOnly />
      <SolutionSteps steps={problem.solution} mode="guided" seed={seed} onComplete={() => setDone(true)} />
      {done && <AnswerReveal answer={problem.answer} latex={problem.answerLatex} />}
    </ExerciseLayout>
  );
}
