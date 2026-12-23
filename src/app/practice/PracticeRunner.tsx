import { Lock, ShieldQuestion, Sparkles, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EngineError, type TopicSession, type TopicSessionView } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Chip, Dialog, EmptyState, Spinner } from '@/ui';
import { useBackHandler } from '../backHandler';
import { useEngine, useSnapshot, useTopicContent } from '../engine';
import { useExerciseGuard } from '../integrity';
import { missingPrereqs } from '../lesson/LessonScreen';
import { STATUS_LABEL, STATUS_TONE, lessonPath } from '../lesson/status';
import { flushUsage } from '../lesson/usage';
import { ExerciseLayout } from '../problem';
import { ExerciseScreen } from './ExerciseScreen';
import { FullScreen, StateScreen, useGoBack } from './FullScreen';
import { GuidedScreen } from './GuidedScreen';
import { LearnedView } from './LearnedView';
import { objectKey } from './keys';
import s from './practice.module.css';
import ls from '../lesson/lesson.module.css';

type Boot =
  | { kind: 'loading' }
  | { kind: 'ready'; session: TopicSession }
  | { kind: 'error'; code: 'locked' | 'check-required' | 'unavailable' | 'unknown-topic' | 'other'; message: string };

/** Respuestas que se eligen o se acomodan: ahí un descuido de signo o de coeficiente no puede ocurrir. */
const NO_WORK: ReadonlySet<string> = new Set(['choice', 'multichoice', 'order']);

