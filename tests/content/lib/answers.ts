/**
 * Validación de respuestas (`AnswerSpec`): forma, autoconsistencia, rechazo de
 * respuestas equivocadas fabricadas y texto visible.
 */
import type {
  AnswerSpec,
  ChoiceAnswer,
  ChoiceOption,
  CheckResult,
  ComplexAnswer,
  EquationAnswer,
  ExprAnswer,
  IntervalAnswer,
  MatrixAnswer,
  MultiAnswer,
  MultiChoiceAnswer,
  NumberAnswer,
  OrderAnswer,
  PlotAnswer,
  SetAnswer,
  SimpleAnswer,
  StudentAnswer,
  TupleAnswer,
} from '@/core/types';
import { parse, pointsOnRelation, variables } from '@/core/math';
import { errMsg, type Engine } from './engine';
import { validateFigure } from './figures';
import type { Reporter } from './report';
import { numStr, short, stable } from './util';

export interface AnswerOpts {
  /** `true` para la respuesta principal del problema (se exige oráculo en antiderivadas). */
  top?: boolean;
  /** Hay un oráculo para esta respuesta (o parte). */
  hasOracle?: boolean;
}

const KINDS = new Set(['number', 'expr', 'equation', 'interval', 'set', 'tuple', 'complex', 'matrix', 'choice', 'multichoice', 'order', 'plot', 'multi']);
const FORMS = new Set(['expanded', 'factored', 'single-fraction', 'single-fraction-expanded', 'positive-exponents', 'rationalized', 'simplified', 'algebraic']);
const MATCHES = new Set(['exact', 'parallel', 'same-direction', 'line']);

const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** ¿Compila/se interpreta? Devuelve las variables libres o null (y informa). */
function parses(r: Reporter, field: string, expr: unknown): string[] | null {
  if (!isStr(expr)) {
    r.add(field, `debe ser una expresión no vacía (es ${JSON.stringify(expr)})`);
    return null;
  }
  try {
    return r.E.variables(expr);
  } catch (e) {
    r.add(field, `no se puede interpretar «${expr}» con el motor (${errMsg(e)})`);
    return null;
  }
}

/** Valor numérico de una expresión sin variables, o NaN. */
function val(E: Engine, expr: string): number {
  try {
    return E.evaluate(expr);
  } catch {
    return NaN;
  }
}

