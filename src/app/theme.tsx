import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { storage } from '@/platform/storage';
import { applyTheme, watchSystemTheme, type ThemeMode } from '@/platform/theme';

const KEY = 'dominio.theme';
const MODES: ThemeMode[] = ['system', 'light', 'dark'];

interface ThemeCtx {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
}
const Ctx = createContext<ThemeCtx>({ mode: 'system', setMode: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('system');
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    let alive = true;
    storage.get(KEY).then(
      (v) => {
        if (alive && v && (MODES as string[]).includes(v)) setModeState(v as ThemeMode);
      },
      () => {}, // sin poder leerlo se sigue al sistema
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  useEffect(() => watchSystemTheme(() => modeRef.current), []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    storage.set(KEY, m).catch(() => {}); // se aplica solo en esta sesión
  }, []);

  const value = useMemo(() => ({ mode, setMode }), [mode, setMode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useThemeMode = () => useContext(Ctx);
