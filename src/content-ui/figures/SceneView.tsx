import { useId, type ReactNode, type SVGProps } from 'react';
import { Tex } from '@/content-ui/richtext';
import type { Scene } from './graphScene';
import s from './figures.module.css';

export function FigureError({ message }: { message?: string }) {
  return (
    <div className={s.err} role="img" aria-label="No se pudo dibujar la figura" title={message}>
      No se pudo dibujar la figura
    </div>
  );
}

export interface SceneViewProps {
  scene: Pick<Scene, 'W' | 'H' | 'plot' | 'shapes' | 'labels'>;
  alt: string;
  /** Elementos SVG extra encima de las formas (puntos del estudiante, etc.). */
  overlay?: ReactNode;
  svgProps?: SVGProps<SVGSVGElement>;
  svgClassName?: string;
}

/** Dibuja una escena: SVG nítido (1 px = 1 unidad) y rótulos KaTeX absolutos encima. */
export function SceneView({ scene, alt, overlay, svgProps, svgClassName }: SceneViewProps) {
  const rawId = useId();
  const clipId = 'clip' + rawId.replace(/[^a-zA-Z0-9]/g, '');
  const { W, H, plot } = scene;
  const m = 8;
  return (
    <div className={s.wrap}>
      <svg
        className={svgClassName ? `${s.svg} ${svgClassName}` : s.svg}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={alt}
        {...svgProps}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={plot.l - m} y={plot.t - m} width={plot.r - plot.l + 2 * m} height={plot.b - plot.t + 2 * m} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          {scene.shapes.map((sh, i) => {
            switch (sh.t) {
              case 'path':
                return (
                  <path
                    key={i}
                    d={sh.d}
                    fill={sh.fill ?? 'none'}
                    fillOpacity={sh.fo}
                    stroke={sh.stroke ?? 'none'}
                    strokeWidth={sh.sw}
                    strokeOpacity={sh.so}
                    strokeDasharray={sh.dash}
                    strokeLinecap={sh.cap ?? 'round'}
                    strokeLinejoin="round"
                  />
                );
              case 'circle':
                return <circle key={i} cx={sh.cx} cy={sh.cy} r={sh.r} fill={sh.fill} stroke={sh.stroke} strokeWidth={sh.sw} />;
              case 'text':
                return null;
            }
          })}
        </g>
        {scene.shapes.map((sh, i) =>
          sh.t === 'text' ? (
            <text key={i} x={sh.x} y={sh.y} textAnchor={sh.anchor} fill={sh.fill} className={sh.tick ? s.tick : s.plain}>
              {sh.text}
            </text>
          ) : null,
        )}
        {overlay}
      </svg>
      {scene.labels.map((l) => (
        <span key={l.id} className={s.lbl} style={{ left: `${(l.cx / W) * 100}%`, top: `${(l.cy / H) * 100}%`, color: l.color }}>
          <Tex latex={l.latex} />
        </span>
      ))}
    </div>
  );
}
