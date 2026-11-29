import { buildSetGpsResumeState } from '../utils/live-session-resume.js';

describe('buildSetGpsResumeState', () => {
  test('recupera distancia, último punto y próximo orden', () => {
    const state = buildSetGpsResumeState(
      { distance_meters: 287 },
      [
        { point_order: 2, latitude: -31.4, longitude: -64.2, recorded_at_ms: 2000 },
        { point_order: 0, latitude: -31.3, longitude: -64.1, recorded_at_ms: 1000 },
        { point_order: 1, latitude: -31.35, longitude: -64.15, recorded_at_ms: 1500 },
      ],
    );

    expect(state).toEqual({
      distanceMeters: 287,
      nextPointOrder: 3,
      lastPoint: { latitude: -31.4, longitude: -64.2, timestamp: 2000 },
    });
  });

  test('sin puntos arranca en orden 0 y conserva la distancia guardada', () => {
    expect(buildSetGpsResumeState({ distance_meters: 120 }, [])).toEqual({
      distanceMeters: 120,
      nextPointOrder: 0,
      lastPoint: null,
    });
  });

  test('tolera filas incompletas o inválidas', () => {
    expect(buildSetGpsResumeState(null, [{ latitude: null }, { latitude: 1, longitude: 2 }])).toEqual({
      distanceMeters: 0,
      nextPointOrder: 0,
      lastPoint: null,
    });
    expect(buildSetGpsResumeState({ distance_meters: '15.5' }, null)).toEqual({
      distanceMeters: 15.5,
      nextPointOrder: 0,
      lastPoint: null,
    });
  });
});
