# Motor de aprendizaje: guía para la interfaz

TypeScript puro (`src/core/engine`, fachada `@/core/engine`). Sin React ni DOM. Todo lo externo se inyecta.

```ts
import { createEngine } from '@/core/engine';
const engine = await createEngine({ storage, content, check, createRng, now, uptime, entropy });
```

- `storage`: `{ get, set, remove }` asíncrono (Preferences de Capacitor o localStorage). `get` y `set` **propagan** el error:
  si una lectura falla al abrir, `createEngine` rechaza sin crear sal ni escribir.
- `clockSkew?()` / `resync?()` (opcionales, del reloj de confianza): ver «Dominio 2.2».
- `content.loadTopic(id)`: devuelve el `TopicContent` (el motor lo guarda en caché). `content.hasTopic?(id)` (opcional, síncrono):
  si falta, todos los temas existen. Ver «Temas sin contenido».
- `check(spec, answer)` viene de `core/math`; `createRng(seed)` de `core/gen`.
- `now()` reloj de pared, `uptime()` reloj monótono, `entropy()` en [0,1).

El estado se firma (HMAC-SHA-256), se guarda tras cada cambio (cola, sin solapar) y se conservan dos
generaciones. `await engine.flush()` espera las escrituras (útil al pasar a segundo plano).

## 1. Estado observable (React)

```tsx
const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
```
`getSnapshot()` devuelve el mismo objeto hasta que algo cambia. Llama a `engine.tick()` al reanudar la app
(vencen repasos o cambia el día sin que haya habido una acción).

Campos de `EngineSnapshot`: `needsPledge | needsStyleTest | needsGoal | needsPlacement` (fases, en ese orden),
`goal`, `placement`, `courses` (por curso y unidad: `counts` por estado + `pct`), `goalProgress`,
`status[topicId]`, `recommended` (en curso → por reaprender → listos, mejor primero), `next`, `dueReviews`,
`knowledgeCheck { due, mandatory, reason, learnedSince, daysSince, inProgress }`, `profile`, `stats`,
`integrity { trust, level, clockAnomaly }`, `formulary` (ids aprendidos), `pledgeAccepted`.

Estados de tema: `locked | ready | learning | learned | mastered | review`. Invariante: solo `ready` o
`learning` si todos los prerrequisitos directos están `learned`/`mastered`.

## 2. Arranque

```ts
engine.acceptPledge();                       // compromiso de honestidad
engine.setStyleResult(scoreStyleTest(ans));  // también sirve para repetir el cuestionario (reinicia el perfil)
engine.setGoal(['precalculo', 'diferencial']); // meta: esos cursos + TODOS sus prerrequisitos transitivos
engine.skipPlacement();                      // «empezar desde cero»
```

### Evaluación inicial (≈25–30 preguntas, sin retroalimentación)
```ts
const q = await engine.startPlacement();     // reanudable: tras reiniciar regenera la misma pregunta
for (let v = q.getView(); !v.done; v = q.getView()) {
  if (v.suspended) break;                    // 3 anulaciones: reintentar después de v.resumeAfter → await q.resume()
  const r = await q.answer(studentAnswer, { elapsedMs });  // r.invalid → pedir que corrija la entrada
  // o: await q.skip()  («No lo sé todavía»)
}
// v.summary → { asked, mastered, scope, p }
```
`answer()` nunca dice si fue correcta. La barra de progreso es `answered / total` (total = máximo, termina antes si ya no hay
incertidumbre útil).

## 2.1 Adaptación

La especificación está en `docs/ADAPTACION.md`. Lo que la interfaz usa:
- `snap.adapt { pace, memory, areas, habits, notices, unseen }`, `snap.nextReason`, `snap.goalHint`, minutos de `snap.plan`
  ajustados al ritmo propio.
- `engine.seeAdaptation(id)`, `undoAdaptation(id)` (restaura y fija), `rateTopic(id, feel)`, `answerGoalHint(accept)`.
- `planLesson`: `area`, `areaBased`, `refresh`, `watchFor`; el bloque `explore` viene abierto. Reporta `steps` en `reportLessonUsage`.
- Práctica: con `res.guidedNext`, `next()` abre `view.phase === 'guided'` (paso a paso, no cuenta; `finishGuided()` o `next()`
  siguen). `view.canGuide` + `startGuided()` lo piden tras un fallo. `res.slip` marca un descuido.

Módulos: `areas`, `predict` (éxito esperado), `profile` (formato, orden, ritmo), `pace`, `memory`, `habits`, `notices`.

## 3. Un tema: lección y práctica

