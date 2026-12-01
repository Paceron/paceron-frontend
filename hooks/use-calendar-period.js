import { useCallback, useMemo, useState } from 'react';
import { addDays, dayRange, weekRange } from '../utils/calendar-view-range.js';
import { monthRange, pad2 } from '../utils/calendar-month-range.js';
import { computeTodayIso } from '../utils/calendar-today.js';

export const CALENDAR_VIEWS = ['month', 'week', 'day'];

export function useCalendarPeriod(initialDate = computeTodayIso()) {
  const [view, setView] = useState('month');
  const [anchorDate, setAnchorDate] = useState(initialDate);
  const visibleYear = Number(anchorDate.slice(0, 4));
  const visibleMonth = Number(anchorDate.slice(5, 7));
  const currentMonthISO = `${visibleYear}-${pad2(visibleMonth)}-01`;

  const range = useMemo(() => {
    if (view === 'week') return weekRange(anchorDate);
    if (view === 'day') return dayRange(anchorDate);
    return monthRange(visibleYear, visibleMonth);
  }, [anchorDate, view, visibleMonth, visibleYear]);

  const changeView = useCallback((next) => {
    if (next === view) return;
    setView(next);
    setAnchorDate((current) => {
      if (next === 'month') return `${current.slice(0, 7)}-01`;
      if (view === 'month') {
        const today = computeTodayIso();
        return current.slice(0, 7) === today.slice(0, 7) ? today : `${current.slice(0, 7)}-01`;
      }
      return current;
    });
  }, [view]);

  const goToMonth = useCallback((year, month) => {
    setAnchorDate(`${year}-${pad2(month)}-01`);
  }, []);

  const shiftPeriod = useCallback((amount) => {
    setAnchorDate((current) => addDays(current, view === 'week' ? amount * 7 : amount));
  }, [view]);

  const goToToday = useCallback(() => {
    setAnchorDate(computeTodayIso());
  }, []);

  return {
    view,
    setView,
    changeView,
    anchorDate,
    setAnchorDate,
    visibleYear,
    visibleMonth,
    currentMonthISO,
    from: range.from,
    to: range.to,
    goToMonth,
    shiftPeriod,
    goToToday,
  };
}
