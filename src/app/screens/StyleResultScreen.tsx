import { Info } from 'lucide-react';
import { MODALITIES, MODALITY_INFO, type StyleResult } from '@/curriculum/styleTest';
import { Button, Card, Chip, MODALITY_ICON, ModalityBadge, ProgressBar, Screen, TopBar } from '@/ui';
import s from './flow.module.css';

export interface StyleResultScreenProps {
  result: StyleResult;
  onContinue: () => void;
  onRetake: () => void;
}

const APPROACH_TEXT: Record<StyleResult['approach'], string> = {
  'theory-first': 'Primero la teoría y después la práctica: cada tema empezará con la explicación y luego pasarás a los ejercicios.',
  'practice-first': 'Primero la práctica: intentarás un ejercicio antes de ver la teoría, y la explicación estará a un toque cuando la necesites.',
  balanced: 'Teoría y práctica alternadas: un poco de explicación, un ejercicio, y así sucesivamente.',
};

const PACING_TEXT: Record<StyleResult['pacing'], string> = {
  sequential: 'Avanzarás paso a paso y en orden, sin saltos.',
  global: 'Verás primero el panorama y para qué sirve cada tema, y después los detalles.',
};

export function StyleResultScreen({ result, onContinue, onRetake }: StyleResultScreenProps) {
  const [main, second] = result.ranking;
  const pct = (m: (typeof MODALITIES)[number]) => Math.round(result.declared[m] * 100);

  return (
    <Screen
      top={<TopBar title="Tu perfil" />}
      bottom={
        <div className={s.stickyActions}>
          <div className={s.stickyInner}>
            <Button size="lg" block onClick={onContinue}>
              Continuar
            </Button>
            <Button variant="ghost" block onClick={onRetake}>
              Repetir el cuestionario
            </Button>
          </div>
        </div>
      }
    >
      <Card tone="soft" className={s.mainCard}>
        <span className={s.para}>Tu forma principal de aprender</span>
        <div>
          <ModalityBadge modality={main} />
        </div>
        <h2 className={s.mainTitle}>{MODALITY_INFO[main].name}</h2>
        <p>{MODALITY_INFO[main].description}</p>
        <div className={s.tagRow}>
          <span className={s.para}>Después:</span>
          <ModalityBadge modality={second} />
        </div>
      </Card>

      <Card>
        <h3 className={s.sectionTitle}>Tu mezcla</h3>
        <div className={s.bars}>
          {result.ranking.map((m) => {
            const Icon = MODALITY_ICON[m];
            return (
              <div key={m} className={s.barRow}>
                <div className={s.barHead}>
                  <span className={s.barName}>
                    <Icon size={18} aria-hidden={true} />
                    {MODALITY_INFO[m].name}
                  </span>
                  <span className={s.pct}>{pct(m)} %</span>
                </div>
                <ProgressBar value={result.declared[m]} label={`${MODALITY_INFO[m].name}: ${pct(m)} por ciento`} tone={m} large />
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <h3 className={s.sectionTitle}>Cómo se adaptará Dominio</h3>
        <p className={s.para}>{MODALITY_INFO[main].adaptation}</p>
        <p className={s.para}>Como segundo apoyo ({MODALITY_INFO[second].name}): {MODALITY_INFO[second].adaptation}</p>
        <p className={s.para}>{APPROACH_TEXT[result.approach]}</p>
        <p className={s.para}>{PACING_TEXT[result.pacing]}</p>
        <div className={s.tagRow} style={{ marginTop: 12 }}>
          <Chip tone="primary">
            {result.approach === 'theory-first' ? 'Teoría primero' : result.approach === 'practice-first' ? 'Práctica primero' : 'Teoría y práctica'}
          </Chip>
          <Chip tone="primary">{result.pacing === 'sequential' ? 'Paso a paso' : 'Panorama primero'}</Chip>
        </div>
      </Card>

      <div className={s.note}>
        <Info size={20} aria-hidden={true} />
        <p>
          Esto es solo un punto de partida. Dominio irá ajustándose según lo que de verdad te funcione, y siempre podrás
          cambiar el formato de una lección.
        </p>
      </div>
    </Screen>
  );
}
