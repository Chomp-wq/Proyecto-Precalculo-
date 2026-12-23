import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { HabitView } from '@/core/engine';
import { Badge, Button, Card, ModalityBadge, useToast } from '@/ui';
import { useEngine, useSnapshot, useTrustedNow } from '../engine';
import { APPROACH_TEXT, memoryText, paceText, PACING_TEXT, relativeDate, TREND_TEXT, UNDONE_TEXT } from '../profile/adaptText';
import s from '../profile/profile.module.css';
import t from './adapt.module.css';

const TREND_ICON: Record<HabitView['trend'], typeof Minus> = { improving: TrendingDown, steady: Minus, worse: TrendingUp };

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card className={s.section} aria-labelledby={id}>
      <h2 id={id} className={s.h2}>
        {title}
      </h2>
      {children}
    </Card>
  );
}

/** «Cómo me adapto a ti»: lo que la app ha aprendido y los cambios que hizo. */
export function AdaptScreen() {
  const engine = useEngine();
  const { adapt, profile } = useSnapshot();
  const navigate = useNavigate();
  const toast = useToast();
  const now = useTrustedNow()();
  const areas = adapt.areas.filter((a) => a.topics > 0);

  return (
    <>
      <Section id="ad-format" title="Formato">
        <div className={s.formats}>
          <span className={s.formatRow}>
            Principal <ModalityBadge modality={profile.primary} />
          </span>
          <span className={s.formatRow}>
            Secundario <ModalityBadge modality={profile.secondary} />
          </span>
        </div>
        {areas.length > 0 ? (
          <table className={`${s.compare} ${t.areas}`}>
            <thead>
              <tr>
                <th scope="col">Área</th>
                <th scope="col">Empiezo con</th>
              </tr>
            </thead>
            <tbody>
              {areas.map((a) => (
                <tr key={a.area}>
                  <th scope="row">{a.title}</th>
                  <td>
                    <span className={s.areaCell}>
                      <ModalityBadge modality={a.primary} className={t.format} />
                      {a.differs && <Badge tone="primary">distinto al general</Badge>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={s.para}>Por ahora el formato sale de tu cuestionario. Con unos 8 ejercicios más, empiezo a compararlo por área.</p>
        )}
      </Section>

      <Section id="ad-order" title="Orden y ritmo de las lecciones">
        <p>
          {APPROACH_TEXT[profile.approach]} {profile.locked.approach && <Badge>Fijado por ti</Badge>}
        </p>
        <p>
          {PACING_TEXT[profile.pacing]} {profile.locked.pacing && <Badge>Fijado por ti</Badge>}
        </p>
        <Button variant="secondary" onClick={() => navigate('/perfil', { state: { section: 'prefs' } })}>
          Ajustarlos en Perfil
        </Button>
      </Section>

      <Section id="ad-pace" title="Tu ritmo">
        <p className={s.para}>
          {adapt.pace ? paceText(adapt.pace) : 'Con unos 8 ejercicios más, resueltos a la primera y sin pistas, ajusto los minutos a tu forma de trabajar.'}
        </p>
      </Section>

      <Section id="ad-memory" title="Tu memoria">
        {adapt.memory ? (
          <>
            <p>{memoryText(adapt.memory)}</p>
            <p className={s.para}>Aciertas el {Math.round(adapt.memory.successRate * 100)} % de tus repasos.</p>
          </>
        ) : (
          <p className={s.para}>Cuando hagas tus primeros repasos en su fecha, ajustaré cada cuánto vuelven.</p>
        )}
      </Section>

      <Section id="ad-habits" title="Errores que se repiten">
        {adapt.habits.length > 0 ? (
          <ul className={s.items}>
            {adapt.habits.map((h) => {
              const Icon = TREND_ICON[h.trend];
              return (
                <li key={h.kind}>
                  <span className={s.h3}>{h.label}</span>
                  <span>{h.tip}</span>
                  <span className={s.trend}>
                    <Icon size={16} aria-hidden={true} /> {TREND_TEXT[h.trend]}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={s.para}>Por ahora no veo un error que se repita entre temas. Con más ejercicios, si aparece alguno, te daré un consejo para anticiparte.</p>
        )}
      </Section>

      <Section id="ad-changes" title="Cambios que hice">
        {adapt.notices.length > 0 ? (
          <ul className={s.items}>
            {adapt.notices.map((n) => (
              <li key={n.id}>
                <span className={s.muted}>{relativeDate(n.at, now)}</span>
                <span>{n.text}</span>
                {n.undoable && (
                  <Button
                    variant="ghost"
                    className={s.undo}
                    onClick={() => {
                      engine.undoAdaptation(n.id);
                      toast.show(UNDONE_TEXT, 'success');
                    }}
                  >
                    Prefiero como antes
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.para}>Todavía no he cambiado nada. Cuando tus resultados pidan un ajuste, lo verás aquí y podrás deshacerlo.</p>
        )}
      </Section>

      <p className={s.muted}>Todo esto se calcula y se queda en tu teléfono.</p>
    </>
  );
}
