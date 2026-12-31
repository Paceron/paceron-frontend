import {
  __seedDefaultGroup,
  __seedGroup,
  __seedGroupUser,
  mockGetGroupUsers,
  mockListGroups,
  __resetMockGroups,
} from './groups-mock.js';
import { mockBatchLookupUsers } from './user-mock.js';

// user_id del catálogo fijo de autocomplete (services/__mocks__/user-mock.js
// #SEARCH_CATALOG) — reusarlos acá hace que el roster sembrado resuelva
// nombre/email de verdad vía batchLookupUsers, en vez del placeholder
// genérico ("Corredor" + id) que usa mockBatchLookupUsers para ids
// desconocidos.
const FICTITIOUS_RUNNER_IDS = [101, 102, 103, 104, 105, 106];

let team5DefaultGroupId = null;
let team4DefaultGroupId = null;

function daysAgoIso(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

// Estado in-memory con la MISMA shape snake_case que el backend real (para
// que toTeamModel() funcione igual en ambas ramas) — mismo patrón stateful
// que roles-mock.js, necesario para probar crear→listar→editar de punta a
// punta con EXPO_PUBLIC_USE_MOCKS=true. owner_id: 1 en el primer equipo
// coincide con el user_id que devuelve auth-mock.js#mockLogin, para que el
// filtro de "mis equipos" (store/team-store.js#selectAdministeredTeams)
// tenga algo que mostrar contra el usuario demo.
//
// "Runners Mendoza" (id 4) y "Atletas del Río" (id 5, nuevo 2026-10-15) son
// los únicos con roster sembrado — los otros tres (1/2/3, incluido
// "Corredores del Sur") quedan sin corredores a propósito, para poder
// probar el estado "¡Aún no hay corredores!" de la pestaña Corredores sin
// tener que vaciar nada a mano. Los 6 corredores ficticios de team 4 quedan
// repartidos entre el grupo default ("General", 4) y uno extra ("Avanzado",
// 2) para poder probar el filtro de grupo también, con antigüedad
// escalonada (30 días de diferencia entre uno y el siguiente) para que no
// se vea la misma fecha en todas las filas.
function buildSeedTeams() {
  const now = new Date().toISOString();
  const teams = [
    {
      id: 1, name: 'Corredores del Sur', description: 'Equipo de running enfocado en fondo y medio fondo, entrenamos 3 veces por semana.',
      level: 'amateur', max_members: 20, owner_id: 1, requirements: 'Compromiso de asistencia y ritmo base de 6 min/km.',
      status: 'activo', visible: true, is_public: true, country: 'ARG', province: 'BA', city: 'La Plata', street: null, number: null,
      created_at: now, updated_at: now,
    },
    {
      id: 2, name: 'Running Cordoba Norte', description: 'Grupo competitivo orientado a carreras de calle de 10K y 21K.',
      level: 'semi-profesional', max_members: 20, owner_id: 99, requirements: 'Experiencia previa en carreras de calle.',
      membership_fee: 25000,
      status: 'activo', visible: true, is_public: true, country: 'ARG', province: 'CD', city: 'Córdoba Capital', street: null, number: null,
      created_at: now, updated_at: now,
    },
    {
      id: 3, name: 'Maraton Runners', description: 'Preparación específica para maratón y ultramaratón.',
      level: 'profesional', max_members: 20, owner_id: 99, requirements: 'Base aeróbica mínima de 60km semanales.',
      membership_fee: 40000,
      status: 'activo', visible: true, is_public: true, country: 'ARG', province: 'SF', city: 'Rosario', street: null, number: null,
      created_at: now, updated_at: now,
    },
    {
      id: 4, name: 'Runners Mendoza', description: 'Grupo social de running para todos los niveles — salidas los martes y jueves a la tarde.',
      level: 'amateur', max_members: 20, owner_id: 1, requirements: 'Ganas de correr, no hace falta experiencia previa.',
      status: 'activo', visible: true, is_public: true, country: 'ARG', province: 'MZ', city: 'Mendoza Capital', street: null, number: null,
      show_groups_to_runners: true,
      created_at: now, updated_at: now,
    },
    // user_id 1 (demo@paceron.com, mockLogin siempre devuelve ese id) es
    // owner_id de los equipos 1/4 (entrenador) -- necesitaba ADEMÁS un
    // equipo donde sea corredor para poder probar leaderboard/competencias/
    // gamificación como corredor contra la cuenta demo (pedido real,
    // 2026-10-15). No puede ser miembro de un equipo que también posee:
    // hooks/use-teams.js#useMyMemberTeams excluye explícitamente los
    // equipos propios de "mis equipos" (`team.ownerId !== userId`) -- por
    // eso es un equipo NUEVO, ajeno (owner_id 99, mismo dueño que 2/3), no
    // uno de los dos que ya administra.
    {
      id: 5, name: 'Atletas del Río', description: 'Equipo mixto de running de ruta, entrenamientos de martes a sábado.',
      level: 'amateur', max_members: 20, owner_id: 99, requirements: 'Sin requisitos, grupo abierto.',
      status: 'activo', visible: true, is_public: true, country: 'ARG', province: 'BA', city: 'Avellaneda', street: null, number: null,
      show_groups_to_runners: true,
      created_at: now, updated_at: now,
    },
  ];

  const defaultGroupByTeamId = new Map(teams.map((t) => [t.id, __seedDefaultGroup(t.id)]));

  const advancedGroup = __seedGroup(4, 'Avanzado', { description: 'Corredores con mayor volumen y ritmo.' });
  const generalGroupId = defaultGroupByTeamId.get(4).id;
  const team5GroupId = defaultGroupByTeamId.get(5).id;
  // Expuesto para calendar-mock.js -- necesita sembrar días de calendario
  // reales en el grupo de team 5 (Spec 4b, pedido real 2026-10-16: demo
  // como corredor no tenía NINGÚN entrenamiento programado para poder
  // loguear dentro de la ventana de una competencia). `__seedGroup`/
  // `__seedDefaultGroup` son síncronos a propósito (mismo motivo acá) --
  // sin eso, otro módulo de seed no podría leer este id en su propio
  // self-seed de módulo sin await de nivel superior.
  team5DefaultGroupId = team5GroupId;
  // Expuesto para calendar-mock.js -- equivalente al de team 5 pero para un
  // equipo con owner_id 1 (Tarea 11, corrección de review 2026-11-24): el
  // seed de 3 asignaciones + 1 cancelada solo era visible desde el
  // calendario agregado del CORREDOR (team 5, owner_id 99) y nunca desde
  // group-calendar-day-screen.jsx, que exige ser entrenador dueño del
  // equipo. Team 4 ("Runners Mendoza") ya es owner_id 1 y ya tiene roster
  // sembrado -- no hace falta un equipo nuevo.
  team4DefaultGroupId = generalGroupId;
  const teamUsers = {
    4: FICTITIOUS_RUNNER_IDS.map((userId, i) => ({
      id: 1000 + userId,
      user_id: userId,
      team_id: 4,
      role_in_team: 'corredor',
      status: 'active',
      assignment_date: daysAgoIso((i + 1) * 30),
    })),
    // Roster de team 5 -- user_id 1 (demo) + 3 de los mismos ficticios
    // reusados (un corredor puede estar en más de un equipo, mismo
    // criterio real) para que leaderboard/competencias tengan con quién
    // compararse.
    5: [
      { id: 2001, user_id: 1, team_id: 5, role_in_team: 'corredor', status: 'active', assignment_date: daysAgoIso(200) },
      ...[101, 102, 103].map((userId, i) => ({
        id: 2000 + userId,
        user_id: userId,
        team_id: 5,
        role_in_team: 'corredor',
        status: 'active',
        assignment_date: daysAgoIso((i + 1) * 45),
      })),
    ],
  };
  FICTITIOUS_RUNNER_IDS.forEach((userId, i) => {
    __seedGroupUser(i < 4 ? generalGroupId : advancedGroup.id, userId);
  });
  __seedGroupUser(team5GroupId, 1);
  [101, 102, 103].forEach((userId) => __seedGroupUser(team5GroupId, userId));

  return { teams, teamUsers };
}

let { teams: mockTeams, teamUsers: mockTeamUsers } = buildSeedTeams();
let nextId = 5;

function findTeamOrThrow(teamId) {
  const team = mockTeams.find((t) => String(t.id) === String(teamId));
  if (!team) {
    const error = new Error('Equipo no encontrado.');
    error.status = 404;
    throw error;
  }
  return team;
}

export async function mockCreateTeam(payload) {
  const now = new Date().toISOString();
  const team = {
    id: nextId++,
    name: payload.name,
    description: payload.description ?? null,
    level: payload.level ?? null,
    max_members: payload.max_members,
    owner_id: payload.owner_id,
    requirements: payload.requirements ?? null,
    // 0 = equipo gratis (mismo default que teams.membership_fee en el backend).
    membership_fee: payload.membership_fee ?? 0,
    status: 'activo',
    country: null,
    province: null,
    city: null,
    street: null,
    number: null,
    created_at: now,
    updated_at: now,
  };
  mockTeams.push(team);
  if (payload.create_default_group) __seedDefaultGroup(team.id);
  return team;
}

export async function mockGetTeam(teamId) {
  return findTeamOrThrow(teamId);
}

// GET /teams/{id}/preview — datos públicos para un usuario autenticado que
// todavía no es miembro. `show_groups_to_runners` oculta grupos y group_ids,
// pero el roster visible sigue existiendo (contrato Gap 46).
export async function mockGetTeamPreview(teamId) {
  const team = findTeamOrThrow(teamId);
  if (!team.visible) {
    const error = new Error('Equipo no encontrado.');
    error.status = 404;
    throw error;
  }

  const groups = team.show_groups_to_runners === false
    ? []
    : await mockListGroups(teamId);

  const groupIdsByUserId = new Map();
  if (groups.length > 0) {
    for (const group of groups) {
      const groupUsers = await mockGetGroupUsers(group.id);
      for (const groupUser of groupUsers) {
        const ids = groupIdsByUserId.get(groupUser.user_id) ?? [];
        ids.push(String(group.id));
        groupIdsByUserId.set(groupUser.user_id, ids);
      }
    }
  }

  const teamUsers = (mockTeamUsers[teamId] ?? []).filter((teamUser) => teamUser.status === 'active');
  const userIds = [...new Set(teamUsers.map((teamUser) => teamUser.user_id))];
  const { results: users } = userIds.length > 0
    ? await mockBatchLookupUsers(userIds)
    : { results: [] };
  const userById = new Map(users.map((user) => [Number(user.user_id), user]));

  return {
    team,
    groups: groups.map((group) => ({ id: group.id, name: group.name })),
    members: teamUsers.map((teamUser) => {
      const user = userById.get(Number(teamUser.user_id));
      return {
        user_id: teamUser.user_id,
        name: user?.name ?? null,
        surname: user?.surname ?? null,
        photo_url: user?.photo_url ?? null,
        group_ids: (groupIdsByUserId.get(teamUser.user_id) ?? []).sort(),
        joined_at: teamUser.assignment_date ?? null,
      };
    }),
  };
}

export async function mockListTeams({ ownerId, memberId } = {}) {
  let result = mockTeams;
  if (ownerId != null) result = result.filter((t) => t.owner_id === ownerId);
  if (memberId != null) result = result.filter((t) => (mockTeamUsers[t.id] ?? []).some((u) => u.user_id === memberId));
  return [...result];
}

export async function mockUpdateTeam(teamId, updates) {
  const team = findTeamOrThrow(teamId);
  Object.assign(team, updates, { updated_at: new Date().toISOString() });
  return team;
}

export async function mockUpdateTeamAddress(teamId, address) {
  const team = findTeamOrThrow(teamId);
  Object.assign(team, address, { updated_at: new Date().toISOString() });
  return team;
}

export async function mockDeleteTeam(teamId, _userId) {
  mockTeams = mockTeams.filter((t) => String(t.id) !== String(teamId));
  return null;
}

export async function mockGetTeamUsers(teamId) {
  return mockTeamUsers[teamId] ?? [];
}

export async function mockAddTeamUser(teamId, userId, roleInTeam) {
  const entry = {
    id: Date.now(),
    user_id: userId,
    team_id: Number(teamId),
    role_in_team: roleInTeam,
    status: 'active',
    assignment_date: new Date().toISOString(),
  };
  mockTeamUsers[teamId] = [...(mockTeamUsers[teamId] ?? []), entry];
  return entry;
}

export async function mockRemoveTeamUser(teamId, userId) {
  mockTeamUsers[teamId] = (mockTeamUsers[teamId] ?? []).filter((u) => String(u.user_id) !== String(userId));
  return null;
}

export function __resetMockTeams() {
  __resetMockGroups();
  ({ teams: mockTeams, teamUsers: mockTeamUsers } = buildSeedTeams());
  nextId = 5;
}

export function __getMockTeamName(teamId) {
  return mockTeams.find((t) => String(t.id) === String(teamId))?.name ?? null;
}

export function __getMockTeamOwnerId(teamId) {
  return mockTeams.find((t) => String(t.id) === String(teamId))?.owner_id ?? null;
}

// Usado por team-subscriptions-mock.js para resolver la cuota del equipo sin
// duplicar el seed, mismo criterio que __getAllMockTeams.
export function __getMockTeamMembershipFee(teamId) {
  return mockTeams.find((t) => String(t.id) === String(teamId))?.membership_fee ?? 0;
}

// Getter de solo lectura sobre el array completo — usado por
// join-requests-mock.js para simular GET /teams/search sin duplicar el
// seed de equipos. Devuelve una copia (no la referencia) para que un
// caller no pueda mutar mockTeams por accidente vía este atajo.
export function __getAllMockTeams() {
  return [...mockTeams];
}

// Usado por calendar-mock.js para sembrar días de calendario reales en el
// grupo general de team 5 -- ver nota en buildSeedTeams() de más arriba.
export function __getTeam5DefaultGroupId() {
  return team5DefaultGroupId;
}

// Mismo criterio que __getTeam5DefaultGroupId -- usado por calendar-mock.js
// para sembrar días de calendario reales en el grupo general de team 4
// (owner_id 1), el único camino por el que el demo ENTRENADOR puede abrir
// group-calendar-day-screen.jsx y ver el seed multi-asignación.
export function __getTeam4DefaultGroupId() {
  return team4DefaultGroupId;
}

// Mismo criterio que mockUploadUserPhoto (user-mock.js) — el mock "hace
// como que subió", devolviendo el URI local recibido como si fuera la
// URL ya subida. A diferencia de la foto de usuario (un solo estado
// global), el ícono se guarda directo en el objeto del equipo dentro de
// mockTeams (ya es stateful in-memory, mismo patrón que mockUpdateTeam).
export async function mockUploadTeamIcon(teamId, uri) {
  const team = findTeamOrThrow(teamId);
  team.icon_url = uri;
  return { icon_url: uri };
}

export async function mockDeleteTeamIcon(teamId) {
  const team = findTeamOrThrow(teamId);
  team.icon_url = null;
  return null;
}
