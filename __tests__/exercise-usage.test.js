import { exercisesWithUsage, sessionsUsingExercise } from '../utils/catalog-usage.js';

const exercises = [
  { id: '1', name: 'Trote suave' },
  { id: '2', name: 'Elongación' },
  { id: '3', name: 'Series 400m' },
];
const sessions = [
  { id: 's1', name: 'Sesión A', exercises: [{ exerciseId: '1' }] },
  { id: 's2', name: 'Sesión B', exercises: [{ exerciseId: '1' }, { exerciseId: '2' }] },
];

describe('exercisesWithUsage', () => {
  test('devuelve solo los ejercicios de la selección que están en uso, con sus sesiones', () => {
    const result = exercisesWithUsage(['1', '2', '3'], exercises, sessions);
    expect(result).toHaveLength(2);
    expect(result.find((r) => r.exercise.id === '1').usedIn).toEqual(sessions);
    expect(result.find((r) => r.exercise.id === '2').usedIn).toEqual([sessions[1]]);
    expect(result.some((r) => r.exercise.id === '3')).toBe(false);
  });

  test('con ninguno en uso, devuelve array vacío', () => {
    expect(exercisesWithUsage(['3'], exercises, sessions)).toEqual([]);
  });
});
