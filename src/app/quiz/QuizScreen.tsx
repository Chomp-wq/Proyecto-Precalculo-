import { BookOpenCheck, Brain, CircleHelp, ClipboardList, LogOut, PauseCircle, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EngineError, type CheckSummary, type PlacementSummary, type QuizSession, type QuizView } from '@/core/engine';
import { isAnswerComplete } from '@/core/math';
import type { StudentAnswer } from '@/core/types';
import { COURSE_BY_ID, TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Card, Dialog, EmptyState, ProgressBar, Screen, Spinner, TopBar } from '@/ui';
import { useBackHandler } from '../backHandler';
import { useEngine, useSnapshot, useTrustedNow } from '../engine';
import { useExerciseGuard } from '../integrity';
import { studyBlock } from '../studyBlock';
import { StudyBlocked } from '../StudyBlocked';
import { ExerciseLayout, FeedbackPanel, ProblemCard, QuestionReviewList, TapGuard, problemSeed, useStopwatch } from '../problem';
import s from './quiz.module.css';

export type QuizKind = 'placement' | 'check';

export interface QuizScreenProps {
  /** `placement`: evaluación inicial (`/evaluacion`). `check`: comprobación de conocimiento (`/comprobacion`). */
  kind: QuizKind;
}

const CHECK_MAX = 15;

const TEXT = {
  placement: {
    title: 'Evaluación inicial',
    heading: 'Veamos qué ya sabes',
    lead: 'Unas preguntas para ubicarte en el mapa y que no repitas lo que ya dominas.',
    exit: 'Tu avance de la evaluación queda guardado y podrás continuar cuando quieras.',
  },
  check: {
    title: 'Comprobación',
    heading: 'Comprobemos lo que has aprendido',
    lead: 'Unas preguntas sobre temas que ya vimos y algunos que podrían estar cerca de tu nivel.',
    exit: 'Tu avance de la comprobación queda guardado y podrás continuar cuando quieras.',
  },
} as const;

type Phase = 'intro' | 'loading' | 'run' | 'error';

