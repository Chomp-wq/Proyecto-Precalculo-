import { CalendarClock, CheckCircle2, PauseCircle, Repeat } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ReviewSession, ReviewSummary, ReviewView } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Dialog, EmptyState, Spinner } from '@/ui';
import { useBackHandler } from '../backHandler';
import { useEngine, useSnapshot, useTrustedNow } from '../engine';
import { useExerciseGuard } from '../integrity';
import { lessonPath } from '../lesson/status';
import { FullScreen, StateScreen } from '../practice/FullScreen';
import { objectKey } from '../practice/keys';
import s from '../practice/practice.module.css';
import { describeWhen, nextDueAt } from './nextDue';
import { ReviewQuestion } from './ReviewQuestion';

type Phase = 'intro' | 'loading' | 'run' | 'error';

const titleOf = (id: string) => TOPIC_BY_ID.get(id)?.title ?? id;

/** Repaso espaciado: `/repaso`. */
export function ReviewRoute() {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const now = useTrustedNow();
  const [phase, setPhase] = useState<Phase>('intro');
  const [view, setView] = useState<ReviewView | null>(null);
  const [notice, setNotice] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const session = useRef<ReviewSession | null>(null);

  const start = async () => {
    setPhase('loading');
    try {
      const r = await engine.startReview();
      session.current = r;
      setView(r.getView());
      setPhase('run');
    } catch {
      setPhase('error');
    }
  };

  const asking = phase === 'run' && !!view && view.phase === 'answering';
  useExerciseGuard({
    active: asking,
    onVoided: () => {
      setNotice(true);
      if (session.current) setView(session.current.getView());
    },
  });
  useBackHandler(() => {
    if (!asking) return false;
    setConfirmExit(true);
    return true;
  }, asking);

  // El motor puede anular o suspender por su cuenta: se vuelve a leer.
  useEffect(() => {
    if (session.current && phase === 'run') setView((v) => (v && v.phase === 'done' ? v : session.current!.getView()));
  }, [snap.version, phase]);

  if (phase === 'loading') {
    return (
<StateScreen title="Repaso" nav="repaso">
      <div className={s.center} role="status">
        <Spinner size={36} label="Preparando el repaso" />
        <p>Preparando el repaso…</p>
      </div>
    </StateScreen>
    );
  }
  if (phase === 'error') {
    return (
<StateScreen title="Repaso" nav="repaso">
      <EmptyState title="No pudimos preparar el repaso" text="Inténtalo de nuevo en un momento." action={<Button onClick={() => void start()}>Reintentar</Button>} />
    </StateScreen>
    );
  }

  if (phase === 'intro') {
    const due = snap.dueReviews;
    if (due.length === 0) {
      const at = nextDueAt(engine, snap, now());
      return (
<StateScreen title="Repaso" nav="repaso">
        <div className={s.reviewIntro}>
          <EmptyState
            icon={<CheckCircle2 size={28} aria-hidden={true} />}
            title="Hoy no tienes repasos"
            text={
              at !== null
                ? `Tu próximo repaso será ${describeWhen(at, now())}.`
                : 'Cuando aprendas tu primer tema, programaremos su primer repaso para el día siguiente.'
            }
          />
          <section className={s.card} aria-label="Cómo funciona el repaso">
            <h2>¿Cómo funciona el repaso espaciado?</h2>
            <p>
              Un tema se olvida si no se vuelve a ver. Por eso, después de aprenderlo te lo preguntamos de nuevo justo antes de que se te escape: al día siguiente, luego a los pocos días, y cada vez con más tiempo entre un repaso y otro.
            </p>
            <p>Cada repaso es un solo ejercicio por tema, con retroalimentación al momento.</p>
          </section>
          <Button variant="secondary" block icon={<CalendarClock size={18} aria-hidden={true} />} onClick={() => navigate('/inicio')}>
            Volver al inicio
          </Button>
        </div>
      </StateScreen>
    );
    }
    const n = Math.min(due.length, 10);
    return (
<StateScreen title="Repaso" nav="repaso">
      <div className={s.reviewIntro}>
        <EmptyState
          icon={<Repeat size={28} aria-hidden={true} />}
          title={due.length === 1 ? 'Tienes 1 repaso listo' : `Tienes ${due.length} repasos listos`}
          text={`Haremos ${n === 1 ? 'un ejercicio' : `${n} ejercicios`}, uno por tema, para afianzar lo que ya aprendiste.`}
        />
        <section className={s.card} aria-label="Temas por repasar">
          <h2>Temas de hoy</h2>
          <ul className={s.list}>
            {due.slice(0, 10).map((id) => (
              <li key={id}>{titleOf(id)}</li>
            ))}
          </ul>
        </section>
        <Button size="lg" block onClick={() => void start()}>
          Empezar repaso
        </Button>
      </div>
    </StateScreen>
    );
  }

  /* --------------------------------- en curso -------------------------------- */
  const sess = session.current!;
  if (!view) return null;

  if (view.phase === 'done')
    return (
      <StateScreen title="Repaso" nav="repaso">
        <ReviewSummaryView summary={view.summary} onHome={() => navigate('/inicio', { replace: true })} />
      </StateScreen>
    );

  if (view.phase === 'suspended') {
    return (
<StateScreen title="Repaso" nav="repaso">
      <EmptyState
        icon={<PauseCircle size={28} aria-hidden={true} />}
        title="Hicimos una pausa"
        text="Saliste de la app varias veces mientras repasabas, así que pausamos el repaso unos minutos. Tu avance está guardado."
        action={<Button onClick={() => navigate('/inicio', { replace: true })}>Volver al inicio</Button>}
      />
    </StateScreen>
    );
  }

  return (
    <FullScreen>
      <ReviewQuestion
        key={objectKey(view.problem!)}
        session={sess}
        view={view}
        notice={notice}
        onNotice={setNotice}
        onView={setView}
        onBack={() => (asking ? setConfirmExit(true) : navigate('/inicio', { replace: true }))}
      />
      <Dialog
        open={confirmExit}
        title="¿Salir del repaso?"
        confirmLabel="Salir"
        cancelLabel="Seguir"
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => {
          setConfirmExit(false);
          navigate('/inicio', { replace: true });
        }}
      >
        El ejercicio en pantalla no se calificará. Tu avance queda guardado y podrás retomar el repaso.
      </Dialog>
    </FullScreen>
  );
}

