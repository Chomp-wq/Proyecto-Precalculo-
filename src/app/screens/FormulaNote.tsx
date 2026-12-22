import f from './formula.module.css';

/** Lo que la persona escribió en «Mis apuntes» de un tema (nada si no escribió). */
export function TopicNote({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div className={f.ownNote} data-testid="topic-note" data-allow-select="">
      <span className={f.ownNoteLabel}>Mis apuntes</span>
      {text}
    </div>
  );
}
