import { Shuffle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FigureView } from '@/content-ui/figures';
import { RichTextView } from '@/content-ui/richtext';
import { createRng } from '@/core/gen';
import type { Problem, TopicContent } from '@/core/types';
import { Button } from '@/ui';
import { problemSeed, SolutionSteps, type SolutionMode } from '../problem';
import s from './lesson.module.css';

const TITLE: Record<SolutionMode, string> = {
  read: 'Ejemplo resuelto',
  guided: 'Ejemplo guiado',
  narrated: 'Ejemplo narrado',
};

function freshSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff);
}

function generate(content: TopicContent, seed: number): Problem | null {
  try {
    return content.generate(createRng(seed), { level: 1 });
  } catch {
    return null;
  }
}

export interface ExampleSectionProps {
  content: TopicContent;
  mode: SolutionMode;
  index: number;
}

/** Ejemplo de estudio generado con el propio tema (nivel 1). No cuenta para el dominio. */
export function ExampleSection({ content, mode, index }: ExampleSectionProps) {
  const [seed, setSeed] = useState(freshSeed);
  const [n, setN] = useState(0);
  const problem = useMemo(() => generate(content, seed), [content, seed]);

  return (
    <section className={s.card} data-section={`example:${index}`} aria-label={TITLE[mode]}>
      <div className={s.cardHead}>
        <h2 className={s.h2}>{TITLE[mode]}</h2>
        <span className={s.muted}>Para estudiar: no cuenta para tu dominio</span>
      </div>
      {problem ? (
        <>
          <div className={s.exStatement}>
            <RichTextView text={problem.statement} />
            {problem.figure && (
              <div className={s.figureBox}>
                <FigureView figure={problem.figure} />
              </div>
            )}
          </div>
          <SolutionSteps key={`${n}-${mode}`} steps={problem.solution} mode={mode} seed={problemSeed(problem)} />
          <Button
            variant="secondary"
            block
            icon={<Shuffle size={18} aria-hidden={true} />}
            onClick={() => {
              setSeed(freshSeed());
              setN((v) => v + 1);
            }}
          >
            Otro ejemplo
          </Button>
        </>
      ) : (
        <p className={s.muted}>No pudimos preparar un ejemplo ahora. Inténtalo de nuevo.</p>
      )}
    </section>
  );
}
