// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { FONT_ZOOM, applyA11y, parseA11y } from '@/ui/a11y';

describe('accesibilidad', () => {
  afterEach(() => {
    applyA11y({ fontSize: 'normal', reduceMotion: false, highContrast: false });
  });

  it('aplica tamaño de letra, movimiento y contraste al documento', () => {
    applyA11y({ fontSize: 'xlarge', reduceMotion: true, highContrast: true });
    const root = document.documentElement;
    expect(root.dataset['fontSize']).toBe('xlarge');
    expect(root.dataset['motion']).toBe('reduce');
    expect(root.dataset['contrast']).toBe('high');
    expect(FONT_ZOOM.xlarge).toBeGreaterThan(FONT_ZOOM.large);
    applyA11y({ fontSize: 'normal', reduceMotion: false, highContrast: false });
    expect(root.dataset['contrast']).toBe('normal');
    expect(root.dataset['motion']).toBe('full');
  });

  it('parseA11y tolera datos dañados y conserva lo válido', () => {
    expect(parseA11y(null).fontSize).toBe('normal');
    expect(parseA11y({ fontSize: 'enorme', highContrast: true }).highContrast).toBe(true);
    expect(parseA11y({ fontSize: 'large' }).fontSize).toBe('large');
  });
});
