import { toCompletionStatus } from '../utils/completion-status.js';

// Convierte el formato ISO legado/YYYY-MM-DD a DD/MM/YYYY. Deja DD/MM/AAAA como está.
function toBackendDate(value) {
  if (!value) return value;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return value;
}

export function toUserModel(dto) {
  if (!dto) return null;
  return {
    userId: dto.user_id,
    name: dto.name,
    surname: dto.surname,
    email: dto.email,
    dni: dto.dni,
    birthDate: dto.birth_date,
    status: dto.status,
    city: dto.city,
    country: dto.country,
    phone: dto.phone,
    phoneContact: dto.phone_contact,
    province: dto.province,
    street: dto.street,
    number: dto.number,
    lat: dto.lat ?? null,
    lng: dto.lng ?? null,
    photoUrl: dto.photo_url ?? null,
    defaultTheme: dto.default_theme ?? null,
    allowTeamInvitations: dto.allow_team_invitations ?? true,
  };
}

export function toRegisterPayload(form) {
  const payload = {
    name: form.firstName,
    surname: form.lastName,
    email: form.email,
    password: form.password,
    dni: form.dni,
    birth_date: toBackendDate(form.birthDate),
  };

  const optional = {
    city: form.city,
    country: form.country,
    phone: form.phone,
    phone_contact: form.phoneContact,
    province: form.province,
    street: form.street,
    number: form.number,
  };

  for (const [key, value] of Object.entries(optional)) {
    if (value && String(value).trim()) payload[key] = value;
  }

  // lat/lng aparte del whitelist de arriba -- son float y 0 (ecuador/meridiano
  // de Greenwich) es un valor válido que el chequeo `value && ...` de arriba
  // descartaría por falsy (mismo motivo que membership_fee en los payloads
  // de equipo). Gap 29 (docs/BACKEND_API_GAPS.md): aditivo, nullable.
  if (Number.isFinite(form.lat)) payload.lat = form.lat;
  if (Number.isFinite(form.lng)) payload.lng = form.lng;

  return payload;
}

// camelCase form -> UserUpdateRequest (snake_case). Set completo editable
// sin password, status ni el alias legado, que ya no se edita desde el perfil.
export function toUpdatePayload(form) {
  const payload = {
    name: form.firstName,
    surname: form.lastName,
    email: form.email,
    dni: form.dni,
    birth_date: toBackendDate(form.birthDate),
    city: form.city ?? '',
    country: form.country ?? '',
    number: form.number ?? '',
    phone: form.phone ?? '',
    phone_contact: form.phoneContact ?? '',
    province: form.province ?? '',
    street: form.street ?? '',
    // null explícito (no se omite) -- si el usuario borra la ubicación
    // elegida, PUT manda null para limpiarla, igual que el resto de este
    // payload que siempre manda el set completo.
    lat: Number.isFinite(form.lat) ? form.lat : null,
    lng: Number.isFinite(form.lng) ? form.lng : null,
  };
  if (form.defaultTheme !== undefined) payload.default_theme = form.defaultTheme;
  if (form.allowTeamInvitations !== undefined) payload.allow_team_invitations = form.allowTeamInvitations;
  return payload;
}

export function toTeamModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    name: dto.name,
    description: dto.description,
    level: dto.level,
    maxMembers: dto.max_members,
    ownerId: dto.owner_id,
    requirements: dto.requirements,
    status: dto.status,
    country: dto.country,
    province: dto.province,
    city: dto.city,
    street: dto.street,
    number: dto.number,
    lat: dto.lat ?? null,
    lng: dto.lng ?? null,
    showGroupsToRunners: dto.show_groups_to_runners ?? false,
    visible: dto.visible ?? true,
    isPublic: dto.is_public ?? true,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
    iconUrl: dto.icon_url ?? null,
    membershipFee: dto.membership_fee ?? 0,
    canReceivePayments: dto.can_receive_payments ?? null,
  };
}

export function toTeamPreviewModel(dto) {
  if (!dto || !dto.team) return null;
  return {
    team: toTeamModel(dto.team),
    groups: (dto.groups ?? []).map((group) => ({ id: String(group.id), name: group.name })),
    members: (dto.members ?? []).map((member) => {
      const groupIds = (member.group_ids ?? []).map(String);
      return {
        id: String(member.user_id),
        userId: String(member.user_id),
        name: `${member.name ?? ''} ${member.surname ?? ''}`.trim() || 'Corredor',
        photoUrl: member.photo_url ?? null,
        groupId: groupIds[0] ?? null,
        groupIds,
        joinedAt: member.joined_at ?? null,
      };
    }),
  };
}

export function toCreateTeamPayload(form) {
  const payload = {
    name: form.name,
    max_members: form.maxMembers,
    owner_id: form.ownerId,
    create_default_group: true,
  };

  const optional = {
    description: form.description,
    level: form.level,
    requirements: form.requirements,
  };

  for (const [key, value] of Object.entries(optional)) {
    if (value && String(value).trim()) payload[key] = value;
  }

  // membership_fee va fuera del whitelist de `optional` porque 0 es un valor
  // válido y significativo (equipo gratis), y el chequeo `String(value).trim()`
  // de arriba lo descartaría por falsy — mismo motivo que los boolean en
  // toUpdateTeamPayload.
  if (form.membershipFee !== undefined && form.membershipFee !== null && form.membershipFee !== '') {
    payload.membership_fee = Number(form.membershipFee);
  }

  return payload;
}

// UpdateTeamRequest del backend no tiene campo de foto (sin campo en el
// backend todavía, ver docs/BACKEND_API_GAPS.md) — el whitelist de
// `optional` la descarta automáticamente si viene en `form`. Dirección va
// aparte (ver toAddressPayload, es un endpoint distinto). show_groups_to_runners
// se maneja fuera del whitelist genérico porque es boolean — el chequeo
// `String(value).trim()` de abajo está pensado para strings/números, no
// para distinguir `false` de "sin valor".
export function toUpdateTeamPayload(form) {
  const payload = {};
  const optional = {
    name: form.name,
    description: form.description,
    level: form.level,
    max_members: form.maxMembers,
    requirements: form.requirements,
  };

  for (const [key, value] of Object.entries(optional)) {
    if (value !== undefined && value !== null && String(value).trim()) payload[key] = value;
  }

  if (form.showGroupsToRunners !== undefined) payload.show_groups_to_runners = form.showGroupsToRunners;
  if (form.visible !== undefined) payload.visible = form.visible;
  if (form.isPublic !== undefined) payload.is_public = form.isPublic;
  // Ver la nota de toCreateTeamPayload: 0 (equipo gratis) no puede caer en el
  // whitelist de `optional`, que lo filtraría por falsy.
  if (form.membershipFee !== undefined && form.membershipFee !== null && form.membershipFee !== '') {
    payload.membership_fee = Number(form.membershipFee);
  }

  return payload;
}

export function toAddressPayload(form) {
  const payload = {};
  const optional = { country: form.country, province: form.province, city: form.city };

  for (const [key, value] of Object.entries(optional)) {
    if (value && String(value).trim()) payload[key] = value;
  }

  // lat/lng aparte -- ver la misma nota en toRegisterPayload/toUpdatePayload
  // (0 es una coordenada válida, el whitelist de arriba la descartaría).
  if (Number.isFinite(form.lat)) payload.lat = form.lat;
  if (Number.isFinite(form.lng)) payload.lng = form.lng;

  return payload;
}

// Resultado de GET /teams/search — forma DISTINTA a toTeamModel: el
// backend devuelve un objeto más chico y ya desnormalizado
// (TeamSearchResult en el swagger real, confirmado 2026-09-05), sin
// description/requirements/status/showGroupsToRunners/visible (un
// resultado de búsqueda es visible por definición, no hace falta
// devolverlo) y con 2 campos que sí son propios de este endpoint:
// member_count (cupo actual) y owner_name (ya resuelto server-side, sin
// fan-out extra del lado front).
export function toTeamSearchResultModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    name: dto.name,
    level: dto.level ?? null,
    maxMembers: dto.max_members,
    memberCount: dto.member_count ?? 0,
    ownerName: dto.owner_name ?? null,
    isPublic: Boolean(dto.is_public),
    membershipFee: dto.membership_fee ?? null,
    canReceivePayments: dto.can_receive_payments ?? null,
    country: dto.country ?? null,
    province: dto.province ?? null,
    city: dto.city ?? null,
    iconUrl: dto.icon_url ?? null,
  };
}

// JoinRequestResponse (swagger real) — sin email del corredor, a
// diferencia de InvitationResponse. Usado tanto para "mis solicitudes
// enviadas" (corredor) como "solicitudes de un equipo" (entrenador) —
// misma forma en los dos casos, el caller decide qué mostrar.
export function toJoinRequestModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    teamId: String(dto.team_id),
    teamName: dto.team_name ?? null,
    runnerId: dto.runner_id,
    runnerName: dto.runner_name ?? null,
    status: dto.status,
    createdAt: dto.created_at,
  };
}

export function toGroupModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    teamId: String(dto.team_id),
    name: dto.name,
    description: dto.description,
    isDefault: dto.is_main ?? false,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export function toCreateGroupPayload(teamId, form) {
  const payload = { team_id: Number(teamId), name: form.name };
  if (form.description && String(form.description).trim()) payload.description = form.description.trim();
  return payload;
}

