import { cloneElement } from 'react';
import { Text, View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from '../shared/button.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { CalendarMonthYearHeader } from './calendar-month-year-header.jsx';

const VIEWS = [{ id: 'month', label: 'Mes' }, { id: 'week', label: 'Semana' }, { id: 'day', label: 'Día' }];

// Dónde estoy en el tiempo y con qué detalle. En mes, el rótulo son dos
// selectores para saltar a otro mes sin pasar de a uno. Los
// filtros (`FilterPanel`) comparten renglón: con toda la barra en ancho, con la
// vista en el teléfono.
export function CalendarToolbar({ idPrefix, view, onChangeView, label, year, month, onMonthChange, onShift, onToday, filters = null }) {
  const wide = useContentIsWide();
  const views = onChangeView ? <SegmentedControl className={wide ? 'ml-auto' : ''} idPrefix={`${idPrefix}-view`} onChange={onChangeView} options={VIEWS} stretch={!wide} value={view} /> : null;
  const bar = (
    <View className={`gap-3 ${filters ? '' : 'mb-4'} ${wide ? 'flex-row flex-wrap items-center' : ''}`} nativeID={idPrefix} testID={idPrefix}>
      <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-period`} testID={`${idPrefix}-period`}>
        <IconButton icon="chevron-left" idPrefix={`${idPrefix}-prev`} label="Anterior" onPress={() => onShift(-1)} />
        <View className={`items-center px-1 ${wide ? 'min-w-[150px]' : 'flex-1'}`} nativeID={`${idPrefix}-label-wrap`} testID={`${idPrefix}-label-wrap`}>
          {!onChangeView || view === 'month' ? <CalendarMonthYearHeader idPrefix={idPrefix} month={month} onChange={onMonthChange} year={year} /> : <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>{label}</Text>}
        </View>
        <IconButton icon="chevron-right" idPrefix={`${idPrefix}-next`} label="Siguiente" onPress={() => onShift(1)} />
        <Button className="ml-1" idPrefix={`${idPrefix}-today`} label="Hoy" level="outline" onPress={onToday} />
      </View>
      {wide || !filters ? views : null}
    </View>
  );
  if (!filters) return bar;
  if (wide) return cloneElement(filters, { lead: bar });
  return (
    <View className="gap-3" nativeID={`${idPrefix}-root`} testID={`${idPrefix}-root`}>
      {bar}
      {cloneElement(filters, { lead: views })}
    </View>
  );
}
