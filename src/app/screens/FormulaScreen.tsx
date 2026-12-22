import { BookOpenText, ChevronRight, FlaskConical, Star } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tex } from '@/content-ui/richtext';
import type { TopicContent } from '@/core/types';
import { TOPIC_BY_ID, UNITS } from '@/curriculum/curriculum';
import { Button, Card, EmptyState, Spinner, Tabs, type TabItem } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { topicHref } from '../home/topicState';
import { SearchBox } from '../map/SearchBox';
import { makeDoc, searchDocs } from '../map/textSearch';
import { useUrlState } from '../map/useUrlState';
import { studyBlock } from '../studyBlock';
import { StudyBlocked } from '../StudyBlocked';
import { FormulaCards } from './FormulaCards';
import { FormulaGlossary } from './FormulaGlossary';
import { FAV_KEY, latexSearchText, readIds, useTopicContents } from './formulaData';
import { TopicNote } from './FormulaNote';
import f from './formula.module.css';

type Tab = 'formulas' | 'glosario' | 'tarjetas';
const TABS: TabItem<Tab>[] = [
  { value: 'formulas', label: 'Fórmulas' },
  { value: 'glosario', label: 'Glosario' },
  { value: 'tarjetas', label: 'Tarjetas' },
];
const PAGE = 30;

function FormulaCard({
  id, content, note, fav, onFav, onLesson,
}: { id: string; content: TopicContent | undefined; note: string; fav: boolean; onFav: () => void; onLesson: () => void; }) {
  const t = TOPIC_BY_ID.get(id)!;
  return (
    <Card className={f.card} data-testid={`formula-${id}`}>
      <div className={f.head}>
        <span className={f.title}>{t.title}</span>
        <button type="button" className={f.star} aria-pressed={fav} aria-label={fav ? `Quitar ${t.title} de favoritas` : `Marcar ${t.title} como favorita`} onClick={onFav}>
          <Star size={22} aria-hidden={true} fill={fav ? 'currentColor' : 'none'} />
        </button>
        <button type="button" className={f.link} onClick={onLesson} aria-label={`Ver la lección: ${t.title}`}>
          Lección <ChevronRight size={16} aria-hidden={true} />
        </button>
      </div>
      {!content ? (
        <Spinner size={20} label="Cargando fórmulas" />
      ) : content.lesson.formulas.length > 0 ? (
        <div className={f.tex}>
          {content.lesson.formulas.map((x, i) => (
            <Tex key={i} latex={x} display />
          ))}
        </div>
      ) : (
        <span className={f.muted}>Este tema no tiene fórmulas destacadas.</span>
      )}
      <TopicNote text={note} />
    </Card>
  );
}

export function FormulaScreen() {
  const snap = useSnapshot();
  const navigate = useNavigate();
  const block = studyBlock(snap, 'el Formulario');
  if (block) return <StudyBlocked block={block} />;
  return <FormulaBody onEmpty={() => navigate('/inicio')} />;
}