export function toUpdateGroupPayload(form) {
  const payload = {};
  if (form.name && String(form.name).trim()) payload.name = form.name.trim();
  if (form.description !== undefined) payload.description = form.description ? String(form.description).trim() : null;
  return payload;
}

export function toInvitationModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    teamId: String(dto.team_id),
    email: dto.invitee_email,
    inviteeId: dto.invitee_id,
    inviteeName: dto.invitee_name,
    groupId: dto.group_id != null ? String(dto.group_id) : null,
    teamName: dto.team_name ?? null,
    inviterName: dto.inviter_name ?? null,
    status: dto.status,
    expiresAt: dto.expires_at,
    createdAt: dto.created_at,
  };
}

export function toInvitePayload(email, groupId) {
  const payload = { email };
  if (groupId) payload.group_id = Number(groupId);
  return payload;
}

// ---------------------------------------------------------------------
// Ejercicios y sesiones — catálogo reusable del entrenador (enmienda
// 2026-08-26 de docs/superpowers/specs/2026-08-26-training-plans-design.md).
// Un ejercicio es un tipo hoja del schema SQL de referencia (walking/
// jogging/elongation/cruising/running) + sus atributos; una sesión arma
// los 3 bloques fijos (warmup/main/cooldown) REFERENCIANDO ejercicios ya
// creados, no construyéndolos de cero — un plan a su vez referencia una
// sesión por cada día de entrenamiento (ver toPlanDayModel/Payload).
// ---------------------------------------------------------------------

export function toExerciseModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    ownerId: dto.owner_id,
    name: dto.name,
    description: dto.description ?? null,
    kind: dto.kind,
    minutes: dto.minutes ?? null,
    distanceM: dto.distance_m ?? null,
    speedKph: dto.speed_kph ?? null,
    muscleGroup: dto.muscle_group ?? null,
    videoUrl: dto.video_url ?? null,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export function toCreateExercisePayload(form) {
  const payload = { owner_id: form.ownerId, name: form.name, description: form.description || null, kind: form.kind };
  // Los campos numéricos llegan ya coercionados a Number|null desde el form, pero
  // el que escribe el string vacío es un input en blanco — mandarlo tal cual
  // mandaría '' a una columna `int` de Postgres. Se omite acá también por eso:
  // este es el borde con la API y no debería depender de que el caller se acuerde.
  if (form.minutes !== null && form.minutes !== undefined && form.minutes !== '') payload.minutes = form.minutes;
  if (form.distanceM !== null && form.distanceM !== undefined && form.distanceM !== '') payload.distance_m = form.distanceM;
  if (form.speedKph !== null && form.speedKph !== undefined && form.speedKph !== '') payload.speed_kph = form.speedKph;
  if (form.muscleGroup) payload.muscle_group = form.muscleGroup;
  return payload;
}

// Una sesión ya no son 3 bloques fijos (warmup/main/cooldown) sino una
// lista libre de ejercicios, cada uno con su propio rol — ver
// docs/superpowers/specs/2026-08-26-training-plans-design.md (enmienda
// 2026-09-05). `localKey` es puramente de UI (key de lista/remover
// filas), nunca viaja al backend — para una fila ya persistida se deriva
// del id de sesión + índice (no hay reordenar, el índice alcanza); una
// fila nueva en el form la genera el propio modal.
export function toSessionModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    ownerId: dto.owner_id,
    name: dto.name,
    description: dto.description,
    exercises: (dto.exercises ?? []).map((e, i) => ({
      localKey: `session-exercise-${dto.id}-${i}`,
      exerciseId: String(e.exercise_id),
      role: e.role,
      repeatCount: e.repeat_count ?? 1,
      restMinutes: e.rest_minutes ?? 0,
    })),
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export function toCreateSessionPayload(form) {
  return {
    owner_id: form.ownerId,
    name: form.name,
    description: form.description || null,
    exercises: form.exercises.map((e) => ({
      exercise_id: Number(e.exerciseId),
      role: e.role,
      repeat_count: e.repeatCount ?? 1,
      rest_minutes: e.restMinutes ?? 0,
    })),
  };
}

// Fusiona ejercicios nuevos (agregados al final, rol "principal" por
// default) con los que ya tiene una sesión — usada por la acción
// "Adjuntar a sesión existente" del catálogo de ejercicios
// (exercises-catalog-tab.jsx). No aplica la validación de "1 ejercicio
// por rol" del formulario de alta/edición manual (create-session-modal.jsx)
// — acá la sesión destino ya es válida, solo se agregan filas.
export function mergeSessionExercises(session, newExerciseIds) {
  const existing = session.exercises.map((e) => ({
    exerciseId: e.exerciseId,
    role: e.role,
    repeatCount: e.repeatCount,
    restMinutes: e.restMinutes,
  }));
  const added = newExerciseIds.map((exerciseId) => ({
    exerciseId,
    role: 'main',
    repeatCount: 1,
    restMinutes: 0,
  }));
  return [...existing, ...added];
}

// Una actividad dentro de un slot de día — lo que antes era un día
// entero (`kind` propio, una sesión como mucho) ahora es UNA de las N
// filas de `activities` que puede tener un `sequence_no` (§8.6 de la
// spec). `rest` no existe en este nivel: un slot con `activities: []`
// (`toPlanDayModel`/`toPlanDayPayload`, abajo) es el equivalente — la
// etiqueta "Descanso" se calcula al leer, nunca se guarda acá.
function toPlanActivityModel(dto) {
  return {
    position: dto.position,
    kind: dto.kind,
    otherName: dto.other_name ?? null,
    sessionId: dto.session_id != null ? String(dto.session_id) : null,
    isPresencial: Boolean(dto.default_presencial),
    presencialTimeFrom: dto.default_time_from ?? null,
    presencialTimeTo: dto.default_time_to ?? null,
    presencialLocation: dto.default_location
      ? { lat: dto.default_location.lat, lng: dto.default_location.lng, label: dto.default_location.label ?? null }
      : null,
  };
}

function toPlanActivityPayload(activity) {
  const presencial = Boolean(activity.isPresencial);
  return {
    position: activity.position,
    kind: activity.kind,
    other_name: activity.kind === 'other' ? activity.otherName : null,
    session_id: activity.kind === 'training' && activity.sessionId ? Number(activity.sessionId) : null,
    default_presencial: presencial,
    default_time_from: presencial ? activity.presencialTimeFrom : null,
    default_time_to: presencial ? activity.presencialTimeTo : null,
    default_location: presencial && activity.presencialLocation
      ? { lat: activity.presencialLocation.lat, lng: activity.presencialLocation.lng, label: activity.presencialLocation.label || null }
      : null,
  };
}

function toPlanDayModel(dto) {
  return {
    sequenceNo: dto.sequence_no,
    activities: (dto.activities ?? []).map(toPlanActivityModel),
  };
}

function toPlanDayPayload(day) {
  return {
    sequence_no: day.sequenceNo,
    activities: day.activities.map(toPlanActivityPayload),
  };
}

export function toTrainingPlanModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    ownerId: dto.owner_id,
    name: dto.name,
    description: dto.description,
    dayCount: dto.day_count,
    days: (dto.days ?? []).map(toPlanDayModel),
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export function toCreateTrainingPlanPayload(form) {
  return {
    owner_id: form.ownerId,
    name: form.name,
    description: form.description || null,
    day_count: form.dayCount,
    days: form.days.map(toPlanDayPayload),
  };
}

export function toUpdateTrainingPlanPayload(form) {
  const payload = {};
  if (form.name !== undefined) payload.name = form.name;
  if (form.description !== undefined) payload.description = form.description || null;
  if (form.days !== undefined) {
    payload.day_count = form.dayCount;
    payload.days = form.days.map(toPlanDayPayload);
  }
  return payload;
}

// ---------------------------------------------------------------------
// Tiers — catálogo real GET /api/v1/tiers (ver
// docs/superpowers/specs/2026-09-02-payments-fase0-frontend-design.md).
// ---------------------------------------------------------------------

export function toTierModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    name: dto.name,
    description: dto.description ?? null,
    paymentRequired: Boolean(dto.payment_required),
    roleId: dto.role_id,
    roleName: dto.role_name,
    tierAmount: dto.tier_amount ?? 0,
  };
}

// ---------------------------------------------------------------------
// Pagos — Fase 0 (checkout genérico, sin split). Ver
// docs/superpowers/specs/2026-09-02-payments-fase0-frontend-design.md.
// ---------------------------------------------------------------------

export function toCreatePreferencePayload(form) {
  const payload = {
    concept: form.concept,
    items: form.items.map((item) => ({ title: item.title, quantity: item.quantity, unit_price: item.unitPrice })),
  };
  if (form.description) payload.description = form.description;
  if (form.installmentId) payload.installment_id = form.installmentId;
  return payload;
}

export function toPreferenceResponseModel(dto) {
  if (!dto) return null;
  return { preferenceId: dto.preference_id, publicKey: dto.public_key };
}

