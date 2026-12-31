import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from './button.jsx';

// La acción que cierra un formulario de pantalla. En ancho va a la derecha con
// su propio tamaño; en el teléfono ocupa todo el renglón.
export function SubmitButton({ className = '', ...props }) {
  const wide = useContentIsWide();
  return <Button className={`${wide ? 'min-w-[200px] self-end' : ''} ${className}`} level="primary" size="lg" {...props} />;
}
