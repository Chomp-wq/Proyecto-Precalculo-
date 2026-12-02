import { Button, Card, SegmentedControl } from '@/ui';
import type { Approach, Engine, Pacing, ProfileView } from '@/core/engine';
import type { Modality } from '@/core/types';
import { MODALITIES, MODALITY_INFO } from '@/curriculum/styleTest';
import s from './profile.module.css';

type Dim = 'modality' | 'approach' | 'pacing';

function Pref({
  id,
  title,
  locked,
  onRelease,
  children,
}: {
  id: string;
  title: string;
  locked: boolean;
  onRelease: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={s.pref} role="group" aria-labelledby={id}>
      <div className={s.prefHead}>
        <span id={id} className={s.h3}>
          {title}
        </span>
        {locked ? (
          <Button size="sm" variant="ghost" className={s.release} onClick={onRelease} aria-label={`Soltar: dejar que Dominio ajuste ${title.toLowerCase()}`}>
            Soltar
          </Button>
        ) : null}
      </div>
      {children}
      <span className={s.prefState}>
        {locked ? <span className={s.prefLocked}>Fijado por ti.</span> : 'Dominio lo ajusta con tus resultados.'}
        {locked ? ' Dominio ya no lo cambia.' : ' Elige una opción para fijarlo.'}
      </span>
    </div>
  );
}

/** Fijar a mano modalidad, orden teoría-práctica y ritmo; y soltarlas. */
export function Preferences({ engine, profile }: { engine: Engine; profile: ProfileView }) {
  const release = (d: Dim) => engine.releasePreference(d);
  return (
    <Card aria-labelledby="prof-pref" className={s.section}>
      <h2 id="prof-pref" className={s.h2}>
        Ajusta cómo estudias
      </h2>
      <div>
        <Pref id="pref-mod" title="Modalidad principal" locked={profile.locked.modality} onRelease={() => release('modality')}>
          <SegmentedControl<Modality>
            label="Modalidad principal"
            value={profile.primary}
            onChange={(modality) => engine.setPreference({ modality })}
            options={MODALITIES.map((m) => ({ value: m, label: MODALITY_INFO[m].short }))}
          />
        </Pref>
        <Pref id="pref-app" title="Orden de la lección" locked={profile.locked.approach} onRelease={() => release('approach')}>
          <SegmentedControl<Approach>
            label="Orden teoría y práctica"
            value={profile.approach}
            onChange={(approach) => engine.setPreference({ approach })}
            options={[
              { value: 'theory-first', label: 'Teoría primero' },
              { value: 'balanced', label: 'Mixto' },
              { value: 'practice-first', label: 'Práctica primero' },
            ]}
          />
        </Pref>
        <Pref id="pref-pac" title="Ritmo" locked={profile.locked.pacing} onRelease={() => release('pacing')}>
          <SegmentedControl<Pacing>
            label="Ritmo de las explicaciones"
            value={profile.pacing}
            onChange={(pacing) => engine.setPreference({ pacing })}
            options={[
              { value: 'sequential', label: 'Paso a paso' },
              { value: 'global', label: 'Panorama primero' },
            ]}
          />
        </Pref>
      </div>
    </Card>
  );
}
