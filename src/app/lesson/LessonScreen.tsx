import { Lock, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AREA_TITLES, type EngineSnapshot } from '@/core/engine';
import type { TopicContent } from '@/core/types';
import { TOPIC_BY_ID, UNIT_BY_ID } from '@/curriculum/curriculum';
import { MODALITY_INFO } from '@/curriculum/styleTest';
import { Button, Chip, EmptyState, Spinner } from '@/ui';
import { onAppHidden, onAppVisible } from '@/platform/lifecycle';
import { useEngine, useSnapshot, useTopicContent, useTopicMeta } from '../engine';
import { ExerciseLayout } from '../problem';
import { FullScreen, StateScreen } from '../practice/FullScreen';
import { studyBlock } from '../studyBlock';
import { StudyBlocked } from '../StudyBlocked';
import { useLessonFlow } from './flow';
import { buildItems } from './items';
import { LessonBody } from './LessonBody';
import { EssentialCard } from './EssentialCard';
import { RefreshCard } from './RefreshCard';
import { STATUS_LABEL, STATUS_TONE, lessonPath, practicePath } from './status';
import { flushUsage, reportSteps, trackerFor } from './usage';
import s from './lesson.module.css';

/** Prerrequisitos directos que aún no se aprenden (los temas sin contenido son transparentes). */
export function missingPrereqs(id: string, snap: EngineSnapshot, seen = new Set<string>()): string[] {
  const meta = TOPIC_BY_ID.get(id);
  const out: string[] = [];
  for (const p of meta?.prereqs ?? []) {
    if (seen.has(p)) continue;
    seen.add(p);
    if (snap.available[p] === false) out.push(...missingPrereqs(p, snap, seen));
    else if (snap.status[p] !== 'learned' && snap.status[p] !== 'mastered') out.push(p);
  }
  return out;
}

