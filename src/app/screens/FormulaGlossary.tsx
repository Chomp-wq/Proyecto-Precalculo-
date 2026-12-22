import { useMemo, useState } from 'react';
import { RichTextView } from '@/content-ui/richtext';
import type { TopicContent } from '@/core/types';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Card, EmptyState, Spinner } from '@/ui';
import { norm, topicHref } from '../home/topicState';
import { SearchBox } from '../map/SearchBox';
import { buildGlossary, initialOf } from './formulaData';
import f from './formula.module.css';

const PAGE = 60;

/** Glosario: los términos clave de las lecciones que ya aprendiste, en orden alfabético. */
export function FormulaGlossary({
  ids, contents, loading, onLesson,
}: { ids: readonly string[]; contents: ReadonlyMap<string, TopicContent>; loading: boolean; onLesson: (href: string) => void; }) {
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const all = useMemo(() => buildGlossary(contents, ids), [contents, ids]);
  const q = norm(query);
  const list = useMemo(
    () => (q ? all.filter((e) => norm(e.term).includes(q) || e.defs.some((d) => norm(d.def).includes(q))) : all),
    [all, q],
  );
  const visible = list.slice(0, shown);

  const groups = useMemo(() => {
    const out: { letter: string; items: typeof visible }[] = [];
    for (const e of visible) {
      const l = initialOf(e.term);
      const last = out[out.length - 1];
      if (last && last.letter === l) last.items.push(e);
      else out.push({ letter: l, items: [e] });
    }
    return out;
  }, [visible]);

  return (
    <div className={f.stack}>
      <SearchBox value={query} onChange={(v) => { setQuery(v); setShown(PAGE); }} label="Buscar en el glosario" placeholder="Buscar un término…" />
      {loading && all.length === 0 ? (
        <Spinner size={28} label="Cargando el glosario" />
      ) : all.length === 0 ? (
        <EmptyState title="Tu glosario está vacío" text="Se llena con los términos clave de cada tema que aprendes." />
      ) : list.length === 0 ? (
        <EmptyState title="Nada coincide" text="Prueba con otra palabra." />
      ) : (
        <>
          <p className={f.muted} role="status">
            {list.length} {list.length === 1 ? 'término' : 'términos'}{loading ? ' · cargando más…' : ''}
          </p>
          {groups.map((g) => (
            <section key={g.letter} aria-label={`Letra ${g.letter}`}>
              <h2 className={f.letter}>{g.letter}</h2>
              <div className={f.dl}>
                {g.items.map((e) => (
                  <Card key={e.term} className={f.entry}>
                    <h3 className={f.term}>{e.term}</h3>
                    {e.defs.map((d) => (
                      <div key={d.topicId} className={f.def}>
                        <RichTextView text={d.def} />
                        <button type="button" className={f.link} onClick={() => onLesson(topicHref(d.topicId))}>
                          Lección: {TOPIC_BY_ID.get(d.topicId)?.title}
                        </button>
                      </div>
                    ))}
                  </Card>
                ))}
              </div>
            </section>
          ))}
          {list.length > shown && (
            <Button variant="secondary" block onClick={() => setShown((n) => n + PAGE)}>
              Mostrar más ({list.length - shown})
            </Button>
          )}
        </>
      )}
    </div>
  );
}
