// HTML del PDF de un plan de entrenamiento. Parte PURA a propósito: es lo único
// de la exportación que se puede testear con Jest. La entrega vive en
// services/training-plan-pdf.js (expo-print + expo-sharing) y en
// services/training-plan-pdf.web.js (diálogo de impresión del navegador sobre un
// iframe), mismo split que services/dashboard-pdf.js / .web.js.
//
// El documento se arma con los MISMOS helpers que la pantalla
// (buildTrainingPlanSummary, groupPlanDaysForList): el resumen y la
// compactación de descansos consecutivos no se recalculan acá con otro
// criterio, si no el papel y la pantalla podrían decir cosas distintas.
//
// Todo lo que viene del plan se escapa: el nombre y la descripción los escribe
// el entrenador, y un `<` en un nombre rompe la tabla —o inyecta markup en un
// documento que se comparte.

import { buildTrainingPlanSummary } from './training-plan-summary.js';
import { densifyPlanDays, groupPlanDaysForList } from './training-plan-days.js';

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

const STYLES = `
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; color: #111518; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; }
  .brand { margin: 0 0 6px; color: #6d9e2f; font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
  h1 { margin: 0 0 4px; font-size: 20px; line-height: 1.2; }
  h2 { margin: 18px 0 8px; font-size: 13px; }
  .meta { margin: 0 0 12px; color: #5b6470; font-size: 10px; }
  .description { margin: 0 0 4px; font-size: 11px; line-height: 1.45; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 4px; padding: 0; list-style: none; }
  .chips li { padding: 3px 8px; border: 1px solid #dde1d6; border-radius: 10px; background: #f6f8f2; font-size: 10px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; font-size: 10px; }
  th { padding: 5px 6px; background: #f1f4f5; border-bottom: 1px solid #cfd6d9; text-align: left; font-size: 9px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: #5b6470; }
  td { padding: 5px 6px; border-bottom: 1px solid #e9edef; vertical-align: top; }
  td.day { width: 16%; font-weight: 600; white-space: nowrap; }
  td.rest { color: #5b6470; background: #fafbf9; }
  td.modality { width: 18%; }
  td.schedule { width: 16%; white-space: nowrap; }
  td.place { width: 24%; }
  footer { margin-top: 16px; color: #6b7378; font-size: 9px; }
`;

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>${STYLES}</style>
</head>
<body>
${body}
</body>
</html>`;
}

// Un plan a medio armar puede tener actividades sin tipo (el form las crea
// así): el documento se arma igual, con una etiqueta neutra, en vez de escribir
// "undefined" en la celda.
function activityLabel(activity, sessionsById) {
  if (activity?.kind === 'other') return String(activity.otherName ?? '').trim() || 'Otra actividad';
  if (activity?.kind === 'training') {
    return sessionsById.get(String(activity.sessionId))?.name ?? 'Sesión no encontrada';
  }
  return 'Actividad';
}

function modalityLabel(activity) {
  if (activity?.kind !== 'training') return 'Otra actividad';
  return activity.isPresencial ? 'Presencial' : 'Asíncrona';
}

// El horario y el lugar solo existen para una actividad presencial (el payload
// los guarda condicionados a `isPresencial`, ver toPlanActivityPayload). Se
// imprimen por separado: un día presencial puede tener horario sin lugar (o al
// revés) y nunca se inventa el que falta.
function scheduleLabel(activity) {
  if (!activity?.isPresencial) return '';
  const from = String(activity.presencialTimeFrom ?? '').trim();
  const to = String(activity.presencialTimeTo ?? '').trim();
  if (from && to) return `${from}–${to}`;
  return from || to;
}

function placeLabel(activity) {
  if (!activity?.isPresencial) return '';
  return String(activity.presencialLocation?.label ?? '').trim();
}

function countLabel(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function chipsHtml(summary) {
  const chips = [
    countLabel(summary.dayCount, 'día', 'días'),
    countLabel(summary.uniqueSessionCount, 'sesión', 'sesiones'),
  ];
  if (summary.trainingPresencialCount > 0) {
    chips.push(countLabel(summary.trainingPresencialCount, 'presencial', 'presenciales'));
  }
  if (summary.trainingAsyncCount > 0) {
    chips.push(countLabel(summary.trainingAsyncCount, 'asíncrona', 'asíncronas'));
  }
  if (summary.otherActivityCount > 0) {
    chips.push(countLabel(summary.otherActivityCount, 'otra actividad', 'otras actividades'));
  }
  if (summary.restDays > 0) {
    chips.push(countLabel(summary.restDays, 'descanso', 'descansos'));
  }
  return `<ul class="chips">${chips.map((chip) => `<li>${escapeHtml(chip)}</li>`).join('')}</ul>`;
}

// Una fila por actividad; el número del día ocupa la primera columna con
// `rowspan` cuando el día tiene más de una, para que se lea como un día con dos
// cosas y no como dos días iguales. Los descansos consecutivos se compactan en
// una sola fila ("Días 2–6 · Descanso"), igual que la vista Lista de la
// pantalla.
function daysTableHtml(days, sessionsById) {
  const rows = groupPlanDaysForList(days).map((row) => {
    if (row.type === 'rest') {
      const label = row.count === 1 ? `Día ${row.start}` : `Días ${row.start}–${row.end}`;
      const detail = row.count === 1 ? 'Descanso' : `Descanso · ${row.count} días`;
      return `<tr><td class="day">${escapeHtml(label)}</td><td class="rest" colspan="4">${escapeHtml(detail)}</td></tr>`;
    }

    const activities = row.day.activities ?? [];
    return activities.map((activity, index) => {
      const dayCell = index === 0
        ? `<td class="day"${activities.length > 1 ? ` rowspan="${activities.length}"` : ''}>${escapeHtml(`Día ${row.day.sequenceNo}`)}</td>`
        : '';
      return `<tr>${dayCell}<td>${escapeHtml(activityLabel(activity, sessionsById))}</td>`
        + `<td class="modality">${escapeHtml(modalityLabel(activity))}</td>`
        + `<td class="schedule">${escapeHtml(scheduleLabel(activity))}</td>`
        + `<td class="place">${escapeHtml(placeLabel(activity))}</td></tr>`;
    }).join('');
  }).join('');

  if (!rows) return '';

  return `<table class="days">
