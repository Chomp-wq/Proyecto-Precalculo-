import { Calculator as CalcIcon, PenLine } from 'lucide-react';
import { useRef, useState } from 'react';
import { Calculator, AnswerInput } from '@/content-ui/input';
import { FigureView } from '@/content-ui/figures';
import { RichTextView } from '@/content-ui/richtext';
import type { CheckResult, Problem, StudentAnswer } from '@/core/types';
import { Button, Card } from '@/ui';
import { Scratchpad, type Stroke } from './Scratchpad';
import s from './problem.module.css';

export interface ProblemCardProps {
  problem: Problem;
  value: StudentAnswer | undefined;
  onChange: (v: StudentAnswer) => void;
  /** Semilla del ejercicio: baraja de forma estable las opciones y elementos de orden. */
  seed: number;
  disabled?: boolean;
  /** Veredicto de la última comprobación (colorea el campo o las partes). */
  result?: CheckResult;
  /** «Listo» / Enter en el último campo. */
  onSubmit?: () => void;
  /** Solo para leer (ejercicio guiado o revisión): sin campo de respuesta, salvo que haga falta para entenderlo. */
  readOnly?: boolean;
  /** Sin botón «Borrador» (al revisar preguntas ya contestadas). */
  noScratch?: boolean;
}

/** Tipos cuyo enunciado no se entiende sin ver las opciones o los incisos. */
const WITH_OPTIONS = new Set(['choice', 'multichoice', 'order', 'multi']);

/**
 * Enunciado + figura + campo de respuesta (+ calculadora si `problem.calc`).
 * Debe estar dentro de un `MathInputProvider` (`ExerciseLayout` ya lo incluye).
 */
export function ProblemCard({ problem, value, onChange, seed, disabled, result, onSubmit, readOnly, noScratch }: ProblemCardProps) {
  const [calc, setCalc] = useState(false);
  /** Ejercicio con el borrador abierto: si cambia el ejercicio, se cierra solo y empieza en blanco. */
  const [sketching, setSketching] = useState<Problem | null>(null);
  const sketch = useRef<{ problem: Problem; strokes: Stroke[] }>({ problem, strokes: [] });
  if (sketch.current.problem !== problem) sketch.current = { problem, strokes: [] };
  const statement = (
    <>
      <div className={s.statement}>
        <RichTextView text={problem.statement} />
      </div>
      {problem.figure && (
        <div className={s.figure}>
          <FigureView figure={problem.figure} />
        </div>
      )}
    </>
  );
  return (
    <Card className={s.card} aria-label="Ejercicio">
      {statement}
      {(!readOnly || value !== undefined || WITH_OPTIONS.has(problem.answer.kind)) && (
        <div className={s.answer}>
          <AnswerInput
            spec={problem.answer}
            value={value}
            onChange={onChange}
            seed={seed}
            disabled={disabled || readOnly}
            result={result}
            onSubmit={onSubmit}
          />
        </div>
      )}
      {(problem.calc || !noScratch) && (
        <div className={s.calcRow}>
          {!noScratch && (
            <Button variant="secondary" size="sm" icon={<PenLine size={18} aria-hidden={true} />} onClick={() => setSketching(problem)}>
              Borrador
            </Button>
          )}
          {problem.calc && (
            <Button variant="secondary" size="sm" icon={<CalcIcon size={18} aria-hidden={true} />} onClick={() => setCalc(true)} disabled={disabled}>
              Calculadora
            </Button>
          )}
        </div>
      )}
      {problem.calc && <Calculator open={calc} onClose={() => setCalc(false)} />}
      {sketching === problem && (
        <Scratchpad strokes={sketch.current.strokes} onClose={() => setSketching(null)}>
          {statement}
        </Scratchpad>
      )}
    </Card>
  );
}
