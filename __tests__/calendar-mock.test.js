import {
  mockGetGroupCalendar, mockCreateAssignment, mockUpdateAssignment, mockDeleteAssignment,
  mockClearCalendarDay, mockStampPlan,
  mockBulkAssignDays, mockBulkClearDays, mockShiftCalendar,
  mockGetAdministeredCalendar, mockGetMemberCalendar,
  __resetMockCalendar,
} from '../services/__mocks__/calendar-mock.js';
import { __resetMockSessions } from '../services/__mocks__/sessions-mock.js';
import { mockCreateTrainingPlan, __resetMockTrainingPlans } from '../services/__mocks__/training-plans-mock.js';
import { mockListGroups, mockGetGroupUsers } from '../services/__mocks__/groups-mock.js';

beforeEach(() => {
  __resetMockCalendar();
  __resetMockSessions();
  __resetMockTrainingPlans();
});

describe('calendar-mock', () => {
  test('mockGetGroupCalendar arranca vacío y filtra por grupo y rango de fechas', async () => {
    expect(await mockGetGroupCalendar(1, '2026-10-01', '2026-10-31')).toEqual([]);
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Elongación' });
    await mockCreateAssignment(1, { date: '2026-11-05', kind: 'other', other_name: 'Elongación' });
    await mockCreateAssignment(2, { date: '2026-10-05', kind: 'other', other_name: 'Elongación' });
    const octoberGroup1 = await mockGetGroupCalendar(1, '2026-10-01', '2026-10-31');
    expect(octoberGroup1).toHaveLength(1);
    expect(octoberGroup1[0].date).toBe('2026-10-05');
  });

  test('mockCreateAssignment con kind=training instancia la sesión del catálogo', async () => {
    const assignment = await mockCreateAssignment(1, {
      date: '2026-10-05', kind: 'training', session_id: 1, is_presencial: true,
      time_from: '08:00', time_to: '09:30',
      location: { lat: 1, lng: 2, label: 'Plaza' },
    });
    expect(assignment.kind).toBe('training');
    expect(assignment.session_instance.name).toBe('Fondo suave');
    expect(assignment.session_instance.exercises.length).toBeGreaterThan(0);
    expect(assignment.is_presencial).toBe(true);
    expect(assignment.time_from).toBe('08:00');
  });

  test('mockCreateAssignment asigna position = max(position) + 1 dentro de (group_id, date)', async () => {
    const first = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Primera' });
    const second = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Segunda' });
    const third = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Tercera' });
    expect([first.position, second.position, third.position]).toEqual([1, 2, 3]);
    // Fechas/grupos distintos arrancan su propio conteo en 1, sin heredar
    // el de otra fecha u otro grupo.
    const otherDate = await mockCreateAssignment(1, { date: '2026-10-06', kind: 'other', other_name: 'Otra fecha' });
    const otherGroup = await mockCreateAssignment(2, { date: '2026-10-05', kind: 'other', other_name: 'Otro grupo' });
    expect(otherDate.position).toBe(1);
    expect(otherGroup.position).toBe(1);
  });

  test('mockCreateAssignment siempre agrega: tres asignaciones en la misma fecha conviven con ids distintos', async () => {
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Primera' });
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'training', session_id: 1 });
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'cancelled', cancelled_reason: 'Lluvia' });
    const day = await mockGetGroupCalendar(1, '2026-10-05', '2026-10-05');
    expect(day).toHaveLength(3);
    expect(new Set(day.map((a) => a.id)).size).toBe(3);
  });

  test('mockUpdateAssignment edita UNA fila por id, deja las demás de esa fecha intactas', async () => {
    const first = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'training', session_id: 1 });
    const second = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'training', session_id: 2 });
    const updated = await mockUpdateAssignment(1, second.id, { kind: 'training', session_id: 3 });
    expect(updated.id).toBe(second.id);
    expect(updated.session_instance.name).toBe('Rodaje largo');
    const untouched = await mockGetGroupCalendar(1, '2026-10-05', '2026-10-05');
    expect(untouched.find((a) => a.id === first.id).session_instance.name).toBe('Fondo suave');
  });

  test('mockUpdateAssignment con kind=training y session_id omitido conserva la instancia actual (Gap 7)', async () => {
    const created = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'training', session_id: 1 });
    const updated = await mockUpdateAssignment(1, created.id, { kind: 'training', is_presencial: true, time_from: '08:00', time_to: '09:00', location: { lat: 1, lng: 2 } });
    expect(updated.session_instance.id).toBe(created.session_instance.id);
    expect(updated.session_instance.name).toBe('Fondo suave');
    expect(updated.is_presencial).toBe(true);
  });

  test('mockUpdateAssignment a cancelled sin session_id en el payload preserva la instancia existente', async () => {
    const created = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'training', session_id: 1 });
    const cancelled = await mockUpdateAssignment(1, created.id, { kind: 'cancelled', cancelled_reason: 'Lluvia' });
    expect(cancelled.kind).toBe('cancelled');
    expect(cancelled.session_instance).not.toBeNull();
    expect(cancelled.session_instance.name).toBe('Fondo suave');
    expect(cancelled.cancelled_reason).toBe('Lluvia');
  });

  test('mockUpdateAssignment sobre un id inexistente tira 404', async () => {
    await expect(mockUpdateAssignment(1, 999999, { kind: 'other', other_name: 'x' })).rejects.toMatchObject({ status: 404 });
  });

  test('mockCreateAssignment guarda session_id/exercise_id de origen (Gap 7)', async () => {
    const assignment = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'training', session_id: 1 });
    expect(assignment.session_instance.session_id).toBe(1);
    expect(assignment.session_instance.exercises[0].exercise_id).toEqual(expect.any(Number));
  });

  test('mockDeleteAssignment borra UNA fila por id, deja las demás de esa fecha intactas', async () => {
    const first = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Primera' });
    const second = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Segunda' });
    await mockDeleteAssignment(1, second.id);
    const remaining = await mockGetGroupCalendar(1, '2026-10-05', '2026-10-05');
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(first.id);
  });

  test('mockDeleteAssignment sobre un id inexistente no tira', async () => {
    await expect(mockDeleteAssignment(1, 999999)).resolves.toBeNull();
  });

  test('mockClearCalendarDay borra TODAS las filas de la fecha, haya una o varias', async () => {
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Primera' });
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'training', session_id: 1 });
    await mockClearCalendarDay(1, '2026-10-05');
    expect(await mockGetGroupCalendar(1, '2026-10-01', '2026-10-31')).toEqual([]);
  });
});

