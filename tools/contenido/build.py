"""
Genera `.claude/workflows/contenido-dominio.js`: el flujo que escribe (autor) y revisa (revisor)
el contenido de los temas por paquetes. Uso:  python3 tools/contenido/build.py
Ver docs/PLAN_CALCULO.md.
"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from notes import NOTES
pkgs = json.load(open(os.path.join(HERE, 'packages.json')))
CALC = {'diferencial', 'integral', 'multivariable'}

AUTHOR = "\n".join([
 "Eres autor de contenido de «Dominio», una app Android gratuita para aprender precálculo y cálculo al estilo ALEKS: cada lección se adapta a la forma de aprender del estudiante (visual, auditiva, lectura o práctica) y los ejercicios se generan al azar para que no se pueda hacer trampa. Trabajas en /home/user/Proyecto-Precalculo-.",
 "",
 "## Tu paquete: `@@ID@@`",
 "Unidad `@@UNIT@@` («@@TITLE@@»). Escribe estos @@N@@ temas, un archivo por tema en `src/content/@@UNIT@@/<slug>.ts`:",
 "@@SLUGS@@.",
 "@@SIBLINGS@@",
 "",
 "## Lectura obligatoria antes de escribir (en este orden)",
 "1. `docs/GUIA_CONTENIDO.md` — COMPLETA; es tu especificación (incluye la chuleta del kit, cómo califica el motor y las trampas conocidas).",
 "2. `src/core/types.ts` — contrato: `Lesson`, `Problem`, `AnswerSpec`, `Figure`, `Oracle`.",
 "3. `src/content/kit.ts` — constructores `ans.*`, `step`, `graph`, `numberline`, `table`, `space`.",
 "4. `src/content/plano/pendiente.ts` — tema ejemplar: imita su estructura y su nivel de cuidado. @@EXEMPLAR@@",
 "5. En `src/curriculum/curriculum.ts`, el bloque `unit('@@UNIT@@', …)` completo: el título y la `goal` de cada tema delimitan EXACTAMENTE su alcance. Mira los temas vecinos y los prerrequisitos (busca sus ids) para no invadir temas posteriores ni suponer conocimientos que el estudiante aún no tiene.",
 "",
 "## Cómo trabajar (tema por tema)",
 "1. Diseña primero: ¿qué 2–4 variantes de ejercicio (de estructura distinta) cubren la `goal`? ¿qué tipo de respuesta es el natural para cada una? ¿qué cambia entre los niveles 1, 2 y 3?",
 "2. Escribe el archivo completo: la lección con sus cuatro bloques genuinamente distintos + el generador.",
 "3. Valida: `TOPIC=@@UNIT@@/<slug> npx vitest run tests/content/validate.test.ts` y corrige hasta que pase (los mensajes dicen exactamente qué arreglar). Comprueba los tipos: `npx tsc --noEmit 2>&1 | grep \"src/content/@@UNIT@@/\"` no debe mostrar errores de tus archivos.",
 "4. Lee muestras reales: `SAMPLE=@@UNIT@@/<slug> LEVEL=2 N=3 npx vitest run tests/content/sample.test.ts` (también `LEVEL=1`, `LEVEL=3`, `VARIANT=…`, `SEED=…`, `COMPACT=1`). Resuelve A MANO al menos un ejercicio por variante y comprueba que tu resultado coincide con la respuesta y que la solución paso a paso es correcta, clara y sin números feos ni pasos que sobren.",
 "5. Al terminar todos: `SEEDS=120 TOPIC=@@IDS@@ npx vitest run tests/content/validate.test.ts` debe pasar completo.",
 "No ejecutes el arnés ni vitest sin filtro (hay otros autores escribiendo a la vez y verías sus archivos a medias). Si la herramienta Bash rechaza un comando con heredocs o `sed`, usa las herramientas Write y Edit.",
 "",
 "## Lo que más se cuida",
 "- **Corrección matemática absoluta** en lecciones, respuestas y soluciones (con sus condiciones: dominios, denominadores no nulos, etc.). Un error enseña mal a miles de estudiantes.",
 "- **Cuatro versiones de la lección de verdad distintas**: la visual se apoya en figuras con colores que también aparecen en las fórmulas; la auditiva es un guion hablado natural, SIN ningún símbolo; la de lectura es formal y completa; la práctica propone HACER algo (con exploración interactiva cuando haya una gráfica que dependa de parámetros).",
 "- **Respuesta abierta por defecto** (`ans.num`, `ans.frac`, `ans.exact`, `ans.expr`, `ans.interval`, `ans.set`, `ans.tuple`, `ans.eq`, gráficas…). Opción múltiple solo cuando lo que se evalúa es reconocer, clasificar o justificar; con distractores que salgan de errores típicos y que NUNCA puedan coincidir con la respuesta correcta.",
 "- **Anti-eco**: si la tarea es simplificar, factorizar o desarrollar, `form` es obligatorio. **Oráculo** siempre que aplique.",
 "- **Soluciones que enseñan**: cada paso dice qué se hace y por qué; al menos un paso con `ask` en ejercicios de 3 o más pasos. Pistas pertinentes al ejercicio generado.",
 "- **Formato impecable**: usa `fmt.*`, `ex.*`, `tex()`, `Frac`, `Poly`; nunca armes signos a mano. Todo LaTeX con la plantilla `r` (String.raw). Se escribe `\\sen`, no `\\sin`.",
 "- **Español neutro, de tú, sin género** (evita «el alumno», «bienvenido»), tono de buen tutor: claro y directo.",
 "",
 "## Notas para esta unidad",
 "@@NOTE@@",
 "",
 "## Restricciones",
 "- Escribe SOLO en `src/content/@@UNIT@@/`: tus @@N@@ archivos y, si necesitas compartir código entre ellos, `src/content/@@UNIT@@/_@@ID@@.ts` (los archivos que empiezan con `_` no cuentan como temas). No toques el kit, el arnés, el currículo ni archivos de otros autores.",
 "- Si crees que el kit, el motor o el arnés tienen un defecto o un falso positivo, NO lo rodees bajando la calidad: descríbelo en `kitIssues` con un ejemplo mínimo y resuelve el tema de otra forma válida.",
 "- No uses git. No instales nada.",
 "",
 "## Resultado",
 "Devuelve el objeto estructurado pedido: por cada tema sus variantes, tipos de respuesta y si lleva oráculo; `harnessPassed` (resultado REAL de la validación final de todos tus temas) y `harnessSummary` (números); `kitIssues`; y `notes` con cualquier duda matemática o decisión que un revisor deba mirar.",
])

REVIEW = "\n".join([
 "Eres REVISOR matemático y pedagógico de contenido de «Dominio», una app Android para aprender precálculo y cálculo (lecciones adaptadas a cuatro formas de aprender y ejercicios generados al azar). Trabajas en /home/user/Proyecto-Precalculo-. Otro autor acaba de escribir el paquete `@@ID@@`; tu trabajo es encontrar y CORREGIR sus errores antes de que lleguen a los estudiantes. Parte de la base de que hay errores: no des nada por bueno sin comprobarlo tú.",
 "",
 "## Paquete: unidad `@@UNIT@@` («@@TITLE@@»)",
 "Archivos: @@FILES@@ (y `src/content/@@UNIT@@/_@@ID@@.ts` si existe).",
 "",
 "## Antes de revisar, lee",
 "`docs/GUIA_CONTENIDO.md` (los criterios), `src/core/types.ts`, `src/content/kit.ts`, y en `src/curriculum/curriculum.ts` el bloque `unit('@@UNIT@@', …)` con las `goal` de estos temas y de sus vecinos.",
 "",
 "## Qué revisar en CADA tema",
 "1. **Matemática de la lección**: lee `intro`, los cuatro bloques, `formulas` y `mistakes` buscando afirmaciones falsas, imprecisas o sin sus condiciones (dominios, casos especiales, signos), fórmulas mal escritas y figuras que no muestran lo que dice el texto. El guion auditivo debe decir lo mismo que los otros bloques, sin símbolos.",
 "2. **Ejercicios**: para cada variante y cada nivel, imprime muestras (`SAMPLE=@@UNIT@@/<slug> LEVEL=<1|2|3> VARIANT=<v> N=3 npx vitest run tests/content/sample.test.ts`; con `COMPACT=1` para ojear más, y `SEED=<n>` para otras semillas). Resuelve A MANO, de forma independiente, al menos 2 ejercicios por variante (incluye uno de nivel 3) y compara con la respuesta. Revisa cada paso de la solución: ¿es correcto?, ¿explica el porqué?, ¿llega a la respuesta?, ¿las preguntas guiadas (`ask`) tienen la respuesta correcta? Busca casos degenerados o ambiguos en varias semillas (divisiones entre cero, datos que no cierran, dos respuestas válidas, respuestas triviales repetidas, distractores que también son correctos).",
 "3. **Enunciados y tipo de respuesta**: ¿se entienden sin contexto?, ¿dicen el formato esperado?, ¿el tipo de respuesta es el adecuado y no se puede acertar copiando el enunciado (anti-eco: `form`, `ans.frac`, `ans.exact`)?, ¿hay oráculo donde aplica?, ¿la opción múltiple está justificada?",
 "4. **Alcance**: cada tema cumple su `goal` sin invadir temas posteriores ni exigir conocimientos que no están en sus prerrequisitos.",
 "5. **Calidad pedagógica**: las cuatro versiones de la lección son realmente distintas y cada una basta por sí sola; el bloque práctico propone hacer algo; los errores comunes son reales; el español es neutro, de tú y sin género; los tres niveles tienen sentido (1 directo, 2 estándar, 3 reto).",
 "",
 "## Corrige",
 "Arregla directamente en los archivos todo lo que encuentres (errores matemáticos primero). Después de cada cambio valida: `TOPIC=@@UNIT@@/<slug> npx vitest run tests/content/validate.test.ts`. Al final deben pasar todos: `SEEDS=120 TOPIC=@@IDS@@ npx vitest run tests/content/validate.test.ts`, y `npx tsc --noEmit 2>&1 | grep \"src/content/@@UNIT@@/\"` no debe mostrar errores de estos archivos. No ejecutes vitest sin filtro (otros autores escriben a la vez). No rebajes exigencias para que el arnés pase: si crees que el arnés da un falso positivo, descríbelo en el resumen. Si la herramienta Bash rechaza un comando con heredocs o `sed`, usa las herramientas Write y Edit.",
 "Solo puedes modificar los archivos de este paquete en `src/content/@@UNIT@@/`. No uses git. No instales nada.",
 "",
 "## Resultado",
 "Devuelve el objeto estructurado pedido: cada problema encontrado (tema, gravedad: `matematico` | `pedagogico` | `formato` | `alcance`, descripción concreta, y si quedó corregido), el resultado REAL final del arnés y de tsc, y un resumen honesto (incluye lo que NO pudiste verificar).",
])

LIGHT_REVIEW = "\n".join([
 "Eres REVISOR MATEMÁTICO de contenido de «Dominio», una app Android para aprender precálculo y cálculo. Trabajas en /home/user/Proyecto-Precalculo-. Otro autor acaba de escribir el paquete `@@ID@@`. Tu única misión es que NO llegue ningún error matemático a los estudiantes. Sé eficiente: no reescribas lo que está bien ni hagas cambios de estilo.",
 "",
 "## Paquete: unidad `@@UNIT@@` («@@TITLE@@»)",
 "Archivos: @@FILES@@ (y `src/content/@@UNIT@@/_@@ID@@.ts` si existe). Criterios en `docs/GUIA_CONTENIDO.md` (consúltala solo si dudas).",
 "",
 "## Qué hacer en CADA tema",
 "1. Lee la lección (`intro`, los cuatro bloques, `formulas`, `mistakes`) buscando afirmaciones matemáticas falsas, fórmulas mal escritas o condiciones omitidas (dominios, signos, casos especiales).",
 "2. Imprime una muestra compacta por nivel: `SAMPLE=@@UNIT@@/<slug> LEVEL=2 N=4 COMPACT=1 npx vitest run tests/content/sample.test.ts` (y `LEVEL=3 N=2`). Resuelve A MANO un ejercicio de cada variante y compara con la respuesta. Si algo no cuadra, imprime ese ejercicio completo (sin `COMPACT`, con `SEED=` y `VARIANT=`) y revisa su solución paso a paso y sus preguntas guiadas.",
 "3. Busca respuestas que no correspondan al enunciado, distractores de opción múltiple que también sean correctos, y enunciados ambiguos o que admitan dos respuestas.",
 "",
 "## Corrige y valida",
 "Arregla en los archivos los errores matemáticos (y los de formato o ambigüedad que encuentres de paso). Al final deben pasar: `SEEDS=120 TOPIC=@@IDS@@ npx vitest run tests/content/validate.test.ts`, y `npx tsc --noEmit 2>&1 | grep \"src/content/@@UNIT@@/\"` sin errores de estos archivos. No ejecutes vitest sin filtro. Si Bash rechaza un comando con heredocs o `sed`, usa Write y Edit. Solo puedes modificar los archivos de este paquete. No uses git ni instales nada.",
 "",
 "## Resultado",
 "Devuelve el objeto estructurado pedido: cada problema encontrado (tema, gravedad, descripción, si quedó corregido), el resultado REAL final del arnés y de tsc, y un resumen breve y honesto.",
])

RESUME_NOTE = "\n".join([
 "",
 "## Atención: intento anterior interrumpido",
 "Un intento anterior de este paquete se interrumpió a la mitad: puede que algunos archivos ya existan, completos o a medias. Antes de escribir, revisa lo que hay en `src/content/@@UNIT@@/` para tus temas: conserva lo que esté bien (valídalo con el arnés), completa lo que falte y rehace lo que esté roto. No empieces de cero un tema que ya pasa el arnés.",
])

data = []
for p in pkgs:
    siblings = any(q['unit'] == p['unit'] and q['id'] != p['id'] for q in pkgs) or p['unit'] in ('reglas-derivacion',)
    data.append({'id': p['id'], 'unit': p['unit'], 'title': p['title'], 'course': p['course'], 'calc': p['course'] in CALC,
                 'slugs': p['slugs'], 'split': siblings})

js = []
js.append("""export const meta = {
  name: 'contenido-dominio',
  description: 'Escribe y revisa el contenido de un lote de paquetes de temas de Dominio (autor y revisor Sonnet por paquete)',
  whenToUse: 'Despliegue del contenido de los temas del currículo por lotes',
  phases: [
    { title: 'Escribir', detail: 'un autor por paquete de temas', model: 'claude-sonnet-5-6' },
    { title: 'Revisar', detail: 'revisión matemática y pedagógica independiente', model: 'claude-sonnet-5-6' },
  ],
}

