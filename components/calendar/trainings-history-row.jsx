// components/calendar/trainings-history-row.jsx
import { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { formatClock } from '../../utils/time.js';
import { formatMeters } from '../../utils/distance.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ProgressBar } from '../shared/progress-bar.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { displayName } from '../../utils/display-name.js';

function MenuToggle({ group, onOpenMenu, containerRef, idPrefix }) {
  const colors = useThemeColors();
  const ref = useRef(null);

  const handlePress = () => {
    if (!containerRef.current || !ref.current) return;
    containerRef.current.measureInWindow((containerX, containerY) => {
      ref.current?.measureInWindow((x, y, width, height) => {
        onOpenMenu({ x: x - containerX, y: y - containerY, width, height }, group);
      });
    });
  };

  return (
    <IconTooltip idPrefix={`${idPrefix}-tooltip`} label="Más opciones">
      <Pressable
        ref={ref}
        accessibilityLabel="Más opciones"
        className="h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-surface-light-3 dark:hover:bg-slate-800"
        nativeID={idPrefix}
        onPress={handlePress}
        testID={idPrefix}
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="dots-vertical" size={18} />
      </Pressable>
    </IconTooltip>
  );
}

// Columnas en ancho: el encabezado y las filas leen lo mismo, así no se corren.
export const HISTORY_COLUMNS = {
  date: { label: 'Fecha', className: 'w-24' },
  session: { label: 'Sesión', className: 'min-w-0 flex-[1.6]' },
  athlete: { label: 'Corredor', className: 'min-w-0 flex-[1.3]', role: 'trainer' },
  scope: { label: 'Grupo', className: 'min-w-0 flex-1' },
  mode: { label: 'Modalidad', className: 'w-24' },
  duration: { label: 'Duración', className: 'w-20 items-end' },
  distance: { label: 'Distancia', className: 'w-20 items-end' },
  series: { label: 'Series', className: 'w-36 pl-3' },
};

export function historyColumns(role) {
  return Object.entries(HISTORY_COLUMNS).filter(([, c]) => !c.role || c.role === role);
}

function SeriesBar({ group, id }) {
  const done = group.completedCount;
  const pct = group.totalCount ? (done / group.totalCount) * 100 : 0;
  return (
    <View className="w-full flex-row items-center gap-2" nativeID={`${id}-series`} testID={`${id}-series`}>
      <View className="min-w-0 flex-1" nativeID={`${id}-series-bar-wrap`} testID={`${id}-series-bar-wrap`}><ProgressBar nativeID={`${id}-series-bar`} percent={pct} testID={`${id}-series-bar`} tone={pct < 80 ? 'warn' : 'accent'} /></View>
      <Text className="text-[13px] font-semibold text-on-light dark:text-white" nativeID={`${id}-series-label`} testID={`${id}-series-label`}>{done} de {group.totalCount}</Text>
    </View>
  );
}

export function TrainingsHistoryRow({ group, role, first, selectionMode, selected, onToggleSelected, onOpenMenu, onOpenReview, containerRef }) {
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const id = `trainings-history-row-${group.id}`;
  const name = displayName(group.sessionName) || 'Sesión eliminada';
  const mode = group.isPresencial ? 'Presencial' : 'Asíncrona';
  const duration = group.totalDurationMs > 0 ? formatClock(group.totalDurationMs) : '—';
  const distance = group.totalDistanceMeters > 0 ? formatMeters(group.totalDistanceMeters) : '—';
  const scope = role === 'trainer' ? group.groupName : group.teamName;
  const text = (key, value, strong = false) => <Text className={`text-[13px] ${strong ? 'font-bold text-on-light dark:text-white' : 'text-on-light dark:text-slate-200'}`} nativeID={`${id}-${key}`} numberOfLines={1} testID={`${id}-${key}`}>{value}</Text>;
  const cells = {
    date: text('date', formatDisplayDate(group.date)),
    session: text('session', name, true),
    athlete: text('athlete', group.athleteName ?? 'Corredor'),
    scope: text('scope', scope ?? '—'),
    mode: text('mode', mode),
    duration: text('duration', duration),
    distance: text('distance', distance),
    series: <SeriesBar group={group} id={id} />,
  };

  return (
    <View className={`flex-row items-center ${first ? '' : 'border-t border-line-light dark:border-slate-800'} ${selected ? 'bg-primary-tint-subtle dark:bg-primary/10' : ''}`} nativeID={`${id}-wrap`} testID={`${id}-wrap`}>
      <Pressable
        accessibilityLabel={`${name}, ${formatDisplayDate(group.date)}, ${group.completedCount} de ${group.totalCount} series`}
        accessibilityRole={selectionMode ? 'checkbox' : 'button'}
        accessibilityState={selectionMode ? { checked: selected } : undefined}
        className="min-h-[56px] min-w-0 flex-1 flex-row items-center gap-3 py-2.5 pl-4 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3"
        nativeID={id}
        onPress={() => (selectionMode ? onToggleSelected(group.id) : onOpenReview(group))}
        testID={id}
      >
        {selectionMode ? <MaterialCommunityIcons color={selected ? colors.accent : colors.onSurfaceVariant} name={selected ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} /> : null}
        {wide ? historyColumns(role).map(([key, column]) => <View className={column.className} key={key} nativeID={`${id}-cell-${key}`} testID={`${id}-cell-${key}`}>{cells[key]}</View>) : (
          <View className="min-w-0 flex-1 gap-1" nativeID={`${id}-content`} testID={`${id}-content`}>
            <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-top`} numberOfLines={1} testID={`${id}-top`}>{[formatDisplayDate(group.date), mode.toLowerCase(), scope].filter(Boolean).join(', ')}</Text>
            <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${id}-session`} numberOfLines={1} testID={`${id}-session`}>{name}</Text>
            <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-metrics`} numberOfLines={1} testID={`${id}-metrics`}>{[role === 'trainer' ? (group.athleteName ?? 'Corredor') : null, duration === '—' ? null : duration, distance === '—' ? null : distance].filter(Boolean).join(', ') || 'Sin métricas'}</Text>
            <SeriesBar group={group} id={id} />
          </View>
        )}
      </Pressable>
      {selectionMode ? <View className="w-4" nativeID={`${id}-menu-space`} testID={`${id}-menu-space`} /> : <MenuToggle containerRef={containerRef} group={group} idPrefix={`${id}-menu-toggle`} onOpenMenu={onOpenMenu} />}
    </View>
  );
}
