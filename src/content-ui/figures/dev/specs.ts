/* Figuras de ejemplo de la galería de desarrollo. */
import type { ExploreSpec, Figure, PlotAnswer } from '@/core/types';

export interface Entry {
  id: string;
  title: string;
  figure?: Figure;
  explore?: ExploreSpec;
  plot?: PlotAnswer;
  plotDisabled?: boolean;
  plotInitial?: [number, number][];
}

const r = String.raw;

export const ENTRIES: Entry[] = [
  {
    id: 'parabola',
    title: 'Parábola con puntos y etiquetas',
    figure: {
      type: 'graph', x: [-3, 5], y: [-5, 5], xLabel: 'x', yLabel: 'y',
      fns: [{ expr: 'x^2 - 2x - 3', color: 'azul', label: 'f(x)=x^2-2x-3' }],
      points: [
        { x: -1, y: 0, label: '(-1,0)', color: 'rojo' },
        { x: 3, y: 0, label: '(3,0)', color: 'rojo' },
        { x: 1, y: -4, label: r`V(1,-4)`, color: 'verde' },
        { x: 0, y: -3, label: '(0,-3)', color: 'naranja' },
      ],
      vlines: [{ at: 1, dashed: true, color: 'gris', label: 'x=1' }],
      alt: 'Parábola que abre hacia arriba con vértice en (1, −4)',
    },
  },
  {
    id: 'tan',
    title: 'tan(x) con marcas en π',
    figure: {
      type: 'graph', x: [-6.4, 6.4], y: [-5, 5], piTicks: true, xLabel: 'x', yLabel: 'y',
      fns: [{ expr: 'tan(x)', color: 'morado', label: r`\tan x` }],
      vlines: [
        { at: 'pi/2', dashed: true, color: 'gris' }, { at: '-pi/2', dashed: true, color: 'gris' },
        { at: '3*pi/2', dashed: true, color: 'gris' }, { at: '-3*pi/2', dashed: true, color: 'gris' },
      ],
      alt: 'Gráfica de la tangente con asíntotas verticales en los múltiplos impares de π/2',
    },
  },
  {
    id: 'racional',
    title: 'Racional con asíntotas y hueco',
    figure: {
      type: 'graph', x: [-6, 8], y: [-5, 7], xLabel: 'x', yLabel: 'y',
      fns: [{ expr: '(x^2-4)/((x-2)*(x+1))', color: 'azul', label: r`f(x)=\frac{x^2-4}{(x-2)(x+1)}` }],
      vlines: [{ at: -1, dashed: true, color: 'rojo', label: 'x=-1' }],
      hlines: [{ at: 1, dashed: true, color: 'verde', label: 'y=1' }],
      points: [{ x: 2, y: 4 / 3, open: true, color: 'azul', label: '(2,4/3)' }],
      alt: 'Función racional con asíntota vertical en x = −1, horizontal en y = 1 y un hueco en x = 2',
    },
  },
  {
    id: 'piecewise',
    title: 'Función por partes',
    figure: {
      type: 'graph', x: [-5, 5], y: [-3, 6], xLabel: 'x', yLabel: 'y',
      fns: [
        { expr: 'x+1', domain: [-5, 1], color: 'azul' },
        { expr: '3', domain: [1, 2], color: 'rojo' },
        { expr: '(x-2)^2+1', domain: [2, 5], color: 'verde' },
      ],
      points: [
        { x: 1, y: 2, open: true, color: 'azul' }, { x: 1, y: 3, color: 'rojo' },
        { x: 2, y: 3, open: true, color: 'rojo' }, { x: 2, y: 1, color: 'verde', label: '(2,1)' },
      ],
      alt: 'Función definida por tres tramos con un salto en x = 1 y otro en x = 2',
    },
  },
  {
    id: 'area',
    title: 'Área entre curvas',
    figure: {
      type: 'graph', x: [-0.5, 2.5], y: [-0.5, 4.5], xLabel: 'x', yLabel: 'y',
      fns: [{ expr: 'x^2', color: 'azul', label: 'y=x^2' }, { expr: '2x', color: 'rojo', label: 'y=2x' }],
      areas: [{ expr: '2x', expr2: 'x^2', from: 0, to: 2, color: 'morado' }],
      points: [{ x: 0, y: 0, color: 'gris' }, { x: 2, y: 4, color: 'gris', label: '(2,4)' }],
      alt: 'Región acotada entre la parábola y = x² y la recta y = 2x, de x = 0 a x = 2',
    },
  },
  {
    id: 'vectores',
    title: 'Vectores con flechas',
    figure: {
      type: 'graph', x: [-1, 7], y: [-1, 6], xLabel: 'x', yLabel: 'y',
      segments: [
        { from: [0, 0], to: [4, 1], arrow: true, color: 'azul', label: r`\vec{u}` },
        { from: [4, 1], to: [6, 5], arrow: true, color: 'rojo', label: r`\vec{v}` },
        { from: [0, 0], to: [6, 5], arrow: true, color: 'verde', label: r`\vec{u}+\vec{v}` },
        { from: [0, 0], to: [0, 4], arrow: true, color: 'naranja', dashed: true },
      ],
      points: [{ x: 6, y: 5, color: 'verde', label: '(6,5)' }],
      alt: 'Suma de los vectores u y v por el método de la cabeza con la cola',
    },
  },
  {
    id: 'triangulo',
    title: 'Triángulo rectángulo (sin ejes)',
    figure: {
      type: 'graph', x: [-1, 8], y: [-1, 6], axes: false, grid: false, equalAspect: true,
      segments: [
        { from: [0, 0], to: [6, 0], color: 'azul', label: 'b=6' },
        { from: [6, 0], to: [6, 4], color: 'rojo', label: 'a=4' },
        { from: [0, 0], to: [6, 4], color: 'verde', label: 'c' },
        { from: [5.4, 0], to: [5.4, 0.6], color: 'gris' }, { from: [5.4, 0.6], to: [6, 0.6], color: 'gris' },
      ],
      arcs: [{ cx: 0, cy: 0, r: 1.6, from: 0, to: 'atan(4/6)', color: 'naranja', label: r`\theta` }],
      points: [{ x: 0, y: 0, label: 'A', color: 'azul' }, { x: 6, y: 0, label: 'B', color: 'azul' }, { x: 6, y: 4, label: 'C', color: 'azul' }],
      alt: 'Triángulo rectángulo con catetos 6 y 4 y el ángulo θ en el vértice A',
    },
  },
  {
    id: 'unitario',
    title: 'Círculo unitario',
    figure: {
      type: 'graph', x: [-1.6, 1.6], y: [-1.6, 1.6], equalAspect: true, xLabel: 'x', yLabel: 'y',
      implicit: [{ expr: 'x^2+y^2-1', color: 'azul' }],
      segments: [
        { from: [0, 0], to: ['cos(pi/3)', 'sin(pi/3)'], color: 'rojo' },
        { from: ['cos(pi/3)', 0], to: ['cos(pi/3)', 'sin(pi/3)'], color: 'verde', dashed: true, label: r`\sin\theta` },
        { from: [0, 0], to: ['cos(pi/3)', 0], color: 'naranja', label: r`\cos\theta` },
      ],
      points: [{ x: 'cos(pi/3)', y: 'sin(pi/3)', color: 'rojo', label: r`P(\cos\theta,\sin\theta)` }],
      arcs: [{ cx: 0, cy: 0, r: 0.3, from: 0, to: 'pi/3', color: 'morado', label: r`\theta` }],
      alt: 'Círculo unitario con el punto P a un ángulo de 60 grados',
    },
  },
  {
    id: 'elipse',
    title: 'Elipse (implícita)',
    figure: {
      type: 'graph', x: [-5, 5], y: [-4, 4], equalAspect: true, xLabel: 'x', yLabel: 'y',
      implicit: [{ expr: 'x^2/9 + y^2/4 - 1', color: 'morado', label: r`\frac{x^2}{9}+\frac{y^2}{4}=1` }],
      points: [{ x: 3, y: 0, color: 'rojo', label: '(3,0)' }, { x: -3, y: 0, color: 'rojo', label: '(-3,0)' }, { x: 0, y: 2, color: 'verde', label: '(0,2)' }, { x: 0, y: -2, color: 'verde', label: '(0,-2)' }],
      alt: 'Elipse centrada en el origen con semiejes 3 y 2',
    },
  },
  {
    id: 'hiperbola',
    title: 'Hipérbola (implícita) con asíntotas',
    figure: {
      type: 'graph', x: [-8, 8], y: [-6, 6], equalAspect: true, xLabel: 'x', yLabel: 'y',
      implicit: [{ expr: 'x^2/9 - y^2/4 - 1', color: 'azul' }],
      fns: [{ expr: '2x/3', dashed: true, color: 'gris' }, { expr: '-2x/3', dashed: true, color: 'gris' }],
      alt: 'Hipérbola horizontal con asíntotas y = ±(2/3)x',
    },
  },
  {
    id: 'parametrica',
    title: 'Curva paramétrica (cicloide)',
    figure: {
      type: 'graph', x: [-1, 13], y: [-1, 3], equalAspect: true, xLabel: 'x', yLabel: 'y',
      parametric: [{ x: 't - sin(t)', y: '1 - cos(t)', t: [0, 12.566], color: 'rojo', label: r`\text{cicloide}` }],
      alt: 'Cicloide: curva que traza un punto de una rueda que rueda',
    },
  },
  {
    id: 'polar',
    title: 'Rosa polar r = 2cos(3θ)',
    figure: {
      type: 'graph', x: [-2.6, 2.6], y: [-2.6, 2.6], equalAspect: true, xLabel: 'x', yLabel: 'y',
      polar: [{ r: '2*cos(3*theta)', theta: [0, 6.2832], color: 'rosa', label: r`r=2\cos3\theta` }],
      alt: 'Rosa de tres pétalos',
    },
  },
  {
    id: 'pendientes',
    title: "Campo de pendientes y' = x − y",
    figure: {
      type: 'graph', x: [-4, 4], y: [-4, 4], equalAspect: true, xLabel: 'x', yLabel: 'y',
      slopeField: { expr: 'x - y', color: 'gris' },
      fns: [{ expr: 'x - 1 + 2*e^(-x)', color: 'rojo', label: r`y=x-1+2e^{-x}` }],
      points: [{ x: 0, y: 1, color: 'rojo' }],
      alt: 'Campo de pendientes con la solución que pasa por (0, 1)',
    },
  },
  {
    id: 'campo',
    title: 'Campo vectorial F = ⟨−y, x⟩',
    figure: {
      type: 'graph', x: [-3, 3], y: [-3, 3], equalAspect: true, xLabel: 'x', yLabel: 'y',
      vectorField: { p: '-y', q: 'x', color: 'cian' },
      alt: 'Campo vectorial de rotación alrededor del origen',
    },
  },
  {
    id: 'niveles',
    title: 'Curvas de nivel de f(x,y) = x² + y²/2',
    figure: {
      type: 'graph', x: [-4, 4], y: [-4, 4], equalAspect: true, xLabel: 'x', yLabel: 'y',
      contours: { expr: 'x^2 + y^2/2', levels: [1, 2, 4, 8, 12], color: 'verde' },
      alt: 'Curvas de nivel elípticas concéntricas',
    },
  },
  {
    id: 'recta',
    title: 'Recta numérica: (−∞, −2] ∪ (1, 4)',
    figure: {
      type: 'numberline', range: [-6, 6],
      intervals: [
        { from: '-inf', to: -2, toClosed: true, color: 'azul' },
        { from: 1, to: 4, color: 'rojo' },
      ],
      points: [{ x: 0, label: '0', color: 'gris' }, { x: 5, label: 'x=5', open: true, color: 'verde' }],
      alt: 'Recta numérica con los intervalos (−∞, −2] y (1, 4)',
    },
  },
  {
    id: 'recta2',
    title: 'Recta numérica: [−1.5, ∞)',
    figure: {
      type: 'numberline', range: [-3, 5],
      intervals: [{ from: -1.5, to: 'inf', fromClosed: true, color: 'morado' }],
      alt: 'Recta numérica con el intervalo desde −1.5 hacia el infinito',
    },
  },
  {
    id: 'tabla',
    title: 'Tabla de valores',
    figure: {
      type: 'table',
      headers: ['$x$', '$f(x)=x^2-2x$', '$f(x)$ en palabras', 'Observación sobre la columna'],
      rows: [
        ['$-1$', '$3$', 'tres', 'Lado izquierdo del vértice'],
        ['$0$', '$0$', 'cero', 'Cruce con el eje'],
        ['$1$', '$-1$', 'menos uno', '**Mínimo** de la función'],
        ['$2$', '$0$', 'cero', 'Cruce con el eje'],
        ['$3$', '$3$', 'tres', 'Lado derecho del vértice'],
      ],
      alt: 'Tabla de valores de f(x) = x² − 2x',
    },
  },
  {
    id: 'paraboloide',
    title: 'Superficie 3D: paraboloide',
    figure: {
      type: 'space', x: [-2, 2], y: [-2, 2], z: [0, 8],
      surfaces: [{ expr: 'x^2 + y^2', color: 'azul' }],
      points: [{ at: [1, 1, 2], label: 'P', color: 'rojo' }],
      alt: 'Paraboloide z = x² + y²',
    },
  },
  {
    id: 'silla',
    title: 'Superficie 3D: silla de montar',
    figure: {
      type: 'space', x: [-2, 2], y: [-2, 2], z: [-4, 4],
      surfaces: [{ expr: 'x^2 - y^2', color: 'naranja' }],
      alt: 'Silla de montar z = x² − y²',
    },
  },
  {
    id: 'helice',
    title: 'Hélice con vectores',
    figure: {
      type: 'space', x: [-1.5, 1.5], y: [-1.5, 1.5], z: [0, 12],
      curves: [{ x: 'cos(t)', y: 'sin(t)', z: 't', t: [0, 12], color: 'morado' }],
      vectors: [
        { from: [1, 0, 0], to: [1, 1, 1], color: 'rojo', label: r`\vec{T}` },
        { from: [-1, 0, 3.1416], to: [-1, -1, 4.1416], color: 'verde', label: r`\vec{T}` },
      ],
      points: [{ at: [1, 0, 0], label: 'A', color: 'azul' }],
      alt: 'Hélice circular con dos vectores tangentes',
    },
  },
  {
    id: 'asintotas',
    title: '1/(x−2)², ln x y raíz',
    figure: {
      type: 'graph', x: [-2, 8], y: [-3, 6], xLabel: 'x', yLabel: 'y',
      fns: [
        { expr: '1/(x-2)^2', color: 'rojo', label: r`\frac{1}{(x-2)^2}` },
        { expr: 'ln(x)', color: 'verde', label: r`\ln x` },
        { expr: 'sqrt(x+2)-2', color: 'azul', label: r`\sqrt{x+2}-2` },
      ],
      vlines: [{ at: 2, dashed: true, color: 'gris' }],
      alt: 'Tres funciones con dominios restringidos y una asíntota',
    },
  },
  {
    id: 'inversa',
    title: '1/x, |x| y e^x',
    figure: {
      type: 'graph', x: [-4, 4], y: [-4, 4], equalAspect: true, xLabel: 'x', yLabel: 'y',
      fns: [
        { expr: '1/x', color: 'azul', label: '1/x' },
        { expr: 'abs(x)', color: 'rojo', label: '|x|' },
        { expr: 'e^x', color: 'verde', label: 'e^x' },
      ],
      alt: 'Gráficas de 1/x, |x| y e^x',
    },
  },
  {
    id: 'explora-seno',
    title: 'Exploración: a·sen(b·x)',
    explore: {
      params: [
        { name: 'a', label: 'a', min: -3, max: 3, step: 0.1, value: 1 },
        { name: 'b', label: 'b', min: 0.5, max: 4, step: 0.1, value: 1 },
      ],
      graph: {
        type: 'graph', x: [-7, 7], y: [-4, 4], piTicks: true, xLabel: 'x', yLabel: 'y',
        fns: [{ expr: 'a*sin(b*x)', color: 'azul', label: r`y=a\,\sin(bx)` }, { expr: 'sin(x)', color: 'gris', dashed: true }],
        hlines: [{ at: 'a', dashed: true, color: 'rojo' }],
        alt: 'Gráfica de a·sen(bx) comparada con sen x',
      },
      readouts: [
        { label: 'Amplitud $|a|$', expr: 'abs(a)', decimals: 1 },
        { label: r`Período $\frac{2\pi}{b}$`, expr: '2*pi/b', decimals: 2 },
      ],
      prompt: 'Mueve **a** y **b**. ¿Qué cambia: la altura o el ancho de la onda?',
    },
  },
  {
    id: 'explora-pendiente',
    title: 'Exploración: pendiente de la secante',
    explore: {
      params: [
        { name: 'a', label: 'a', min: -2, max: 2, step: 0.1, value: 1 },
        { name: 'h', label: 'h', min: 0.05, max: 2, step: 0.05, value: 1.5 },
      ],
      graph: {
        type: 'graph', x: [-3, 4], y: [-1, 9], xLabel: 'x', yLabel: 'y',
        fns: [{ expr: 'x^2', color: 'azul' }],
        segments: [
          { from: ['a-1.5', '(a)^2 - 1.5*(2a+h)'], to: ['a+h+1', '(a)^2 + (2a+h)*(h+1)'], color: 'rojo', label: 'secante' },
        ],
        points: [{ x: 'a', y: 'a^2', color: 'rojo', label: 'P' }, { x: 'a+h', y: '(a+h)^2', color: 'verde', label: 'Q' }],
        alt: 'Parábola con la recta secante por P y Q',
      },
      readouts: [{ label: 'Pendiente $\\frac{\\Delta y}{\\Delta x}$', expr: '2a+h', decimals: 2 }],
      prompt: 'Haz **h** pequeña. ¿A qué valor se acerca la pendiente?',
    },
  },
  {
    id: 'dificil-cruce',
    title: 'Difícil: curva por el centro con rótulo largo',
    figure: {
      type: 'graph', x: [-4, 4], y: [-4, 4], xLabel: 'x', yLabel: 'y',
      fns: [{ expr: 'x^3/4 - x', color: 'azul', label: r`f(x)=\frac{x^3}{4}-x` }, { expr: '0.5x+1', color: 'rojo', label: 'y=0.5x+1' }],
      hlines: [{ at: 2, dashed: true, color: 'verde', label: 'y=2' }],
      points: [{ x: 0, y: 0, label: 'O', color: 'gris' }, { x: 2, y: 0, label: '(2,0)' }, { x: -2, y: 0, label: '(-2,0)' }],
      alt: 'Cúbica que cruza el centro con rótulos largos',
    },
  },
  {
    id: 'dificil-puntos',
    title: 'Difícil: cuatro puntos cercanos con rótulos',
    figure: {
      type: 'graph', x: [0, 6], y: [0, 6], equalAspect: true, xLabel: 'x', yLabel: 'y',
      fns: [{ expr: 'x', color: 'gris', dashed: true }],
      points: [
        { x: 3, y: 3, label: 'A(3,3)', color: 'azul' }, { x: 3.4, y: 3.2, label: 'B(3.4,3.2)', color: 'rojo' },
        { x: 3.2, y: 2.6, label: 'C(3.2,2.6)', color: 'verde' }, { x: 2.6, y: 3.3, label: 'D(2.6,3.3)', color: 'naranja' },
      ],
      alt: 'Cuatro puntos muy cercanos con sus rótulos',
    },
  },
  {
    id: 'dificil-campo',
    title: 'Difícil: campo de pendientes con solución rotulada',
    figure: {
      type: 'graph', x: [-3, 3], y: [-3, 3], equalAspect: true, xLabel: 'x', yLabel: 'y',
      slopeField: { expr: 'x - y', color: 'gris' },
      fns: [{ expr: 'x - 1 + 2*e^(-x)', color: 'rojo', label: r`y=x-1+2e^{-x}` }, { expr: 'x - 1', color: 'verde', dashed: true, label: 'y=x-1' }],
      points: [{ x: 0, y: 1, color: 'rojo', label: '(0,1)' }],
      alt: 'Campo de pendientes con dos soluciones rotuladas',
    },
  },
  {
    id: 'plot-recta',
    title: 'PlotInput: traza una recta (2 puntos)',
    plot: { kind: 'plot', x: [-5, 5], y: [-5, 5], snap: 1, mode: 'curve', expr: '2x-1', count: 2, connect: 'line' },
  },
  {
    id: 'plot-puntos',
    title: 'PlotInput: marca los puntos',
    plot: {
      kind: 'plot', x: [-6, 6], y: [-4, 4], snap: 1, mode: 'points', points: [[1, 2], [-2, 3]],
      background: { type: 'graph', x: [-6, 6], y: [-4, 4], fns: [{ expr: 'x^2/4', color: 'gris', dashed: true }], alt: 'Parábola de referencia' },
    },
  },
  {
    id: 'plot-bloqueado',
    title: 'PlotInput deshabilitado',
    plot: { kind: 'plot', x: [-5, 5], y: [-5, 5], snap: 1, mode: 'curve', expr: 'x', count: 2, connect: 'line' },
    plotDisabled: true,
    plotInitial: [[-2, -2], [3, 3]],
  },
  {
    id: 'calc-area-sencos',
    title: 'Cálculo: área entre sen x y cos x',
    figure: {
      type: 'graph', x: [-0.5, 6.5], y: [-1.6, 1.6], xLabel: 'x', yLabel: 'y', piTicks: true,
      fns: [{ expr: 'sin(x)', color: 'azul', label: r`y=\operatorname{sen}x` }, { expr: 'cos(x)', color: 'rojo', label: r`y=\cos x` }],
      areas: [{ expr: 'sin(x)', expr2: 'cos(x)', from: 'pi/4', to: '5*pi/4', color: 'morado' }],
      points: [{ x: 'pi/4', y: 'sqrt(2)/2', label: r`\left(\tfrac{\pi}{4},\tfrac{\sqrt2}{2}\right)`, color: 'gris' }, { x: '5*pi/4', y: '-sqrt(2)/2', label: r`\left(\tfrac{5\pi}{4},-\tfrac{\sqrt2}{2}\right)`, color: 'gris' }],
      alt: 'Región entre las curvas seno y coseno, de π/4 a 5π/4',
    },
  },
  {
    id: 'calc-tangente',
    title: 'Cálculo: tangente y secante a x³ − 3x',
    figure: {
      type: 'graph', x: [-3, 3], y: [-5, 5], xLabel: 'x', yLabel: 'y',
      fns: [{ expr: 'x^3 - 3*x', color: 'azul', label: 'f(x)' }, { expr: '3*x^2 - 3', color: 'verde', dashed: true, label: "f'(x)" }],
      segments: [{ from: [0.5, -1.375], to: [2, 2], color: 'naranja', dashed: true, label: 'secante' }],
      points: [{ x: 0.5, y: -1.375, label: r`P`, color: 'rojo' }, { x: 2, y: 2, label: r`Q`, color: 'rojo' }, { x: 1, y: -2, label: r`(1,-2)`, color: 'morado' }, { x: -1, y: 2, label: r`(-1,2)`, color: 'morado' }],
      hlines: [{ at: -2, color: 'gris', dashed: true, label: 'y=-2' }],
      alt: 'Cúbica con su derivada, una secante y los puntos críticos',
    },
  },
  {
    id: 'calc-implicita',
    title: 'Cálculo: curva implícita x² + y² = 4 y x³ + y³ = 3xy',
    figure: {
      type: 'graph', x: [-3, 3], y: [-3, 3], equalAspect: true, xLabel: 'x', yLabel: 'y',
      implicit: [{ expr: 'x^2 + y^2 - 4', color: 'azul', label: r`x^2+y^2=4` }, { expr: 'x^3 + y^3 - 3*x*y', color: 'rojo', label: r`x^3+y^3=3xy` }],
      points: [{ x: 1.5, y: 1.5, label: r`\left(\tfrac32,\tfrac32\right)`, color: 'verde' }],
      alt: 'Un círculo y el folium de Descartes',
    },
  },
  {
    id: 'calc-campo-logistico',
    title: "Cálculo: campo de pendientes de y' = y(1 − y)",
    figure: {
      type: 'graph', x: [-3, 3], y: [-1, 2], xLabel: 't', yLabel: 'y',
      slopeField: { expr: 'y*(1-y)', color: 'gris' },
      hlines: [{ at: 0, color: 'rojo', label: 'y=0' }, { at: 1, color: 'verde', label: 'y=1' }],
      fns: [{ expr: '1/(1+e^(-x))', color: 'azul', label: r`y=\dfrac{1}{1+e^{-t}}` }],
      alt: 'Campo de pendientes logístico con equilibrios en y=0 y y=1',
    },
  },
  {
    id: 'calc-campo-silla',
    title: 'Cálculo: campo vectorial F = ⟨x, −y⟩ y gradiente',
    figure: {
      type: 'graph', x: [-3, 3], y: [-3, 3], equalAspect: true, xLabel: 'x', yLabel: 'y',
      vectorField: { p: 'x', q: '-y', color: 'naranja' },
      implicit: [{ expr: 'x*y - 1', color: 'azul', label: r`xy=1` }, { expr: 'x*y + 1', color: 'azul' }],
      alt: 'Campo vectorial con punto de silla en el origen y curvas xy = ±1',
    },
  },
  {
    id: 'calc-niveles-silla',
    title: 'Cálculo: curvas de nivel de x² − y²',
    figure: {
      type: 'graph', x: [-3, 3], y: [-3, 3], equalAspect: true, xLabel: 'x', yLabel: 'y',
      contours: { expr: 'x^2 - y^2', levels: [-4, -1, 0, 1, 4], color: 'morado' },
      alt: 'Hipérbolas de nivel de una silla de montar',
    },
  },
  {
    id: 'calc-polar-cardioide',
    title: 'Cálculo: cardioide r = 1 + cos θ',
    figure: {
      type: 'graph', x: [-1.2, 2.4], y: [-1.8, 1.8], equalAspect: true, xLabel: 'x', yLabel: 'y',
      polar: [{ r: '1 + cos(theta)', theta: [0, 6.2832], color: 'rosa', label: r`r=1+\cos\theta` }],
      alt: 'Cardioide',
    },
  },
  {
    id: 'calc-superficie-onda',
    title: 'Cálculo: superficie z = sen(x)·cos(y) con curva y vectores',
    figure: {
      type: 'space', x: [-3, 3], y: [-3, 3], z: [-1.5, 1.5],
      surfaces: [{ expr: 'sin(x)*cos(y)', color: 'azul' }],
      curves: [{ x: 't', y: '0', z: 'sin(t)', t: [-3, 3], color: 'rojo' }],
      points: [{ at: [1.57, 0, 1], label: 'P', color: 'naranja' }],
      vectors: [{ from: [1.57, 0, 1], to: [1.57, 1.2, 1], color: 'verde', label: r`\nabla f` }],
      alt: 'Superficie ondulada con una curva y un vector en un punto',
    },
  },
  {
    id: 'calc-superficie-cono',
    title: 'Cálculo: cono z = √(x² + y²) y paraboloide',
    figure: {
      type: 'space', x: [-2, 2], y: [-2, 2], z: [0, 4],
      surfaces: [{ expr: 'sqrt(x^2+y^2)', color: 'rojo' }, { expr: '2-0.5*(x^2+y^2)+1', color: 'verde' }],
      alt: 'Un cono y un paraboloide invertido que se cortan',
    },
  },
  {
    id: 'invalida',
    title: 'Expresión inválida (debe mostrar el recuadro)',
    figure: {
      type: 'graph', x: [-5, 5], y: [-5, 5],
      fns: [{ expr: 'x^^2 + ((' }],
      alt: 'Figura con expresión inválida',
    },
  },
  {
    id: 'incoherente',
    title: 'Ventana incoherente (debe mostrar el recuadro)',
    figure: { type: 'graph', x: [5, -5], y: [-5, 5], fns: [{ expr: 'x' }], alt: 'Ventana invertida' },
  },
  {
    id: 'variable-extra',
    title: 'Variable desconocida (debe mostrar el recuadro)',
    figure: { type: 'graph', x: [-5, 5], y: [-5, 5], fns: [{ expr: 'k*x+1' }], alt: 'Usa un parámetro que no existe' },
  },
];