/** Práctica de un tema sobre `engine.startTopic`. */
export function PracticeRunner({ topicId }: { topicId: string }) {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const meta = TOPIC_BY_ID.get(topicId);
  const contentState = useTopicContent(topicId);
  const content = contentState.status === 'ready' ? contentState.content : null;

  const [boot, setBoot] = useState<Boot>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<TopicSessionView | null>(null);
  const [notice, setNotice] = useState(false);
  const [learned, setLearned] = useState<{ fast: boolean } | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [watchSeen, setWatchSeen] = useState(false);
  /** Número del ejercicio con el que se retomó una práctica a medias (null si empezó de cero). */
  const resumedAt = useRef<number | null>(null);
  /** Ejercicio en el que sale el aviso de hábito: el primero donde ese descuido puede ocurrir. */
  const watchAt = useRef<number | null>(null);
  const sessionRef = useRef<TopicSession | null>(null);
  const before = useRef<{ status: Record<string, string>; learned: boolean } | null>(null);
  const failures = useRef(0);
  const hintAck = useRef(false);
  const plan = useMemo(() => engine.planLesson(topicId), [engine, topicId]);

  useEffect(() => {
    let alive = true;
    let mine: TopicSession | null = null;
    setBoot({ kind: 'loading' });
    const snapNow = engine.getSnapshot();
    before.current = { status: { ...snapNow.status }, learned: snapNow.status[topicId] === 'learned' || snapNow.status[topicId] === 'mastered' };
    engine.startTopic(topicId).then(
      (sess) => {
        if (!alive) {
          sess.finish();
          return;
        }
        mine = sess;
        sessionRef.current = sess;
        const first = sess.getView();
        resumedAt.current = first.resumed ? first.exerciseNumber : null;
        setView(first);
        setBoot({ kind: 'ready', session: sess });
      },
      (e: unknown) => {
        if (!alive) return;
        const code = e instanceof EngineError && ['locked', 'check-required', 'unavailable', 'unknown-topic'].includes(e.code) ? (e.code as 'locked') : 'other';
        setBoot({ kind: 'error', code, message: e instanceof Error ? e.message : String(e) });
      },
    );
    return () => {
      alive = false;
      if (mine) {
        // Se reporta la lección pendiente y se cierra la sesión (registra el resultado para el perfil).
        flushUsage(engine, topicId);
        mine.finish();
        if (sessionRef.current === mine) sessionRef.current = null;
      }
    };
  }, [engine, topicId, attempt]);

  // El ejercicio guiado no se califica: ni guardia ni confirmación al salir.
  const exerciseOpen = boot.kind === 'ready' && !!view && !learned && view.phase !== 'feedback' && view.phase !== 'guided';
  useExerciseGuard({
    active: exerciseOpen,
    onVoided: () => {
      setNotice(true);
      const sess = sessionRef.current;
      if (sess) setView(sess.getView());
    },
  });

  // Mientras el motor cambia cosas por su cuenta (anulaciones), se vuelve a leer la sesión.
  useEffect(() => {
    const sess = sessionRef.current;
    if (sess && boot.kind === 'ready' && !learned) setView((v) => (v && v.phase === 'feedback' ? v : sess.getView()));
  }, [snap.version, boot.kind, learned]);

  const back = useGoBack();
  // Se pregunta antes de salir si hay un ejercicio abierto o algo que resumir.
  const worthAsking = exerciseOpen || (!!view && !learned && view.tally.done > 0);
  const askExit = () => {
    if (worthAsking) setConfirmExit(true);
    else back();
  };
  useBackHandler(() => {
    if (boot.kind !== 'ready') return false;
    if (confirmExit) {
      setConfirmExit(false);
      return true;
    }
    if (worthAsking) {
      setConfirmExit(true);
      return true;
    }
    return false;
  }, boot.kind === 'ready');

  const onFailure = useCallback(() => {
    failures.current += 1;
    return failures.current === 1;
  }, []);

  /* ------------------------------ estados previos ----------------------------- */
  const title = meta?.title ?? 'Práctica';
  if (boot.kind === 'loading') {
    return (
<StateScreen title="Práctica">
      <div className={s.center} role="status">
        <Spinner size={36} label="Preparando la práctica" />
        <p>Preparando la práctica…</p>
      </div>
    </StateScreen>
    );
  }
  if (boot.kind === 'error') {
    if (boot.code === 'check-required') {
      return (
<StateScreen title="Práctica">
        <EmptyState
          icon={<ShieldQuestion size={28} aria-hidden={true} />}
          title="Toca una comprobación"
          text="Antes de aprender temas nuevos, hagamos una comprobación breve de lo que ya aprendiste. Así tu avance queda bien asentado."
          action={<Button onClick={() => navigate('/comprobacion')}>Hacer la comprobación</Button>}
        />
      </StateScreen>
    );
    }
    if (boot.code === 'locked') {
      const missing = missingPrereqs(topicId, snap);
      return (
<StateScreen title="Práctica">
        <div className={s.center}>
          <EmptyState
            icon={<Lock size={28} aria-hidden={true} />}
            title="Este tema aún está bloqueado"
            text={`Para practicar «${title}» primero aprende ${missing.length === 1 ? 'este tema' : 'estos temas'}:`}
          />
          <ul className={ls.prereqs}>
            {missing.map((p) => (
              <li key={p}>
                <Link className={ls.prereqLink} to={lessonPath(p)}>
                  <span>{TOPIC_BY_ID.get(p)?.title ?? p}</span>
                  <Chip tone={STATUS_TONE[snap.status[p] ?? 'locked']}>{STATUS_LABEL[snap.status[p] ?? 'locked']}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </StateScreen>
    );
    }
    if (boot.code === 'unavailable') {
      return (
<StateScreen title="Práctica">
        <EmptyState
          icon={<Sparkles size={28} aria-hidden={true} />}
          title="Próximamente"
          text={`La práctica de «${title}» todavía no está lista. Mientras tanto puedes avanzar con otros temas.`}
          action={<Button onClick={() => navigate('/mapa')}>Ir al mapa</Button>}
        />
      </StateScreen>
    );
    }
    return (
<StateScreen title="Práctica">
      <EmptyState
        icon={<TriangleAlert size={28} aria-hidden={true} />}
        title="No pudimos preparar la práctica"
        text="Inténtalo de nuevo en un momento."
        action={<Button onClick={() => setAttempt((n) => n + 1)}>Reintentar</Button>}
      />
    </StateScreen>
    );
  }
  if (!view) return null;
  const session = boot.session;

  /* --------------------------------- logro ----------------------------------- */
  if (learned) {
    const now = engine.getSnapshot();
    const b = before.current;
    const unlocked = Object.keys(now.status).filter((id) => b && b.status[id] === 'locked' && now.status[id] !== 'locked' && now.available[id] !== false);
    const nextId = now.next && now.next !== topicId && now.available[now.next] !== false ? now.next : null;
    return (
      <FullScreen>
        <ExerciseLayout title={title} actions={undefined}>
          <LearnedView
            title={title}
            fastTrack={learned.fast}
            reaffirm={!!b?.learned}
            onRate={(feel) => engine.rateTopic(topicId, feel)}
            unlocked={unlocked}
            nextId={nextId}
            onNext={() => nextId && navigate(lessonPath(nextId))}
            onHome={() => navigate('/inicio', { replace: true })}
            onChallenge={() => {
              session.setChallenge(true);
              setView(session.next());
              setNotice(false);
              setLearned(null);
            }}
          />
        </ExerciseLayout>
      </FullScreen>
    );
  }

  if (plan.watchFor && view.phase === 'answering' && !NO_WORK.has(view.problem.answer.kind)) watchAt.current ??= view.exerciseNumber;

  if (view.phase === 'guided') {
    return (
      <FullScreen>
        <GuidedScreen key={objectKey(view.problem)} session={session} view={view} topicId={topicId} onView={setView} onBack={back} />
      </FullScreen>
    );
  }

  return (
    <FullScreen>
      <ExerciseScreen
        key={objectKey(view.problem)}
        session={session}
        view={view}
        topicId={topicId}
        content={content}
        plan={plan}
        notice={notice}
        onNotice={setNotice}
        onView={setView}
        onLearned={() => setLearned({ fast: session.getView().fastTrack })}
        onFailure={onFailure}
        hintAck={hintAck}
        resumed={resumedAt.current === view.exerciseNumber}
        watchFor={!watchSeen && view.exerciseNumber === watchAt.current && view.phase === 'answering' ? plan.watchFor : null}
        onWatchSeen={() => setWatchSeen(true)}
        onBack={askExit}
      />
      <Dialog
        open={confirmExit}
        title="¿Salir de la práctica?"
        confirmLabel="Salir"
        cancelLabel="Seguir"
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => {
          setConfirmExit(false);
          back();
        }}
      >
        {view.tally.done > 0 && <SessionSummary view={view} />}
        <p>
          {view.phase === 'verifying'
            ? 'La comprobación queda pendiente: al volver seguirás con un ejercicio del mismo tipo y números nuevos. '
            : exerciseOpen
              ? 'El ejercicio en pantalla no se calificará. '
              : ''}
          Tu avance queda guardado.
        </p>
      </Dialog>
    </FullScreen>
  );
}

/** Resumen corto de la sesión al salir. */
function SessionSummary({ view }: { view: TopicSessionView }) {
  const { done, firstTry, minutes } = view.tally;
  const left = Math.max(0, view.target - view.streak);
  const min = Math.round(minutes);
  return (
    <p>
      En esta sesión: {done} {done === 1 ? 'ejercicio' : 'ejercicios'}, {firstTry} a la primera, en {min < 1 ? 'menos de 1' : min} min.{' '}
      {view.mastered || left === 0
        ? 'Este tema ya quedó confirmado.'
        : `Para dominar el tema te ${left === 1 ? 'falta 1 acierto seguido' : `faltan ${left} aciertos seguidos`}.`}
    </p>
  );
}