/** Formulario: fórmulas de los temas aprendidos (con búsqueda y favoritas), glosario y tarjetas de memoria. */
function FormulaBody({ onEmpty }: { onEmpty: () => void }) {
  const snap = useSnapshot();
  const engine = useEngine();
  const navigate = useNavigate();
  const [rawTab, setRawTab] = useUrlState('tab');
  const tab: Tab = TABS.find((t) => t.value === rawTab)?.value ?? 'formulas';
  const setTab = (t: Tab) => setRawTab(t === 'formulas' ? '' : t);
  const [query, setQuery] = useUrlState('q');
  const [rawFav, setRawFav] = useUrlState('fav');
  const favOnly = rawFav === '1';
  const [shown, setShown] = useState(PAGE);
  const [favs, setFavs] = useState<ReadonlySet<string>>(() => new Set(readIds(engine.getSetting(FAV_KEY))));

  const ids = useMemo(() => snap.formulary.filter((id) => TOPIC_BY_ID.has(id)), [snap.formulary]);
  const { contents, loading } = useTopicContents(ids);

  const toggleFav = useCallback(
    (id: string) =>
      setFavs((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        engine.setSetting(FAV_KEY, next.size ? [...next] : undefined);
        return next;
      }),
    [engine],
  );

  const groups = useMemo(() => {
    const list = ids.filter((id) => !favOnly || favs.has(id)).map((id) => TOPIC_BY_ID.get(id)!);
    const unitOf = new Map(UNITS.map((u) => [u.id, u]));
    let ranked = list;
    if (query.trim()) {
      ranked = searchDocs(
        list,
        (t) =>
          makeDoc([
            [t.title, 1],
            [unitOf.get(t.unit)!.title, 0.45],
            [contents.get(t.id)?.lesson.formulas.map(latexSearchText).join(' ') ?? '', 0.3],
            [engine.getNote(t.id), 0.35],
          ]),
        query,
      );
    }
    // Sin búsqueda, en el orden del curso; con búsqueda, primero la unidad del mejor resultado.
    const units = query.trim() ? [...new Set(ranked.map((t) => t.unit))].map((id) => unitOf.get(id)!) : UNITS;
    return units
      .map((u) => ({ unit: u, topics: query.trim() ? ranked.filter((t) => t.unit === u.id) : u.topics.filter((t) => ranked.includes(t)) }))
      .filter((g) => g.topics.length > 0);
  }, [ids, favOnly, favs, query, contents, engine]);

  const total = groups.reduce((n, g) => n + g.topics.length, 0);

  if (ids.length === 0) {
    return (
      <EmptyState
        icon={<BookOpenText size={28} aria-hidden={true} />}
        title="Tu formulario está vacío"
        text="Se llena solo: cada tema que aprendas agrega aquí sus fórmulas, su glosario y sus tarjetas de memoria."
        action={<Button onClick={onEmpty}>Ir a estudiar</Button>}
      />
    );
  }

  let budget = shown;
  return (
    <>
      <Tabs<Tab> tabs={TABS} value={tab} onChange={setTab} label="Secciones del formulario" idPrefix="fm" />

      {tab === 'formulas' && (
        <div role="tabpanel" id="fm-panel-formulas" aria-labelledby="fm-tab-formulas" className={f.stack}>
          <SearchBox value={query} onChange={(v) => { setQuery(v); setShown(PAGE); }} label="Buscar en el formulario" placeholder="Busca por tema, unidad o fórmula…" />
          <div className={f.chipRow}>
            <button type="button" className={f.pill} aria-pressed={favOnly} onClick={() => { setRawFav(favOnly ? '' : '1'); setShown(PAGE); }}>
              <Star size={16} aria-hidden={true} fill={favOnly ? 'currentColor' : 'none'} /> Favoritas{favs.size ? ` (${favs.size})` : ''}
            </button>
          </div>
          {query.trim() && loading && <p className={f.muted} role="status">Buscando también dentro de las fórmulas…</p>}
          {total === 0 ? (
            <EmptyState
              title={favOnly && !query.trim() ? 'Aún no tienes favoritas' : 'Nada coincide'}
              text={favOnly && !query.trim() ? 'Toca la estrella de un tema para tenerlo a la mano.' : 'Prueba con otra palabra, por ejemplo «raíz», «derivada» o «x^2».'}
            />
          ) : (
            groups.map((g) => {
              const list = g.topics.slice(0, Math.max(0, budget));
              budget -= list.length;
              if (list.length === 0) return null;
              return (
                <section key={g.unit.id} className={f.group} aria-labelledby={`fu-${g.unit.id}`}>
                  <h2 id={`fu-${g.unit.id}`} className={f.h2}>
                    {g.unit.title}
                  </h2>
                  {list.map((t) => (
                    <FormulaCard key={t.id} id={t.id} content={contents.get(t.id)} note={engine.getNote(t.id).trim()} fav={favs.has(t.id)} onFav={() => toggleFav(t.id)} onLesson={() => navigate(topicHref(t.id))} />
                  ))}
                </section>
              );
            })
          )}
          {total > shown && (
            <Button variant="secondary" block onClick={() => setShown((n) => n + PAGE)}>
              Mostrar más ({total - shown})
            </Button>
          )}
        </div>
      )}

      {tab === 'glosario' && (
        <div role="tabpanel" id="fm-panel-glosario" aria-labelledby="fm-tab-glosario">
          <FormulaGlossary ids={ids} contents={contents} loading={loading} onLesson={(href) => navigate(href)} />
        </div>
      )}

      {tab === 'tarjetas' && (
        <div role="tabpanel" id="fm-panel-tarjetas" aria-labelledby="fm-tab-tarjetas">
          <FormulaCards
            ids={ids}
            contents={contents}
            loading={loading}
            favs={favs}
            getSetting={(k) => engine.getSetting(k)}
            setSetting={(k, v) => engine.setSetting(k, v)}
            getNote={(id) => engine.getNote(id).trim()}
          />
        </div>
      )}

      <Button variant="ghost" icon={<FlaskConical size={18} aria-hidden={true} />} onClick={() => navigate('/laboratorio')}>
        Abrir el Laboratorio
      </Button>
    </>
  );
}