export function toProcessPaymentPayload(form) {
  const payload = {
    token: form.token,
    transaction_amount: form.transactionAmount,
    payment_method_id: form.paymentMethodId,
    installments: form.installments,
    payer_email: form.payerEmail,
  };
  if (form.preferenceId) payload.preference_id = form.preferenceId;
  if (form.installmentId) payload.installment_id = form.installmentId;
  // `concept` es OBLIGATORIO en el pago de cuota de equipo: el backend lo usa
  // para disparar resolveTeamSplitConfig, que resuelve el access token de
  // Mercado Pago del entrenador. Sin él el pago se cobra con el token de
  // Paceron y el dinero NO le llega al entrenador — el monto es correcto y el
  // pago se aprueba igual, así que el bug solo se ve mirando en qué cuenta de
  // MP entró la plata (nunca contra mocks). Ver
  // docs/superpowers/specs/2026-09-26-team-subscription-join-payment-design.md.
  if (form.concept) payload.concept = form.concept;
  return payload;
}

export function toPaymentModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    amount: dto.amount,
    concept: dto.concept,
    createdAt: dto.created_at,
    currencyId: dto.currency_id,
    description: dto.description,
    externalReference: dto.external_reference,
    installments: dto.installments,
    payerEmail: dto.payer_email,
    paymentId: dto.payment_id,
    paymentMethodId: dto.payment_method_id,
    preferenceId: dto.preference_id,
    status: dto.status,
    statusDetail: dto.status_detail,
  };
}

// Historial de pagos del entrenador (GET /payments/received, ver
// services/payment-history.js). `netAmount` es el bruto menos la comisión de
// Paceron y lo calcula el backend; es null si el cobro no está aprobado.
export function toReceivedPaymentModel(dto) {
  if (!dto) return null;
  const payerName = [dto.payer?.name, dto.payer?.surname].filter(Boolean).join(' ');
  return {
    id: String(dto.id),
    mpPaymentId: dto.mp_payment_id,
    status: dto.status,
    statusGroup: dto.status_group,
    statusDetail: dto.status_detail,
    grossAmount: dto.gross_amount,
    netAmount: dto.net_amount ?? null,
    feeAmount: dto.fee_amount ?? null,
    feePercent: dto.fee_percent ?? null,
    currencyId: dto.currency_id,
    paymentMethodId: dto.payment_method_id,
    createdAt: dto.created_at,
    installmentId: dto.installment_id,
    installmentNumber: dto.installment_number,
    team: { id: String(dto.team?.id ?? ''), name: dto.team?.name ?? '' },
    payer: { id: String(dto.payer?.id ?? ''), fullName: payerName, email: dto.payer?.email ?? '' },
  };
}

// Pago del historial del usuario (GET /payments/history). Según `type` viene
// `tier`, o `team` + `trainer`; el otro par queda en null.
export function toHistoryPaymentModel(dto) {
  if (!dto) return null;
  const trainerName = [dto.trainer?.name, dto.trainer?.surname].filter(Boolean).join(' ');
  return {
    id: String(dto.id),
    mpPaymentId: dto.mp_payment_id,
    type: dto.type,
    status: dto.status,
    statusGroup: dto.status_group,
    statusDetail: dto.status_detail,
    amount: dto.amount,
    currencyId: dto.currency_id,
    paymentMethodId: dto.payment_method_id,
    createdAt: dto.created_at,
    installmentId: dto.installment_id,
    installmentNumber: dto.installment_number,
    dueDate: dto.due_date ?? null,
    tier: dto.tier ? { id: String(dto.tier.id), name: dto.tier.name, roleName: dto.tier.role_name } : null,
    team: dto.team ? { id: String(dto.team.id), name: dto.team.name } : null,
    trainer: dto.trainer ? { id: String(dto.trainer.id), fullName: trainerName } : null,
  };
}

// Página de un listado paginado del backend ({payments, has_more}).
export function toPaymentsPageModel(dto, mapItem) {
  return {
    items: (dto?.payments ?? []).map(mapItem),
    hasMore: Boolean(dto?.has_more),
  };
}

function toAmountBucket(dto) {
  return {
    grossAmount: dto.gross_amount ?? 0,
    netAmount: dto.net_amount ?? null,
    approvedCount: dto.approved_count ?? 0,
    netKnownCount: dto.net_known_count ?? 0,
  };
}

// Bloque de cuotas esperadas sin pagar del mes actual (a vencer o vencidas).
function toObligationsBlock(dto) {
  return {
    count: dto?.count ?? 0,
    amount: dto?.amount ?? 0,
    netAmount: dto?.net_amount ?? 0,
    items: (dto?.items ?? []).map((o) => ({
      key: `${o.team?.id}-${o.payer?.id}-${o.installment_number}`,
      teamId: String(o.team?.id ?? ''),
      teamName: o.team?.name ?? '',
      payerId: String(o.payer?.id ?? ''),
      payerName: [o.payer?.name, o.payer?.surname].filter(Boolean).join(' '),
      installmentNumber: o.installment_number,
      amount: o.amount,
      // Neto de la cuota (bruto − comisión de Paceron), lo calcula el backend.
      // null si el backend todavía no lo manda: nunca se estima.
      netAmount: o.net_amount ?? null,
      dueDate: o.due_date,
    })),
  };
}

// GET /payments/received/summary. `monthly` viene en orden y el último es el
// mes actual. `pending*` son las cuotas esperadas sin pagar que vencen en cada
// mes, y los dos bloques son lo que vence y lo que venció en el mes actual
// (change cobros-pendientes-y-vencimientos del backend).
export function toReceivedSummaryModel(dto) {
  if (!dto) return null;
  const monthly = (dto.monthly ?? []).map((m) => ({
    month: m.month,
    ...toAmountBucket(m),
    pendingAmount: m.pending_amount ?? 0,
    pendingNetAmount: m.pending_net_amount ?? 0,
    pendingCount: m.pending_count ?? 0,
  }));
  const overdue = toObligationsBlock(dto.overdue);
  const dueThisMonth = toObligationsBlock(dto.due_this_month);
  return {
    currencyId: dto.currency_id,
    months: dto.months,
    monthly,
    byTeam: (dto.by_team ?? []).map((t) => ({
      teamId: String(t.team_id),
      teamName: t.team_name,
      ...toAmountBucket(t),
      pendingCount: t.pending_count ?? 0,
      rejectedCount: t.rejected_count ?? 0,
    })),
    // Los períodos son campos nuevos. Si la API todavía no los devuelve (build
    // anterior), se reconstruyen con los datos que ya existían: `monthly` para
    // el mes en curso/mes pasado/trimestre y `overdue + due_this_month` para
    // "Todas". Así el KPI de pendientes coincide siempre con el gráfico.
    pendingPeriods: dto.pending_periods
      ? toPeriodAmounts(dto.pending_periods)
      : pendingPeriodsFromMonthly(monthly, overdue, dueThisMonth),
    rejectedPeriods: dto.rejected_periods
      ? toPeriodAmounts(dto.rejected_periods)
      : rejectedPeriodsFallback(dto),
    payers: (dto.payers ?? []).map((p) => ({
      id: String(p.id),
      fullName: [p.name, p.surname].filter(Boolean).join(' '),
      email: p.email ?? '',
    })),
    pendingCount: dto.pending_count ?? 0,
    rejectedCount: dto.rejected_count ?? 0,
    pendingAmount: dto.pending_amount ?? 0,
    pendingNetAmount: dto.pending_net_amount ?? 0,
    rejectedAmount: dto.rejected_amount ?? 0,
    rejectedNetAmount: dto.rejected_net_amount ?? 0,
    earliestMonth: dto.earliest_month ?? null,
    dueThisMonth,
    overdue,
    generatedAt: dto.generated_at,
  };
}

// Reconstruye los períodos de pendientes con el contrato anterior: el mes en
// curso y el anterior salen de `monthly`, el trimestre de esos tres meses y
// "Todas" es vencidas + mes en curso.
function pendingPeriodsFromMonthly(monthly, overdue, dueThisMonth) {
  const last = monthly[monthly.length - 1] ?? {};
  const previous = monthly[monthly.length - 2] ?? {};
  const quarter = monthly.slice(-3).reduce((acc, month) => ({
    count: acc.count + (month.pendingCount ?? 0),
    amount: acc.amount + (month.pendingAmount ?? 0),
    netAmount: acc.netAmount + (month.pendingNetAmount ?? 0),
  }), { count: 0, amount: 0, netAmount: 0 });
  const block = (month) => ({
    count: month.pendingCount ?? 0,
    amount: month.pendingAmount ?? 0,
    netAmount: month.pendingNetAmount ?? 0,
  });
  return {
    all: {
      count: (overdue.count ?? 0) + (dueThisMonth.count ?? 0),
      amount: (overdue.amount ?? 0) + (dueThisMonth.amount ?? 0),
      netAmount: (overdue.netAmount ?? 0) + (dueThisMonth.netAmount ?? 0),
    },
    current: block(last),
    last: block(previous),
    quarter,
  };
}

