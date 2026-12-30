import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { exerciseFilterOptions, exerciseFilterValue, parseExerciseFilter, periodIdFor, periodOptions, rangeText } from '../../utils/dashboard-filter-bar.js';
import { DISTANCE_SUGGESTIONS_KM, TIME_SUGGESTIONS_MIN, resolveDashboardRange } from '../../utils/dashboard-range.js';
import { resolveDashboardDateRange } from '../../utils/date-field-format.js';
import { InlinePicker } from '../forms/fields.jsx';
import { NumberFieldWithSuggestions } from '../forms/number-field-with-suggestions.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SearchablePickerField } from '../forms/searchable-picker-field.jsx';
import { Button } from '../shared/button.jsx';
import { Collapsible } from '../shared/collapsible.jsx';
import { DashboardDateField } from './dashboard-date-field.jsx';
import { DashboardFiltersSheet } from './dashboard-filters-sheet.jsx';

const ID = 'dashboard-filters';
const NO_RANGES = { distanceFrom: '', distanceTo: '', timeFrom: '', timeTo: '' };
const RANGE_KEYS = Object.keys(NO_RANGES);
const PICKER = 'border-line-strong-light bg-surface-light hover:bg-surface-light-2 dark:border-slate-700 dark:bg-surface dark:hover:bg-surface-2';
const personName = (athlete) => [athlete.name, athlete.surname].filter(Boolean).join(' ');

function Chip({ id, label, onRemove }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityLabel={`Quitar filtro: ${label}`}
      accessibilityRole="button"
      className="min-h-[32px] flex-row items-center gap-1.5 rounded-lg bg-tonal px-2.5 hover:bg-tonal-hover active:bg-tonal-press dark:bg-tonal-dark dark:hover:bg-tonal-dark-hover dark:active:bg-tonal-dark-press"
      hitSlop={6}
      nativeID={id}
      onPress={onRemove}
      testID={id}
    >
      <Text className="text-[13px] font-semibold text-on-tonal dark:text-on-tonal-dark" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
      <MaterialCommunityIcons color={colors.accent} name="close" size={14} />
    </Pressable>
  );
}

function RangePair({ id, title, unit, suggestions, from, to, errors, onFrom, onTo, stacked }) {
  const field = (side, value, onChange, error) => (
    <View className="min-w-0 flex-1" nativeID={`${id}-${side}-slot`} testID={`${id}-${side}-slot`}>
      <NumberFieldWithSuggestions accessibilityLabel={`${title} ${side === 'from' ? 'desde' : 'hasta'}`} className="mb-0" dense error={error} idPrefix={`${id}-${side}`} label={side === 'from' ? 'Desde' : 'Hasta'} labelClassName="mb-1 text-[11px] text-muted-light dark:text-slate-400" onChange={onChange} suggestions={suggestions} unit={unit} value={value} />
    </View>
  );
  return (
    <View className={stacked ? '' : 'min-w-0 flex-1'} nativeID={id} testID={id}>
      <Text className="mb-1.5 text-sm font-semibold text-on-light dark:text-slate-200" nativeID={`${id}-title`} testID={`${id}-title`}>{title}</Text>
      <View className="flex-row gap-3" nativeID={`${id}-fields`} testID={`${id}-fields`}>
        {field('from', from, onFrom, errors.from)}
        {field('to', to, onTo, errors.to)}
      </View>
    </View>
  );
}

