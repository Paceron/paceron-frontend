import { useMemo } from 'react';
import { View } from 'react-native';
import { MONTH_NAMES } from '../../config/calendar-names.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';

const YEARS_BACK = 2;
const YEARS_FORWARD = 3;

// Salto directo de mes y año, además de las flechas de a uno.
export function CalendarMonthYearHeader({ year, month, onChange, idPrefix }) {
  const monthOptions = useMemo(
    () => MONTH_NAMES.map((name, i) => ({ id: String(i + 1), name })),
    [],
  );
  const yearOptions = useMemo(() => {
    const nowYear = new Date().getFullYear();
    const years = [];
    for (let y = nowYear - YEARS_BACK; y <= nowYear + YEARS_FORWARD; y++) years.push({ id: String(y), name: String(y) });
    if (!years.some((y) => y.id === String(year))) years.unshift({ id: String(year), name: String(year) });
    return years;
  }, [year]);

  return (
    <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-month-year-header`} testID={`${idPrefix}-month-year-header`}>
      <ResponsiveSelectField
        className="mb-0"
        hideErrorRow
        hideLabel
        label="Mes"
        onChange={(v) => onChange(year, Number(v))}
        options={monthOptions}
        plain
        required
        value={String(month)}
      />
      <ResponsiveSelectField
        className="mb-0"
        hideErrorRow
        hideLabel
        label="Año"
        onChange={(v) => onChange(Number(v), month)}
        options={yearOptions}
        plain
        required
        value={String(year)}
      />
    </View>
  );
}
