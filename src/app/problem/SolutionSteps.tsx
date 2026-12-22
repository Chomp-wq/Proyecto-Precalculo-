import { Pause, Play, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnswerInput, MathInputProvider, MathKeyboardDock, emptyAnswer } from '@/content-ui/input';
import { useMathInputApi } from '@/content-ui/input/context';
import { FigureView } from '@/content-ui/figures';
import { RichTextView, Tex } from '@/content-ui/richtext';
import { checkAnswer, isAnswerComplete } from '@/core/math';
import type { CheckResult, SolutionStep, StudentAnswer } from '@/core/types';
import * as tts from '@/platform/tts';
import { richTextToSpeech } from '@/platform/speech/latexToSpeech';
import { Button, EmptyState, cx } from '@/ui';
import { AnswerReveal } from './AnswerReveal';
import { FeedbackPanel } from './FeedbackPanel';
import s from './problem.module.css';

export type SolutionMode = 'read' | 'guided' | 'narrated';

export interface SolutionStepsProps {
  steps: SolutionStep[];
  /**
   *  - `read`: pasos numerados.
   *  - `guided`: los pasos con `ask` se vuelven preguntas (2 intentos, luego se muestra el resultado).
   *    Necesita un `MathInputProvider` + `MathKeyboardDock` por encima (`ExerciseLayout` los trae);
   *    si no hay, el componente pone los suyos.
   *  - `narrated`: como `read` progresivo, con botón de reproducir (voz) que resalta el paso que suena.
   */
  mode: SolutionMode;
  /** `'all'` (por omisión en `read`) o `'progressive'` con botón «Siguiente paso» (siempre en `guided` y `narrated`). */
  reveal?: 'all' | 'progressive';
  /** Semilla para barajar opciones de las preguntas (modo guiado). */
  seed?: number;
  /**
   * Se llama una vez cuando se vieron todos los pasos. `asked` = preguntas del modo guiado,
   * `correctFirstTry` = las acertadas al primer intento (0 y 0 en los otros modos).
   */
  onComplete?: (r: { asked: number; correctFirstTry: number }) => void;
}

/** Texto que se lee en voz alta para un paso. */
export function narrationOf(step: SolutionStep): string {
  return step.math ? `${step.text}\n\n$$${step.math}$$` : step.text;
}

function StepBody({ step }: { step: SolutionStep }) {
  return (
    <>
      <RichTextView text={step.text} />
      {step.math && (
        <div className={s.stepMath}>
          <Tex latex={step.math} display />
        </div>
      )}
      {step.figure && (
        <div className={s.figure}>
          <FigureView figure={step.figure} />
        </div>
      )}
    </>
  );
}

export function SolutionSteps(props: SolutionStepsProps) {
  const { steps, mode } = props;
  if (steps.length === 0) {
    return <EmptyState title="Sin pasos" text="Este ejercicio no trae una solución paso a paso." />;
  }
  if (mode === 'guided') return <GuidedSteps {...props} />;
  return <ReadSteps {...props} />;
}

/* ------------------------------------------------------------------ */
/*  read / narrated                                                     */
/* ------------------------------------------------------------------ */

