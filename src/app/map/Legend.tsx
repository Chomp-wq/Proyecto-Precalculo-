import { ChevronDown } from 'lucide-react';
import { StateIcon } from '../home/StateIcon';
import { STATE_LABEL, STATE_ORDER } from '../home/topicState';
import { Card } from '@/ui';
import s from './map.module.css';

export function Legend() {
  return (
    <Card flat>
      <details>
        <summary className={s.legendSummary}>
          Leyenda de colores e iconos <ChevronDown size={18} aria-hidden={true} style={{ marginLeft: 'auto' }} />
        </summary>
        <ul className={s.legend}>
          {STATE_ORDER.map((st) => (
            <li key={st}>
              <StateIcon state={st} className={s.dot} />
              {STATE_LABEL[st]}
            </li>
          ))}
        </ul>
      </details>
    </Card>
  );
}
