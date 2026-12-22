import { ArrowRight, BookOpen } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { TOPIC_BY_ID, UNIT_BY_ID } from '@/curriculum/curriculum';
import { Badge, Button, Card, cx } from '@/ui';
import { useSnapshot } from '../engine';
import { StateIcon } from '../home/StateIcon';
import { STATE_LABEL, isDone, isOpenable, uiState, unitTitle } from '../home/topicState';
import { routeInfo } from './route';
import { useTopicOpener } from './TopicOpener';
import s from './map.module.css';

const SHOWN = 6;

/** «¿Qué me falta para llegar aquí?»: cadena de prerrequisitos y lo que el tema desbloquea. */
export function RouteScreen() {
  const { unitId, slug } = useParams();
  const id = `${unitId}/${slug}`;
  const topic = TOPIC_BY_ID.get(id);
  const snap = useSnapshot();
  const navigate = useNavigate();
  const opener = useTopicOpener();
  const [all, setAll] = useState(false);
  const info = useMemo(() => (topic ? routeInfo(snap, id) : null), [snap, id, topic]);
  if (!topic || !info || !UNIT_BY_ID.get(topic.unit)) return <Navigate to="/mapa" replace />;

  const st = uiState(snap, id);
  const goRoute = (tid: string) => {
    const t = TOPIC_BY_ID.get(tid);
    if (t) navigate(`/ruta/${t.unit}/${t.slug}`);
  };
  const firstReady = info.missing.find((m) => isOpenable(uiState(snap, m)));
  const n = info.missing.length;

  let headline: string;
  if (isDone(st)) headline = n === 0 ? 'Ya aprendiste este tema.' : `Ya aprendiste este tema, aunque te faltan ${n} ${n === 1 ? 'tema previo' : 'temas previos'}.`;
  else if (n === 0) headline = st === 'unavailable' ? 'Este tema llegará próximamente.' : 'Tienes todos los prerrequisitos: puedes estudiarlo ahora.';
  else headline = `Te ${n === 1 ? 'falta 1 tema' : `faltan ${n} temas`} para llegar aquí.`;

  const step = (tid: string, target = false, last = false) => {
    const t = TOPIC_BY_ID.get(tid)!;
    const state = uiState(snap, tid);
    const done = isDone(state);
    return (
      <li key={tid} className={cx(s.step, target && s.stepTarget)} data-testid={`route-${tid}`}>
        <span className={s.rail}>
          <StateIcon state={state} />
          {!last && <span className={cx(s.railLine, done && s.railLineDone)} aria-hidden={true} />}
        </span>
        <span className={s.stepBody}>
          {target ? (
            <span className={s.stepMain}>
              <span className={s.stepTitle}>{t.title}</span>
              <span className={s.stepSub}>Tu destino · {STATE_LABEL[state]}</span>
            </span>
          ) : (
            <button type="button" className={s.stepMain} onClick={() => goRoute(tid)} aria-label={`${t.title}: ${STATE_LABEL[state]}. Ver su ruta`}>
              <span className={s.stepTitle}>{t.title}</span>
              <span className={s.stepSub}>
                {unitTitle(t.unit)} · {STATE_LABEL[state]}
              </span>
            </button>
          )}
          {!target && isOpenable(state) && !done && (
            <Button size="sm" variant="secondary" className={s.stepOpen} onClick={() => opener.open(tid)} aria-label={`Abrir la lección: ${t.title}`}>
              Abrir
            </Button>
          )}
        </span>
      </li>
    );
  };

  return (
    <>
      <div className={s.unitHeader}>
        <h1 className={s.h1}>{topic.title}</h1>
        <span className={s.muted}>
          {unitTitle(topic.unit)} · <Badge tone={isDone(st) ? 'success' : 'neutral'}>{STATE_LABEL[st]}</Badge>
        </span>
        <p className={s.courseDesc}>{topic.goal}</p>
      </div>

      <Card tone="soft" className={s.summaryCard}>
        <p className={s.summary} role="status">
          {headline}
        </p>
        {!isDone(st) && isOpenable(st) && (
          <Button block icon={<BookOpen size={18} aria-hidden={true} />} onClick={() => opener.open(id)}>
            Abrir este tema
          </Button>
        )}
        {!isDone(st) && !isOpenable(st) && firstReady && (
          <Button block icon={<ArrowRight size={18} aria-hidden={true} />} onClick={() => opener.open(firstReady)}>
            Empezar por {TOPIC_BY_ID.get(firstReady)!.title}
          </Button>
        )}
      </Card>

      <section aria-labelledby="route-path">
        <h2 id="route-path" className={s.h2}>
          {n > 0 ? 'Tu camino, en orden' : 'Tu camino'}
        </h2>
        <ol className={s.chain} aria-label="Temas por estudiar antes de llegar">
          {(all ? info.missing : info.missing.slice(0, SHOWN)).map((m) => step(m))}
          {info.missing.length > SHOWN && !all && (
            <li className={s.step}>
              <span className={s.rail}>
                <span className={s.railLine} aria-hidden={true} />
              </span>
              <span className={s.stepBody}>
                <Button variant="secondary" block onClick={() => setAll(true)}>
                  Ver los {info.missing.length - SHOWN} temas que siguen
                </Button>
              </span>
            </li>
          )}
          {step(id, true, true)}
        </ol>
      </section>

      {info.have.length > 0 && (
        <Card flat>
          <details>
            <summary className={s.legendSummary}>Ya tienes {info.have.length} {info.have.length === 1 ? 'prerrequisito' : 'prerrequisitos'}</summary>
            <ul className={s.haveList}>
              {info.have.map((h) => (
                <li key={h} className={s.haveItem}>
                  <StateIcon state={uiState(snap, h)} className={s.dot} />
                  {TOPIC_BY_ID.get(h)!.title}
                </li>
              ))}
            </ul>
          </details>
        </Card>
      )}

      <section aria-labelledby="route-unlocks">
        <h2 id="route-unlocks" className={s.h2}>
          Lo que desbloquea
        </h2>
        {info.unlocks.length === 0 ? (
          <p className={s.muted}>No hay temas que dependan directamente de este.</p>
        ) : (
          <>
            <ul className={s.chain} aria-label="Temas que se desbloquean">
              {info.unlocks.map((u) => step(u, false, true))}
            </ul>
            {info.ahead > 0 && <p className={s.muted}>Y {info.ahead} {info.ahead === 1 ? 'tema más' : 'temas más'} más adelante.</p>}
          </>
        )}
      </section>
      {opener.sheet}
    </>
  );
}