function ReadSteps({ steps, mode, reveal, onComplete }: SolutionStepsProps) {
  const narrated = mode === 'narrated';
  const progressive = narrated || reveal === 'progressive';
  const [shown, setShown] = useState(progressive ? 1 : steps.length);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const canSpeak = narrated && tts.isAvailable();
  const alive = useRef(true);
  const run = useRef(0);
  const doneRef = useRef(false);
  const cb = useRef(onComplete);
  cb.current = onComplete;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      run.current++;
      if (narrated) tts.stop();
    };
  }, [narrated]);

  useEffect(() => {
    if (shown >= steps.length && !doneRef.current) {
      doneRef.current = true;
      cb.current?.({ asked: 0, correctFirstTry: 0 });
    }
  }, [shown, steps.length]);

  const stop = useCallback(() => {
    run.current++;
    tts.stop();
    setSpeaking(null);
  }, []);

  const playFrom = useCallback(
    (i: number) => {
      const id = ++run.current;
      const next = (k: number) => {
        if (!alive.current || id !== run.current) return;
        if (k >= steps.length) {
          setSpeaking(null);
          return;
        }
        setShown((n) => Math.max(n, k + 1));
        setSpeaking(k);
        void tts.speak(richTextToSpeech(narrationOf(steps[k]!)), {
          onEnd: () => {
            if (id === run.current) next(k + 1);
          },
          onInterrupted: () => {
            run.current++;
            setSpeaking(null);
          },
        });
      };
      next(i);
    },
    [steps],
  );

  const shownCount = Math.min(shown, steps.length);
  const speakingNow = speaking !== null;

  return (
    <div className={s.steps}>
      {canSpeak && (
        <div className={s.narrBar}>
          <Button
            variant="secondary"
            size="sm"
            icon={speakingNow ? <Pause size={18} aria-hidden={true} /> : <Play size={18} aria-hidden={true} />}
            onClick={() => (speakingNow ? stop() : playFrom(shownCount >= steps.length ? 0 : shownCount - 1))}
          >
            {speakingNow ? 'Detener' : 'Escuchar'}
          </Button>
          <span className={s.narrHint}>
            <Volume2 size={16} aria-hidden={true} /> Te leo cada paso en voz alta
          </span>
        </div>
      )}
      <ol className={s.stepList}>
        {steps.slice(0, shownCount).map((st, i) => (
          <li key={i} className={cx(s.step, speaking === i && s.stepSpeaking)} aria-current={speaking === i ? 'step' : undefined}>
            <span className={s.stepNum}>{i + 1}</span>
            <div className={s.stepBody}>
              <StepBody step={st} />
            </div>
          </li>
        ))}
      </ol>
      {progressive && shownCount < steps.length && (
        <Button variant="secondary" block onClick={() => setShown(shownCount + 1)}>
          Siguiente paso ({shownCount} de {steps.length})
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  guided                                                              */
/* ------------------------------------------------------------------ */

type AskState = { value: StudentAnswer | undefined; attempts: number; status: 'asking' | 'solved' | 'revealed'; message?: CheckResult };

const MAX_TRIES = 2;
const FRESH: AskState = { value: undefined, attempts: 0, status: 'asking' };

function GuidedSteps(props: SolutionStepsProps) {
  const api = useMathInputApi();
  if (api.scope === '') {
    return (
      <MathInputProvider>
        <GuidedInner {...props} />
        <MathKeyboardDock />
      </MathInputProvider>
    );
  }
  return <GuidedInner {...props} />;
}

function GuidedInner({ steps, seed = 0, onComplete }: SolutionStepsProps) {
  const [current, setCurrent] = useState(0);
  const [finished, setFinished] = useState(false);
  const [asks, setAsks] = useState<Record<number, AskState>>({});
  const stats = useRef({ asked: 0, correctFirstTry: 0 });
  const cb = useRef(onComplete);
  cb.current = onComplete;

  const step = steps[Math.min(current, steps.length - 1)]!;
  const ask = step.ask;
  const st: AskState | undefined = asks[current];
  const resolved = !ask || (st && st.status !== 'asking');

  const patch = (i: number, p: Partial<AskState>) =>
    setAsks((a) => ({ ...a, [i]: { ...(a[i] ?? FRESH), ...p } }));

  const submit = () => {
    if (!ask || finished) return;
    const value = st?.value ?? emptyAnswer(ask.answer, seed + current);
    if (!isAnswerComplete(ask.answer, value)) return;
    const result = checkAnswer(ask.answer, value);
    if (result.verdict === 'invalid') {
      patch(current, { message: result });
      return;
    }
    const attempts = (st?.attempts ?? 0) + 1;
    if (result.verdict === 'correct') {
      stats.current.asked++;
      if (attempts === 1) stats.current.correctFirstTry++;
      patch(current, { attempts, status: 'solved', message: result });
    } else if (attempts >= MAX_TRIES) {
      stats.current.asked++;
      patch(current, { attempts, status: 'revealed', message: result });
    } else {
      patch(current, { attempts, message: result });
    }
  };

  const advance = () => {
    if (current + 1 >= steps.length) {
      setFinished(true);
      cb.current?.({ ...stats.current });
    } else setCurrent(current + 1);
  };

  const lastIndex = finished ? steps.length - 1 : current;

  return (
    <div className={s.steps}>
      <ol className={s.stepList}>
        {steps.slice(0, lastIndex + 1).map((p, i) => {
          const active = i === current && !finished;
          const a = asks[i];
          const done = !p.ask || (a && a.status !== 'asking');
          return (
            <li key={i} className={cx(s.step, active && s.stepActive)}>
              <span className={s.stepNum}>{i + 1}</span>
              <div className={s.stepBody}>
                {p.ask && !done ? (
                  <>
                    <RichTextView text={p.ask.prompt} />
                    <div className={s.answer}>
                      <AnswerInput
                        spec={p.ask.answer}
                        value={a?.value}
                        onChange={(v) => patch(i, { value: v, message: undefined })}
                        seed={seed + i}
                        result={a?.message}
                        onSubmit={submit}
                      />
                    </div>
                    {a?.message && a.message.verdict !== 'correct' && (
                      <FeedbackPanel verdict={a.message.verdict} message={a.message.message}>
                        {a.message.verdict !== 'invalid' && <p className={s.fbNote}>Te queda {MAX_TRIES - a.attempts} intento.</p>}
                      </FeedbackPanel>
                    )}
                  </>
                ) : (
                  <>
                    {p.ask && a?.status === 'solved' && <FeedbackPanel verdict="correct" />}
                    {p.ask && a?.status === 'revealed' && (
                      <FeedbackPanel verdict="info" message="Veamos cómo sale este paso.">
                        <AnswerReveal answer={p.ask.answer} />
                      </FeedbackPanel>
                    )}
                    <StepBody step={p} />
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {!finished && (
        <div className={s.stepActions}>
          {ask && !resolved ? (
            <Button
              block
              onClick={submit}
              disabled={!isAnswerComplete(ask.answer, st?.value ?? emptyAnswer(ask.answer, seed + current))}
            >
              Comprobar
            </Button>
          ) : (
            <Button block variant="secondary" onClick={advance}>
              {current + 1 >= steps.length ? 'Terminar' : 'Siguiente paso'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
