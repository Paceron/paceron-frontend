import { View } from 'react-native';
import { DayGrid } from './day-grid.jsx';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';

export function AggregatedDayView({ assignments, groups, loading, onSelectAssignment }) {
  if (loading && assignments.length === 0) {
    return (
      <View className="rounded-2xl border border-line-light bg-surface-light p-3 dark:border-slate-700 dark:bg-surface" nativeID="aggregated-day-view-loading" testID="aggregated-day-view-loading">
        <SkeletonPulse className="gap-2" nativeID="aggregated-day-view-loading-pulse" testID="aggregated-day-view-loading-pulse">
          {[0, 1, 2, 3].map((index) => (
            <SkeletonBlock
              height={index === 0 ? 36 : 54}
              key={index}
              nativeID={`aggregated-day-view-loading-${index}`}
              testID={`aggregated-day-view-loading-${index}`}
              width="100%"
            />
          ))}
        </SkeletonPulse>
      </View>
    );
  }

  return (
    <View className="rounded-2xl border border-line-light bg-surface-light p-2 dark:border-slate-700 dark:bg-surface" nativeID="aggregated-day-view" testID="aggregated-day-view">
      <DayGrid aggregated assignments={assignments} groups={groups} onSelectAssignment={onSelectAssignment} />
    </View>
  );
}
