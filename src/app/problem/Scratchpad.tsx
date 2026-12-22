import { Eraser, PenLine, Trash2, Undo2, X } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button, IconButton, cx } from '@/ui';
import { useModal } from '@/ui/useModal';
import { useBackHandler } from '../backHandler';
import s from './scratchpad.module.css';

/** Un trazo del borrador, en píxeles de la hoja. `clear` marca un «Limpiar», para poder deshacerlo. */
export interface Stroke {
  tool: 'pen' | 'eraser' | 'clear';
  /** [x, y, grosor] */
  points: [number, number, number][];
}

const PEN = 2.5;
const ERASER = 26;

/** Grosor según la presión, si el dedo o el lápiz la informan (0.5 y 1 son los valores «sin sensor»). */
export function penWidth(pressure: number): number {
  return pressure > 0 && pressure < 1 && pressure !== 0.5 ? 1 + pressure * 4 : PEN;
}

function paint(ctx: CanvasRenderingContext2D, stroke: Stroke, color: string, from = 0) {
  const pts = stroke.points;
  ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = Math.max(from, 0); i < pts.length; i++) {
    const [x, y, w] = pts[i]!;
    const [px, py] = pts[i - 1] ?? [x - 0.01, y];
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
}

export interface ScratchpadProps {
  /** Trazos del ejercicio: la hoja agrega y quita sobre este mismo arreglo (así se conservan al cerrar). */
  strokes: Stroke[];
  onClose: () => void;
  /** Enunciado (y figura) que se deja a la vista arriba de la hoja. */
  children: ReactNode;
}

/** Hoja de borrador a pantalla completa. No se guarda en disco. */
export function Scratchpad({ strokes, onClose, children }: ScratchpadProps) {
  const ref = useModal(true, onClose);
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef<{ id: number; stroke: Stroke } | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [count, setCount] = useState(strokes.length);
  useBackHandler(() => {
    onClose();
    return true;
  });

  const context = () => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    return c && ctx ? { c, ctx, color: getComputedStyle(c).color } : null;
  };

  const redraw = () => {
    const d = context();
    if (!d) return;
    d.ctx.save();
    d.ctx.setTransform(1, 0, 0, 1, 0, 0);
    d.ctx.clearRect(0, 0, d.c.width, d.c.height);
    d.ctx.restore();
    const start = strokes.map((x) => x.tool).lastIndexOf('clear') + 1;
    for (const stroke of strokes.slice(start)) paint(d.ctx, stroke, d.color);
  };

  useEffect(() => {
    // Resolución real de la pantalla (también con la letra ampliada, que escala la medida en pantalla).
    const fit = () => {
      const d = context();
      if (!d || !d.c.clientWidth) return;
      const r = d.c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      d.c.width = Math.round(r.width * dpr);
      d.c.height = Math.round(r.height * dpr);
      d.ctx.setTransform(d.c.width / d.c.clientWidth, 0, 0, d.c.height / d.c.clientHeight, 0, 0);
      redraw();
    };
    fit();
    window.addEventListener('resize', fit);
    // Si el teléfono cambia entre claro y oscuro, lo dibujado toma el color nuevo.
    const scheme = window.matchMedia?.('(prefers-color-scheme: dark)');
    scheme?.addEventListener?.('change', redraw);
    return () => {
      window.removeEventListener('resize', fit);
      scheme?.removeEventListener?.('change', redraw);
    };
  }, []);

  const pointAt = (e: ReactPointerEvent<HTMLCanvasElement>, which: Stroke['tool']): [number, number, number] => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    // El zoom de «letra grande» escala las coordenadas: se pasa a las de la hoja por proporción.
    const k = r.width > 0 && c.clientWidth > 0 ? c.clientWidth / r.width : 1;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k, which === 'eraser' ? ERASER : penWidth(e.pressure)];
  };
  const drawLast = (stroke: Stroke) => {
    const d = context();
    if (d) paint(d.ctx, stroke, d.color, stroke.points.length - 1);
  };

  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    // Un solo dedo a la vez: la palma apoyada no dibuja otra línea.
    if (current.current || e.button > 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const stroke: Stroke = { tool, points: [pointAt(e, tool)] };
    current.current = { id: e.pointerId, stroke };
    strokes.push(stroke);
    setCount(strokes.length);
    drawLast(stroke);
  };
  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const cur = current.current;
    if (!cur || cur.id !== e.pointerId) return;
    cur.stroke.points.push(pointAt(e, cur.stroke.tool));
    drawLast(cur.stroke);
  };
  const up = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (current.current?.id === e.pointerId) current.current = null;
  };

  const change = (apply: () => void) => {
    current.current = null;
    apply();
    setCount(strokes.length);
    redraw();
  };
  const empty = count === 0 || strokes[count - 1]?.tool === 'clear';

  return createPortal(
    <div ref={ref} className={s.overlay} role="dialog" aria-modal="true" aria-label="Borrador" tabIndex={-1}>
      <div className={s.head}>
        <h2>Borrador</h2>
        <IconButton label="Cerrar el borrador" icon={<X size={22} aria-hidden={true} />} onClick={onClose} />
      </div>
      <div className={s.statement}>{children}</div>
      <canvas
        ref={canvas}
        className={s.sheet}
        aria-label="Hoja para hacer cuentas"
        data-strokes={count}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <div className={s.tools}>
        <Button variant="secondary" className={cx(tool === 'pen' && s.active)} aria-pressed={tool === 'pen'} icon={<PenLine size={18} aria-hidden={true} />} onClick={() => setTool('pen')}>
          Lápiz
        </Button>
        <Button variant="secondary" className={cx(tool === 'eraser' && s.active)} aria-pressed={tool === 'eraser'} icon={<Eraser size={18} aria-hidden={true} />} onClick={() => setTool('eraser')}>
          Goma
        </Button>
        <Button variant="secondary" disabled={count === 0} icon={<Undo2 size={18} aria-hidden={true} />} onClick={() => change(() => strokes.pop())}>
          Deshacer
        </Button>
        <Button variant="secondary" disabled={empty} icon={<Trash2 size={18} aria-hidden={true} />} onClick={() => change(() => strokes.push({ tool: 'clear', points: [] }))}>
          Limpiar
        </Button>
      </div>
    </div>,
    document.body,
  );
}