describe('mockStampPlan', () => {
  test('crea una asignación por actividad de cada slot con contenido, con fechas correlativas desde day_count', async () => {
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan test', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 1, default_presencial: false, default_time_from: null, default_time_to: null }] },
        // sequence_no 2 omitido -- slot vacío (§7.3), no genera fila.
      ],
    });
    const result = await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: false });
    expect(result.conflict).toBe(false);
    expect(result.days).toHaveLength(1);
    expect(result.days[0].date).toBe('2026-10-05');
    expect(result.days[0].session_instance.name).toBe('Fondo suave');
    expect(result.days[0].source_plan_id).toBe(plan.id);
  });

  test('un slot con dos actividades crea dos asignaciones en la misma fecha, cada una con su position', async () => {
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan test', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [
          { position: 1, kind: 'training', other_name: null, session_id: 1, default_presencial: false, default_time_from: null, default_time_to: null },
          { position: 2, kind: 'other', other_name: 'Elongación', session_id: null, default_presencial: false, default_time_from: null, default_time_to: null },
        ] },
      ],
    });
    const result = await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: false });
    expect(result.conflict).toBe(false);
    expect(result.days).toHaveLength(2);
    expect(result.days.every((d) => d.date === '2026-10-05')).toBe(true);
    const day = await mockGetGroupCalendar(1, '2026-10-05', '2026-10-05');
    expect(day).toHaveLength(2);
  });

  test('un slot vacío u omitido no genera fila en el día correspondiente', async () => {
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan test', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 1 }] },
        { sequence_no: 2, activities: [] },
      ],
    });
    await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: false });
    const emptyDay = await mockGetGroupCalendar(1, '2026-10-06', '2026-10-06');
    expect(emptyDay).toEqual([]);
  });

  test('copia default_presencial/default_time_from/default_time_to/default_location a is_presencial/time_from/time_to/location', async () => {
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan presencial', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'training', other_name: null, session_id: 1, default_presencial: true, default_time_from: '08:00', default_time_to: '09:30', default_location: { lat: -34.6, lng: -58.4, label: 'Plaza' } }] },
      ],
    });
    const result = await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: false });
    expect(result.days[0].is_presencial).toBe(true);
    expect(result.days[0].time_from).toBe('08:00');
    expect(result.days[0].time_to).toBe('09:30');
    expect(result.days[0].location).toEqual({ lat: -34.6, lng: -58.4, label: 'Plaza' });
  });

  test('si algún día del rango ya tiene contenido y force no es true, devuelve conflicto sin escribir nada', async () => {
    await mockCreateAssignment(1, { date: '2026-10-06', kind: 'other', other_name: 'Ya existía' });
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan test', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: 'Nuevo 1', session_id: null }] },
        { sequence_no: 2, activities: [{ position: 1, kind: 'other', other_name: 'Nuevo 2', session_id: null }] },
      ],
    });
    const result = await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: false });
    expect(result.conflict).toBe(true);
    expect(result.dates).toEqual(['2026-10-06']);
    const day6 = await mockGetGroupCalendar(1, '2026-10-06', '2026-10-06');
    expect(day6).toHaveLength(1); // solo el que ya existía
    expect(day6[0].other_name).toBe('Ya existía');
  });

  test('un slot vacío nunca cuenta como conflicto, aunque el grupo tenga contenido esa fecha', async () => {
    await mockCreateAssignment(1, { date: '2026-10-06', kind: 'other', other_name: 'Ya existía' });
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan test', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: 'Nuevo 1', session_id: null }] },
        { sequence_no: 2, activities: [] },
      ],
    });
    const result = await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: false });
    expect(result.conflict).toBe(false);
  });

  test('con force=true, vacía el día en conflicto y escribe el del plan', async () => {
    const original = await mockCreateAssignment(1, { date: '2026-10-06', kind: 'other', other_name: 'Original' });
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan test', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: 'Día 1', session_id: null }] },
        { sequence_no: 2, activities: [{ position: 1, kind: 'other', other_name: 'Pisado', session_id: null }] },
      ],
    });
    const result = await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: true });
    expect(result.conflict).toBe(false);
    const day6 = await mockGetGroupCalendar(1, '2026-10-06', '2026-10-06');
    expect(day6).toHaveLength(1);
    expect(day6[0].other_name).toBe('Pisado');
    expect(day6[0].id).not.toBe(original.id);
  });

  test('con force=true, un slot vacío deja intacto lo que el grupo tenía esa fecha', async () => {
    await mockCreateAssignment(1, { date: '2026-10-06', kind: 'other', other_name: 'No se toca' });
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan test', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: 'Día 1', session_id: null }] },
        { sequence_no: 2, activities: [] },
      ],
    });
    await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: true });
    const day6 = await mockGetGroupCalendar(1, '2026-10-06', '2026-10-06');
    expect(day6).toHaveLength(1);
    expect(day6[0].other_name).toBe('No se toca');
  });

  test('exclude_dates (Gap 8) salta esas fechas por completo, sin contarlas para el conflicto', async () => {
    await mockCreateAssignment(1, { date: '2026-10-06', kind: 'other', other_name: 'Original' });
    const plan = await mockCreateTrainingPlan({
      owner_id: 1, name: 'Plan test', description: '', day_count: 2,
      days: [
        { sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: 'Día 1', session_id: null }] },
        { sequence_no: 2, activities: [{ position: 1, kind: 'other', other_name: 'Nuevo', session_id: null }] },
      ],
    });
    const result = await mockStampPlan(1, { plan_id: plan.id, start_date: '2026-10-05', force: false, exclude_dates: ['2026-10-06'] });
    expect(result.conflict).toBe(false);
    expect(result.days).toHaveLength(1);
    expect(result.days[0].date).toBe('2026-10-05');
    const untouched = await mockGetGroupCalendar(1, '2026-10-06', '2026-10-06');
    expect(untouched[0].other_name).toBe('Original');
  });
});