// El contrato anterior solo trae el total de rechazadas de la ventana, sin
// desglose mensual: se usa para "Todas" y los demás períodos quedan en cero
// hasta que la API devuelva `rejected_periods`.
function rejectedPeriodsFallback(dto) {
  return {
    all: { count: dto.rejected_count ?? 0, amount: dto.rejected_amount ?? 0, netAmount: dto.rejected_net_amount ?? 0 },
    current: { count: 0, amount: 0, netAmount: 0 },
    last: { count: 0, amount: 0, netAmount: 0 },
    quarter: { count: 0, amount: 0, netAmount: 0 },
  };
}

// Montos y cantidades por período de los KPIs (pending_periods /
// rejected_periods). Cada período ausente queda en cero.
function toPeriodAmounts(dto) {
  const amountPeriod = (block) => ({
    count: block?.count ?? 0,
    amount: block?.amount ?? 0,
    netAmount: block?.net_amount ?? 0,
  });
  return {
    all: amountPeriod(dto?.all),
    current: amountPeriod(dto?.current),
    last: amountPeriod(dto?.last),
    quarter: amountPeriod(dto?.quarter),
  };
}

// GET /admin/finance/summary — resumen de cobros de TODOS los entrenadores de
// la plataforma (Fase 6, modulo-administrador-sistema). Misma forma que
// toReceivedSummaryModel (reusa toAmountBucket/toObligationsBlock/
// toPeriodAmounts tal cual), pero `by_team` pasa a `by_trainer` con los
// equipos de cada entrenador anidados debajo (D8: ambos niveles en una sola
// respuesta), y sin `payers` — acá sería "todo corredor de la plataforma", no
// un selector de filtro útil. El endpoint es nuevo, así que siempre manda
// `pending_periods`/`rejected_periods` (sin el fallback que sí necesita
// toReceivedSummaryModel para builds de backend anteriores a ese campo).
export function toGlobalFinanceSummaryModel(dto) {
  if (!dto) return null;
  return {
    currencyId: dto.currency_id,
    months: dto.months,
    monthly: (dto.monthly ?? []).map((m) => ({
      month: m.month,
      ...toAmountBucket(m),
      pendingAmount: m.pending_amount ?? 0,
      pendingNetAmount: m.pending_net_amount ?? 0,
      pendingCount: m.pending_count ?? 0,
    })),
    byTrainer: (dto.by_trainer ?? []).map((t) => ({
      trainerId: String(t.trainer_id),
      trainerName: [t.trainer_name, t.trainer_surname].filter(Boolean).join(' '),
      ...toAmountBucket(t),
      teams: (t.teams ?? []).map((team) => ({
        teamId: String(team.team_id),
        teamName: team.team_name,
        ...toAmountBucket(team),
        pendingCount: team.pending_count ?? 0,
        rejectedCount: team.rejected_count ?? 0,
      })),
    })),
    pendingPeriods: toPeriodAmounts(dto.pending_periods),
    rejectedPeriods: toPeriodAmounts(dto.rejected_periods),
    pendingCount: dto.pending_count ?? 0,
    rejectedCount: dto.rejected_count ?? 0,
    pendingAmount: dto.pending_amount ?? 0,
    pendingNetAmount: dto.pending_net_amount ?? 0,
    rejectedAmount: dto.rejected_amount ?? 0,
    rejectedNetAmount: dto.rejected_net_amount ?? 0,
    earliestMonth: dto.earliest_month ?? null,
    dueThisMonth: toObligationsBlock(dto.due_this_month),
    overdue: toObligationsBlock(dto.overdue),
    generatedAt: dto.generated_at,
  };
}

// Próxima cuota sin pagar de una membresía de equipo o de una suscripción de
// tier (GET /payments/upcoming). `title`/`subtitle` ya vienen resueltos para la
// tarjeta: equipo y entrenador, o tier y rol.
export function toUpcomingPaymentModel(dto) {
  if (!dto) return null;
  const isTeam = dto.type === 'trainer_payment';
  const trainerName = [dto.trainer?.name, dto.trainer?.surname].filter(Boolean).join(' ');
  return {
    key: `${dto.type}-${isTeam ? dto.team?.id : dto.tier?.id}`,
    type: dto.type,
    // Para el botón "Pagar" (utils/payment-due.js#payRouteFor).
    teamId: isTeam ? dto.team?.id ?? null : null,
    tierRoleName: isTeam ? null : dto.tier?.role_name ?? null,
    title: isTeam ? dto.team?.name ?? '' : dto.tier?.name ?? '',
    subtitle: isTeam ? trainerName : dto.tier?.role_name ? `Tier ${dto.tier.role_name}` : 'Tier',
    installmentNumber: dto.installment_number,
    amount: dto.amount,
    currencyId: dto.currency_id ?? 'ARS',
    dueDate: dto.due_date,
    overdue: Boolean(dto.overdue),
    overdueCount: dto.overdue_count ?? 0,
  };
}

// GET /dashboard/trainer-home-kpis. Los KPIs no se calculan acá: se normalizan
// los agregados del backend a números seguros para que la vista solo formatee.
function toHomeCount(value) {
  const count = Number(value);
  return Number.isFinite(count) ? count : 0;
}

function toHomeAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function toTrainerHomeKpisModel(dto) {
  if (!dto) return null;
  const sessions = dto.sessions ?? {};
  const structure = dto.structure ?? {};
  const collections = dto.collections ?? {};
  return {
    period: dto.period ?? 'month',
    referenceDate: dto.reference_date ?? '',
    from: dto.from ?? '',
    to: dto.to ?? '',
    daysConsidered: toHomeCount(dto.days_considered),
    sessions: {
      scheduled: toHomeCount(sessions.scheduled),
      realized: toHomeCount(sessions.realized),
      presencialScheduled: toHomeCount(sessions.presencial_scheduled),
      presencialRealized: toHomeCount(sessions.presencial_realized),
    },
    structure: {
      activeTeams: toHomeCount(structure.active_teams),
      activeRunners: toHomeCount(structure.active_runners),
    },
    collections: {
      currencyId: collections.currency_id ?? 'ARS',
      netCollected: toHomeAmount(collections.net_collected),
      pendingAmount: toHomeAmount(collections.pending_amount),
      pendingCount: toHomeCount(collections.pending_count),
    },
  };
}

// Fase 1 de pagos — GET /users/{id}/subscriptions/current y la
// respuesta de PUT /users/{id}/roles/{role_id}/tier comparten
// exactamente el mismo shape (ChangeTierResponse ===
// CurrentSubscriptionResponse en el swagger), un solo normalizer sirve
// para las dos. Ver docs/superpowers/specs/2026-09-03-payments-fase1-tier-upgrade-design.md.
export function toSubscriptionModel(dto) {
  if (!dto) return null;
  return {
    subscriptionId: dto.subscription_id ?? null,
    subscriptionStatus: dto.subscription_status ?? null,
    installmentId: dto.installment_id ?? null,
    installmentNumber: dto.installment_number ?? null,
    installmentAmount: dto.installment_amount ?? null,
    nextDueDate: dto.next_due_date ?? null,
    blockedDate: dto.blocked_date ?? null,
    paidInstallments: dto.paid_installments ?? 0,
    tier: dto.tier ? {
      id: dto.tier.id,
      name: dto.tier.name,
      hierarchy: dto.tier.hierarchy ?? null,
      paymentRequired: Boolean(dto.tier.payment_required),
    } : null,
    role: dto.role ? { id: dto.role.id, name: dto.role.name } : null,
    mercadopago: dto.mercadopago ? { publicKey: dto.mercadopago.public_key } : null,
  };
}

// ---------------------------------------------------------------------
// Suscripción a un equipo — el corredor le paga la mensualidad al
// ENTRENADOR (split), distinto de toSubscriptionModel (tier, el usuario
// le paga a Paceron). GET /api/v1/users/{id}/teams/{team_id}/subscription.
// Ver docs/superpowers/specs/2026-09-26-team-subscription-join-payment-design.md.
// ---------------------------------------------------------------------

export function toTeamSubscriptionModel(dto) {
  if (!dto) return null;
  return {
    team: dto.team ? {
      id: String(dto.team.id),
      name: dto.team.name,
      membershipFee: dto.team.membership_fee ?? 0,
    } : null,
    membership: dto.membership ? {
      // first_payment_pending | active (el enum del backend suma ended/canceled).
      // NO son los valores de SUBSCRIPTION_STATUSES de store/team-store.js.
      subscriptionStatus: dto.membership.subscription_status ?? null,
      initAmount: dto.membership.init_amount ?? 0,
      paidInstallments: dto.membership.paid_installments ?? 0,
      startDate: dto.membership.start_date ?? null,
    } : null,
    // Ausente cuando el equipo es gratis o no hay nada por pagar.
    nextInstallment: dto.next_installment ? {
      installmentId: dto.next_installment.installment_id,
      installmentNumber: dto.next_installment.installment_number,
      installmentAmount: dto.next_installment.installment_amount,
      nextDueDate: dto.next_installment.next_due_date ?? null,
      blockedDate: dto.next_installment.blocked_date ?? null,
    } : null,
    hasDebt: Boolean(dto.has_debt),
    // OJO: `publicKey` acá es la key de INTEGRADOR de Paceron, no la del
    // vendedor — no sirve para el brick (mezclarla con el access token del
    // entrenador da el error 2034 "Invalid users involved" de MP). La key del
    // brick sale de POST /payments/preference. De acá se usan solo `concept` y
    // `marketplace`, como señal de que el equipo cobra.
    mercadopago: dto.mercadopago ? {
      publicKey: dto.mercadopago.public_key,
      concept: dto.mercadopago.concept,
      marketplace: Boolean(dto.mercadopago.marketplace),
    } : null,
  };
}

