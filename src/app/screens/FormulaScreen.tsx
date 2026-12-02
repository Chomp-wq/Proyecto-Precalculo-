import { BookOpenText, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tex } from '@/content-ui/richtext';
import { TOPIC_BY_ID, UNITS } from '@/curriculum/curriculum';
import { Button, Card, EmptyState, Spinner } from '@/ui';
import { useSnapshot, useTopicContent } from '../engine';
import { norm, topicHref } from '../home/topicState';
import { SearchBox } from '../map/SearchBox';
import s from '../profile/profile.module.css';

function FormulaCard({ id }: { id: string }) {
  const navigate = useNavigate();
  const t = TOPIC_BY_ID.get(id)!;
  const c = useTopicContent(id);
  return (
    <Card className={s.formulaCard} data-testid={`formula-${id}`}>
      <div className={s.formulaHead}>
        <span className={s.formulaTitle}>{t.title}</span>
        <button type="button" className={s.formulaLink} onClick={() => navigate(topicHref(id))} aria-label={`Ver la lección: ${t.title}`}>
          Lección <ChevronRight size={16} aria-hidden={true} />
        </button>
      </div>
      {c.status === 'loading' && <Spinner size={20} label="Cargando fórmulas" />}
      {c.status === 'error' && (
        <Button size="sm" variant="secondary" onClick={c.retry}>
          No se pudo cargar. Reintentar
        </Button>
      )}
      {c.status === 'ready' &&
        (c.content.lesson.formulas.length > 0 ? (
          <div className={s.formulaTex}>
            {c.content.lesson.formulas.map((f, i) => (
              <Tex key={i} latex={f} display />
            ))}
          </div>
        ) : (
          <span className={s.muted}>Este tema no tiene fórmulas destacadas.</span>
        ))}
    </Card>
  );
}

/** Formulario: fórmulas de los temas aprendidos, por unidad. Se llena solo al aprender. */
export function FormulaScreen() {
  const snap = useSnapshot();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const q = norm(query);

  const groups = useMemo(() => {
    const learned = new Set(snap.formulary.filter((id) => TOPIC_BY_ID.has(id)));
    return UNITS.map((u) => ({
      unit: u,
      topics: u.topics.filter((t) => learned.has(t.id) && (!q || norm(t.title).includes(q) || norm(u.title).includes(q))),
    })).filter((g) => g.topics.length > 0);
  }, [snap.formulary, q]);

  if (snap.formulary.length === 0) {
    return (
      <EmptyState
        icon={<BookOpenText size={28} aria-hidden={true} />}
        title="Tu formulario está vacío"
        text="Se llena solo: cada tema que aprendas agrega aquí sus fórmulas, ordenadas por unidad."
        action={<Button onClick={() => navigate('/inicio')}>Ir a estudiar</Button>}
      />
    );
  }
  return (
    <>
      <SearchBox value={query} onChange={setQuery} label="Filtrar el formulario" placeholder="Filtrar por tema o unidad…" />
      {groups.length === 0 ? (
        <EmptyState title="Nada coincide" text="Prueba con otra palabra." />
      ) : (
        groups.map((g) => (
          <section key={g.unit.id} className={s.group} aria-labelledby={`fu-${g.unit.id}`}>
            <h2 id={`fu-${g.unit.id}`} className={s.h2}>
              {g.unit.title}
            </h2>
            {g.topics.map((t) => (
              <FormulaCard key={t.id} id={t.id} />
            ))}
          </section>
        ))
      )}
    </>
  );
}