<thead><tr><th>Día</th><th>Actividad</th><th>Modalidad</th><th>Horario</th><th>Lugar</th></tr></thead>
<tbody>${rows}</tbody>
</table>`;
}

// `plan` es el modelo ya normalizado (toTrainingPlanModel: days[] con
// activities[] camelCase) y `sessions` el catálogo del dueño del plan, que es de
// donde sale el nombre de cada sesión. `ownerName`/`updatedAt`/`generatedAt`
// llegan ya formateados: este módulo no formatea fechas, así que el documento y
// la pantalla no pueden mostrar dos formatos distintos.
export function buildTrainingPlanPdfHtml({
  plan,
  sessions = [],
  ownerName = '',
  updatedAt = '',
  generatedAt = '',
} = {}) {
  const p = plan ?? {};
  const sessionsById = new Map((sessions ?? []).map((session) => [String(session.id), session]));
  const summary = buildTrainingPlanSummary(p, sessions);
  const days = densifyPlanDays(summary.dayCount, p.days ?? []);

  const name = String(p.name ?? '').trim() || 'Plan de entrenamiento';
  const description = String(p.description ?? '').trim();
  const meta = [
    ownerName ? `Creado por ${ownerName}` : '',
    updatedAt ? `Actualizado ${updatedAt}` : '',
  ].filter(Boolean).join(' · ');
  const daysTable = daysTableHtml(days, sessionsById);

  const body = `<div class="brand">Paceron · plan de entrenamiento</div>
<h1>${escapeHtml(name)}</h1>
${meta ? `<p class="meta">${escapeHtml(meta)}</p>` : ''}
${description ? `<p class="description">${escapeHtml(description)}</p>` : ''}
<h2>Resumen</h2>
${chipsHtml(summary)}
${daysTable ? `<h2>Días del plan</h2>\n${daysTable}` : ''}
${generatedAt ? `<footer>Generado el ${escapeHtml(generatedAt)} · Paceron</footer>` : ''}`;

  return page(name, body);
}

// Nombre del archivo del PDF (nativo, para el diálogo de compartir). El nombre
// del plan va sin acentos ni espacios — es un nombre de archivo, no un título;
// un plan sin nombre cae a un default legible en vez de "plan-.pdf".
export function trainingPlanPdfFileName(plan) {
  const slug = String(plan?.name ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `plan-${slug || 'entrenamiento'}.pdf`;
}
