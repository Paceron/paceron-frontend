import { formatArs } from './currency.js';
import { homeDuePayments, payRouteFor } from './payment-due.js';
import { formatDueDate, overdueLabel } from './payments-summary.js';
import { formatTierName } from './tier-name.js';

const MAX_CONFLICT_DAYS = 3;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Presenciales tuyas que se pisan. Una línea por día: las dos sesiones del cruce
// vienen marcadas en el calendario y el arreglo es uno solo.
function buildConflicts(days) {
  const byDate = new Map();
  for (const day of days ?? []) {
    if (!day.presencialCollision) continue;
    byDate.set(day.date, [...(byDate.get(day.date) ?? []), day]);
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).slice(0, MAX_CONFLICT_DAYS).map(([date, items]) => ({
    key: `conflict-${date}`,
    conflict: true,
    date,
    detail: items.map((item) => [item.timeFrom, item.sessionInstance?.name ?? 'Entrenamiento'].filter(Boolean).join(' ')).join(' y '),
    action: 'Ver',
    actionHint: 'Ver el cruce en el calendario',
    route: `/administered-calendar?date=${date}`,
  }));
}

// Qué va en los pendientes del Inicio y en qué orden: tus cuotas (primero lo
// vencido), lo que te deben y lo que espera una respuesta. Cada ítem trae su texto y a dónde lleva.
export function buildHomePending({ payments = [], owed = null, requestsCount = 0, invitationsCount = 0, isTrainer = false, days = [] } = {}, now = new Date()) {
  const due = homeDuePayments(payments, now).map((item) => {
    const name = item.type === 'subscription' ? `Suscripción ${formatTierName(item.title, 'Tier')}` : item.title || 'Equipo';
    const late = overdueLabel(item);
    return {
      key: `pay-${item.key}`,
      overdue: Boolean(item.overdue),
      title: `${name}, ${formatArs(item.amount)}`,
      detail: late ? `${late}, desde el ${formatDueDate(item.dueDate)}` : `Cuota ${item.installmentNumber}, vence el ${formatDueDate(item.dueDate)}`,
      action: 'Pagar',
      actionHint: `Pagar la cuota ${item.installmentNumber} de ${name}`,
      pay: true,
      route: payRouteFor(item),
    };
  }).filter((item) => item.route);

  // El total sin pagar en neto, el mismo que muestra Finanzas.
  const amount = Number(owed?.netAmount ?? owed?.amount ?? 0);
  const others = [
    isTrainer && amount > 0 && {
      key: 'owed',
      title: `Te deben ${formatArs(amount)}`,
      detail: `${plural(Number(owed.count ?? 0), 'cuota', 'cuotas')} de corredores sin pagar`,
      action: 'Ver',
      actionHint: 'Ver lo adeudado en Finanzas',
      route: '/profile/payments',
    },
    isTrainer && requestsCount > 0 && {
      key: 'requests',
      title: requestsCount === 1 ? 'Un corredor quiere entrar' : `${requestsCount} corredores quieren entrar`,
      detail: 'Solicitudes de ingreso a tus equipos',
      action: 'Ver',
      actionHint: 'Ver las solicitudes de ingreso',
      route: '/notifications',
    },
    invitationsCount > 0 && {
      key: 'invitations',
      title: invitationsCount === 1 ? 'Te invitaron a un equipo' : `Te invitaron a ${invitationsCount} equipos`,
      detail: 'Esperan tu respuesta',
      action: 'Ver',
      actionHint: 'Ver las invitaciones',
      route: '/notifications',
    },
  ].filter(Boolean);

  return [...due.filter((item) => item.overdue), ...due.filter((item) => !item.overdue), ...others, ...(isTrainer ? buildConflicts(days) : [])];
}

const KIND_ORDER = ['pay', 'owed', 'answer', 'conflict'];

// Separados por qué hay que hacer: pagar, cobrar, responder o reacomodar.
export function groupHomePending(items = []) {
  const kindOf = (item) => (item.pay ? 'pay' : item.key === 'owed' ? 'owed' : item.conflict ? 'conflict' : 'answer');
  return KIND_ORDER
    .map((kind) => ({ kind, items: items.filter((item) => kindOf(item) === kind) }))
    .filter((group) => group.items.length > 0);
}
