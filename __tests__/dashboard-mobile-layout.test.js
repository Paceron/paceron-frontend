import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

jest.mock('../hooks/use-is-narrow-web.js', () => ({ useIsNarrowWeb: () => true }));
jest.mock('../components/shared/collapsible.jsx', () => ({ Collapsible: ({ children, expanded }) => (expanded ? children : null) }));
jest.mock('../components/shared/button.jsx', () => {
  const ReactModule = require('react');
  const { Pressable: NativePressable, Text: NativeText } = require('react-native');
  return { Button: ({ idPrefix, label, onPress }) => ReactModule.createElement(NativePressable, { onPress, testID: idPrefix }, ReactModule.createElement(NativeText, null, label)) };
});

// eslint-disable-next-line import/first -- Register responsive component mocks before importing the views.
import { DashboardUtilityPanel } from '../components/dashboard/dashboard-utility-panel.jsx';

test('en angosto los filtros abren su hoja y la calidad se abre en el lugar', () => {
  const onOpenFilters = jest.fn();
  const { getByTestId, getByText, queryByTestId } = render(
    <DashboardUtilityPanel
      filterCount={2}
      filtersContent={<Text nativeID="filters-inline" testID="filters-inline">Campos</Text>}
      onOpenFilters={onOpenFilters}
      qualityBadge="3 avisos"
      qualityContent={<Text nativeID="quality-inline" testID="quality-inline">Detalle</Text>}
    />,
  );
  expect(getByText('Filtros: 2')).toBeTruthy();
  expect(getByText('Calidad: 3 avisos')).toBeTruthy();

  fireEvent.press(getByTestId('dashboard-utility-filters'));
  expect(onOpenFilters).toHaveBeenCalledTimes(1);
  expect(queryByTestId('filters-inline')).toBeNull();

  fireEvent.press(getByTestId('dashboard-utility-quality'));
  expect(getByTestId('quality-inline')).toBeTruthy();
  fireEvent.press(getByTestId('dashboard-utility-quality'));
  expect(queryByTestId('quality-inline')).toBeNull();
});