// GET /teams/{id}/subscriptions (Gap 41) -- estado de cuota de todos los
// corredores activos de un equipo, para el entrenador. `userId` como string
// (mismo criterio que toda la app: un id que termina en una query key/body de
// request necesita un solo tipo en todos los call sites, ver CLAUDE.md). El
// `status` de cada miembro ya viene listo para el badge (active/overdue/
// first_payment_pending) -- la traducción a los labels en español vive en
// team-detail-screen.jsx, junto a SUBSCRIPTION_META.
export function toTeamSubscriptionsListModel(dto) {
  if (!dto) return { teamId: null, membershipFee: 0, members: [] };
  return {
    teamId: dto.team_id != null ? String(dto.team_id) : null,
    membershipFee: dto.membership_fee ?? 0,
    members: (dto.members ?? []).map((m) => ({
      userId: String(m.user_id),
      status: m.status ?? null,
      subscriptionStatus: m.subscription_status ?? null,
      hasDebt: Boolean(m.has_debt),
      initAmount: m.init_amount ?? 0,
      paidInstallments: m.paid_installments ?? 0,
    })),
  };
}

// GET /api/v1/team-configuration — topes de creación/edición de equipo
// derivados del tier del ENTRENADOR autenticado (no del equipo).
export function toTeamConfigurationModel(dto) {
  if (!dto) return null;
  return {
    maxMembers: dto.max_members ?? null,
    minimumFee: dto.minimum_fee ?? 0,
  };
}

// ---------------------------------------------------------------------
// Calendario de grupo (GroupAssignment, antes GroupCalendarDay) — ver
// docs/superpowers/specs/2026-11-21-multi-assignment-per-day-design.md.
// IDs como string (mismo criterio que toSessionModel/toGroupModel) para
// evitar el bug de tipo ya documentado en CLAUDE.md ("IDs numéricos en
// bodies de request") — toAssignmentPayload los vuelve a Number() donde
// el backend lo espera.
// ---------------------------------------------------------------------

// SessionInstance embebida (copia congelada — ver
// docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md §3.1bis). `sourceSessionId`/
// `sourceExerciseId` (Gap 7, resuelto 2026-09-21) son el id de catálogo
// que originó la instancia — informativos, pueden venir `null` en
// instancias creadas antes de este cambio (sin backfill) o si el origen
// se borró. NUNCA usar `id` (el de la instancia) para preseleccionar el
// select de sesión al editar — no es un id de catálogo.
export function toSessionInstanceModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    name: dto.name,
    description: dto.description ?? null,
    sourceSessionId: dto.session_id != null ? String(dto.session_id) : null,
    exercises: (dto.exercises ?? []).map((e) => ({
      id: String(e.id),
      name: e.name,
      role: e.role,
      repeatCount: e.repeat_count ?? 1,
      restMinutes: e.rest_minutes ?? 0,
      sourceExerciseId: e.exercise_id != null ? String(e.exercise_id) : null,
      // Lo que hay que hacer en cada serie (utils/session-plan.js).
      kind: e.kind ?? null,
      description: e.description || null,
      intensity: e.intensity ?? null,
      minutes: e.minutes ?? null,
      distanceM: e.distance_m ?? null,
      speedKph: e.speed_kph ?? null,
      muscleGroup: e.muscle_group || null,
      videoUrl: e.video_url || null,
    })),
    // Gap 26 -- SOLO el detalle standalone (GET /session-instances/:id) los
    // setea (ApplyPresencialState); la copia embebida del calendario nunca
    // los trae (omitempty del lado del backend), así que quedan `null` ahí a
    // propósito -- no es un dato faltante, es un día no presencial o una
    // fuente que nunca los calcula.
    presencialOpen: dto.presencial_open ?? null,
    openedAt: dto.opened_at ?? null,
    closedAt: dto.closed_at ?? null,
  };
}

// toGroupAssignmentModel reemplaza a toGroupCalendarDayModel (change
// multi-assignment-per-day, 2026-11-21) — el backend pasó de un día con a
// lo sumo una asignación a N asignaciones por fecha, direccionadas por
// `id` propio. `time_from`/`time_to`/`location` llegan SIN el prefijo
// `presencial_` (renombre de columna end-to-end, §7.1/§7.2 de la spec):
// el horario ahora es válido para cualquier `kind`/`is_presencial`, no
// solo para training presencial, así que el nombre viejo mentía.
export function toGroupAssignmentModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    groupId: String(dto.group_id),
    date: dto.date,
    kind: dto.kind,
    otherName: dto.other_name ?? null,
    sessionInstance: toSessionInstanceModel(dto.session_instance),
    cancelledReason: dto.cancelled_reason ?? null,
    isPresencial: Boolean(dto.is_presencial),
    timeFrom: dto.time_from ?? null,
    timeTo: dto.time_to ?? null,
    location: dto.location
      ? { lat: dto.location.lat, lng: dto.location.lng, label: dto.location.label ?? null }
      : null,
    position: dto.position,
    sourcePlanId: dto.source_plan_id != null ? String(dto.source_plan_id) : null,
  };
}

// Asignación de la vista agregada (member-calendar/administered-calendar,
// Gap 11) — todo lo de toGroupAssignmentModel más group/team resueltos
// server-side y presencial_collision. Ese último campo lo mandan LOS DOS
// endpoints desde Gap 45.F (antes solo administered-calendar), así que el
// calendario propio del corredor lee la colisión con el mismo árbol
// agregado, sin componente aparte. Ojo: la pinta en el DETALLE del día
// (DayGrid/DayDetailModal), no en la celda del mes — ahí el corredor va con
// showCollisions={false} a propósito, ver Gap 45.F.
export function toAggregatedAssignmentModel(dto) {
  const base = toGroupAssignmentModel(dto);
  if (!base) return null;
  return {
    ...base,
    groupName: dto.group_name,
    teamId: String(dto.team_id),
    teamName: dto.team_name,
    presencialCollision: dto.presencial_collision
      ? { type: dto.presencial_collision.type, conflicts: dto.presencial_collision.conflicts }
      : null,
  };
}

// Sentinel de "mantener la instancia actual, no reasignar" — Gap 7
// resuelto 2026-09-21: el backend ahora permite omitir `session_id` en un
// día `training` que ya tiene instancia, y la conserva sin reinstanciar.
// Sobrevive sin cambios al change multi-assignment-per-day (§8.2).
export const KEEP_CURRENT_SESSION = '__keep__';

// toAssignmentPayload reemplaza a toCalendarDayPayload — body de
// POST/PUT /groups/{id}/calendar(/assignments/{id}) (§8.2). Cambios de
// fondo contra el payload viejo:
// - `time_from`/`time_to`/`location` ya no dependen de `kind==='training'`
//   ni de `isPresencial` (§7.2, horario desacoplado de la presencialidad):
//   se mandan para cualquier kind que los traiga, incluido `other`.
// - `is_presencial` se manda para cualquier kind salvo `cancelled` (que
//   hereda lo que tenía antes y no se edita).
// - `date` se incluye SOLO si el assignment lo trae (Ruling C): el POST
//   la requiere, el PUT la ignora — no hay payload builder separado por
//   verbo, el caller decide pasando o no `date` en el objeto.
// - `session_id` sigue sin mandarse si `sessionId === KEEP_CURRENT_SESSION`
//   (Gap 7, regresión preservada) ni para `cancelled` (el backend lo
//   preserva del lado suyo).
export function toAssignmentPayload(assignment) {
  const payload = { kind: assignment.kind };

  if (assignment.date != null) {
    payload.date = assignment.date;
  }

  if (assignment.kind === 'other') {
    payload.other_name = assignment.otherName;
  }

  if (assignment.kind === 'training') {
    if (assignment.sessionId !== KEEP_CURRENT_SESSION) {
      payload.session_id = Number(assignment.sessionId);
    }
  }

  if (assignment.kind === 'cancelled') {
    payload.cancelled_reason = assignment.cancelledReason;
  }

  if (assignment.kind !== 'cancelled') {
    payload.is_presencial = Boolean(assignment.isPresencial);
    if (assignment.timeFrom != null && assignment.timeTo != null) {
      payload.time_from = assignment.timeFrom;
      payload.time_to = assignment.timeTo;
    }
    if (assignment.isPresencial) {
      payload.location = assignment.location
        ? { lat: assignment.location.lat, lng: assignment.location.lng, label: assignment.location.label || null }
        : null;
    }
  }

  return payload;
}

// Body de POST /groups/{id}/calendar/stamp — ver
// docs/BACKEND_CALENDAR_ASSIGNMENTS_SPEC.md §4. `exclude_dates` (Gap 8,
// resuelto) es opcional — fechas del rango que se saltan por completo,
// sin importar conflicto ni `force`.
export function toStampPayload({ planId, startDate, force, excludeDates }) {
  return { plan_id: Number(planId), start_date: startDate, force: Boolean(force), exclude_dates: excludeDates ?? [] };
}

