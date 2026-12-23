import {
  Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ClipboardEvent, type DragEvent, type FocusEvent, type KeyboardEvent, type MouseEvent,
} from 'react';
import { Check, CircleAlert, TriangleAlert, X } from 'lucide-react';
import { Tex } from '@/content-ui/richtext';
import { scrollMotion } from '@/ui/a11y';
import { cx } from '@/ui/cx';
import { useMathInputApi, useMathInputGroup, type FieldHandle } from './context';
import { glyphsOf } from './display';
import { actionForKey, reduce, snapCursor, type EditAction, type MathMode } from './editor';
import { afterPress } from './press';
import { previewOf } from './preview';
import s from './mathfield.module.css';

export type FieldStatus = 'idle' | 'correct' | 'incorrect' | 'almost' | 'invalid';
export type { MathMode };

export interface MathFieldProps {
  /** Texto lineal en sintaxis del motor. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  status?: FieldStatus;
  /** 'expr' (por omisión) | 'equation' | 'interval' | 'set' | 'complex'. */
  mode?: MathMode;
  /** Variables que se destacan en el teclado. */
  vars?: string[];
  autoFocus?: boolean;
  /** Enter del teclado físico o «Listo» del teclado en pantalla (cuando no hay más campos). */
  onEnter?: () => void;
  /** Versión pequeña, para tuplas y matrices. */
  compact?: boolean;
  /** Muestra la vista previa en vivo debajo del campo (por omisión sí). */
  preview?: boolean;
}

const STATUS_ICON = {
  correct: Check,
  incorrect: X,
  almost: TriangleAlert,
  invalid: CircleAlert,
} as const;

const STATUS_LABEL: Record<string, string> = {
  correct: 'Correcto',
  incorrect: 'Incorrecto',
  almost: 'Casi',
  invalid: 'No se pudo interpretar',
};

const stop = (e: { preventDefault(): void }) => e.preventDefault();