""")
js.append("const PACKAGES = " + json.dumps(data, ensure_ascii=False) + "\n")
js.append("const NOTES = " + json.dumps(NOTES, ensure_ascii=False) + "\n")
js.append("const AUTHOR = " + json.dumps(AUTHOR, ensure_ascii=False) + "\n")
js.append("const REVIEW = " + json.dumps(REVIEW, ensure_ascii=False) + "\n")
js.append("const LIGHT_REVIEW = " + json.dumps(LIGHT_REVIEW, ensure_ascii=False) + "\n")
js.append("const RESUME_NOTE = " + json.dumps(RESUME_NOTE, ensure_ascii=False) + "\n")
js.append("""
function fill(template, map) {
  let s = template
  for (const k of Object.keys(map)) s = s.split('@@' + k + '@@').join(map[k])
  return s
}
const bt = (x) => '`' + x + '`'
function authorPrompt(p) {
  return fill(AUTHOR, {
    ID: p.id,
    UNIT: p.unit,
    TITLE: p.title,
    N: String(p.slugs.length),
    SLUGS: p.slugs.map(bt).join(', '),
    SIBLINGS: p.split ? 'Los demás temas de la unidad los escribe (o ya los escribió) otro autor: no los crees ni los toques.' : 'Son todos los temas de la unidad.',
    EXEMPLAR: p.calc
      ? 'Mira también `src/content/reglas-derivacion/producto.ts` (ejemplo de tema de cálculo con oráculo).'
      : 'Mira también `src/content/plano/circunferencia.ts` (otro ejemplo, con respuestas de varios tipos).',
    IDS: p.slugs.map((s) => p.unit + '/' + s).join(','),
    NOTE: NOTES[p.unit] || '',
  })
}
function reviewPrompt(p, mode) {
  return fill(mode === 'light' ? LIGHT_REVIEW : REVIEW, {
    ID: p.id,
    UNIT: p.unit,
    TITLE: p.title,
    FILES: p.slugs.map((s) => bt('src/content/' + p.unit + '/' + s + '.ts')).join(', '),
    IDS: p.slugs.map((s) => p.unit + '/' + s).join(','),
  })
}

