/**
 * Entrada matemática de Dominio: campo propio, teclado en pantalla, respuestas por tipo y calculadora.
 *
 *   <MathInputProvider>
 *     <AnswerInput spec={…} value={…} onChange={…} />
 *     <MathKeyboardDock />          // al final de la pantalla (columna flex)
 *   </MathInputProvider>
 */
export { MathInputProvider, MathInputGroup } from './context';
export { MathField, type MathFieldProps, type FieldStatus, type MathMode } from './MathField';
export { MathKeyboard, MathKeyboardDock, type MathKeyboardProps, type MathKeyboardDockProps } from './MathKeyboard';
export { AnswerInput, OptionList, type AnswerInputProps } from './AnswerInput';
export { emptyAnswer } from './answer';
export { Calculator, type CalculatorProps } from './Calculator';
export { previewOf, type PreviewResult } from './preview';
export { reduce as reduceEdit, unitsOf, type EditState, type EditAction } from './editor';
