import { Check, Compass, Lightbulb, Shuffle, Sparkles, Camera, LogOut, ShieldCheck, ClipboardCheck } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Button, cx } from '@/ui';
import { scrollMotion } from '@/ui/a11y';
import s from './flow.module.css';

export interface WelcomeScreenProps {
  /** Se llama cuando el estudiante aceptó el compromiso y pulsa «Comenzar». */
  onStart: () => void;
}

const LAST = 3;

export function WelcomeScreen({ onStart }: WelcomeScreenProps) {
  const [index, setIndex] = useState(0);
  const [committed, setCommitted] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const goTo = useCallback((i: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: scrollMotion() });
    setIndex(i);
  }, []);

  const onScroll = () => {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(Math.max(0, Math.min(LAST, i)));
  };

  const last = index === LAST;

  return (
    <div className={s.fill}>
      <div ref={scroller} className={s.slides} onScroll={onScroll} aria-label="Presentación de Dominio">
        <section className={s.slide} aria-roledescription="lámina" aria-label="1 de 4">
          <div className={s.slideInner}>
            <div className={s.hero}>
              <Compass size={36} aria-hidden={true} />
            </div>
            <h1 className={s.h1}>Bienvenido a Dominio</h1>
            <p className={s.lead}>
              Una app para aprender precálculo y cálculo, completos y a tu manera. Funciona sin conexión, es gratuita y se
              adapta a cómo aprendes tú: no es un curso igual para todos.
            </p>
            <p className={s.lead}>Avanzas tema por tema, y solo pasas al siguiente cuando de verdad lo dominas.</p>
          </div>
        </section>

        <section className={s.slide} aria-roledescription="lámina" aria-label="2 de 4">
          <div className={s.slideInner}>
            <h2 className={s.h1}>Cómo funciona</h2>
            <ol className={s.steps}>
              <li className={s.step}>
                <span className={s.stepNum}>1</span>
                <span>
                  <span className={s.stepTitle}>Descubre tu forma de aprender</span>
                  <span className={s.stepText}>Un cuestionario corto para saber si te ayudan más las gráficas, la voz, la lectura o la práctica.</span>
                </span>
              </li>
              <li className={s.step}>
                <span className={s.stepNum}>2</span>
                <span>
                  <span className={s.stepTitle}>Evaluación inicial</span>
                  <span className={s.stepText}>Averiguamos qué ya sabes para no hacerte repetir lo que dominas.</span>
                </span>
              </li>
              <li className={s.step}>
                <span className={s.stepNum}>3</span>
                <span>
                  <span className={s.stepTitle}>Una ruta hecha para ti</span>
                  <span className={s.stepText}>Te proponemos qué estudiar ahora, con las lecciones en el formato que mejor te funciona.</span>
                </span>
              </li>
            </ol>
          </div>
        </section>

        <section className={s.slide} aria-roledescription="lámina" aria-label="3 de 4">
          <div className={s.slideInner}>
            <div className={s.hero}>
              <ShieldCheck size={36} aria-hidden={true} />
            </div>
            <h2 className={s.h1}>Aprender de verdad</h2>
            <p className={s.lead}>Dominio sirve si lo que muestra es lo que sabes. Por eso:</p>
            <ul className={s.rules}>
              <li className={s.step}>
                <span className={s.ruleIcon}><Shuffle size={20} aria-hidden={true} /></span>
                <span>
                  <span className={s.stepTitle}>Los ejercicios cambian cada vez</span>
                  <span className={s.stepText}>Los números son distintos en cada intento: no sirve memorizar respuestas.</span>
                </span>
              </li>
              <li className={s.step}>
                <span className={s.ruleIcon}><LogOut size={20} aria-hidden={true} /></span>
                <span>
                  <span className={s.stepTitle}>Salir durante un ejercicio lo anula</span>
                  <span className={s.stepText}>Si cambias de app a medio ejercicio, ese intento no cuenta.</span>
                </span>
              </li>
              <li className={s.step}>
                <span className={s.ruleIcon}><Camera size={20} aria-hidden={true} /></span>
                <span>
                  <span className={s.stepTitle}>Sin capturas de pantalla</span>
                  <span className={s.stepText}>Están desactivadas en toda la app.</span>
                </span>
              </li>
              <li className={s.step}>
                <span className={s.ruleIcon}><ClipboardCheck size={20} aria-hidden={true} /></span>
                <span>
                  <span className={s.stepTitle}>Comprobaciones periódicas</span>
                  <span className={s.stepText}>De vez en cuando te pediremos resolver algo de lo ya aprendido, para confirmar que sigue firme.</span>
                </span>
              </li>
            </ul>
          </div>
        </section>

        <section className={s.slide} aria-roledescription="lámina" aria-label="4 de 4">
          <div className={s.slideInner}>
            <div className={s.hero}>
              <Lightbulb size={36} aria-hidden={true} />
            </div>
            <h2 className={s.h1}>Tu compromiso</h2>
            <p className={s.lead}>
              Nadie te vigila: esto es para ti. Equivocarte aquí no cuesta nada y es justo lo que te ayuda a mejorar.
            </p>
            <button
              type="button"
              role="checkbox"
              aria-checked={committed}
              className={s.commit}
              onClick={() => setCommitted((c) => !c)}
            >
              <span className={s.box} data-on={committed}>
                {committed && <Check size={18} aria-hidden={true} />}
              </span>
              <span className={s.commitText}>Me comprometo a resolver por mi cuenta</span>
            </button>
          </div>
        </section>
      </div>

      <div className={s.footer}>
        <div className={s.footerInner}>
          <div className={s.dots} aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={cx(s.dot, i === index && s.dotOn)} />
            ))}
          </div>
          {last ? (
            <Button size="lg" block disabled={!committed} onClick={onStart} icon={<Sparkles size={20} aria-hidden={true} />}>
              Comenzar
            </Button>
          ) : (
            <Button size="lg" block onClick={() => goTo(index + 1)}>
              Siguiente
            </Button>
          )}
          <Button variant="ghost" block onClick={() => goTo(LAST)} style={{ visibility: last ? 'hidden' : 'visible' }} tabIndex={last ? -1 : 0} aria-hidden={last}>
            Saltar
          </Button>
        </div>
      </div>
    </div>
  );
}

