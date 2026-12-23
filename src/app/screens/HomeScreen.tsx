import { ArrowRight, BookMarked, CheckCircle2, ChevronRight, ClipboardList, Timer, Flame, Play, ShieldCheck, Sparkles, Target } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import type { PlanItem } from '@/core/engine';
import { Badge, Button, Card, cx, EmptyState, ModalityBadge, ProgressBar, ProgressRing, Sheet } from '@/ui';
import { ExamCard } from '../exam/ExamCard';
import { AdaptationCard } from '../home/AdaptationCard';
import { BackupDueCard } from '../home/BackupDueCard';
import { useEngine, useSnapshot } from '../engine';
import { DailyGoalPicker } from '../home/DailyGoalPicker';
import { mainAction } from '../home/mainAction';
import { TopicRow } from '../home/StateIcon';
import { STATE_LABEL, topicHref, uiState, unitTitle } from '../home/topicState';
import { NewCoursesCard } from '../release/NewCoursesCard';
import { newCourses } from '../release/newCourses';
import { studyBlock } from '../studyBlock';
import s from '../home/home.module.css';
import shared from '../home/shared.module.css';

/** Con el examen a estos días o menos (o recién pasado), no se pide el respaldo. */
const BACKUP_QUIET_DAYS = 7;

interface PlanRow {
  key: string;
  icon: ReactNode;
  warn?: boolean;
  title: string;
  sub: string;
  href: string;
  topicId?: string;
  minutes?: number;
}

function planRows(plan: PlanItem[]): PlanRow[] {
  const rows: PlanRow[] = [];
  for (const it of plan) {
    if (it.kind === 'review') {
      rows.push({
        key: 'review',
        minutes: it.minutes,
        icon: <BookMarked size={20} aria-hidden={true} />,
        warn: true,
        title: `Repasar ${it.count} ${it.count === 1 ? 'tema' : 'temas'}`,
        sub: it.total > it.count ? `Hoy toca lo más urgente; otros ${it.total - it.count} esperan para otro día.` : 'Repasar a tiempo hace que lo aprendido dure.',
        href: '/repaso',
      });
    } else if (it.kind === 'fix') {
      rows.push({
        key: 'fix',
        minutes: it.minutes,
        icon: <Target size={20} aria-hidden={true} />,
        title: 'Corrige tus errores',
        sub: `${it.count} ${it.count === 1 ? 'ejercicio nuevo' : 'ejercicios nuevos'} de lo que fallaste`,
        href: '/repaso?modo=errores',
      });
    } else if (it.kind === 'topic') {
      const t = TOPIC_BY_ID.get(it.topicId);
      if (!t) continue;
      rows.push({
        key: `topic-${it.topicId}`,
        topicId: it.topicId,
        minutes: it.minutes,
        icon: <Play size={18} aria-hidden={true} fill="currentColor" />,
        title: `${it.resume ? 'Continúa' : 'Aprende'}: ${t.title}`,
        sub: unitTitle(t.unit),
        href: topicHref(it.topicId),
      });
    } else if (it.kind === 'mock') {
      const when = it.daysLeft <= 0 ? 'es hoy' : it.daysLeft === 1 ? 'es mañana' : `es en ${it.daysLeft} días`;
      rows.push({
        key: 'mock',
        minutes: it.minutes,
        icon: <Timer size={20} aria-hidden={true} />,
        title: 'Haz un simulacro',
        sub: `«${it.name}» ${when}`,
        href: '/examen',
      });
    } else if (it.kind === 'check') {
      rows.push({
        key: 'check',
        icon: <ShieldCheck size={20} aria-hidden={true} />,
        title: 'Comprobación de conocimiento',
        sub: it.mandatory ? 'Antes de aprender temas nuevos.' : 'Confirma que lo aprendido sigue firme. Cuando quieras.',
        href: '/comprobacion',
      });
    } else if (it.kind === 'placement') {
      rows.push({ key: 'placement', icon: <ClipboardList size={20} aria-hidden={true} />, title: 'Evaluación inicial', sub: it.started ? 'Continúa donde la dejaste.' : 'Para saber qué ya dominas.', href: '/evaluacion' });
    }
  }
  return rows;
}

