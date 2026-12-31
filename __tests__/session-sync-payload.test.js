import { buildPointsPayloads, buildSessionRecordPayload, buildSetPayload, COMPLETION_STATUS } from '../utils/session-sync-payload.js';

const RUN = {
  id: 1,
  session_instance_id: '42',
  session_date: '2026-09-24',
  team_id: '7',
  athlete_user_id: '99',
  report_source: 'corredor',
};

describe('buildSetPayload', () => {
  test('set finished → completion_status completed con todos los campos', () => {
    const payload = buildSetPayload({
      set: {
        id: 5,
        exercise_instance_id: '3',
        set_number: 0,
        status: 'finished',
        started_at: '2026-09-24T10:00:00.000Z',
        ended_at: '2026-09-24T10:00:12.500Z',
        duration_ms: 12500,
        active_duration_ms: 11000,
        distance_meters: 34.2,
      },
      run: RUN,
    });

    expect(payload).toEqual({
      team_id: 7,
      assigned_session_id: 42,
      assigned_exercise_id: 3,
      athlete_user_id: 99,
      report_source: 'corredor',
      session_date: '2026-09-24',
      set_number: 1,
      completion_status: COMPLETION_STATUS.COMPLETED,
      started_at: '2026-09-24T10:00:00.000Z',
      ended_at: '2026-09-24T10:00:12.500Z',
      duration_ms: 12500,
      active_duration_ms: 11000,
      distance_meters: 34.2,
    });
  });

  test('set skipped → nulos en tiempos y distancia', () => {
    const payload = buildSetPayload({
      set: { id: 6, exercise_instance_id: '3', set_number: 1, status: 'skipped', started_at: null },
      run: RUN,
    });

    expect(payload.completion_status).toBe(COMPLETION_STATUS.SKIPPED);
    expect(payload.started_at).toBeNull();
    expect(payload.ended_at).toBeNull();
    expect(payload.duration_ms).toBeNull();
    expect(payload.active_duration_ms).toBeNull();
    expect(payload.distance_meters).toBeNull();
  });

  test('set_number local 0-indexado se manda 1-indexado (convención del backend)', () => {
    const payload = buildSetPayload({
      set: { id: 7, exercise_instance_id: '3', set_number: 2, status: 'finished' },
      run: RUN,
    });
    expect(payload.set_number).toBe(3);
  });

  test('coerce ids a Number incluso desde strings', () => {
    const payload = buildSetPayload({
      set: { id: 5, exercise_instance_id: '3', set_number: 0, status: 'finished' },
      run: RUN,
    });
    expect(payload.assigned_session_id).toBe(42);
    expect(payload.assigned_exercise_id).toBe(3);
  });

  test('team_id null se mantiene null', () => {
    const payload = buildSetPayload({
      set: { id: 5, exercise_instance_id: '3', set_number: 0, status: 'finished' },
      run: { ...RUN, team_id: null },
    });
    expect(payload.team_id).toBeNull();
  });
});

describe('buildPointsPayloads', () => {
  test('mapea order, ids y convierte ms a ISO', () => {
    const [payload] = buildPointsPayloads({
      run: RUN,
      set: { id: 5, exercise_instance_id: '3' },
      points: [
        { id: 1, point_order: 0, latitude: -34.6, longitude: -58.38, recorded_at_ms: 1727183800000 },
        { id: 2, point_order: 1, latitude: -34.61, longitude: -58.37, recorded_at_ms: 1727183801000 },
      ],
    });

    expect(payload.points).toHaveLength(2);
    expect(payload.points[0]).toEqual({
      order: 0,
      session_instance_id: 42,
      exercise_instance_id: 3,
      latitude: -34.6,
      longitude: -58.38,
      recorded_at: new Date(1727183800000).toISOString(),
    });
    expect(payload.points[1].order).toBe(1);
  });

  test('sin puntos no hay nada que subir', () => {
    expect(buildPointsPayloads({ run: RUN, set: { id: 5, exercise_instance_id: '3' }, points: [] })).toEqual([]);
  });

  test('un fondo largo se parte: el backend acepta hasta 5000 por pedido', () => {
    const points = Array.from({ length: 9001 }, (_, i) => ({ point_order: i, latitude: 0, longitude: 0, recorded_at_ms: i }));
    const payloads = buildPointsPayloads({ run: RUN, set: { exercise_instance_id: '3' }, points });
    expect(payloads.map((p) => p.points.length)).toEqual([4000, 4000, 1001]);
    expect(payloads.flatMap((p) => p.points.map((point) => point.order))).toEqual(points.map((point) => point.point_order));
  });
});

describe('buildSessionRecordPayload', () => {
  const done = { exercise_instance_id: '3', set_number: 0, status: 'finished', started_at: '2026-09-24T10:00:00.000Z', ended_at: '2026-09-24T10:04:00.000Z', duration_ms: 240000, active_duration_ms: 230000, distance_meters: 1000, points: [{ point_order: 0, latitude: -31.4, longitude: -64.1, recorded_at_ms: 1727183800000 }] };
  const skipped = { exercise_instance_id: '4', set_number: 1, status: 'skipped', distance_meters: 12, points: [] };
  const run = { ...RUN, status: 'completed', started_at: '2026-09-24T09:59:00.000Z', competition_id: null };

  test('sesión terminada con sus series y recorridos', () => {
    expect(buildSessionRecordPayload({ run, sets: [done, skipped] })).toEqual({
      start_date: '2026-09-24T09:59:00.000Z',
      status: 'finished',
      report_source: 'corredor',
      session_date: '2026-09-24',
      athlete_user_id: 99,
      sets: [
        {
          exercise_instance_id: 3, set_number: 1, completion_status: 'completed', started_at: done.started_at, ended_at: done.ended_at,
          duration_ms: 240000, active_duration_ms: 230000, distance_meters: 1000,
          points: [{ order: 0, latitude: -31.4, longitude: -64.1, recorded_at: new Date(1727183800000).toISOString() }],
        },
        { exercise_instance_id: 4, set_number: 2, completion_status: 'skipped', started_at: null, ended_at: null, duration_ms: null, active_duration_ms: null, distance_meters: null, points: [] },
      ],
    });
  });

  test('cancelada se cierra como interrumpida, y la competencia viaja', () => {
    expect(buildSessionRecordPayload({ run: { ...run, status: 'cancelled', competition_id: '8' }, sets: [done] })).toMatchObject({ status: 'interrupted', competition_id: 8 });
  });

  test('no aplica si sigue en curso, si no hay series o si no entra en un pedido', () => {
    expect(buildSessionRecordPayload({ run: { ...run, status: 'in_progress' }, sets: [done] })).toBeNull();
    expect(buildSessionRecordPayload({ run, sets: [] })).toBeNull();
    expect(buildSessionRecordPayload({ run, sets: [{ ...done, points: Array(40001).fill(done.points[0]) }] })).toBeNull();
  });
});
