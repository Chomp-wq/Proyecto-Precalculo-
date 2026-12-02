import { useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import type { CourseId } from '@/core/types';
import type { StyleAnswers, StyleResult } from '@/curriculum/styleTest';
import { ToastProvider } from '@/ui';
import { AppShell } from './AppShell';
import { ThemeProvider } from './theme';
import { CheckScreen } from './screens/CheckScreen';
import { DevUiScreen } from './screens/DevUiScreen';
import { EvaluationScreen } from './screens/EvaluationScreen';
import { FormulaScreen } from './screens/FormulaScreen';
import { GoalScreen, type GoalMode } from './screens/GoalScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MapScreen } from './screens/MapScreen';
import { PracticeScreen } from './screens/PracticeScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StyleResultScreen } from './screens/StyleResultScreen';
import { StyleTestScreen } from './screens/StyleTestScreen';
import { TopicScreen } from './screens/TopicScreen';
import { UnitScreen } from './screens/UnitScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

/**
 * Estado en memoria del recorrido inicial. Provisional: el agente que conecte
 * las pantallas con el motor lo sustituye por el estado persistente.
 */
interface Onboarding {
  style: StyleResult | null;
  answers: StyleAnswers;
  courses: CourseId[];
  mode: GoalMode | null;
}

function Routing() {
  const navigate = useNavigate();
  const [flow, setFlow] = useState<Onboarding>({ style: null, answers: {}, courses: [], mode: null });

  const need = (el: ReactNode, ok: boolean, to: string) => (ok ? el : <Navigate to={to} replace />);

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/bienvenida" replace />} />
        <Route path="/bienvenida" element={<WelcomeScreen onStart={() => navigate('/estilo')} />} />
        <Route
          path="/estilo"
          element={
            <StyleTestScreen
              onExit={() => navigate('/bienvenida')}
              onComplete={(style, answers) => {
                setFlow((f) => ({ ...f, style, answers }));
                navigate('/estilo/resultado', { replace: true });
              }}
            />
          }
        />
        <Route
          path="/estilo/resultado"
          element={need(
            flow.style && (
              <StyleResultScreen result={flow.style} onContinue={() => navigate('/meta')} onRetake={() => navigate('/estilo', { replace: true })} />
            ),
            !!flow.style,
            '/estilo',
          )}
        />
        <Route
          path="/meta"
          element={
            <GoalScreen
              onBack={() => navigate(-1)}
              onSelect={(courses, mode) => {
                setFlow((f) => ({ ...f, courses, mode }));
                navigate(mode === 'placement' ? '/evaluacion' : '/inicio');
              }}
            />
          }
        />
        <Route path="/evaluacion" element={<EvaluationScreen />} />
        <Route path="/inicio" element={<HomeScreen />} />
        <Route path="/mapa" element={<MapScreen />} />
        <Route path="/mapa/:unitId" element={<UnitScreen />} />
        <Route path="/tema/:unitId/:slug" element={<TopicScreen />} />
        <Route path="/practica/:unitId/:slug" element={<PracticeScreen />} />
        <Route path="/repaso" element={<ReviewScreen />} />
        <Route path="/comprobacion" element={<CheckScreen />} />
        <Route path="/perfil" element={<ProfileScreen />} />
        <Route path="/ajustes" element={<SettingsScreen />} />
        <Route path="/formulario" element={<FormulaScreen />} />
        <Route path="/dev/ui" element={<DevUiScreen />} />
        <Route path="*" element={<Navigate to="/bienvenida" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <HashRouter>
          <Routing />
        </HashRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
