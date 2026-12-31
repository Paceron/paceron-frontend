import { memo, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { assignmentStart, assignmentTimeRange, assignmentTitle, collisionText, monthGrid, sortAssignments } from '../../utils/calendar-board.js';
import { weekDays } from '../../utils/calendar-view-range.js';
import { formatWeekdayLabel } from '../../utils/format-date-display.js';
import { GROUP_COLORS, groupColorIndex } from '../../utils/group-color.js';
import { GroupLabel } from '../shared/group-label.jsx';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const NONE = [];

// El mismo código en mes, semana y día: el color es el del grupo; lleno es
// presencial y borde punteado, asíncrona. Cancelada va en gris y tachada.
export function assignmentSurface(assignment, colorIndex, dark) {
  const color = GROUP_COLORS[colorIndex] ?? GROUP_COLORS[0];
  const cancelled = assignment.kind === 'cancelled';
  const filled = assignment.isPresencial && !cancelled;
  return {
    cancelled,
    className: cancelled ? 'bg-surface-light-3 dark:bg-surface-3' : '',
    box: {
      borderWidth: 1,
      borderStyle: filled || cancelled ? 'solid' : 'dashed',
      borderColor: filled || cancelled ? 'transparent' : (dark ? color.dark : color.light),
      ...(filled ? { backgroundColor: dark ? color.tintDark : color.tintLight } : null),
    },
    text: cancelled ? { textDecorationLine: 'line-through' } : { color: dark ? color.textDark : color.textLight },
  };
}

export function AssignmentChip({ assignment, colorIndex, idPrefix, detailed = false, showGroup = false }) {
  const dark = useThemeMode().colorScheme === 'dark';
  const { cancelled, className, box, text } = assignmentSurface(assignment, colorIndex, dark);
  const time = detailed ? assignmentTimeRange(assignment) : assignmentStart(assignment);
  return (
    <View
      className={className}
      nativeID={idPrefix}
      style={{ ...box, borderRadius: 7, paddingHorizontal: detailed ? 8 : 5, paddingVertical: detailed ? 6 : 2 }}
      testID={idPrefix}
    >
      {time ? <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-time`} numberOfLines={1} style={text} testID={`${idPrefix}-time`}>{time}</Text> : null}
      <Text className="text-[11px] font-bold leading-[14px] text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-title`} numberOfLines={2} style={text} testID={`${idPrefix}-title`}>{assignmentTitle(assignment)}</Text>
      {cancelled ? <Text className="text-[11px] font-semibold text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-cancelled`} testID={`${idPrefix}-cancelled`}>Cancelada</Text> : null}
      {showGroup && !cancelled ? <Text className="text-[11px]" nativeID={`${idPrefix}-group`} numberOfLines={1} style={text} testID={`${idPrefix}-group`}>{assignment.groupName}</Text> : null}
    </View>
  );
}

function dayLabel(date, assignments) {
  const n = assignments.length;
  return `${formatWeekdayLabel(date)} ${Number(date.slice(8, 10))}, ${n === 0 ? 'sin sesiones' : `${n} ${n === 1 ? 'sesión' : 'sesiones'}`}`;
}

function DayNumber({ day, isToday, muted, id }) {
  return (
    <View className={`h-7 min-w-[28px] items-center justify-center rounded-full px-1 ${isToday ? 'bg-hero dark:bg-primary' : 'bg-transparent'}`} nativeID={`${id}-number`} testID={`${id}-number`}>
      <Text className={`text-[13px] font-bold ${isToday ? 'text-on-hero dark:text-on-primary' : muted ? 'text-faint-light dark:text-slate-600' : 'text-on-light dark:text-slate-100'}`} nativeID={`${id}-number-label`} testID={`${id}-number-label`}>{day}</Text>
    </View>
  );
}

const MonthCell = memo(function MonthCell({ day, assignments, groups, isToday, wide, selected, dimmed, pending, onPress, first }) {
  const colors = useThemeColors();
  const dark = useThemeMode().colorScheme === 'dark';
  const ref = useRef(null);
  const id = `calendar-day-${day.date}`;
  const list = sortAssignments(assignments);
  const visible = list.slice(0, list.length > 3 ? 2 : 3);
  const conflict = list.some((a) => a.presencialCollision);
  return (
    <Pressable
      accessibilityLabel={`${dayLabel(day.date, list)}${conflict ? ', con horarios superpuestos' : ''}`}
      accessibilityRole="button"
      accessibilityState={{ disabled: !day.inMonth, selected }}
      className={`min-w-0 flex-1 border-line-light hover:bg-surface-light-2 active:bg-surface-light-3 dark:border-slate-800 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${wide ? 'min-h-[104px] p-1.5' : 'min-h-[58px] items-center py-1'} ${first ? '' : 'border-l'} ${selected ? 'bg-primary-tint-subtle dark:bg-primary/10' : 'bg-transparent'}`}
      disabled={!day.inMonth || pending}
      nativeID={id}
      onPress={() => onPress(day.date, ref.current)}
      ref={ref}
      style={{ opacity: dimmed ? 0.45 : 1 }}
      testID={id}
    >
      <View className={`flex-row items-center ${wide ? 'mb-1 justify-between' : ''}`} nativeID={`${id}-header`} testID={`${id}-header`}>
        <DayNumber day={day.day} id={id} isToday={isToday} muted={!day.inMonth} />
        {wide && conflict ? <MaterialCommunityIcons color={colors.warn} name="alert-outline" size={16} /> : null}
      </View>
      {pending ? <ActivityIndicator color={colors.accent} nativeID={`${id}-pending`} size="small" testID={`${id}-pending`} /> : wide ? (
        <View className="gap-1" nativeID={`${id}-list`} testID={`${id}-list`}>
          {visible.map((a) => <AssignmentChip assignment={a} colorIndex={groupColorIndex(a.groupId, groups)} idPrefix={`${id}-${a.id}`} key={a.id} />)}
          {list.length > visible.length ? <Text className="text-[11px] font-bold text-accent-deep dark:text-primary" nativeID={`${id}-more`} testID={`${id}-more`}>+{list.length - visible.length} más</Text> : null}
        </View>
      ) : (
        // En el teléfono no entra el nombre: una marca por actividad, y abajo se
        // lista el día elegido.
        <View className="mt-0.5 h-3 flex-row items-center justify-center gap-0.5" nativeID={`${id}-marks`} testID={`${id}-marks`}>
          {list.slice(0, 3).map((a) => {
            const color = GROUP_COLORS[groupColorIndex(a.groupId, groups)] ?? GROUP_COLORS[0];
            const tone = a.kind === 'cancelled' ? '#94a3b8' : (dark ? color.dark : color.light);
            return <View key={a.id} nativeID={`${id}-mark-${a.id}`} style={{ backgroundColor: a.isPresencial ? tone : 'transparent', borderColor: tone, borderRadius: 4, borderWidth: 1.5, height: 8, width: 8 }} testID={`${id}-mark-${a.id}`} />;
          })}
          {list.length > 3 ? <Text className="text-[11px] font-bold leading-3 text-on-light dark:text-slate-200" nativeID={`${id}-more`} testID={`${id}-more`}>+{list.length - 3}</Text> : null}
        </View>
      )}
    </Pressable>
  );
});

function Legend({ groups }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line-light px-3 py-2.5 dark:border-slate-800" nativeID="calendar-legend" testID="calendar-legend">
      {groups.length > 1 ? groups.map((g) => <GroupLabel colorIndex={groupColorIndex(g.id, groups)} idPrefix={`calendar-legend-group-${g.id}`} key={g.id} name={g.name} textClassName="text-xs text-muted-light dark:text-slate-400" />) : null}
      {[['presencial', 'Presencial', 'solid'], ['async', 'Asíncrona', 'dashed']].map(([key, label, border]) => (
        <View className="flex-row items-center gap-1.5" key={key} nativeID={`calendar-legend-${key}`} testID={`calendar-legend-${key}`}>
          <View nativeID={`calendar-legend-${key}-swatch`} style={{ backgroundColor: key === 'presencial' ? colors.onSurfaceVariant : 'transparent', borderColor: colors.onSurfaceVariant, borderRadius: 4, borderStyle: border, borderWidth: 1, height: 11, width: 16 }} testID={`calendar-legend-${key}-swatch`} />
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`calendar-legend-${key}-label`} testID={`calendar-legend-${key}-label`}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

// `cellState(date)` deja que cada pantalla marque días elegidos, atenuados,
// cerrados o con un cambio en curso; `onDayPress(date, node)` recibe el nodo
// para anclar un menú.
export function MonthBoard({ year, month, daysByDate, groups, todayIso, selectedDate, onDayPress, cellState, loading, showGroups = true }) {
  const wide = useContentIsWide();
  const colors = useThemeColors();
  const weeks = useMemo(() => monthGrid(year, month), [year, month]);
  return (
    <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID="month-board" testID="month-board">
      <View className="flex-row" nativeID="month-board-weekdays" testID="month-board-weekdays">
        {WEEKDAYS.map((name) => <Text className={`flex-1 py-2.5 text-xs font-semibold text-muted-light dark:text-slate-400 ${wide ? 'pl-2.5' : 'text-center'}`} key={name} nativeID={`month-board-weekday-${name}`} testID={`month-board-weekday-${name}`}>{name}</Text>)}
      </View>
      {weeks.map((week) => (
        <View className="flex-row border-t border-line-light dark:border-slate-800" key={week[0].date} nativeID={`month-board-week-${week[0].date}`} testID={`month-board-week-${week[0].date}`}>
          {week.map((day, i) => <MonthCell assignments={day.inMonth ? (daysByDate[day.date] ?? NONE) : NONE} day={day} first={i === 0} groups={groups} isToday={day.date === todayIso} key={day.date} onPress={onDayPress} selected={day.date === selectedDate} wide={wide} {...cellState?.(day.date)} />)}
        </View>
      ))}
      <Legend groups={showGroups ? groups : []} />
      {loading ? <View className="absolute inset-0 items-center justify-center bg-surface-light/60 dark:bg-surface/60" nativeID="month-board-loading" testID="month-board-loading"><ActivityIndicator color={colors.accent} size="large" /></View> : null}
    </View>
  );
}

export function WeekBoard({ weekStart, daysByDate, groups, todayIso, onDayPress, onSelect, loading }) {
  const wide = useContentIsWide();
  const colors = useThemeColors();
  const days = weekDays(weekStart, daysByDate);
  return (
    <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID="week-board" testID="week-board">
      <View className={wide ? 'min-h-[300px] flex-row' : ''} nativeID="week-board-days" testID="week-board-days">
        {days.map((day, i) => {
          const id = `week-board-day-${day.date}`;
          const isToday = day.date === todayIso;
          const list = sortAssignments(day.assignments);
          return (
            <View className={`${wide ? 'min-w-0 flex-1 p-1.5' : 'flex-row gap-3 px-3 py-2'} border-line-light dark:border-slate-800 ${i === 0 ? '' : wide ? 'border-l' : 'border-t'} ${isToday ? 'bg-primary-tint-subtle dark:bg-primary/10' : ''}`} key={day.date} nativeID={id} testID={id}>
              <Pressable accessibilityHint="Abre el día" accessibilityLabel={dayLabel(day.date, list)} accessibilityRole="button" className={`min-h-[40px] items-center gap-1.5 hover:opacity-80 active:opacity-70 ${wide ? 'mb-1 flex-row' : 'w-14 flex-row self-start'}`} nativeID={`${id}-header`} onPress={() => onDayPress(day.date)} testID={`${id}-header`}>
                <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-weekday`} testID={`${id}-weekday`}>{WEEKDAYS[i]}</Text>
                <DayNumber day={Number(day.date.slice(8, 10))} id={id} isToday={isToday} />
              </Pressable>
              <View className={`gap-1.5 ${wide ? '' : 'min-w-0 flex-1 justify-center'}`} nativeID={`${id}-list`} testID={`${id}-list`}>
                {list.length === 0 ? <Text className="px-1 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-empty`} testID={`${id}-empty`}>Sin sesiones</Text> : null}
                {list.map((a) => (
                  <Pressable accessibilityLabel={`${assignmentTitle(a)}, ${assignmentTimeRange(a)}${collisionText(a) ? `. ${collisionText(a)}` : ''}`} accessibilityRole="button" className="hover:opacity-80 active:opacity-70" key={a.id} nativeID={`${id}-${a.id}-button`} onPress={() => onSelect(a)} testID={`${id}-${a.id}-button`}>
                    <AssignmentChip assignment={a} colorIndex={groupColorIndex(a.groupId, groups)} detailed idPrefix={`${id}-${a.id}`} showGroup />
                    {a.presencialCollision ? <View className="mt-0.5 flex-row items-center gap-1" nativeID={`${id}-${a.id}-conflict`} testID={`${id}-${a.id}-conflict`}><MaterialCommunityIcons color={colors.warn} name="alert-outline" size={13} /><Text className="shrink text-[11px] font-semibold text-amber-800 dark:text-amber-400" nativeID={`${id}-${a.id}-conflict-label`} testID={`${id}-${a.id}-conflict-label`}>Se superpone</Text></View> : null}
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}
      </View>
      <Legend groups={groups} />
      {loading ? <View className="absolute inset-0 items-center justify-center bg-surface-light/60 dark:bg-surface/60" nativeID="week-board-loading" testID="week-board-loading"><ActivityIndicator color={colors.accent} size="large" /></View> : null}
    </View>
  );
}
