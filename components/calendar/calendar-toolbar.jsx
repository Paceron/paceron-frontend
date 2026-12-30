import { Text, View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from '../shared/button.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { CalendarMonthYearHeader } from './calendar-month-year-header.jsx';

const VIEWS = [{ id: 'month', label: 'Mes' }, { id: 'week', label: 'Semana' }, { id: 'day', label: 'Día' }];

// Dónde estoy en el tiempo y con qué detalle. En mes, el rótulo son dos
// selectores para saltar a otro mes sin pasar de a uno.
export function CalendarToolbar({ idPrefix, view, onChangeView, label, year, month, onMonthChange, onShift, onToday, children = null }) {
  const wide = useContentIsWide();
  return (
    <View className={`mb-4 gap-3 ${wide ? 'flex-row flex-wrap items-center' : ''}`} nativeID={idPrefix} testID={idPrefix}>
      <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-period`} testID={`${idPrefix}-period`}>
        <IconButton icon="chevron-left" idPrefix={`${idPrefix}-prev`} label="Anterior" onPress={() => onShift(-1)} />
        <View className={`items-center px-1 ${wide ? 'min-w-[150px]' : 'flex-1'}`} nativeID={`${idPrefix}-label-wrap`} testID={`${idPrefix}-label-wrap`}>
          {!onChangeView || view === 'month' ? <CalendarMonthYearHeader idPrefix={idPrefix} month={month} onChange={onMonthChange} year={year} /> : <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>{label}</Text>}
        </View>
        <IconButton icon="chevron-right" idPrefix={`${idPrefix}-next`} label="Siguiente" onPress={() => onShift(1)} />
        <Button className="ml-1" idPrefix={`${idPrefix}-today`} label="Hoy" level="outline" onPress={onToday} />
      </View>
      {onChangeView ? <SegmentedControl className={wide ? 'ml-auto' : ''} idPrefix={`${idPrefix}-view`} onChange={onChangeView} options={VIEWS} stretch={!wide} value={view} /> : null}
      {children}
    </View>
  );
}
