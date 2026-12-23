# Dominio 2.2 — auditoría, seguridad del avance y preparación de exámenes

Contrato para quienes construyen la 2.2. Los tipos están en `src/core/engine/types.ts` y el estado en
`src/core/engine/state.ts`; lo que dice este documento manda sobre los comentarios. **No cambies firmas del
contrato**: si algo no alcanza, descríbelo en tu informe.

## 0. Principios

1. **Nadie pierde avance en silencio.** Un error al leer o escribir se dice en pantalla y nunca borra nada.
2. **Nadie avanza sin saber.** Toda comodidad nueva (retomar, revisar, simulacro, respaldo) se piensa primero como trampa.
3. **La exigencia no baja**: dominar un tema sigue pidiendo lo mismo que en la 2.1.
4. Cada error corregido lleva una **prueba que falla antes y pasa después**.
5. Textos en español de México, de tú, sin género para quien estudia, sin culpar ni acusar.

## 1. Seguridad del avance (`safety.ts`, `core.ts`, `persistence.ts`, `src/platform/storage.ts`)

- `storage.get` y `storage.set` **propagan** el error. Quien no lo necesite lo captura en su sitio (tema, reloj, actualizaciones).
  Una lectura fallida al arrancar deja la pantalla «No pudimos abrir Dominio» con «Reintentar»; **no** crea sal nueva ni escribe.
- **Avance ilegible**: si ninguna ranura trae un estado utilizable pero había algo escrito (también cadena vacía, `null`,
  `{}` o texto cortado), la carga es `damaged`: el motor no arranca ni escribe (`DamagedSaveError`) y la pantalla «No pudimos
  leer tu avance» ofrece reintentar, restaurar un respaldo o empezar de nuevo (con confirmación). Antes de escribir se apartan
  los textos en `dominio.state.bad.0/1` (`recoverDamaged`). `fresh` es solo para ranuras que no existen.
- Si una escritura falla, `safety.storageFailing = true` y se reintenta (1 s, 5 s, 30 s y con cada cambio). Vuelve a `false`
  con la primera escritura correcta. Tras escribir en Android se relee la ranura una de cada 20 veces para detectar un disco lleno
  (Preferences usa `apply()`, que no avisa).
- `safety.backupDue`: hay ≥ 5 temas aprendidos **por la persona** y pasaron 30 días desde `lastBackupAt` (o desde que hubo avance).
  `exportBackup()` actualiza `lastBackupAt`.
- **Deshacer**: antes de `importBackup` y `resetProgress` se guarda una copia (clave aparte `dominio.undo`, mismo formato de respaldo).
  `safety.undo` la anuncia 7 días; `undoReplace()` la restaura una vez y la borra. Al deshacer una importación aplica la regla del punto 2
  y devuelve los ajustes del aparato (`a11y`, `reminder`) exactamente como estaban, incluido «no había». Sin avance que perder no
  se guarda copia y el diálogo no promete deshacer.
  Al deshacer una restauración en el mismo teléfono, lo que ya no está a medias es porque se terminó: no vuelve a abrirse, y la
  práctica de un tema fallado después no recupera su racha. Un simulacro que vuelve de la copia (`sealMock`) llega con lo contestado
  cerrado y lo visto sin contestar con otros números.
- **Reloj adelantado**: `deps.clockSkew()` = hora de confianza − fecha del teléfono (última lectura nativa). `clockAheadDays` = días
  completos si la diferencia es ≥ 1 día. `fixClock()` llama a `deps.resync()` y recorre **todas** las fechas guardadas (vencimientos,
  últimas prácticas, suspensiones, límites, días de estadística, examen no) por la misma diferencia, así que no se gana nada;
  resta confianza (−5), lo anota en la bitácora y obliga una comprobación si había ≥ 5 temas aprendidos. «Reiniciar» también corrige el reloj.
- **Lo ganado con la fecha adelantada no cuenta** (en `fixClock` y al restaurar una copia hecha con fecha adelantada). `límite` =
  fecha real; se evalúa con las fechas antes de recorrerlas.
  - Tema con `reviews > 0` y `lastReview > límite`: su etapa baja a la mayor cuyo intervalo sea ≤ `max(1, 1.5 × días reales de
    learnedAt al límite)` (0 días si se aprendió después), nunca por debajo de `stage − reviews`; `stability` y `due` se ajustan.
    Si era `mastered` y no sobrevive ninguna etapa ganada repasando, vuelve a `learned` (salvo los dominados por la evaluación inicial).
  - En los temas, `learnedAt`, `lastReview` y `due` anotados antes de `límite` no se recorren (si no, adelantar la fecha,
    abrir, regresarla y corregir dejaba lo aprendido hoy vencido hace meses, y se podía repasar sin fin). Un `due` sin repaso
    futuro pero más lejos que `max(30, stability)` días sí se recorre.
  - Actividad diaria: los días posteriores al día real se suman en el día real; los anteriores no se mueven.

## 2. Contra trampas

