import { FlaskConical } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CourseId } from '@/core/types';
import { COURSES, UNIT_BY_ID, unitsOfCourse } from '@/curriculum/curriculum';
import { COMING_SOON_LABEL, DISABLED_COURSES, ENABLED_COURSES, isCourseEnabled } from '@/config/release';
import { Badge, Button, Card, EmptyState, ProgressBar, Tabs, type TabItem } from '@/ui';
import { useSnapshot } from '../engine';
import { STATE_LABEL, uiState, unitTitle } from '../home/topicState';
import { FILTERS, enabledTopics, matchesFilter, searchTopics, type StateFilter } from '../map/search';
import { SearchBox } from '../map/SearchBox';
import { TopicListRow } from '../map/TopicListRow';
import { useTopicOpener } from '../map/TopicOpener';
import { useUrlState } from '../map/useUrlState';
import s from '../map/map.module.css';
import shared from '../home/shared.module.css';

const SHORT: Record<CourseId, string> = {
  precalculo: 'Precálculo',
  diferencial: 'Diferencial',
  integral: 'Integral',
  multivariable: 'Multivariable',
};
const PAGE = 40;

/** Mapa: cursos → unidades, con avance. Buscador de temas en todo el currículo. */
export function MapScreen() {
  const snap = useSnapshot();
  const navigate = useNavigate();
  const [query, setQuery] = useUrlState('q');
  const [rawFilter, setRawFilter] = useUrlState('f');
  const filter: StateFilter = FILTERS.find((f) => f.id === rawFilter)?.id ?? 'all';
  const setFilter = (f: StateFilter) => setRawFilter(f === 'all' ? '' : f);
  const [curso, setCurso] = useUrlState('curso');
  const [shown, setShown] = useState(PAGE);
  const opener = useTopicOpener();

  // Los cursos de la meta van primero.
  const order = useMemo(() => {
    const ids = COURSES.map((c) => c.id).filter(isCourseEnabled);
    return [...ids.filter((id) => snap.goal.includes(id)), ...ids.filter((id) => !snap.goal.includes(id))];
  }, [snap.goal]);
  const asked = curso as CourseId | '';
  const course: CourseId = asked && order.includes(asked) ? asked : order[0];
  const inGoal = snap.goal.includes(course);
  const meta = COURSES.find((c) => c.id === course)!;
  const summary = snap.courses.find((c) => c.course === course);

  const tabs: TabItem<CourseId>[] = order.map((id) => ({
    value: id,
    label: SHORT[id],
  }));

  const q = query.trim();
  const filtering = filter !== 'all';
  const due = useMemo(() => new Set(snap.dueReviews), [snap.dueReviews]);

  // Cuántos temas hay en cada estado (para las etiquetas de los filtros).
  const counts = useMemo(() => {
    const c: Record<StateFilter, number> = { all: 0, ready: 0, learning: 0, review: 0, learned: 0, mastered: 0 };
    for (const t of enabledTopics()) {
      const st = uiState(snap, t.id);
      c.all++;
      for (const f of FILTERS) if (f.id !== 'all' && matchesFilter(st, f.id, due.has(t.id))) c[f.id]++;
    }
    return c;
  }, [snap, due]);

  const results = useMemo(() => {
    if (!q && !filtering) return [];
    const base = q ? searchTopics(q) : enabledTopics();
    return base.filter((t) => matchesFilter(uiState(snap, t.id), filter, due.has(t.id)));
  }, [q, filtering, filter, snap, due]);

  useEffect(() => setShown(PAGE), [q, filter]);
  const showResults = !!q || filtering;
  const goRoute = (id: string) => {
    const [u, sl] = id.split('/');
    navigate(`/ruta/${u}/${sl}`);
  };

  return (
    <>
      <SearchBox value={query} onChange={setQuery} label="Buscar un tema, una unidad o lo que quieres lograr" placeholder="Busca por tema, unidad o meta…" />

      <div className={s.filters} role="group" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" className={s.filter} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
            {f.id !== 'all' && <span className={s.filterCount}>{counts[f.id]}</span>}
          </button>
        ))}
      </div>

      {showResults ? (
        results.length === 0 ? (
          <EmptyState
            title={filtering && !q ? 'Todavía no hay temas así' : 'No encontramos ese tema'}
            text={filtering && !q ? 'Cuando avances, aparecerán aquí.' : 'Prueba con otra palabra, por ejemplo «fracciones», «derivadas» o «factorizar».'}
            action={filtering ? <Button variant="secondary" onClick={() => setFilter('all')}>Quitar el filtro</Button> : undefined}
          />
        ) : (
          <>
            <p className={s.muted} role="status">
              {results.length} {results.length === 1 ? 'tema' : 'temas'}
              {filtering ? ` · ${FILTERS.find((f) => f.id === filter)!.label.toLowerCase()}` : ''}
            </p>
            <Card noPadding className={shared.list}>
              {results.slice(0, shown).map((t) => {
                const st = uiState(snap, t.id);
                return (
                  <TopicListRow
                    key={t.id}
                    state={st}
                    title={t.title}
                    subtitle={`${unitTitle(t.unit)} · ${SHORT[UNIT_BY_ID.get(t.unit)!.course]} · ${STATE_LABEL[st]}`}
                    dim={st === 'locked' || st === 'unavailable'}
                    onOpen={() => opener.open(t.id)}
                    onRoute={() => goRoute(t.id)}
                  />
                );
              })}
            </Card>
            {results.length > shown && (
              <Button variant="secondary" block onClick={() => setShown((n) => n + PAGE)}>
                Mostrar más ({results.length - shown})
              </Button>
            )}
          </>
        )
      ) : (
        <>
          {ENABLED_COURSES.length > 1 && (
            <Tabs<CourseId>
              tabs={tabs}
              value={course}
              onChange={setCurso}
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
          {DISABLED_COURSES.length > 0 && (
            <Card tone="soft" className={s.notice} data-testid="coming-soon">
              <p className={s.noticeText}>
                {COMING_SOON_LABEL}: {COURSES.filter((c) => DISABLED_COURSES.includes(c.id)).map((c) => c.title).join(', ')}.
              </p>
            </Card>
          )}
          <Card onClick={() => navigate('/laboratorio')} className={s.unit} aria-label="Laboratorio: grafica y explora funciones">
            <span className={s.unitHead}>
              <span className={s.unitTitle}>Laboratorio</span>
              <FlaskConical size={22} aria-hidden={true} />
            </span>
            <span className={s.unitDesc}>Grafica funciones, mueve deslizadores y explora derivadas, áreas y límites por tu cuenta.</span>
          </Card>
        </>
      )}
      {opener.sheet}
    </>
  );
}