// Body de POST /groups/{id}/calendar/bulk — mismo shape por-asignación
// que toAssignmentPayload, con `dates` agregado (el backend AGREGA ese
// contenido a cada fecha listada, ya no pisa — §8.3).
export function toBulkAssignPayload({ dates, day }) {
  return { dates, ...toAssignmentPayload(day) };
}

// --- Registro de Sesión / revisión (spec 2026-09-24-session-registration-review) ---

// Estado de la sesión del corredor desde el backend (runner_session). La
// ausencia de fila (404) NO es un modelo — el caller la interpreta como
// "sin estado" (modo manual).
export function toRunnerSessionModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    sessionInstanceId: String(dto.session_instance_id),
    athleteUserId: String(dto.athlete_user_id),
    status: dto.status,
    startDate: dto.start_date ?? null,
    endDate: dto.end_date ?? null,
  };
}

// Un workout_feedback de una sesión (una fila por set registrado).
export function toSessionFeedbackModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    assignedSessionId: String(dto.assigned_session_id),
    assignedExerciseId: String(dto.assigned_exercise_id),
    athleteUserId: String(dto.athlete_user_id),
    teamId: dto.team_id != null ? String(dto.team_id) : null,
    exerciseName: dto.exercise_name ?? null,
    setNumber: dto.set_number,
    completionStatus: toCompletionStatus(dto.completion_status),
    startedAt: dto.started_at ?? null,
    endedAt: dto.ended_at ?? null,
    durationMs: dto.duration_ms ?? null,
    activeDurationMs: dto.active_duration_ms ?? null,
    distanceMeters: dto.distance_meters ?? null,
    reportSource: dto.report_source ?? null,
    pointsCount: dto.points_count ?? 0,
    annotations: dto.annotations ?? null,
    createdAt: dto.created_at ?? null,
    updatedAt: dto.updated_at ?? null,
  };
}

// Estado batch de participantes de una sesión (Gap 47): roster activo con su
// runner_session (o null) y el feedback resumido para derivar progreso.
export function toSessionParticipantsStatusModel(dto) {
  if (!dto) return null;
  return {
    sessionInstanceId: dto.session_instance_id != null ? String(dto.session_instance_id) : null,
    teamId: dto.team_id != null ? String(dto.team_id) : null,
    groupId: dto.group_id != null ? String(dto.group_id) : null,
    participants: (dto.participants ?? []).map((participant) => {
      const runnerSession = toRunnerSessionModel(participant.runner_session);
      return {
        userId: String(participant.athlete_user_id),
        runnerSession,
        runnerStatus: runnerSession?.status ?? null,
      };
    }),
    feedback: (dto.feedback ?? []).map(toSessionFeedbackModel).filter(Boolean),
  };
}

// Feedbacks de una sesión agrupados por ejercicio y ordenados por set — el
// shape que consume la vista A de la pantalla de revisión.
export function toSessionFeedbackListModel(dtos = []) {
  const byExercise = new Map();
  for (const dto of dtos) {
    const feedback = toSessionFeedbackModel(dto);
    if (!feedback) continue;
    if (!byExercise.has(feedback.assignedExerciseId)) byExercise.set(feedback.assignedExerciseId, []);
    byExercise.get(feedback.assignedExerciseId).push(feedback);
  }
  return Array.from(byExercise.entries()).map(([exerciseId, sets]) => ({
    exerciseId,
    sets: sets.sort((a, b) => a.setNumber - b.setNumber),
  }));
}

// Arma las filas por serie de la vista A: contra el shape del
// session_instance (que lista los ejercicios y cuántas series tienen) se
// mergea el feedback de cada serie (output ya agrupado de
// toSessionFeedbackListModel). Serie sin feedback → "sin registro"; feedback
// skipped → "Saltada"; el resto "Completada" con sus valores.
export function buildSessionReviewModel(sessionInstance, feedbackGroups = []) {
  const exercises = sessionInstance?.exercises ?? [];
  // Array.isArray, no solo el default de arriba -- el default de un
  // parámetro solo cubre `undefined` explícito; `null` o cualquier otra
  // forma no-array rompía igual (bug real reportado, 2026-10-08, durante
  // rondas de demo-restore del backend).
  const groups = Array.isArray(feedbackGroups) ? feedbackGroups : [];
  const feedbackByExercise = new Map(groups.map((group) => [String(group.exerciseId), group.sets]));

  return exercises.map((exercise) => {
    const setsForExercise = feedbackByExercise.get(String(exercise.id)) ?? [];
    const usesLegacySetNumbers = setsForExercise.some((f) => f.setNumber === 0);
    const rows = Array.from({ length: Math.max(1, exercise.repeatCount ?? 1) }, (_, i) => {
      const setNumber = i + 1;
      const feedback = setsForExercise.find((f) => f.setNumber === (usesLegacySetNumbers ? setNumber - 1 : setNumber)) ?? null;
      const status = feedback ? feedback.completionStatus : 'unregistered';
      return { setNumber, status, feedback };
    });
    return { exerciseId: exercise.id, exerciseName: exercise.name, restMinutes: exercise.restMinutes ?? 0, rows };
  });
}

// Body de POST /api/v1/session-instances/:id/runner — start_date siempre
// presente (yo entro cuando toca Play/primer ingreso manual), ids a Number.
// competitionId (Gap 33 punto 29, Spec 4b) es opcional -- solo viaja cuando
// el entrenamiento arranca dentro de la ventana de una competencia type=
// 'metric' activa (ver utils/competition-match.js); una sesión normal no lo
// manda.
export function toRunnerSessionStartPayload({ startDate, athleteUserId, competitionId }) {
  const payload = { start_date: startDate };
  if (athleteUserId != null) payload.athlete_user_id = Number(athleteUserId);
  if (competitionId != null) payload.competition_id = Number(competitionId);
  return payload;
}

// PATCH de un workout_feedback — mandamos solo lo que se editó (el backend
// valida >= 0; null se omite para no pisar). Aplica solo a rows 'completed'.
// started_at/ended_at viajan como ISO (el backend los parsea a TIMESTAMPTZ);
// contra el backend SIEMPRE en ms, la vista decide si muestra seg o ms.
export function toFeedbackEditPayload({ startedAt, endedAt, durationMs, activeDurationMs, distanceMeters, annotations }) {
  const payload = {};
  if (startedAt != null) payload.started_at = startedAt;
  if (endedAt != null) payload.ended_at = endedAt;
  if (durationMs != null) payload.duration_ms = Math.round(Number(durationMs));
  if (activeDurationMs != null) payload.active_duration_ms = Math.round(Number(activeDurationMs));
  if (distanceMeters != null) payload.distance_meters = Number(distanceMeters);
  if (annotations !== undefined) payload.annotations = annotations;
  return payload;
}

// Historial de entrenamientos realizados (Gap 13) — una fila por
// serie/set de workout_feedback, cruzando sesiones/equipos/grupos.
export function toWorkoutFeedbackHistoryItemModel(dto) {
  return {
    id: String(dto.id),
    athleteUserId: String(dto.athlete_user_id),
    athleteName: dto.athlete_name,
    teamId: dto.team_id != null ? String(dto.team_id) : null,
    teamName: dto.team_name,
    groupId: dto.group_id != null ? String(dto.group_id) : null,
    groupName: dto.group_name,
    sessionInstanceId: String(dto.session_instance_id),
    date: dto.date,
    sessionName: dto.session_name,
    exerciseId: String(dto.exercise_id),
    exerciseName: dto.exercise_name,
    catalogExerciseId: dto.catalog_exercise_id != null ? String(dto.catalog_exercise_id) : null,
    setNumber: dto.set_number,
    completionStatus: toCompletionStatus(dto.completion_status),
    durationMs: dto.duration_ms,
    activeDurationMs: dto.active_duration_ms,
    distanceMeters: dto.distance_meters,
    startedAt: dto.started_at,
    endedAt: dto.ended_at,
    // Gap 40, resuelto 2026-11-06: huérfanos (sin día/equipo/grupo) vienen
    // `false` del backend -- se ven como async. `?? false` cubre además un
    // backend viejo sin el campo todavía.
    isPresencial: dto.is_presencial ?? false,
  };
}

export function toWorkoutFeedbackHistoryResponseModel(dto) {
  return {
    items: (dto.items ?? []).map(toWorkoutFeedbackHistoryItemModel),
    total: dto.total,
    page: dto.page,
    pageSize: dto.page_size,
    availableAthletes: (dto.available_athletes ?? []).map((a) => ({ id: String(a.id), name: a.name })),
    availableExercises: (dto.available_exercises ?? []).map((e) => ({ id: String(e.id), name: e.name })),
  };
}

// Mensajería en sesión presencial en vivo (Gap 27). `recipientUserIds`
// siempre array de strings (nunca null) -- el backend ya lo normaliza a `[]`
// cuando recipient_mode es 'all'.
export function toSessionMessageModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    sessionInstanceId: String(dto.session_instance_id),
    senderUserId: String(dto.sender_user_id),
    senderRole: dto.sender_role,
    type: dto.type,
    recipientMode: dto.recipient_mode,
    recipientUserIds: (dto.recipient_user_ids ?? []).map((id) => String(id)),
    body: dto.body,
    replyToMessageId: dto.reply_to_message_id != null ? String(dto.reply_to_message_id) : null,
    createdAt: dto.created_at,
  };
}

