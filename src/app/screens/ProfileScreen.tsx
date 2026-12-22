import { BookOpenText, CalendarClock, Settings, ShieldCheck, ClipboardList } from 'lucide-react';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, ListItem } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { studyBlock } from '../studyBlock';
import { StudyBlocked } from '../StudyBlocked';
import { NotesSection } from '../profile/NotesSection';
import { Preferences } from '../profile/Preferences';
import { CourseUnits, PaceCard, StrengthsSection, WeeklySection } from '../profile/ProgressSection';
import { StatsSection } from '../profile/StatsSection';
import { StyleSection } from '../profile/StyleSection';
import s from '../profile/profile.module.css';

/** Perfil: estilo de aprendizaje (declarado vs. estimado), controles, estadísticas y accesos. */
export function ProfileScreen() {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const section = (useLocation().state as { section?: string } | null)?.section;
  // Con una evaluación a medias no se consultan apuntes ni fórmulas.
  const block = studyBlock(snap, 'tus apuntes');
  useEffect(() => {
    // Se llega desde «Cómo me adapto a ti» para ajustar el orden y el ritmo.
    if (section === 'prefs') document.getElementById('prof-pref')?.scrollIntoView?.();
  }, [section]);
  return (
    <>
      <CourseUnits courses={snap.courses} goal={snap.goal} />
      <PaceCard pace={snap.pace} />
      <WeeklySection stats={snap.stats} />
      <StrengthsSection stats={snap.stats} />
      <StatsSection stats={snap.stats} />
      {block ? (
        <Card>
          <StudyBlocked block={block} />
        </Card>
      ) : (
        <NotesSection />
      )}
      <StyleSection profile={snap.profile} />
      <Card className={s.section}>
        <p className={s.para}>¿Sientes que el cuestionario ya no te describe? Puedes volver a contestarlo; reinicia la estimación.</p>
        <Button variant="secondary" icon={<ClipboardList size={18} aria-hidden={true} />} onClick={() => navigate('/estilo')}>
          Repetir el cuestionario
        </Button>
      </Card>
      <Preferences engine={engine} profile={snap.profile} />
      <Card noPadding className={s.links}>
        <ListItem
          leading={<BookOpenText size={22} aria-hidden={true} />}
          title="Formulario"
          subtitle={block ? 'En pausa mientras terminas lo que tienes a medias' : 'Las fórmulas de lo que ya aprendiste'}
          disabled={!!block}
          onClick={() => navigate('/formulario')}
        />
        <ListItem leading={<CalendarClock size={22} aria-hidden={true} />} title="Preparar un examen" subtitle="Fecha, temas y simulacro" onClick={() => navigate('/examen')} />
        <ListItem leading={<Settings size={22} aria-hidden={true} />} title="Ajustes" subtitle="Tema, voz, meta y datos" onClick={() => navigate('/ajustes')} />
        <ListItem leading={<ShieldCheck size={22} aria-hidden={true} />} title="Cómo cuidamos la honestidad" subtitle="Para que lo aprendido sea real" onClick={() => navigate('/integridad')} />
      </Card>
    </>
  );
}
