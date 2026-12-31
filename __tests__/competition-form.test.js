import { toCompetitionSubmit, validateCompetitionForm } from '../utils/competition-form.js';
import { toCreateCompetitionPayload } from '../services/normalizers.js';

const metric = { name: ' Desafío ', type: 'metric', metric: 'distance', startDate: '01/12/2026', endDate: '20/12/2026', participantUserIds: ['1', '2'], groupId: '' };
const route = { name: 'Vuelta', type: 'route', startDate: '01/12/2026', route: { coordinates: [[0, 0], [1, 1]] }, acceptanceRadius: '50', maxAttempts: '', participantUserIds: ['1', '2'], groupId: '7' };

test('formularios completos no tienen errores', () => {
  expect(validateCompetitionForm(metric)).toEqual({});
  expect(validateCompetitionForm(route)).toEqual({});
});

test('el nombre es obligatorio y tiene tope', () => {
  expect(validateCompetitionForm({ ...metric, name: '   ' }).name).toMatch(/nombre/);
  expect(validateCompetitionForm({ ...metric, name: 'a'.repeat(60) }).name).toBeUndefined();
  expect(validateCompetitionForm({ ...metric, name: 'a'.repeat(61) }).name).toMatch(/60/);
});

test('la fecha de fin va después de la de inicio', () => {
  expect(Object.keys(validateCompetitionForm({ ...metric, endDate: '01/12/2026' }))).toEqual(['endDate']);
  expect(Object.keys(validateCompetitionForm({ ...metric, startDate: '', endDate: '' }))).toEqual(['startDate', 'endDate']);
});

test('trayectoria pide trazado, margen válido e intentos enteros', () => {
  const errors = validateCompetitionForm({ ...route, route: { coordinates: [[0, 0]] }, acceptanceRadius: '4', maxAttempts: '1.5' });
  expect(Object.keys(errors)).toEqual(['route', 'acceptanceRadius', 'maxAttempts']);
});

test('hacen falta dos participantes', () => {
  expect(Object.keys(validateCompetitionForm({ ...metric, participantUserIds: ['1'] }))).toEqual(['participants']);
});

test('el nombre llega recortado al payload del backend', () => {
  expect(toCreateCompetitionPayload(toCompetitionSubmit(metric))).toMatchObject({ name: 'Desafío', type: 'metric', participants: [1, 2] });
  expect(toCreateCompetitionPayload(toCompetitionSubmit(route))).toMatchObject({ name: 'Vuelta', max_attempts: null, group_id: 7 });
});
