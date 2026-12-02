import 'katex/dist/katex.min.css';
import katex from 'katex';
import { memo, useMemo, type ReactNode } from 'react';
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
  const Wrapper = display ? 'div' : 'span';
  return <Wrapper className={cx(display ? s.display : s.inlineTex, className)} dangerouslySetInnerHTML={{ __html: r.html }} />;
});

function renderInline(nodes: Inline[]): ReactNode {
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text':
        return n.text;
      case 'math':
        return <Tex key={i} latex={n.latex} />;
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
        <ol key={i} className={s.list}>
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
