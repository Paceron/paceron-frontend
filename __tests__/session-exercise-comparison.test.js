import React from 'react';
import { render, waitFor } from '@testing-library/react-native';

const mockSeriesCalls = [];
const mockComparisonCalls = [];
let mockSeriesByExercise = {};

jest.mock('../store/auth-store.js', () => ({ useAuthStore: (selector) => selector({ userId: 24 }) }));

jest.mock('../hooks/use-dashboard-series.js', () => ({
  useDashboardSeries: (options) => {
    mockSeriesCalls.push(options);
    return {
      series: mockSeriesByExercise[options.exerciseId] ?? [], loading: false, refreshing: false, loadingMore: false,
      failed: false, hasMore: false, error: null, refetch: jest.fn(), loadMore: jest.fn(),
    };
  },
}));

jest.mock('../hooks/use-dashboard-session-comparison.js', () => ({
  useDashboardGroupAthletes: () => ({ athleteIds: [], loading: false, failed: false, error: null, refetch: jest.fn() }),
  useDashboardSessionComparison: (options) => {
    mockComparisonCalls.push(options);
    return { data: null, loading: false, fetching: false, failed: false, error: null, refetch: jest.fn() };
  },
}));

jest.mock('../components/forms/searchable-picker-field.jsx', () => ({ SearchablePickerField: () => null }));
jest.mock('../components/forms/responsive-select-field.jsx', () => ({ ResponsiveSelectField: () => null }));
jest.mock('../components/shared/icon-button.jsx', () => ({ IconButton: () => null }));
jest.mock('../components/shared/segmented-control.jsx', () => ({ SegmentedControl: () => null }));
jest.mock('../components/shared/skeleton.jsx', () => ({ SkeletonBlock: () => null }));
jest.mock('../components/dashboard/state-shell.jsx', () => ({ DashboardState: () => null, StateAction: () => null }));
jest.mock('../components/dashboard/state-error.jsx', () => ({ StateError: () => null }));
jest.mock('../components/dashboard/state-forbidden.jsx', () => ({ StateForbidden: () => null }));
jest.mock('../components/dashboard/state-invalid-request.jsx', () => ({ StateInvalidRequest: () => null }));
jest.mock('../components/dashboard/updating-region.jsx', () => ({ UpdatingRegion: ({ children }) => children }));
jest.mock('../components/dashboard/session-comparison-result.jsx', () => ({ SessionComparisonResult: () => null }));
jest.mock('../components/dashboard/session-comparison-chart.jsx', () => ({ useSessionSideColors: () => ({ a: '#aaa', b: '#bbb' }) }));

// eslint-disable-next-line import/first -- Register the component dependencies' test doubles before importing it.
import { SessionExerciseComparison } from '../components/dashboard/session-exercise-comparison.jsx';

const SETS = (...sessions) => sessions.map(([id, date]) => ({ session_instance_id: id, session_date: date }));
const props = {
  availableDateRange: { min: '2026-07-21', max: '2026-10-22' },
  exercises: [{ id: 37, name: 'Rodaje', kind: 'ritmo_continuo' }, { id: 38, name: 'Pasadas', kind: 'velocidad_distancia' }],
  groups: [{ id: 39, name: 'Animals' }],
  isNarrow: true,
  isTrainer: false,
  teamId: 12,
};

describe('SessionExerciseComparison', () => {
  beforeEach(() => {
    mockSeriesCalls.length = 0;
    mockComparisonCalls.length = 0;
    mockSeriesByExercise = {};
  });

  test('pasa el teamId actual a las consultas de las dos sesiones', () => {
    render(<SessionExerciseComparison {...props} />);
    const enabled = mockSeriesCalls.filter((call) => call.enabled);
    expect(enabled.length).toBeGreaterThanOrEqual(2);
    expect(new Set(enabled.map((call) => call.teamId))).toEqual(new Set([12]));
  });

  test('abre comparando las dos últimas, sin que nadie elija', () => {
    mockSeriesByExercise = { 37: SETS([1, '2026-09-01'], [2, '2026-09-08'], [3, '2026-09-15']) };
    render(<SessionExerciseComparison {...props} />);
    const last = mockComparisonCalls.at(-1);
    expect(last.enabled).toBe(true);
    expect([last.a.sessionInstanceId, last.b.sessionInstanceId]).toEqual(['2', '3']);
  });

  test('si el primer ejercicio no tiene dos sesiones, arranca con uno que sí', async () => {
    mockSeriesByExercise = { 37: SETS([1, '2026-09-01']), 38: SETS([5, '2026-09-01'], [6, '2026-09-08']) };
    render(<SessionExerciseComparison {...props} />);
    await waitFor(() => expect(mockComparisonCalls.at(-1).enabled).toBe(true));
    expect(mockComparisonCalls.at(-1).a.exerciseId).toBe('38');
  });

  test('sin datos en ninguno no compara ni se queda buscando', async () => {
    render(<SessionExerciseComparison {...props} />);
    await waitFor(() => expect(mockSeriesCalls.at(-1).exerciseId).toBe('37'));
    expect(mockComparisonCalls.every((call) => !call.enabled)).toBe(true);
  });
});
