# Cómo se adapta Dominio a cada persona (2.1)

Especificación de la adaptación. El contrato está en `src/core/engine/types.ts` (sección «adaptación») y en
`ErrorKind`/`CheckResult.kind` de `src/core/types.ts`. Todo se calcula en el teléfono; nada sale de él.

## Principios
1. **Los resultados mandan sobre el cuestionario.** El cuestionario es solo el punto de partida.
2. **Comparar con lo esperado.** Fallar en un tema difícil no dice que la explicación fuera mala; acertar uno fácil no dice que fuera buena.
3. **Nada de cambios ocultos.** Cada cambio se avisa, se explica con datos y se puede deshacer. Lo que la persona fija a mano no se toca.
4. **La exigencia no baja.** Se adapta el camino (orden, apoyo, calendario), nunca lo que hay que demostrar para dominar un tema. Ninguna
   adaptación puede servir de atajo para quien quiera hacer trampa.
5. **Sin etiquetas negativas.** Nunca «eres lento» ni «te va mal»: se dice qué se hará distinto y por qué.

## 1. Formato que de verdad sirve (`profile.ts`, `areas.ts`)
Punto de partida medido (`tests/core/engine/adapt.sim.test.ts`): cuando el cuestionario se equivoca, la versión 2.0 no lo descubre nunca
(0 de 20 estudiantes simulados en 80 temas).

- **Éxito esperado** `expectedSuccess(core, topicId)` en `predict.ts`: 0–1, combina el acierto suavizado de la persona en la unidad, en el área y
  global (con previas tipo Beta), el estado de los prerrequisitos (recuerdo estimado) y los fallos recientes en el propio tema.
- Cada tema practicado aporta a los formatos usados la **diferencia** `resultado − esperado`, repartida por tiempo. Evidencia neutra = sin cambio.
- Se acumula con olvido lento (0.99 por observación), general y **por área** (con encogimiento hacia lo general mientras haya pocos datos).
- El efecto se mide contra la media de todos los formatos, así un sesgo de «lo esperado» no pesa. Un voto «me sirvió» es una
  preferencia frente a los demás: lo que gana uno lo ceden, repartido, los otros.
- Peso = cuestionario × exp(G · efecto). El peso del cuestionario se diluye conforme hay datos propios.
- **Explorar de verdad:** los primeros temas prueban formatos distintos con más frecuencia (≈ 1 de cada 3 en los primeros 12 temas, luego ≈ 1 de cada 8;
  1 de cada 4 si el acierto reciente es flojo). El bloque explorado sale **abierto** (cerrado si la persona fijó su formato), marcado como «probemos distinto», y el formato principal sigue disponible.
- Histéresis: la principal no cambia por ruido; tras un cambio hay un periodo de calma.
- `LessonPlan.primary/secondary` usan los pesos **del área** del tema; `areaBased` lo indica.

## 2. Orden y ritmo
- `approach`: se conserva la regla actual (señales con y sin teoría).
- `pacing`: hoy no cambia nunca. Con `LessonUsage.steps`: si en modo por pasos salta a practicar antes de la mitad y le va bien (3 veces de las últimas 4),
  pasa a 'global'; si en 'global' falla el primero Y rinde 0.15 por debajo de lo esperado 3 veces de las últimas 4, pasa a 'sequential'
  (con «falla el primero» a secas, los 6 estudiantes simulados neutros cambiaban por puro azar).

## 3. Ritmo personal (`pace.ts`)
- Media móvil de `ln(tiempo / esperado)` solo con aciertos limpios, a la primera, sin pistas y **no** sospechosos; factor acotado a [0.6, 1.8]; se usa con ≥ 8 datos.
- Ajusta: el factor de rapidez del repaso (nadie pierde intervalo por ir despacio pero bien), los minutos estimados y el umbral de «demasiado rápido»,
  que **solo** puede bajar (mín. ×0.6), nunca subir.

## 4. Memoria personal (`memory.ts`)
- Multiplicador `k` ∈ [0.5, 2] sobre los intervalos. Tras cada repaso **en fecha** (≥ 80 % del intervalo cumplido): `ln k += η · (acierto − 0.88)`, con η que
  decrece de ≈ 0.35 a ≈ 0.08 según los datos. En equilibrio, la persona acierta ≈ 88 % de sus repasos.
