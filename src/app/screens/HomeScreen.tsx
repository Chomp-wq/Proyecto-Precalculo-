import { ArrowRight, BookMarked, CheckCircle2, Flame, ShieldCheck, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Badge, Button, Card, EmptyState, ModalityBadge, ProgressRing } from '@/ui';
import { useSnapshot } from '../engine';
import { mainAction } from '../home/mainAction';
import { TopicRow } from '../home/StateIcon';
import { STATE_LABEL, topicHref, uiState, unitTitle } from '../home/topicState';
import s from '../home/home.module.css';
import shared from '../home/shared.module.css';
import { cx } from '@/ui';

/** Inicio: responde a «¿qué hago ahora?» con una sola acción principal. */
export function HomeScreen() {
  const snap = useSnapshot();
  const navigate = useNavigate();
  const action = mainAction(snap);
  const { stats, goalProgress: gp, dueReviews, knowledgeCheck: kc } = snap;
  const heroId = action.kind === 'continue' || action.kind === 'next' ? action.topicId : null;
  const recommended = snap.recommended.filter((id) => TOPIC_BY_ID.has(id) && id !== heroId).slice(0, 5);
  const today = stats.today.exercises;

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
          <Badge tone={today > 0 ? 'success' : 'neutral'}>
            Hoy: {today} {today === 1 ? 'ejercicio' : 'ejercicios'}
          </Badge>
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
            {action.kind === 'placement' ? 'Para empezar' : action.kind === 'check' ? 'Antes de seguir' : action.kind === 'continue' ? 'Continuar' : 'Lo que sigue'}
          </span>
          <h2 id="home-main-title" className={s.heroTitle}>
            {action.title}
          </h2>
          {'unit' in action && <span className={s.heroUnit}>{action.unit}</span>}
          <p className={s.heroWhy}>{action.why}</p>
          <Button size="lg" block className={s.heroBtn} icon={<ArrowRight size={20} aria-hidden={true} />} onClick={() => navigate(action.href)}>
            {action.cta}
          </Button>
        </Card>
      )}

      {gp.total > 0 && (
        <Card className={s.goal}>
          <ProgressRing value={gp.pct / 100} label="Avance de tu meta" size={84} stroke={9} tone={gp.pct >= 100 ? 'success' : 'primary'} />
          <div className={s.goalBody}>
            <span className={s.goalTitle}>Avance de tu meta</span>
            <span className={s.counts}>
              <span>
                <b>{gp.mastered}</b> dominados
              </span>
              <span>
                <b>{gp.learned}</b> aprendidos
              </span>
              <span>
                <b>{gp.learning + gp.review}</b> en curso
              </span>
            </span>
            <span className={s.counts}>
              <span>
                <b>{gp.mastered + gp.learned}</b> de <b>{gp.total}</b> temas
              </span>
            </span>
          </div>
        </Card>
      )}

      {dueReviews.length > 0 && (
        <Card onClick={() => navigate('/repaso')} className={s.alert} aria-label={`Repasos pendientes: ${dueReviews.length}`}>
          <span className={s.alertIcon}>
            <BookMarked size={22} aria-hidden={true} />
          </span>
          <span className={s.alertBody}>
            <span className={s.alertTitle}>
              {dueReviews.length} {dueReviews.length === 1 ? 'repaso pendiente' : 'repasos pendientes'}
            </span>
            <span className={s.alertText}>Repasar a tiempo hace que lo aprendido dure.</span>
          </span>
          <ArrowRight size={20} aria-hidden={true} />
        </Card>
      )}

      {kc.due && !kc.mandatory && !snap.needsPlacement && (
        <Card onClick={() => navigate('/comprobacion')} className={s.alert} aria-label="Comprobación de conocimiento disponible">
          <span className={cx(s.alertIcon, s.alertIconPrimary)}>
            <ShieldCheck size={22} aria-hidden={true} />
          </span>
          <span className={s.alertBody}>
            <span className={s.alertTitle}>Comprobación disponible</span>
            <span className={s.alertText}>Confirma que lo aprendido sigue firme. Cuando quieras.</span>
          </span>
          <ArrowRight size={20} aria-hidden={true} />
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

      <Card onClick={() => navigate('/perfil')} className={s.style} aria-label="Tu forma de aprender: ver perfil">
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