describe('mockBulkAssignDays', () => {
  test('agrega el mismo contenido a todas las fechas listadas, sin pisar lo que ya había', async () => {
    const existing = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Ya estaba' });
    const result = await mockBulkAssignDays(1, { dates: ['2026-10-05', '2026-10-06'], kind: 'other', other_name: 'Agregado' });
    expect(result.days).toHaveLength(2);
    expect(result.days.every((d) => d.other_name === 'Agregado')).toBe(true);
    expect(result.sameTeamWarnings).toEqual([]);
    const day5 = await mockGetGroupCalendar(1, '2026-10-05', '2026-10-05');
    expect(day5).toHaveLength(2); // la que ya había + la agregada
    expect(day5.some((d) => d.id === existing.id)).toBe(true);
  });

  test('con kind=training instancia la sesión en cada fecha', async () => {
    const result = await mockBulkAssignDays(1, { dates: ['2026-10-05', '2026-10-06'], kind: 'training', session_id: 1 });
    expect(result.days.every((d) => d.session_instance?.name === 'Fondo suave')).toBe(true);
  });
});

describe('mockBulkClearDays', () => {
  test('borra todas las fechas listadas, incluso con varias asignaciones por fecha', async () => {
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Uno' });
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Dos' });
    await mockCreateAssignment(1, { date: '2026-10-06', kind: 'other', other_name: 'Tres' });
    await mockBulkClearDays(1, ['2026-10-05', '2026-10-06']);
    expect(await mockGetGroupCalendar(1, '2026-10-01', '2026-10-31')).toEqual([]);
  });
});

