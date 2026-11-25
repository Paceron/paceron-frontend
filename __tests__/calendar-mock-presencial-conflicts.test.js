// Cobertura dedicada de findPresencialConflicts (services/__mocks__/calendar-mock.js)
// -- la función que decide colisión presencial intra-grupo (Tarea 14/15).
// Fix round 1 (task-15): el brief original decía "Test: ninguno nuevo"
// asumiendo que era solo cableado de UI sobre lógica ya testeada, pero la
// lógica de intervalos (medio abierto, exclusión por kind/is_presencial,
// auto-exclusión por id) se escribió de cero en esta tarea y no tenía
// ningún test directo sobre la función -- solo cobertura indirecta vía
// mockCreateAssignment/mockUpdateAssignment en calendar-mock.test.js, que
// no ejercita los 5 casos límite uno por uno.
import { mockCreateAssignment, findPresencialConflicts, __resetMockCalendar } from '../services/__mocks__/calendar-mock.js';
import { __resetMockSessions } from '../services/__mocks__/sessions-mock.js';

beforeEach(() => {
  __resetMockCalendar();
  __resetMockSessions();
});

const GROUP_ID = 1;
const DATE = '2026-10-05';

describe('findPresencialConflicts', () => {
  // Las dos direcciones del `<` estricto se testean por separado a
  // propósito: cada caso mata una mutación distinta de
  // `timeFrom < a.time_to && a.time_from < timeTo`. Con solo uno de los
  // dos, cambiar el OTRO `<` por `<=` no rompería ningún test.
  test('intervalo medio abierto: la nueva ARRANCA cuando la existente termina -- NO colisiona', async () => {
    await mockCreateAssignment(GROUP_ID, {
      date: DATE, kind: 'training', session_id: 1, is_presencial: true, time_from: '18:00', time_to: '19:00',
    });
    // Mata la mutación `timeFrom < a.time_to` -> `timeFrom <= a.time_to`.
    const conflicts = findPresencialConflicts(GROUP_ID, DATE, { timeFrom: '19:00', timeTo: '20:00' });
    expect(conflicts).toEqual([]);
  });

  test('intervalo medio abierto: la nueva TERMINA cuando la existente arranca -- NO colisiona', async () => {
    await mockCreateAssignment(GROUP_ID, {
      date: DATE, kind: 'training', session_id: 1, is_presencial: true, time_from: '18:00', time_to: '19:00',
    });
    // Mata la mutación simétrica `a.time_from < timeTo` -> `a.time_from <= timeTo`.
    const conflicts = findPresencialConflicts(GROUP_ID, DATE, { timeFrom: '17:00', timeTo: '18:00' });
    expect(conflicts).toEqual([]);
  });

  test('contención total SÍ colisiona', async () => {
    await mockCreateAssignment(GROUP_ID, {
      date: DATE, kind: 'training', session_id: 1, is_presencial: true, time_from: '18:00', time_to: '20:00',
    });
    const conflicts = findPresencialConflicts(GROUP_ID, DATE, { timeFrom: '18:30', timeTo: '19:30' });
    expect(conflicts).toHaveLength(1);
  });

  test('superposición parcial SÍ colisiona', async () => {
    await mockCreateAssignment(GROUP_ID, {
      date: DATE, kind: 'training', session_id: 1, is_presencial: true, time_from: '18:00', time_to: '19:00',
    });
    const conflicts = findPresencialConflicts(GROUP_ID, DATE, { timeFrom: '18:30', timeTo: '19:30' });
    expect(conflicts).toHaveLength(1);
  });

  test('una fila cancelled nunca participa en la colisión', async () => {
    const cancelled = await mockCreateAssignment(GROUP_ID, {
      date: DATE, kind: 'training', session_id: 1, is_presencial: true, time_from: '18:00', time_to: '19:00',
    });
    // Forzamos el estado a cancelled directamente -- el helper de creación
    // no soporta is_presencial+cancelled a la vez, pero la regla exige
    // excluir cualquier fila cancelled sin importar cómo llegó a ese estado.
    cancelled.kind = 'cancelled';
    const conflicts = findPresencialConflicts(GROUP_ID, DATE, { timeFrom: '18:00', timeTo: '19:00' });
    expect(conflicts).toEqual([]);
  });

  test('una asignación async (is_presencial false) nunca colisiona, aunque tenga horario cargado', async () => {
    await mockCreateAssignment(GROUP_ID, {
      date: DATE, kind: 'training', session_id: 1, is_presencial: false, time_from: '18:00', time_to: '19:00',
    });
    const conflicts = findPresencialConflicts(GROUP_ID, DATE, { timeFrom: '18:00', timeTo: '19:00' });
    expect(conflicts).toEqual([]);
  });

  test('la clave es is_presencial, nunca kind: una "other" presencial colisiona con una "training" presencial', async () => {
    await mockCreateAssignment(GROUP_ID, {
      date: DATE, kind: 'other', other_name: 'Charla técnica', is_presencial: true, time_from: '18:00', time_to: '19:00',
    });
    const conflicts = findPresencialConflicts(GROUP_ID, DATE, { timeFrom: '18:30', timeTo: '19:30' });
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].kind).toBe('other');
  });

  test('excludeId se auto-excluye: editar una asignación existente no colisiona con sí misma', async () => {
    const assignment = await mockCreateAssignment(GROUP_ID, {
      date: DATE, kind: 'training', session_id: 1, is_presencial: true, time_from: '18:00', time_to: '19:00',
    });
    const conflicts = findPresencialConflicts(GROUP_ID, DATE, {
      timeFrom: '18:00', timeTo: '19:00', excludeId: assignment.id,
    });
    expect(conflicts).toEqual([]);
  });
});
