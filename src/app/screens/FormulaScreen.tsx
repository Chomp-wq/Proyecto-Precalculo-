import { BookOpenText, ChevronRight, FlaskConical, Star } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tex } from '@/content-ui/richtext';
import type { TopicContent } from '@/core/types';
import { TOPIC_BY_ID, UNITS } from '@/curriculum/curriculum';
import { Button, Card, EmptyState, Spinner, Tabs, type TabItem } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { norm, topicHref } from '../home/topicState';
import { SearchBox } from '../map/SearchBox';
import { FormulaCards } from './FormulaCards';
import { FormulaGlossary } from './FormulaGlossary';
import { FAV_KEY, latexSearchText, matchesAll, readIds, useTopicContents } from './formulaData';
import f from './formula.module.css';

type Tab = 'formulas' | 'glosario' | 'tarjetas';
const TABS: TabItem<Tab>[] = [
  { value: 'formulas', label: 'Fórmulas' },
  { value: 'glosario', label: 'Glosario' },
  { value: 'tarjetas', label: 'Tarjetas' },
];
const PAGE = 30;

function FormulaCard({
  id, content, fav, onFav, onLesson,
}: { id: string; content: TopicContent | undefined; fav: boolean; onFav: () => void; onLesson: () => void; }) {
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
    </Card>
  );
}

/** Formulario: fórmulas de los temas aprendidos (con búsqueda y favoritas), glosario y tarjetas de memoria. */
export function FormulaScreen() {
  const snap = useSnapshot();
  const engine = useEngine();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('formulas');
  const [query, setQuery] = useState('');
  const [favOnly, setFavOnly] = useState(false);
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
    const learned = new Set(ids);
    return UNITS.map((u) => ({
      unit: u,
      topics: u.topics.filter((t) => {
        if (!learned.has(t.id)) return false;
        if (favOnly && !favs.has(t.id)) return false;
        if (!query.trim()) return true;
        const c = contents.get(t.id);
        const hay = `${norm(t.title)} ${norm(u.title)} ${c ? c.lesson.formulas.map(latexSearchText).join(' ') : ''}`;
        return matchesAll(hay, query);
      }),
    })).filter((g) => g.topics.length > 0);
  }, [ids, favOnly, favs, query, contents]);

  const total = groups.reduce((n, g) => n + g.topics.length, 0);

  if (ids.length === 0) {
    return (
      <EmptyState
        icon={<BookOpenText size={28} aria-hidden={true} />}
        title="Tu formulario está vacío"
        text="Se llena solo: cada tema que aprendas agrega aquí sus fórmulas, su glosario y sus tarjetas de memoria."
        action={<Button onClick={() => navigate('/inicio')}>Ir a estudiar</Button>}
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
            <button type="button" className={f.pill} aria-pressed={favOnly} onClick={() => { setFavOnly((v) => !v); setShown(PAGE); }}>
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
                    <FormulaCard key={t.id} id={t.id} content={contents.get(t.id)} fav={favs.has(t.id)} onFav={() => toggleFav(t.id)} onLesson={() => navigate(topicHref(t.id))} />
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
          />
        </div>
      )}

      <Button variant="ghost" icon={<FlaskConical size={18} aria-hidden={true} />} onClick={() => navigate('/laboratorio')}>
        Abrir el Laboratorio
      </Button>
    </>
  );
}