- **Repaso**: lo ya calificado no se vuelve a preguntar. Al abrir, la sesión avanza sobre los resultados guardados; el «casi» gastado se
  recuerda; el resumen se arma con lo guardado.
- **Salir y volver**: `reportAppHidden()` (la llama `EngineProvider` siempre que la app se oculta) marca la pregunta pendiente de
  colocación, comprobación y repaso; al reabrir la sesión, esa pregunta sale con otros números (mismo tema).
  No cuenta como anulación. También cambia la semilla al suspender por tres salidas. El simulacro tiene su regla (punto 5).
- **Consultar durante una evaluación**: `studyBlock(snap, lugar)` (`src/app/studyBlock.ts`) bloquea Laboratorio, Formulario, lecciones
  (`/tema/…`), apuntes y «Fórmulas» del perfil mientras haya colocación, comprobación, repaso o simulacro a medias.
- **Respaldo usado para deshacer una evaluación**: si el código que se importa viene de esta misma instalación (`installedAt` igual) y el
  estado actual tiene fallos, comprobaciones o repasos posteriores a la fecha del código, la importación conserva los errores por corregir,
  marca como dudosos los temas que se fallaron después y deja una comprobación pendiente.
- **Retomar la práctica**: ver el punto 3.

- **Orden de lo pendiente** (`core/engine/pending.ts`): evaluación inicial > comprobación > simulacro > repaso > corregir
  errores y práctica. `startReview` rechaza con cualquiera de las tres primeras; `startFixMistakes`, además, con un repaso a medias;
  una comprobación nueva no se abre con evaluación o simulacro a medias (una abierta sí se retoma). Un simulacro sin tiempo no
  bloquea: se califica. Sin nada que preguntar no se crea ni se exige comprobación y la cuenta de temas se conserva.
  Inicio sigue el mismo orden: su acción principal es terminar lo de mayor prioridad que esté a medias, y «Hoy toca» no ofrece
  Repaso ni «Corrige tus errores» mientras haya algo a medias.
- **«Muéstranos cómo lo hiciste»**: cada pregunta se muestra bajo los pasos anteriores de la solución ya resueltos
  (`VerificationStep.before`, plegables si son más de dos), nunca con el texto del paso preguntado ni de los siguientes.
  Por eso la pregunta va en el paso donde aparece el dato, no en uno posterior que ya lo trae escrito (`cierre22-fugas`).
- **Formas**: `'algebraic'` rechaza también variables en el denominador y fracciones dentro de otras que la modelo no tenga;
  `'factored'`, multiplicar y dividir por lo mismo. Las dos responden «casi» con lo que falta.
- **Restaurar no borra un fallo**: en un tema fallado después de la copia se conserva el registro actual (dudoso). Si hubo un
  reinicio en medio, el fallo se aplica a lo que trae la copia.

## 3. Retomar la práctica (`topicSession.ts`)

- La sesión se guarda en `state.practice` con cada cambio y se retoma con `startTopic(mismo tema)` durante 24 h; `view.resumed = true`
  en la primera vista. Se conserva lo que decide el dominio (racha y sus niveles, número de ejercicio, nivel base, fallos, variantes, pistas de sesión).
- El ejercicio abierto se cambia por otro **de la misma variante y nivel**: salir no sirve para buscar uno más fácil. Si ya se había
  usado una pista, el «casi» o se había visto la solución, eso se conserva (la solución vista = ejercicio cerrado y fallado).
- `finish()` (salir por decisión propia desde la pantalla) registra el resultado como hoy **y** deja la sesión retomable; al
  retomarla no se registra dos veces el mismo resultado (guarda qué parte ya se registró). Empezar otro tema la descarta.
- Un respaldo no lleva la práctica a medias.
- `view.ref` lleva la variante **pedida** (no la que resultó) para poder regenerar el ejercicio idéntico. `view.tally` cuenta la sesión.

## 4. Revisar lo contestado

- `PlacementSummary.questions` y `CheckSummary.questions` traen cada pregunta contestada con su ejercicio y resultado (se regeneran con
  la semilla guardada; la colocación guarda `seeds`). Si no hay semilla (evaluación vieja), se omite esa pregunta. No se guarda la
  respuesta escrita en colocación ni en comprobación (`answer: null`).
- Se muestran **solo al terminar**, con enunciado, resultado, respuesta correcta y solución paso a paso.

## 5. Examen (`exam.ts`, `mock.ts`, `snapshot.ts`, `plan.ts`)

- `setExam`: nombre recortado a 40 caracteres (vacío → «Mi examen»), día ≥ hoy y ≤ hoy + 365, unidades existentes con temas disponibles
  (si no queda ninguna, `EngineError('unavailable')`).
- `pending`: temas no aprendidos de las unidades más sus prerrequisitos no aprendidos, en orden topológico respetando el orden del currículo.
- `reviewDays` = 0 si faltan ≤ 1 día; si no, `min(3, max(1, floor(daysLeft / 5)))`. Días útiles = `max(1, daysLeft − reviewDays)`.
  `perDay = ceil(pending / díasÚtiles)`.
