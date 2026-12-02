/**
 * Despejar una variable en una fórmula con varias literales.
 */
import { defineTopic, r, ans, step, graph, table, evaluate } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['formula-conocida', 'una-ocurrencia', 'varias-ocurrencias'] as const;
type Variant = (typeof VARIANTS)[number];

/** Paso: texto, resultado (LaTeX) y, opcionalmente, una pregunta [enunciado, respuesta en sintaxis del motor]. */
type S = [text: string, math: string, ask?: [prompt: string, expr: string]];

interface Tpl {
  /** Fórmula en LaTeX. */
  tex: string;
  /** Lados de la fórmula en sintaxis del motor. */
  lhs: string;
  rhs: string;
  /** Despeje correcto y una forma equivalente escrita de otro modo (para el oráculo). */
  sol: string;
  alt: string;
  steps: S[];
  hints: string[];
  /** Aviso extra para el enunciado. */
  note?: string;
}

/** Comprueba numéricamente (con valores positivos) que `sol` despeja de verdad la fórmula. */
function selfCheck(t: Tpl, target: string, vars: string[]): void {
  for (let k = 1; k <= 3; k++) {
    const env: Record<string, number> = {};
    vars.forEach((v, i) => {
      env[v] = 1.3 + 0.7 * i + 0.45 * k + ((i * k) % 3) * 0.21;
    });
    const value = evaluate(t.sol, env);
    const alt = evaluate(t.alt, env);
    const full = { ...env, [target]: value };
    const l = evaluate(t.lhs, full);
    const rr = evaluate(t.rhs, full);
    const tol = 1e-8 * Math.max(1, Math.abs(l), Math.abs(rr));
    if (!Number.isFinite(value) || Math.abs(l - rr) > tol) {
      throw new Error(`despejar: «${t.sol}» no despeja ${target} en ${t.lhs} = ${t.rhs} (${l} ≠ ${rr})`);
    }
    if (Math.abs(alt - value) > 1e-8 * Math.max(1, Math.abs(value))) {
      throw new Error(`despejar: la forma alternativa «${t.alt}» no coincide con «${t.sol}»`);
    }
  }
}

