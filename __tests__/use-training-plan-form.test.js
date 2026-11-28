import { renderHook, act } from '@testing-library/react-native';
import { useTrainingPlanForm } from '../hooks/use-training-plan-form.js';

function activityAt(result, sequenceNo, position) {
  const day = result.current.days.find((d) => d.sequenceNo === sequenceNo);
  return day?.activities.find((a) => a.position === position);
}

describe('addActivity', () => {
  test('addActivity(1) deja el slot 1 con una actividad en position: 1', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.addActivity(1); });
    const day = result.current.days.find((d) => d.sequenceNo === 1);
    expect(day.activities).toHaveLength(1);
    expect(day.activities[0].position).toBe(1);
  });

  test('un segundo addActivity(1) la pone en position: 2, sin tocar la primera', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.addActivity(1); });
    act(() => { result.current.addActivity(1); });
    const day = result.current.days.find((d) => d.sequenceNo === 1);
    expect(day.activities).toHaveLength(2);
    expect(day.activities.map((a) => a.position)).toEqual([1, 2]);
  });

  test('addActivity no toca otros slots', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.addActivity(2); });
    const day1 = result.current.days.find((d) => d.sequenceNo === 1);
    expect(day1.activities).toHaveLength(0);
  });
});

describe('removeActivity', () => {
  test('removeActivity(1, 1) renumera: la actividad en position 2 pasa a 1', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.addActivity(1);
      result.current.addActivity(1);
      result.current.addActivity(1);
    });
    act(() => { result.current.updateActivity(1, 2, { kind: 'other', otherName: 'Natación' }); });
    act(() => { result.current.removeActivity(1, 1); });
    const day = result.current.days.find((d) => d.sequenceNo === 1);
    expect(day.activities).toHaveLength(2);
    expect(day.activities.map((a) => a.position)).toEqual([1, 2]);
    // la que estaba en position 2 (marcada 'other'/Natación) ahora es la 1
    expect(day.activities[0]).toMatchObject({ position: 1, kind: 'other', otherName: 'Natación' });
  });

  test('quitar la única actividad de un slot lo deja vacío (Descanso)', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.addActivity(3); });
    act(() => { result.current.removeActivity(3, 1); });
    const day = result.current.days.find((d) => d.sequenceNo === 3);
    expect(day.activities).toHaveLength(0);
  });

  test('removeActivity no afecta otros slots', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.addActivity(1);
      result.current.addActivity(2);
    });
    act(() => { result.current.removeActivity(1, 1); });
    const day2 = result.current.days.find((d) => d.sequenceNo === 2);
    expect(day2.activities).toHaveLength(1);
  });
});

describe('updateActivity', () => {
  test('actualiza solo la actividad direccionada por (sequenceNo, position)', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.addActivity(1);
      result.current.addActivity(1);
    });
    act(() => { result.current.updateActivity(1, 2, { kind: 'training', sessionId: '9' }); });
    expect(activityAt(result, 1, 1)).toMatchObject({ kind: null, sessionId: null });
    expect(activityAt(result, 1, 2)).toMatchObject({ kind: 'training', sessionId: '9' });
  });
});

describe('setDayCount', () => {
  test('sobre un plan de 7, bajar a 5 descarta los slots 6 y 7 con sus actividades', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.addActivity(6);
      result.current.addActivity(7);
    });
    act(() => { result.current.setDayCount(5); });
    expect(result.current.days).toHaveLength(5);
    expect(result.current.days.map((d) => d.sequenceNo)).toEqual([1, 2, 3, 4, 5]);
  });

  test('clampea a mínimo 2', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.setDayCount(0); });
    expect(result.current.days).toHaveLength(2);
  });

  test('clampea a máximo 31', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.setDayCount(50); });
    expect(result.current.days).toHaveLength(31);
  });

  test('subir la cantidad agrega slots vacíos al final, sin tocar los existentes', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.addActivity(1); });
    act(() => { result.current.setDayCount(9); });
    expect(result.current.days).toHaveLength(9);
    const day1 = result.current.days.find((d) => d.sequenceNo === 1);
    expect(day1.activities).toHaveLength(1);
    const day9 = result.current.days.find((d) => d.sequenceNo === 9);
    expect(day9.activities).toHaveLength(0);
  });
});

