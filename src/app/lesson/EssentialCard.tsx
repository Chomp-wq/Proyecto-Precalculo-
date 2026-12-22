import { RichTextView, Tex } from '@/content-ui/richtext';
import type { TopicContent } from '@/core/types';
import { Button } from '@/ui';
import s from './lesson.module.css';

/** Idea clave y hasta 3 fórmulas de un tema. */
export function EssentialParts({ lesson }: { lesson: TopicContent['lesson'] }) {
  return (
    <>
      <div className={s.essentialPart}>
        <strong>Idea clave</strong>
        <RichTextView text={lesson.intro} />
      </div>
      {lesson.formulas.length > 0 && (
        <div className={s.essentialPart}>
          <strong>Fórmulas</strong>
          <ul className={s.formulas}>
            {lesson.formulas.slice(0, 3).map((f, i) => (
              <li key={i}>
                <Tex latex={f} display />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

/** «Lo esencial» de un tema que ya aprendiste: idea clave, fórmulas y el error típico, en una pantalla. */
export function EssentialCard({ content, onFull }: { content: TopicContent; onFull: () => void }) {
  const { lesson } = content;
  const mistake = lesson.mistakes[0];
  return (
    <section className={s.card} data-section="essential" aria-label="Lo esencial">
      <h2 className={s.h2}>Lo esencial</h2>
      <p className={s.muted}>Un repaso rápido, en una sola pantalla.</p>
      <EssentialParts lesson={lesson} />
      {mistake && (
        <div className={s.essentialPart}>
          <strong>Error típico</strong>
          <RichTextView text={mistake.why} />
        </div>
      )}
      <Button variant="secondary" block onClick={onFull}>
        Ver la lección completa
      </Button>
    </section>
  );
}