function toProblem(variant: Variant, t: Tpl, target: string, vars: string[], level: Level): Problem {
  selfCheck(t, target, vars);
  const solution: SolutionStep[] = t.steps.map(([text, math, ask]) =>
    step(text, math, ask ? { prompt: ask[0], answer: ans.expr(ask[1]) } : undefined),
  );
  return {
    variant,
    statement: r`Despeja $${target}$ en la fórmula $${t.tex}$. Escribe la expresión que es igual a $${target}$.${t.note ? ` ${t.note}` : ''}`,
    answer: ans.expr(t.sol),
    oracle: { kind: 'equiv', expr: t.alt },
    seconds: level === 1 ? 50 : level === 2 ? 80 : 120,
    hints: t.hints,
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: fórmulas conocidas                                             */
/* -------------------------------------------------------------------------- */

interface Known {
  name: string;
  tex: string;
  lhs: string;
  rhs: string;
  /** Nivel de dificultad propio de la fórmula. */
  lv: 1 | 2 | 3;
  vars: string[];
  targets: { v: string; sol: string; alt: string; steps: S[]; hints: string[]; note?: string }[];
}

const KNOWN: Known[] = [
  {
    name: 'el área de un triángulo',
    tex: r`A = \frac{1}{2}bh`,
    lhs: 'A',
    rhs: 'b*h/2',
    lv: 1,
    vars: ['A', 'b', 'h'],
    targets: [
      {
        v: 'b',
        sol: '2*A/h',
        alt: 'A/(h/2)',
        steps: [
          [r`Multiplica ambos lados por $2$ para quitar la fracción.`, r`2A = bh`, [r`¿A qué es igual $bh$?`, '2*A']],
          [r`Divide ambos lados entre $h$ (que no es cero) para dejar $b$ sola.`, r`b = \frac{2A}{h}`],
        ],
        hints: [r`Primero elimina el denominador $2$ multiplicando ambos lados.`, r`$b$ está multiplicada por $h$: deshaz esa multiplicación dividiendo.`],
      },
      {
        v: 'h',
        sol: '2*A/b',
        alt: 'A/(b/2)',
        steps: [
          [r`Multiplica ambos lados por $2$ para quitar la fracción.`, r`2A = bh`, [r`¿A qué es igual $bh$?`, '2*A']],
          [r`Divide ambos lados entre $b$ (que no es cero) para dejar $h$ sola.`, r`h = \frac{2A}{b}`],
        ],
        hints: [r`Primero elimina el denominador $2$ multiplicando ambos lados.`, r`$h$ está multiplicada por $b$: deshaz esa multiplicación dividiendo.`],
      },
    ],
  },
  {
    name: 'el perímetro de un rectángulo de largo $L$ y ancho $W$',
    tex: r`P = 2L + 2W`,
    lhs: 'P',
    rhs: '2*L + 2*W',
    lv: 1,
    vars: ['P', 'L', 'W'],
    targets: [
      {
        v: 'W',
        sol: '(P - 2*L)/2',
        alt: 'P/2 - L',
        steps: [
          [r`Resta $2L$ en ambos lados para dejar solo el término con $W$.`, r`P - 2L = 2W`, [r`¿A qué es igual $2W$?`, 'P - 2*L']],
          [r`Divide ambos lados entre $2$. Divide **todo** el lado izquierdo.`, r`W = \frac{P - 2L}{2}`],
        ],
        hints: [r`Empieza por pasar $2L$ al otro lado, con la operación contraria.`, r`Al dividir entre $2$, el $2$ divide a toda la expresión $P - 2L$.`],
      },
      {
        v: 'L',
        sol: '(P - 2*W)/2',
        alt: 'P/2 - W',
        steps: [
          [r`Resta $2W$ en ambos lados para dejar solo el término con $L$.`, r`P - 2W = 2L`, [r`¿A qué es igual $2L$?`, 'P - 2*W']],
          [r`Divide ambos lados entre $2$. Divide **todo** el lado izquierdo.`, r`L = \frac{P - 2W}{2}`],
        ],
        hints: [r`Empieza por pasar $2W$ al otro lado, con la operación contraria.`, r`Al dividir entre $2$, el $2$ divide a toda la expresión $P - 2W$.`],
      },
    ],
  },
  {
    name: 'la distancia recorrida a velocidad constante',
    tex: r`d = vt`,
    lhs: 'd',
    rhs: 'v*t',
    lv: 1,
    vars: ['d', 'v', 't'],
    targets: [
      {
        v: 't',
        sol: 'd/v',
        alt: 'd*v^(-1)',
        steps: [
          [r`En la fórmula, $t$ está **multiplicada** por $v$. La operación contraria de multiplicar es dividir.`, r`d = v \cdot t`],
          [r`Divide ambos lados entre $v$ (que no es cero) para dejar $t$ sola.`, r`t = \frac{d}{v}`],
        ],
        hints: [r`¿Qué operación hay entre $v$ y $t$? Usa la contraria en ambos lados.`],
      },
      {
        v: 'v',
        sol: 'd/t',
        alt: 'd*t^(-1)',
        steps: [
          [r`En la fórmula, $v$ está **multiplicada** por $t$. La operación contraria de multiplicar es dividir.`, r`d = v \cdot t`],
          [r`Divide ambos lados entre $t$ (que no es cero) para dejar $v$ sola.`, r`v = \frac{d}{t}`],
        ],
        hints: [r`¿Qué operación hay entre $v$ y $t$? Usa la contraria en ambos lados.`],
      },
    ],
  },
  {
    name: 'la velocidad final con aceleración constante',
    tex: r`v = u + at`,
    lhs: 'v',
    rhs: 'u + a*t',
    lv: 1,
    vars: ['v', 'u', 'a', 't'],
    targets: [
      {
        v: 't',
        sol: '(v - u)/a',
        alt: 'v/a - u/a',
        steps: [
          [r`Resta $u$ en ambos lados para aislar el término con $t$.`, r`v - u = at`, [r`¿A qué es igual $at$?`, 'v - u']],
          [r`$t$ está multiplicada por $a$: divide ambos lados entre $a$ (que no es cero).`, r`t = \frac{v - u}{a}`],
        ],
        hints: [r`Primero quita lo que se suma, después lo que multiplica.`, r`La resta de $u$ ya no estorba cuando aíslas $at$; luego divide entre $a$.`],
      },
      {
        v: 'a',
        sol: '(v - u)/t',
        alt: 'v/t - u/t',
        steps: [
          [r`Resta $u$ en ambos lados para aislar el término con $a$.`, r`v - u = at`, [r`¿A qué es igual $at$?`, 'v - u']],
          [r`$a$ está multiplicada por $t$: divide ambos lados entre $t$ (que no es cero).`, r`a = \frac{v - u}{t}`],
        ],
        hints: [r`Primero quita lo que se suma, después lo que multiplica.`, r`La resta de $u$ ya no estorba cuando aíslas $at$; luego divide entre $t$.`],
      },
      {
        v: 'u',
        sol: 'v - a*t',
        alt: 'v - t*a',
        steps: [
          [r`En el lado derecho, $u$ está **sumada** con el término $at$, que no contiene a $u$.`, r`v = u + at`],
          [r`Resta $at$ en ambos lados para dejar $u$ sola.`, r`u = v - at`],
        ],
        hints: [r`$u$ no está multiplicada por nada: solo hay que pasar $at$ al otro lado.`],
      },
    ],
  },
  {
    name: 'el interés simple',
    tex: r`I = Prt`,
    lhs: 'I',
    rhs: 'P*r*t',
    lv: 1,
    vars: ['I', 'P', 'r', 't'],
    targets: [
      {
        v: 'r',
        sol: 'I/(P*t)',
        alt: 'I/P/t',
        steps: [
          [r`En $I = Prt$, $r$ está multiplicada por $P$ y por $t$: son dos multiplicaciones a la vez.`, r`I = (Pt)\,r`],
          [r`Divide ambos lados entre $Pt$ (que no es cero) para dejar $r$ sola.`, r`r = \frac{I}{Pt}`],
        ],
        hints: [r`Hay que deshacer dos multiplicaciones a la vez: divide entre el producto completo.`],
      },
      {
        v: 'P',
        sol: 'I/(r*t)',
        alt: 'I/r/t',
        steps: [
          [r`En $I = Prt$, $P$ está multiplicada por $r$ y por $t$: son dos multiplicaciones a la vez.`, r`I = (rt)\,P`],
          [r`Divide ambos lados entre $rt$ (que no es cero) para dejar $P$ sola.`, r`P = \frac{I}{rt}`],
        ],
        hints: [r`Hay que deshacer dos multiplicaciones a la vez: divide entre el producto completo.`],
      },
      {
        v: 't',
        sol: 'I/(P*r)',
        alt: 'I/P/r',
        steps: [
          [r`En $I = Prt$, $t$ está multiplicada por $P$ y por $r$: son dos multiplicaciones a la vez.`, r`I = (Pr)\,t`],
          [r`Divide ambos lados entre $Pr$ (que no es cero) para dejar $t$ sola.`, r`t = \frac{I}{Pr}`],
        ],
        hints: [r`Hay que deshacer dos multiplicaciones a la vez: divide entre el producto completo.`],
      },
    ],
  },
  {
    name: 'la recta con pendiente $m$ e intersección $b$',
    tex: r`y = mx + b`,
    lhs: 'y',
    rhs: 'm*x + b',
    lv: 1,
    vars: ['y', 'm', 'x', 'b'],
    targets: [
      {
        v: 'x',
        sol: '(y - b)/m',
        alt: 'y/m - b/m',
        steps: [
          [r`Resta $b$ en ambos lados.`, r`y - b = mx`, [r`¿A qué es igual $mx$?`, 'y - b']],
          [r`Divide ambos lados entre $m$ (que no es cero).`, r`x = \frac{y - b}{m}`],
        ],
        hints: [r`Primero pasa $b$ restando; después divide entre $m$.`],
      },
      {
        v: 'm',
        sol: '(y - b)/x',
        alt: 'y/x - b/x',
        steps: [
          [r`Resta $b$ en ambos lados.`, r`y - b = mx`, [r`¿A qué es igual $mx$?`, 'y - b']],
          [r`Divide ambos lados entre $x$ (que no es cero).`, r`m = \frac{y - b}{x}`],
        ],
        hints: [r`Primero pasa $b$ restando; después divide entre $x$.`],
      },
    ],
  },
  {
    name: 'la conversión de grados Celsius a Fahrenheit',
    tex: r`F = \frac{9}{5}C + 32`,
    lhs: 'F',
    rhs: '(9/5)*C + 32',
    lv: 2,
    vars: ['F', 'C'],
    targets: [
      {
        v: 'C',
        sol: '5*(F - 32)/9',
        alt: '5*F/9 - 160/9',
        steps: [
          [r`Resta $32$ en ambos lados para aislar el término con $C$.`, r`F - 32 = \frac{9}{5}C`, [r`¿A qué es igual $\frac{9}{5}C$?`, 'F - 32']],
          [r`Multiplica ambos lados por $\frac{5}{9}$, el inverso de $\frac{9}{5}$, para dejar $C$ sola.`, r`C = \frac{5}{9}(F - 32)`],
        ],
        hints: [r`Primero quita el $32$ que se suma.`, r`Para deshacer la multiplicación por $\frac{9}{5}$, multiplica por su inverso, $\frac{5}{9}$.`],
      },
    ],
  },
  {
    name: 'la conversión de grados Fahrenheit a Celsius',
    tex: r`C = \frac{5}{9}(F - 32)`,
    lhs: 'C',
    rhs: '(5/9)*(F - 32)',
    lv: 2,
    vars: ['C', 'F'],
    targets: [
      {
        v: 'F',
        sol: '9*C/5 + 32',
        alt: '(9*C + 160)/5',
        steps: [
          [r`Multiplica ambos lados por $\frac{9}{5}$, el inverso de $\frac{5}{9}$, para quitar el factor que multiplica al paréntesis.`, r`\frac{9}{5}C = F - 32`, [r`¿A qué es igual $F - 32$?`, '9*C/5']],
          [r`Suma $32$ en ambos lados.`, r`F = \frac{9}{5}C + 32`],
        ],
        hints: [r`Primero deshaz la multiplicación por $\frac{5}{9}$; el paréntesis no se toca todavía.`, r`Cuando $F - 32$ quede solo, suma $32$ en ambos lados.`],
      },
    ],
  },
  {
    name: 'el área de un trapecio con bases $a$ y $b$',
    tex: r`A = \frac{1}{2}(a + b)h`,
    lhs: 'A',
    rhs: '(a + b)*h/2',
    lv: 2,
    vars: ['A', 'a', 'b', 'h'],
    targets: [
      {
        v: 'b',
        sol: '2*A/h - a',
        alt: '(2*A - a*h)/h',
        steps: [
          [r`Multiplica ambos lados por $2$ para quitar la fracción.`, r`2A = (a + b)h`, [r`¿A qué es igual $(a + b)h$?`, '2*A']],
          [r`Divide ambos lados entre $h$ (que no es cero). Todavía queda $a$ sumada con $b$.`, r`\frac{2A}{h} = a + b`],
          [r`Resta $a$ en ambos lados para dejar $b$ sola.`, r`b = \frac{2A}{h} - a`],
        ],
        hints: [r`Elimina primero el $2$ del denominador y el factor $h$; no distribuyas si no hace falta.`, r`Cuando solo quede $a + b$, resta $a$.`],
      },
      {
        v: 'h',
        sol: '2*A/(a + b)',
        alt: 'A/((a + b)/2)',
        steps: [
          [r`Multiplica ambos lados por $2$ para quitar la fracción.`, r`2A = (a + b)h`, [r`¿A qué es igual $(a + b)h$?`, '2*A']],
          [r`Divide ambos lados entre $(a + b)$ (que no es cero). Se divide entre la suma completa.`, r`h = \frac{2A}{a + b}`],
        ],
        hints: [r`$h$ multiplica a toda la suma $(a + b)$: no hace falta distribuir.`, r`Divide entre el paréntesis completo.`],
      },
    ],
  },
  {
    name: 'el volumen de un cono',
    tex: r`V = \frac{1}{3}\pi r^2 h`,
    lhs: 'V',
    rhs: 'pi*r^2*h/3',
    lv: 2,
    vars: ['V', 'r', 'h'],
    targets: [
      {
        v: 'h',
        sol: '3*V/(pi*r^2)',
        alt: '3*V/pi/r^2',
        steps: [
          [r`Multiplica ambos lados por $3$ para quitar la fracción.`, r`3V = \pi r^2 h`, [r`¿A qué es igual $\pi r^2 h$?`, '3*V']],
          [r`Divide ambos lados entre $\pi r^2$ (que no es cero) para dejar $h$ sola.`, r`h = \frac{3V}{\pi r^2}`],
        ],
        hints: [r`Quita primero el denominador $3$.`, r`$h$ está multiplicada por $\pi r^2$: divide entre todo ese factor.`],
      },
    ],
  },
  {
    name: 'la energía cinética',
    tex: r`K = \frac{1}{2}mv^2`,
    lhs: 'K',
    rhs: 'm*v^2/2',
    lv: 2,
    vars: ['K', 'm', 'v'],
    targets: [
      {
        v: 'm',
        sol: '2*K/v^2',
        alt: 'K/(v^2/2)',
        steps: [
          [r`Multiplica ambos lados por $2$ para quitar la fracción.`, r`2K = mv^2`, [r`¿A qué es igual $mv^2$?`, '2*K']],
          [r`Divide ambos lados entre $v^2$ (que no es cero) para dejar $m$ sola.`, r`m = \frac{2K}{v^2}`],
        ],
        hints: [r`Quita primero el denominador $2$.`, r`$m$ está multiplicada por $v^2$: divide entre $v^2$ completo.`],
      },
    ],
  },
  {
    name: 'la cantidad acumulada con interés simple',
    tex: r`A = P + Prt`,
    lhs: 'A',
    rhs: 'P + P*r*t',
    lv: 3,
    vars: ['A', 'P', 'r', 't'],
    targets: [
      {
        v: 'P',
        sol: 'A/(1 + r*t)',
        alt: 'A/(1 + t*r)',
        steps: [
          [r`$P$ aparece en dos términos. Factoriza $P$ en el lado derecho.`, r`A = P(1 + rt)`],
          [r`Divide ambos lados entre $(1 + rt)$ (que no es cero) para dejar $P$ sola.`, r`P = \frac{A}{1 + rt}`],
        ],
        hints: [r`$P$ está en dos términos: no puedes despejarla sin antes juntarlos en uno solo.`, r`Saca $P$ como factor común y después divide.`],
      },
      {
        v: 'r',
        sol: '(A - P)/(P*t)',
        alt: '(A/P - 1)/t',
        steps: [
          [r`Resta $P$ en ambos lados para aislar el término que contiene a $r$.`, r`A - P = Prt`, [r`¿A qué es igual $Prt$?`, 'A - P']],
          [r`Divide ambos lados entre $Pt$ (que no es cero) para dejar $r$ sola.`, r`r = \frac{A - P}{Pt}`],
        ],
        hints: [r`Pasa el $P$ que está sumando al otro lado.`, r`Queda $r$ multiplicada por $P$ y por $t$: divide entre su producto.`],
      },
    ],
  },
  {
    name: 'el área total de un cilindro',
    tex: r`S = 2\pi r^2 + 2\pi rh`,
    lhs: 'S',
    rhs: '2*pi*r^2 + 2*pi*r*h',
    lv: 3,
    vars: ['S', 'r', 'h'],
    targets: [
      {
        v: 'h',
        sol: '(S - 2*pi*r^2)/(2*pi*r)',
        alt: 'S/(2*pi*r) - r',
        steps: [
          [r`Resta $2\pi r^2$ en ambos lados para aislar el término con $h$.`, r`S - 2\pi r^2 = 2\pi rh`, [r`¿A qué es igual $2\pi rh$?`, 'S - 2*pi*r^2']],
          [r`Divide ambos lados entre $2\pi r$ (que no es cero) para dejar $h$ sola. Divide **todo** el lado izquierdo.`, r`h = \frac{S - 2\pi r^2}{2\pi r}`],
        ],
        hints: [r`Pasa primero el término que no contiene a $h$ al otro lado.`, r`Divide la expresión completa $S - 2\pi r^2$ entre $2\pi r$.`],
      },
    ],
  },
  {
    name: 'la distancia con aceleración constante',
    tex: r`s = ut + \frac{1}{2}at^2`,
    lhs: 's',
    rhs: 'u*t + a*t^2/2',
    lv: 3,
    vars: ['s', 'u', 't', 'a'],
    targets: [
      {
        v: 'a',
        sol: '2*(s - u*t)/t^2',
        alt: '(2*s - 2*u*t)/t^2',
        steps: [
          [r`Resta $ut$ en ambos lados para aislar el término con $a$.`, r`s - ut = \frac{1}{2}at^2`, [r`¿A qué es igual $\frac{1}{2}at^2$?`, 's - u*t']],
          [r`Multiplica ambos lados por $2$ para quitar la fracción.`, r`2(s - ut) = at^2`],
          [r`Divide ambos lados entre $t^2$ (que no es cero) para dejar $a$ sola.`, r`a = \frac{2(s - ut)}{t^2}`],
        ],
        hints: [r`Primero pasa $ut$ al otro lado; después quita el denominador $2$.`, r`Al final divide entre $t^2$ toda la expresión $2(s - ut)$.`],
      },
    ],
  },
  {
    name: 'la distancia focal de una lente, con distancia al objeto $p$ y a la imagen $q$',
    tex: r`\frac{1}{f} = \frac{1}{p} + \frac{1}{q}`,
    lhs: '1/f',
    rhs: '1/p + 1/q',
    lv: 3,
    vars: ['f', 'p', 'q'],
    targets: [
      {
        v: 'q',
        sol: 'f*p/(p - f)',
        alt: '1/(1/f - 1/p)',
        steps: [
          [r`Resta $\frac{1}{p}$ en ambos lados para aislar $\frac{1}{q}$.`, r`\frac{1}{q} = \frac{1}{f} - \frac{1}{p}`],
          [r`Combina las fracciones del lado derecho con denominador común $fp$.`, r`\frac{1}{q} = \frac{p - f}{fp}`, [r`¿Cuál es el numerador de $\frac{1}{f} - \frac{1}{p}$ con denominador $fp$?`, 'p - f']],
          [r`Si dos fracciones son iguales, sus inversas también (con $p \neq f$). Invierte ambos lados.`, r`q = \frac{fp}{p - f}`],
        ],
        hints: [r`Deja $\frac{1}{q}$ sola en un lado y combina lo demás en una sola fracción.`, r`Invierte ambos lados al final.`],
        note: r`Supón que $p \neq f$.`,
      },
    ],
  },
];

function formulaConocida(rng: Rng, level: Level): Problem {
  const pool = KNOWN.filter((k) => (level === 1 ? k.lv === 1 : level === 2 ? k.lv <= 2 : k.lv >= 2));
  const k = rng.pick(pool);
  const t = rng.pick(k.targets);
  const tpl: Tpl = { tex: k.tex, lhs: k.lhs, rhs: k.rhs, sol: t.sol, alt: t.alt, steps: t.steps, hints: t.hints, note: t.note };
  const p = toProblem('formula-conocida', tpl, t.v, k.vars.filter((x) => x !== t.v), level);
  return {
    ...p,
    statement: r`En la fórmula que da ${k.name}, $${k.tex}$, despeja $${t.v}$. Escribe la expresión que es igual a $${t.v}$.${t.note ? ` ${t.note}` : ''}`,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 3: fórmulas genéricas con letras al azar                     */
/* -------------------------------------------------------------------------- */

const POOL = ['a', 'c', 'd', 'h', 'k', 'm', 'n', 'p', 'q', 'r', 's', 'u', 'v', 'w', 'x', 'y', 'z'];

type Gen = (rng: Rng, X: string, P: string, Q: string, R: string, S: string) => Tpl;

const UNA: { lv: Level[]; f: Gen }[] = [
  // P = Q X ± R
  {
    lv: [1, 2],
    f: (rng, X, P, Q, R) => {
      const num = rng.bool(0.5);
      const k = String(rng.int(2, 9));
      const co = num ? k : Q;
      const s = rng.sign();
      const moved = s > 0 ? `${P} - ${R}` : `${P} + ${R}`;
      const term = `${co}${X}`;
      return {
        tex: `${P} = ${term} ${s > 0 ? '+' : '-'} ${R}`,
        lhs: P,
        rhs: `${co}*${X} ${s > 0 ? '+' : '-'} ${R}`,
        sol: `(${moved})/${co}`,
        alt: s > 0 ? `${P}/${co} - ${R}/${co}` : `${P}/${co} + ${R}/${co}`,
        steps: [
          [
            r`${s > 0 ? 'Resta' : 'Suma'} $${R}$ en ambos lados para dejar solo el término con $${X}$.`,
            r`${moved} = ${term}`,
            [r`¿A qué es igual $${term}$?`, moved],
          ],
          [r`Divide ambos lados entre $${co}$${num ? '' : ' (que no es cero)'} para dejar $${X}$ sola. Divide **todo** el lado izquierdo.`, r`${X} = \frac{${moved}}{${co}}`],
        ],
        hints: [r`Primero deshaz la ${s > 0 ? 'suma' : 'resta'} de $${R}$; después la multiplicación por $${co}$.`, r`El orden es el inverso al que se construyó la fórmula: lo último que se hizo es lo primero que se deshace.`],
      };
    },
  },
  // P = Q / X + R
  {
    lv: [2, 3],
    f: (rng, X, P, Q, R) => {
      const s = rng.sign();
      const moved = s > 0 ? `${P} - ${R}` : `${P} + ${R}`;
      return {
        tex: `${P} = \\frac{${Q}}{${X}} ${s > 0 ? '+' : '-'} ${R}`,
        lhs: P,
        rhs: `${Q}/${X} ${s > 0 ? '+' : '-'} ${R}`,
        sol: `${Q}/(${moved})`,
        alt: `1/((${moved})/${Q})`,
        steps: [
          [r`${s > 0 ? 'Resta' : 'Suma'} $${R}$ en ambos lados para aislar la fracción.`, r`${moved} = \frac{${Q}}{${X}}`],
          [r`Multiplica ambos lados por $${X}$ para sacarla del denominador.`, r`${X}(${moved}) = ${Q}`, [r`¿A qué es igual $${X}(${moved})$?`, Q]],
          [r`Divide ambos lados entre $(${moved})$ (que no es cero) para dejar $${X}$ sola.`, r`${X} = \frac{${Q}}{${moved}}`],
        ],
        hints: [r`Aísla primero la fracción que contiene a $${X}$.`, r`$${X}$ está en el denominador: multiplica por $${X}$ para subirla.`],
        note: r`Supón que ninguna expresión por la que divides es cero.`,
      };
    },
  },
  // P = X / Q + R
  {
    lv: [2],
    f: (rng, X, P, Q, R) => {
      const s = rng.sign();
      const moved = s > 0 ? `${P} - ${R}` : `${P} + ${R}`;
      return {
        tex: `${P} = \\frac{${X}}{${Q}} ${s > 0 ? '+' : '-'} ${R}`,
        lhs: P,
        rhs: `${X}/${Q} ${s > 0 ? '+' : '-'} ${R}`,
        sol: `${Q}*(${moved})`,
        alt: s > 0 ? `${Q}*${P} - ${Q}*${R}` : `${Q}*${P} + ${Q}*${R}`,
        steps: [
          [r`${s > 0 ? 'Resta' : 'Suma'} $${R}$ en ambos lados para aislar la fracción.`, r`${moved} = \frac{${X}}{${Q}}`],
          [r`Multiplica ambos lados por $${Q}$. Multiplica **toda** la expresión del lado izquierdo.`, r`${X} = ${Q}(${moved})`],
        ],
        hints: [r`Pasa $${R}$ al otro lado primero.`, r`$${X}$ está dividida entre $${Q}$: deshaz esa división multiplicando.`],
      };
    },
  },
  // P = Q (X + R)
  {
    lv: [2],
    f: (rng, X, P, Q, R) => {
      const s = rng.sign();
      return {
        tex: `${P} = ${Q}(${X} ${s > 0 ? '+' : '-'} ${R})`,
        lhs: P,
        rhs: `${Q}*(${X} ${s > 0 ? '+' : '-'} ${R})`,
        sol: s > 0 ? `${P}/${Q} - ${R}` : `${P}/${Q} + ${R}`,
        alt: s > 0 ? `(${P} - ${Q}*${R})/${Q}` : `(${P} + ${Q}*${R})/${Q}`,
        steps: [
          [r`Divide ambos lados entre $${Q}$ (que no es cero); así el paréntesis queda solo y no hace falta distribuir.`, r`\frac{${P}}{${Q}} = ${X} ${s > 0 ? '+' : '-'} ${R}`, [r`¿A qué es igual $${X} ${s > 0 ? '+' : '-'} ${R}$?`, `${P}/${Q}`]],
          [r`${s > 0 ? 'Resta' : 'Suma'} $${R}$ en ambos lados para dejar $${X}$ sola.`, r`${X} = \frac{${P}}{${Q}} ${s > 0 ? '-' : '+'} ${R}`],
        ],
        hints: [r`Como $${Q}$ multiplica a todo el paréntesis, puedes dividir entre $${Q}$ primero.`, r`Después queda una ecuación de un solo paso.`],
      };
    },
  },
  // P = Q X / R
  {
    lv: [2],
    f: (_rng, X, P, Q, R) => ({
      tex: `${P} = \\frac{${Q}${X}}{${R}}`,
      lhs: P,
      rhs: `${Q}*${X}/${R}`,
      sol: `${P}*${R}/${Q}`,
      alt: `${P}/(${Q}/${R})`,
      steps: [
        [r`Multiplica ambos lados por $${R}$ para quitar el denominador.`, r`${P}${R} = ${Q}${X}`, [r`¿A qué es igual $${Q}${X}$?`, `${P}*${R}`]],
        [r`Divide ambos lados entre $${Q}$ (que no es cero) para dejar $${X}$ sola.`, r`${X} = \frac{${P}${R}}{${Q}}`],
      ],
      hints: [r`Empieza eliminando la fracción: multiplica ambos lados por el denominador.`, r`$${X}$ queda multiplicada por $${Q}$: divide entre $${Q}$.`],
    }),
  },
  // P = a/b X + R con números
  {
    lv: [2, 3],
    f: (rng, X, P, _Q, R) => {
      const pairs: [number, number][] = [[2, 3], [3, 2], [3, 4], [4, 3], [5, 2], [2, 5], [3, 5], [5, 3], [5, 4], [4, 5], [7, 2], [7, 3]];
      const [a, b] = rng.pick(pairs);
      const s = rng.sign();
      const moved = s > 0 ? `${P} - ${R}` : `${P} + ${R}`;
      return {
        tex: `${P} = \\frac{${a}}{${b}}${X} ${s > 0 ? '+' : '-'} ${R}`,
        lhs: P,
        rhs: `(${a}/${b})*${X} ${s > 0 ? '+' : '-'} ${R}`,
        sol: `${b}*(${moved})/${a}`,
        alt: `(${b}/${a})*(${moved})`,
        steps: [
          [r`${s > 0 ? 'Resta' : 'Suma'} $${R}$ en ambos lados para aislar el término con $${X}$.`, r`${moved} = \frac{${a}}{${b}}${X}`, [r`¿A qué es igual $\frac{${a}}{${b}}${X}$?`, moved]],
          [r`Multiplica ambos lados por $\frac{${b}}{${a}}$, el inverso de $\frac{${a}}{${b}}$, para dejar $${X}$ sola.`, r`${X} = \frac{${b}}{${a}}(${moved})`],
        ],
        hints: [r`Primero deshaz la ${s > 0 ? 'suma' : 'resta'} de $${R}$.`, r`Para deshacer la multiplicación por $\frac{${a}}{${b}}$, multiplica por su inverso.`],
      };
    },
  },
  // P = Q X^2, X > 0
  {
    lv: [3],
    f: (_rng, X, P, Q) => ({
      tex: `${P} = ${Q}${X}^{2}`,
      lhs: P,
      rhs: `${Q}*${X}^2`,
      sol: `sqrt(${P}/${Q})`,
      alt: `sqrt(${P})/sqrt(${Q})`,
      steps: [
        [r`Divide ambos lados entre $${Q}$ (que no es cero) para aislar $${X}^2$.`, r`\frac{${P}}{${Q}} = ${X}^2`, [r`¿A qué es igual $${X}^2$?`, `${P}/${Q}`]],
        [r`Saca la raíz cuadrada de ambos lados. Como $${X}$ es positiva, solo se toma la raíz positiva.`, r`${X} = \sqrt{\frac{${P}}{${Q}}}`],
      ],
      hints: [r`Aísla $${X}^2$ y luego deshaz el cuadrado con una raíz cuadrada.`, r`Como $${X} > 0$, no necesitas el signo $\pm$.`],
      note: r`Todas las letras representan números positivos.`,
    }),
  },
];

const VARIAS: { lv: Level[]; f: Gen }[] = [
  // Q X + R = S X + P
  {
    lv: [2, 3],
    f: (_rng, X, P, Q, R, S) => ({
      tex: `${Q}${X} + ${R} = ${S}${X} + ${P}`,
      lhs: `${Q}*${X} + ${R}`,
      rhs: `${S}*${X} + ${P}`,
      sol: `(${P} - ${R})/(${Q} - ${S})`,
      alt: `(${R} - ${P})/(${S} - ${Q})`,
      steps: [
        [r`Reúne los términos con $${X}$ a la izquierda y los demás a la derecha: resta $${S}${X}$ y resta $${R}$ en ambos lados.`, r`${Q}${X} - ${S}${X} = ${P} - ${R}`],
        [r`Factoriza $${X}$ en el lado izquierdo: así aparece una sola vez.`, r`${X}(${Q} - ${S}) = ${P} - ${R}`, [r`¿Qué expresión multiplica a $${X}$?`, `${Q} - ${S}`]],
        [r`Divide ambos lados entre $(${Q} - ${S})$ (que no es cero).`, r`${X} = \frac{${P} - ${R}}{${Q} - ${S}}`],
      ],
      hints: [r`$${X}$ aparece a los dos lados: llévalas todas al mismo lado.`, r`Cuando $${X}$ esté en dos términos, sácala como factor común.`],
      note: r`Supón que $${Q} \neq ${S}$.`,
    }),
  },
  // P = Q X + R X
  {
    lv: [2],
    f: (rng, X, P, Q, R) => {
      const s = rng.sign();
      const op = s > 0 ? '+' : '-';
      return {
        tex: `${P} = ${Q}${X} ${op} ${R}${X}`,
        lhs: P,
        rhs: `${Q}*${X} ${op} ${R}*${X}`,
        sol: `${P}/(${Q} ${op} ${R})`,
        alt: `1/((${Q} ${op} ${R})/${P})`,
        steps: [
          [r`$${X}$ aparece en dos términos: factorízala.`, r`${P} = ${X}(${Q} ${op} ${R})`],
          [r`Divide ambos lados entre $(${Q} ${op} ${R})$ (que no es cero) para dejar $${X}$ sola.`, r`${X} = \frac{${P}}{${Q} ${op} ${R}}`],
        ],
        hints: [r`No puedes despejar $${X}$ mientras esté en dos términos: sácala como factor común.`, r`Después divide entre todo el paréntesis.`],
        note: r`Supón que $${Q} ${op} ${R} \neq 0$.`,
      };
    },
  },
  // P (X + Q) = R X + S
  {
    lv: [3],
    f: (_rng, X, P, Q, R, S) => ({
      tex: `${P}(${X} + ${Q}) = ${R}${X} + ${S}`,
      lhs: `${P}*(${X} + ${Q})`,
      rhs: `${R}*${X} + ${S}`,
      sol: `(${S} - ${P}*${Q})/(${P} - ${R})`,
      alt: `(${P}*${Q} - ${S})/(${R} - ${P})`,
      steps: [
        [r`Distribuye $${P}$ en el paréntesis.`, r`${P}${X} + ${P}${Q} = ${R}${X} + ${S}`],
        [r`Reúne los términos con $${X}$ a la izquierda y los demás a la derecha.`, r`${P}${X} - ${R}${X} = ${S} - ${P}${Q}`],
        [r`Factoriza $${X}$ en el lado izquierdo.`, r`${X}(${P} - ${R}) = ${S} - ${P}${Q}`, [r`¿Qué expresión multiplica a $${X}$?`, `${P} - ${R}`]],
        [r`Divide ambos lados entre $(${P} - ${R})$ (que no es cero).`, r`${X} = \frac{${S} - ${P}${Q}}{${P} - ${R}}`],
      ],
      hints: [r`Distribuye primero para ver todos los términos con $${X}$.`, r`Junta los términos con $${X}$, factoriza y divide.`],
      note: r`Supón que $${P} \neq ${R}$.`,
    }),
  },
  // P = (Q X + R) / (S X)
  {
    lv: [3],
    f: (_rng, X, P, Q, R, S) => ({
      tex: `${P} = \\frac{${Q}${X} + ${R}}{${S}${X}}`,
      lhs: P,
      rhs: `(${Q}*${X} + ${R})/(${S}*${X})`,
      sol: `${R}/(${P}*${S} - ${Q})`,
      alt: `-${R}/(${Q} - ${P}*${S})`,
      steps: [
        [r`Multiplica ambos lados por $${S}${X}$ para quitar el denominador.`, r`${P}${S}${X} = ${Q}${X} + ${R}`],
        [r`Reúne los términos con $${X}$ a la izquierda: resta $${Q}${X}$ en ambos lados.`, r`${P}${S}${X} - ${Q}${X} = ${R}`],
        [r`Factoriza $${X}$ en el lado izquierdo.`, r`${X}(${P}${S} - ${Q}) = ${R}`, [r`¿Qué expresión multiplica a $${X}$?`, `${P}*${S} - ${Q}`]],
        [r`Divide ambos lados entre $(${P}${S} - ${Q})$ (que no es cero).`, r`${X} = \frac{${R}}{${P}${S} - ${Q}}`],
      ],
      hints: [r`Quita el denominador multiplicando ambos lados por $${S}${X}$.`, r`Ahora $${X}$ aparece en dos términos: reúnelos y factoriza.`],
      note: r`Supón que $${S}${X} \neq 0$ y que $${P}${S} \neq ${Q}$.`,
    }),
  },
  // P = Q X / (X + R)
  {
    lv: [3],
    f: (_rng, X, P, Q, R) => ({
      tex: `${P} = \\frac{${Q}${X}}{${X} + ${R}}`,
      lhs: P,
      rhs: `${Q}*${X}/(${X} + ${R})`,
      sol: `${P}*${R}/(${Q} - ${P})`,
      alt: `-${P}*${R}/(${P} - ${Q})`,
      steps: [
        [r`Multiplica ambos lados por $(${X} + ${R})$ para quitar el denominador.`, r`${P}(${X} + ${R}) = ${Q}${X}`],
        [r`Distribuye $${P}$.`, r`${P}${X} + ${P}${R} = ${Q}${X}`],
        [r`Reúne los términos con $${X}$ a la derecha: resta $${P}${X}$ en ambos lados.`, r`${P}${R} = ${Q}${X} - ${P}${X}`],
        [r`Factoriza $${X}$ y divide entre $(${Q} - ${P})$ (que no es cero).`, r`${P}${R} = ${X}(${Q} - ${P}) \;\Rightarrow\; ${X} = \frac{${P}${R}}{${Q} - ${P}}`, [r`¿Qué expresión multiplica a $${X}$?`, `${Q} - ${P}`]],
      ],
      hints: [r`Primero quita el denominador; luego reúne los términos con $${X}$.`, r`Con $${X}$ en dos términos, factorízala.`],
      note: r`Supón que $${X} + ${R} \neq 0$ y que $${Q} \neq ${P}$.`,
    }),
  },
  // P = Q / (1 - X)
  {
    lv: [3],
    f: (_rng, X, P, Q) => ({
      tex: `${P} = \\frac{${Q}}{1 - ${X}}`,
      lhs: P,
      rhs: `${Q}/(1 - ${X})`,
      sol: `1 - ${Q}/${P}`,
      alt: `(${P} - ${Q})/${P}`,
      steps: [
        [r`Multiplica ambos lados por $(1 - ${X})$ para quitar el denominador.`, r`${P}(1 - ${X}) = ${Q}`],
        [r`Divide ambos lados entre $${P}$ (que no es cero). El paréntesis queda solo.`, r`1 - ${X} = \frac{${Q}}{${P}}`, [r`¿A qué es igual $1 - ${X}$?`, `${Q}/${P}`]],
        [r`Deja $${X}$ sola: pasa el $1$ al otro lado y cambia el signo de ambos lados.`, r`${X} = 1 - \frac{${Q}}{${P}}`],
      ],
      hints: [r`Multiplica por el denominador para dejar de verlo como fracción.`, r`Al final tendrás $-${X}$; multiplica por $-1$ en ambos lados.`],
      note: r`Supón que $${X} \neq 1$ y que $${P} \neq 0$.`,
    }),
  },
];

/** Palabras que el arnés confunde con comandos LaTeX sin barra cuando las letras quedan pegadas (pm, sum, cap…). */
const BAD_RUNS = new Set(['pm', 'sum', 'cap', 'cup', 'quad', 'to', 'pi', 'int', 'lim', 'sen', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'log', 'ln']);
function hasBadRun(t: Tpl): boolean {
  const pieces = [t.tex, ...t.steps.map((s) => s[1])];
  for (const [text, , ask] of t.steps) {
    for (const m of text.matchAll(/\$([^$]+)\$/g)) pieces.push(m[1]);
    if (ask) for (const m of ask[0].matchAll(/\$([^$]+)\$/g)) pieces.push(m[1]);
  }
  for (const p of pieces) {
    const clean = p.replace(/\\[A-Za-z]+/g, ' ');
    for (const m of clean.matchAll(/[A-Za-z]+/g)) if (BAD_RUNS.has(m[0])) return true;
  }
  return false;
}

function generica(rng: Rng, level: Level, kind: 'una-ocurrencia' | 'varias-ocurrencias'): Problem {
  const list = (kind === 'una-ocurrencia' ? UNA : VARIAS).filter((t) => t.lv.includes(level));
  const tpl = rng.pick(list);
  let [X, P, Q, R, S] = rng.pickN(POOL, 5);
  let t = tpl.f(rng, X, P, Q, R, S);
  for (let i = 0; i < 60 && hasBadRun(t); i++) {
    [X, P, Q, R, S] = rng.pickN(POOL, 5);
    t = tpl.f(rng, X, P, Q, R, S);
  }
  const vars = [P, Q, R, S].filter((v) => new RegExp(`\\b${v}\\b`).test(`${t.lhs} ${t.rhs}`) || t.sol.includes(v));
  return toProblem(kind, t, X, [...new Set(vars)], level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/despejar-formulas',

  lesson: {
    intro: r`Despejar una variable es reescribir una fórmula para que esa variable quede sola de un lado. Es resolver una ecuación igual que antes, pero las «constantes» son otras letras. La clave: deshacer las operaciones en orden inverso, siempre haciendo lo mismo en ambos lados. Si la variable aparece en más de un término, primero se factoriza.`,

    visual: {
      text: r`La primera figura muestra la fórmula $d = vt$ como una recta \azul{azul} (aquí $v = 2$): para cada tiempo $t$ sobre el eje horizontal, la recta da la distancia $d$. Si ya conoces la distancia \naranja{$d = 6$} y buscas el tiempo, sigues el segmento \naranja{naranja} hasta la recta y bajas por el segmento \verde{verde}: $\verde{t} = \naranja{d} \div v = 6 \div 2 = 3$. Despejar $t$ es obtener esa lectura en forma de fórmula: $\verde{t} = \frac{\naranja{d}}{v}$.

La segunda figura muestra cómo se despeja $C$ en $F = \frac{9}{5}C + 32$: cada renglón deshace una operación (la última que se aplicó se deshace primero), y la columna derecha dice cuál, en \rojo{rojo}.`,
      figures: [
        {
          figure: graph({
            x: [-1, 8],
            y: [-1, 12],
            fns: [{ expr: '2x', color: 'azul', label: r`d = vt` }],
            segments: [
              { from: [0, 6], to: [3, 6], color: 'naranja', dashed: true, label: r`d = 6` },
              { from: [3, 6], to: [3, 0], color: 'verde', label: r`t = 3` },
            ],
            points: [{ x: 3, y: 6, color: 'rojo' }],
            xLabel: 't',
            yLabel: 'd',
            alt: `Recta azul que sale del origen con pendiente dos. Un segmento naranja punteado parte de la altura seis del eje vertical hasta la recta, y desde ese punto rojo un segmento verde baja hasta el valor tres del eje horizontal.`,
          }),
          caption: r`Conocer \naranja{$d = 6$} y la fórmula $d = vt$ con $v = 2$ da \verde{$t = \frac{d}{v} = 3$}.`,
        },
        {
          figure: table({
            headers: [r`Fórmula`, r`Operación que se deshace`],
            rows: [
              [r`$F = \frac{9}{5}C + 32$`, r`Fórmula original`],
              [r`$F - 32 = \frac{9}{5}C$`, r`Se resta \rojo{$32$} en ambos lados`],
              [r`$\frac{5}{9}(F - 32) = C$`, r`Se multiplica por \rojo{$\frac{5}{9}$} en ambos lados`],
            ],
            alt: `Tabla de tres renglones: la fórmula original F igual a nueve quintos de C más treinta y dos; luego F menos treinta y dos igual a nueve quintos de C, tras restar treinta y dos; y por último cinco novenos de F menos treinta y dos igual a C, tras multiplicar por cinco novenos.`,
          }),
          caption: r`Lo último que se hizo al construir la fórmula (sumar $32$) es lo primero que se deshace.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en vestirte: primero te pones los calcetines y después los zapatos. Para desvestirte, haces lo contrario y en orden inverso: primero los zapatos y después los calcetines. Despejar una variable es exactamente eso. ' +
        'Una fórmula te dice cómo se construye una cantidad a partir de otras: se multiplica, se suma, se divide. Para dejar una letra sola, deshaces cada operación, empezando por la última que se aplicó. Si algo se suma, lo restas; si algo multiplica, divides; si algo divide, multiplicas. Y todo lo que hagas de un lado, lo haces del otro. ' +
        'Cuando la letra que buscas aparece en dos términos, no puedes deshacerla todavía. Primero junta esos términos y saca la letra como factor común; después sí, divide entre lo que quedó entre paréntesis. ' +
        'Un truco para comprobar: sustituye números sencillos en la fórmula original y en tu resultado, y revisa que den lo mismo.',
      mnemonic: 'Deshaz en orden inverso: lo último que se hizo, se deshace primero.',
      selfTalk: '¿Por qué no se puede despejar una letra mientras aparece en dos términos distintos, y qué haces para resolverlo?',
    },

    reading: {
      text: r`**Definición.** Despejar una variable en una fórmula o ecuación con varias letras es obtener una ecuación equivalente en la que esa variable queda sola en un lado y no aparece en el otro. Las demás letras se tratan como números fijos.

**Procedimiento.**

1. Elimina las fracciones multiplicando ambos lados por el denominador común.
2. Si hace falta, quita los paréntesis con la propiedad distributiva.
3. Reúne en un lado todos los términos que contienen la variable y pasa los demás al otro lado.
4. Si la variable aparece en más de un término, **factorízala**: $Px + Qx = (P + Q)x$.
5. Divide ambos lados entre el coeficiente de la variable (que puede ser una expresión con otras letras).

**Notas.**

- Solo se puede dividir entre una expresión si es distinta de cero; por eso a veces se indica una condición como $a \neq 0$ o $P + Q \neq 0$.
- Si la variable está elevada al cuadrado, al aplicar la raíz aparece $\pm$ (o se elige el signo positivo cuando la variable representa una cantidad positiva, como una longitud).
- Se divide **toda** la expresión del lado, no solo uno de sus términos: $\dfrac{P - 2L}{2}$ y no $P - \dfrac{2L}{2}$.
- Una buena comprobación es sustituir valores numéricos sencillos en la fórmula original y en el resultado.`,
      terms: [
        { term: 'Despejar', def: r`Dejar una variable sola en un lado de una ecuación mediante operaciones equivalentes.` },
        { term: 'Factor común', def: r`Expresión que multiplica a todos los términos de una suma y puede sacarse: $ax + bx = (a + b)x$.` },
        { term: 'Inverso (de una operación)', def: r`Operación que deshace a otra: la resta deshace la suma y la división deshace la multiplicación.` },
      ],
    },

    kinesthetic: {
      activity: r`Haz tres pasos. **1)** Con $F = \frac{9}{5}C + 32$ y $C = 20$, calcula $F$ a mano. **2)** Ahora parte de ese $F$ y regresa a $C$ deshaciendo, una por una, las operaciones: anota cada operación inversa que usas. **3)** Escribe esos mismos pasos con letras para obtener $C = \frac{5}{9}(F - 32)$ y comprueba tu fórmula con otro valor, por ejemplo $F = 50$. Después abre la exploración: mueve $v$ y $d$, **predice** el valor de $t = d/v$ antes de ver la lectura, y busca un par $(v, d)$ que dé exactamente $t = 4$.`,
      explore: {
        params: [
          { name: 'v', label: 'v', min: 1, max: 5, step: 1, value: 2 },
          { name: 'd', label: 'd', min: 1, max: 10, step: 1, value: 6 },
        ],
        graph: graph({
          x: [-1, 11],
          y: [-1, 11],
          fns: [{ expr: 'v*x', color: 'azul' }],
          segments: [
            { from: [0, 'd'], to: ['d/v', 'd'], color: 'naranja', dashed: true },
            { from: ['d/v', 'd'], to: ['d/v', 0], color: 'verde' },
          ],
          points: [{ x: 'd/v', y: 'd', color: 'rojo' }],
          xLabel: 't',
          yLabel: 'd',
          alt: `Recta azul que parte del origen con pendiente v. Un segmento naranja punteado va desde la altura d hasta la recta y un segmento verde baja desde ese punto hasta el eje horizontal, donde se lee el tiempo.`,
        }),
        readouts: [{ label: r`Tiempo $t = \frac{d}{v}$`, expr: 'd/v', decimals: 2 }],
        prompt: r`La recta \azul{$d = vt$} cambia de inclinación con $v$. El segmento \naranja{naranja} marca la distancia $d$ y el \verde{verde} baja al tiempo $t = d/v$.`,
      },
    },

    formulas: [
      r`\text{Si } ax + b = c \text{, entonces } x = \frac{c - b}{a} \quad (a \neq 0)`,
      r`Px + Qx = (P + Q)x`,
      r`\frac{a}{b}x = c \;\Longrightarrow\; x = \frac{b}{a}\,c`,
    ],

    mistakes: [
      {
        wrong: r`$P = 2L + 2W \;\Rightarrow\; W = P - \dfrac{2L}{2}$`,
        right: r`$W = \dfrac{P - 2L}{2}$`,
        why: r`La división entre $2$ afecta a **todo** el lado izquierdo. Escríbela como una sola fracción para no olvidarlo.`,
      },
      {
        wrong: r`$A = P + Prt \;\Rightarrow\; P = A - Prt$`,
        right: r`$P = \dfrac{A}{1 + rt}$`,
        why: r`Así $P$ sigue apareciendo en el lado derecho: no está despejada. Cuando la variable está en dos términos, factorízala: $A = P(1 + rt)$ y luego divide.`,
      },
      {
        wrong: r`$v = u + at \;\Rightarrow\; t = v - u - a$`,
        right: r`$t = \dfrac{v - u}{a}$`,
        why: r`$a$ **multiplica** a $t$, no se suma: la operación contraria de multiplicar es dividir, no restar.`,
      },
    ],

    realWorld: r`Los ingenieros, médicos y científicos reescriben fórmulas todo el tiempo: de $F = ma$ obtienen la masa si conocen fuerza y aceleración; de una fórmula de dosis, la cantidad de medicamento; de una hoja de cálculo, la tasa de interés que se necesita para llegar a una meta.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['formula-conocida', 'una-ocurrencia'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    // En el nivel 1 solo hay una estructura de fórmula genérica y un par de fórmulas conocidas.
    if (v === 'varias-ocurrencias' && level === 1) return generica(rng, 2, 'varias-ocurrencias');
    switch (v) {
      case 'una-ocurrencia':
        return generica(rng, level, 'una-ocurrencia');
      case 'varias-ocurrencias':
        return generica(rng, level, 'varias-ocurrencias');
      default:
        return formulaConocida(rng, level);
    }
  },
});