```ts
const plan = engine.planLesson(topicId);
```
`plan.stages` es la secuencia personalizada: `intro`, `why`, `formulas`, `block{modality, open, explore?}`,
`example{mode: 'read'|'guided'|'narrated', index?}`, `mistakes`, `practice`.
- Modalidad principal primero y abierta; la secundaria plegada; `plan.alternatives` = «verlo de otra forma».
- `approach`: theory-first / practice-first (`plan.theoryOnTap`: teoría a un toque) / balanced
  (`plan.afterFirstFailure`: añade el bloque secundario tras el primer fallo).
- `plan.reveal`: `'steps'` (revelar por pasos) u `'overview'` (panorama primero).
- `plan.explore`: ≈ 1 de cada 3 temas al principio (luego ≈ 1 de cada 8) sugiere un bloque poco probado; `plan.shortPath` en temas `review`.

Mientras el estudiante estudia, reporta (alimenta el perfil):
```ts
engine.reportLessonUsage(topicId, { blocks: { visual: 95_000, reading: 20_000 } }); // ms por bloque; antes de session.finish()
engine.rateBlock(topicId, 'visual', true);   // «me sirvió» / «no me sirvió»
```

Práctica:
```ts
const s = await engine.startTopic(topicId, { challenge: false });  // lanza EngineError('locked' | 'check-required')
let view = s.getView();                       // view.problem, view.level, view.phase, view.streak/target…
const res = s.submit(answer, { elapsedMs });  // SubmitResult
```
`res.outcome`:
- `correct`: `res.credited` (cuenta para el dominio), `res.learned`, `res.fastTrack`; si `res.verificationRequired`
  el acierto está en espera → pedir la verificación (abajo).
- `almost`: reintento sobre el MISMO ejercicio (el segundo «casi» cuenta como incorrecto).
- `invalid`: no cuenta; que corrija la entrada.
- `incorrect`: `res.solution` (pasos); `res.suggestion` = `{kind:'reread'}` o `{kind:'prereq', topicId}` tras 3 fallos.
- `voided`: el ejercicio se anuló (salió de la app / multiventana); `getView().problem` ya es otro.

Otros métodos: `s.hint()` (quita el crédito de ese ejercicio, no reinicia la racha), `s.showSolution()` (cuenta como
fallo), `s.next()` (ejercicio nuevo; semilla fresca), `s.setChallenge(true)` (nivel 3, sus fallos no penalizan),
`s.finish()` al salir (registra el resultado para adaptar el perfil y deja la sesión retomable).

Dominio: 3 aciertos con crédito seguidos (los dos últimos en nivel ≥ 2); vía rápida con 2; en `review` bastan 2.
Primer repaso: 3 días si salió con soltura, 1 si costó (por la memoria personal).

### Verificación de proceso (cuando `view.phase === 'verifying'`)
```ts
const v = s.getView().verification!;          // v.statement, v.steps[v.current].prompt / .answer (para pintar el campo)
const r = s.submitVerificationStep(answer);   // { outcome, done, passed?, learned? }
```
Presentarla como «Muéstranos cómo lo hiciste», sin acusar.

## 4. Repaso y comprobación de conocimiento

```ts
engine.getDueReviews();                       // ids vencidos (también en snap.dueReviews)
const r = await engine.startReview();         // ≤ 10 temas, nivel 2; con retroalimentación
r.submit(answer, { elapsedMs }); r.showSolution(); r.next(); r.getView().summary;
```
```ts
if (snap.knowledgeCheck.mandatory) { const c = await engine.startKnowledgeCheck(); /* misma API que la colocación */ }
```
La comprobación (12–15 preguntas) es OBLIGATORIA a los 12 temas nuevos o a los 7 días con ≥ 5 (umbrales menores si la
confianza es baja): mientras `mandatory`, `startTopic` de temas nuevos lanza `EngineError('check-required')`.
`c.getView().summary` → `{ confirmed, toReview, discovered, byTopic }`. Reanudable.

## 5. Integridad (la interfaz solo informa)

```ts
engine.reportFocusLost();        // desde el ciclo de vida de la app (pausa/blur) mientras hay un ejercicio en pantalla
engine.reportMultiWindow(true);  // modo multiventana activo
```
Anula el ejercicio en curso (no cuenta) y genera otro; en evaluaciones lo sustituye por otro del mismo tema y a la
tercera anulación suspende la sesión (`view.suspended`, `view.resumeAfter`, `await q.resume()`).
Mensajes sugeridos: «Saliste de la app: ese ejercicio se anuló». Nunca mostrar `trust` como acusación.
Con `snap.integrity.clockAnomaly` el reloj del dispositivo retrocedió: no se otorga crédito de repaso.

## 6. Perfil y datos del estudiante

