import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { LessonPlan } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Spinner, cx } from '@/ui';
import { useTopicContent } from '../engine';
import { EssentialParts } from './EssentialCard';
import s from './lesson.module.css';

const REASON: Record<LessonPlan['refresh'][number]['reason'], string> = {
  forgotten: 'Hace tiempo que no lo usas.',
  weak: 'Conviene tenerlo fresco.',
  mistakes: 'Aquí tuviste algún tropiezo.',
};

/** El contenido del tema previo se carga hasta que se abre. */
function Essentials({ id }: { id: string }) {
  const st = useTopicContent(id);
  if (st.status === 'loading') return <Spinner size={24} label="Cargando lo esencial" />;
  if (st.status === 'error') {
    return (
      <>
        <p className={s.muted}>No pudimos cargar este repaso.</p>
        <Button variant="secondary" onClick={st.retry}>
          Reintentar
        </Button>
      </>
    );
  }
  return <EssentialParts lesson={st.content.lesson} />;
}

function Item({ topicId, reason }: LessonPlan['refresh'][number]) {
  const [open, setOpen] = useState(false);
  const title = TOPIC_BY_ID.get(topicId)?.title ?? topicId;
  return (
    <li className={s.refreshItem}>
      <strong>{title}</strong>
      <span className={s.muted}>{REASON[reason]}</span>
      <button type="button" className={s.refreshBtn} aria-expanded={open} aria-label={`Lo esencial de «${title}»`} onClick={() => setOpen((v) => !v)}>
        Lo esencial
        <ChevronDown size={20} aria-hidden={true} className={cx(s.chev, open && s.chevOpen)} />
      </button>
      {open && <Essentials id={topicId} />}
    </li>
  );
}

/** Temas previos que conviene recordar antes de empezar. No bloquea nada. */
export function RefreshCard({ items }: { items: LessonPlan['refresh'] }) {
  return (
    <section className={s.card} data-section="refresh" aria-label="Antes de empezar, recuerda">
      <h2 className={s.h2}>Antes de empezar, recuerda</h2>
      <ul className={s.refreshList}>
        {items.map((r) => (
          <Item key={r.topicId} {...r} />
        ))}
      </ul>
    </section>
  );
}
