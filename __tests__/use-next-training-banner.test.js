import { renderHook } from '@testing-library/react-native';

const mockUseQueries = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQueries: (options) => mockUseQueries(options),
}));

jest.mock('../hooks/use-aggregated-calendar.js', () => ({
  useMemberCalendar: jest.fn(),
  useAdministeredCalendar: jest.fn(() => ({ days: [], loading: false, isFetching: false })),
}));
jest.mock('../hooks/use-runner-session.js', () => ({
  runnerSessionQueryOptions: (sessionInstanceId, athleteUserId) => ({ queryKey: ['runner-session', sessionInstanceId, athleteUserId] }),
}));

// eslint-disable-next-line import/first -- los mocks deben registrarse antes del hook.
import { useMemberCalendar } from '../hooks/use-aggregated-calendar.js';
// eslint-disable-next-line import/first -- los mocks deben registrarse antes del hook.
import { useNextTrainingBanner } from '../hooks/use-next-training-banner.js';

function isoDate(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function training(dayOffset, sessionInstanceId, date = isoDate(dayOffset)) {
  return {
    date,
    groupId: String(sessionInstanceId),
    groupName: `Grupo ${sessionInstanceId}`,
    id: `assignment-${sessionInstanceId}`,
    isPresencial: false,
    kind: 'training',
    sessionInstance: { id: sessionInstanceId, name: `Sesión ${sessionInstanceId}` },
    teamId: '1',
    teamName: 'Equipo',
  };
}

const DAYS = [
  training(1, 101),
  training(1, 102),
  training(3, 201),
  training(3, 202),
];

let statusBySessionId = {};

beforeEach(() => {
  statusBySessionId = {};
  useMemberCalendar.mockReturnValue({ days: DAYS, loading: false, isFetching: false });
  mockUseQueries.mockReset();
  mockUseQueries.mockImplementation(({ queries }) => queries.map((query) => {
    const status = statusBySessionId[query.queryKey[1]];
    return { data: status ? { status } : null, isLoading: false };
  }));
});

test('solo pide el estado de las sesiones del primer día con asignaciones', () => {
  statusBySessionId = { 101: 'wip' };

  const { result } = renderHook(() => useNextTrainingBanner('runner', 7));

  const [{ queries }] = mockUseQueries.mock.calls.at(-1);
  expect(queries.map((query) => query.queryKey[1])).toEqual(['101', '102']);
  expect(result.current.nextTrainings.map((item) => item.sessionInstance.id)).toEqual([101, 102]);
});

test('amplía al día siguiente cuando todas las sesiones del primero están cerradas', () => {
  statusBySessionId = { 101: 'finished', 102: 'interrupted' };

  const { result } = renderHook(() => useNextTrainingBanner('runner', 7));

  const [{ queries }] = mockUseQueries.mock.calls.at(-1);
  expect(queries.map((query) => query.queryKey[1])).toEqual(['101', '102', '201', '202']);
  expect(result.current.nextTrainings.map((item) => item.sessionInstance.id)).toEqual([201, 202]);
});

test('el entrenador no consulta estados de runner_session', () => {
  renderHook(() => useNextTrainingBanner('trainer', 7));

  const [{ queries }] = mockUseQueries.mock.calls.at(-1);
  expect(queries).toEqual([]);
});
