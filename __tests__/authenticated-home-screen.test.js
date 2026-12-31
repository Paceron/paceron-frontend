import React from 'react';
import { act, render, waitFor } from '@testing-library/react-native';

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { cubic: 0, out: (value) => value },
    useAnimatedStyle: (styleFn) => styleFn(),
    useReducedMotion: () => false,
    useSharedValue: (value) => ({ value }),
    withDelay: (_delay, animation) => animation,
    withTiming: (value) => value,
  };
});

const mockAuthState = { userId: 33, activeRole: 'trainer' };
const mockQueryClient = { invalidateQueries: jest.fn(async () => undefined) };
let mockRefreshFn;
let mockFocusEffectCallback = null;

jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => mockQueryClient }));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (callback) => {
    mockFocusEffectCallback = callback;
  },
}));
jest.mock('../store/auth-store.js', () => ({ useAuthStore: (selector) => selector(mockAuthState) }));
jest.mock('../hooks/use-user.js', () => ({ useUser: () => ({ user: { name: 'Alex' }, loading: false }) }));
jest.mock('../hooks/use-achievements.js', () => ({ useAchievements: () => ({ achievements: [], loading: false, error: null }) }));
jest.mock('../hooks/use-next-training-banner.js', () => ({
  useNextTrainingBanner: () => ({
    days: [],
    nextTraining: null,
    nextTrainings: [],
    cancelledSessions: [],
    loading: false,
    calendarLoading: false,
    isFetching: false,
  }),
}));
jest.mock('../hooks/use-runner-kpis.js', () => ({ useRunnerKpis: () => ({ data: null, loading: false }) }));
jest.mock('../hooks/use-trainer-home-kpis.js', () => ({
  useTrainerHomeKpis: () => ({ data: null, loading: false }),
}));
jest.mock('../theme/colors.js', () => ({ useThemeColors: () => ({ primary: '#8cc63e' }) }));
jest.mock('../hooks/use-pull-to-refresh.js', () => ({
  usePullToRefresh: (refreshFn) => {
    mockRefreshFn = refreshFn;
    return { refreshing: false, onRefresh: refreshFn };
  },
}));

jest.mock('../components/home/next-training-banner.jsx', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');
  return {
    NextTrainingBannerView: () =>
      ReactModule.createElement(NativeView, { testID: 'home-next-training' }),
  };
});
jest.mock('../components/home/home-reveal.jsx', () => ({
  HomeReveal: ({ children }) => children,
  HomeRevealProvider: ({ children }) => children,
}));
jest.mock('../components/home/home-layout-skeleton.jsx', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');
  return {
    HomeLayoutSkeleton: ({ visible }) => (
      visible ? ReactModule.createElement(NativeView, { testID: 'home-loading-skeleton' }) : null
    ),
  };
});
jest.mock('../components/home/streak-banner.jsx', () => ({ StreakBanner: () => null }));
jest.mock('../components/home/achievement-highlight-card.jsx', () => ({ AchievementHighlightCard: () => null }));
jest.mock('../components/home/runner-kpis-card.jsx', () => ({ RunnerKpisCard: () => null }));
jest.mock('../components/home/trainer-home-kpis-card.jsx', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');
  return { TrainerHomeKpisCard: () => ReactModule.createElement(NativeView, { testID: 'trainer-home-kpis-mounted' }) };
});
jest.mock('../components/home/home-pending-card.jsx', () => ({ HomePendingCard: () => null }));
jest.mock('../components/home/home-schedule-cards.jsx', () => ({ HomeAfterCard: () => null, HomeWeekCard: () => null }));
jest.mock('../components/home/competitions-preview-card.jsx', () => ({ CompetitionsPreviewCard: () => null }));
jest.mock('../components/home/recent-trainings-card.jsx', () => ({ RecentTrainingsCard: () => null }));

import { PAYMENT_HISTORY_KEYS } from '../hooks/use-payment-history.js';
import { AuthenticatedHomeScreen } from '../components/home/authenticated-home-screen.jsx';

beforeEach(() => {
  mockAuthState.activeRole = 'trainer';
  mockFocusEffectCallback = null;
  mockQueryClient.invalidateQueries.mockClear();
});

test('muestra los KPIs del entrenador y los invalida al refrescar solo con ese rol', async () => {
  const { getByTestId, toJSON } = render(<AuthenticatedHomeScreen />);
  await waitFor(() => expect(getByTestId('trainer-home-kpis-mounted')).toBeTruthy());

  const testIDs = [];
  const visit = (node) => {
    if (!node) return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (node.props?.testID) testIDs.push(node.props.testID);
    visit(node.children);
  };
  visit(toJSON());
  expect(testIDs.indexOf('home-next-training')).toBeLessThan(testIDs.indexOf('trainer-home-kpis-mounted'));

  await mockRefreshFn();

  expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['trainer-home-kpis', 33] });
  expect(mockQueryClient.invalidateQueries).not.toHaveBeenCalledWith({ queryKey: ['runner-kpis'] });
  expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: PAYMENT_HISTORY_KEYS.upcoming(33) });
});

test('no monta los KPIs de entrenador en el Home de corredor', () => {
  mockAuthState.activeRole = 'runner';
  const { queryByTestId } = render(<AuthenticatedHomeScreen />);
  expect(queryByTestId('trainer-home-kpis-mounted')).toBeNull();
});

test('refresca rachas y logros al volver a enfocar el Home del corredor', async () => {
  mockAuthState.activeRole = 'runner';
  render(<AuthenticatedHomeScreen />);

  await act(async () => { mockFocusEffectCallback?.(); });
  expect(mockQueryClient.invalidateQueries).not.toHaveBeenCalledWith({ queryKey: ['streaks', 33] });

  await act(async () => { mockFocusEffectCallback?.(); });

  expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['streaks', 33] });
  expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['achievements', 33] });
  expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['achievements-catalog'] });
});

test('muestra el skeleton de layout desde el primer render y lo oculta al asentar la carga', () => {
  jest.useFakeTimers();
  mockAuthState.activeRole = 'runner';
  try {
    const { getByTestId, queryByTestId } = render(<AuthenticatedHomeScreen />);

    expect(getByTestId('home-loading-skeleton')).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(200);
    });

    expect(queryByTestId('home-loading-skeleton')).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});
