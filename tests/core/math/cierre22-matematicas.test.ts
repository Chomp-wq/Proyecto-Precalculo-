/* Cierre 2.2: la forma 'algebraic' y las respuestas copiadas del enunciado. */
import { describe, expect, it } from 'vitest';
import { glyphsOf } from '@/content-ui/input/display';
import cociente from '@/content/funciones/cociente-diferencias';
import dominio from '@/content/racionales-alg/dominio-simplificar';
import compuestas from '@/content/racionales-alg/fracciones-compuestas';
import producto from '@/content/racionales-alg/multiplicar-dividir';
import suma from '@/content/racionales-alg/sumar-restar';
import composicion from '@/content/trig-funciones/composicion-inversas';
import leyes from '@/content/exponenciales/leyes-logaritmos';
import type { AnswerSpec, ExprAnswer, Level, Problem } from '@/core/types';
import { createRng } from '@/core/gen';
import { checkAnswer, parse, toExpr } from '@/core/math';
import type { Node } from '@/core/math/ast';

const check = (spec: AnswerSpec, a: string) => checkAnswer(spec, a);
const alg = (expr: string): AnswerSpec => ({ kind: 'expr', expr, form: 'algebraic' });

/* ---------------- Escrituras equivalentes de una misma respuesta ---------------- */

type Mono = Map<string, number>;
/** Desarrolla un polinomio (divisiones solo entre números); null si no lo es. */
function expand(n: Node): Mono | null {
  const mul = (a: Mono, b: Mono): Mono => {
    const out: Mono = new Map();
    for (const [ka, ca] of a) {
      for (const [kb, cb] of b) {
        const k = [...ka.split(' '), ...kb.split(' ')].filter(Boolean).sort().join(' ');
        out.set(k, (out.get(k) ?? 0) + ca * cb);
      }
    }
    return out;
  };
  const one = (c: number, k = ''): Mono => new Map([[k, c]]);
  if (n.k === 'num') return one(n.v);
  if (n.k === 'var') return one(1, n.name);
  if (n.k === 'neg') {
    const a = expand(n.a);
    return a && mul(one(-1), a);
  }
  if (n.k !== 'bin') return null;
  const a = expand(n.a);
  const b = expand(n.b);
  if (!a || !b) return null;
  if (n.op === '+' || n.op === '-') {
    const out: Mono = new Map(a);
    for (const [k, c] of b) out.set(k, (out.get(k) ?? 0) + (n.op === '+' ? c : -c));
    return out;
  }
  if (n.op === '*') return mul(a, b);
  const c = b.get('');
  if (b.size !== 1 || c === undefined || c === 0) return null;
  if (n.op === '/') return mul(a, one(1 / c));
  let out = one(1);
  for (let i = 0; i < c; i++) out = mul(out, a);
  return out;
}

function expanded(n: Node): string[] {
  const m = expand(n);
  if (!m) return [];
  const terms = [...m].filter(([, c]) => Math.abs(c) > 1e-9);
  if (terms.some(([, c]) => !Number.isInteger(c))) return [];
  const show = ([k, c]: [string, number]): string => {
    const vars = k.split(' ').filter(Boolean);
    const body = [...new Set(vars)].map((x) => {
      const e = vars.filter((y) => y === x).length;
      return e === 1 ? x : `${x}^${e}`;
    }).join('*');
    return body ? `${c}*${body}` : `${c}`;
  };
  const join = (ts: [string, number][]): string => ts.map(show).join(' + ').replaceAll('+ -', '- ') || '0';
  return [join(terms), join([...terms].reverse())];
}

/** Reordena sumandos y factores y reparte el signo de todas las maneras sencillas. */
function rewrite(n: Node, mode: number): Node {
  if (n.k === 'neg') return { k: 'neg', a: rewrite(n.a, mode) };
  if (n.k !== 'bin') return n;
  const a = rewrite(n.a, mode);
  const b = rewrite(n.b, mode);
  if (n.op === '+' && mode & 1) return { k: 'bin', op: '+', a: b, b: a };
  if (n.op === '-' && mode & 1) return { k: 'bin', op: '+', a: { k: 'neg', a: b }, b: a };
  if (n.op === '*' && mode & 2) return { k: 'bin', op: '*', a: b, b: a };
  return { k: 'bin', op: n.op, a, b };
}