function ReviewSummaryView({ summary, onHome }: { summary: ReviewSummary | null; onHome: () => void }) {
  const ok = summary?.correct ?? 0;
  const lapsed = summary?.lapsed ?? 0;
  const back = summary?.toReview ?? [];
  const promoted = summary?.promoted ?? [];
  return (
    <div className={s.reviewIntro}>
      <EmptyState
        icon={<CheckCircle2 size={28} aria-hidden={true} />}
        title="Repaso terminado"
        text={ok + lapsed > 0 ? `Repasaste ${ok + lapsed} ${ok + lapsed === 1 ? 'tema' : 'temas'}.` : undefined}
      />
      <div className={s.tiles}>
        <div className={s.tile}>
          <span className={s.tileNum}>{ok}</span>
          <span className={s.tileText}>{ok === 1 ? 'tema afianzado' : 'temas afianzados'}</span>
        </div>
        <div className={s.tile}>
          <span className={s.tileNum}>{lapsed}</span>
          <span className={s.tileText}>{lapsed === 1 ? 'tema por reforzar' : 'temas por reforzar'}</span>
        </div>
      </div>
      {promoted.length > 0 && (
        <section className={s.card} aria-label="Temas dominados">
          <h2>Ya los dominas</h2>
          <ul className={s.list}>
            {promoted.map((id) => (
              <li key={id}>
                <Link to={lessonPath(id)}>{titleOf(id)}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {back.length > 0 && (
        <section className={s.card} aria-label="Temas que vuelven a aprendizaje">
          <h2>Vuelven a aprendizaje</h2>
          <p className={s.muted}>Fallaste estos temas dos veces seguidas. Vuelve a la lección y practica un poco: se recuperan rápido.</p>
          <ul className={s.list}>
            {back.map((id) => (
              <li key={id}>
                <Link to={lessonPath(id)}>{titleOf(id)}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Button size="lg" block onClick={onHome}>
        Volver al inicio
      </Button>
    </div>
    );
}