/** Lección de un tema: `/tema/:unitId/:slug`. */
export function LessonScreen() {
  const { unitId, slug } = useParams();
  const id = `${unitId}/${slug}`;
  const meta = useTopicMeta(id);
  const snap = useSnapshot();
  const navigate = useNavigate();

  if (!meta) {
    return (
<StateScreen title="Lección">
      <EmptyState
        title="No encontramos este tema"
        text="Puede que el enlace esté incompleto. Vuelve al mapa para elegir otro."
        action={<Button onClick={() => navigate('/mapa')}>Ir al mapa</Button>}
      />
    </StateScreen>
    );
  }
  // En pausa mientras haya una evaluación a medias (la hoja de la lección dentro de la práctica no pasa por aquí).
  const block = studyBlock(snap, 'la lección');
  if (block) {
    return (
      <StateScreen title="Lección">
        <StudyBlocked block={block} />
      </StateScreen>
    );
  }
  if (snap.available[id] === false) {
    return (
<StateScreen title="Lección">
      <EmptyState
        icon={<Sparkles size={28} aria-hidden={true} />}
        title="Próximamente"
        text={`La lección de «${meta.title}» todavía no está lista. Mientras tanto puedes avanzar con otros temas.`}
        action={<Button onClick={() => navigate('/mapa')}>Ir al mapa</Button>}
      />
    </StateScreen>
    );
  }
  const status = snap.status[id] ?? 'locked';
  if (status === 'locked') {
    const missing = missingPrereqs(id, snap);
    return (
<StateScreen title="Lección">
      <div className={s.centerBox}>
        <EmptyState
          icon={<Lock size={28} aria-hidden={true} />}
          title="Este tema aún está bloqueado"
          text={
            missing.length > 0
              ? `Para abrir «${meta.title}» primero aprende ${missing.length === 1 ? 'este tema' : 'estos temas'}:`
              : `Para abrir «${meta.title}» primero necesitas aprender sus temas previos.`
          }
        />
        {missing.length > 0 && (
          <ul className={s.prereqs}>
            {missing.map((p) => (
              <li key={p}>
                <Link className={s.prereqLink} to={lessonPath(p)}>
                  <span>{TOPIC_BY_ID.get(p)?.title ?? p}</span>
                  <Chip tone={STATUS_TONE[snap.status[p] ?? 'locked']}>{STATUS_LABEL[snap.status[p] ?? 'locked']}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </StateScreen>
    );
  }
  return <LessonLoader id={id} status={status} />;
}

function LessonLoader({ id, status }: { id: string; status: keyof typeof STATUS_LABEL }) {
  const st = useTopicContent(id);
  if (st.status === 'loading') {
    return (
<StateScreen title="Lección">
      <div className={s.centerBox} role="status">
        <Spinner size={36} label="Preparando la lección" />
        <p>Preparando la lección…</p>
      </div>
    </StateScreen>
    );
  }
  if (st.status === 'error') {
    return (
<StateScreen title="Lección">
      <EmptyState
        title="No pudimos abrir la lección"
        text="No pudimos cargar el contenido de este tema. Inténtalo de nuevo en un momento."
        action={<Button onClick={st.retry}>Reintentar</Button>}
      />
    </StateScreen>
    );
  }
  return <LessonReady id={id} status={status} content={st.content} />;
}

function LessonReady({ id, status, content }: { id: string; status: keyof typeof STATUS_LABEL; content: TopicContent }) {
  const engine = useEngine();
  const navigate = useNavigate();
  const meta = TOPIC_BY_ID.get(id)!;
  const unit = UNIT_BY_ID.get(meta.unit);
  const consult = status === 'learned' || status === 'mastered';
  const [plan] = useState(() => engine.planLesson(id));
  const items = useMemo(() => buildItems(plan, content.lesson), [plan, content]);
  const steps = plan.reveal === 'steps' && !consult;
  const flow = useLessonFlow(items, steps, id);
  // El aviso es de cómo se abrió la lección: al seguir avanzando deja de salir.
  const [openedAt] = useState(flow.revealed);
  const resumed = steps && openedAt > 1 && flow.revealed === openedAt && !flow.allRevealed;
  // Tema ya aprendido: primero «lo esencial» en una sola pantalla; la lección completa queda a un toque.
  const [full, setFull] = useState(false);
  const essential = consult && !full;

  // El tiempo solo cuenta con la app visible; al salir se reporta lo medido.
  useEffect(() => {
    const t = trackerFor(id);
    const offH = onAppHidden(() => t.setPageVisible(false));
    const offV = onAppVisible(() => t.setPageVisible(true));
    return () => {
      offH();
      offV();
      flushUsage(engine, id);
    };
  }, [engine, id]);

  const practice = () => {
    if (steps) reportSteps(engine, id, flow.revealed, flow.items.length);
    navigate(practicePath(id));
  };
  const atEnd = !steps || flow.allRevealed;

  return (
    <FullScreen>
      <ExerciseLayout
        title="Lección"
        onBack={() => navigate(-1)}
        progress={steps ? { value: flow.revealed / flow.items.length, label: 'Avance de la lección', text: `Paso ${flow.revealed} de ${flow.items.length}` } : undefined}
        actions={
          atEnd ? (
            <Button size="lg" block onClick={practice}>
              {consult ? 'Practicar de nuevo' : 'Practicar'}
            </Button>
          ) : (
            <div className={s.actionsRow}>
              <Button variant="secondary" size="lg" onClick={practice}>
                Ir a practicar
              </Button>
              <Button size="lg" onClick={flow.advance}>
                Continuar
              </Button>
            </div>
          )
        }
      >
        <header className={s.head}>
          <h2 className={s.headTitle}>{meta.title}</h2>
          <div className={s.headRow}>
            <Chip tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Chip>
            {unit && (
              <Link className={s.unitLink} to={`/mapa/${unit.id}`}>
                {unit.title}
              </Link>
            )}
          </div>
          <p className={s.headGoal}>Al terminar podrás: {meta.goal.charAt(0).toLowerCase() + meta.goal.slice(1)}</p>
        </header>
        {plan.areaBased && !essential && (
          <p className={s.areaNote}>
            En {AREA_TITLES[plan.area]} te ayuda más el formato {MODALITY_INFO[plan.primary].name.toLowerCase()}, por eso va primero.
          </p>
        )}
        {resumed && <div className={s.consult} role="status">Retomas donde te quedaste (paso {flow.revealed} de {flow.items.length}).</div>}
        {!consult && plan.refresh.length > 0 && <RefreshCard items={plan.refresh} />}
        {essential ? (
          <EssentialCard content={content} onFull={() => setFull(true)} />
        ) : (
          <>
            {consult && <div className={s.consult}>Ya aprendiste este tema: puedes releerlo cuando quieras.</div>}
            <LessonBody topicId={id} content={content} plan={plan} flow={flow} overview={plan.reveal === 'overview' || consult} />
          </>
        )}
      </ExerciseLayout>
    </FullScreen>
  );
}
