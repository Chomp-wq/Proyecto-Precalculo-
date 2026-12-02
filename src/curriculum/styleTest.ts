/**
 * CUESTIONARIO DE ESTILO DE APRENDIZAJE
 * ---------------------------------------------------------------------------
 * Cuestionario original de Dominio (no reproduce ningún instrumento comercial).
 * Mide cuatro preferencias de presentación —visual, auditiva, lectura/escritura
 * y práctica (kinestésica)— y dos preferencias de trabajo: el orden entre teoría
 * y práctica, y el ritmo (paso a paso o panorama primero).
 *
 * El resultado es solo el PUNTO DE PARTIDA: el motor ajusta el perfil con los
 * resultados reales del estudiante (ver `core/engine`).
 */
import type { LearningProfile, Modality, ModalityWeights } from '@/core/types';

export interface ModalityQuestion {
  kind: 'modality';
  id: string;
  prompt: string;
  /** Una opción por modalidad. La interfaz las muestra barajadas. */
  options: Record<Modality, string>;
}

export interface ApproachQuestion {
  kind: 'approach';
  id: string;
  prompt: string;
  options: Record<LearningProfile['approach'], string>;
}

export interface PacingQuestion {
  kind: 'pacing';
  id: string;
  prompt: string;
  options: Record<LearningProfile['pacing'], string>;
}

export type StyleQuestion = ModalityQuestion | ApproachQuestion | PacingQuestion;

const m = (id: string, prompt: string, options: Record<Modality, string>): ModalityQuestion => ({
  kind: 'modality',
  id,
  prompt,
  options,
});