describe('validate — los cuatro mensajes de error, ahora por actividad', () => {
  test('un entrenamiento sin sesión rechaza con el mensaje de sesión', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.setName('Plan test');
      result.current.addActivity(1);
      result.current.updateActivity(1, 1, { kind: 'training', sessionId: null });
    });
    let valid;
    act(() => { valid = result.current.validate(); });
    expect(valid).toBe(false);
    expect(result.current.errors.days).toMatch(/Elegí una sesión para cada día de entrenamiento/);
  });

  test('una otra-actividad sin nombre rechaza con el mensaje de nombre', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.setName('Plan test');
      result.current.addActivity(1);
      result.current.updateActivity(1, 1, { kind: 'other', otherName: '' });
    });
    let valid;
    act(() => { valid = result.current.validate(); });
    expect(valid).toBe(false);
    expect(result.current.errors.days).toMatch(/Ingresá el nombre de la actividad/);
  });

  test('una presencial con horario inválido rechaza con el mensaje de horario', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.setName('Plan test');
      result.current.addActivity(1);
      result.current.updateActivity(1, 1, {
        kind: 'training', sessionId: '1', isPresencial: true,
        presencialTimeFrom: '09:00', presencialTimeTo: '08:00',
        presencialLocation: { lat: -34.6, lng: -58.4, label: 'Plaza' },
      });
    });
    let valid;
    act(() => { valid = result.current.validate(); });
    expect(valid).toBe(false);
    expect(result.current.errors.days).toMatch(/horario/i);
  });

  test('una presencial sin ubicación rechaza con el mensaje de ubicación', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.setName('Plan test');
      result.current.addActivity(1);
      result.current.updateActivity(1, 1, {
        kind: 'training', sessionId: '1', isPresencial: true,
        presencialTimeFrom: '08:00', presencialTimeTo: '09:00',
        presencialLocation: null,
      });
    });
    let valid;
    act(() => { valid = result.current.validate(); });
    expect(valid).toBe(false);
    expect(result.current.errors.days).toMatch(/ubicación/i);
  });

  test('una presencial con horario y ubicación válidos pasa', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.setName('Plan test');
      result.current.addActivity(1);
      result.current.updateActivity(1, 1, {
        kind: 'training', sessionId: '1', isPresencial: true,
        presencialTimeFrom: '08:00', presencialTimeTo: '09:00',
        presencialLocation: { lat: -34.6, lng: -58.4, label: 'Plaza' },
      });
    });
    let valid;
    act(() => { valid = result.current.validate(); });
    expect(valid).toBe(true);
  });

  test('un slot sin actividades (Descanso) nunca dispara ninguna validación', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.setName('Plan test'); });
    let valid;
    act(() => { valid = result.current.validate(); });
    expect(valid).toBe(true);
  });

  test('una no presencial nunca dispara la validación de horario', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.setName('Plan test');
      result.current.addActivity(1);
      result.current.updateActivity(1, 1, { kind: 'training', sessionId: '1', isPresencial: false, presencialTimeFrom: '', presencialTimeTo: '' });
    });
    let valid;
    act(() => { valid = result.current.validate(); });
    expect(valid).toBe(true);
  });
});

describe('getValues', () => {
  test('devuelve dayCount y days en el shape anidado {sequenceNo, activities}', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => {
      result.current.setName('Plan test');
      result.current.addActivity(1);
      result.current.addActivity(1);
      result.current.updateActivity(1, 1, { kind: 'training', sessionId: '9' });
      result.current.updateActivity(1, 2, { kind: 'other', otherName: 'Natación' });
    });
    const values = result.current.getValues();
    expect(values.dayCount).toBe(7);
    expect(values.days).toHaveLength(7);
    const day1 = values.days.find((d) => d.sequenceNo === 1);
    expect(day1.activities).toHaveLength(2);
    expect(day1.activities[0]).toMatchObject({ position: 1, kind: 'training', sessionId: '9' });
    expect(day1.activities[1]).toMatchObject({ position: 2, kind: 'other', otherName: 'Natación' });
    // un slot vacío sigue viajando (con activities: []), no se omite del lado del cliente
    const day3 = values.days.find((d) => d.sequenceNo === 3);
    expect(day3.activities).toEqual([]);
  });

  test('getValues respeta dayCount tras un setDayCount', () => {
    const { result } = renderHook(() => useTrainingPlanForm({ ownerId: 1 }));
    act(() => { result.current.setDayCount(14); });
    expect(result.current.getValues().dayCount).toBe(14);
    expect(result.current.getValues().days).toHaveLength(14);
  });
});