/** ¿La expresión (con variables) es numéricamente cero en varios puntos? */
function isZeroExpr(E: Engine, expr: string, vars: string[]): boolean {
  try {
    const f = E.compile(expr, vars);
    let seen = 0;
    for (const t of [0.37, 1.13, -0.71, 2.3, -1.9, 0.52]) {
      const v = f(...vars.map((_, i) => t + i * 0.43));
      if (Number.isFinite(v)) {
        seen++;
        if (Math.abs(v) > 1e-9) return false;
      }
    }
    return seen > 0;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*  Forma                                                                      */
/* -------------------------------------------------------------------------- */

const optText = (o: string | ChoiceOption): string => (typeof o === 'string' ? o : JSON.stringify(o));

function checkOptions(r: Reporter, field: string, options: (string | ChoiceOption)[]): boolean {
  let ok = true;
  if (!Array.isArray(options)) {
    r.add(field, 'las opciones deben ser una lista');
    return false;
  }
  const seen = new Map<string, number>();
  options.forEach((o, i) => {
    const f = `${field}[${i}]`;
    if (typeof o === 'string') {
      if (o.trim() === '') {
        r.add(f, 'opción vacía');
        ok = false;
      } else r.text(f, o);
    } else if (o && typeof o === 'object') {
      if (o.text === undefined && o.figure === undefined) {
        r.add(f, 'la opción no tiene ni text ni figure');
        ok = false;
      }
      if (o.text !== undefined) r.text(`${f}.text`, o.text);
      if (o.figure) validateFigure(o.figure, r, `${f}.figure`);
    } else {
      r.add(f, 'opción inválida');
      ok = false;
    }
    const key = optText(o).replace(/\s+/g, '');
    if (seen.has(key)) {
      r.add(field, `las opciones ${seen.get(key)! + 1} y ${i + 1} son iguales («${short(optText(o), 40)}»)`);
      ok = false;
    } else seen.set(key, i);
  });
  return ok;
}

function isTrueFalse(options: (string | ChoiceOption)[]): boolean {
  const t = options.map((o) => (typeof o === 'string' ? o.trim().toLowerCase() : ''));
  return options.length === 2 && t.includes('verdadero') && t.includes('falso');
}

function checkPlotShape(r: Reporter, f: string, a: PlotAnswer): boolean {
  let ok = true;
  const win = (v: unknown, k: string): v is [number, number] => {
    if (!Array.isArray(v) || v.length !== 2 || !isNum(v[0]) || !isNum(v[1]) || !(v[0] < v[1])) {
      r.add(f, `la ventana ${k} debe ser [mín, máx] con mín < máx (es ${JSON.stringify(v)})`);
      ok = false;
      return false;
    }
    return true;
  };
  const xo = win(a.x, 'x');
  const yo = win(a.y, 'y');
  const snap = a.snap ?? 1;
  if (!(snap > 0) || !isNum(snap)) {
    r.add(f, `snap debe ser un número > 0 (es ${String(a.snap)})`);
    return false;
  }
  if (a.mode !== 'points' && a.mode !== 'curve') {
    r.add(f, `mode debe ser 'points' o 'curve' (es ${JSON.stringify(a.mode)})`);
    return false;
  }
  const onGrid = (v: number): boolean => Math.abs(v / snap - Math.round(v / snap)) < 1e-9;
  if (a.mode === 'points') {
    if (!Array.isArray(a.points) || a.points.length < 1) {
      r.add(f, 'el modo points necesita al menos un punto');
      return false;
    }
    const seen = new Set<string>();
    a.points.forEach((p, i) => {
      if (!Array.isArray(p) || p.length !== 2 || !isNum(p[0]) || !isNum(p[1])) {
        r.add(f, `el punto ${i + 1} no es un par de números finitos`);
        ok = false;
        return;
      }
      if (xo && yo && (p[0] < a.x[0] || p[0] > a.x[1] || p[1] < a.y[0] || p[1] > a.y[1])) {
        r.add(f, `el punto (${p[0]}, ${p[1]}) queda fuera de la ventana x [${a.x}], y [${a.y}]`);
        ok = false;
      }
      if (!onGrid(p[0]) || !onGrid(p[1])) {
        r.add(f, `el punto (${p[0]}, ${p[1]}) no está en un nodo de la cuadrícula (snap ${snap})`);
        ok = false;
      }
      if (seen.has(`${p[0]},${p[1]}`)) {
        r.add(f, `el punto (${p[0]}, ${p[1]}) está repetido`);
        ok = false;
      }
      seen.add(`${p[0]},${p[1]}`);
    });
  } else {
    if (!isStr(a.expr)) {
      r.add(f, 'el modo curve necesita expr');
      return false;
    }
    if (!Number.isInteger(a.count) || (a.count as number) < 1) {
      r.add(f, `count debe ser un entero ≥ 1 (es ${String(a.count)})`);
      return false;
    }
    if (a.connect !== undefined && a.connect !== 'none' && a.connect !== 'line') {
      r.add(f, `connect debe ser 'none' o 'line' (es ${JSON.stringify(a.connect)})`);
      ok = false;
    }
    if (a.connect === 'line' && (a.count as number) < 2) {
      r.add(f, 'connect: line necesita count ≥ 2');
      ok = false;
    }
    if (parses(r, `${f}.expr`, a.expr) && xo && yo) {
      const g = r.E.compile(a.expr, ['x']);
      let nodes = 0;
      for (let x = Math.ceil(a.x[0] / snap) * snap; x <= a.x[1] + 1e-9; x += snap) {
        const y = g(x);
        if (Number.isFinite(y) && onGrid(y) && y >= a.y[0] - 1e-9 && y <= a.y[1] + 1e-9) nodes++;
      }
      if (nodes < (a.count as number)) {
        r.add(f, `la curva y = ${a.expr} pasa solo por ${nodes} nodo(s) de la cuadrícula dentro de la ventana y se piden ${a.count} (el estudiante no podría marcarlos)`);
        ok = false;
      }
    }
  }
  if (a.background) {
    if (a.background.type !== 'graph') r.add(`${f}.background`, 'el fondo debe ser una gráfica (type: graph)');
    else validateFigure(a.background, r, `${f}.background`);
  }
  return ok;
}

/** Comprueba la forma de una respuesta simple. Devuelve false si está tan rota que no vale la pena seguir. */
function shapeSimple(r: Reporter, f: string, a: SimpleAnswer): boolean {
  switch (a.kind) {
    case 'number': {
      let ok = true;
      if (a.special !== undefined) {
        if (!['inf', '-inf', 'dne'].includes(a.special)) {
          r.add(f, `special debe ser 'inf', '-inf' o 'dne' (es ${JSON.stringify(a.special)})`);
          ok = false;
        }
        return ok;
      }
      if (!isNum(a.value)) {
        r.add(f, `value debe ser un número finito (es ${String(a.value)})`);
        return false;
      }
      if (a.tol !== undefined && !(isNum(a.tol) && a.tol >= 0)) {
        r.add(f, `tol debe ser un número ≥ 0 (es ${String(a.tol)})`);
        ok = false;
      }
      if (a.exact !== undefined) {
        if (parses(r, `${f}.exact`, a.exact)) {
          const ev = val(r.E, a.exact);
          if (!Number.isFinite(ev) || Math.abs(ev - a.value) > 1e-9 * Math.max(1, Math.abs(a.value))) {
            r.add(f, `exact «${a.exact}» vale ${ev}, pero value es ${a.value}`);
            ok = false;
          }
        } else ok = false;
      } else if (a.tol === undefined && a.fraction !== true && /\.\d{7,}/.test(String(a.value))) {
        r.add(f, `value = ${a.value} tiene muchos decimales sin tol ni exact: usa ans.exact(…), ans.frac(…) o ans.rounded(…)`);
      }
      if (a.fraction && a.tol !== undefined) r.add(f, 'fraction y tol a la vez no tienen sentido');
      if (a.unit !== undefined) {
        // La unidad es TEXTO PLANO corto que se muestra junto al campo («km/h», «cm²», «kilómetros»).
        if (typeof a.unit !== 'string' || !a.unit.trim() || a.unit.length > 24 || /[$\\{}]/.test(a.unit)) {
          r.add(`${f}.unit`, `la unidad debe ser texto plano corto, sin LaTeX ni «$» (llegó «${String(a.unit)}»)`);
        }
      }
      return ok;
    }
    case 'expr': {
      const vars = parses(r, `${f}.expr`, a.expr);
      if (!vars) return false;
      let ok = true;
      if (a.form !== undefined && !FORMS.has(a.form)) {
        r.add(f, `form desconocido «${String(a.form)}»`);
        ok = false;
      }
      if (a.vars !== undefined) {
        if (!Array.isArray(a.vars) || !a.vars.every(isStr)) {
          r.add(f, 'vars debe ser una lista de nombres');
          ok = false;
        } else {
          const extra = vars.filter((v) => !a.vars!.includes(v));
          if (extra.length) {
            r.add(f, `la expresión usa «${extra.join('», «')}» que no está en vars (${a.vars.join(', ')})`);
            ok = false;
          }
        }
      }
      if (a.plusC && (vars.includes('C') || /\+\s*C\b/.test(a.expr))) {
        r.add(f, 'la antiderivada lleva «+ C» en expr: escríbela SIN la constante (plusC ya la exige)');
        ok = false;
      }
      if (a.upToConstant) {
        if (a.plusC || a.ode) {
          r.add(f, 'upToConstant no se combina con plusC ni con ode');
          ok = false;
        }
        if (vars.includes('C') || /\+\s*C\b/.test(a.expr)) {
          r.add(f, 'la función potencial lleva «+ C» en expr: escríbela SIN la constante (upToConstant ya la admite)');
          ok = false;
        }
      }
      if (a.on !== undefined) {
        const solveFor = a.on.solveFor ?? 'y';
        parses(r, `${f}.on.relation`, a.on.relation);
        const rel = variables(parse(a.on.relation));
        if (!rel.includes(solveFor)) {
          r.add(f, `on.relation no contiene la variable que se despeja («${solveFor}»): usa solveFor`);
          ok = false;
        } else {
          const n = pointsOnRelation(parse(a.on.relation), [...new Set([...rel, ...vars, ...(a.vars ?? [])])].sort(), solveFor, a.domain).length;
          if (n < 12) {
            r.add(f, `on.relation solo da ${n} puntos de muestreo (mínimo 12): amplía domain o revisa la relación (se escribe igualada a 0)`);
            ok = false;
          }
        }
      }
      if (a.ode !== undefined) {
        const o = a.ode;
        if (!o || typeof o !== 'object' || !isStr(o.residual) || (o.order !== 1 && o.order !== 2)) {
          r.add(f, `ode debe ser { residual, order: 1 | 2, indep? } (es ${short(o)})`);
          ok = false;
        } else {
          parses(r, `${f}.ode.residual`, o.residual);
          const cs = vars.filter((v) => ['C', 'c', 'K', 'k', 'A', 'B', 'C_1', 'C_2', 'c_1', 'c_2'].includes(v));
          if (cs.length === 0) {
            r.add(f, 'la solución general modelo debe llevar la(s) constante(s) arbitraria(s): C (orden 1) o C_1 y C_2 (orden 2)');
            ok = false;
          }
          if (a.plusC) {
            r.add(f, 'ode no se combina con plusC');
            ok = false;
          }
        }
      }
      if (a.domain !== undefined) {
        for (const [k, d] of Object.entries(a.domain)) {
          if (!Array.isArray(d) || d.length !== 2 || !isNum(d[0]) || !isNum(d[1]) || !(d[0] < d[1])) {
            r.add(f, `domain.${k} debe ser [a, b] con a < b`);
            ok = false;
          }
        }
      }
      return ok;
    }
    case 'equation': {
      const l = parses(r, `${f}.lhs`, a.lhs);
      const rr = parses(r, `${f}.rhs`, a.rhs);
      if (a.form !== undefined && a.form !== 'explicit' && a.form !== 'implicit') {
        r.add(f, `form debe ser 'explicit' o 'implicit' (es ${JSON.stringify(a.form)})`);
        return false;
      }
      if (l && rr && a.form === 'explicit' && !/^[A-Za-z]\w*$/.test(a.lhs.trim()) ) {
        r.add(f, `en una ecuación 'explicit' el lado izquierdo debe ser una sola variable (es «${a.lhs}»)`);
      }
      return !!(l && rr);
    }
    case 'interval': {
      if (!isStr(a.value)) {
        r.add(f, 'value debe ser una cadena de intervalos no vacía');
        return false;
      }
      const parsed = parseIntervals(a.value);
      if (!parsed) {
        r.add(f, `no se entiende la notación de intervalos «${a.value}» (usa (-inf, 2] U (3, inf), R, vacio, {2})`);
        return false;
      }
      let ok = true;
      for (const p of parsed.pieces) {
        for (const e of p.ends) {
          if (e === '-inf' || e === 'inf' || e === '+inf') continue;
          if (!parses(r, `${f}.value`, e)) ok = false;
        }
        if (p.kind === 'range') {
          const lo = p.lo === '-inf' ? -Infinity : val(r.E, p.lo);
          const hi = p.hi === 'inf' || p.hi === '+inf' ? Infinity : val(r.E, p.hi);
          if (Number.isFinite(lo) || lo === -Infinity) {
            if ((Number.isFinite(hi) || hi === Infinity) && lo > hi) {
              r.add(f, `intervalo con extremos al revés en «${a.value}»`);
              ok = false;
            }
          }
          if (p.lo === 'inf' || p.hi === '-inf') {
            r.add(f, `extremos infinitos al revés en «${a.value}»`);
            ok = false;
          }
          if ((p.lo === '-inf' && p.open[0] === '[') || (p.hi === 'inf' && p.open[1] === ']')) {
            r.add(f, `el infinito no puede ir con corchete cerrado en «${a.value}»`);
            ok = false;
          }
        }
      }
      return ok;
    }
    case 'set': {
      if (!Array.isArray(a.values)) {
        r.add(f, 'values debe ser una lista');
        return false;
      }
      let ok = true;
      a.values.forEach((v, i) => {
        if (!parses(r, `${f}.values[${i}]`, v)) ok = false;
      });
      if (ok && !a.vars) {
        const nums = a.values.map((v) => val(r.E, v)).filter(Number.isFinite);
        const uniq = new Set(nums.map((n) => Math.round(n * 1e9)));
        if (nums.length === a.values.length && uniq.size !== nums.length && !a.ordered) {
          r.add(f, `el conjunto repite valores: {${a.values.join(', ')}}`);
          ok = false;
        }
      }
      if (a.tol !== undefined && !(isNum(a.tol) && a.tol >= 0)) {
        r.add(f, `tol debe ser un número ≥ 0 (es ${String(a.tol)})`);
        ok = false;
      }
      return ok;
    }
    case 'tuple': {
      if (!Array.isArray(a.values) || a.values.length < 2) {
        r.add(f, `una tupla necesita al menos 2 componentes (tiene ${Array.isArray(a.values) ? a.values.length : 0})`);
        return false;
      }
      if (a.brackets !== undefined && a.brackets !== 'paren' && a.brackets !== 'angle') {
        r.add(f, `brackets debe ser 'paren' o 'angle' (es ${JSON.stringify(a.brackets)})`);
        return false;
      }
      let ok = true;
      a.values.forEach((v, i) => {
        if (!parses(r, `${f}.values[${i}]`, v)) ok = false;
      });
      if (a.match !== undefined && !MATCHES.has(a.match)) {
        r.add(f, `match debe ser 'exact', 'parallel', 'same-direction' o 'line' (es ${JSON.stringify(a.match)})`);
        ok = false;
      }
      if (a.match === 'line') {
        const param = a.vars?.[0] ?? 't';
        a.values.forEach((v, i) => {
          const vs = (() => {
            try {
              return r.E.variables(v);
            } catch {
              return [] as string[];
            }
          })();
          const stray = vs.filter((n) => n !== param);
          if (stray.length) {
            r.add(f, `en una recta paramétrica (match: 'line') la componente ${i + 1} usa «${stray.join('», «')}»: solo puede usar el parámetro «${param}» (vars[0])`);
            ok = false;
          }
        });
      }
      return ok;
    }
    case 'complex': {
      let ok = true;
      for (const k of ['re', 'im'] as const) {
        if (!parses(r, `${f}.${k}`, a[k])) ok = false;
        else if (!Number.isFinite(val(r.E, a[k]))) {
          r.add(f, `${k} («${a[k]}») debe evaluar a un número real finito`);
          ok = false;
        }
      }
      return ok;
    }
    case 'matrix': {
      if (!Array.isArray(a.rows) || a.rows.length < 1 || !a.rows.every((row) => Array.isArray(row) && row.length >= 1)) {
        r.add(f, 'rows debe ser una lista de filas no vacías');
        return false;
      }
      const w = a.rows[0].length;
      let ok = true;
      if (a.rows.some((row) => row.length !== w)) {
        r.add(f, `la matriz no es rectangular (anchos: ${a.rows.map((x) => x.length).join(', ')})`);
        ok = false;
      }
      a.rows.forEach((row, i) =>
        row.forEach((c, j) => {
          if (!parses(r, `${f}.rows[${i}][${j}]`, c)) ok = false;
        }),
      );
      return ok;
    }
    case 'choice': {
      let ok = checkOptions(r, `${f}.options`, a.options);
      if (!Array.isArray(a.options)) return false;
      if (a.options.length < 3 && !isTrueFalse(a.options)) {
        r.add(f, `una opción múltiple necesita al menos 3 opciones (tiene ${a.options.length}); solo Verdadero/Falso admite 2`);
        ok = false;
      }
      if (a.options.length > 8) r.add(f, `demasiadas opciones (${a.options.length})`);
      if (!Number.isInteger(a.correct) || a.correct < 0 || a.correct >= a.options.length) {
        r.add(f, `el índice correcto (${String(a.correct)}) está fuera de rango (0–${a.options.length - 1})`);
        ok = false;
      }
      return ok;
    }
    case 'multichoice': {
      let ok = checkOptions(r, `${f}.options`, a.options);
      if (!Array.isArray(a.options)) return false;
      if (a.options.length < 3) {
        r.add(f, `una selección múltiple necesita al menos 3 opciones (tiene ${a.options.length})`);
        ok = false;
      }
      if (!Array.isArray(a.correct) || a.correct.length < 1) {
        r.add(f, 'correct debe tener al menos un índice');
        return false;
      }
      if (a.correct.some((i) => !Number.isInteger(i) || i < 0 || i >= a.options.length)) {
        r.add(f, `índices correctos fuera de rango: ${JSON.stringify(a.correct)} (0–${a.options.length - 1})`);
        ok = false;
      }
      if (new Set(a.correct).size !== a.correct.length) {
        r.add(f, `índices correctos repetidos: ${JSON.stringify(a.correct)}`);
        ok = false;
      }
      return ok;
    }
    case 'order': {
      if (!Array.isArray(a.items) || a.items.length < 3) {
        r.add(f, `ordenar necesita al menos 3 elementos (tiene ${Array.isArray(a.items) ? a.items.length : 0})`);
        return false;
      }
      let ok = true;
      if (new Set(a.items.map((s) => String(s).replace(/\s+/g, ''))).size !== a.items.length) {
        r.add(f, 'hay elementos repetidos');
        ok = false;
      }
      a.items.forEach((it, i) => {
        if (!isStr(it)) {
          r.add(`${f}.items[${i}]`, 'elemento vacío');
          ok = false;
        } else r.text(`${f}.items[${i}]`, it);
      });
      return ok;
    }
    case 'plot':
      return checkPlotShape(r, f, a);
    default:
      r.add(f, `tipo de respuesta desconocido «${String((a as { kind?: unknown }).kind)}»`);
      return false;
  }
}

/* -------------------------------------------------------------------------- */
/*  Intervalos                                                                 */
/* -------------------------------------------------------------------------- */

interface IntervalPiece {
  kind: 'range' | 'point';
  lo: string;
  hi: string;
  open: [string, string];
  ends: string[];
}

function parseIntervals(s: string): { pieces: IntervalPiece[]; special?: 'R' | 'vacio' } | null {
  const t = s.trim();
  if (t === 'R') return { pieces: [], special: 'R' };
  if (/^(vacio|vacío|∅)$/i.test(t)) return { pieces: [], special: 'vacio' };
  const pieces: IntervalPiece[] = [];
  for (const raw of t.split(/\s+U\s+|∪/)) {
    const p = raw.trim();
    let m = /^\{\s*(.+?)\s*\}$/.exec(p);
    if (m) {
      pieces.push({ kind: 'point', lo: m[1], hi: m[1], open: ['[', ']'], ends: [m[1]] });
      continue;
    }
    m = /^([[(])\s*(.+?)\s*,\s*(.+?)\s*([\])])$/.exec(p);
    if (!m) return null;
    pieces.push({ kind: 'range', lo: m[2], hi: m[3], open: [m[1], m[4]], ends: [m[2], m[3]] });
  }
  return pieces.length ? { pieces } : null;
}

const fmtIntervals = (ps: IntervalPiece[]): string =>
  ps.map((p) => (p.kind === 'point' ? `{${p.lo}}` : `${p.open[0]}${p.lo}, ${p.hi}${p.open[1]}`)).join(' U ');

function mutateIntervals(a: IntervalAnswer): { desc: string; value: string }[] {
  const parsed = parseIntervals(a.value);
  if (!parsed) return [];
  if (parsed.special === 'R') return [{ desc: 'R → (-inf, 0]', value: '(-inf, 0]' }, { desc: 'R → vacio', value: 'vacio' }];
  if (parsed.special === 'vacio') return [{ desc: 'vacio → R', value: 'R' }, { desc: 'vacio → {0}', value: '{0}' }];
  const out: { desc: string; value: string }[] = [];
  const clone = (): IntervalPiece[] => parsed.pieces.map((p) => ({ ...p, open: [...p.open] as [string, string], ends: [...p.ends] }));
  const isInf = (e: string): boolean => /^[+-]?inf$/.test(e);
  parsed.pieces.forEach((p, i) => {
    if (p.kind === 'point') {
      const c = clone();
      c[i] = { ...p, lo: `(${p.lo}) + 1`, hi: `(${p.lo}) + 1`, ends: [`(${p.lo}) + 1`] };
      out.push({ desc: `desplazar {${p.lo}}`, value: fmtIntervals(c) });
      return;
    }
    if (!isInf(p.lo)) {
      const c = clone();
      c[i].open[0] = p.open[0] === '[' ? '(' : '[';
      out.push({ desc: `cambiar el corchete izquierdo del tramo ${i + 1}`, value: fmtIntervals(c) });
      const d = clone();
      d[i].lo = `(${p.lo}) + 1`;
      out.push({ desc: `desplazar el extremo izquierdo del tramo ${i + 1}`, value: fmtIntervals(d) });
    }
    if (!isInf(p.hi)) {
      const c = clone();
      c[i].open[1] = p.open[1] === ']' ? ')' : ']';
      out.push({ desc: `cambiar el corchete derecho del tramo ${i + 1}`, value: fmtIntervals(c) });
      const d = clone();
      d[i].hi = `(${p.hi}) + 1`;
      out.push({ desc: `desplazar el extremo derecho del tramo ${i + 1}`, value: fmtIntervals(d) });
    }
  });
  if (parsed.pieces.length >= 2) out.push({ desc: 'quitar un tramo', value: fmtIntervals(parsed.pieces.slice(1)) });
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Respuestas equivocadas fabricadas                                          */
/* -------------------------------------------------------------------------- */

interface Wrong {
  desc: string;
  ans: StudentAnswer;
  /** Veredicto exigido; por omisión «cualquiera menos 'correct'». */
  expect?: 'almost';
}

interface VecInfo {
  /** Punto (valor en t = 0) y dirección (valor en t = 1 menos valor en t = 0); sin parámetro, `p` = `d` = el vector. */
  p: number[];
  d: number[];
}

function vecOf(E: Engine, values: string[], param: string | null): VecInfo | null {
  try {
    if (param === null) {
      const v = values.map((x) => E.evaluate(x));
      return v.every(Number.isFinite) ? { p: v, d: v } : null;
    }
    const fs = values.map((x) => E.compile(x, [param]));
    const p = fs.map((f) => f(0));
    const d = fs.map((f, i) => f(1) - p[i]!);
    return [...p, ...d].every(Number.isFinite) ? { p, d } : null;
  } catch {
    return null;
  }
}

function parallelNum(a: number[], b: number[]): boolean {
  const na = Math.hypot(...a);
  const nb = Math.hypot(...b);
  if (na < 1e-12 || nb < 1e-12) return false;
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (Math.abs(a[i]! * b[j]! - a[j]! * b[i]!) > 1e-8 * na * nb) return false;
  return true;
}

/** ¿Describen la misma recta (direcciones paralelas y un punto de una sobre la otra)? */
function sameLine(x: VecInfo, y: VecInfo): boolean {
  if (!parallelNum(x.d, y.d)) return false;
  const off = x.p.map((v, i) => y.p[i]! - v);
  return Math.hypot(...off) < 1e-9 || parallelNum(off, x.d);
}

/** Respuesta canónica de una especificación mutada (con respaldo si el motor falla). */
function canon(E: Engine, spec: AnswerSpec, fallback: StudentAnswer): StudentAnswer {
  try {
    return E.canonicalAnswer(spec);
  } catch {
    return fallback;
  }
}

export function fabricateWrong(E: Engine, a: SimpleAnswer, canonical: StudentAnswer): Wrong[] {
  const out: Wrong[] = [];
  switch (a.kind) {
    case 'number': {
      if (a.special !== undefined) {
        for (const s of ['inf', '-inf', 'dne'] as const) if (s !== a.special) out.push({ desc: `«${s}» en lugar de «${a.special}»`, ans: s });
        out.push({ desc: '0 en lugar de un límite especial', ans: '0' });
        break;
      }
      const tol = a.tol ?? 0;
      const cands: [string, number][] = [['valor + 1', a.value + 1]];
      if (a.value !== 0) cands.push(['−valor', -a.value], ['valor × 2', a.value * 2]);
      for (const [desc, c] of cands) if (Math.abs(c - a.value) > 2 * tol + 1e-9) out.push({ desc, ans: numStr(c) });
      break;
    }
    case 'expr': {
      const vars = (() => {
        try {
          return E.variables(a.expr);
        } catch {
          return [] as string[];
        }
      })();
      const cvars = a.vars ?? vars;
      const mk = (expr: string): StudentAnswer => canon(E, { ...a, expr }, a.plusC || a.upToConstant ? `${expr} + C` : expr);
      if (a.ode) {
        // Solución general de una EDO: se prueban candidatos que, según el análisis independiente, no la resuelven.
        const odeSpec = { residual: a.ode.residual, order: a.ode.order, indep: a.ode.indep };
        const x = a.ode.indep ?? 'x';
        const bad: string[] = [`(${a.expr}) + ${x}`, `(${a.expr})*${x}`, `(${a.expr}) + ${x}^2`, `(${a.expr})^2`, `${x}*(${a.expr}) + 1`];
        for (const cand of bad) {
          let sat = true;
          try {
            sat = E.analyzeOde(cand, odeSpec).satisfies;
          } catch {
            sat = true;
          }
          if (!sat) {
            out.push({ desc: `una expresión que no resuelve la ecuación («${short(cand, 30)}»)`, ans: cand });
            break;
          }
        }
        // Constantes sustituidas por 1: la ecuación se cumple pero faltan constantes arbitrarias («almost»).
        const cs = vars.filter((v) => ['C', 'c', 'K', 'k', 'A', 'B', 'C_1', 'C_2', 'c_1', 'c_2'].includes(v));
        const drop = a.ode.order === 2 && cs.length >= 2 ? cs.slice(-1) : cs;
        let dropped = a.expr;
        for (const c of drop) dropped = dropped.replace(new RegExp(`(?<![A-Za-z_0-9])${c}(?![A-Za-z_0-9])`, 'g'), '1');
        if (dropped !== a.expr) out.push({ desc: 'constante(s) arbitraria(s) sustituida(s) por 1 (debe ser «almost»)', ans: dropped, expect: 'almost' });
        break;
      }
      if (a.plusC) {
        // `+ 1` se absorbe en C: se usa un término no constante.
        const v = cvars[0] ?? 'x';
        out.push({ desc: 'expr + x (término extra no constante)', ans: mk(`(${a.expr}) + ${v}`) });
        out.push({
          desc: 'sin «+ C» (debe ser «almost»)',
          ans: canon(E, { ...a, plusC: false }, a.expr),
          expect: 'almost',
        });
      } else if (a.upToConstant) {
        // `+ 1` se absorbe en la constante: se usa un término que depende de alguna variable.
        const v = cvars[0] ?? 'x';
        out.push({ desc: 'expr + variable (término extra no constante)', ans: mk(`(${a.expr}) + ${v}`) });
      } else {
        out.push({ desc: 'expr + 1', ans: mk(`(${a.expr}) + 1`) });
      }
      if (!isZeroExpr(E, a.expr, cvars) && !a.upToConstant) out.push({ desc: '2·expr', ans: mk(`2*(${a.expr})`) });
      if (a.upToConstant && !isZeroExpr(E, a.expr, cvars)) out.push({ desc: '2·expr', ans: mk(`2*(${a.expr})`) });
      break;
    }
    case 'equation': {
      const mk = (rhs: string): StudentAnswer => canon(E, { ...a, rhs }, `${a.lhs} = ${rhs}`);
      out.push({ desc: 'rhs + 1', ans: mk(`(${a.rhs}) + 1`) });
      break;
    }
    case 'interval': {
      for (const m of mutateIntervals(a)) out.push({ desc: m.desc, ans: canon(E, { ...a, value: m.value }, m.value) });
      break;
    }
    case 'set': {
      const vals = a.values;
      const mk = (values: string[]): StudentAnswer => (values.length === 0 ? { none: true } : canon(E, { ...a, values }, values.join(', ')));
      if (vals.length === 0) {
        out.push({ desc: 'un valor cualquiera en «sin solución»', ans: canon(E, { ...a, values: ['0'] }, '0') });
        break;
      }
      vals.forEach((_, i) => out.push({ desc: `quitar el elemento ${i + 1}`, ans: mk(vals.filter((__, k) => k !== i)) }));
      const nums = vals.map((v) => val(E, v));
      const extra = nums.every(Number.isFinite) ? numStr(Math.max(...nums) + 1) : `(${vals[0]}) + 1`;
      out.push({ desc: 'añadir un elemento', ans: mk([...vals, extra]) });
      out.push({ desc: 'cambiar un elemento', ans: mk(vals.map((v, i) => (i === 0 ? `(${v}) + 1` : v))) });
      out.push({ desc: '«no tiene solución»', ans: { none: true } });
      if (a.ordered && vals.length >= 2 && nums[0] !== nums[1]) out.push({ desc: 'intercambiar los dos primeros', ans: mk([vals[1], vals[0], ...vals.slice(2)]) });
      break;
    }
    case 'tuple': {
      const vals = a.values;
      const mk = (values: string[]): StudentAnswer => canon(E, { ...a, values }, values);
      if (a.match === 'parallel' || a.match === 'same-direction' || a.match === 'line') {
        const line = a.match === 'line';
        const param = a.vars?.[0] ?? 't';
        const base = vecOf(E, vals, line ? param : null);
        const cands: { desc: string; values: string[] }[] = [];
        vals.forEach((v, i) => cands.push({ desc: `alterar la componente ${i + 1}`, values: vals.map((w, k) => (k === i ? `(${v}) + 1` : w)) }));
        if (line) vals.forEach((v, i) => cands.push({ desc: `desplazar la componente ${i + 1} (recta paralela)`, values: vals.map((w, k) => (k === i ? `(${v}) + 2` : w)) }));
        cands.push({ desc: 'intercambiar las dos primeras', values: [vals[1]!, vals[0]!, ...vals.slice(2)] });
        for (const c of cands) {
          const cv = vecOf(E, c.values, line ? param : null);
          if (!base || !cv) continue;
          const same = line ? sameLine(base, cv) : parallelNum(base.d, cv.d);
          if (!same) out.push({ desc: c.desc, ans: mk(c.values) });
        }
        if (a.match === 'same-direction' && base && !line) out.push({ desc: 'vector opuesto (sentido contrario)', ans: mk(vals.map((v) => `-(${v})`)) });
        if (!line) out.push({ desc: 'quitar la última componente', ans: mk(vals.slice(0, -1)) });
        break;
      }
      vals.forEach((v, i) => out.push({ desc: `alterar la componente ${i + 1}`, ans: mk(vals.map((w, k) => (k === i ? `(${v}) + 1` : w))) }));
      const n0 = val(E, vals[0]);
      const n1 = val(E, vals[1]);
      if (Number.isFinite(n0) && Number.isFinite(n1) && Math.abs(n0 - n1) > 1e-9) out.push({ desc: 'intercambiar las dos primeras', ans: mk([vals[1], vals[0], ...vals.slice(2)]) });
      out.push({ desc: 'quitar la última componente', ans: mk(vals.slice(0, -1)) });
      break;
    }
    case 'complex': {
      const mk = (re: string, im: string): StudentAnswer => canon(E, { ...a, re, im } as ComplexAnswer, `${re} + ${im}i`);
      out.push({ desc: 're + 1', ans: mk(`(${a.re}) + 1`, a.im) });
      out.push({ desc: 'im + 1', ans: mk(a.re, `(${a.im}) + 1`) });
      if (val(E, a.im) !== 0) out.push({ desc: 'conjugado', ans: mk(a.re, `-(${a.im})`) });
      if (Math.abs(val(E, a.re) - val(E, a.im)) > 1e-9) out.push({ desc: 'intercambiar re e im', ans: mk(a.im, a.re) });
      break;
    }
    case 'matrix': {
      const alter = (i: number, j: number): string[][] => a.rows.map((row, ri) => row.map((c, ci) => (ri === i && ci === j ? `(${c}) + 1` : c)));
      const spots: [number, number][] = [[0, 0], [a.rows.length - 1, a.rows[0].length - 1]];
      const mid: [number, number] = [Math.floor(a.rows.length / 2), Math.floor(a.rows[0].length / 2)];
      for (const [i, j] of [...spots, mid]) {
        out.push({ desc: `alterar la entrada (${i + 1}, ${j + 1})`, ans: canon(E, { ...a, rows: alter(i, j) }, alter(i, j)) });
      }
      break;
    }
    case 'choice': {
      a.options.forEach((_, i) => {
        if (i !== a.correct) out.push({ desc: `elegir la opción ${i + 1}`, ans: i });
      });
      break;
    }
    case 'multichoice': {
      for (const i of a.correct) out.push({ desc: `quitar la opción ${i + 1}`, ans: a.correct.filter((k) => k !== i) });
      a.options.forEach((_, i) => {
        if (!a.correct.includes(i)) out.push({ desc: `añadir la opción ${i + 1}`, ans: [...a.correct, i] });
      });
      break;
    }
    case 'order': {
      const c = Array.isArray(canonical) && canonical.every((v) => typeof v === 'number') ? (canonical as number[]) : a.items.map((_, i) => i);
      const swap = (i: number, j: number): number[] => c.map((v, k) => (k === i ? c[j] : k === j ? c[i] : v));
      out.push({ desc: 'intercambiar los dos primeros', ans: swap(0, 1) });
      out.push({ desc: 'intercambiar los dos últimos', ans: swap(c.length - 2, c.length - 1) });
      out.push({ desc: 'invertir el orden', ans: [...c].reverse() });
      break;
    }
    case 'plot': {
      const snap = a.snap ?? 1;
      const pts = (Array.isArray(canonical) ? (canonical as unknown as [number, number][]) : a.points ?? []).filter((p) => Array.isArray(p));
      if (pts.length === 0) break;
      const onCurve = (x: number, y: number): boolean => {
        if (a.mode !== 'curve' || !a.expr) return false;
        try {
          return Math.abs(E.evaluate(a.expr, { x }) - y) < 1e-6;
        } catch {
          return false;
        }
      };
      const moved = pts.map((p) => [...p] as [number, number]);
      const up = pts[0][1] + snap <= a.y[1];
      moved[0][1] = pts[0][1] + (up ? snap : -snap);
      if (!onCurve(moved[0][0], moved[0][1]) && !pts.some((p, i) => i > 0 && p[0] === moved[0][0] && p[1] === moved[0][1])) {
        out.push({ desc: 'mover el primer punto un nodo en vertical', ans: moved });
      }
      if (pts.length > 1) out.push({ desc: 'omitir un punto', ans: pts.slice(0, -1) });
      if (a.mode === 'points') {
        const extra: [number, number] | undefined = (() => {
          for (let x = a.x[0]; x <= a.x[1]; x += snap) for (let y = a.y[0]; y <= a.y[1]; y += snap) if (!pts.some((p) => p[0] === x && p[1] === y)) return [x, y];
          return undefined;
        })();
        if (extra) out.push({ desc: 'añadir un punto de más', ans: [...pts, extra] });
      }
      break;
    }
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Comprobación completa                                                      */
/* -------------------------------------------------------------------------- */

function safeCheck(E: Engine, spec: AnswerSpec, ans: StudentAnswer): CheckResult | string {
  try {
    const res = E.checkAnswer(spec, ans);
    if (!res || typeof res.verdict !== 'string') return `checkAnswer devolvió un resultado inválido (${short(res)})`;
    return res;
  } catch (e) {
    return `checkAnswer lanzó una excepción: ${errMsg(e)}`;
  }
}

function runEngineChecks(r: Reporter, f: string, a: SimpleAnswer): void {
  const E = r.E;
  let canonical: StudentAnswer;
  try {
    canonical = E.canonicalAnswer(a);
  } catch (e) {
    r.add(f, `canonicalAnswer lanzó una excepción: ${errMsg(e)}`, short(a));
    return;
  }
  if (a.kind === 'expr' && a.ode) {
    try {
      const rep = E.analyzeOde(a.expr, { residual: a.ode.residual, order: a.ode.order, indep: a.ode.indep, domain: a.domain?.[a.ode.indep ?? 'x'] });
      if (!rep.satisfies) r.add(f, `la solución modelo «${short(a.expr, 40)}» NO satisface la ecuación «${short(a.ode.residual, 40)} = 0»`);
      else if (rep.rank !== a.ode.order) r.add(f, `la solución modelo debe llevar ${a.ode.order} constante(s) arbitraria(s) independiente(s) y lleva ${rep.rank}`, short(a.expr, 40));
    } catch (e) {
      r.add(f, `no se pudo analizar la ecuación diferencial: ${errMsg(e)}`);
    }
  }
  const self = safeCheck(E, a, canonical);
  if (typeof self === 'string') {
    r.add(f, self, short(a));
    return;
  }
  if (self.verdict !== 'correct') {
    r.add(f, `la respuesta canónica NO se acepta: veredicto «${self.verdict}»${self.message ? ` (${short(self.message, 60)})` : ''}`, `${short(a, 60)} ⇒ ${short(canonical, 40)}`);
    return;
  }
  for (const w of fabricateWrong(E, a, canonical)) {
    const res = safeCheck(E, a, w.ans);
    if (typeof res === 'string') {
      r.add(f, `${res} (con la respuesta fabricada «${w.desc}»)`, short(w.ans));
      continue;
    }
    if (w.expect === 'almost') {
      if (res.verdict === 'correct') r.add(f, `se ACEPTÓ como correcta una respuesta equivocada: ${w.desc}`, `esperada ⇒ ${short(canonical, 30)}; probada ⇒ ${short(w.ans, 30)}`);
      else if (res.verdict !== 'almost') r.add(f, `${w.desc}: se esperaba «almost» y se obtuvo «${res.verdict}»`, short(w.ans));
    } else if (res.verdict === 'correct') {
      r.add(f, `se ACEPTÓ como correcta una respuesta equivocada: ${w.desc}`, `esperada ⇒ ${short(canonical, 30)}; probada ⇒ ${short(w.ans, 30)}`);
    }
  }
}

function checkMulti(r: Reporter, f: string, a: MultiAnswer, opts: AnswerOpts, oracleParts: Set<number>): void {
  if (!Array.isArray(a.parts) || a.parts.length < 2 || a.parts.length > 4) {
    r.add(f, `una respuesta multi necesita de 2 a 4 partes (tiene ${Array.isArray(a.parts) ? a.parts.length : 0})`);
    return;
  }
  let ok = true;
  a.parts.forEach((p, i) => {
    const pf = `${f}.parts[${i}]`;
    if (!isStr(p.label)) {
      r.add(`${pf}.label`, 'falta la etiqueta de la parte');
      ok = false;
    } else r.text(`${pf}.label`, p.label);
    if (!p.answer || (p.answer as { kind: string }).kind === 'multi') {
      r.add(pf, 'cada parte debe ser una respuesta simple (no multi)');
      ok = false;
      return;
    }
    if (!shapeSimple(r, `${pf}.answer`, p.answer)) ok = false;
    else checkAntiOracle(r, `${pf}.answer`, p.answer, opts.top ? oracleParts.has(i) : true);
  });
  if (!ok || !r.engineOn) return;
  const E = r.E;
  const canons = a.parts.map((p) => {
    try {
      return E.canonicalAnswer(p.answer);
    } catch (e) {
      r.add(`${f}.parts`, `canonicalAnswer lanzó una excepción: ${errMsg(e)}`);
      return null;
    }
  });
  if (canons.some((c) => c === null)) return;
  const full = safeCheck(E, a, canons as StudentAnswer[]);
  if (typeof full === 'string') return void r.add(f, full);
  if (full.verdict !== 'correct') return void r.add(f, `la respuesta canónica completa NO se acepta: «${full.verdict}»`);
  if (full.parts && full.parts.some((v) => v !== 'correct')) r.add(f, `veredictos por parte inconsistentes con el global: ${JSON.stringify(full.parts)}`);
  a.parts.forEach((p, i) => {
    runEngineChecks(r, `${f}.parts[${i}].answer`, p.answer);
    for (const w of fabricateWrong(E, p.answer, canons[i] as StudentAnswer).slice(0, 3)) {
      const answers = canons.map((c, k) => (k === i ? w.ans : c)) as StudentAnswer[];
      const res = safeCheck(E, a, answers);
      if (typeof res === 'string') r.add(f, res);
      else if (res.verdict === 'correct') r.add(f, `la respuesta multi se ACEPTÓ con la parte ${i + 1} equivocada (${w.desc})`);
      else if (res.parts && res.parts[i] === 'correct' && w.expect !== 'almost') r.add(f, `la parte ${i + 1} se marcó «correct» con una respuesta equivocada (${w.desc})`);
    }
  });
}

/** Las antiderivadas deben llevar un oráculo `antiderivative` (la guía lo exige). */
function checkAntiOracle(r: Reporter, f: string, a: SimpleAnswer, hasOracle: boolean): void {
  if (a.kind === 'expr' && a.plusC && !hasOracle) {
    r.add(f, 'es una antiderivada (plusC) pero el problema no declara oráculo: añade oracle { kind: \'antiderivative\', f } (con `part` si es multi)');
  }
}

/**
 * Valida una respuesta: forma, texto visible, autoconsistencia y rechazo de errores.
 * @param oracleParts partes (de un multi) que tienen oráculo.
 */
export function validateAnswer(r: Reporter, field: string, a: AnswerSpec, opts: AnswerOpts = {}, oracleParts: Set<number> = new Set()): void {
  if (!a || typeof a !== 'object' || !KINDS.has((a as { kind: string }).kind)) {
    r.add(field, `respuesta inválida o de tipo desconocido (${short(a)})`);
    return;
  }
  if (a.kind === 'multi') {
    checkMulti(r, field, a, opts, oracleParts);
    return;
  }
  if (!shapeSimple(r, field, a)) return;
  if (opts.top) checkAntiOracle(r, field, a, !!opts.hasOracle);
  if (r.engineOn) runEngineChecks(r, field, a);
}

/** Para las respuestas de los pasos guiados (`ask`): no se exige oráculo. */
export function validateAskAnswer(r: Reporter, field: string, a: AnswerSpec): void {
  if (a && (a as { kind?: string }).kind === 'multi') {
    r.add(field, 'la pregunta guiada (ask) no admite respuestas multi');
    return;
  }
  validateAnswer(r, field, a, { top: false });
}