export const STYLE_QUESTIONS: StyleQuestion[] = [
  m('app-nueva', 'Vas a usar por primera vez una aplicación en tu teléfono. ¿Qué haces?', {
    visual: 'Busco capturas de pantalla o un diagrama que muestre cómo se usa.',
    auditory: 'Le pido a alguien que me cuente cómo funciona.',
    reading: 'Leo la guía de ayuda o las instrucciones.',
    kinesthetic: 'La abro y voy probando los botones hasta entenderla.',
  }),
  m('tema-nuevo', 'Tu profesor presenta un tema nuevo de matemáticas. ¿Qué te ayuda más a entenderlo?', {
    visual: 'Que dibuje gráficas y esquemas, y use colores en el pizarrón.',
    auditory: 'Escuchar su explicación y poder hacerle preguntas.',
    reading: 'Tener el procedimiento escrito paso a paso para leerlo con calma.',
    kinesthetic: 'Que nos ponga a resolver un ejercicio de inmediato.',
  }),
  m('llegar-lugar', 'Tienes que llegar a un lugar que no conoces. ¿Cómo te orientas?', {
    visual: 'Miro el mapa y ubico la ruta.',
    auditory: 'Pido que me digan cómo llegar o sigo las indicaciones por voz.',
    reading: 'Leo las indicaciones escritas, calle por calle.',
    kinesthetic: 'Empiezo a caminar y me voy orientando sobre la marcha.',
  }),
  m('estudiar-examen', 'Cuando estudias para un examen, lo que mejor te funciona es…', {
    visual: 'Hacer mapas mentales o diagramas y resaltar con colores.',
    auditory: 'Repasar en voz alta o explicarle el tema a alguien.',
    reading: 'Releer mis apuntes y escribir resúmenes.',
    kinesthetic: 'Resolver muchos ejercicios y exámenes de práctica.',
  }),
  m('recuerdo-clase', 'De una clase que te gustó, lo que mejor recuerdas es…', {
    visual: 'Las gráficas, las imágenes y cómo se veía el pizarrón.',
    auditory: 'Lo que se dijo: las explicaciones y los ejemplos contados.',
    reading: 'Los apuntes que tomé y lo que leí.',
    kinesthetic: 'Lo que hicimos: las actividades y los ejercicios.',
  }),
  m('armar-mueble', 'Compraste un mueble que hay que armar. ¿Cómo lo armas?', {
    visual: 'Me guío por los dibujos del instructivo.',
    auditory: 'Prefiero que alguien que ya lo armó me vaya diciendo los pasos.',
    reading: 'Leo todas las instrucciones antes de empezar.',
    kinesthetic: 'Empiezo a armarlo y descubro cómo encajan las piezas.',
  }),
  m('formula', 'No entiendes una fórmula. ¿Qué te sirve más?', {
    visual: 'Ver una gráfica o un dibujo de lo que representa.',
    auditory: 'Que alguien me la explique con sus propias palabras.',
    reading: 'Leer su definición y de dónde sale.',
    kinesthetic: 'Sustituir números y ver qué pasa.',
  }),
  m('tiempo-libre', 'Para aprender algo que te interesa en tu tiempo libre, prefieres…', {
    visual: 'Infografías, documentales o tutoriales muy visuales.',
    auditory: 'Pódcasts o conversaciones sobre el tema.',
    reading: 'Artículos, libros o foros.',
    kinesthetic: 'Un taller práctico o intentarlo por mi cuenta.',
  }),
  m('memorizar', 'Para memorizar algo importante, como una regla o un número…', {
    visual: 'Lo imagino escrito o lo asocio con una imagen.',
    auditory: 'Lo repito en voz alta o le pongo ritmo.',
    reading: 'Lo escribo varias veces.',
    kinesthetic: 'Lo uso enseguida y lo practico hasta que sale solo.',
  }),
  m('explicacion-larga', 'Alguien te da una explicación larga solo hablando. ¿Qué te pasa?', {
    visual: 'Me pierdo si no hay un dibujo o un esquema.',
    auditory: 'La sigo sin problema; escuchando entiendo bien.',
    reading: 'Preferiría que me la mandara por escrito.',
    kinesthetic: 'Me dan ganas de interrumpir para intentarlo yo.',
  }),
  m('entender-error', 'Te equivocaste en un ejercicio. ¿Cómo prefieres entender tu error?', {
    visual: 'Viendo la solución con cada paso señalado y resaltado.',
    auditory: 'Escuchando a alguien explicar dónde falló mi razonamiento.',
    reading: 'Leyendo la solución completa y comparándola con la mía.',
    kinesthetic: 'Volviendo a intentarlo con una pista, hasta que me salga.',
  }),
  m('ensenar-amigo', 'Si tuvieras que enseñarle un tema a un amigo, tú…', {
    visual: 'Le harías un dibujo o un esquema.',
    auditory: 'Se lo explicarías platicando.',
    reading: 'Le escribirías un resumen con los pasos.',
    kinesthetic: 'Le pondrías un ejemplo para resolverlo juntos.',
  }),
  m('material-pesado', 'Cuando un material de estudio te resulta pesado, casi siempre es porque…', {
    visual: 'Es puro texto, sin imágenes ni gráficas.',
    auditory: 'Nadie lo explica; me falta escucharlo.',
    reading: 'Tiene muchos dibujos pero poca explicación escrita.',
    kinesthetic: 'Es pura teoría y no hay nada que practicar.',
  }),
  m('cambia-funcion', 'Quieres entender cómo cambia una gráfica al modificar un número de su fórmula. Prefieres…', {
    visual: 'Ver varias gráficas comparadas lado a lado.',
    auditory: 'Que te expliquen qué efecto tiene cada número.',
    reading: 'Leer la regla general y un ejemplo resuelto.',
    kinesthetic: 'Mover un deslizador y ver cómo cambia la gráfica en vivo.',
  }),
  m('receta', 'Vas a preparar una receta de cocina nueva. ¿Cómo la sigues?', {
    visual: 'Me guío por las fotos de cada paso.',
    auditory: 'Prefiero que alguien me la vaya dictando.',
    reading: 'Leo con cuidado la lista de ingredientes y los pasos.',
    kinesthetic: 'Voy cocinando y ajusto según lo que pruebo.',
  }),
  m('concentracion', 'Lo que más te ayuda a concentrarte en una clase es…', {
    visual: 'Que el material sea ordenado y visualmente claro.',
    auditory: 'Que el profesor explique bien y con buen ritmo.',
    reading: 'Poder tomar apuntes.',
    kinesthetic: 'Que haya actividades y no solo escuchar.',
  }),
  {
    kind: 'approach',
    id: 'orden-estudio',
    prompt: 'Cuando empiezas un tema nuevo, prefieres…',
    options: {
      'theory-first': 'Entender primero la explicación completa y después practicar.',
      'practice-first': 'Intentar un ejercicio primero y consultar la teoría cuando la necesite.',
      balanced: 'Ir alternando: un poco de explicación y un poco de práctica.',
    },
  },
  {
    kind: 'approach',
    id: 'ejercicio-no-sale',
    prompt: 'Si un ejercicio no te sale, lo primero que haces es…',
    options: {
      'theory-first': 'Regresar a repasar la explicación del tema.',
      'practice-first': 'Pedir una pista y volver a intentarlo.',
      balanced: 'Revisar un ejemplo resuelto parecido y volver a intentarlo.',
    },
  },
  {
    kind: 'pacing',
    id: 'algo-complejo',
    prompt: 'Al estudiar algo complejo, te funciona mejor…',
    options: {
      sequential: 'Avanzar paso a paso y en orden, sin saltarme nada.',
      global: 'Ver primero el panorama completo y para qué sirve, y después los detalles.',
    },
  },
  {
    kind: 'pacing',
    id: 'problema-largo',
    prompt: 'Cuando resuelves un problema largo…',
    options: {
      sequential: 'Sigo un procedimiento ordenado, un paso a la vez.',
      global: 'Primero pienso a dónde quiero llegar y luego voy llenando los pasos.',
    },
  },
];

