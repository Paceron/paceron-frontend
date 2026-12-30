import { toAttendanceRate } from '../../utils/attendance-payload.js';
import { FigureStrip } from '../shared/figure-strip.jsx';

const RATE = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

// Un conteo que no vino es "no se sabe", no un 0.
const show = (value) => (value === null || value === undefined || !Number.isFinite(Number(value)) ? '—' : String(value));

export function AttendanceMetricCards({ summary, idPrefix }) {
  const rate = toAttendanceRate(summary);
  return (
    <FigureStrip
      className="mb-4"
      emphasis
      idPrefix={idPrefix}
      items={[
        // Puede pasar de 100 %: cuenta a quien asistió y después dejó el grupo.
        { id: 'rate', label: 'Asistencia', value: rate === null ? '—' : `${RATE.format(rate)} %`, detail: rate !== null && rate > 100 ? 'Incluye gente que ya no está en el grupo' : null },
        { id: 'attended', label: 'Asistieron', value: show(summary?.attended) },
        { id: 'not-confirmed', label: 'Sin confirmar', value: show(summary?.not_confirmed) },
      ]}
    />
  );
}
