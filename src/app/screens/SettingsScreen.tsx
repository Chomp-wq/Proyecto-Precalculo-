import { Card, SegmentedControl } from '@/ui';
import type { ThemeMode } from '@/platform/theme';
import { useThemeMode } from '../theme';
import { Placeholder } from './Placeholder';

/** Ajustes: por ahora solo el tema; el resto lo completa el agente que conecta las pantallas. */
export function SettingsScreen() {
  const { mode, setMode } = useThemeMode();
  return (
    <>
      <Card>
        <h2 style={{ fontSize: 17, marginBottom: 12 }}>Tema</h2>
        <SegmentedControl<ThemeMode>
          label="Tema de la interfaz"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'system', label: 'Sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
          ]}
        />
      </Card>
      <Placeholder name="Más ajustes" />
    </>
  );
}
