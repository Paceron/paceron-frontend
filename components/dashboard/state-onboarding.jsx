import { useRouter } from 'expo-router';
import { DashboardState, StateAction } from './state-shell.jsx';

// Primer uso: el equipo existe pero todavía no registró ninguna sesión, así que
// `/dashboard/filters` devuelve `date_range: null`, que no es lo mismo que "hay
// datos acotados". Para un corredor el vacío es sobre SUS sesiones.
export function StateOnboarding({ id = 'dashboard-state-onboarding', isTrainer = true }) {
  const router = useRouter();

  return (
    <DashboardState
      icon="rocket-launch-outline"
      id={id}
      message={
        isTrainer
          ? 'Registrá la primera sesión del equipo y acá vas a ver el rendimiento por ejercicio, con ritmo, cumplimiento y tendencia.'
          : 'Cuando registres tu primera sesión vas a ver acá tu rendimiento por ejercicio, con ritmo, cumplimiento y tendencia.'
      }
      title="Todavía no hay nada que medir"
      tone="info"
    >
      <StateAction
        icon="calendar-month-outline"
        id={`${id}-calendar`}
        label="Ir al calendario"
        onPress={() => router.push(isTrainer ? '/administered-calendar' : '/calendar')}
        primary
      />
    </DashboardState>
  );
}
