import { CalendarClock, CheckCircle2, PauseCircle, Repeat, Target } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { ReviewSession, ReviewSummary, ReviewView } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Dialog, EmptyState, Spinner } from '@/ui';
import { useBackHandler } from '../backHandler';
import { useEngine, useSnapshot, useTrustedNow } from '../engine';
import { useExerciseGuard } from '../integrity';
import { studyBlock } from '../studyBlock';
import { StudyBlocked } from '../StudyBlocked';
import { reviewIntroText } from './introText';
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
  const [params] = useSearchParams();
  const fix = params.get('modo') === 'errores';
  const [phase, setPhase] = useState<Phase>('intro');
  const [view, setView] = useState<ReviewView | null>(null);
  const [notice, setNotice] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const session = useRef<ReviewSession | null>(null);

  const start = async () => {
    setPhase('loading');
    try {
      const r = await (fix ? engine.startFixMistakes() : engine.startReview());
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

  // Lo que va antes (evaluación, comprobación, simulacro y, para corregir errores, el repaso) se termina primero.
  const pending = studyBlock(snap, fix ? 'la corrección de errores' : 'el repaso');
  const block = pending && (fix || pending.what !== 'review') ? pending : null;
  const something = fix ? snap.mistakes.count > 0 : snap.reviewInProgress || snap.dueReviews.length > 0;
  if (block && something && (phase === 'intro' || phase === 'error')) {
    return (
      <StateScreen title={fix ? 'Corrige tus errores' : 'Repaso'} nav="repaso">
        <StudyBlocked block={block} />
      </StateScreen>
    );
  }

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

  if (phase === 'intro' && fix) {
    const items = snap.mistakes.items;
    if (items.length === 0) {
      return (
        <StateScreen title="Corrige tus errores" nav="repaso">
          <div className={s.reviewIntro}>
            <EmptyState icon={<CheckCircle2 size={28} aria-hidden={true} />} title="No tienes errores por corregir" text="Cuando falles un ejercicio lo guardamos aquí para que lo practiques de nuevo con uno distinto." />
            <Button variant="secondary" block onClick={() => navigate('/inicio')}>
              Volver al inicio
            </Button>
          </div>
        </StateScreen>
      );
    }
    return (
      <StateScreen title="Corrige tus errores" nav="repaso">
        <div className={s.reviewIntro}>
          <EmptyState
            icon={<Target size={28} aria-hidden={true} />}
            title="Corrige tus errores"
            text={`${items.length === 1 ? 'Un ejercicio nuevo' : `${items.length} ejercicios nuevos`} del mismo tipo que fallaste. Al acertar el mismo tipo dos veces seguidas, sale de la lista.`}
          />
          <section className={s.card} aria-label="Temas con errores">
            <h2>Lo que vamos a practicar</h2>
            <ul className={s.list}>
              {items.map((m) => (
                <li key={`${m.topic}|${m.variant}`}>{titleOf(m.topic)}</li>
              ))}
            </ul>
          </section>
          <Button size="lg" block onClick={() => void start()}>
            Empezar
          </Button>
        </div>
      </StateScreen>
    );
  }

  if (phase === 'intro') {
    const due = snap.dueReviews;
    const queue = snap.reviewQueue;
    const catchUp = snap.catchUpDays >= 1 && (
      <p className={s.muted}>
        Con el máximo de cada día, te pones al corriente en {snap.catchUpDays === 1 ? '1 día' : `${snap.catchUpDays} días`}.
      </p>
    );
    if (queue) {
      return (
        <StateScreen title="Repaso" nav="repaso">
          <div className={s.reviewIntro}>
            <EmptyState
              icon={<Repeat size={28} aria-hidden={true} />}
              title="Tienes un repaso a medias"
              text={queue.length === 0 ? 'Solo falta ver el resultado.' : `${queue.length === 1 ? 'Queda 1 ejercicio' : `Quedan ${queue.length} ejercicios`}. Sigue donde te quedaste.`}
            />
            {queue.length > 0 && (
              <section className={s.card} aria-label="Temas por repasar">
                <h2>Lo que falta</h2>
                <ul className={s.list}>
                  {queue.map((id) => (
                    <li key={id}>{titleOf(id)}</li>
                  ))}
                </ul>
              </section>
            )}
            <Button size="lg" block onClick={() => void start()}>
              Continuar repaso
            </Button>
          </div>
        </StateScreen>
      );
    }
    if (due.length === 0) {
      const capped = snap.dueTotal > 0;
      const at = nextDueAt(engine, snap, now());
      return (
<StateScreen title="Repaso" nav="repaso">
        <div className={s.reviewIntro}>
          <EmptyState
            icon={<CheckCircle2 size={28} aria-hidden={true} />}
            title={capped ? 'Listo por hoy' : 'Hoy no tienes repasos'}
            text={
              capped
                ? `Ya hiciste los repasos de hoy; ${snap.dueTotal === 1 ? 'queda 1' : `quedan ${snap.dueTotal}`} para mañana.`
                : at !== null
                ? `Tu próximo repaso será ${describeWhen(at, now())}.`
                : 'Cuando aprendas tu primer tema, programaremos su primer repaso para el día siguiente.'
            }
          />
          {catchUp}
          <section className={s.card} aria-label="Cómo funciona el repaso">
            <h2>¿Cómo funciona el repaso espaciado?</h2>
            <p>
              Un tema se olvida si no se vuelve a ver. Por eso, después de aprenderlo te lo preguntamos de nuevo justo antes de que se te escape: al día siguiente, luego a los pocos días, y cada vez con más tiempo entre un repaso y otro.
            </p>
            <p>Cada repaso es un solo ejercicio por tema, con retroalimentación al momento.</p>
          </section>
          {snap.mistakes.count > 0 && (
            <Button block icon={<Target size={18} aria-hidden={true} />} onClick={() => navigate('/repaso?modo=errores', { replace: true })}>
              Corrige tus errores ({snap.mistakes.count})
            </Button>
          )}
          <Button variant="secondary" block icon={<CalendarClock size={18} aria-hidden={true} />} onClick={() => navigate('/inicio')}>
            Volver al inicio
          </Button>
        </div>
      </StateScreen>
    );
    }
    return (
<StateScreen title="Repaso" nav="repaso">
      <div className={s.reviewIntro}>
        <EmptyState
          icon={<Repeat size={28} aria-hidden={true} />}
          title={due.length === 1 ? 'Tienes 1 repaso listo' : `Tienes ${due.length} repasos listos`}
          text={reviewIntroText(due.length, snap.dueTotal)}
        />
        <section className={s.card} aria-label="Temas por repasar">
          <h2>Temas de esta ronda</h2>
          <ul className={s.list}>
            {due.slice(0, 10).map((id) => (
              <li key={id}>{titleOf(id)}</li>
            ))}
          </ul>
        </section>
        {catchUp}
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
      <StateScreen title={view.mode === 'fix' ? 'Corrige tus errores' : 'Repaso'} nav="repaso" guardNav>
        <ReviewSummaryView summary={view.summary} fix={view.mode === 'fix'} onHome={() => navigate('/inicio', { replace: true })} />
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

function ReviewSummaryView({ summary, fix, onHome }: { summary: ReviewSummary | null; fix: boolean; onHome: () => void }) {
  const ok = summary?.correct ?? 0;
  const lapsed = summary?.lapsed ?? 0;
  const back = summary?.toReview ?? [];
  const promoted = summary?.promoted ?? [];
  const uncredited = summary?.uncredited ?? 0;
  const seen = ok + lapsed + uncredited;
  return (
    <div className={s.reviewIntro}>
      <EmptyState
        icon={<CheckCircle2 size={28} aria-hidden={true} />}
        title={fix ? 'Sesión terminada' : 'Repaso terminado'}
        text={fix ? (summary?.fixed.length ? `Corregiste ${summary.fixed.length} ${summary.fixed.length === 1 ? 'error' : 'errores'}.` : 'Sigue así: cada acierto te acerca a corregirlo.') : seen > 0 ? `Repasaste ${seen} ${seen === 1 ? 'tema' : 'temas'}.` : undefined}
      />
      <div className={s.tiles}>
        <div className={s.tile}>
          <span className={s.tileNum}>{ok}</span>
          <span className={s.tileText}>{fix ? (ok === 1 ? 'acierto' : 'aciertos') : ok === 1 ? 'tema afianzado' : 'temas afianzados'}</span>
        </div>
        <div className={s.tile}>
          <span className={s.tileNum}>{lapsed}</span>
          <span className={s.tileText}>{fix ? (lapsed === 1 ? 'fallo' : 'fallos') : lapsed === 1 ? 'tema por reforzar' : 'temas por reforzar'}</span>
        </div>
      </div>
      {uncredited > 0 && !fix && (
        <p className={s.muted}>
          {uncredited === 1 ? '1 acierto no sumó esta vez (por ejemplo, por contestarse muy rápido): ese tema sigue pendiente.' : `${uncredited} aciertos no sumaron esta vez (por ejemplo, por contestarse muy rápido): esos temas siguen pendientes.`}
        </p>
      )}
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
      {(summary?.implicit ?? 0) > 0 && !fix && (
        <p className={s.muted}>
          Además, tus aciertos en temas avanzados reforzaron {summary!.implicit === 1 ? 'un tema previo' : `${summary!.implicit} temas previos`}: no necesitarás repasarlos tan pronto.
        </p>
      )}
      <Button size="lg" block onClick={onHome}>
        Volver al inicio
      </Button>
    </div>
    );
}