function writings(expr: string): string[] {
  const n = parse(expr);
  const out = new Set<string>([expr]);
  for (let mode = 0; mode < 4; mode++) {
    const t = toExpr(rewrite(n, mode));
    out.add(t);
    out.add(`-(-(${t}))`);
    out.add(`(-1)*(-(${t}))`);
    out.add(`(2*(${t}))/2`);
    out.add(`(1/2)*(${t})*2`);
  }
  for (const e of expanded(n)) out.add(e);
  return [...out];
}

/* ---------------- Recorrido de los ejercicios ---------------- */

const TOPICS = { dominio, compuestas, producto, suma, cociente, composicion, leyes };
const LEVELS: Level[] = [1, 2, 3];

function problems(seeds: number): { id: string; p: Problem }[] {
  const out: { id: string; p: Problem }[] = [];
  for (const [name, t] of Object.entries(TOPICS)) {
    for (const variant of t.variants ?? []) {
      for (const level of LEVELS) {
        for (let seed = 1; seed <= seeds; seed++) {
          out.push({ id: `${name}/${variant}/${level}/${seed}`, p: t.generate(createRng(seed), { level, variant }) });
        }
      }
    }
  }
  return out;
}

const parts = (a: AnswerSpec): AnswerSpec[] => (a.kind === 'multi' ? a.parts.map((x) => x.answer) : [a]);
const specsOf = (p: Problem): ExprAnswer[] =>
  [p.answer, ...p.solution.flatMap((s) => (s.ask ? [s.ask.answer] : []))].flatMap(parts).filter((a): a is ExprAnswer => a.kind === 'expr');

