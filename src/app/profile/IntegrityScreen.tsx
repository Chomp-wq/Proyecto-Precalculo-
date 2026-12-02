import { BookOpenCheck, Camera, Dices, EyeOff, Lightbulb, LogOut, PenLine, Repeat, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/ui';
import s from './profile.module.css';

const MEASURES: { icon: ReactNode; title: string; text: string }[] = [
  { icon: <Dices size={20} aria-hidden={true} />, title: 'Ejercicios distintos cada vez', text: 'Los números cambian en cada intento, así que repetir no sirve de mucho: lo que cuenta es entender el procedimiento.' },
  { icon: <PenLine size={20} aria-hidden={true} />, title: 'Respuestas abiertas', text: 'Escribes tu respuesta en lugar de elegir entre opciones, así que adivinar casi nunca funciona.' },
  { icon: <LogOut size={20} aria-hidden={true} />, title: 'Salir de la app anula el ejercicio', text: 'Si cambias de app o abres otra ventana en medio de un ejercicio, ese ejercicio no cuenta y recibes otro.' },
  { icon: <Camera size={20} aria-hidden={true} />, title: 'Sin capturas de pantalla', text: 'Las capturas están desactivadas dentro de los ejercicios.' },
  { icon: <Lightbulb size={20} aria-hidden={true} />, title: 'Pistas y soluciones', text: 'Puedes pedir pistas o ver la solución cuando las necesites. Ese ejercicio no suma al dominio del tema, y verás uno parecido después.' },
  { icon: <EyeOff size={20} aria-hidden={true} />, title: '«Muéstranos cómo lo hiciste»', text: 'A veces te pedimos resolver paso a paso un ejercicio guiado. No es una acusación: es una forma de confirmar que dominas el procedimiento.' },
  { icon: <BookOpenCheck size={20} aria-hidden={true} />, title: 'Comprobaciones periódicas', text: 'Cada cierto tiempo unas preguntas confirman lo que aprendiste. Si algo no estaba firme, vuelve a tu lista de temas por reforzar.' },
  { icon: <Repeat size={20} aria-hidden={true} />, title: 'Repasos espaciados', text: 'Los temas vuelven a salir con el tiempo, justo cuando se empiezan a olvidar. Así lo aprendido se queda.' },
];

/** Página informativa «Cómo cuidamos la honestidad». No muestra el puntaje de confianza. */
export function IntegrityScreen() {
  return (
    <div className={s.doc}>
      <Card tone="soft" className={s.section}>
        <h1 className={s.h2}>Para que lo que aprendas sea real</h1>
        <p className={s.docLead}>
          Dominio existe para que entiendas de verdad el precálculo (y, más adelante, el cálculo). Cuando un ejercicio se hace con trampa, el tema parece aprendido, pero el conocimiento no está. Por eso cuidamos la honestidad: no para vigilarte, sino para que tu avance signifique algo.
        </p>
      </Card>

      <Card className={s.section} aria-labelledby="int-measures">
        <h2 id="int-measures" className={s.h2}>
          Qué hace la app
        </h2>
        <ul className={s.measures}>
          {MEASURES.map((m) => (
            <li key={m.title} className={s.measure}>
              <span className={s.measureIcon}>{m.icon}</span>
              <span>
                <span className={s.measureTitle}>{m.title}</span>
                <span className={s.measureText}>{m.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className={s.section} aria-labelledby="int-limits">
        <h2 id="int-limits" className={s.h2}>
          La verdad sobre sus límites
        </h2>
        <p className={s.para}>
          Ninguna app puede impedir que alguien use otro dispositivo, un cuaderno o a otra persona. No fingimos lo contrario.
        </p>
        <p className={s.para}>
          Lo que sí tenemos a favor: aquí no hay calificaciones que ganar ni nadie a quien impresionar. Y lo que no se aprende vuelve a aparecer en las comprobaciones y en los repasos, así que la única persona a la que se engaña es a uno mismo.
        </p>
        <p className={s.measure}>
          <span className={s.measureIcon}>
            <ShieldCheck size={20} aria-hidden={true} />
          </span>
          <span className={s.measureText}>Estudia a tu ritmo, pide ayuda a la app cuando la necesites y confía en el proceso.</span>
        </p>
      </Card>
    </div>
  );
}