export function QuizScreen({ kind }: QuizScreenProps) {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const t = TEXT[kind];

  const [phase, setPhase] = useState<Phase>('intro');
  const [error, setError] = useState('');
  /** No falló nada: simplemente ahora no hay qué preguntar. */
  const [nothing, setNothing] = useState(false);
  const [view, setView] = useState<QuizView | null>(null);
  const [notice, setNotice] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const session = useRef<QuizSession | null>(null);
  /** true mientras se envía una respuesta: el motor ya cambió el contador pero aún no cargó la pregunta siguiente. */
  const sending = useRef(false);

  const resuming = kind === 'placement' ? snap.placement.asked > 0 || snap.placement.state === 'suspended' : snap.knowledgeCheck.inProgress;
  const max = kind === 'placement' ? (view?.total ?? snap.placement.max) : CHECK_MAX;

  const start = useCallback(async () => {
    setPhase('loading');
    try {
      const q = await (kind === 'placement' ? engine.startPlacement() : engine.startKnowledgeCheck());
      session.current = q;
      setView(q.getView());
      setPhase('run');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setNothing(e instanceof EngineError && e.code === 'unavailable');
      setPhase('error');
    }
  }, [engine, kind]);

  // El motor puede cambiar la pregunta por su cuenta (anulaciones, suspensión): se vuelve a leer.
  useEffect(() => {
    if (session.current && phase === 'run' && !sending.current) setView(session.current.getView());
  }, [snap.version, phase]);

  const active = phase === 'run' && !!view && !view.done && !view.suspended && !!view.problem;
  useExerciseGuard({
    active,
    onVoided: () => {
      setNotice(true);
      if (session.current) setView(session.current.getView());
    },
  });

  const asking = phase === 'run' && !!view && !view.done && !view.suspended;
  useBackHandler(() => {
    if (!asking) return false;
    setConfirmExit(true);
    return true;
  }, asking);

  const leave = () => navigate('/inicio', { replace: true });

  // Identidad estable por pregunta: al cambiar (siguiente o anulada) el campo empieza en blanco.
  const ids = useRef(new WeakMap<object, number>());
  const counter = useRef(0);
  const problemKey = (p: object) => {
    let id = ids.current.get(p);
    if (id === undefined) {
      id = ++counter.current;
      ids.current.set(p, id);
    }
    return id;
  };

  // Una comprobación nueva espera a la evaluación inicial y al simulacro; una ya abierta siempre se puede retomar.
  const block = kind === 'check' && !snap.knowledgeCheck.inProgress ? studyBlock(snap, 'la comprobación') : null;
  if (block && block.what !== 'review' && (phase === 'intro' || phase === 'error')) {
    return (
      <Screen top={<TopBar title={t.title} onBack={() => navigate(-1)} />}>
        <StudyBlocked block={block} />
      </Screen>
    );
  }

  if (phase === 'intro') {
    return (
      <Screen
        top={<TopBar title={t.title} onBack={() => navigate(-1)} />}
        bottom={
          <div className={s.sticky}>
            <Button size="lg" block onClick={() => void start()}>
              {resuming ? 'Continuar' : 'Empezar'}
            </Button>
          </div>
        }
      >
        <Intro kind={kind} max={max} resuming={resuming} answered={kind === 'placement' ? snap.placement.asked : 0} />
      </Screen>
    );
  }

  if (phase === 'loading') {
    return (
      <Screen top={<TopBar title={t.title} />}>
        <div className={s.center} role="status">
          <Spinner size={36} label="Preparando las preguntas" />
          <p>Preparando las preguntas…</p>
        </div>
      </Screen>
    );
  }

  if (phase === 'error' || !view) {
    return (
      <Screen top={<TopBar title={t.title} onBack={() => navigate(-1)} />}>
        <EmptyState
          title={nothing ? 'Nada que comprobar por ahora' : 'No pudimos preparar las preguntas'}
          text={error || 'Inténtalo de nuevo en un momento.'}
          action={<Button onClick={() => (nothing ? leave() : void start())}>{nothing ? 'Volver al inicio' : 'Reintentar'}</Button>}
        />
      </Screen>
    );
  }

  if (view.done) {
    return (
      <Screen
        top={<TopBar title={t.title} />}
        bottom={
          // Aparece donde estaban «No lo sé» y «Enviar»: un doble toque no debe saltarse el resultado.
          <TapGuard>
            <div className={s.sticky}>
              <Button size="lg" block onClick={leave}>
                {kind === 'placement' ? 'Ver mi ruta' : 'Continuar'}
              </Button>
            </div>
          </TapGuard>
        }
      >
        {kind === 'placement' ? <PlacementResult summary={view.summary as PlacementSummary | null} /> : <CheckResult summary={view.summary as CheckSummary | null} />}
      </Screen>
    );
  }

  if (view.suspended) {
    return (
      <Suspended
        title={t.title}
        resumeAfter={view.resumeAfter}
        onResume={async () => {
          const v = await session.current!.resume();
          setView(v);
        }}
        onLeave={leave}
      />
    );
  }

  return (
    <>
      <Question
        key={problemKey(view.problem!)}
        title={t.title}
        view={view}
        notice={notice}
        onDismissNotice={() => setNotice(false)}
        session={session.current!}
        sending={sending}
        onView={(v) => setView(v)}
        onBack={() => setConfirmExit(true)}
      />
      <Dialog
        open={confirmExit}
        title="¿Salir por ahora?"
        confirmLabel="Salir"
        cancelLabel="Seguir"
        onConfirm={() => {
          setConfirmExit(false);
          leave();
        }}
        onCancel={() => setConfirmExit(false)}
      >
        {t.exit}
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Introducción                                                        */
/* ------------------------------------------------------------------ */

function Intro({ kind, max, resuming, answered }: { kind: QuizKind; max: number; resuming: boolean; answered: number }) {
  const t = TEXT[kind];
  return (
    <div className={s.intro}>
      <div className={s.hero}>{kind === 'placement' ? <ClipboardList size={32} aria-hidden={true} /> : <BookOpenCheck size={32} aria-hidden={true} />}</div>
      <h2 className={s.title}>{resuming ? 'Retomemos donde te quedaste' : t.heading}</h2>
      <p className={s.lead}>
        {resuming && answered > 0 ? `Ya respondiste ${answered} preguntas. ` : ''}
        {t.lead}
      </p>
      <ul className={s.points}>
        <li className={s.point}>
          <span className={s.pointIcon}><ClipboardList size={20} aria-hidden={true} /></span>
          <span>
            <span className={s.pointTitle}>Como máximo {max} preguntas</span>
            <span className={s.pointText}>Puede terminar antes si ya tenemos una idea clara de tu nivel.</span>
          </span>
        </li>
        <li className={s.point}>
          <span className={s.pointIcon}><Brain size={20} aria-hidden={true} /></span>
          <span>
            <span className={s.pointTitle}>No hay calificación por pregunta</span>
            <span className={s.pointText}>No te diremos si acertaste. Lo que importa es el resultado completo.</span>
          </span>
        </li>
        <li className={s.point}>
          <span className={s.pointIcon}><CircleHelp size={20} aria-hidden={true} /></span>
          <span>
            <span className={s.pointTitle}>«No lo sé todavía» es una respuesta válida</span>
            <span className={s.pointText}>Úsala sin pena: adivinar te colocaría en temas para los que aún no estás listo.</span>
          </span>
        </li>
        <li className={s.point}>
          <span className={s.pointIcon}><LogOut size={20} aria-hidden={true} /></span>
          <span>
            <span className={s.pointTitle}>Si sales de la app, esa pregunta se anula</span>
            <span className={s.pointText}>Te daremos otra. Mantén Dominio abierto mientras respondes.</span>
          </span>
        </li>
        <li className={s.point}>
          <span className={s.pointIcon}><ShieldCheck size={20} aria-hidden={true} /></span>
          <span>
            <span className={s.pointTitle}>Puedes pausar y continuar después</span>
            <span className={s.pointText}>Tu avance se guarda automáticamente.</span>
          </span>
        </li>
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Pregunta                                                            */
/* ------------------------------------------------------------------ */

interface QuestionProps {
  title: string;
  view: QuizView;
  notice: boolean;
  onDismissNotice: () => void;
  session: QuizSession;
  sending: { current: boolean };
  onView: (v: QuizView) => void;
  onBack: () => void;
}

function Question({ title, view, notice, onDismissNotice, session, sending, onView, onBack }: QuestionProps) {
  const problem = view.problem!;
  const [value, setValue] = useState<StudentAnswer | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const stopwatch = useStopwatch(problem);

  const seed = useMemo(() => problemSeed(problem), [problem]);
  const complete = isAnswerComplete(problem.answer, value);

  const submit = async () => {
    if (busy || !complete || value === undefined) return;
    setBusy(true);
    sending.current = true;
    try {
      const r = await session.answer(value, { elapsedMs: stopwatch.elapsedMs() });
      if (r.invalid) setInvalid(true);
      else {
        setInvalid(false);
        onDismissNotice();
      }
      onView(r.view);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const skip = async () => {
    if (busy) return;
    setBusy(true);
    sending.current = true;
    try {
      onDismissNotice();
      setInvalid(false);
      onView(await session.skip());
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <ExerciseLayout
      title={title}
      onBack={onBack}
      progress={{
        value: view.total > 0 ? view.answered / view.total : 0,
        label: 'Avance de la evaluación',
        text: `${view.answered} de ${view.total}`,
      }}
      banner={notice ? <FeedbackPanel verdict="voided" /> : undefined}
      actions={
        <>
          <div className={s.actionsRowQ}>
            <Button variant="secondary" onClick={() => void skip()} disabled={busy}>
              No lo sé todavía
            </Button>
            <Button onClick={() => void submit()} disabled={!complete || busy} loading={busy}>
              Enviar
            </Button>
          </div>
        </>
      }
    >
      <ProblemCard problem={problem} value={value} onChange={(v) => { setValue(v); setInvalid(false); }} seed={seed} disabled={busy} onSubmit={() => void submit()} />
      {/* Mensaje genérico: en una evaluación no se da ninguna pista sobre la respuesta. */}
      {invalid && <FeedbackPanel verdict="invalid" />}
      <p className={s.skipHint}>Si no lo sabes, «No lo sé todavía» es una buena respuesta.</p>
    </ExerciseLayout>
  );
}

/* ------------------------------------------------------------------ */
/*  Suspendida                                                          */
/* ------------------------------------------------------------------ */

function Suspended({ title, resumeAfter, onResume, onLeave }: { title: string; resumeAfter: number | null; onResume: () => Promise<void>; onLeave: () => void }) {
  const now = useTrustedNow();
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const remaining = resumeAfter === null ? 0 : Math.max(0, resumeAfter - now());
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const [busy, setBusy] = useState(false);

  return (
    <Screen
      top={<TopBar title={title} />}
      bottom={
        <div className={s.sticky}>
          <Button
            size="lg"
            block
            disabled={remaining > 0}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onResume();
              } finally {
                setBusy(false);
              }
            }}
          >
            Continuar
          </Button>
          <Button variant="ghost" block onClick={onLeave}>
            Salir por ahora
          </Button>
        </div>
      }
    >
      <EmptyState
        icon={<PauseCircle size={32} aria-hidden={true} />}
        title="Hicimos una pausa"
        text="Saliste de la app varias veces mientras respondías, así que pausamos esta evaluación para que puedas retomarla con calma. Tu avance está guardado."
      />
      <Card tone="soft">
        <p role="status" aria-live="polite">
          {remaining > 0
            ? `Podrás continuar en ${mins > 0 ? `${mins} min ` : ''}${String(secs).padStart(2, '0')} s.`
            : 'Ya puedes continuar.'}
        </p>
      </Card>
    </Screen>
  );
}

/* ------------------------------------------------------------------ */
/*  Resúmenes                                                           */
/* ------------------------------------------------------------------ */

function PlacementResult({ summary }: { summary: PlacementSummary | null }) {
  const snap = useSnapshot();
  const courses = snap.courses.filter((c) => snap.goal.includes(c.course));
  return (
    <>
      <div className={s.intro}>
        <h2 className={s.title}>¡Listo! Ya sabemos dónde empezar</h2>
        <p className={s.lead}>Respondiste {summary?.asked ?? 0} preguntas. Este es tu punto de partida.</p>
      </div>
      <Card>
        <div className={s.stat}>
          <span className={s.statBig}>{summary?.mastered ?? 0}</span>
          <span className={s.statText}>
            {summary && summary.mastered === 1 ? 'tema que ya dominas' : 'temas que ya dominas'}
            {summary ? ` de ${summary.scope} en tu meta` : ''}
          </span>
        </div>
      </Card>
      <Card>
        <h3 className={s.sectionTitle}>Tu avance por curso</h3>
        <div className={s.rows}>
          {courses.length === 0 && <p className={s.statText}>Aún no hay cursos en tu meta.</p>}
          {courses.map((c) => {
            const title = COURSE_BY_ID.get(c.course)?.title ?? c.course;
            const done = c.counts.learned + c.counts.mastered;
            return (
              <div key={c.course} className={s.row}>
                <div className={s.rowHead}>
                  <span>{title}</span>
                  <span>{Math.round(c.counts.pct)} %</span>
                </div>
                <ProgressBar value={c.counts.pct / 100} label={`${title}: ${Math.round(c.counts.pct)} por ciento`} tone="success" />
                <span className={s.rowSub}>
                  {done} de {c.counts.total} temas
                </span>
              </div>
            );
          })}
        </div>
      </Card>
      <QuestionReviewList questions={summary?.questions ?? []} />
    </>
  );
}

function CheckResult({ summary }: { summary: CheckSummary | null }) {
  const review = Object.entries(summary?.byTopic ?? {}).filter(([, v]) => v === 'review').map(([id]) => TOPIC_BY_ID.get(id)?.title ?? id);
  const found = Object.entries(summary?.byTopic ?? {}).filter(([, v]) => v === 'discovered').map(([id]) => TOPIC_BY_ID.get(id)?.title ?? id);
  return (
    <>
      <div className={s.intro}>
        <h2 className={s.title}>Comprobación terminada</h2>
        <p className={s.lead}>Respondiste {summary?.asked ?? 0} preguntas.</p>
      </div>
      <Card>
        <div className={s.triple}>
          <div className={s.tile}>
            <span className={s.tileNum}>{summary?.confirmed ?? 0}</span>
            <span className={s.tileText}>confirmados</span>
          </div>
          <div className={s.tile}>
            <span className={s.tileNum}>{summary?.toReview ?? 0}</span>
            <span className={s.tileText}>por repasar</span>
          </div>
          <div className={s.tile}>
            <span className={s.tileNum}>{summary?.discovered ?? 0}</span>
            <span className={s.tileText}>descubiertos</span>
          </div>
        </div>
      </Card>
      {review.length > 0 && (
        <Card>
          <h3 className={s.sectionTitle}>Conviene repasar</h3>
          <ul className={s.topicList}>
            {review.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Card>
      )}
      {found.length > 0 && (
        <Card>
          <h3 className={s.sectionTitle}>Descubrimos que ya dominas</h3>
          <ul className={s.topicList}>
            {found.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Card>
      )}
      <QuestionReviewList questions={summary?.questions ?? []} />
    </>
  );
}
