import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { inOut: (value) => value, ease: 0 },
    useAnimatedStyle: (styleFn) => styleFn(),
    useReducedMotion: () => false,
    useSharedValue: (value) => ({ value }),
    withRepeat: (animation) => animation,
    withTiming: (value) => value,
  };
});

jest.mock('../theme/colors.js', () => ({
  useThemeColors: () => ({ surfaceContainerHigh: '#f0f0f0' }),
}));

// eslint-disable-next-line import/first -- el mock de reanimated debe registrarse antes del componente.
import { HomeLayoutSkeleton } from '../components/home/home-layout-skeleton.jsx';

describe('HomeLayoutSkeleton', () => {
  test('renders the Home layout skeleton while visible', () => {
    const { getByTestId } = render(<HomeLayoutSkeleton visible />);

    expect(getByTestId('home-loading-skeleton')).toBeTruthy();
    expect(getByTestId('home-loading-skeleton-greeting')).toBeTruthy();
    expect(getByTestId('home-loading-skeleton-kpis')).toBeTruthy();
  });

  test('unmounts immediately when it stops being visible', () => {
    const { queryByTestId, rerender } = render(<HomeLayoutSkeleton visible />);

    rerender(<HomeLayoutSkeleton visible={false} />);

    expect(queryByTestId('home-loading-skeleton')).toBeNull();
  });
});
