import { it, expect } from 'vitest';
import { loadTopic } from '@/content/registry';
import { createRng, SPECIAL_ANGLES } from '@/core/gen';
import { compile, evaluate } from '@/core/math';

void SPECIAL_ANGLES;

/** Raíces de f en [0, 2π) por búsqueda numérica (cambios de signo y mínimos de |f|). */
function roots(f: (x: number) => number): number[] {
  const N = 40000;
  const out: number[] = [];
  const h = (2 * Math.PI) / N;
  let prev = f(0);
  let prevPrev = NaN;
  for (let i = 1; i <= N; i++) {
    const x = i * h;
    const y = i === N ? NaN : f(x);
    if (Number.isFinite(prev) && Number.isFinite(y) && prev * y < 0 && Math.abs(prev) < 50 && Math.abs(y) < 50) {
      let a = (i - 1) * h;
      let b = x;
      for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2;
        if (f(a) * f(m) <= 0) b = m;
        else a = m;
      }
      out.push((a + b) / 2);
    } else if (Number.isFinite(prev) && Math.abs(prev) < 1e-9 && (i - 1) * h < 2 * Math.PI - 1e-9) {
      // raíz exacta o doble en un nodo
      if (!(Number.isFinite(prevPrev) && Math.abs(prevPrev) < 1e-9)) out.push((i - 1) * h);
    }
    prevPrev = prev;
    prev = y;
  }
  const uniq: number[] = [];
  for (const r of out.sort((a, b) => a - b)) if (!uniq.length || Math.abs(r - uniq[uniq.length - 1]!) > 1e-4) uniq.push(r);
  return uniq;
}

it('raíces completas', async () => {
  const ids = (process.env.IDS ?? '').split(',').filter(Boolean);
  const problems: string[] = [];
  let checked = 0;
  for (const id of ids) {
    const topic = await loadTopic(id);
    for (const level of [1, 2, 3] as const) {
      for (const variant of topic.variants) {
        for (let seed = 1; seed <= 60; seed++) {
          const p = topic.generate(createRng(seed * 7 + level), { level, variant });
          const orc = Array.isArray(p.oracle) ? p.oracle[0] : p.oracle;
          if (p.answer.kind !== 'set') continue;
          const a = p.answer;
          let lhs: string, rhs: string;
          if (orc && orc.kind === 'roots') {
            lhs = orc.lhs;
            rhs = orc.rhs ?? '0';
          } else if (a.values.length === 0) {
            continue;
          } else {
            problems.push(`${id} ${variant} L${level} s${seed}: sin oráculo roots: ${p.statement.slice(0, 80)}`);
            continue;
          }
          const f = compile(`(${lhs})-(${rhs})`, ['x']);
          const found = roots((x) => f(x));
          const given = a.values.map((v) => evaluate(v)).sort((x, y) => x - y);
          checked++;
          const same = found.length === given.length && found.every((x, i) => Math.abs(x - given[i]!) < 1e-3);
          if (!same) problems.push(`${id} ${variant} L${level} s${seed}: ${p.statement.slice(0, 160)}\n   buscadas ${found.map((x) => (x / Math.PI).toFixed(4)).join(' ')} | dadas ${given.map((x) => (x / Math.PI).toFixed(4)).join(' ')}`);
        }
      }
    }
  }
  process.stdout.write(`\ncomprobados: ${checked}, problemas: ${problems.length}\n${problems.slice(0, 25).join('\n')}\n`);
  expect(problems.length).toBe(0);
}, 600000);
