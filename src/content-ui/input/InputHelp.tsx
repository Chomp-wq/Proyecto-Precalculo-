/** Hoja «¿Cómo lo escribo?»: ejemplos fijos (nunca salen del ejercicio) de lo que se teclea y cómo se ve. */
import { Button, Sheet } from '@/ui';
import { Tex } from '@/content-ui/richtext';
import { glyphsOf } from './display';
import type { MathMode } from './editor';
import { previewOf } from './preview';
import s from './help.module.css';

export interface HelpSection {
  id: 'expr' | 'set' | 'interval' | 'equation' | 'integral' | 'dne';
  title: string;
  mode: MathMode;
  /** Textos en la sintaxis del motor. */
  examples: string[];
  note?: string;
}

export const HELP_SECTIONS: HelpSection[] = [
  {
    id: 'expr',
    title: 'Expresiones',
    mode: 'expr',
    examples: ['3x^2-5x', '(x+1)/(x-2)', 'sqrt(x+4)', 'abs(x-3)', 'sin(2x)', 'sin(x)^2', 'ln(x)', 'e^(2x)'],
    note: 'La tecla a/b pone lo anterior arriba. Para salir del denominador o de un exponente, usa la flecha derecha. También puedes escribir «sen x» sin paréntesis; si le sigue una diagonal, ponlos.',
  },
  { id: 'interval', title: 'Intervalos', mode: 'interval', examples: ['(-2, 5]', '(-inf, 1) U (4, inf)', 'R'], note: 'Corchete: el extremo se incluye. Paréntesis: no se incluye.' },
  { id: 'set', title: 'Conjuntos y soluciones', mode: 'set', examples: ['-4, 1/2', '±sqrt(3)', 'vacio'], note: 'Separa los valores con comas.' },
  { id: 'equation', title: 'Ecuaciones', mode: 'equation', examples: ['y=2x-7', 'x^2+y^2=9'] },
  { id: 'integral', title: 'Integrales con + C', mode: 'expr', examples: ['x^3/3+C', 'ln(abs(x))+C'], note: 'La constante de integración también se escribe.' },
  { id: 'dne', title: 'No existe', mode: 'expr', examples: ['dne', '-inf'], note: 'La tecla «no existe» está en la página f(x).' },
];

/** La sección del campo activo va primero. */
function ordered(mode: MathMode, vars: string[] | undefined): HelpSection[] {
  const first = vars?.includes('C') ? 'integral' : mode === 'complex' ? 'expr' : mode;
  return [...HELP_SECTIONS].sort((a, b) => Number(b.id === first) - Number(a.id === first));
}

export function InputHelp({ open, mode = 'expr', vars, onClose }: { open: boolean; mode?: MathMode; vars?: string[]; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="¿Cómo lo escribo?">
      <div className={s.help}>
        {ordered(mode, vars).map((sec) => (
          <section key={sec.id}>
            <h3 className={s.title}>{sec.title}</h3>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Tecleas</th>
                  <th scope="col">Se ve</th>
                </tr>
              </thead>
              <tbody>
                {sec.examples.map((text) => {
                  const pv = previewOf(text, sec.mode);
                  return (
                    <tr key={text}>
                      <td className={s.typed}>{glyphsOf(text, sec.mode).map((g) => g.label + (g.subLabel ?? '')).join('')}</td>
                      <td>{pv.kind === 'ok' && <Tex latex={pv.latex} />}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {sec.note && <p className={s.note}>{sec.note}</p>}
          </section>
        ))}
        <Button block onClick={onClose}>Listo</Button>
      </div>
    </Sheet>
  );
}