// Los filtros de Rendimiento. Elegir de una lista se aplica en el momento; lo
// que se escribe (fechas a mano, distancia y tiempo) espera al botón, porque un
// pedido por tecla sería ruido. `applied` es lo que se está viendo y `onApply`
// recibe solo lo que cambia.
export function FilterToolbar({ applied, dateRange, groups = [], athletes = [], exercises = [], showAthlete, isNarrow, onApply, onClear }) {
  const [panel, setPanelState] = useState(null);
  // Qué había abierto: al cerrarse, el contenido no puede cambiar a mitad de la animación.
  const [lastPanel, setLastPanel] = useState('ranges');
  const setPanel = (next) => {
    setPanelState(next);
    if (next) setLastPanel(next);
  };
  const [sheetOpen, setSheetOpen] = useState(false);
  const [ranges, setRanges] = useState(NO_RANGES);
  const [dates, setDates] = useState({ from: '', to: '' });

  // Los borradores siguen a lo aplicado: "Limpiar" o quitar una etiqueta también
  // tiene que vaciar lo escrito.
  const { distanceFrom, distanceTo, timeFrom, timeTo, from, to } = applied;
  useEffect(() => setRanges({ distanceFrom, distanceTo, timeFrom, timeTo }), [distanceFrom, distanceTo, timeFrom, timeTo]);
  useEffect(() => setDates({ from, to }), [from, to]);

  const periods = useMemo(() => periodOptions(dateRange), [dateRange]);
  const periodId = panel === 'dates' ? 'custom' : periodIdFor(applied, periods);
  const exerciseOptions = useMemo(() => exerciseFilterOptions(exercises), [exercises]);
  const metaById = useMemo(() => new Map(exerciseOptions.map((option) => [option.id, option.meta])), [exerciseOptions]);
  const groupOptions = groups.map((group) => ({ id: String(group.id), name: group.name }));
  const athleteOptions = athletes.map((athlete) => ({ id: String(athlete.id), name: personName(athlete) }));

  const rangeErrors = resolveDashboardRange(ranges).errors;
  const rangesValid = !Object.values(rangeErrors).some(Boolean);
  const dateCheck = resolveDashboardDateRange({ ...dates, requireTo: true });

  const applyRanges = () => {
    if (!rangesValid) return false;
    if (RANGE_KEYS.some((key) => String(ranges[key] ?? '') !== String(applied[key] ?? ''))) onApply(ranges);
    return true;
  };
  const choosePeriod = (id) => {
    if (id === 'custom') {
      setPanel('dates');
      return;
    }
    const option = periods.find((item) => item.id === id);
    setPanel(null);
    if (option) onApply({ from: option.from, to: option.to });
  };

  const distanceText = rangeText(distanceFrom, distanceTo, 'km');
  const timeText = rangeText(timeFrom, timeTo, 'min');
  const customDates = periodId === 'custom' && panel !== 'dates' ? `${from} al ${to}` : '';
  const chips = [
    customDates && { id: 'dates', label: customDates, clear: periods[0] && { from: periods[0].from, to: periods[0].to } },
    distanceText && { id: 'distance', label: `Distancia: ${distanceText}`, clear: { distanceFrom: '', distanceTo: '' } },
    timeText && { id: 'time', label: `Tiempo: ${timeText}`, clear: { timeFrom: '', timeTo: '' } },
    // En angosto los selectores están en la hoja: lo elegido se ve acá.
    isNarrow && applied.groupId && { id: 'group', label: groupOptions.find((g) => g.id === String(applied.groupId))?.name ?? 'Grupo', clear: { groupId: '' } },
    isNarrow && applied.athleteUserId && { id: 'athlete', label: athleteOptions.find((a) => a.id === String(applied.athleteUserId))?.name ?? 'Corredor', clear: { athleteUserId: '' } },
    isNarrow && exerciseFilterValue(applied) && { id: 'exercise', label: exerciseOptions.find((e) => e.id === exerciseFilterValue(applied))?.name ?? 'Ejercicio', clear: { exerciseId: '', kind: '' } },
  ].filter(Boolean);
  const active = Boolean(chips.length || applied.groupId || applied.athleteUserId || exerciseFilterValue(applied) || (periodId !== 'all' && periodId !== 'custom'));
  const rangeCount = [distanceText, timeText].filter(Boolean).length;
  const sheetCount = rangeCount + [applied.groupId, applied.athleteUserId, exerciseFilterValue(applied)].filter(Boolean).length;

  const rangeFields = (
    <View className={isNarrow ? 'gap-3' : 'flex-row gap-6'} nativeID={`${ID}-ranges`} testID={`${ID}-ranges`}>
      <RangePair stacked={isNarrow} errors={{ from: rangeErrors.distanceFrom, to: rangeErrors.distanceTo }} from={ranges.distanceFrom} id={`${ID}-distance`} onFrom={(v) => setRanges((r) => ({ ...r, distanceFrom: v }))} onTo={(v) => setRanges((r) => ({ ...r, distanceTo: v }))} suggestions={DISTANCE_SUGGESTIONS_KM} title="Distancia de la serie" to={ranges.distanceTo} unit="km" />
      <RangePair stacked={isNarrow} errors={{ from: rangeErrors.timeFrom, to: rangeErrors.timeTo }} from={ranges.timeFrom} id={`${ID}-time`} onFrom={(v) => setRanges((r) => ({ ...r, timeFrom: v }))} onTo={(v) => setRanges((r) => ({ ...r, timeTo: v }))} suggestions={TIME_SUGGESTIONS_MIN} title="Tiempo de la serie" to={ranges.timeTo} unit="min" />
    </View>
  );
  const dateFields = (
    <View className={isNarrow ? 'gap-2' : 'flex-row items-end gap-3'} nativeID={`${ID}-dates`} testID={`${ID}-dates`}>
      <View className={isNarrow ? '' : 'w-48'} nativeID={`${ID}-dates-from`} testID={`${ID}-dates-from`}><DashboardDateField className="" dense disableFutureLimit error={dateCheck.errors.from} idPrefix={`${ID}-date-from`} label="Desde" onChange={(v) => setDates((d) => ({ ...d, from: v }))} value={dates.from} /></View>
      <View className={isNarrow ? '' : 'w-48'} nativeID={`${ID}-dates-to`} testID={`${ID}-dates-to`}><DashboardDateField className="" dense disableFutureLimit error={dateCheck.errors.to} idPrefix={`${ID}-date-to`} label="Hasta" onChange={(v) => setDates((d) => ({ ...d, to: v }))} value={dates.to} /></View>
      <Button className={isNarrow ? 'self-start' : 'mb-5'} disabled={!dateCheck.valid} idPrefix={`${ID}-dates-apply`} label="Aplicar fechas" level="tonal" onPress={() => { onApply(dates); setPanel(null); }} />
    </View>
  );
  const period = (
    <InlinePicker onChange={choosePeriod} options={[...periods, { id: 'custom', name: 'Elegir fechas…' }]} scope={`${ID}-period`} showPlaceholderOption={false} textClassName="text-sm font-semibold" tooltipLabel="Período" triggerClassName={PICKER} value={periodId} valueClassName="text-on-light dark:text-white" widthClass="w-full" />
  );

  return (
    <View className="mb-5 gap-2.5" nativeID={ID} testID={ID}>
      {isNarrow ? (
        <View className="flex-row gap-2" nativeID={`${ID}-bar`} testID={`${ID}-bar`}>
          <View className="min-w-0 flex-1" nativeID={`${ID}-period-slot`} testID={`${ID}-period-slot`}>{period}</View>
          <Button icon="tune-variant" idPrefix={`${ID}-open`} label={sheetCount ? `Filtros: ${sheetCount}` : 'Filtros'} level="outline" onPress={() => setSheetOpen(true)} size="lg" />
        </View>
      ) : (
        <View className="flex-row items-center gap-2" nativeID={`${ID}-bar`} testID={`${ID}-bar`}>
          <View className="min-w-0 flex-1" nativeID={`${ID}-period-slot`} testID={`${ID}-period-slot`}>{period}</View>
          {groupOptions.length > 1 ? (
            <View className="min-w-0 flex-1" nativeID={`${ID}-group-slot`} testID={`${ID}-group-slot`}>
              <InlinePicker onChange={(value) => onApply({ groupId: value ?? '' })} options={groupOptions} placeholder="Todos los grupos" scope={`${ID}-group`} textClassName="text-sm font-semibold" tooltipLabel="Grupo" triggerClassName={PICKER} value={String(applied.groupId ?? '')} valueClassName="text-on-light dark:text-white" widthClass="w-full" />
            </View>
          ) : null}
          {showAthlete ? (
            <View className="min-w-0 flex-1" nativeID={`${ID}-athlete-slot`} testID={`${ID}-athlete-slot`}>
              <InlinePicker onChange={(value) => onApply({ athleteUserId: value ?? '' })} options={athleteOptions} placeholder="Todos los corredores" scope={`${ID}-athlete`} textClassName="text-sm font-semibold" tooltipLabel="Corredor" triggerClassName={PICKER} value={String(applied.athleteUserId ?? '')} valueClassName="text-on-light dark:text-white" widthClass="w-full" />
            </View>
          ) : null}
          <View className="min-w-0 flex-[1.3]" nativeID={`${ID}-exercise-slot`} testID={`${ID}-exercise-slot`}>
            <SearchablePickerField className="mb-0" emptyOptionLabel="Todos los ejercicios" hideLabel idPrefix={`${ID}-exercise`} label="Ejercicio" onChange={(value) => onApply(parseExerciseFilter(value))} options={exerciseOptions} placeholder="Todos los ejercicios" renderOptionMeta={(option) => metaById.get(option.id)} value={exerciseFilterValue(applied)} />
          </View>
          <Button accessibilityState={{ expanded: panel === 'ranges' }} icon="tune-variant" idPrefix={`${ID}-more`} label={rangeCount ? `Más: ${rangeCount}` : 'Más'} level="outline" onPress={() => setPanel(panel === 'ranges' ? null : 'ranges')} size="lg" />
        </View>
      )}

      {panel !== null || !isNarrow ? (
        <Collapsible expanded={panel !== null} idPrefix={`${ID}-panel`}>
          <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-panel-card`} testID={`${ID}-panel-card`}>
            {lastPanel === 'ranges' && !isNarrow ? (
              <>
                {rangeFields}
                <View className="mt-3 flex-row justify-end gap-2" nativeID={`${ID}-ranges-actions`} testID={`${ID}-ranges-actions`}>
                  <Button idPrefix={`${ID}-ranges-cancel`} label="Cancelar" onPress={() => { setRanges({ distanceFrom, distanceTo, timeFrom, timeTo }); setPanel(null); }} />
                  <Button disabled={!rangesValid} idPrefix={`${ID}-apply`} label="Aplicar" level="tonal" onPress={() => { if (applyRanges()) setPanel(null); }} />
                </View>
              </>
            ) : dateFields}
          </View>
        </Collapsible>
      ) : null}

      {active ? (
        <View className="flex-row flex-wrap items-center gap-2" nativeID={`${ID}-active`} testID={`${ID}-active`}>
          {chips.map((chip) => <Chip id={`${ID}-chip-${chip.id}`} key={chip.id} label={chip.label} onRemove={() => onApply(chip.clear)} />)}
          <Button icon="broom" idPrefix={`${ID}-clear`} label="Limpiar filtros" onPress={() => { setPanel(null); onClear(); }} size="sm" />
        </View>
      ) : null}

      <DashboardFiltersSheet
        footer={(
          <View className="flex-row gap-2" nativeID={`${ID}-sheet-actions`} testID={`${ID}-sheet-actions`}>
            {sheetCount ? <Button className="flex-1" idPrefix={`${ID}-sheet-clear`} label="Limpiar" onPress={() => { onClear(); setSheetOpen(false); }} size="lg" /> : null}
            <Button className="flex-1" disabled={!rangesValid} idPrefix={`${ID}-sheet-apply`} label="Ver resultados" level="primary" onPress={() => { if (applyRanges()) setSheetOpen(false); }} size="lg" />
          </View>
        )}
        onClose={() => setSheetOpen(false)}
        visible={sheetOpen}
      >
        {groupOptions.length > 1 ? <ResponsiveSelectField hideErrorRow idPrefix={`${ID}-sheet-group`} label="Grupo" onChange={(value) => onApply({ groupId: value ?? '' })} options={groupOptions} placeholder="Todos los grupos" showChevron value={String(applied.groupId ?? '')} /> : null}
        {showAthlete ? <ResponsiveSelectField hideErrorRow idPrefix={`${ID}-sheet-athlete`} label="Corredor" onChange={(value) => onApply({ athleteUserId: value ?? '' })} options={athleteOptions} placeholder="Todos los corredores" showChevron value={String(applied.athleteUserId ?? '')} /> : null}
        <SearchablePickerField emptyOptionLabel="Todos los ejercicios" idPrefix={`${ID}-sheet-exercise`} label="Ejercicio" onChange={(value) => onApply(parseExerciseFilter(value))} options={exerciseOptions} placeholder="Todos los ejercicios" renderOptionMeta={(option) => metaById.get(option.id)} value={exerciseFilterValue(applied)} />
        {rangeFields}
      </DashboardFiltersSheet>
    </View>
  );
}