```ts
snap.profile    // declared, effective, approach, pacing, primary, secondary, locked, explanations[] (por qué cada modalidad)
engine.setPreference({ modality: 'auditory', approach: 'theory-first' }); // fija y bloquea la adaptación
engine.releasePreference('modality' | 'approach' | 'pacing');
engine.getNote(id) / setNote(id, text);   engine.getSetting(k) / setSetting(k, v);
engine.getTopic(id);   // TopicInfo: status, p, streak, attempts, due, stability…
engine.getLog();       // bitácora (≈ 500 últimos eventos)
engine.resetProgress();// borra avance y meta; conserva compromiso, estilo, apuntes y ajustes
```

## 7. Temas sin contenido («Próximamente»)
- `hasTopic(id) === false` (o `loadTopic` que rechaza en ejecución) ⇒ tema NO disponible: `snap.available[id] === false`,
  `getTopic(id).available === false`, `status` = `'locked'`. Mostrar «Próximamente».
- Nunca se pregunta (colocación, comprobación, repaso) y `startTopic` lanza `EngineError('unavailable')`.
- Es transparente: no bloquea a sus dependientes (se usan los prerrequisitos disponibles más cercanos), no cuenta en `total` ni
  `pct` (los conteos traen `unavailable`) y nunca sale en `recommended`.
- Si una pregunta de evaluación no carga, se sustituye por otra; si falla `startTopic`, el tema pasa a no disponible.
- `engine.tick()` vuelve a consultar `hasTopic` (útil si el contenido se descarga después).
- `snap.continueLearning`: `[{ id, lastActivity }]` de temas en curso, el más reciente primero (máx. 5), para «Continuar».
- `snap.status` y `snap.available` cubren los 371 temas (lectura gratuita).

## 8. Limitaciones conocidas
- Los días se miden en hora local del dispositivo.
- `check` debe ser síncrono y puro; `loadTopic` puede ser lento solo la primera vez por tema.

## Dominio 2.0: cambios del motor

### Evaluación inicial (371 temas)
- Modelo con sesgo global `theta`, desfases por unidad (`unitOff`) y consistencia monótona (`enforceMonotone`: el piso es el máximo de los descendientes dominados y el techo el mínimo de los ancestros fallados).
- Presupuesto de preguntas según el alcance: `questionBudget(scope) = round(clamp(22 + scope/30, 22, 35))` (188 temas: 28; 371 temas: 34). `EngineSnapshot.placement.max` y `QuizView.total` lo reflejan.
- Simulación (54 corridas: 6 perfiles × 3 metas × 3 semillas; fallo 8 %, azar 10 %):

| | Antes | Después |
| --- | --- | --- |
| Error de clasificación (% del alcance) | 7.86 | 5.16 |
| Sin el perfil aleatorio «irregular» | 5.07 | 2.38 |
| Preguntas (promedio / máximo) | 20.9 / 30 | 22.1 / 34 |
| Cómputo máximo por pregunta | 11.9 ms | 12–16 ms |

  El estudiante de estructura aleatoria sigue siendo difícil (12–27 % de error): límite conocido. Harness: `tests/core/engine/sim.ts` (`SIM_OUT=ruta`).
- Simulación de 60 días (`study.sim.test.ts`): sin estancamientos; repasos del día ≤ 20.

### Repaso
- Tope diario `REVIEW_DAILY_CAP = 20`, ordenados por riesgo de olvido y número de dependientes; `dueTotal` cuenta todos los vencidos y `dueReviews` solo los de hoy.
- Repaso implícito: acertar un tema da crédito parcial a sus prerrequisitos (distancia 1: 0.5; distancia 2: 0.25 de su estabilidad). El resumen trae `implicit`.

### Práctica y errores
- `EngineDeps.checkProblem?(problem, answer)` (opcional, cae a `check`). Su `message` llega a `SubmitResult.message` en práctica y repaso, nunca en evaluaciones. `EngineProvider` lo conecta con `@/core/math`.
- Variantes: la práctica insiste (máx. 2 veces) en la variante fallada y exige `min(variantes, 3)` variantes distintas acertadas limpias para marcar «aprendido» (se desactiva si el contenido ignora `opts.variant`).
- Errores por corregir: `snapshot.mistakes`, tope 30, caducan a 30 días; `engine.startFixMistakes()` abre una sesión de hasta 6 ejercicios nuevos de la variante fallada; un error sale de la lista tras 2 aciertos seguidos. La sesión no mueve el calendario de repaso.

### Inicio, perfil, ajustes
- Meta diaria: `engine.setDailyGoal({kind:'minutes'|'exercises', n})` (5/10/20 min o ejercicios); `snapshot.daily` y `snapshot.plan` (plan de hoy). Racha con un día de gracia por ventana de 7 días (`stats.graceDay`).
- `snapshot.pace` (ritmo real y ETA), `stats.weeks`, `stats.strongUnits/weakUnits`.
- `snapshot.reviewInProgress`: hay un repaso empezado sin terminar.

