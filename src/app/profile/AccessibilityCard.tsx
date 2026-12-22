import { useState } from 'react';
import { A11Y_SETTING, applyA11y, Card, FONT_LABEL, parseA11y, readMirror, SegmentedControl, type A11yPrefs, type FontSize } from '@/ui';
import { RichTextView } from '@/content-ui/richtext';
import { useEngine } from '../engine';
import s from './profile.module.css';

/** Tamaño de letra (también en fórmulas), reducir animaciones y contraste alto. */
export function AccessibilityCard() {
  const engine = useEngine();
  // Sin ajuste guardado (p. ej. tras importar un respaldo) manda lo que ya se ve en pantalla.
  const [prefs, setPrefs] = useState<A11yPrefs>(() => parseA11y(engine.getSetting(A11Y_SETTING) ?? readMirror()));
  const update = (patch: Partial<A11yPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    applyA11y(next);
    engine.setSetting(A11Y_SETTING, next);
  };
  return (
    <Card className={s.setting} aria-labelledby="set-a11y">
      <h2 id="set-a11y" className={s.h2}>
        Accesibilidad
      </h2>
      <SegmentedControl<FontSize>
        label="Tamaño de letra"
        value={prefs.fontSize}
        onChange={(fontSize) => update({ fontSize })}
        options={(['normal', 'large', 'xlarge'] as FontSize[]).map((v) => ({ value: v, label: FONT_LABEL[v] }))}
      />
      <div className={s.a11ySample}>
        <span>Así se ve un ejemplo: </span>
        <RichTextView text={'La derivada de $x^2$ es $2x$.'} />
      </div>
      <label className={s.switchRow}>
        <input type="checkbox" role="switch" checked={prefs.reduceMotion} onChange={(e) => update({ reduceMotion: e.target.checked })} className={s.switchBox} />
        <span className={s.para}>Reducir animaciones</span>
      </label>
      <label className={s.switchRow}>
        <input type="checkbox" role="switch" checked={prefs.highContrast} onChange={(e) => update({ highContrast: e.target.checked })} className={s.switchBox} />
        <span className={s.para}>Contraste alto</span>
      </label>
      <span className={s.muted}>Los cambios se aplican al momento y se recuerdan al abrir la app.</span>
    </Card>
  );
}
