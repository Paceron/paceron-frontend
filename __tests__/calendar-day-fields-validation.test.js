import { validateCalendarDayFieldsTimeWindow } from '../utils/calendar-day-fields-validation.js';

describe('validateCalendarDayFieldsTimeWindow', () => {
  test('sin horario cargado y no presencial, está todo bien', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: false, timeFrom: null, timeTo: null, location: null })).toBeNull();
  });

  test('horario completo y no presencial, está todo bien', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: false, timeFrom: '08:00', timeTo: '09:00', location: null })).toBeNull();
  });

  // Horario desacoplado de isPresencial (§7.2 de la spec) -- cargar un
  // solo extremo es inválido sin importar presencialidad.
  test('solo timeFrom cargado (sin presencial), error', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: false, timeFrom: '08:00', timeTo: null, location: null }))
      .toBe('Cargá el horario de inicio y fin, o dejá los dos vacíos.');
  });

  test('solo timeTo cargado (sin presencial), error', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: false, timeFrom: null, timeTo: '09:00', location: null }))
      .toBe('Cargá el horario de inicio y fin, o dejá los dos vacíos.');
  });

  test('timeTo igual a timeFrom, error (intervalo no vacío)', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: false, timeFrom: '08:00', timeTo: '08:00', location: null }))
      .toBe('El horario de fin debe ser posterior al de inicio.');
  });

  test('timeTo anterior a timeFrom, error', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: false, timeFrom: '09:00', timeTo: '08:00', location: null }))
      .toBe('El horario de fin debe ser posterior al de inicio.');
  });

  test('presencial sin horario, error (horario pasa a obligatorio)', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: true, timeFrom: null, timeTo: null, location: { lat: 1, lng: 1 } }))
      .toBe('Cargá el horario de inicio y fin.');
  });

  test('presencial con horario pero sin ubicación, error', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: true, timeFrom: '08:00', timeTo: '09:00', location: null }))
      .toBe('Elegí la ubicación del encuentro.');
  });

  test('presencial con horario y ubicación, está todo bien', () => {
    expect(validateCalendarDayFieldsTimeWindow({ isPresencial: true, timeFrom: '08:00', timeTo: '09:00', location: { lat: 1, lng: 1 } }))
      .toBeNull();
  });
});
