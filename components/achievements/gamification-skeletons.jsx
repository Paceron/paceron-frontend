import { View } from 'react-native';
import { SkeletonPulse } from '../shared/skeleton.jsx';

function SkeletonLine({ className, idPrefix }) {
  return <View className={className} nativeID={idPrefix} testID={idPrefix} />;
}

export function CompetitionsTabSkeleton() {
  return (
    <SkeletonPulse nativeID="my-competitions-tab-skeleton" testID="my-competitions-tab-skeleton">
      {Array.from({ length: 3 }).map((_, index) => {
        const idPrefix = `my-competitions-tab-skeleton-row-${index}`;
        return (
          <View className="m-2 rounded-xl bg-surface-light-2 p-4 dark:bg-slate-800/60" key={idPrefix} nativeID={idPrefix} testID={idPrefix}>
            <SkeletonLine className="h-4 w-3/4 rounded bg-surface-light-3 dark:bg-slate-600" idPrefix={`${idPrefix}-title`} />
            <View className="mt-3 flex-row gap-3" nativeID={`${idPrefix}-meta`} testID={`${idPrefix}-meta`}>
              <SkeletonLine className="h-3 w-24 rounded bg-surface-light-3 dark:bg-slate-600" idPrefix={`${idPrefix}-team`} />
              <SkeletonLine className="h-3 w-16 rounded bg-surface-light-3 dark:bg-slate-600" idPrefix={`${idPrefix}-status`} />
            </View>
          </View>
        );
      })}
    </SkeletonPulse>
  );
}