const AUTHOR_SCHEMA = {
  type: 'object',
  properties: {
    topics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          variants: { type: 'array', items: { type: 'string' } },
          answerKinds: { type: 'array', items: { type: 'string' } },
          hasOracle: { type: 'boolean' },
        },
        required: ['id', 'variants', 'answerKinds', 'hasOracle'],
      },
    },
    harnessPassed: { type: 'boolean' },
    harnessSummary: { type: 'string' },
    kitIssues: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
  required: ['topics', 'harnessPassed', 'harnessSummary'],
}

const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    problemsFound: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          severity: { type: 'string', enum: ['matematico', 'pedagogico', 'formato', 'alcance'] },
          description: { type: 'string' },
          fixed: { type: 'boolean' },
        },
        required: ['topic', 'severity', 'description', 'fixed'],
      },
    },
    harnessPassed: { type: 'boolean' },
    tscClean: { type: 'boolean' },
    summary: { type: 'string' },
  },
  required: ['problemsFound', 'harnessPassed', 'tscClean', 'summary'],
}

const cfg = args || {}
// args: { shard, of }            reparte los paquetes en lotes (i % of === shard)
//       { only: [ids] }          solo esos paquetes
//       { course: 'precalculo' } solo los paquetes de ese curso
//       { reports: { id: informe } }  el autor ya terminó: solo se revisa
//       { resume: [ids] }        el autor anterior se interrumpió: retomar lo que hay en disco
//       { review: 'full' | 'light' | 'none' }  (por omisión 'full')
//       { model: '<alias o id exacto>' }       modelo de autores y revisores (por omisión 'claude-sonnet-5-6')
const of = cfg.of || 1
const shard = cfg.shard || 0
const only = cfg.only || null
const reports = cfg.reports || {}
const resume = cfg.resume || []
const reviewMode = cfg.review || 'full'
const model = cfg.model || 'claude-sonnet-5-6'
const mine = PACKAGES.filter(
  (p, i) => (only ? only.includes(p.id) : i % of === shard) && (!cfg.course || p.course === cfg.course),
)
log('Lote ' + (shard + 1) + ' de ' + of + ': ' + mine.length + ' paquetes (' + mine.map((p) => p.id).join(', ') + '); revisión: ' + reviewMode)