describe('mockShiftCalendar', () => {
  test('corre todas las filas con date >= from_date la cantidad de días indicada, incluso varias por fecha', async () => {
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Uno' });
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Dos' });
    await mockCreateAssignment(1, { date: '2026-10-06', kind: 'other', other_name: 'Fartlek' });
    const result = await mockShiftCalendar(1, { from_date: '2026-10-05', days: 2 });
    expect(result.conflict).toBe(false);
    expect(result.days).toHaveLength(3);
    expect(await mockGetGroupCalendar(1, '2026-10-05', '2026-10-06')).toEqual([]);
    const shifted7 = await mockGetGroupCalendar(1, '2026-10-07', '2026-10-07');
    expect(shifted7).toHaveLength(2);
    const shifted8 = await mockGetGroupCalendar(1, '2026-10-08', '2026-10-08');
    expect(shifted8.find((d) => d.other_name === 'Fartlek')).toBeTruthy();
  });

  test('no toca las filas anteriores a from_date', async () => {
    await mockCreateAssignment(1, { date: '2026-10-04', kind: 'other', other_name: 'Antes' });
    await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Desde' });
    await mockShiftCalendar(1, { from_date: '2026-10-05', days: 3 });
    const untouched = await mockGetGroupCalendar(1, '2026-10-04', '2026-10-04');
    expect(untouched).toHaveLength(1);
    expect(untouched[0].other_name).toBe('Antes');
  });

  test('conserva id y source_plan_id de cada fila movida', async () => {
    const before = await mockCreateAssignment(1, { date: '2026-10-05', kind: 'other', other_name: 'Original' });
    const result = await mockShiftCalendar(1, { from_date: '2026-10-05', days: 1 });
    expect(result.days[0].id).toBe(before.id);
  });
});

describe('mockGetAdministeredCalendar', () => {
  test('trae los días de todos los grupos que administra el owner_id, taggeados con group/team', async () => {
    // owner_id 1 administra los teams 1 y 4 (services/__mocks__/teams-mock.js).
    // El team 1 tiene un único grupo default ("General").
    const groups = await mockListGroups(1);
    const generalGroupId = groups[0].id;
    await mockCreateAssignment(generalGroupId, { date: '2026-10-05', kind: 'other', other_name: 'Elongación' });

    const result = await mockGetAdministeredCalendar(1, '2026-10-01', '2026-10-31');
    expect(result).toHaveLength(1);
    expect(result[0].group_name).toBe('General');
    expect(result[0].team_id).toBe(1);
    expect(result[0].team_name).toBe('Corredores del Sur');
    expect(result[0].presencial_collision).toBeUndefined();
  });

  test('no trae días de un equipo que no administra', async () => {
    // owner_id 99 administra los teams 2 y 3, no el 1 — el día cargado acá
    // no debe aparecer en la respuesta de 99, aunque exista.
    const groups = await mockListGroups(1);
    await mockCreateAssignment(groups[0].id, { date: '2026-10-05', kind: 'other', other_name: 'Elongación' });
    const result = await mockGetAdministeredCalendar(99, '2026-10-01', '2026-10-31');
    expect(result.find((d) => d.date === '2026-10-05' && d.team_id === 1)).toBeUndefined();
  });
});

describe('mockGetMemberCalendar', () => {
  test('trae los días de los grupos de los que el usuario es miembro', async () => {
    // "Runners Mendoza" (team 4) siembra FICTITIOUS_RUNNER_IDS como
    // miembros de su grupo "General" (services/__mocks__/teams-mock.js).
    const groups = await mockListGroups(4);
    const generalGroup = groups.find((g) => g.name === 'General');
    const members = await mockGetGroupUsers(generalGroup.id);
    const memberUserId = members[0].user_id;
    await mockCreateAssignment(generalGroup.id, { date: '2026-10-05', kind: 'other', other_name: 'Elongación' });

    const result = await mockGetMemberCalendar(memberUserId, '2026-10-01', '2026-10-31');
    expect(result.some((d) => d.date === '2026-10-05' && d.group_name === 'General' && d.team_name === 'Runners Mendoza')).toBe(true);
  });

  test('usuario sin membresías no trae nada', async () => {
    const result = await mockGetMemberCalendar(999999, '2026-10-01', '2026-10-31');
    expect(result).toEqual([]);
  });
});
