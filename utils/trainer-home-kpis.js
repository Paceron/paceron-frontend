import { formatArs } from './currency.js';
import { PERIOD_OPTIONS, buildPeriodTitle } from './runner-kpis.js';

export const TRAINER_HOME_PERIOD_OPTIONS = PERIOD_OPTIONS;

export const TRAINER_HOME_PERIOD_METRICS = [
  {
    field: 'sessions',
    label: 'Sesiones realizadas',
    icon: 'calendar-check',
    formula: 'Sesiones realizadas sobre las programadas del período. Una sesión se considera realizada cuando tiene al menos una asistencia registrada.',
  },
  {
    field: 'presencialSessions',
    label: 'Presenciales realizadas',
    icon: 'account-group',
    formula: 'Sesiones presenciales realizadas sobre las programadas. Realizada significa que tiene al menos una asistencia registrada; es un subconjunto del total de sesiones.',
  },
  {
    field: 'netCollected',
    label: 'Cobrado',
    icon: 'cash-check',
    formula: 'Suma de los cobros de membresías aprobados en el período, menos la comisión de Paceron.',
  },
  {
    field: 'pendingAmount',
    // "Adeudado" y no "Pendiente": pendiente es un estado de pago (en proceso),
    // y esto son cuotas que nadie pagó. Mismo nombre que en Finanzas (2026-11-14).
    // "del período" porque el total de lo adeudado está en los pendientes.
    label: 'Adeudado del período',
    icon: 'cash-clock',
    formula: 'Monto de cuotas no pagadas cuyo vencimiento cae dentro del período. La cantidad de cuotas adeudadas se muestra en este detalle.',
  },
];

export const TRAINER_HOME_STRUCTURE_METRICS = [
  { field: 'activeTeams', label: 'Equipos activos', icon: 'account-group' },
  { field: 'activeRunners', label: 'Corredores activos', icon: 'run' },
];

export function trainerHomePeriodTitle(data) {
  return buildPeriodTitle({
    period: data?.period,
    from: data?.from,
    to: data?.to,
    daysConsidered: data?.daysConsidered,
  });
}

export function formatSessionPair(scheduled, realized) {
  return `${formatCount(realized)} de ${formatCount(scheduled)}`;
}

export function formatCount(value) {
  const count = Number(value);
  return Number.isFinite(count) ? String(count) : '0';
}

export function formatTrainerHomeMetric(field, data) {
  if (!data) return '—';
  if (field === 'sessions') return formatSessionPair(data.sessions?.scheduled, data.sessions?.realized);
  if (field === 'presencialSessions') {
    return formatSessionPair(data.sessions?.presencialScheduled, data.sessions?.presencialRealized);
  }
  if (field === 'netCollected') {
    const net = data.collections?.netCollected ?? 0;
    // Los centavos solo cuando los hay: "$ 0,00" al lado de "$ 32.500" desentona.
    return formatArs(net, { decimals: Number.isInteger(Number(net)) ? 0 : 2 }) ?? '—';
  }
  if (field === 'pendingAmount') return formatArs(data.collections?.pendingAmount ?? 0) ?? '—';
  if (field === 'activeTeams') return formatCount(data.structure?.activeTeams);
  if (field === 'activeRunners') return formatCount(data.structure?.activeRunners);
  return '—';
}

export function trainerHomeKpisPrefix(userId) {
  return ['trainer-home-kpis', userId ?? null];
}
