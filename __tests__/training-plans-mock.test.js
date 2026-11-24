import {
  mockListTrainingPlans, mockGetTrainingPlan, mockCreateTrainingPlan, mockUpdateTrainingPlan,
  mockDeleteTrainingPlan, mockCloneTrainingPlan,
  validatePlanDays, __resetMockTrainingPlans,
} from '../services/__mocks__/training-plans-mock.js';

function buildValidDays(count = 7) {
  // Un slot por día, cada uno con una actividad "other" neutra — base
  // válida para los tests que no les importa el contenido.
  return Array.from({ length: count }, (_, i) => ({
    sequence_no: i + 1,
    activities: [{ position: 1, kind: 'other', other_name: 'Actividad', session_id: null }],
  }));
}

beforeEach(() => {
  __resetMockTrainingPlans();
});

describe('training-plans-mock', () => {
  test('mockListTrainingPlans devuelve el plan sembrado, filtrable por owner_id', async () => {
    const all = await mockListTrainingPlans();
    expect(all.length).toBeGreaterThan(0);
    const forOwner1 = await mockListTrainingPlans({ ownerId: 1 });
    expect(forOwner1.every((p) => p.owner_id === 1)).toBe(true);
    const forUnknownOwner = await mockListTrainingPlans({ ownerId: 999 });
    expect(forUnknownOwner).toEqual([]);
  });

  test('mockGetTrainingPlan devuelve el plan por id, tira 404-like para un id desconocido', async () => {
    const plan = await mockGetTrainingPlan(1);
    expect(plan.id).toBe(1);
    await expect(mockGetTrainingPlan(9999)).rejects.toThrow('Plan de entrenamiento no encontrado.');
  });

  test('el plan sembrado (id 1) tiene day_count 7, un sequence_no con dos actividades y slots omitidos como descanso', async () => {
    const plan = await mockGetTrainingPlan(1);
    expect(plan.day_count).toBe(7);
    const day1 = plan.days.find((d) => d.sequence_no === 1);
    expect(day1.activities).toHaveLength(2);
    // sequence_no 2 no tiene fila — slot vacío, equivalente a "Descanso"
    expect(plan.days.some((d) => d.sequence_no === 2)).toBe(false);
    // day_count (7) es mayor que la cantidad de slots con fila — confirma que no se deriva de days.length
    expect(plan.days.length).toBeLessThan(plan.day_count);
  });

  test('validatePlanDays exige day_count entre 2 y 31, autoritativo (no derivado de days.length)', () => {
    expect(() => validatePlanDays(7, buildValidDays(7))).not.toThrow();
    expect(() => validatePlanDays(2, buildValidDays(2))).not.toThrow();
    expect(() => validatePlanDays(31, buildValidDays(31))).not.toThrow();
    expect(() => validatePlanDays(1, buildValidDays(1))).toThrow('entre 2 y 31 días');
    expect(() => validatePlanDays(32, buildValidDays(32))).toThrow('entre 2 y 31 días');

    // day_count 7 con un solo slot (los otros 6 omitidos, "Descanso") es válido:
    // day_count nunca se deriva de days.length.
    expect(() => validatePlanDays(7, [{ sequence_no: 1, activities: [] }])).not.toThrow();
  });

  test('validatePlanDays acepta huecos en sequence_no, pero rechaza repetidos o fuera de [1, day_count]', () => {
    const dupSequence = buildValidDays(7);
    dupSequence[1].sequence_no = 1;
    expect(() => validatePlanDays(7, dupSequence)).toThrow();

    const outOfRange = buildValidDays(7);
    outOfRange[6].sequence_no = 9;
    expect(() => validatePlanDays(7, outOfRange)).toThrow();

    // un hueco real (sin sequence_no 4) es válido — equivalente a un slot vacío
    const withGap = buildValidDays(7).filter((d) => d.sequence_no !== 4);
    expect(() => validatePlanDays(7, withGap)).not.toThrow();
  });

  test('validatePlanDays exige session_id en las actividades de entrenamiento y other_name en las de otra actividad', () => {
    const trainingWithoutSession = [{ sequence_no: 1, activities: [{ position: 1, kind: 'training', session_id: null, other_name: null }] }];
    expect(() => validatePlanDays(2, trainingWithoutSession)).toThrow('sesión para cada día de entrenamiento');

    const trainingWithSession = [{ sequence_no: 1, activities: [{ position: 1, kind: 'training', session_id: 1, other_name: null }] }];
    expect(() => validatePlanDays(2, trainingWithSession)).not.toThrow();

    const otherWithoutName = [{ sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: null, session_id: null }] }];
    expect(() => validatePlanDays(2, otherWithoutName)).toThrow('otra actividad');

    const otherWithName = [{ sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: 'Natación', session_id: null }] }];
    expect(() => validatePlanDays(2, otherWithName)).not.toThrow();
  });

  test('validatePlanDays exige horario y ubicación completos en actividades con default_presencial (mismo criterio que el backend real)', () => {
    const presencialSinNada = [{ sequence_no: 1, activities: [{ position: 1, kind: 'training', session_id: 1, default_presencial: true }] }];
    expect(() => validatePlanDays(2, presencialSinNada)).toThrow('combinación de campos inválida');

    const presencialSinUbicacion = [{ sequence_no: 1, activities: [{ position: 1, kind: 'training', session_id: 1, default_presencial: true, default_time_from: '08:00', default_time_to: '09:00' }] }];
    expect(() => validatePlanDays(2, presencialSinUbicacion)).toThrow('combinación de campos inválida');

    const presencialCompleto = [{ sequence_no: 1, activities: [{ position: 1, kind: 'training', session_id: 1, default_presencial: true, default_time_from: '08:00', default_time_to: '09:00', default_location: { lat: -34.6, lng: -58.4, label: 'Plaza' } }] }];
    expect(() => validatePlanDays(2, presencialCompleto)).not.toThrow();
  });

  test('mockCreateTrainingPlan agrega un plan nuevo con id incremental, conserva day_count', async () => {
    const before = await mockListTrainingPlans();
    const created = await mockCreateTrainingPlan({ owner_id: 5, name: 'Plan nuevo', description: null, day_count: 7, days: buildValidDays() });
    const after = await mockListTrainingPlans();
    expect(after.length).toBe(before.length + 1);
    expect(created.name).toBe('Plan nuevo');
    expect(created.day_count).toBe(7);
  });

  test('mockCreateTrainingPlan rechaza days inválidos', async () => {
    await expect(mockCreateTrainingPlan({ owner_id: 5, name: 'X', day_count: 1, days: [] })).rejects.toThrow();
  });

  test('mockUpdateTrainingPlan mergea los campos dados', async () => {
    const updated = await mockUpdateTrainingPlan(1, { name: 'Nombre nuevo' });
    expect(updated.name).toBe('Nombre nuevo');
    expect((await mockGetTrainingPlan(1)).name).toBe('Nombre nuevo');
  });

  test('mockUpdateTrainingPlan con days es un reemplazo completo (PUT), day_count viaja junto con days', async () => {
    const updated = await mockUpdateTrainingPlan(1, { day_count: 2, days: [{ sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: 'Solo esto', session_id: null }] }] });
    expect(updated.day_count).toBe(2);
    expect(updated.days).toHaveLength(1);
    expect(updated.days[0].activities).toHaveLength(1);
  });

  test('mockCloneTrainingPlan copia days/day_count con un id nuevo y sufijo "(copia)", sin mutar el original', async () => {
    const original = await mockGetTrainingPlan(1);
    const clone = await mockCloneTrainingPlan(1);

    expect(clone.id).not.toBe(original.id);
    expect(clone.name).toBe(`${original.name} (copia)`);
    expect(clone.day_count).toBe(original.day_count);
    expect(clone.days).toEqual(original.days);

    // Deep copy real, no la misma referencia — mutar el clon no toca el original.
    clone.days[0].activities[0].kind = 'other';
    const originalAfter = await mockGetTrainingPlan(1);
    expect(originalAfter.days[0].activities[0].kind).not.toBe('other');
  });

  test('mockDeleteTrainingPlan saca el plan', async () => {
    await mockDeleteTrainingPlan(1);
    await expect(mockGetTrainingPlan(1)).rejects.toThrow();
  });
});
