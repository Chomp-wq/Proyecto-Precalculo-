import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Spinner, ToastProvider } from '@/ui';
import { AppShell } from './AppShell';
import { EngineProvider, useSnapshot } from './engine';
import { ExamScreen } from './exam/ExamScreen';
import { MockScreen } from './exam/MockScreen';
import { Gate } from './Gate';
import { guardGeneral, guardGoal, guardPlacement, guardStyle, guardStyleResult, guardWelcome, startRoute } from './guards';
import { GlobalGuards } from './integrity';
import { LiveUpdateHost } from './LiveUpdateHost';
import { ErrorBoundary } from './ErrorBoundary';
import { ReminderHost } from './safety/ReminderHost';
import { GoalEditor } from './profile/GoalEditor';
import { IntegrityScreen } from './profile/IntegrityScreen';
import { GoalRoute, StyleResultRoute, StyleRoute, WelcomeRoute } from './OnboardingRoutes';
import { AdaptScreen } from './screens/AdaptScreen';
import { CheckScreen } from './screens/CheckScreen';
import { DevUiScreen } from './screens/DevUiScreen';
import { EvaluationScreen } from './screens/EvaluationScreen';
import { FormulaScreen } from './screens/FormulaScreen';
import { HomeScreen } from './screens/HomeScreen';
import { RouteScreen } from './map/RouteScreen';
import { MapScreen } from './screens/MapScreen';
import { PracticeScreen } from './screens/PracticeScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TopicScreen } from './screens/TopicScreen';
import { UnitScreen } from './screens/UnitScreen';
import { ThemeProvider } from './theme';
import type { ReactNode } from 'react';

/** El Laboratorio se carga bajo demanda: no pesa en el arranque. */
const LabScreen = lazy(() => import('./lab/LabScreen').then((m) => ({ default: m.LabScreen })));

const general = (el: ReactNode) => <Gate check={guardGeneral}>{el}</Gate>;

/** Todas las rutas de la app (debe estar dentro de un router y de un `EngineProvider`). */
export function AppRoutes() {
  const snap = useSnapshot();
  const start = startRoute(snap);
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to={start} replace />} />
        <Route
          path="/bienvenida"
          element={
            <Gate check={guardWelcome} latch>
              <WelcomeRoute />
            </Gate>
          }
        />
        <Route
          path="/estilo"
          element={
            <Gate check={guardStyle} latch>
              <StyleRoute />
            </Gate>
          }
        />
        <Route path="/estilo/resultado" element={<Gate check={guardStyleResult}><StyleResultRoute /></Gate>} />
        <Route
          path="/meta"
          element={
            <Gate check={guardGoal} latch>
              <GoalRoute />
            </Gate>
          }
        />
        <Route
          path="/evaluacion"
          element={
            <Gate check={guardPlacement} latch>
              <EvaluationScreen />
            </Gate>
          }
        />
        <Route path="/inicio" element={general(<HomeScreen />)} />
        <Route path="/mapa" element={general(<MapScreen />)} />
        <Route path="/mapa/:unitId" element={general(<UnitScreen />)} />
        <Route path="/ruta/:unitId/:slug" element={general(<RouteScreen />)} />
        <Route path="/tema/:unitId/:slug" element={general(<TopicScreen />)} />
        <Route path="/practica/:unitId/:slug" element={general(<PracticeScreen />)} />
        <Route path="/repaso" element={general(<ReviewScreen />)} />
        <Route path="/comprobacion" element={general(<CheckScreen />)} />
        <Route path="/perfil" element={general(<ProfileScreen />)} />
        <Route path="/perfil/adaptacion" element={general(<AdaptScreen />)} />
        <Route path="/ajustes" element={general(<SettingsScreen />)} />
        <Route path="/formulario" element={general(<FormulaScreen />)} />
        <Route path="/laboratorio" element={general(<Suspense fallback={<Spinner label="Abriendo el Laboratorio" />}><LabScreen /></Suspense>)} />
        <Route path="/ajustes/meta" element={general(<GoalEditor />)} />
        <Route path="/examen" element={general(<ExamScreen />)} />
        <Route path="/examen/simulacro" element={general(<MockScreen />)} />
        <Route path="/integridad" element={general(<IntegrityScreen />)} />
        <Route path="/dev/ui" element={<DevUiScreen />} />
        <Route path="*" element={<Navigate to={start} replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <EngineProvider>
            <GlobalGuards />
            <LiveUpdateHost />
            <ReminderHost />
            <HashRouter>
              <AppRoutes />
            </HashRouter>
          </EngineProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