- Capacidad de la persona = temas por día de las últimas 4 semanas (`paceOf`), con mínimo 1 y suponiendo 1.5 si no hay historia.
  `on-track` si `perDay ≤ 1.2 × capacidad`; `tight` si ≤ 2.5 ×; si no, `late`. `ready` con `pending` vacío; `past` si `daysLeft < 0`
  (se muestra 3 días con el resultado y la opción de quitarlo; después `examView` da null).
- `readiness` = promedio sobre `topics` de (aprendido ? recuerdo estimado : 0). `recall` por unidad, igual pero solo con los aprendidos.
- **Recomendación**: mientras haya `pending` y no haya pasado el día, los temas de `pending` van primero (dentro de lo que ya decide
  2.1: atorados, repasos y comprobaciones mandan igual), con `reason.kind = 'exam'` y `why` del tipo «Entra en «Parcial 1» y faltan 6 días.»
- **Plan de hoy**: elemento `mock` si faltan ≤ 7 días, hay ≥ 5 temas del examen aprendidos y no hubo simulacro en los últimos 2 días.
- **Simulacro**: preguntas de temas aprendidos (o de todos con `includeNew`) de las unidades elegidas, repartidas entre unidades y sin
  repetir tema hasta agotarlos; niveles 2 y 3 (1 de cada 4 de nivel 3); variantes distintas. Mínimo 5 preguntas posibles.
  Se puede ir y volver entre preguntas y cambiar respuestas hasta terminar. El reloj usa la hora de confianza y corre aunque se cierre la app.
  **Salir de la app** (oculta, sin foco o pantalla dividida), con o sin reloj: todo lo ya contestado queda cerrado
  (`items[].locked`; opcional en lo guardado antes), conserva respuesta y números y ya no se cambia (`answer()` devuelve un mensaje,
  en cualquier copia de la sesión). Las preguntas vistas sin contestar salen con otros números. En la abierta, lo escrito completo
  y aún sin guardar se guarda antes (`useSaveBeforeHidden`) y se cierra; si ya tenía respuesta guardada se cierra esa (no el cambio
  a medio hacer); si no está completo, cambia de números. Dos avisos seguidos son una sola salida. La pantalla muestra lo cerrado
  de solo lectura y, si todo está cerrado, ofrece terminar. Multiventana: no acepta respuestas.
  Sin pistas, sin diagnóstico, sin decir si está bien hasta el final. Se guarda completo: se retoma tras cerrar la app.
- **Efectos**: cuenta como ejercicios del día y para estadísticas; lo fallado (no lo omitido) entra a «Corrige tus errores»; un tema aprendido que
  se falla queda dudoso (`suspect`). **Nunca** sube de estado un tema ni mueve su calendario de repaso.
- `mock.history` guarda los últimos 10 resultados y viaja en el respaldo; el simulacro a medias no.

## 6. Recordatorio (`src/platform/reminder.ts`, `@capacitor/local-notifications`)

- Dependencia nueva justificada: es el complemento oficial de Capacitor (misma familia que ya usamos), local, sin servidor ni cuenta.
- Apagado por omisión. Se programa un aviso por día para los siguientes 7 días a la hora elegida, con texto según los hechos
  (repasos que vencen, examen, racha); hoy no se avisa si ya se cumplió la meta. Tras 7 días sin abrir la app, silencio.
- Alarmas **inexactas** (se quita `SCHEDULE_EXACT_ALARM` del manifiesto). El toque abre la app en Inicio.
- Ajuste en `engine.setSetting('reminder', ReminderSettings)`. Se reprograma al cambiarlo y cada vez que la app se oculta.

## 7. Archivos (`src/platform/deviceFiles.ts`, plugin `DeviceFiles`)

- Guardar y abrir el respaldo como archivo con el selector del sistema (`ACTION_CREATE_DOCUMENT` / `ACTION_OPEN_DOCUMENT`), compartir
  texto (`ACTION_SEND`) y leer el portapapeles. Sin permisos nuevos. Las apps con APK anterior no lo tienen: la interfaz lo oculta.
- `nativeMin` **no sube**: la 2.2 web funciona en el APK de la 1.0 en adelante, con esas funciones apagadas.

## 8. Otros

- **Hoja de borrador** en ejercicios: dibujo a mano con el dedo, por ejercicio, se borra al cambiar de ejercicio. No se guarda en disco.
- **Reportar un ejercicio**: guarda en el ajuste `reports` (máx. 50) `{ at, ref: ProblemRef, version, note, answer }`; en Ajustes se
  comparten o copian como texto. No se envía nada solo.
- **ErrorBoundary** global y por pantalla, con «Volver a Inicio», «Reintentar» y «Copiar detalle»; el error se anota en la bitácora.
- `catchUpDays`: días para ponerse al corriente con los repasos vencidos; se muestra en Repaso cuando es ≥ 1.
