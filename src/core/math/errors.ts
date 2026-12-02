/** Error de sintaxis con mensaje pensado para mostrarse al estudiante. */
export class MathSyntaxError extends Error {
  /** Posición (índice de carácter, aproximado) donde se detectó el problema. */
  position: number;
  constructor(message: string, position = 0) {
    super(message);
    this.name = 'MathSyntaxError';
    this.position = position;
  }
}
