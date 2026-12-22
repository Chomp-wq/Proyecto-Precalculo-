import { BookOpen, Lightbulb } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { RichTextView } from '@/content-ui/richtext';
import type { HabitView, LessonPlan, SubmitResult, TopicSession, TopicSessionView } from '@/core/engine';
import { isAnswerComplete } from '@/core/math';
import type { SolutionStep, StudentAnswer, TopicContent } from '@/core/types';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Dialog, IconButton } from '@/ui';
import { VOIDED_MESSAGE } from '../integrity';
import { LessonSheet } from '../lesson/LessonSheet';
import { lessonPath } from '../lesson/status';
import { AnswerReveal, ExerciseLayout, FeedbackPanel, ProblemCard, ReportButton, SolutionSteps, problemSeed, useStopwatch, useTapGuard } from '../problem';
import { useE2EExercise } from './e2e';
import { afterFailure, objectKey } from './keys';
import { VerificationBody } from './VerificationBody';
import s from './practice.module.css';

export interface ExerciseScreenProps {
  session: TopicSession;
  view: TopicSessionView;
  topicId: string;
  content: TopicContent | null;
  plan: LessonPlan;
  notice: boolean;
  onNotice: (on: boolean) => void;
  onView: (v: TopicSessionView) => void;
  onLearned: () => void;
  /** Registra un fallo en la sesión; devuelve true si es el primero. */
  onFailure: () => boolean;
  /** El aviso de «las pistas quitan crédito» ya se confirmó en esta sesión. */
  hintAck: { current: boolean };
  onBack: () => void;
  /** Aviso de hábito para este ejercicio (null si no toca). */
  watchFor: HabitView | null;
  onWatchSeen: () => void;
  /** La práctica se retomó y este es el ejercicio con el que se siguió. */
  resumed?: boolean;
}

type Confirm = 'hint' | 'solution' | null;
type Sheet = 'lesson' | 'alt' | null;

