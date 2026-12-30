import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('../components/dashboard/palette-switch.jsx', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');
  return {
    PaletteSwitch: ({ section }) => ReactModule.createElement(NativeView, { testID: `palette-${section}` }),
  };
});
jest.mock('../components/dashboard/quality-note.jsx', () => ({ QualityNote: () => null }));
jest.mock('../components/dashboard/profile-radar-card.jsx', () => ({ ProfileRadarCard: () => null }));
jest.mock('../components/shared/skeleton.jsx', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');
  return {
    SkeletonBlock: ({ nativeID, testID }) => ReactModule.createElement(NativeView, { testID: testID ?? nativeID }),
  };
});
jest.mock('../components/dashboard/state-error.jsx', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');
  return {
    StateError: ({ id }) => ReactModule.createElement(NativeView, { testID: id }),
  };
});

// eslint-disable-next-line import/first -- Register mocks before importing the panel.
import { DashboardMetricsPanel } from '../components/dashboard/dashboard-metrics-panel.jsx';

const BASE_PROPS = {
  id: 'panel',
  summary: { units: {}, totals: {} },
  timeseries: null,
  kind: 'velocidad_distancia',
  granularity: 'week',
  onGranularityChange: () => {},
  seriesSamples: [],
  seriesPoints: [],
  radarTitle: 'Perfil',
};

describe('DashboardMetricsPanel: KPIs y gráficos juntos', () => {
  test('los KPIs se pintan sin esperar la data de gráficos, que muestra su esqueleto', () => {
    const { getByTestId, queryByTestId } = render(<DashboardMetricsPanel {...BASE_PROPS} chartsLoading />);
    expect(getByTestId('palette-kpis')).toBeTruthy();
    expect(getByTestId('panel-charts-loading')).toBeTruthy();
    expect(queryByTestId('palette-charts')).toBeNull();
  });

  test('cuando llega el timeseries reemplaza el esqueleto por los gráficos', () => {
    const { getByTestId, queryByTestId } = render(<DashboardMetricsPanel {...BASE_PROPS} timeseries={{ buckets: [] }} />);
    expect(getByTestId('palette-kpis')).toBeTruthy();
    expect(getByTestId('palette-charts')).toBeTruthy();
    expect(queryByTestId('panel-charts-loading')).toBeNull();
  });

  test('si falla el timeseries muestra el error propio y deja los KPIs', () => {
    const { getByTestId } = render(<DashboardMetricsPanel {...BASE_PROPS} chartsError={new Error('boom')} onRetryCharts={() => {}} />);
    expect(getByTestId('panel-charts-error')).toBeTruthy();
    expect(getByTestId('palette-kpis')).toBeTruthy();
  });
});