/** Respuestas del cuestionario: id de pregunta → clave de la opción elegida. */
export type StyleAnswers = Record<string, string>;

export const MODALITIES: Modality[] = ['visual', 'auditory', 'reading', 'kinesthetic'];

export const MODALITY_INFO: Record<
  Modality,
  { name: string; short: string; description: string; adaptation: string }
> = {
  visual: {
    name: 'Visual',
    short: 'Ver',
    description: 'Entiendes mejor cuando ves la idea: gráficas, diagramas, colores y esquemas.',
    adaptation:
      'Cada tema empezará con gráficas y esquemas a color, y las soluciones resaltarán qué cambia en cada paso.',
  },
  auditory: {
    name: 'Auditivo',
    short: 'Escuchar',
    description: 'Entiendes mejor cuando escuchas una explicación y la pones en tus propias palabras.',
    adaptation:
      'Cada tema empezará con una explicación narrada que puedes escuchar, y te invitará a explicarlo en voz alta.',
  },
  reading: {
    name: 'Lectura y escritura',
    short: 'Leer',
    description: 'Entiendes mejor leyendo explicaciones detalladas y escribiendo tus propias notas.',
    adaptation:
      'Cada tema empezará con la explicación escrita completa —definiciones y procedimiento—, y podrás guardar tus apuntes.',
  },
  kinesthetic: {
    name: 'Práctico',
    short: 'Hacer',
    description: 'Entiendes mejor haciendo: probando, moviendo cosas y resolviendo por tu cuenta.',
    adaptation:
      'Cada tema empezará con una actividad interactiva y ejemplos guiados en los que tú completas cada paso.',
  },
};

export interface StyleResult {
  declared: ModalityWeights;
  approach: LearningProfile['approach'];
  pacing: LearningProfile['pacing'];
  /** Modalidades ordenadas de mayor a menor peso. */
  ranking: Modality[];
  /** Conteo bruto de respuestas por modalidad. */
  counts: Record<Modality, number>;
}

/**
 * Convierte las respuestas en un perfil. Usa suavizado de Laplace para que ninguna
 * modalidad quede en cero: el perfil es una mezcla, no una etiqueta única.
 */
export function scoreStyleTest(answers: StyleAnswers): StyleResult {
  const counts: Record<Modality, number> = { visual: 0, auditory: 0, reading: 0, kinesthetic: 0 };
  const approachVotes: Record<LearningProfile['approach'], number> = {
    'theory-first': 0,
    'practice-first': 0,
    balanced: 0,
  };
  const pacingVotes: Record<LearningProfile['pacing'], number> = { sequential: 0, global: 0 };

  for (const q of STYLE_QUESTIONS) {
    const choice = answers[q.id];
    if (choice === undefined) continue;
    if (q.kind === 'modality' && choice in counts) counts[choice as Modality] += 1;
    else if (q.kind === 'approach' && choice in approachVotes) approachVotes[choice as LearningProfile['approach']] += 1;
    else if (q.kind === 'pacing' && choice in pacingVotes) pacingVotes[choice as LearningProfile['pacing']] += 1;
  }

  const total = MODALITIES.reduce((s, k) => s + counts[k], 0);
  const declared = {} as ModalityWeights;
  for (const k of MODALITIES) declared[k] = (counts[k] + 1) / (total + MODALITIES.length);

  const ranking = [...MODALITIES].sort((a, b) => declared[b] - declared[a]);

  let approach: LearningProfile['approach'] = 'balanced';
  if (approachVotes['theory-first'] > approachVotes['practice-first'] && approachVotes['theory-first'] > approachVotes.balanced) {
    approach = 'theory-first';
  } else if (
    approachVotes['practice-first'] > approachVotes['theory-first'] &&
    approachVotes['practice-first'] > approachVotes.balanced
  ) {
    approach = 'practice-first';
  }

  const pacing: LearningProfile['pacing'] = pacingVotes.global > pacingVotes.sequential ? 'global' : 'sequential';

  return { declared, approach, pacing, ranking, counts };
}
