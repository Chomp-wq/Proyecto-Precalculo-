import { it } from 'vitest';
import { evaluate } from '@/content/kit';
import { sinCosDeg, tanDeg, Alg } from '@/content/trig-analitica/_trig-analitica-a';
it('alg', () => {
  const o = (s: string) => process.stdout.write(s + '\n');
  let bad = 0;
  for (let d = -360; d <= 720; d += 15) {
    const { sin, cos } = sinCosDeg(d);
    const rs = Math.sin(d * Math.PI / 180), rc = Math.cos(d * Math.PI / 180);
    if (Math.abs(sin.toNumber() - rs) > 1e-9 || Math.abs(cos.toNumber() - rc) > 1e-9) { bad++; o(`BAD ${d}`); }
    for (const v of [sin, cos, tanDeg(d)]) if (v) {
      const e = v.toExpr();
      if (Math.abs(evaluate(e) - v.toNumber()) > 1e-9) { bad++; o(`EXPR ${d} ${e}`); }
    }
  }
  o('bad ' + bad);
  for (const d of [15, 75, 105, 165, 195, 255, 285, 345, 30, 150, 210, 120]) {
    const t = tanDeg(d);
    o(`${d}: sin ${sinCosDeg(d).sin.toLatex()} | ${sinCosDeg(d).sin.toExpr()}   cos ${sinCosDeg(d).cos.toExpr()}   tan ${t?.toLatex()} | ${t?.toExpr()}`);
  }
});
