import { useMemo, useState } from 'react';
import type { ReviewSession, ReviewView, SubmitResult } from '@/core/engine';
import { isAnswerComplete } from '@/core/math';
import type { SolutionStep, StudentAnswer } from '@/core/types';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Chip, Dialog } from '@/ui';
import { VOIDED_MESSAGE } from '../integrity';
import { AnswerReveal, ExerciseLayout, FeedbackPanel, ProblemCard, ReportButton, SolutionSteps, problemSeed, useStopwatch, useTapGuard } from '../problem';
import { useE2EExercise } from '../practice/e2e';
import { afterFailure } from '../practice/keys';
import s from '../practice/practice.module.css';

export interface ReviewQuestionProps {
  session: ReviewSession;
  view: ReviewView;
  notice: boolean;
  onNotice: (on: boolean) => void;
  onView: (v: ReviewView) => void;
  onBack: () => void;
}

/** Un ejercicio del repaso, con retroalimentación inmediata. Se vuelve a montar con cada ejercicio. */
export function ReviewQuestion({ session, view, notice, onNotice, onView, onBack }: ReviewQuestionProps) {
  const problem = view.problem!;
  const seed = useMemo(() => problemSeed(problem), [problem]);
  const stopwatch = useStopwatch(problem);
  const [value, setValue] = useState<StudentAnswer | undefined>(undefined);
  const [res, setRes] = useState<SubmitResult | null>(null);
  const [solution, setSolution] = useState<SolutionStep[] | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);

  const answering = view.phase === 'answering';
  const complete = isAnswerComplete(problem.answer, value);
  const last = view.answered + 1 >= view.total;
  const fix = view.mode === 'fix';
  const title = view.topicId ? (TOPIC_BY_ID.get(view.topicId)?.title ?? view.topicId) : 'Repaso';

  useE2EExercise(problem, setValue);

  const step = `${view.phase}|${res?.outcome ?? ''}`;
  const guard = useTapGuard(step);

  const submit = () => {
    if (!answering || !complete || value === undefined) return;
    if (res?.outcome === 'almost' && guard.isBlocked()) return;
    const r = session.submit(value, { elapsedMs: stopwatch.elapsedMs() });
    onNotice(false);
    if (r.outcome === 'ignored') return;
    if (r.outcome === 'voided') {
      onNotice(true);
      onView(session.getView());
      return;
    }
    setRes(r);
    if (r.outcome === 'incorrect') setSolution(r.solution ?? problem.solution);
    onView(session.getView());
  };

  const showSolution = () => {
    const steps = session.showSolution();
    setSolution(steps);
    setGaveUp(true);
    if (answering) setRes({ outcome: 'incorrect', credited: false, verificationRequired: false, learned: false, fastTrack: false, solution: steps });
    onNotice(false);
    onView(session.getView());
  };

  const next = () => {
    onNotice(false);
    onView(session.next());
  };

  const outcome = res?.outcome;
  const solutionShownByStudent = gaveUp;

  return (
    <>
      <ExerciseLayout
        title={fix ? 'Corrige tus errores' : 'Repaso'}
        onBack={onBack}
        progress={{
          value: view.total > 0 ? view.answered / view.total : 0,
          label: fix ? 'Avance de la corrección' : 'Avance del repaso',
          text: `${Math.min(view.answered + 1, view.total)} de ${view.total}`,
        }}
        step={step}
        banner={notice ? <FeedbackPanel verdict="voided" message={VOIDED_MESSAGE} /> : undefined}
        actions={
          answering ? (
            <div className={s.row}>
              <Button variant="secondary" onClick={() => setConfirm(true)}>
                Ver solución
              </Button>
              <Button className={s.rowMain} onClick={submit} disabled={!complete}>
                Comprobar
              </Button>
            </div>
          ) : (
            <Button size="lg" block onClick={next}>
              {last ? 'Ver resultado' : 'Siguiente'}
            </Button>
          )
        }
      >
        <Chip tone="primary" className={s.topic}>
          {title}
        </Chip>
        <ProblemCard
          problem={problem}
          value={value}
          onChange={(v) => {
            setValue(v);
            if (res && (res.outcome === 'invalid' || res.outcome === 'almost')) setRes(null);
          }}
          seed={seed}
          disabled={!answering}
          result={!answering || outcome === 'almost' ? res?.check : undefined}
          onSubmit={submit}
        />
        {answering && outcome === 'almost' && <FeedbackPanel verdict="almost" message={res?.message} />}
        {answering && outcome === 'invalid' && <FeedbackPanel verdict="invalid" message={res?.message} />}
        {!answering && outcome === 'correct' && (
          <FeedbackPanel verdict="correct" message={fix ? 'Bien: así se corrige. Si lo aciertas otra vez, sale de tu lista de errores.' : res?.credited ? 'Este tema queda más firme en tu memoria.' : (res?.message ?? 'Este acierto no sumó al repaso esta vez.')} />
        )}
        {!answering && outcome === 'incorrect' && !solutionShownByStudent && <FeedbackPanel verdict="incorrect" message={afterFailure(res?.message)} />}
        {!answering && outcome === 'incorrect' && solutionShownByStudent && (
          <FeedbackPanel verdict="info" message={fix ? 'Aquí tienes la solución. Este ejercicio sigue en tu lista para corregirlo.' : 'Aquí tienes la solución. Este tema volverá a salir pronto para afianzarlo.'} />
        )}
        {solution && (
          <section className={s.solution} aria-label="Solución">
            <h3 className={s.solutionTitle}>Así se resuelve</h3>
            <SolutionSteps steps={solution} mode="read" reveal="progressive" />
            <AnswerReveal answer={problem.answer} latex={problem.answerLatex} />
          </section>
        )}
        {!answering && view.ref && <ReportButton problemRef={view.ref} answer={value ?? null} />}
      </ExerciseLayout>
      <Dialog
        open={confirm}
        title="¿Ver la solución?"
        confirmLabel="Ver solución"
        cancelLabel="Seguir intentando"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          showSolution();
        }}
      >
        {fix ? 'Este ejercicio seguirá en tu lista de errores. Es normal: así se corrige.' : 'Este repaso contará como no recordado y el tema volverá a salir pronto. Es normal: así se afianza.'}
      </Dialog>
    </>
  );
}