// Payload del POST -- `sender_user_id`/`sender_role` NUNCA van en el body (el
// backend los deriva del token, ver Gap 27); si algún caller los pasara por
// error, esta función los descarta a propósito. `recipient_user_ids` entra
// como strings (todo id en el modal/hooks de esta feature es string, mismo
// criterio que el resto del repo) pero el backend espera `int[]` -- sin el
// Number() acá, el mismo bug ya documentado en CLAUDE.md ("IDs numéricos en
// bodies de request") se repetiría.
export function toSessionMessagePayload({ type, recipientMode, recipientUserIds, body, replyToMessageId }) {
  const payload = {
    type,
    recipient_mode: recipientMode,
    recipient_user_ids: (recipientUserIds ?? []).map((id) => Number(id)),
    body,
  };
  if (replyToMessageId != null) payload.reply_to_message_id = Number(replyToMessageId);
  return payload;
}

// --- Comparación planificado vs realizado (Gap 35) ---------------------------
// Contrato del change comparacion-planificado-realizado del backend. Los
// objetivos y desviaciones que no aplican vienen null y se conservan null: el
// front los muestra como "sin objetivo", nunca como 0.

const idOrNull = (value) => (value == null ? null : String(value));
const numOrNull = (value) => (value == null ? null : Number(value));

function toComparisonTotals(dto) {
  return {
    plannedSets: dto?.planned_sets ?? 0,
    completedSets: dto?.completed_sets ?? 0,
    skippedSets: dto?.skipped_sets ?? 0,
    unregisteredSets: dto?.unregistered_sets ?? 0,
    plannedDurationMs: numOrNull(dto?.planned_duration_ms),
    actualDurationMs: dto?.actual_duration_ms ?? 0,
    plannedDistanceM: numOrNull(dto?.planned_distance_m),
    actualDistanceM: dto?.actual_distance_m ?? 0,
  };
}

function toComparisonHeader(dto) {
  return {
    sessionInstanceId: String(dto.session_instance_id),
    date: dto.date,
    sessionName: dto.session_name ?? '',
    teamId: idOrNull(dto.team_id),
    teamName: dto.team_name ?? null,
    groupId: idOrNull(dto.group_id),
    groupName: dto.group_name ?? null,
    isPresencial: Boolean(dto.is_presencial),
    kinds: dto.kinds ?? [],
    status: dto.status ?? 'none',
    compliancePct: dto.compliance_pct ?? 0,
  };
}

function toComparisonSetModel(dto) {
  return {
    setNumber: dto.set_number,
    status: dto.status,
    extra: Boolean(dto.extra),
    feedbackId: idOrNull(dto.feedback_id),
    durationMs: numOrNull(dto.duration_ms),
    distanceMeters: numOrNull(dto.distance_meters),
    paceSecPerKm: numOrNull(dto.pace_sec_per_km),
    rpe: numOrNull(dto.rpe),
    compliancePct: numOrNull(dto.compliance_pct),
    deviationDurationMs: numOrNull(dto.deviation_duration_ms),
    deviationDistanceM: numOrNull(dto.deviation_distance_m),
  };
}

function toComparisonExerciseModel(dto) {
  return {
    exerciseInstanceId: String(dto.exercise_instance_id),
    name: dto.name ?? '',
    role: dto.role ?? null,
    kind: dto.kind ?? null,
    intensity: dto.intensity ?? null,
    hasTarget: Boolean(dto.has_target),
    planned: {
      sets: dto.planned?.sets ?? 1,
      minutes: numOrNull(dto.planned?.minutes),
      distanceM: numOrNull(dto.planned?.distance_m),
      speedKph: numOrNull(dto.planned?.speed_kph),
      paceSecPerKm: numOrNull(dto.planned?.pace_sec_per_km),
    },
    sets: (dto.sets ?? []).map(toComparisonSetModel),
    completedSets: dto.completed_sets ?? 0,
    skippedSets: dto.skipped_sets ?? 0,
    compliancePct: dto.compliance_pct ?? 0,
  };
}

export function toSessionComparisonModel(dto) {
  if (!dto) return null;
  return {
    ...toComparisonHeader(dto),
    athleteUserId: idOrNull(dto.athlete_user_id),
    startedAt: dto.started_at ?? null,
    endedAt: dto.ended_at ?? null,
    exercises: (dto.exercises ?? []).map(toComparisonExerciseModel),
    totals: toComparisonTotals(dto.totals),
  };
}

export function toComparisonListModel(dto) {
  if (!dto) return null;
  return {
    dateFrom: dto.date_from,
    dateTo: dto.date_to,
    // En la lista los totales vienen aplanados en cada sesión.
    // Una sesión de hoy sin terminar se lista pero no entra al promedio. Sin el
    // campo (backend anterior), cuenta.
    sessions: (dto.sessions ?? []).map((s) => ({ ...toComparisonHeader(s), totals: toComparisonTotals(s), countsForAverage: s.counts_for_average ?? true })),
    summary: {
      sessionsPlanned: dto.summary?.sessions_planned ?? 0,
      sessionsWithActivity: dto.summary?.sessions_with_activity ?? 0,
      sessionsAveraged: dto.summary?.sessions_averaged ?? dto.summary?.sessions_planned ?? 0,
      avgCompliancePct: dto.summary?.avg_compliance_pct ?? 0,
    },
  };
}

// Rachas del corredor (Gap 30). `hasUnseen` alimenta el punto rojo
// transversal (Gap 34) -- hooks/use-gamification-badge.js lo lee de acá.
export function toStreaksModel(dto) {
  if (!dto) return null;
  return {
    strict: { current: dto.strict.current, best: dto.strict.best },
    flexible: { current: dto.flexible.current, best: dto.flexible.best },
    days: dto.days.map((d) => ({
      date: d.date,
      strictStatus: d.strict_status,
      flexibleStatus: d.flexible_status,
    })),
    hasUnseen: dto.has_unseen ?? false,
  };
}

// Catálogo de logros (Gap 31) -- config estática, no cambia por usuario.
export function toAchievementCatalogItemModel(dto) {
  if (!dto) return null;
  return {
    id: dto.id,
    family: dto.family,
    name: dto.name,
    description: dto.description,
    iconKey: dto.icon_key,
    // `icon_name` (2026-11-13): glyph real de MaterialCommunityIcons --
    // `icon_key` nunca lo fue (es la clave semántica del logro, igual a
    // `id`). Se valida/con fallback recién al RENDERIZAR
    // (utils/achievement-icon.js#resolveAchievementIconName), no acá --
    // el modelo lleva el dato crudo tal cual llega.
    iconName: dto.icon_name ?? null,
    threshold: dto.threshold ?? null,
    unit: dto.unit ?? null,
  };
}

// Progreso real de un usuario para un logro puntual (Gap 31). `count`
// siempre presente (corrección 2026-10-14) -- `?? null` es defensivo para
// mientras el backend no tenga el fix desplegado, no para el caso normal.
export function toUserAchievementModel(dto) {
  if (!dto) return null;
  return {
    achievementId: dto.achievement_id,
    // Cuánto lleva, en la unidad del catálogo. null si no se pudo calcular.
    count: dto.count ?? null,
    unlockedAt: dto.unlocked_at ?? null,
    lastUnlockedAt: dto.last_unlocked_at ?? null,
    hasUnseen: dto.has_unseen ?? false,
  };
}

// Estampa o trofeo de la vitrina (Gap 31) -- entidad transversal, compartida
// entre logros contador y competencias (Spec 4 emitirá las de tipo
// 'competition', acá solo se consumen).
export function toStampModel(dto) {
  if (!dto) return null;
  return {
    id: dto.id,
    type: dto.type,
    sourceId: dto.source_id,
    sourceName: dto.source_name,
    iconKey: dto.icon_key,
    grantedAt: dto.granted_at,
    count: dto.count,
  };
}

// Leaderboard de equipo (Gap 32). `value` siempre número plano -- el
// formateo por métrica vive en utils/leaderboard-metric-format.js, nunca
// acá.
export function toLeaderboardModel(dto) {
  if (!dto) return null;
  return {
    rows: (dto.rows ?? []).map((r) => ({ userId: r.user_id, name: r.name, avatarUrl: r.avatar_url ?? null, value: r.value, rank: r.rank })),
    viewerRank: dto.viewer_rank ? { userId: dto.viewer_rank.user_id, value: dto.viewer_rank.value, rank: dto.viewer_rank.rank } : null,
    record: dto.record ? { userId: dto.record.user_id, name: dto.record.name, value: dto.record.value, achievedAt: dto.record.achieved_at } : null,
  };
}

