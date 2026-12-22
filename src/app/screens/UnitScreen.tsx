import { useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { UNIT_BY_ID } from '@/curriculum/curriculum';
import { isCourseEnabled } from '@/config/release';
import { useNavigate } from 'react-router-dom';
import { Badge, Card, EmptyState, ProgressBar } from '@/ui';
import { useSnapshot } from '../engine';
import { STATE_LABEL, norm, uiState } from '../home/topicState';
import { Legend } from '../map/Legend';
import { SearchBox } from '../map/SearchBox';
import { TopicListRow } from '../map/TopicListRow';
import { useTopicOpener } from '../map/TopicOpener';
import s from '../map/map.module.css';
import shared from '../home/shared.module.css';

/** Unidad: lista ordenada de temas con su estado; los bloqueados explican qué falta. */
export function UnitScreen() {
  const { unitId } = useParams();
  const snap = useSnapshot();
  const opener = useTopicOpener();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const unit = unitId ? UNIT_BY_ID.get(unitId) : undefined;
  const q = norm(query);
  const topics = useMemo(
    () => (unit ? unit.topics.filter((t) => !q || norm(t.title).includes(q) || norm(t.goal).includes(q)) : []),
    [unit, q],
  );
  if (!unit || !isCourseEnabled(unit.course)) return <Navigate to="/mapa" replace />;

  const counts = snap.courses.find((c) => c.course === unit.course)?.units.find((u) => u.unit === unit.id)?.counts;
  const done = counts ? counts.learned + counts.mastered : 0;
  const soon = unit.topics.every((t) => snap.available[t.id] === false);

  return (
    <>
      <div className={s.unitHeader}>
        <h1 className={s.h1}>{unit.title}</h1>
        <p className={s.courseDesc}>{unit.description}</p>
        {soon ? (
          <Badge>Próximamente</Badge>
        ) : (
          counts && (
            <>
              <ProgressBar value={counts.pct / 100} label={`Avance de ${unit.title}`} tone={counts.pct >= 100 ? 'success' : 'primary'} />
              <span className={s.muted}>
                {done} de {counts.total} temas aprendidos
              </span>
            </>
          )
        )}
      </div>

      <SearchBox value={query} onChange={setQuery} label="Buscar un tema de esta unidad" placeholder="Buscar por tema o meta…" />
      <Legend />

      {topics.length === 0 ? (
        <EmptyState title="No encontramos ese tema" text="Prueba con otra palabra." />
      ) : (
        <Card noPadding className={shared.list}>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0 }} aria-label={`Temas de ${unit.title}`}>
            {topics.map((t) => {
              const st = uiState(snap, t.id);
              const out = !opener.inScope(t.id) && st !== 'learned' && st !== 'mastered';
              return (
                <li key={t.id}>
                  <TopicListRow
                    state={st}
                    title={t.title}
                    subtitle={out && st !== 'unavailable' ? `${STATE_LABEL[st]} · fuera de tu meta` : STATE_LABEL[st]}
                    dim={st === 'locked' || st === 'unavailable'}
                    onOpen={() => opener.open(t.id)}
                    onRoute={() => navigate(`/ruta/${t.unit}/${t.slug}`)}
                  />
                </li>
              );
            })}
          </ol>
        </Card>
      )}
      {opener.sheet}
    </>
  );
}
