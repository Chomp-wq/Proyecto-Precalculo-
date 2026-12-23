import 'katex/dist/katex.min.css';
import katex from 'katex';
import { memo, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { cx } from '@/ui/cx';
import { katexOptions } from './katexConfig';
import { parseRichText, type Block, type Inline } from './parse';
import s from './richtext.module.css';

function renderLatex(latex: string, display: boolean): { html: string } | { error: string } {
  try {
    return { html: katex.renderToString(latex, katexOptions({ display, throwOnError: true })) };
  } catch {
    return { error: latex };
  }
}

export interface TexProps {
  latex: string;
  /** Modo destacado (centrado y con desplazamiento horizontal). */
  display?: boolean;
  className?: string;
}

/** Una fórmula LaTeX. Si falla, muestra la fuente atenuada. */
export const Tex = memo(function Tex({ latex, display = false, className }: TexProps) {
  const r = useMemo(() => renderLatex(latex, display), [latex, display]);
  if ('error' in r) {
    return <code className={cx(s.texError, className)}>{r.error}</code>;
  }
  if (!display) return <span className={cx(s.inlineTex, className)} dangerouslySetInnerHTML={{ __html: r.html }} />;
  return <DisplayTex html={r.html} className={className} />;
});

const MIN_SCALE = 0.75;

/**
 * Fórmula destacada: si no cabe, reduce la letra hasta un 75 %; si aún no cabe,
 * se desliza y un degradado en el borde avisa que hay más.
 */
function DisplayTex({ html, className }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const edges = () => {
      const more = el.scrollWidth > el.clientWidth + 1;
      el.dataset.right = more && el.scrollLeft + el.clientWidth < el.scrollWidth - 2 ? '1' : '';
      el.dataset.left = more && el.scrollLeft > 2 ? '1' : '';
    };
    const fit = () => {
      el.style.fontSize = '';
      const need = el.scrollWidth;
      const avail = el.clientWidth;
      if (avail > 0 && need > avail + 1) el.style.fontSize = `${Math.max(MIN_SCALE, avail / need) * 100}%`;
      edges();
    };
    fit();
    el.addEventListener('scroll', edges, { passive: true });
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => fit());
      ro.observe(el);
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    }
    // Las tipografías de KaTeX pueden llegar después del primer dibujo y cambiar el ancho.
    let alive = true;
    void document.fonts?.ready?.then(() => alive && fit());
    return () => {
      alive = false;
      el.removeEventListener('scroll', edges);
      ro?.disconnect();
    };
  }, [html]);
  return <div ref={ref} className={cx(s.display, className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Unión de palabras (U+2060): no permite salto de renglón a cada lado. */
const WJ = '\u2060';
const TRAILING = /^[.,;:)?!»”\]]/;
const LEADING = /[(¿¡«“\[]$/;

/** Evita que la puntuación tras una fórmula en línea (y el paréntesis previo) se separen de ella. */
export function glueMath(nodes: Inline[]): Inline[] {
  return nodes.map((n, i) => {
    if (n.t !== 'text') return n;
    let text = n.text;
    if (nodes[i - 1]?.t === 'math' && TRAILING.test(text)) text = WJ + text;
    if (nodes[i + 1]?.t === 'math' && LEADING.test(text)) text += WJ;
    return text === n.text ? n : { ...n, text };
  });
}

/** Fórmulas así de cortas no necesitan partirse: van en un tramo sin saltos con la puntuación que las toca. */
const SHORT_MATH = 16;
const TAIL = /^\u2060?([.,;:)?!»”\]]+)/;
const HEAD = /([(¿¡«“\[]+)\u2060?$/;

function renderInline(raw: Inline[]): ReactNode {
  const nodes = glueMath(raw);
  const short = (n?: Inline): boolean => n?.t === 'math' && n.latex.length <= SHORT_MATH;
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text': {
        let text = n.text;
        if (short(nodes[i - 1])) text = text.replace(TAIL, '');
        if (short(nodes[i + 1])) text = text.replace(HEAD, '');
        return text;
      }
      case 'math': {
        const prev = nodes[i - 1];
        const next = nodes[i + 1];
        const tail = short(n) && next?.t === 'text' ? TAIL.exec(next.text)?.[1] : undefined;
        // «$a$) $b$»: el texto entre dos fórmulas cortas ya le dio su cierre a la primera.
        const lead = prev?.t === 'text' ? (short(nodes[i - 2]) ? prev.text.replace(TAIL, '') : prev.text) : '';
        const head = short(n) ? HEAD.exec(lead)?.[1] : undefined;
        if (!tail && !head) return <Tex key={i} latex={n.latex} />;
        return (
          <span key={i} className={s.keep}>
            {head}
            <Tex latex={n.latex} />
            {tail}
          </span>
        );
      }
      case 'bold':
        return <strong key={i}>{renderInline(n.children)}</strong>;
      case 'italic':
        return <em key={i}>{renderInline(n.children)}</em>;
      case 'color':
        return (
          <span key={i} className={`mc-${n.color}`}>
            {renderInline(n.children)}
          </span>
        );
    }
  });
}

function renderBlock(b: Block, i: number): ReactNode {
  switch (b.t) {
    case 'p':
      return (
        <p key={i} className={s.p}>
          {renderInline(b.inline)}
        </p>
      );
    case 'math':
      return <Tex key={i} latex={b.latex} display />;
    case 'ul':
      return (
        <ul key={i} className={s.list}>
          {b.items.map((it, j) => (
            <li key={j}>{renderInline(it)}</li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol key={i} className={s.list} start={b.start}>
          {b.items.map((it, j) => (
            <li key={j}>{renderInline(it)}</li>
          ))}
        </ol>
      );
  }
}

export interface RichTextViewProps {
  text: string;
  className?: string;
}

/** Muestra texto enriquecido. El texto no se puede seleccionar ni copiar. */
export const RichTextView = memo(function RichTextView({ text, className }: RichTextViewProps) {
  const blocks = useMemo(() => parseRichText(text), [text]);
  const stop = (e: { preventDefault(): void }) => e.preventDefault();
  return (
    <div className={cx(s.root, className)} onContextMenu={stop} onCopy={stop} onCut={stop} onDragStart={stop}>
      {blocks.map(renderBlock)}
    </div>
  );
});
