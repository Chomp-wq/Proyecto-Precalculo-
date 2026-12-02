import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { CourseId } from '@/core/types';
import { COURSES, TOPICS, UNIT_BY_ID, unitsOfCourse } from '@/curriculum/curriculum';
import { COMING_SOON_LABEL, ENABLED_COURSES, NEXT_RELEASE_SHORT, isCourseEnabled } from '@/config/release';
import { Badge, Button, Card, EmptyState, ProgressBar, Tabs, type TabItem } from '@/ui';
import { useSnapshot } from '../engine';
import { TopicRow } from '../home/StateIcon';
import { norm, uiState, unitTitle } from '../home/topicState';
import { SearchBox } from '../map/SearchBox';
import { useTopicOpener } from '../map/TopicOpener';
import s from '../map/map.module.css';
import shared from '../home/shared.module.css';

const SHORT: Record<CourseId, string> = {
  precalculo: 'Precálculo',
  diferencial: 'Diferencial',
  integral: 'Integral',
  multivariable: 'Multivariable',
};
const MAX_RESULTS = 40;

/** Mapa: cursos → unidades, con avance. Buscador de temas en todo el currículo. */
export function MapScreen() {
  const snap = useSnapshot();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const opener = useTopicOpener();

  // Los cursos de la meta van primero.
  const order = useMemo(() => {
    const ids = COURSES.map((c) => c.id).filter(isCourseEnabled);
    return [...ids.filter((id) => snap.goal.includes(id)), ...ids.filter((id) => !snap.goal.includes(id))];
  }, [snap.goal]);
  const asked = params.get('curso') as CourseId | null;
  const course: CourseId = asked && order.includes(asked) ? asked : order[0];
  const inGoal = snap.goal.includes(course);
  const meta = COURSES.find((c) => c.id === course)!;
  const summary = snap.courses.find((c) => c.course === course);

  const tabs: TabItem<CourseId>[] = order.map((id) => ({
    value: id,
    label: SHORT[id],
  }));

  const q = norm(query);
  const results = useMemo(() => (q ? TOPICS.filter((t) => isCourseEnabled(UNIT_BY_ID.get(t.unit)!.course) && norm(t.title).includes(q)) : []), [q]);

  return (
    <>
      <SearchBox value={query} onChange={setQuery} label="Buscar un tema" placeholder="Buscar un tema…" />

      {q ? (
        results.length === 0 ? (
          <EmptyState title="No encontramos ese tema" text="Prueba con otra palabra, por ejemplo «fracciones» o «factorizar»." />
        ) : (
          <>
            <p className={s.muted} role="status">
              {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
            </p>
            <Card noPadding className={shared.list}>
              {results.slice(0, MAX_RESULTS).map((t) => {
                const st = uiState(snap, t.id);
                return (
                  <TopicRow
                    key={t.id}
                    state={st}
                    title={t.title}
                    subtitle={`${unitTitle(t.unit)} · ${SHORT[UNIT_BY_ID.get(t.unit)!.course]}`}
                    dim={st === 'locked' || st === 'unavailable'}
                    onClick={() => opener.open(t.id)}
                  />
                );
              })}
            </Card>
            {results.length > MAX_RESULTS && <p className={s.more}>Mostramos {MAX_RESULTS}. Escribe más para afinar.</p>}
          </>
        )
      ) : (
        <>
          {ENABLED_COURSES.length > 1 && (
            <Tabs<CourseId>
              tabs={tabs}
              value={course}
              onChange={(c) => setParams({ curso: c }, { replace: true })}
              label="Cursos"
              idPrefix="map"
              className={s.tabs}
            />
          )}
          <div role="tabpanel" id={`map-panel-${course}`} aria-labelledby={`map-tab-${course}`} className={s.unitStack}>
            <div>
              <h2 className={s.h2}>
                {meta.title} {inGoal && <Badge tone="primary">En tu meta</Badge>}
              </h2>
              <p className={s.courseDesc}>{meta.description}</p>
            </div>

            {!inGoal && (
              <Card tone="soft" className={s.notice}>
                <p className={s.noticeText}>
                  Este curso no está en tu meta, así que aquí solo puedes explorarlo. Si quieres estudiarlo, agrégalo a tu meta: tu avance no se pierde.
                </p>
                <Button variant="secondary" onClick={() => navigate('/ajustes/meta')}>
                  Cambiar mi meta
                </Button>
              </Card>
            )}

            {unitsOfCourse(course).map((u) => {
              const counts = summary?.units.find((x) => x.unit === u.id)?.counts;
              const soon = u.topics.every((t) => snap.available[t.id] === false);
              const done = counts ? counts.learned + counts.mastered : 0;
              const total = counts?.total ?? 0;
              return (
                <Card key={u.id} onClick={() => navigate(`/mapa/${u.id}`)} className={s.unit} aria-label={`${u.title}${soon ? ', próximamente' : `, ${done} de ${total} temas`}`}>
                  <span className={s.unitHead}>
                    <span className={s.unitTitle}>{u.title}</span>
                    {soon ? <Badge>Próximamente</Badge> : <span className={s.pct}>{counts?.pct ?? 0}%</span>}
                  </span>
                  <span className={s.unitDesc}>{u.description}</span>
                  {!soon && (
                    <>
                      <ProgressBar value={(counts?.pct ?? 0) / 100} label={`Avance de ${u.title}`} tone={(counts?.pct ?? 0) >= 100 ? 'success' : 'primary'} />
                      <span className={s.unitCounts}>
                        <span>
                          <b>{counts?.mastered ?? 0}</b> dominados
                        </span>
                        <span>
                          <b>{counts?.learned ?? 0}</b> aprendidos
                        </span>
                        <span>
                          <b>{(counts?.learning ?? 0) + (counts?.review ?? 0)}</b> en curso
                        </span>
                        <span>
                          <b>{total}</b> temas
                        </span>
                      </span>
                    </>
                  )}
                </Card>
              );
            })}
          </div>
          <Card tone="soft" className={s.notice} data-testid="coming-soon">
            <p className={s.noticeText}>
              <b>{COMING_SOON_LABEL}.</b> Cálculo diferencial, integral y multivariable llegan en la versión {NEXT_RELEASE_SHORT}.
            </p>
          </Card>
        </>
      )}
      {opener.sheet}
    </>
  );
}