describe('forma algebraic', () => {
  it('rechaza copias del enunciado y fracciones apiladas', () => {
    expect(check(alg('x + 1'), '(((x+1)(x-5))/((x+2)(x-5)))*(x+2)').verdict).toBe('almost');
    expect(check(alg('x + 1'), '(x+1)(x-5)(x-5)^(-1)').verdict).toBe('almost');
    expect(check(alg('(x-4)(x+h-4)'), '(-3h)/(3/(x+h-4) - 3/(x-4))').verdict).toBe('almost');
    expect(check(alg('(x+1)/(x-2)'), '1/((x-2)/(x+1))')).toMatchObject({ verdict: 'almost', message: expect.stringMatching(/^Falta un paso/) });
  });
  it('no molesta a escrituras normales', () => {
    for (const a of ['x/2 + x/2 + 1', '(x+1)/2*2', '0.5(2x+2)']) expect(check(alg('x + 1'), a).verdict).toBe('correct');
    for (const a of ['(x+1)/(x-2)', '-(x+1)/(2-x)', '(x+1)(x-2)^(-1)', 'x/(x-2) + 1/(x-2)', '1 + 3/(x-2)']) {
      expect([a, check(alg('(x+1)/(x-2)'), a).verdict]).toEqual([a, 'correct']);
    }
    // Si la modelo trae una fracción dentro de otra, el alumno también puede.
    expect(check(alg('1/(1 + 1/x)'), '1/(1/x + 1)').verdict).toBe('correct');
  });

  it('factored: multiplicar y dividir el enunciado por lo mismo no factoriza', () => {
    const f: AnswerSpec = { kind: 'expr', expr: '(x+4)(x-4)', form: 'factored' };
    for (const a of ['((x^2-16)*(x+9))/(x+9)', '(x^2-16)*(x+9)*(x+9)^(-1)', '(x^2-16)*x/x']) {
      expect([a, check(f, a).verdict]).toEqual([a, 'almost']);
    }
    for (const a of ['(x-4)(x+4)', '-(4-x)(x+4)']) expect([a, check(f, a).verdict]).toEqual([a, 'correct']);
  });

  it('el numerador que se reduce a un múltiplo de h acepta 1h y h/1, y no la copia', () => {
    for (let seed = 1; seed <= 10; seed++) {
      for (const variant of ['raiz', 'racional']) {
        const ask = cociente.generate(createRng(seed), { level: 1, variant }).solution.find((s) => s.ask)!.ask!;
        const spec = ask.answer as ExprAnswer;
        for (const a of [`1*(${spec.expr})`, `(${spec.expr})/1`]) expect([a, check(spec, a).verdict]).toEqual([a, 'correct']);
        const copy = /reduce \$(.*)\$\?/.exec(ask.prompt)?.[1];
        if (copy) expect(check(spec, copy).verdict).not.toBe('correct');
      }
    }
  });

  it('miles de respuestas equivalentes siguen valiendo', () => {
    let n = 0;
    const bad: string[] = [];
    for (const { id, p } of problems(8)) {
      for (const spec of specsOf(p)) {
        if (spec.form !== 'algebraic') continue;
        const free: ExprAnswer = { ...spec, form: undefined };
        for (const a of writings(spec.expr)) {
          // Solo cuenta lo que ya era correcto sin exigir forma.
          if (check(free, a).verdict !== 'correct') continue;
          n++;
          if (check(spec, a).verdict !== 'correct') bad.push(`${id}: ${spec.expr} | ${a}`);
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(n).toBeGreaterThan(5000);
  }, 120_000);

  it('el enunciado envuelto en su operación inversa nunca es correcto', () => {
    let n = 0;
    const bad: string[] = [];
    for (const { id, p } of problems(25)) {
      if (id.startsWith('composicion') || id.startsWith('leyes')) continue;
      const answers = parts(p.answer);
      for (const o of p.oracle ? [p.oracle].flat() : []) {
        if (o.kind !== 'equiv') continue;
        const spec = answers[o.part ?? 0]!;
        if (spec.kind !== 'expr') continue;
        n++;
        if (check(spec, o.expr).verdict === 'correct') bad.push(`${id}: ${o.expr}`);
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(n).toBeGreaterThan(1000);
  }, 120_000);

  it('en las preguntas por paso tampoco vale copiar lo que se pregunta', () => {
    const bad: string[] = [];
    let n = 0;
    for (const { id, p } of problems(15)) {
      if (!/^(cociente\/raiz|producto\/(dividir|dividir-restricciones))\//.test(id)) continue;
      for (const s of p.solution) {
        const a = s.ask?.answer;
        if (!s.ask || a?.kind !== 'expr') continue;
        const reduce = /A qué se reduce \$(.*)\$\?/.exec(s.ask.prompt);
        const recip = /recíproco de \$/.test(s.ask.prompt);
        const m = recip ? parse(a.expr) : null;
        const copy = reduce ? reduce[1]! : m?.k === 'bin' && m.op === '/' ? `1/((${toExpr(m.b)})/(${toExpr(m.a)}))` : null;
        if (!copy) continue;
        n++;
        if (check(a, copy).verdict === 'correct') bad.push(`${id}: ${copy}`);
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(n).toBeGreaterThan(50);
  });
});

describe('preguntas por paso', () => {
  it('dicen a qué numerador o resultado se refieren', () => {
    const prompts = (t: typeof cociente, variant: string): string =>
      t.generate(createRng(3), { level: 2, variant }).solution.map((s) => s.ask?.prompt ?? '').join(' ');
    expect(prompts(cociente, 'sustituir')).toContain('$f(x + h) - f(x)$ ya simplificado');
    expect(prompts(cociente, 'racional')).toContain('fracción ya combinada');
    expect(prompts(compuestas, 'monomios')).toContain('multiplicar por el MCD');
  });
});

describe('teclado', () => {
  it('asen( y asenh( se ven como arcsen y arcsenh', () => {
    expect(glyphsOf('asen(x)').map((g) => g.label).join('')).toBe('arcsen(x)');
    expect(glyphsOf('asenh(x)').map((g) => g.label).join('')).toBe('arcsenh(x)');
  });
});