// Competencias (Gap 33). `winnerUserIds`/`participantUserIds` siempre
// arrays de strings (mismo criterio que el resto del repo para ids) --
// `winner_user_ids` es plural de verdad (empate exacto = todos ganan, no
// hay desempate adicional).
export function toCompetitionModel(dto) {
  if (!dto) return null;
  return {
    id: String(dto.id),
    // Opcional: las competencias anteriores al campo no lo tienen (ver
    // utils/competition-title.js#buildCompetitionName).
    name: dto.name ?? null,
    teamId: String(dto.team_id),
    groupId: dto.group_id != null ? String(dto.group_id) : null,
    type: dto.type,
    metric: dto.metric ?? null,
    startAt: dto.start_at,
    endAt: dto.end_at ?? null,
    // Bug real confirmado contra el backend 2026-10-29: `route` viaja como
    // STRING (GeoJSON serializado, `json:"route,omitempty"` en el Go DTO),
    // no como objeto -- el mock SÍ guardaba/devolvía el objeto directo, así
    // que esto nunca se notó contra mocks.
    route: dto.route ? JSON.parse(dto.route) : null,
    // Gap 35 -- instancia sintética de una competencia de ruta, null para
    // type='metric'. Sin esto no hay forma de pedir el detalle de un
    // intento viejo por API (ver route-attempt-detail-screen.jsx).
    sessionInstanceId: dto.session_instance_id != null ? String(dto.session_instance_id) : null,
    acceptanceRadiusMeters: dto.acceptance_radius_meters ?? null,
    // Gap 36 -- tope de intentos de una competencia de ruta, null para
    // type='metric'. Default 1 ya lo aplica el backend/mock si viene
    // ausente -- este normalizer no inventa un default propio, solo
    // refleja lo que llegó.
    maxAttempts: dto.max_attempts ?? null,
    // Bug real confirmado contra el backend 2026-10-29: el campo real es
    // `participants`, no `participant_user_ids` -- con el nombre viejo esto
    // leía siempre `[]` contra el backend real (el mock SÍ usaba
    // `participant_user_ids`, por eso nunca se notó).
    participantUserIds: (dto.participants ?? []).map((id) => String(id)),
    createdByUserId: dto.created_by_user_id != null ? String(dto.created_by_user_id) : null,
    createdByRole: dto.created_by_role,
    status: dto.status,
    approvedByUserId: dto.approved_by_user_id != null ? String(dto.approved_by_user_id) : null,
    rejectionReason: dto.rejection_reason ?? null,
    winnerUserIds: (dto.winner_user_ids ?? []).map((id) => String(id)),
    finishedAt: dto.finished_at ?? null,
  };
}

// Detalle de competencia (GET /competitions/{id}, Gap 33 punto 23) -- mismo
// modelo que toCompetitionModel más `progress`, que el detalle agrega y el
// listado no trae. `progress` llega como `[{user_id, value}]`, sin
// name/avatar/rank (más chico que una fila de leaderboard a propósito) --
// el caller resuelve el nombre contra el roster ya cargado, mismo patrón
// que memberName() en components/team/competitions-tab.jsx.
export function toCompetitionDetailModel(dto) {
  if (!dto) return null;
  return {
    ...toCompetitionModel(dto),
    // Gap 36 -- compliance_ratio/duration_ms/session_instance_id solo
    // llegan con datos reales para type='route' (el mejor intento de ese
    // atleta); quedan null/ausentes para type='metric', donde `value` sigue
    // siendo el campo real.
    progress: (dto.progress ?? []).map((p) => ({
      userId: String(p.user_id),
      value: p.value,
      complianceRatio: p.compliance_ratio ?? null,
      durationMs: p.duration_ms ?? null,
      sessionInstanceId: p.session_instance_id != null ? String(p.session_instance_id) : null,
      // `hasAttempt` -- distingue "intentó pero compliance_ratio no se
      // pudo calcular" (ej. menos de 2 puntos GPS) de "nunca intentó";
      // ausente del lado real todavía (el backend no calcula esto, ver
      // Gap 36 en docs/BACKEND_API_GAPS.md) -- `Boolean(undefined)` cae en
      // `false`, mismo comportamiento de hoy (siempre "Sin intentos") para
      // ese caso, no rompe nada contra el backend real.
      hasAttempt: Boolean(p.has_attempt),
    })),
  };
}

// Un intento de competencia de ruta (GET /competitions/{id}/attempts, Gap
// 36) -- usado por AttemptsListModal y por competitions-tab.jsx para contar
// cupo restante del usuario actual.
export function toCompetitionAttemptModel(dto) {
  return {
    // Bug real confirmado contra el backend 2026-10-29:
    // `CompetitionAttemptItem` manda `id`/`ended_at`, no
    // `runner_session_id`/`finished_at` (nombres que sólo existían en el
    // mock) -- con los nombres viejos esto leía siempre undefined contra el
    // backend real.
    runnerSessionId: String(dto.id),
    sessionInstanceId: String(dto.session_instance_id),
    status: dto.status,
    startedAt: dto.started_at,
    finishedAt: dto.ended_at ?? null,
    distanceMeters: dto.distance_meters ?? null,
    durationMs: dto.duration_ms ?? null,
    complianceRatio: dto.compliance_ratio ?? null,
  };
}

export function toCompetitionAttemptListModel(list) {
  return (list ?? []).map(toCompetitionAttemptModel);
}

// Payload de creación (Gap 33) -- SIN created_by_user_id/created_by_role,
// el backend los deriva del token. SIN `name` tampoco -- confirmado
// 2026-10-14 que el modelo no tiene esa columna todavía (decisión D8),
// mandarla no hace nada. IDs de participantes a Number (el roster los
// trae como string -- ver CLAUDE.md "IDs numéricos en bodies de
// request").
export function toCreateCompetitionPayload(form) {
  const payload = {
    name: form.name?.trim() || null,
    type: form.type,
    // `form.startAt`/`form.endAt` llegan 'YYYY-MM-DD' (toISODate, sin hora)
    // -- el backend tipa start_at/end_at como time.Time Go
    // (`binding:"required"`), cuyo unmarshal de JSON exige RFC3339
    // completo. Un string date-only ("2026-10-29") no matchea ese formato
    // y Go lo rechaza con 400 al parsear el body -- bug real confirmado
    // contra el backend local 2026-10-29 (este flujo nunca se había
    // probado contra el backend real, solo contra mocks, que no validan
    // formato). `new Date(iso)` interpreta un string date-only como
    // medianoche UTC por spec de JS -- `.toISOString()` da RFC3339 válido.
    start_at: new Date(form.startAt).toISOString(),
    // Bug real confirmado contra el backend 2026-10-29: el campo real es
    // `participants` (`CreateCompetitionRequest.ParticipantIDs
    // json:"participants" binding:"required,min=2"`), no
    // `participant_user_ids` -- con el nombre viejo el backend rechazaba la
    // creación con "Field validation for 'ParticipantIDs' failed on the
    // 'required' tag" aunque el form sí tuviera participantes cargados (el
    // mock aceptaba cualquier nombre de campo, por eso nunca se notó).
    participants: (form.participantUserIds ?? []).map((id) => Number(id)),
  };
  if (form.type === 'route') {
    // Mismo motivo que arriba -- el campo real es `route_geojson`, un
    // STRING (GeoJSON serializado), no `route` como objeto anidado.
    payload.route_geojson = JSON.stringify(form.route);
    payload.acceptance_radius_meters = Number(form.acceptanceRadiusMeters);
    // Gap 36 -- tope de intentos, solo para competencias de ruta. Opcional,
    // dato extra -- confirmado por backend 2026-10-23: ausente/null = sin
    // límite (no un default de 1). Vacío en el form -> null, no 0/NaN.
    payload.max_attempts = form.maxAttempts ? Number(form.maxAttempts) : null;
  } else {
    payload.metric = form.metric;
    payload.end_at = new Date(form.endAt).toISOString();
  }
  if (form.groupId) payload.group_id = Number(form.groupId);
  return payload;
}

// GET /dashboard/runner-progress: volumen semanal, totales, marcas y evolución del
// propio corredor.
export function toRunnerProgressModel(dto) {
  return {
    hasData: Boolean(dto?.has_data),
    weeks: (dto?.weeks ?? []).map((week) => ({ weekStart: week.week_start, sessions: week.sessions ?? 0, distanceM: week.distance_m ?? 0, timeMs: week.time_ms ?? 0 })),
    totals: { sessions: dto?.totals?.sessions ?? 0, distanceM: dto?.totals?.distance_m ?? 0, timeMs: dto?.totals?.time_ms ?? 0, since: dto?.totals?.since ?? null },
    records: (dto?.records ?? []).map((record) => ({
      name: record.name, kind: record.kind, metric: record.metric, value: record.value, date: record.date, sessions: record.sessions,
      previous: record.previous ?? null, improvePct: record.improve_pct ?? null, speedKph: record.speed_kph ?? null, timeMs: record.time_ms ?? null, distanceM: record.distance_m ?? null,
    })),
    exercises: (dto?.exercises ?? []).map((exercise) => ({ name: exercise.name, kind: exercise.kind, metric: exercise.metric, points: exercise.points ?? [] })),
  };
}

// Aviso del centro de notificaciones.
export function toNotificationModel(dto) {
  return { id: dto.id, type: dto.type, role: dto.role ?? '', title: dto.title, body: dto.body ?? '', route: dto.route ?? '', read: Boolean(dto.read), createdAt: dto.created_at };
}
