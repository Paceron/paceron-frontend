import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { computeTodayIso } from '../utils/calendar-today.js';

// El día de hoy, YYYY-MM-DD, como dato. Leerlo con `new Date()` al dibujar no
// alcanza: con la app abierta de un día para el otro queda viejo, y el compilador de
// React además lo guarda. Vuelve a dibujar solo cuando cambia el día.
export function useToday() {
  const [today, setToday] = useState(computeTodayIso);
  useEffect(() => {
    const check = () => setToday(computeTodayIso());
    const timer = setInterval(check, 60_000);
    const subscription = AppState.addEventListener('change', (status) => status === 'active' && check());
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return today;
}