/** Un ejercicio de la práctica: se vuelve a montar con cada ejercicio nuevo, así el campo empieza en blanco. */
export function ExerciseScreen({ session, view, topicId, content, plan, notice, onNotice, onView, onLearned, onFailure, hintAck, onBack, watchFor, onWatchSeen, resumed }: ExerciseScreenProps) {
  const navigate = useNavigate();
  const problem = view.problem;
  const meta = TOPIC_BY_ID.get(topicId);
  const seed = useMemo(() => problemSeed(problem), [problem]);
  const stopwatch = useStopwatch(problem);

  const [value, setValue] = useState<StudentAnswer | undefined>(undefined);
  const [res, setRes] = useState<SubmitResult | null>(null);
  const [hints, setHints] = useState<string[]>([]);
  const [solution, setSolution] = useState<SolutionStep[] | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [offerAlt, setOfferAlt] = useState(false);

  // Verificación de proceso.
  const [vValue, setVValue] = useState<StudentAnswer | undefined>(undefined);
  const [vMsg, setVMsg] = useState<string | null>(null);
  const [vDone, setVDone] = useState<{ passed: boolean; learned: boolean } | null>(null);
  /** Si la verificación se anuló y empezó otra, lo escrito no vale para la nueva. */
  const vSteps = view.verification?.steps;
  const [vFor, setVFor] = useState(vSteps);
  if (vSteps && vSteps !== vFor) {
    setVFor(vSteps);
    setVValue(undefined);
    setVMsg(null);
  }

  const verifying = view.phase === 'verifying' && !!view.verification;
  const complete = isAnswerComplete(problem.answer, value);
  const answering = view.phase === 'answering';
  const vStep = view.verification?.steps[view.verification.current];
  const vComplete = vStep ? isAnswerComplete(vStep.answer, vValue) : false;

  useE2EExercise(verifying && vStep ? { ...problem, answer: vStep.answer } : problem, (a) => {
    if (verifying) setVValue(a);
    else setValue(a);
  });

  const refresh = () => onView(session.getView());

  // Fase de la pantalla: al cambiar, los botones que aparecen ignoran el doble toque.
  const step = `${view.phase}|${res?.outcome ?? ''}|${view.verification?.current ?? ''}|${vDone ? 1 : 0}`;
  const guard = useTapGuard(step);

  const submit = () => {
    if (!answering || !complete || value === undefined) return;
    // Tras un «casi», un segundo toque en «Listo» reenviaría lo mismo y gastaría el reintento.
    if (res?.outcome === 'almost' && guard.isBlocked()) return;
    const r = session.submit(value, { elapsedMs: stopwatch.elapsedMs() });
    onNotice(false);
    if (r.outcome === 'ignored') return;
    if (r.outcome === 'voided') {
      onNotice(true);
      refresh();
      return;
    }
    setRes(r);
    if (r.outcome === 'incorrect') {
      setSolution(r.solution ?? problem.solution);
      if (onFailure() && plan.afterFirstFailure.length > 0) setOfferAlt(true);
    }
    refresh();
    if (r.outcome === 'correct' && r.learned) onLearned();
  };

  const takeHint = () => {
    const h = session.hint();
    if (h !== null) setHints((l) => [...l, h]);
    onNotice(false);
    refresh();
  };
  const askHint = () => {
    if (hintAck.current || view.challenge) takeHint();
    else setConfirm('hint');
  };

  const showSolution = () => {
    const steps = session.showSolution();
    setSolution(steps);
    if (view.phase === 'answering') {
      setRes({ outcome: 'incorrect', credited: false, verificationRequired: false, learned: false, fastTrack: false, solution: steps });
      if (onFailure() && plan.afterFirstFailure.length > 0) setOfferAlt(true);
    }
    onNotice(false);
    refresh();
  };

  const next = () => {
    onNotice(false);
    onView(session.next());
  };

  const submitVerification = () => {
    if (!verifying || !vComplete || vValue === undefined) return;
    const r = session.submitVerificationStep(vValue);
    if (r.outcome === 'invalid') {
      setVMsg(r.message ?? 'No pudimos leer tu respuesta; revísala e inténtalo de nuevo.');
      return;
    }
    setVMsg(null);
    setVValue(undefined);
    if (r.done) setVDone({ passed: !!r.passed, learned: !!r.learned });
    refresh();
  };

  const finishVerification = () => {
    if (vDone?.learned) {
      onLearned();
      return;
    }
    next();
  };

  const suggestion = res?.suggestion ?? view.suggestion ?? undefined;
  const outcome = res?.outcome;
  const solutionVisible = solution !== null;
  const inFeedback = !answering && !verifying && !vDone;
  const showSolutionBtn = inFeedback && !solutionVisible;
  const guidedNext = outcome === 'incorrect' && !!(res?.guidedNext || view.lastResult?.guidedNext);
  const offerGuided = outcome === 'incorrect' && !guidedNext && view.canGuide;

  /* --------------------------------- acciones -------------------------------- */
  let actions: ReactNode;
  if (vDone) {
    actions = (
      <Button size="lg" block onClick={finishVerification}>
        Continuar
      </Button>
    );
  } else if (verifying) {
    actions = (
      <Button size="lg" block onClick={submitVerification} disabled={!vComplete}>
        {view.verification && view.verification.current + 1 >= view.verification.steps.length ? 'Terminar' : 'Continuar'}
      </Button>
    );
  } else if (answering) {
    const hintsLeft = view.hintsTotal - view.hintsUsed;
    actions = (
      <div className={s.row}>
        <Button variant="secondary" className={s.rowSide} onClick={askHint} disabled={hintsLeft <= 0} aria-label="Pista" title={hintsLeft > 0 ? `Pista (quedan ${hintsLeft})` : 'No quedan pistas'}>
          <Lightbulb size={20} aria-hidden={true} />
        </Button>
        <Button variant="secondary" className={s.rowSide} aria-label="Ver solución" onClick={() => setConfirm('solution')}>
          Solución
        </Button>
        <Button className={s.rowMain} onClick={submit} disabled={!complete}>
          Comprobar
        </Button>
      </div>
    );
  } else {
    actions = (
      <div className={s.row}>
        {showSolutionBtn && (
          <Button variant="secondary" onClick={showSolution}>
            Ver solución
          </Button>
        )}
        {offerGuided && (
          <Button
            variant="secondary"
            aria-label="Hacer uno paso a paso"
            onClick={() => {
              onNotice(false);
              onView(session.startGuided());
            }}
          >
            Paso a paso
          </Button>
        )}
        <Button className={s.rowMain} size="lg" onClick={next}>
          {guidedNext ? 'Vamos paso a paso' : outcome === 'incorrect' ? 'Intentar otro' : 'Siguiente'}
        </Button>
      </div>
    );
  }

  /* ---------------------------------- cuerpo --------------------------------- */
  let body: ReactNode;
  if (vDone) {
    body = (
      <FeedbackPanel
        verdict="info"
        message={
          vDone.passed
            ? 'Gracias: así confirmamos tu avance. Seguimos.'
            : 'Esta vez no pudimos confirmar el proceso completo. No pasa nada: sigue practicando y lo intentaremos de nuevo más adelante.'
        }
      />
    );
  } else if (verifying && view.verification) {
    body = (
      <>
        <VerificationBody key={objectKey(view.verification.steps)} view={view.verification} value={vValue} onChange={(v) => { setVValue(v); setVMsg(null); }} onSubmit={submitVerification} />
        {vMsg && <FeedbackPanel verdict="invalid" message={vMsg} />}
      </>
    );
  } else {
    const credited = (view.lastResult ?? res)?.credited ?? false;
    body = (
      <>
        <ProblemCard
          problem={problem}
          value={value}
          onChange={(v) => {
            setValue(v);
            if (res && (res.outcome === 'invalid' || res.outcome === 'almost')) setRes(null);
          }}
          seed={seed}
          disabled={!answering}
          result={!answering || res?.outcome === 'almost' ? res?.check : undefined}
          onSubmit={submit}
        />
        {answering && hints.length > 0 && (
          <div className={s.hintCard} aria-label="Pistas">
            <span className={s.hintTitle}>
              <Lightbulb size={18} aria-hidden={true} /> Pista {hints.length} de {view.hintsTotal}
            </span>
            <RichTextView text={hints[hints.length - 1]!} />
            <span className={s.noteInline}>{view.challenge ? 'Los retos no cambian tu dominio.' : 'Con pista, este ejercicio ya no suma a tu dominio.'}</span>
          </div>
        )}
        {answering && res?.outcome === 'almost' && <FeedbackPanel verdict="almost" message={res.message} />}
        {answering && res?.outcome === 'invalid' && <FeedbackPanel verdict="invalid" message={res.message} />}
        {!answering && outcome === 'correct' && (
          <FeedbackPanel
            verdict="correct"
            message={
              view.challenge
                ? 'Reto superado. Los retos no cambian tu dominio.'
                : view.mastered && !res?.learned
                  ? 'Este tema ya quedó confirmado en esta práctica.'
                  : credited
                    ? 'Este acierto suma a tu dominio.'
                    : view.hintsUsed > 0
                      ? 'Usaste una pista, así que este acierto no suma al dominio.'
                      : 'Este acierto no sumó al dominio esta vez.'
            }
          />
        )}
        {!answering && outcome === 'incorrect' && !view.solutionShown && (
          <FeedbackPanel verdict="incorrect" message={afterFailure(res?.message)}>
            {res?.slip && <p>Fue un descuido: conservas parte de tu avance.</p>}
          </FeedbackPanel>
        )}
        {!answering && outcome === 'incorrect' && view.solutionShown && (
          <FeedbackPanel verdict="info" message={view.challenge ? 'Aquí tienes la solución. Los retos no afectan tu dominio.' : 'Aquí tienes la solución. Este ejercicio cuenta como fallo; con el siguiente puedes retomar el ritmo.'} />
        )}
        {solution && (
          <section className={s.solution} aria-label="Solución">
            <h3 className={s.solutionTitle}>Así se resuelve</h3>
            <SolutionSteps steps={solution} mode="read" reveal="progressive" />
            <AnswerReveal answer={problem.answer} latex={problem.answerLatex} />
          </section>
        )}
        {!answering && outcome === 'incorrect' && suggestion && (
          <section className={s.offer} aria-label="Sugerencia">
            {suggestion.kind === 'reread' ? (
              <>
                <span className={s.offerTitle}>Quizá ayude repasar la lección antes de seguir.</span>
                <Button variant="secondary" onClick={() => setSheet('lesson')} disabled={!content}>
                  Volver a la lección
                </Button>
              </>
            ) : (
              <>
                <span className={s.offerTitle}>Un tema previo podría estar flojo: conviene reforzarlo.</span>
                <Button variant="secondary" onClick={() => navigate(lessonPath(suggestion.topicId))}>
                  Ir a «{TOPIC_BY_ID.get(suggestion.topicId)?.title ?? suggestion.topicId}»
                </Button>
              </>
            )}
          </section>
        )}
        {!answering && outcome === 'incorrect' && offerAlt && !suggestion && content && (
          <section className={s.offer} aria-label="Otra explicación">
            <span className={s.offerTitle}>¿Quieres ver el tema explicado de otra forma?</span>
            <Button variant="secondary" onClick={() => setSheet('alt')}>
              Ver otra explicación
            </Button>
          </section>
        )}
        {!answering && <ReportButton problemRef={view.ref} answer={value ?? null} />}
      </>
    );
  }

  return (
    <>
      <ExerciseLayout
        title={meta?.title ?? 'Práctica'}
        onBack={onBack}
        topActions={
          <IconButton label="Lección" icon={<BookOpen size={22} aria-hidden={true} />} onClick={() => setSheet('lesson')} disabled={!content} />
        }
        progress={{
          value: Math.min(1, view.streak / Math.max(1, view.target)),
          label: 'Dominio del tema',
          text: view.challenge ? 'Modo reto · no afecta tu dominio' : `Dominio: ${view.streak} de ${view.target} aciertos seguidos`,
        }}
        // Un solo aviso de peso arriba: la anulación manda sobre el consejo; «seguimos» es una línea breve.
        banner={
          notice ? (
            <FeedbackPanel verdict="voided" message={VOIDED_MESSAGE} />
          ) : (
            <>
              {resumed && answering && (
                <p className={s.resumed} role="status">
                  Seguimos donde te quedaste.
                </p>
              )}
              {watchFor && (
                <aside className={s.watch} aria-label="Ojo con esto">
                  <strong>Ojo con esto</strong>
                  <RichTextView text={watchFor.tip} />
                  <Button variant="secondary" onClick={onWatchSeen}>
                    Entendido
                  </Button>
                </aside>
              )}
            </>
          )
        }
        actions={actions}
        step={step}
      >
        {body}
      </ExerciseLayout>

      <Dialog
        open={confirm === 'hint'}
        title="¿Quieres una pista?"
        confirmLabel="Ver la pista"
        cancelLabel="Ahora no"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          hintAck.current = true;
          setConfirm(null);
          takeHint();
        }}
      >
        Si usas una pista, este ejercicio ya no contará para tu dominio, aunque lo resuelvas bien.
      </Dialog>
      <Dialog
        open={confirm === 'solution'}
        title="¿Ver la solución?"
        confirmLabel="Ver solución"
        cancelLabel="Seguir intentando"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          showSolution();
        }}
      >
        {view.challenge
          ? 'Los retos no afectan tu dominio, así que puedes verla con tranquilidad.'
          : 'Este ejercicio contará como un fallo y tu racha de aciertos volverá a cero. Después te damos otro para retomar el ritmo.'}
      </Dialog>
      {content && (
        <LessonSheet
          open={sheet !== null}
          onClose={() => setSheet(null)}
          title={sheet === 'alt' ? 'Otra forma de verlo' : 'Lección'}
          topicId={topicId}
          content={content}
          plan={plan}
          stages={sheet === 'alt' ? plan.afterFirstFailure : undefined}
        />
      )}
    </>
  );
}
