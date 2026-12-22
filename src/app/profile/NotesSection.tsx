import { StickyNote } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Card, ListItem } from '@/ui';
import { useEngine } from '../engine';
import s from './profile.module.css';

/** Listado de «Mis apuntes»: los temas donde escribiste algo; tocar uno abre su lección. */
export function NotesSection() {
  const engine = useEngine();
  const navigate = useNavigate();
  const items = useMemo(
    () =>
      [...TOPIC_BY_ID.values()]
        .map((t) => ({ t, text: engine.getNote(t.id).trim() }))
        .filter((x) => x.text)
        .sort((a, b) => a.t.title.localeCompare(b.t.title, 'es')),
    [engine],
  );
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="prof-notes" className={s.section}>
      <h2 id="prof-notes" className={s.h2}>
        Mis apuntes ({items.length})
      </h2>
      <Card noPadding className={s.links}>
        {items.map(({ t, text }) => (
          <ListItem
            key={t.id}
            leading={<StickyNote size={22} aria-hidden={true} />}
            title={t.title}
            subtitle={text.length > 90 ? `${text.slice(0, 90)}…` : text}
            onClick={() => navigate(`/tema/${t.id}`)}
          />
        ))}
      </Card>
    </section>
  );
}
