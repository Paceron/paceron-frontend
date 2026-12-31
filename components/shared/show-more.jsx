import { useState } from 'react';
import { Button } from './button.jsx';

const STEP = 30;

// Lista larga de a tandas, para no dibujar cientos de filas de una. Devuelve las
// visibles y el botón, que dice cuántas faltan.
export function useShowMore(items, idPrefix, step = STEP) {
  const [count, setCount] = useState(step);
  const rest = items.length - count;
  return {
    visible: rest > 0 ? items.slice(0, count) : items,
    more: rest > 0 ? <Button className="my-2 self-center" idPrefix={`${idPrefix}-more`} label={`Ver ${Math.min(rest, step)} más${rest > step ? ` de ${rest}` : ''}`} onPress={() => setCount((value) => value + step)} size="sm" /> : null,
  };
}

// La misma lista, para usar dentro de un `map`, donde no puede ir un hook.
export function ShowMoreList({ items, idPrefix, step, renderItem }) {
  const { visible, more } = useShowMore(items, idPrefix, step);
  return <>{visible.map(renderItem)}{more}</>;
}
