import { DashboardState, StateAction } from './state-shell.jsx';

// Estado vacío: hay sesiones, pero ninguna serie pasa por lo que se eligió. La
// salida es la misma en los dos casos (volver a todo), pero el texto dice qué
// revisar. El sujeto cambia por rol: el corredor ve solo sus series.
export function StateEmpty({ id = 'dashboard-state-empty', isTrainer = true, filtered = false, onReset }) {
  const who = isTrainer ? 'El equipo no tiene' : 'No tenés';
  return (
    <DashboardState
      icon={filtered ? 'filter-remove-outline' : 'chart-box-outline'}
      id={id}
      message={filtered ? `${who} series con los filtros que elegiste.` : `${who} series completas para calcular el rendimiento todavía.`}
      title={filtered ? 'Nada coincide con los filtros' : 'Todavía no hay estadísticas'}
      tone="info"
    >
      {filtered && onReset ? <StateAction icon="broom" id={`${id}-reset`} label="Quitar filtros" onPress={onReset} primary /> : null}
    </DashboardState>
  );
}
