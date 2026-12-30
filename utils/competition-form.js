import { toISODate } from './date-field-format.js';

export const COMPETITION_NAME_MAX = 60;
export const DEFAULT_ACCEPTANCE_RADIUS = 50;

// Errores por campo del alta de competencia. El nombre es obligatorio acá
// aunque el backend lo acepte vacío (las competencias viejas no lo tienen).
// `maxAttempts` vacío es válido: sin límite.
export function validateCompetitionForm(form) {
  const errors = {};
  const name = (form.name ?? '').trim();
  if (!name) errors.name = 'Ponele un nombre a la competencia.';
  else if (name.length > COMPETITION_NAME_MAX) errors.name = `El nombre puede tener hasta ${COMPETITION_NAME_MAX} caracteres.`;

  const start = form.startDate ? toISODate(form.startDate) : null;
  if (!start) errors.startDate = 'Elegí la fecha de inicio.';

  if (form.type === 'metric') {
    const end = form.endDate ? toISODate(form.endDate) : null;
    if (!end) errors.endDate = 'Elegí la fecha de fin.';
    else if (start && end <= start) errors.endDate = 'Tiene que ser posterior al inicio.';
  } else {
    if ((form.route?.coordinates?.length ?? 0) < 2) errors.route = 'Dibujá una ruta de al menos 2 puntos en el mapa.';
    const radius = Number(form.acceptanceRadius);
    if (!Number.isFinite(radius) || radius < 5 || radius > 500) errors.acceptanceRadius = 'Tiene que estar entre 5 y 500 metros.';
    if (form.maxAttempts) {
      const attempts = Number(form.maxAttempts);
      if (!Number.isInteger(attempts) || attempts < 1) errors.maxAttempts = 'Un número entero, desde 1.';
    }
  }

  if ((form.participantUserIds?.length ?? 0) < 2) errors.participants = 'Elegí al menos 2 participantes.';
  return errors;
}

// Lo que recibe toCreateCompetitionPayload: solo los campos del tipo elegido.
export function toCompetitionSubmit(form) {
  return {
    name: form.name.trim(),
    type: form.type,
    startAt: toISODate(form.startDate),
    ...(form.type === 'metric'
      ? { metric: form.metric, endAt: toISODate(form.endDate) }
      : { route: form.route, acceptanceRadiusMeters: Number(form.acceptanceRadius), maxAttempts: form.maxAttempts || null }),
    participantUserIds: form.participantUserIds,
    groupId: form.groupId || null,
  };
}
