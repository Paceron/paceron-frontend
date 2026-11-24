import { pickRepresentativeAssignment } from '../utils/calendar-representative-assignment.js';

describe('pickRepresentativeAssignment', () => {
  test('sin asignaciones no hay representativa', () => {
    expect(pickRepresentativeAssignment([])).toBe(null);
  });

  test('sin lista no hay representativa', () => {
    expect(pickRepresentativeAssignment(null)).toBe(null);
    expect(pickRepresentativeAssignment(undefined)).toBe(null);
  });

  test('una sola asignación es la representativa', () => {
    const only = { id: '1', kind: 'training', isPresencial: false };
    expect(pickRepresentativeAssignment([only])).toBe(only);
  });

  test('con varias y ninguna presencial, elige la primera del array', () => {
    const first = { id: '1', kind: 'training', isPresencial: false };
    const second = { id: '2', kind: 'other', isPresencial: false };
    expect(pickRepresentativeAssignment([first, second])).toBe(first);
  });

  test('con una presencial en el medio, la presencial gana aunque no sea la primera', () => {
    const first = { id: '1', kind: 'training', isPresencial: false };
    const presencial = { id: '2', kind: 'other', isPresencial: true };
    const third = { id: '3', kind: 'cancelled', isPresencial: false };
    expect(pickRepresentativeAssignment([first, presencial, third])).toBe(presencial);
  });

  test('con varias presenciales, elige la primera presencial, no la última', () => {
    const firstPresencial = { id: '1', kind: 'training', isPresencial: true };
    const secondPresencial = { id: '2', kind: 'other', isPresencial: true };
    expect(pickRepresentativeAssignment([firstPresencial, secondPresencial])).toBe(firstPresencial);
  });
});
