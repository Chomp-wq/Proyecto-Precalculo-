import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import type { Engine, MockSession, MockView } from '@/core/engine';
import { shuffledOrder } from '@/content-ui/input/answer';
import { isAnswerComplete } from '@/core/math';
import type { StudentAnswer } from '@/core/types';
import { Button, Dialog, EmptyState, Screen, Spinner, TopBar, cx } from '@/ui';
import { useBackHandler } from '../backHandler';
import { useEngine, useSnapshot } from '../engine';
import { useExerciseGuard } from '../integrity';
import { useE2EExercise } from '../practice/e2e';
import { ExerciseLayout, FeedbackPanel, ProblemCard, problemSeed } from '../problem';
import { MOCK_LIMIT_SETTING } from './mockLimit';
import { MockResults } from './MockResults';
import s from './exam.module.css';
import { useSaveBeforeHidden } from './useSaveBeforeHidden';

/** Tras cambiar de pregunta se ignoran los toques este tiempo (un doble toque no contesta la siguiente). */
export const TAP_LOCK_MS = 400;
const TICK_MS = 500;
/** Con esto o menos en el reloj, lo escrito se guarda solo (deja margen para varios avisos del reloj). */
const AUTOSAVE_MS = 2000;
/** El último resultado, para poder volver a las soluciones después de abrir un tema. */
const lastResult = new WeakMap<Engine, MockView>();

const questionKey = (v: MockView) => `${v.current}|${v.voided}|${v.locked}|${v.problem?.variant}|${v.problem?.statement}`;
const CLOSED = 'Esta respuesta se cerró porque saliste de la app.';

/** Simulacro de examen (`/examen/simulacro`). */
export function MockScreen() {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const session = useRef<MockSession | null>(null);
  const [view, setView] = useState<MockView | null>(() => {
    const cached = lastResult.get(engine);
    return !snap.mockInProgress && cached?.summary && cached.summary.at === snap.mocks[0]?.at ? cached : null;
  });
  const [wanted] = useState(() => snap.mockInProgress);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState(false);
  const voided = useRef(0);
  /** Cuándo apareció la pregunta actual (-inf en la primera: ahí no hay doble toque que evitar). */
  const shown = useRef({ key: '', at: -Infinity });

  const show = (v: MockView) => {
    if (v.voided > voided.current) setNotice(true);
    voided.current = v.voided;
    if (v.done) lastResult.set(engine, v);
    setView(v);
  };
  const refresh = () => {
    if (session.current) show(session.current.getView());
  };

  useEffect(() => {
    if (!wanted) return;
    let alive = true;
    lastResult.delete(engine);
    // Con uno a medias, el motor lo retoma e ignora estas opciones.
    engine.startMock({ units: [], count: 5, minutes: null }).then(
      (m) => {
        if (!alive) return;
        session.current = m;
        show(m.getView());
      },
      (e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)),
    );
    return () => {
      alive = false;
    };
  }, [engine, wanted, attempt]);

  const running = !!view && !view.done;

  // El reloj avanza en el motor: hay que volver a preguntar (también cuando algo cambia allá).
  useEffect(() => {
    if (!running) return;
    refresh();
    const id = setInterval(refresh, TICK_MS);
    return () => clearInterval(id);
  }, [running, snap.version]);

  useExerciseGuard({
    active: running && !!view.problem,
    onVoided: () => {
      setNotice(true);
      refresh();
    },
  });

  const leaveScreen = () => {
    lastResult.delete(engine);
    navigate('/examen', { replace: true });
  };

  if (view?.done) return <MockResults view={view} onClose={leaveScreen} />;

  if (error) {
    return (
      <Screen top={<TopBar title="Simulacro" onBack={leaveScreen} />}>
        <EmptyState
          title="No pudimos abrir el simulacro"
          text={error}
          action={
            <Button
              onClick={() => {
                setError('');
                setAttempt((n) => n + 1);
              }}
            >
              Reintentar
            </Button>
          }
        />
      </Screen>
    );
  }

  if (!view?.problem) {
    if (!wanted) return <Navigate to="/examen" replace />;
    return (
      <Screen top={<TopBar title="Simulacro" />}>
        <div className={s.center} role="status">
          <Spinner size={36} label="Preparando el simulacro" />
        </div>
      </Screen>
    );
  }

  const key = questionKey(view);
  if (key !== shown.current.key) shown.current = { key, at: shown.current.key ? performance.now() : -Infinity };

  return (
    <Question
      key={key}
      view={view}
      session={session.current!}
      notice={notice}
      onDismissNotice={() => setNotice(false)}
      onView={show}
      onLeave={leaveScreen}
      limit={engine.getSetting<number | null>(MOCK_LIMIT_SETTING) ?? null}
      shownAt={shown.current.at}
    />
  );
}