### Respaldo
- `engine.exportBackup()`, `previewBackup(code)`, `importBackup(code)`. Formato `DOMINIO1.<z|p>.<base64url>.<HMAC 32 hex>`; `z` = deflate-raw (CompressionStream), `p` = sin comprimir. Solo guarda lo que difiere de los valores por defecto. `decodeBackup` nunca lanza: devuelve `{ok:false, reason}` (`format`, `signature`, `version`, `corrupt`, `unsupported`).

### Estado
- `SCHEMA_VERSION = 2` con migración desde la 1.0 (`MIGRATIONS[1]`); probada en `persistence.test.ts`.

### Accesibilidad
- `src/ui/a11y.ts`: tamaño de letra normal/grande/muy grande (`zoom` 1/1.15/1.3, escala también fórmulas y controles), reducir movimiento y contraste alto. Se guardan con `setSetting('a11y')` y se reflejan en `localStorage` para aplicarse al arrancar sin parpadeo.

## Dominio 2.2: seguridad del avance, antitrampas y retomar

### Guardado, respaldo y reloj (`snap.safety`)
- `storageFailing`: la última escritura falló. Se reintenta a 1 s, 5 s, 30 s y con cada cambio. `flush()` no rechaza.
- `lastBackupAt`, `backupDue` (≥ 5 temas aprendidos practicando y 30 días sin `exportBackup()`).
- `undo { kind: 'import' | 'reset', at, learned }`: copia previa (clave `dominio.undo`), 7 días. `await undoReplace()` la restaura una vez.
  `importBackup` no restaura si no puede guardar esa copia. Reiniciar o restaurar sin avance no la pisa.
  La copia de un reinicio con más temas que la nueva tampoco se pierde: vuelve a ofrecerse en `undo` al deshacer la nueva.
  Si después del reinicio se restauró un respaldo, deshacer el reinicio conserva los resultados posteriores.
- `clockAheadDays` > 0: ofrecer `await fixClock()`. Recorre todas las fechas (menos el día del examen), resta 5 de confianza y, con
  ≥ 5 temas aprendidos, deja una comprobación obligatoria. `resetProgress()` también corrige el reloj.
- El respaldo lleva `exam` y `mock.history`; no lleva práctica, simulacro a medias, `lastBackupAt` ni la cuenta del dispositivo.
  `a11y` y `reminder` del aparato se conservan si el código no los trae.
- Restaurar en la misma instalación (`installedAt`) con resultados posteriores al código: conserva los errores por corregir, los temas
  fallados quedan `suspect` (o siguen en `review`) y la comprobación queda obligatoria. La evaluación inicial no se repite y lo que esté
  a medias sigue a medias. Los resultados se cuentan en `state.ledger` (no depende del reloj); `ledger.review` recuerda, aun
  tras reiniciar, qué temas siguen pendientes de reaprender.
- Restaurar o reiniciar deja sin efecto las sesiones abiertas (`core.epoch`): sus métodos ya no escriben.

### Evaluaciones y repaso
- Un «casi» de forma no cuenta: la primera vez `answer()` devuelve `invalid` con «Revisa que tu respuesta esté terminada como lo pide el
  ejercicio.» y la segunda es fallo. Solo valen `missing-c` y `rounding` (`gradeSilently` en `integrity.ts`). Igual en la verificación.
- Las anulaciones se cuentan por sesión; cambiar de meta no quita la pausa de la evaluación. El ejercicio que sustituye a uno
  anulado tiene su propio reintento de «casi».
- `engine.reportAppHidden()` (siempre que la app se oculta; lo hace `EngineProvider`): la pregunta pendiente sale con otros números al
  reabrir. No cuenta como anulación.
- Repaso: al reabrir se sigue en el primer ejercicio sin calificar; el «casi» gastado y la cuenta del resumen se conservan.
  `summary.uncredited` son aciertos que no sumaron.
- `summary.questions` (colocación y comprobación): `{ topicId, problem, result, answer: null }`, solo al terminar.

### Retomar la práctica
`startTopic(mismo tema)` dentro de 24 h sigue donde iba (`view.resumed` en la primera vista): racha, número, nivel, fallos, pista, «casi»
y verificación pendiente. El ejercicio abierto se cambia por otro de la misma variante y nivel; uno ya calificado queda cerrado.
Se descarta al aprender el tema, al empezar otro o si el estado del tema cambió. `view.ref.variant` es la variante pedida;
`view.tally` es `{ done, firstTry, minutes }`; `view.target` se fija al abrir.

