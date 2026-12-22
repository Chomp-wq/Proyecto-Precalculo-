import { useState } from 'react';
import type { DailyGoal } from '@/core/engine';
import { SegmentedControl } from '@/ui';
import s from './home.module.css';

const MINUTES = ['5', '10', '20'];
const EXERCISES = ['5', '10', '20'];

/** Elige la meta diaria: minutos o número de ejercicios (5, 10 o 20). */
export function DailyGoalPicker({ goal, onChange }: { goal: DailyGoal; onChange: (g: DailyGoal) => void }) {
  const [kind, setKind] = useState<DailyGoal['kind']>(goal.kind);
  const options = (kind === 'minutes' ? MINUTES : EXERCISES).map((v) => ({ value: v, label: kind === 'minutes' ? `${v} min` : `${v} ejercicios` }));
  const current = goal.kind === kind && options.some((o) => o.value === String(goal.n)) ? String(goal.n) : '';
  return (
    <div className={s.goalPicker}>
      <SegmentedControl<DailyGoal['kind']>
        label="Medir la meta en"
        value={kind}
        onChange={(k) => {
          setKind(k);
          onChange({ kind: k, n: 10 });
        }}
        options={[
          { value: 'minutes', label: 'Minutos' },
          { value: 'exercises', label: 'Ejercicios' },
        ]}
      />
      <SegmentedControl<string>
        label={kind === 'minutes' ? 'Minutos por día' : 'Ejercicios por día'}
        value={current}
        onChange={(v) => onChange({ kind, n: Number(v) })}
        options={options}
      />
    </div>
  );
}