interface QuestionProps {
  view: MockView;
  session: MockSession;
  notice: boolean;
  onDismissNotice: () => void;
  onView: (v: MockView) => void;
  onLeave: () => void;
  limit: number | null;
  shownAt: number;
}

function Question({ view, session, notice, onDismissNotice, onView, onLeave, limit, shownAt }: QuestionProps) {
  const problem = view.problem!;
  const [value, setValue] = useState<StudentAnswer | undefined>(view.answer ?? undefined);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'finish' | 'leave' | null>(null);
  const strip = useRef<HTMLDivElement>(null);

  const complete = isAnswerComplete(problem.answer, value);
  const dirty = complete && JSON.stringify(value) !== JSON.stringify(view.answer);
  const answered = view.items.filter((i) => i.answered).length;
  const missing = view.total - answered;
  const allClosed = view.items.every((i) => i.locked);
  /** La siguiente que todavía se puede contestar o cambiar (-1 si no hay otra). */
  const nextOpen = () => {
    for (let k = 1; k < view.total; k++) {
      const i = (view.current + k) % view.total;
      if (!view.items[i].locked) return i;
    }
    return -1;
  };
  const locked = () => performance.now() - shownAt < TAP_LOCK_MS;

  const change = (v: StudentAnswer) => {
    if (locked()) return;
    setValue(v);
    setInvalid(null);
  };
  useE2EExercise(problem, setValue);

  // Al vencer el tiempo se califica lo que hay en el motor: lo escrito completo se guarda justo antes.
  // Una respuesta ya guardada no se cambia sola (la edición podría estar a medias).
  const lastCall = view.leftMs !== null && view.leftMs <= AUTOSAVE_MS && view.answer === null;
  useEffect(() => {
    if (!lastCall || !dirty) return;
    const r = session.answer(value!);
    // Guardar pasa a otra pregunta: se regresa a esta.
    if (!r.invalid) onView(session.goTo(view.current));
  }, [lastCall, dirty, value]);
  // Al salir, lo escrito completo no se pierde: se guarda antes de que el motor se entere, y ahí se cierra.
  const engine = useEngine();
  useSaveBeforeHidden(engine, () => {
    if (view.locked || !dirty || view.answer !== null) return;
    // Un orden que nadie ha movido no es una respuesta escrita.
    const spec = problem.answer;
    if (spec.kind === 'order' && JSON.stringify(value) === JSON.stringify(shuffledOrder(spec.items.length, problemSeed(problem), 'order'))) return;
    // Solo si la sesión sigue en esta misma pregunta (dos avisos seguidos no contestan la que sigue).
    if (questionKey(session.getView()) !== questionKey(view)) return;
    // Guardar pasa a otra pregunta: se regresa a esta, que es la que se va a cerrar.
    if (!session.answer(value!).invalid) session.goTo(view.current);
  });
  const lastMinute = view.leftMs !== null && view.leftMs <= 60_000;

  useEffect(() => {
    strip.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, []);

  useBackHandler(() => {
    setConfirm('leave');
    return true;
  });

  /** Guarda lo escrito. Devuelve false si no se pudo leer (y deja el aviso). */
  const save = (): boolean => {
    if (!dirty) return true;
    const r = session.answer(value!);
    if (r.invalid) {
      setInvalid(r.message ?? 'No pudimos leer tu respuesta; revísala.');
      return false;
    }
    onDismissNotice();
    onView(r.view);
    return true;
  };

  const next = () => {
    if (view.locked) {
      const i = nextOpen();
      if (i >= 0) go(i);
      return;
    }
    if (locked() || !complete) return;
    if (dirty) save();
    else onView(session.goTo((view.current + 1) % view.total));
  };

  const go = (i: number) => {
    if (locked() || i === view.current || !save()) return;
    onDismissNotice();
    onView(session.goTo(i));
  };

  const askFinish = () => {
    if (locked() || !save()) return;
    // Guardar pasa a otra pregunta: se regresa a esta para que el diálogo no se pierda con ella.
    onView(session.goTo(view.current));
    setConfirm('finish');
  };

  return (
    <>
      <ExerciseLayout
        title="Simulacro"
        onBack={() => setConfirm('leave')}
        topActions={view.leftMs === null ? undefined : <Clock leftMs={view.leftMs} limit={limit} />}
        progress={{ value: answered / view.total, label: 'Preguntas contestadas', text: `Pregunta ${view.current + 1} de ${view.total}` }}
        banner={
          <>
            {lastMinute && (
              <p className={s.hurry}>
                {view.answer !== null && dirty
                  ? 'Queda menos de 1 minuto: guarda tu cambio.'
                  : 'Queda menos de 1 minuto. Si se acaba el tiempo, se califica lo que esté completo.'}
              </p>
            )}
            {notice && (
              <FeedbackPanel
                verdict="voided"
                title="Saliste de la app"
                message="Lo que ya habías contestado quedó cerrado y lo que viste sin contestar sale con otros números."
              />
            )}
            <nav className={s.strip} ref={strip} aria-label="Preguntas">
              {view.items.map((it, i) => (
                <button
                  key={i}
                  type="button"
                  className={cx(s.dot, it.answered && s.dotDone, it.locked && s.dotLocked)}
                  aria-current={i === view.current ? 'step' : undefined}
                  aria-label={`Pregunta ${i + 1}, ${it.locked ? 'cerrada' : it.answered ? 'contestada' : 'pendiente'}`}
                  onClick={() => go(i)}
                >
                  {i + 1}
                </button>
              ))}
            </nav>
            {/* Arriba del enunciado: con preguntas largas, abajo quedaría fuera de la vista. */}
            {view.locked && (
              <p className={s.closed} role="status">
                {CLOSED}
                {allClosed && ' Todas tus respuestas están cerradas: ya puedes terminar.'}
              </p>
            )}
          </>
        }
        actions={
          <div className={s.pair}>
            <Button variant={allClosed ? 'primary' : 'secondary'} onClick={askFinish}>
              Terminar
            </Button>
            {!view.locked ? (
              <Button onClick={next} disabled={!complete}>
                Guardar y seguir
              </Button>
            ) : (
              nextOpen() >= 0 && <Button onClick={next}>Siguiente pregunta</Button>
            )}
          </div>
        }
      >
        <ProblemCard
          problem={problem}
          value={value}
          onChange={change}
          seed={problemSeed(problem)}
          onSubmit={next}
          readOnly={view.locked}
          noScratch={view.locked}
        />
        {invalid && <FeedbackPanel verdict="invalid" message={invalid} />}
        {!view.locked && view.answer !== null && !dirty && !invalid && <p className={s.muted}>Respuesta guardada. Puedes cambiarla antes de terminar.</p>}
      </ExerciseLayout>
      <Dialog
        open={confirm === 'finish'}
        title="¿Terminar el simulacro?"
        confirmLabel="Terminar"
        cancelLabel="Seguir"
        onConfirm={() => {
          setConfirm(null);
          onView(session.finish());
        }}
        onCancel={() => setConfirm(null)}
      >
        {missing === 0
          ? 'Contestaste todas. Al terminar se califican y ya no podrás cambiarlas.'
          : `Te ${missing === 1 ? 'falta 1 pregunta' : `faltan ${missing} preguntas`} por contestar. ${missing === 1 ? 'Contará' : 'Contarán'} como sin respuesta.`}
      </Dialog>
      <Dialog
        open={confirm === 'leave'}
        title="¿Salir por ahora?"
        confirmLabel="Salir"
        cancelLabel="Seguir"
        onConfirm={() => {
          save();
          onLeave();
        }}
        onCancel={() => setConfirm(null)}
      >
        El simulacro queda guardado{view.leftMs === null ? '' : ', pero el reloj sigue corriendo'}. Mientras no lo termines, las lecciones y el formulario quedan en pausa.
      </Dialog>
    </>
  );
}

/** Reloj discreto: cambia de color en el último 10 % y solo se anuncia a los 5 y 1 minutos. */
function Clock({ leftMs, limit }: { leftMs: number; limit: number | null }) {
  const total = Math.max(0, Math.ceil(leftMs / 1000));
  const low = leftMs <= (limit ? limit * 6_000 : 60_000);
  const text = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  const announce = leftMs <= 60_000 ? 'Queda 1 minuto. Guarda tu respuesta.' : leftMs <= 300_000 ? 'Quedan 5 minutos.' : '';
  return (
    <>
      <span className={cx(s.clock, low && s.clockLow)} role="timer" aria-label={`Tiempo restante ${text}`}>
        {text}
      </span>
      <span className={s.srOnly} role="status">
        {announce}
      </span>
    </>
  );
}
