import { MODALITIES, MODALITY_INFO } from '@/curriculum/styleTest';
import { useNavigate } from 'react-router-dom';
import type { ProfileView } from '@/core/engine';
import { Badge, Button, Card, ModalityBadge, ProgressBar } from '@/ui';
import s from './profile.module.css';

const pct = (w: number) => `${Math.round(w * 100)}%`;

/** «Tu forma de aprender»: lo declarado frente a la estimación actual, con el porqué de cada modalidad. */
export function StyleSection({ profile }: { profile: ProfileView }) {
  const navigate = useNavigate();
  const ordered = [...MODALITIES].sort((a, b) => profile.effective[b] - profile.effective[a]);
  return (
    <Card className={s.section} aria-labelledby="prof-style">
      <h2 id="prof-style" className={s.h2}>
        Tu forma de aprender
      </h2>
      <p className={s.para}>
        El cuestionario fue tu punto de partida. Con cada tema, Dominio ajusta la estimación según lo que de verdad te funciona.
      </p>
      <div>
        {ordered.map((m) => {
          const exp = profile.explanations.find((e) => e.modality === m);
          const role = m === profile.primary ? 'Principal' : m === profile.secondary ? 'Secundaria' : null;
          return (
            <div key={m} className={s.mod}>
              <div className={s.modHead}>
                <ModalityBadge modality={m} />
                {role && <Badge tone="primary">{role}</Badge>}
              </div>
              <div>
                <div className={s.barLabel}>
                  <span>Ahora</span>
                  <span>{pct(profile.effective[m])}</span>
                </div>
                <ProgressBar value={profile.effective[m]} label={`${MODALITY_INFO[m].name}: estimación actual`} tone={m} />
              </div>
              <div>
                <div className={s.barLabel}>
                  <span>Cuestionario</span>
                  <span>{pct(profile.declared[m])}</span>
                </div>
                <ProgressBar value={profile.declared[m]} label={`${MODALITY_INFO[m].name}: lo que declaraste`} tone="primary" />
              </div>
              {exp && (
                <details className={s.why}>
                  <summary>¿Por qué?</summary>
                  <p className={s.whyText}>{exp.reason}</p>
                </details>
              )}
            </div>
          );
        })}
      </div>
      <Button variant="secondary" onClick={() => navigate('/perfil/adaptacion')}>
        Cómo me adapto a ti
      </Button>
    </Card>
  );
}