/** «Hoy toca»: meta diaria con avance y una lista corta de lo que conviene hacer. */
function TodayCard({ heroId, stuckId }: { heroId: string | null; stuckId: string | null }) {
  const snap = useSnapshot();
  const engine = useEngine();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(false);
  const { daily, plan, stats, goalHint } = snap;
  // Los temas de la tarjeta grande ya están arriba: no se repiten en la lista.
  // Con algo a medias no se ofrece lo que tiene que esperar a que se termine (ni se repite la tarjeta grande).
  const pending = studyBlock(snap, 'esto')?.what;
  const waits = !pending ? [] : pending === 'review' ? ['review', 'fix'] : ['review', 'fix', 'check'];
  const rows = planRows(plan).filter((r) => r.key !== 'placement' && !waits.includes(r.key) && !(snap.mockInProgress && r.key === 'mock') && !(r.topicId && (r.topicId === heroId || r.topicId === stuckId)));
  const unit = daily.goal.kind === 'minutes' ? 'min' : daily.goal.n === 1 ? 'ejercicio' : 'ejercicios';
  const graceRecent = stats.graceDay !== null && stats.streakDays > 0 && stats.today.day - stats.graceDay <= 2;
  return (
    <Card className={s.today} aria-labelledby="home-today">
      <div className={s.todayHead}>
        <h2 id="home-today" className={s.h2}>
          Hoy toca
        </h2>
        <button type="button" className={s.link} onClick={() => setEdit(true)}>
          Meta: {daily.goal.n} {unit}
        </button>
      </div>
      <div className={s.todayMeta}>
        <div className={s.todayRow}>
          <span>{daily.reached ? <span className={s.todayDone}>Meta de hoy cumplida</span> : 'Avance de hoy'}</span>
          <span>
            <b>{daily.done}</b> de {daily.goal.n} {unit}
          </span>
        </div>
        <ProgressBar value={daily.pct} label="Avance de la meta de hoy" tone={daily.reached ? 'success' : 'primary'} />
        {graceRecent && <span className={s.grace}>Tu día de gracia de la semana mantuvo viva tu racha.</span>}
      </div>
      {goalHint && (
        <div className={s.hint} role="group" aria-label="Propuesta de meta diaria">
          <span className={s.hintText}>{goalHint.why}</span>
          <div className={s.actions}>
            <Button variant="secondary" onClick={() => engine.answerGoalHint(true)}>
              Cambiar a {goalHint.to.n} {goalHint.to.kind === 'minutes' ? 'min' : goalHint.to.n === 1 ? 'ejercicio' : 'ejercicios'}
            </Button>
            <Button variant="ghost" onClick={() => engine.answerGoalHint(false)}>
              Dejarla así
            </Button>
          </div>
        </div>
      )}
      {rows.length > 0 ? (
        <ul className={s.plan}>
          {rows.map((r) => (
            <li key={r.key} className={s.planItem}>
              <button type="button" className={s.planBtn} onClick={() => navigate(r.href)}>
                <span className={cx(s.planIcon, r.warn && s.planIconWarn)}>{r.icon}</span>
                <span className={s.planBody}>
                  <span className={s.planTitle}>{r.title}</span>
                  <span className={s.planSub}>{r.sub}</span>
                </span>
                {!!r.minutes && <span className={s.planMin}>≈ {r.minutes} min</span>}
                <ChevronRight size={20} aria-hidden={true} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <span className={s.grace}>{heroId ? 'Solo te falta tu tema principal, arriba.' : 'No hay nada pendiente por hoy.'}</span>
      )}
      <Sheet open={edit} onClose={() => setEdit(false)} title="Tu meta diaria">
        <DailyGoalPicker goal={daily.goal} onChange={(g) => engine.setDailyGoal(g)} />
        <Button block variant="secondary" onClick={() => setEdit(false)} style={{ marginTop: 16 }}>
          Listo
        </Button>
      </Sheet>
    </Card>
  );
}

/** Inicio: responde a «¿qué hago ahora?» con una sola acción principal. */
export function HomeScreen() {
  const snap = useSnapshot();
  const engine = useEngine();
  const navigate = useNavigate();
  const action = mainAction(snap);
  const newsVisible = !snap.needsPlacement && newCourses(engine).length > 0;
  const { stats, goalProgress: gp } = snap;
  const heroId = action.kind === 'continue' || action.kind === 'next' ? action.topicId : null;
  const stuck = action.kind === 'next' ? action.stuck : undefined;
  const detour = action.kind === 'next' ? action.detour : undefined;
  const minutes = action.kind === 'continue' || action.kind === 'next' ? action.minutes : undefined;
  const forExam = action.kind === 'next' && snap.nextReason?.kind === 'exam';
  // Un solo aviso a la vez: seguridad (la franja del armazón) > examen > cursos nuevos > adaptación > respaldo.
  const safe = !snap.safety.storageFailing && snap.safety.clockAheadDays <= 0;
  const noticeFree = safe && !snap.exam;
  // Un examen lejano no debe dejar meses sin el aviso del respaldo: solo lo calla cuando ya está cerca.
  const backupFree = safe && (!snap.exam || snap.exam.daysLeft > BACKUP_QUIET_DAYS);
  const recommended = snap.recommended.filter((id) => TOPIC_BY_ID.has(id) && id !== heroId && id !== stuck?.topicId).slice(0, 5);

  return (
    <>
      <div className={s.greet}>
        <h1 className={s.hello}>Hola</h1>
        <div className={s.chips}>
          {stats.streakDays > 0 && (
            <Badge tone="warning">
              <Flame size={14} aria-hidden={true} /> {stats.streakDays} {stats.streakDays === 1 ? 'día seguido' : 'días seguidos'}
            </Badge>
          )}
        </div>
      </div>

      {action.kind === 'empty' ? (
        <Card>
          <EmptyState
            icon={action.complete ? <CheckCircle2 size={28} aria-hidden={true} /> : <Sparkles size={28} aria-hidden={true} />}
            title={action.complete ? 'Completaste tu meta' : 'Por ahora no hay temas para estudiar'}
            text={
              action.complete
                ? 'Dominaste todos los temas disponibles de tu meta. Puedes repasar, o sumar otro curso a tu meta.'
                : 'Los temas que siguen todavía no tienen contenido o están por desbloquearse. Explora el mapa o ajusta tu meta.'
            }
            action={
              <Button onClick={() => navigate(action.complete ? '/ajustes/meta' : '/mapa')}>
                {action.complete ? 'Cambiar mi meta' : 'Abrir el mapa'}
              </Button>
            }
          />
        </Card>
      ) : (
        <Card tone="soft" className={s.hero} aria-labelledby="home-main-title">
          <span className={s.eyebrow}>
            {action.kind === 'mock' || action.kind === 'review'
              ? 'En curso'
              : action.kind === 'placement'
              ? 'Para empezar'
              : action.kind === 'check'
                ? 'Antes de seguir'
                : action.kind === 'continue'
                  ? 'Continuar'
                  : detour === 'reinforce'
                    ? 'Para destrabarte'
                    : detour === 'change-of-air'
                      ? 'Cambio de aire'
                      : forExam
                        ? 'Para tu examen'
                        : 'Lo que sigue'}
          </span>
          <h2 id="home-main-title" className={s.heroTitle}>
            {action.title}
          </h2>
          {'unit' in action && (
            <span className={s.heroUnit}>
              {action.unit}
              {!!minutes && ` · ≈ ${minutes} min`}
            </span>
          )}
          <p className={s.heroWhy}>{action.why}</p>
          <Button size="lg" block className={s.heroBtn} icon={<ArrowRight size={20} aria-hidden={true} />} onClick={() => navigate(action.href)}>
            {action.cta}
          </Button>
          {stuck && (
            <Button variant="ghost" block className={s.stuckBtn} onClick={() => navigate(stuck.href)}>
              Seguir con {stuck.title}
            </Button>
          )}
        </Card>
      )}

      <ExamCard />
      {noticeFree && (newsVisible ? <NewCoursesCard /> : <AdaptationCard />)}
      <BackupDueCard show={backupFree && !(noticeFree && (newsVisible || snap.adapt.unseen)) && snap.safety.backupDue} />

      {!snap.needsPlacement && <TodayCard heroId={heroId} stuckId={stuck?.topicId ?? null} />}

      {gp.total > 0 && (
        <Card className={s.goal}>
          <ProgressRing value={gp.pct / 100} label="Avance de tu meta" size={84} stroke={9} tone={gp.pct >= 100 ? 'success' : 'primary'} />
          <div className={s.goalBody}>
            <span className={s.goalTitle}>Avance de tu meta</span>
            <span className={s.counts}>
              <span>
                <b>{gp.mastered}</b> {gp.mastered === 1 ? 'dominado' : 'dominados'}
              </span>
              <span>
                <b>{gp.learned}</b> {gp.learned === 1 ? 'aprendido' : 'aprendidos'}
              </span>
              <span>
                <b>{gp.learning + gp.review}</b> en curso
              </span>
            </span>
            <span className={s.counts}>
              <span>
                <b>{gp.mastered + gp.learned}</b> de <b>{gp.total}</b> {gp.total === 1 ? 'tema' : 'temas'}
              </span>
            </span>
          </div>
        </Card>
      )}

      {recommended.length > 0 && (
        <section className={s.section} aria-labelledby="home-ready">
          <div className={s.sectionHead}>
            <h2 id="home-ready" className={s.h2}>
              Listos para aprender
            </h2>
            <button type="button" className={s.link} onClick={() => navigate('/mapa')}>
              Ver mapa completo
            </button>
          </div>
          <Card noPadding className={shared.list}>
            {recommended.map((id) => {
              const t = TOPIC_BY_ID.get(id)!;
              const st = uiState(snap, id);
              return (
                <TopicRow key={id} state={st} title={t.title} subtitle={`${unitTitle(t.unit)} · ${STATE_LABEL[st]}`} onClick={() => navigate(topicHref(id))} />
              );
            })}
          </Card>
        </section>
      )}

      {!snap.exam && !snap.needsPlacement && (
        <button type="button" className={s.link} onClick={() => navigate('/examen')}>
          Preparar un examen
        </button>
      )}

      <button type="button" className={s.link} onClick={() => navigate('/laboratorio')}>
        Laboratorio: graficador y herramientas
      </button>

      <Card onClick={() => navigate('/perfil/adaptacion')} className={s.style} aria-label="Tu forma de aprender: ver cómo me adapto a ti">
        <span className={s.h2}>Tu forma de aprender</span>
        <span className={s.styleRow}>
          <ModalityBadge modality={snap.profile.primary} />
          <ModalityBadge modality={snap.profile.secondary} />
        </span>
        <span className={s.styleHint}>Principal y secundaria. Ver cómo las ajustamos contigo.</span>
      </Card>
    </>
  );
}
