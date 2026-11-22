import { buildDayTooltipLabel } from '../utils/calendar-day-tooltip.js';

describe('buildDayTooltipLabel', () => {
  test('sin asignaciones no hay tooltip', () => {
    expect(buildDayTooltipLabel([])).toBeNull();
    expect(buildDayTooltipLabel(null)).toBeNull();
    expect(buildDayTooltipLabel(undefined)).toBeNull();
  });

  test('una asignación de descanso ya no cuenta como vacía, muestra su label', () => {
    expect(buildDayTooltipLabel([{ kind: 'rest' }])).toBe('Descanso');
  });

  test('una asignación de entrenamiento sin horario muestra solo el label', () => {
    expect(buildDayTooltipLabel([{ kind: 'training' }])).toBe('Entrenamiento');
  });

  test('una asignación con horario agrega el rango', () => {
    expect(buildDayTooltipLabel([{ kind: 'training', timeFrom: '18:00', timeTo: '19:30' }])).toBe('Entrenamiento · 18:00–19:30');
  });

  test('una asignación con horario incompleto no agrega el separador', () => {
    expect(buildDayTooltipLabel([{ kind: 'training', timeFrom: '18:00', timeTo: null }])).toBe('Entrenamiento');
  });

  test('una asignación de kind desconocido cae a Otra actividad', () => {
    expect(buildDayTooltipLabel([{ kind: 'bogus' }])).toBe('Otra actividad');
  });

  test('tres asignaciones devuelven el resumen por tipo, orden de KIND_ORDER, solo kinds presentes', () => {
    const assignments = [
      { kind: 'training' },
      { kind: 'training' },
      { kind: 'other' },
    ];
    expect(buildDayTooltipLabel(assignments)).toBe('2 entrenamientos · 1 otra actividad');
  });

  test('dos asignaciones de un solo kind usan singular si cuenta 1, plural si cuenta más de 1', () => {
    expect(buildDayTooltipLabel([{ kind: 'training' }, { kind: 'rest' }])).toBe('1 entrenamiento · 1 descanso');
  });

  test('cancelado pluraliza a cancelados', () => {
    expect(buildDayTooltipLabel([{ kind: 'cancelled' }, { kind: 'cancelled' }])).toBe('2 cancelados');
  });

  test('el resumen respeta KIND_ORDER aunque la lista venga en otro orden', () => {
    const assignments = [
      { kind: 'cancelled' },
      { kind: 'rest' },
      { kind: 'training' },
    ];
    expect(buildDayTooltipLabel(assignments)).toBe('1 entrenamiento · 1 descanso · 1 cancelado');
  });
});