- Los repasos anticipados, los sospechosos y los hechos con el reloj alterado no cuentan.
- Primer repaso: 3 días si lo aprendió con soltura (vía rápida o sin fallos en ≤ 4 ejercicios), 1 día si le costó. `rateTopic`: 'easy' lo alarga ×1.5, 'hard' lo trae a 1 día.

## 5. Práctica con apoyo (`topicSession.ts`)
- **Ejercicio guiado:** tras 2 fallos seguidos, el siguiente ejercicio es de la misma variante y se resuelve paso a paso con las preguntas `ask` de la
  solución (95 % de los ejercicios las tienen). Se prepara al fallar: si no hay uno con preguntas, no se ofrece. No suma ni resta, no cuenta en la estadística de aciertos y al terminar viene uno normal.
  También se puede pedir tras cualquier fallo (`canGuide`). Máx. 1 guiado por cada 2 ejercicios normales fallados.
- **Descuido:** si el fallo trae `kind` de descuido ('sign', 'factor', 'constant', 'order', 'rounding', 'missing-c'), es a la primera, la racha era ≥ 2 y el éxito esperado ≥ 0.6,
  la racha baja a 1 en vez de 0 (`slip`). Como máximo una vez por sesión. Siguen haciendo falta los 3 aciertos, los dos últimos en nivel ≥ 2 y la variedad.
- **Nivel de arranque:** 2 si el éxito esperado ≥ 0.85; 1 en otro caso, y con < 0.5 se quedan 2 aciertos en nivel 1 antes de subir.

## 6. Hábitos de error (`habits.ts`)
- Cada fallo (y cada «casi») con `CheckResult.kind` suma al hábito; los aciertos limpios lo desgastan. Un hábito es **activo** con ≥ 3 apariciones en ≥ 2 temas y peso suficiente.
- `LessonPlan.watchFor` avisa antes de practicar si el hábito activo es propio de esa área. «Corrige tus errores» pone primero los ejercicios de ese tipo.
- Al superarlo hay un aviso de logro ('habit-solved').

## 7. Qué sigue (`snapshot.ts`)
- `recommend` suma un ajuste por éxito esperado (lo ideal ≈ 0.8: reto alcanzable).
- **Atasco** (termina al reforzar un prerrequisito): un tema en curso con ≥ 2 rondas de fallos deja de salir siempre primero: durante 20 h se propone reforzar el prerrequisito flojo o un tema accesible de otra
  unidad (`nextReason.kind` 'reinforce' o 'change-of-air'). Sigue en «Continuar» para quien quiera insistir.
- `LessonPlan.refresh`: hasta 2 prerrequisitos con recuerdo estimado < 0.85, `p` bajo o errores vigentes.
- Minutos estimados en cada renglón del plan y propuesta de meta diaria (`goalHint`) si lo que practica difiere mucho de su meta en las últimas 2 semanas.

## 8. Transparencia
Pantalla «Cómo me adapto a ti» (`/perfil/adaptacion`) y aviso en Inicio por cada cambio, con «Entendido» y «Prefiero como antes».

## 9. Medición
`tests/core/engine/adapt.sim.test.ts` simula estudiantes con una realidad oculta (90 días o 80 temas). Dos juegos de semillas:

| | 2.0 | 2.1 | 2.1, otras semillas |
| --- | --- | --- | --- |
| Cuestionario equivocado: descubre el formato real (+30 puntos de acierto) | 0/20 | 19/20 | 17/20 |
| … y lo usa primero en los últimos 20 temas | 0 % | 88 % | 72 % |
| … aciertos a la primera | 49 % | 60 % | 59 % |
| Cuestionario acertado: lo conserva | 100 % | 100 % | 100 % |
| Olvida el doble de rápido: acierto en repasos | 80 % | 85 % | 85 % |
| Memoria normal: retenido al final | 84 % | 88 % | 89 % |
| Memoria doble: repasos | 715 | 671 | 680 |

- El descubrimiento tarda unos 50 temas. Con ventajas menores (+10 o +20 puntos) lo descubre en 3 y 5 de cada 10; si ningún formato
  ayuda más, casi no cambia nada (0.3 avisos por persona en 80 temas).
- Con memoria doble la meta era 15 % menos de repasos y se logró 6 %: con ~88 % de aciertos cada repaso da poca información.
- Son estudiantes simulados, no personas: falta comprobarlo con uso real.
- `tests/core/engine/exploit.test.ts`: 400 sesiones con acciones al azar; aprender exige siempre los mismos aciertos.