/** Campo de entrada matemática propio: no abre el teclado del sistema y no admite pegar. */
export function MathField({
  value, onChange, placeholder, ariaLabel, disabled = false, status = 'idle', mode = 'expr', vars, autoFocus,
  onEnter, compact = false, preview = true,
}: MathFieldProps) {
  const api = useMathInputApi();
  const group = useMathInputGroup();
  const id = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [, bump] = useState(0);

  // Texto y cursor "vivos": varias pulsaciones seguidas leen siempre el estado más reciente.
  // Historial para deshacer (se agrupan los dígitos seguidos).
  const historyRef = useRef<{ text: string; cursor: number }[]>([]);
  const lastDigitRef = useRef(false);
  const valueRef = useRef(value);
  const cursorRef = useRef(value.length);
  const emittedRef = useRef(value);
  valueRef.current = value;
  if (value !== emittedRef.current) {
    // Cambio externo (p. ej. reinicio): el cursor va al final.
    emittedRef.current = value;
    cursorRef.current = value.length;
    historyRef.current = [];
  }
  const cursor = Math.min(snapCursor(value, cursorRef.current), value.length);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const apply = useCallback((action: EditAction) => {
    if (disabledRef.current) return;
    const cur = { text: valueRef.current, cursor: cursorRef.current };
    if (action.type === 'undo') {
      const prev = historyRef.current.pop();
      if (!prev) return;
      lastDigitRef.current = false;
      cursorRef.current = prev.cursor;
      if (prev.text !== cur.text) {
        valueRef.current = prev.text;
        emittedRef.current = prev.text;
        onChangeRef.current(prev.text);
      }
      bump((n) => n + 1);
      return;
    }
    const next = reduce(cur, action);
    if (next.text !== cur.text) {
      const digit = action.type === 'insert' && /^[0-9.]$/.test(action.text);
      if (!(digit && lastDigitRef.current)) {
        historyRef.current.push({ text: cur.text, cursor: snapCursor(cur.text, cur.cursor) });
        if (historyRef.current.length > 100) historyRef.current.shift();
      }
      lastDigitRef.current = digit;
    } else {
      // Mover el cursor (o una tecla sin efecto) corta el grupo de dígitos del «Deshacer».
      lastDigitRef.current = false;
    }
    cursorRef.current = next.cursor;
    if (next.text !== cur.text) {
      valueRef.current = next.text;
      emittedRef.current = next.text;
      onChangeRef.current(next.text);
    }
    bump((n) => n + 1);
  }, []);

  const varsList = useMemo(() => vars, [vars?.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const handleRef = useRef<FieldHandle>(null as unknown as FieldHandle);
  handleRef.current = {
    id, group, mode, disabled,
    vars: varsList ?? (mode === 'expr' || mode === 'set' ? ['x'] : []),
    getEl: () => scrollerRef.current,
    apply,
    enter: () => onEnterRef.current?.(),
  };
  useEffect(() => api.register(() => handleRef.current), [api]);
  useEffect(() => {
    if (focused) api.refresh(id);
  }, [api, id, focused, mode, varsList, disabled]);

  useEffect(() => {
    if (autoFocus && !disabled) scrollerRef.current?.focus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Respuesta calificada: el campo se bloquea y el teclado se cierra. La espera deja pasar los bloqueos
  // momentáneos (mientras se envía): si la respuesta no se pudo leer, el foco y el teclado se quedan.
  useEffect(() => {
    if (!disabled) return;
    const t = setTimeout(() => {
      if (document.activeElement === scrollerRef.current) scrollerRef.current?.blur();
    }, 120);
    return () => clearTimeout(t);
  }, [disabled]);

  /* Mantiene el cursor a la vista en textos largos. */
  useLayoutEffect(() => {
    const sc = scrollerRef.current;
    const ca = caretRef.current;
    if (!sc || !ca) return;
    const x = ca.offsetLeft;
    const view = sc.clientWidth;
    if (view === 0) return;
    if (x - sc.scrollLeft > view - 18) sc.scrollLeft = x - view + 28;
    else if (x - sc.scrollLeft < 14) sc.scrollLeft = Math.max(0, x - 28);
  });

  const glyphs = useMemo(() => glyphsOf(value, mode), [value, mode]);
  const caretAt = glyphs.findIndex((g) => g.start >= cursor);
  const caretIndex = caretAt < 0 ? glyphs.length : caretAt;

  /* ------------------------------ eventos ------------------------------ */

  const onFocus = () => {
    if (disabled) return;
    setFocused(true);
    api.activate(id);
    // Deja a la vista el campo y su vista previa (el teclado ocupa la parte baja).
    const el = wrapRef.current;
    setTimeout(() => el?.scrollIntoView?.({ block: 'nearest', behavior: scrollMotion() }), 120);
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    setFocused(false);
    const next = e.relatedTarget as HTMLElement | null;
    // El foco pasa a otro campo o al teclado: no se oculta el teclado.
    const other = next?.closest?.('[data-math-field]');
    if (other && other.getAttribute('data-math-field') === api.scope) return;
    if (next?.closest?.('[data-math-dock]')) return;
    // Quitar el teclado mueve la pantalla: si el foco se fue por un toque, se espera a que termine
    // el clic para que actúe sobre lo que la persona tocó.
    const el = scrollerRef.current;
    afterPress(() => {
      if (document.activeElement !== el || disabledRef.current) api.deactivate(id);
    });
  };

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    scrollerRef.current?.focus();
    const spans = scrollerRef.current?.querySelectorAll<HTMLElement>('[data-s]');
    let idx = valueRef.current.length;
    if (spans) {
      for (const sp of Array.from(spans)) {
        const r = sp.getBoundingClientRect();
        if (e.clientX < r.left + r.width / 2) {
          idx = Number(sp.dataset.s);
          break;
        }
      }
    }
    apply({ type: 'moveTo', index: idx });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      apply({ type: 'undo' });
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) {
      // Sin pegar, copiar ni cortar; el resto de atajos del navegador no se tocan.
      if (['v', 'c', 'x', 'V', 'C', 'X', 'Insert'].includes(e.key)) e.preventDefault();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (api.hasNext()) api.advance();
      else onEnterRef.current?.();
      return;
    }
    const a = actionForKey(e.key, mode);
    if (a) {
      e.preventDefault();
      apply(a);
    } else if (e.key.length === 1 || e.key === 'Spacebar') {
      e.preventDefault();
    }
  };

  const Icon = status !== 'idle' ? STATUS_ICON[status] : null;

  /* ------------------------- vista previa en vivo ------------------------- */

  const pv = useMemo(() => previewOf(value, mode), [value, mode]);
  const lastGood = useRef<string | null>(null);
  if (pv.kind === 'ok') lastGood.current = pv.latex;
  else if (pv.kind === 'empty') lastGood.current = null;
  const errorMessage = pv.kind === 'error' ? pv.message : null;
  const [showMessage, setShowMessage] = useState(false);
  useEffect(() => {
    setShowMessage(false);
    if (!errorMessage) return;
    const t = setTimeout(() => setShowMessage(true), 900);
    return () => clearTimeout(t);
  }, [errorMessage, value]);

  const shownLatex = pv.kind === 'ok' ? pv.latex : lastGood.current;
  const pvRef = useRef<HTMLDivElement>(null);
  // Si la fórmula es más ancha que la pantalla, deja a la vista su parte final (donde se escribe).
  useLayoutEffect(() => {
    const el = pvRef.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = el.scrollWidth;
  }, [shownLatex]);
  const describedBy = preview ? `${id}-pv` : undefined;

  return (
    <div ref={wrapRef} data-math-wrap="" className={cx(s.wrap, compact && s.compact)}>
      <div
        className={cx(s.box, focused && s.focused, disabled && s.disabled)}
        data-status={status}
        onContextMenu={stop}
        onDrop={stop as (e: DragEvent) => void}
        onDragStart={stop}
      >
        <div
          ref={scrollerRef}
          className={s.scroller}
          role="textbox"
          tabIndex={disabled ? -1 : 0}
          inputMode="none"
          aria-label={ariaLabel ?? 'Respuesta'}
          aria-disabled={disabled || undefined}
          aria-describedby={describedBy}
          aria-invalid={status === 'invalid' || status === 'incorrect' ? true : undefined}
          data-math-field={api.scope}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onFocus={onFocus}
          onBlur={onBlur}
          onClick={onClick}
          onKeyDown={onKeyDown}
          onPaste={stop as (e: ClipboardEvent) => void}
          onCut={stop as (e: ClipboardEvent) => void}
          onCopy={stop as (e: ClipboardEvent) => void}
          onDrop={stop as (e: DragEvent) => void}
          onBeforeInput={stop}
        >
          <span className={s.content}>
            {glyphs.map((g, i) => (
              <Fragment key={g.start}>
                {i === caretIndex && <span ref={caretRef} className={cx(s.caret, !focused && s.caretOff)} aria-hidden="true" />}
                <span
                  data-s={g.start}
                  className={cx(
                    s.g, g.sup && s.sup, g.label === '^' && s.hat, g.sub && s.sub, g.named && s.named, g.op && s.op, g.comma && s.comma,
                    /^[A-Za-z]$/.test(g.label) && s.v,
                  )}
                >
                  {g.label}
                  {g.subLabel && <span className={s.sub}>{g.subLabel}</span>}
                </span>
              </Fragment>
            ))}
            {caretIndex >= glyphs.length && <span ref={caretRef} className={cx(s.caret, !focused && s.caretOff)} aria-hidden="true" />}
            {glyphs.length === 0 && placeholder && <span className={s.placeholder}>{placeholder}</span>}
          </span>
        </div>
        {Icon && (
          <span className={s.statusIcon} role="img" aria-label={STATUS_LABEL[status]}>
            <Icon size={compact ? 16 : 20} strokeWidth={2.5} aria-hidden="true" />
          </span>
        )}
      </div>

      {preview && (
        <div className={s.preview} id={`${id}-pv`} aria-live="polite" onContextMenu={stop}>
          <div ref={pvRef} className={cx(s.pv, pv.kind === 'error' && s.dim)} data-testid="math-preview">
            {shownLatex && <Tex latex={shownLatex} />}
          </div>
          <div className={s.msg}>{errorMessage && showMessage ? errorMessage : ''}</div>
        </div>
      )}
    </div>
  );
}