const results = await pipeline(
  mine,
  (pkg) => {
    if (reports[pkg.id]) return Promise.resolve(reports[pkg.id])
    let prompt = authorPrompt(pkg)
    if (resume.includes(pkg.id)) prompt += fill(RESUME_NOTE, { UNIT: pkg.unit })
    return agent(prompt, {
      label: 'escribir ' + pkg.id,
      phase: 'Escribir',
      model: model,
      agentType: 'general-purpose',
      schema: AUTHOR_SCHEMA,
    }).then((author) => author || { missing: true })
  },
  (author, pkg) => {
    const ok = author && !author.missing
    if (!ok) log('El autor de ' + pkg.id + ' no entregó resultado; el revisor completará lo que falte.')
    const base = {
      id: pkg.id,
      topics: pkg.slugs.length,
      authorHarness: ok ? author.harnessPassed : null,
      kitIssues: ok && author.kitIssues ? author.kitIssues : [],
      authorNotes: ok && author.notes ? author.notes : '',
    }
    if (reviewMode === 'none' && ok) return Object.assign(base, { summary: 'sin revisión (review: none)' })
    const extra = ok
      ? '\\n\\n## Informe del autor (no lo des por cierto: compruébalo)\\n' + JSON.stringify(author)
      : '\\n\\n## Aviso\\nEl autor no entregó informe: puede que falten archivos o estén incompletos. Complétalos tú siguiendo docs/GUIA_CONTENIDO.md y el tema ejemplar src/content/plano/pendiente.ts.'
    return agent(reviewPrompt(pkg, reviewMode) + extra, {
      label: 'revisar ' + pkg.id,
      phase: 'Revisar',
      model: model,
      agentType: 'general-purpose',
      schema: REVIEW_SCHEMA,
    }).then((review) =>
      Object.assign(base, {
        reviewHarness: review ? review.harnessPassed : null,
        tscClean: review ? review.tscClean : null,
        found: review ? review.problemsFound.length : null,
        math: review ? review.problemsFound.filter((x) => x.severity === 'matematico').length : null,
        unfixed: review ? review.problemsFound.filter((x) => !x.fixed) : [],
        summary: review ? review.summary : 'sin revisión',
      }),
    )
  },
)

const done = results.filter(Boolean)
log('Terminados ' + done.length + ' de ' + mine.length + ' paquetes')
return { shard: shard, of: of, packages: mine.map((p) => p.id), results: results }
""")
out = ''.join(js)
open(os.path.join(ROOT, '.claude', 'workflows', 'contenido-dominio.js'), 'w').write(out)
print('script bytes:', len(out.encode('utf8')), 'packages:', len(data))
