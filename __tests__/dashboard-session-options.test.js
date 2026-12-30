import {
  buildDashboardSessionOptions,
  buildDashboardComparisonChartPoints,
  comparisonHeadline,
  dashboardSessionExercises,
  defaultSessionPair,
  differenceBetween,
  leanScale,
  reconcileDashboardSessionId,
  updateDashboardSessionSide,
} from '../utils/dashboard-session-options.js';

describe('dashboard session options', () => {
  test('agrupa páginas por session_instance_id y conserva conteo/fecha', () => {
    const options = buildDashboardSessionOptions([
      { session_instance_id: 501, session_date: '2026-09-01', set_number: 1 },
      { session_instance_id: 502, session_date: '2026-09-01', set_number: 1 },
      { session_instance_id: '501', session_date: '2026-09-01', set_number: 2 },
      { session_instance_id: 503, session_date: '2026-09-03', set_number: 1 },
    ]);

    expect(options).toEqual([
      { id: 503, date: '2026-09-03', name: '03/09/2026', seriesCount: 1 },
      { id: 501, date: '2026-09-01', name: '01/09/2026, sesión 1', seriesCount: 2 },
      { id: 502, date: '2026-09-01', name: '01/09/2026, sesión 2', seriesCount: 1 },
    ]);
  });

  test('usa el session id como identidad aunque dos sesiones compartan fecha', () => {
    const options = buildDashboardSessionOptions([
      { session_instance_id: 10, session_date: '2026-09-01' },
      { session_instance_id: 11, session_date: '2026-09-01' },
    ]);

    expect(options).toHaveLength(2);
    expect(options.map((option) => option.id)).toEqual([10, 11]);
  });

  test('solo ofrece los tres tipos métricos del dashboard', () => {
    const exercises = [
      { id: 1, kind: 'ritmo_continuo' },
      { id: 2, kind: 'velocidad_distancia' },
      { id: 3, kind: 'velocidad_tiempo' },
      { id: 4, kind: 'liviano' },
      { id: 5, kind: 'elongacion' },
    ];

    expect(dashboardSessionExercises(exercises).map((exercise) => exercise.id)).toEqual([1, 2, 3]);
  });

  test('cambiar grupo/corredor/ejercicio limpia la sesión previa', () => {
    const selected = { groupId: '41', athleteUserId: '101', exerciseId: '5', sessionInstanceId: '7101' };
    ['groupId', 'athleteUserId', 'exerciseId'].forEach((key) => {
      expect(updateDashboardSessionSide(selected, key, 'next').sessionInstanceId).toBe('');
    });
    expect(updateDashboardSessionSide(selected, 'sessionInstanceId', 7102)).toEqual({
      ...selected,
      sessionInstanceId: '7102',
    });
  });

  test('al recargar opciones conserva solo una sesión que siga en el scope', () => {
    const options = [{ id: 7101 }, { id: 7102 }];
    expect(reconcileDashboardSessionId(options, '7102')).toBe('7102');
    expect(reconcileDashboardSessionId(options, 999)).toBe('');
    expect(reconcileDashboardSessionId(options, '')).toBe('');
  });

  test('mapea puntos del response para el scatter sin derivar velocidad', () => {
    const aPoint = { set_number: 1, speed_kph: 12.4 };
    const bPoint = { set_number: 1, speed_kph: null };
    expect(buildDashboardComparisonChartPoints({ series: [aPoint] }, { series: [bPoint] })).toEqual([
      { side: 'a', index: 0, point: aPoint, x: 1, y: 12.4 },
      { side: 'b', index: 0, point: bPoint, x: 1, y: null },
    ]);
  });
});

describe('resultado de la comparación', () => {
  const side = (id, name, date, extra) => ({ athlete_user_id: id, athlete_name: name, session_date: date, exercise_name: 'Pasadas', ...extra });
  test('abre con las dos últimas del mismo corredor o la última de cada uno', () => {
    const options = [{ id: 3 }, { id: 2 }, { id: 1 }];
    expect(defaultSessionPair({ same: true, optionsA: options, optionsB: options })).toEqual({ a: '2', b: '3' });
    expect(defaultSessionPair({ same: false, optionsA: options, optionsB: [{ id: 9 }] })).toEqual({ a: '3', b: '9' });
    expect(defaultSessionPair({ same: true, optionsA: [{ id: 3 }], optionsB: [] })).toEqual({ a: '', b: '3' });
  });
  test('la frase dice quién fue más rápido', () => {
    const a = side(1, 'Ana', '2026-09-01');
    const b = side(1, 'Ana', '2026-09-08');
    expect(comparisonHeadline({ a, b, delta: { speed_delta_kph: 1.24 } }).title).toBe('El 08/09/2026 fue 1,2 km/h más rápido que el 01/09/2026');
    expect(comparisonHeadline({ a, b, delta: { speed_delta_kph: 0.04 } }).title).toContain('al mismo ritmo');
    expect(comparisonHeadline({ a, b: side(2, 'Leo', '2026-09-08'), delta: { speed_delta_kph: -2 } }).title).toBe('Leo fue 2,0 km/h más lento que Ana');
    expect(comparisonHeadline({ a, b }).title).toBe('El 08/09/2026 contra el 01/09/2026');
  });
  test('la diferencia se mide contra A y la escala no exagera lo chico', () => {
    expect(differenceBetween(10, 11)).toBeCloseTo(10);
    expect(differenceBetween(null, 11)).toBeNull();
    expect(differenceBetween(0, 0)).toBe(0);
    expect(leanScale([1, null, -2])).toBe(10);
    expect(leanScale([1, -40])).toBe(40);
  });
});
