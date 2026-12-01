// Estado in-memory con la MISMA shape snake_case que tendría el backend
// real (para que toTrainingPlanModel() funcione igual el día que exista,
// mismo patrón que teams-mock.js) — hoy no hay ningún endpoint de planes
// de entrenamiento (ver docs/BACKEND_API_GAPS.md, gap 4).
//
// Un plan tiene una cantidad variable de días (`day_count`, 2-31) y
// `days` es una lista de slots `{sequence_no, activities}` — un slot
// puede tener 0, 1 o N actividades (§8.6/§7.3 de
// docs/superpowers/specs/2026-11-21-multi-assignment-per-day-design.md).
// `day_count` es autoritativo y NO se deriva de `days.length`: puede
// haber más días que slots (un sequence_no sin fila es un slot vacío,
// "Descanso" en el form) — por eso el plan sembrado abajo tiene 7 días
// pero solo 6 slots con fila (falta el 7). `rest` ya no es un `kind`
// válido en ningún nivel. Un día de tipo "training" referencia una
// sesión del catálogo (session_id, ver sessions-mock.js) en vez de
// construirla inline — enmienda 2026-08-26 de
// docs/superpowers/specs/2026-08-26-training-plans-design.md. session_id
// 1/2/3 acá abajo son los mismos que siembra sessions-mock.js (Fondo
// suave / Series de velocidad / Rodaje largo).
function buildSeedPlans() {
  const now = new Date().toISOString();
  return [
    {
      id: 1,
      owner_id: 1,
      name: 'Base 5K — nivel inicial',
      description: 'Progresión de 7 días para arrancar a correr 5K sin lesionarse — 3 sesiones de entrenamiento, resto descanso activo.',
      created_at: now,
      updated_at: now,
      day_count: 7,
      days: [
        // sequence_no 1: dos actividades el mismo día (el caso que
        // motiva toda esta migración) — una asíncrona a la mañana y una
        // presencial a la tarde, sin superponerse.
        { sequence_no: 1, activities: [
          { position: 1, kind: 'training', other_name: null, session_id: 1, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null },
          { position: 2, kind: 'training', other_name: null, session_id: 2, default_presencial: true, default_time_from: '18:00', default_time_to: '19:00', default_location: { lat: -31.4, lng: -64.2, label: 'Pista municipal' } },
        ] },
        // sequence_no 2: omitido a propósito — slot vacío, "Descanso".
        { sequence_no: 3, activities: [{ position: 1, kind: 'other', other_name: 'Elongación y movilidad', session_id: null, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null }] },
        { sequence_no: 4, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 3, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null }] },
        { sequence_no: 5, activities: [] }, // slot vacío explícito — equivalente a omitido, ver §8.6
        // sequence_no 6 y 7: omitidos — dos slots vacíos más.
      ],
    },
    {
      id: 2,
      owner_id: 1,
      name: 'Series y velocidad — nivel intermedio',
      description: 'Ciclo de 7 días con foco en velocidad — series y tempo run, con descanso completo entre estímulos fuertes.',
      created_at: now,
      updated_at: now,
      day_count: 7,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 2, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null }] },
        { sequence_no: 3, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 4, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null }] },
        { sequence_no: 5, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 5, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null }] },
        { sequence_no: 6, activities: [{ position: 1, kind: 'other', other_name: 'Trote regenerativo suave', session_id: null, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null }] },
      ],
    },
    {
      id: 3,
      owner_id: 1,
      name: 'Bloque 17 días — base y velocidad',
      description: 'Plan largo de 17 días con estímulos espaciados y bloques de descanso para validar calendario y listas extensas.',
      created_at: now,
      updated_at: now,
      day_count: 17,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 1, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null }] },
        { sequence_no: 7, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 2, default_presencial: true, default_time_from: '18:00', default_time_to: '19:00', default_location: { lat: -31.4, lng: -64.2, label: 'Pista municipal' } }] },
        { sequence_no: 11, activities: [{ position: 1, kind: 'other', other_name: 'Movilidad y estiramientos', session_id: null, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null }] },
      ],
    },
  ];
}

let mockPlans = buildSeedPlans();
let nextId = 4;

