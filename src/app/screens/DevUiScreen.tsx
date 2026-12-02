import { Bell, Plus, Settings, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { RichTextView, Tex } from '@/content-ui/richtext';
import type { Modality } from '@/core/types';
import type { ThemeMode } from '@/platform/theme';
import {
  Badge, BottomNav, Button, Card, Chip, Dialog, EmptyState, IconButton, ListItem, ModalityBadge, ProgressBar,
  ProgressRing, Screen, SegmentedControl, Sheet, Spinner, Tabs, TopBar, useToast, type NavTab,
} from '@/ui';
import { useThemeMode } from '../theme';

const r = String.raw;

const SAMPLE = r`La derivada de $f(x)=\azul{x^2}$ es $f'(x)=\rojo{2x}$. Con **negrita** y *cursiva*.

- Primero: $\sen^2 x + \cos^2 x = 1$
- Segundo: $\lim_{x\to 0}\frac{\sen x}{x}=1$

$$\int_0^1 \verde{x^2}\,\dd x = \frac{1}{3}$$

Fórmula muy larga (se desplaza): $$a_1 + a_2 + a_3 + a_4 + a_5 + a_6 + a_7 + a_8 + a_9 + a_{10} + a_{11} + a_{12} + a_{13} + a_{14} + a_{15} + a_{16}$$`;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 style={{ fontSize: 18 }}>{title}</h2>
      {children}
    </section>
  );
}

const COLORS = ['azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian', 'gris'];

/** Catálogo de componentes (`/#/dev/ui`) para revisar el diseño en ambos temas. */
export function DevUiScreen() {
  const { mode, setMode } = useThemeMode();
  const toast = useToast();
  const [tab, setTab] = useState('a');
  const [seg, setSeg] = useState('uno');
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [nav, setNav] = useState<NavTab>('inicio');
  const [on, setOn] = useState(false);
  const mods: Modality[] = ['visual', 'auditory', 'reading', 'kinesthetic'];

  return (
    <Screen
      top={<TopBar title="Catálogo de UI" onBack={() => history.back()} actions={<IconButton label="Ajustes" icon={<Settings size={22} />} />} />}
      bottom={<BottomNav active={nav} onChange={setNav} badges={{ repaso: 3 }} />}
    >
      <Section title="Tema">
        <SegmentedControl<ThemeMode>
          label="Tema"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'system', label: 'Sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
          ]}
        />
      </Section>

      <Section title="Botones">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button>Primario</Button>
          <Button variant="secondary">Secundario</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button variant="danger" icon={<Trash2 size={18} />}>Eliminar</Button>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button size="sm">Pequeño</Button>
          <Button size="lg" icon={<Plus size={18} />}>Grande</Button>
          <Button loading>Cargando</Button>
          <Button disabled>Deshabilitado</Button>
          <IconButton label="Notificaciones" icon={<Bell size={22} />} />
          <IconButton label="Notificaciones" filled icon={<Bell size={22} />} />
        </div>
      </Section>

      <Section title="Tarjetas y listas">
        <Card>Tarjeta normal con contenido.</Card>
        <Card tone="soft">Tarjeta con fondo suave.</Card>
        <Card noPadding>
          <ListItem title="Elemento con flecha" subtitle="Subtítulo descriptivo" onClick={() => toast.show('Pulsaste un elemento')} />
          <ListItem title="Elemento con insignia" trailing={<Badge tone="success">Dominado</Badge>} />
          <ListItem title="Otro elemento" subtitle="Sin acción" leading={<Bell size={20} />} />
        </Card>
      </Section>

      <Section title="Progreso">
        <ProgressBar value={0.35} label="Ejemplo" />
        <ProgressBar value={0.8} label="Ejemplo" tone="success" large />
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <ProgressRing value={0.65} label="Progreso" />
          <ProgressRing value={1} label="Completo" tone="success" size={56} stroke={6} />
          <Spinner />
        </div>
      </Section>

      <Section title="Chips, insignias y modalidades">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Chip>Neutral</Chip>
          <Chip tone="primary">Primario</Chip>
          <Chip tone="success">Éxito</Chip>
          <Chip tone="danger">Peligro</Chip>
          <Chip tone="warning">Aviso</Chip>
          <Chip onClick={() => setOn(!on)} pressed={on}>Conmutable</Chip>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {mods.map((m) => (
            <ModalityBadge key={m} modality={m} />
          ))}
          {mods.map((m) => (
            <ModalityBadge key={m + 'c'} modality={m} compact />
          ))}
        </div>
      </Section>

      <Section title="Pestañas y control segmentado">
        <Tabs
          label="Formato de la lección"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'a', label: 'Ver' },
            { value: 'b', label: 'Escuchar' },
            { value: 'c', label: 'Leer' },
          ]}
        />
        <SegmentedControl label="Ejemplo" value={seg} onChange={setSeg} options={[{ value: 'uno', label: 'Uno' }, { value: 'dos', label: 'Dos' }, { value: 'tres', label: 'Tres' }]} />
      </Section>

      <Section title="Superposiciones">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => setSheet(true)}>Hoja inferior</Button>
          <Button variant="secondary" onClick={() => setDialog(true)}>Diálogo</Button>
          <Button variant="secondary" onClick={() => toast.show('Guardado correctamente', 'success')}>Aviso</Button>
          <Button variant="secondary" onClick={() => toast.show('Algo salió mal', 'error')}>Error</Button>
        </div>
      </Section>

      <Section title="Estado vacío">
        <Card>
          <EmptyState icon={<Bell size={28} />} title="Nada por aquí" text="Cuando tengas repasos pendientes aparecerán en esta sección." action={<Button variant="secondary">Acción</Button>} />
        </Card>
      </Section>

      <Section title="Colores de matemáticas">
        <Card>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {COLORS.map((c) => (
              <span key={c} className={`mc-${c}`} style={{ fontWeight: 700 }}>
                {c}
              </span>
            ))}
          </div>
          <div style={{ marginTop: 8 }}>
            <Tex latex={r`\azul{a}+\rojo{b}+\verde{c}+\naranja{d}+\morado{e}+\rosa{f}+\cian{g}+\gris{h}`} />
          </div>
        </Card>
      </Section>

      <Section title="Texto enriquecido">
        <Card>
          <RichTextView text={SAMPLE} />
        </Card>
      </Section>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Hoja inferior">
        <p style={{ marginBottom: 16 }}>Contenido de la hoja. Se cierra con Escape, tocando fuera o con el botón.</p>
        <Button block onClick={() => setSheet(false)}>Cerrar</Button>
      </Sheet>
      <Dialog open={dialog} title="¿Eliminar tu avance?" confirmLabel="Eliminar" destructive onConfirm={() => setDialog(false)} onCancel={() => setDialog(false)}>
        Esta acción no se puede deshacer.
      </Dialog>
    </Screen>
  );
}
