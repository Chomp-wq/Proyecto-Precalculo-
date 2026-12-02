import type { AnswerSpec } from '@/core/types';

/** Un ejemplo realista por cada tipo de respuesta. */
export const SAMPLES: { id: string; title: string; prompt: string; spec: AnswerSpec; seed?: number }[] = [
  {
    id: 'number', title: 'number', prompt: 'Calcula $\\operatorname{sen}\\left(\\dfrac{\\pi}{3}\\right)$. Da el valor exacto.',
    spec: { kind: 'number', value: Math.sqrt(3) / 2, exact: 'sqrt(3)/2' },
  },
  {
    id: 'number-unit', title: 'number (con unidad)', prompt: 'Un cuadrado mide $3.5$ cm de lado. ¿Cuál es su área?',
    spec: { kind: 'number', value: 12.25, unit: 'cm²' },
  },
  {
    id: 'expr', title: 'expr', prompt: 'Deriva $f(x)=\\dfrac{x^3}{x+1}$.',
    spec: { kind: 'expr', expr: '(2x^3+3x^2)/(x+1)^2', vars: ['x'] },
  },
  {
    id: 'expr-c', title: 'expr con + C', prompt: 'Calcula $\\displaystyle\\int 3x^2\\,dx$.',
    spec: { kind: 'expr', expr: 'x^3', plusC: true, vars: ['x'] },
  },
  {
    id: 'equation', title: 'equation', prompt: 'Escribe la ecuación de la recta con pendiente $2$ que pasa por $(0, 1)$.',
    spec: { kind: 'equation', lhs: 'y', rhs: '2x+1', form: 'explicit' },
  },
  {
    id: 'interval', title: 'interval', prompt: 'Resuelve $\\dfrac{x-3}{x-2}\\ge 0$ y da el conjunto solución en notación de intervalos.',
    spec: { kind: 'interval', value: '(-inf, 2) U [3, inf)' },
  },
  {
    id: 'set', title: 'set', prompt: 'Resuelve $x^2-x-6=0$. Separa las soluciones con comas.',
    spec: { kind: 'set', values: ['3', '-2'], vars: [] },
  },
  {
    id: 'tuple', title: 'tuple (punto)', prompt: 'Encuentra el vértice de $y=x^2-4x+1$.',
    spec: { kind: 'tuple', values: ['2', '-3'], brackets: 'paren', vars: [] },
  },
  {
    id: 'tuple-angle', title: 'tuple (vector)', prompt: 'Escribe el vector que va de $(1,2)$ a $(4,6)$.',
    spec: { kind: 'tuple', values: ['3', '4'], brackets: 'angle', vars: [] },
  },
  {
    id: 'complex', title: 'complex', prompt: 'Calcula $(2+3i)(1-i)$ y da el resultado en la forma $a+bi$.',
    spec: { kind: 'complex', re: '5', im: '1' },
  },
  {
    id: 'matrix', title: 'matrix', prompt: 'Calcula $\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}^{T}$.',
    spec: { kind: 'matrix', rows: [['1', '3'], ['2', '4']] },
  },
  {
    id: 'choice', title: 'choice', seed: 7, prompt: '¿Cuál es el dominio de $f(x)=\\sqrt{x-1}$?',
    spec: {
      kind: 'choice', correct: 1,
      options: ['$x \\le 1$', '$x \\ge 1$', '$x > 1$', 'Todos los reales'],
    },
  },
  {
    id: 'multichoice', title: 'multichoice', seed: 3, prompt: 'Elige todas las funciones que son pares.',
    spec: {
      kind: 'multichoice', correct: [0, 2],
      options: ['$f(x)=x^2$', '$f(x)=x^3$', '$f(x)=\\cos x$', '$f(x)=\\operatorname{sen} x$'],
    },
  },
  {
    id: 'order', title: 'order', seed: 11, prompt: 'Ordena de menor a mayor.',
    spec: { kind: 'order', items: ['$-2$', '$-\\tfrac12$', '$0$', '$\\sqrt{2}$', '$\\pi$'] },
  },
  {
    id: 'plot', title: 'plot', prompt: 'Marca los puntos $(1,2)$ y $(-2,-1)$.',
    spec: { kind: 'plot', mode: 'points', x: [-5, 5], y: [-5, 5], points: [[1, 2], [-2, -1]] },
  },
  {
    id: 'multi', title: 'multi', seed: 5, prompt: 'Sea $f(x)=x^2-4$.',
    spec: {
      kind: 'multi',
      parts: [
        { label: 'a) Evalúa $f(3)$.', answer: { kind: 'number', value: 5 } },
        { label: 'b) Escribe $f(x+1)$ desarrollada.', answer: { kind: 'expr', expr: 'x^2+2x-3', vars: ['x'], form: 'expanded' } },
        { label: 'c) ¿Es $f$ par?', answer: { kind: 'choice', correct: 0, options: ['Sí', 'No'], fixedOrder: true } },
      ],
    },
  },
];