function findPlanOrThrow(planId) {
  const plan = mockPlans.find((p) => String(p.id) === String(planId));
  if (!plan) {
    const error = new Error('Plan de entrenamiento no encontrado.');
    error.status = 404;
    throw error;
  }
  return plan;
}

// Valida el contrato anidado de §8.6/§7.5 de
// docs/superpowers/specs/2026-11-21-multi-assignment-per-day-design.md
// — nada se manda al "backend" sin esto, ni siquiera el mock (mismo
// espíritu que las constraints del SQL de referencia, hecho a mano
// porque acá no hay motor de base de datos que lo valide solo).
//
// `day_count` es AUTORITATIVO y nunca se deriva de `days.length` —
// derivarlo es exactamente el bug que el campo existe para prevenir
// (un plan de 7 días con el día 7 vacío no se puede acortar a 6 solo
// porque la última fila no vino). Los `sequence_no` pueden tener
// huecos: un slot con `activities: []` y uno omitido son equivalentes,
// así que esta validación nunca exige secuencia sin huecos — solo que
// cada `sequence_no` presente caiga en `[1, day_count]` y no se repita.
export function validatePlanDays(dayCount, days) {
  if (!Number.isInteger(dayCount) || dayCount < 2 || dayCount > 31) {
    throw new Error('Un plan tiene que tener entre 2 y 31 días.');
  }
  if (!Array.isArray(days)) {
    throw new Error('Un plan tiene que tener entre 2 y 31 días.');
  }
  const sequences = days.map((d) => d.sequence_no);
  if (new Set(sequences).size !== sequences.length) {
    throw new Error('Los días no pueden repetir sequence_no.');
  }
  if (sequences.some((s) => s < 1 || s > dayCount)) {
    throw new Error(`Los días tienen que numerarse del 1 al ${dayCount}.`);
  }
  const activities = days.flatMap((d) => d.activities ?? []);
  if (activities.some((a) => a.kind === 'training' && !a.session_id)) {
    throw new Error('Elegí una sesión para cada día de entrenamiento.');
  }
  if (activities.some((a) => a.kind === 'other' && !a.other_name)) {
    throw new Error('Ingresá el nombre de la actividad en los días de "otra actividad".');
  }
  if (activities.some((a) => a.default_presencial && (!a.default_time_from || !a.default_time_to || !a.default_location))) {
    throw new Error('combinación de campos inválida para el kind del día');
  }
}

export async function mockListTrainingPlans({ ownerId } = {}) {
  let result = mockPlans;
  if (ownerId != null) result = result.filter((p) => p.owner_id === Number(ownerId));
  return [...result];
}

export async function mockGetTrainingPlan(planId) {
  return findPlanOrThrow(planId);
}

export async function mockCreateTrainingPlan(payload) {
  validatePlanDays(payload.day_count, payload.days);
  const now = new Date().toISOString();
  const plan = {
    id: nextId++,
    owner_id: payload.owner_id,
    name: payload.name,
    description: payload.description ?? null,
    day_count: payload.day_count,
    days: payload.days,
    created_at: now,
    updated_at: now,
  };
  mockPlans.push(plan);
  return plan;
}

export async function mockUpdateTrainingPlan(planId, updates) {
  const plan = findPlanOrThrow(planId);
  if (updates.days) validatePlanDays(updates.day_count, updates.days);
  Object.assign(plan, updates, { updated_at: new Date().toISOString() });
  return plan;
}

export async function mockDeleteTrainingPlan(planId) {
  mockPlans = mockPlans.filter((p) => String(p.id) !== String(planId));
  return null;
}

// Copia profunda de los días — nombre con sufijo "(copia)" para que se
// distinga de entrada en la lista, editable después como cualquier otro.
export async function mockCloneTrainingPlan(planId) {
  const original = findPlanOrThrow(planId);
  const now = new Date().toISOString();
  const clone = {
    ...original,
    id: nextId++,
    name: `${original.name} (copia)`,
    days: JSON.parse(JSON.stringify(original.days)),
    created_at: now,
    updated_at: now,
  };
  mockPlans.push(clone);
  return clone;
}

export function __resetMockTrainingPlans() {
  mockPlans = buildSeedPlans();
  nextId = 4;
}
