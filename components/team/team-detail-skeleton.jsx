import { ScrollView, View } from 'react-native';
import { ScreenCard } from '../shared/screen-card.jsx';
import { SkeletonBlock, SkeletonCircle, SkeletonPulse } from '../shared/skeleton.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';

export function TeamDetailSkeleton({ idPrefix = 'team-detail-skeleton', onBack }) {
  const wide = useContentIsWide();
  return (
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID={`${idPrefix}-scroll`}
      showsVerticalScrollIndicator={false}
      testID={`${idPrefix}-scroll`}
    >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID={`${idPrefix}-container`} testID={`${idPrefix}-container`}>
        {wide ? <ScreenBackButton className="mb-1.5" idPrefix={`${idPrefix}-back`} onPress={onBack} /> : null}

        <SkeletonPulse nativeID={`${idPrefix}-pulse`} testID={`${idPrefix}-pulse`}>
          <View className={`mb-5 flex-row ${wide ? 'items-start gap-4' : 'items-center gap-2.5'}`} nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
            {wide ? null : <ScreenBackButton iconOnly idPrefix={`${idPrefix}-back`} onPress={onBack} />}
            <SkeletonCircle nativeID={`${idPrefix}-avatar`} size={56} testID={`${idPrefix}-avatar`} />
            <View className="flex-1 gap-2" nativeID={`${idPrefix}-header-info`} testID={`${idPrefix}-header-info`}>
              <SkeletonBlock height={24} nativeID={`${idPrefix}-name`} testID={`${idPrefix}-name`} width="62%" />
              <SkeletonBlock height={16} nativeID={`${idPrefix}-location`} testID={`${idPrefix}-location`} width="42%" />
            </View>
            <SkeletonCircle nativeID={`${idPrefix}-action-1`} size={44} testID={`${idPrefix}-action-1`} />
            <SkeletonCircle nativeID={`${idPrefix}-action-2`} size={44} testID={`${idPrefix}-action-2`} />
          </View>

          <SkeletonBlock height={44} nativeID={`${idPrefix}-tabs`} testID={`${idPrefix}-tabs`} width="100%" />

          <View className="mt-5 gap-2" nativeID={`${idPrefix}-rows`} testID={`${idPrefix}-rows`}>
            {[0, 1, 2].map((i) => (
              <View className="flex-row items-center gap-3 px-4 py-3" key={i} nativeID={`${idPrefix}-row-${i}`} testID={`${idPrefix}-row-${i}`}>
                <SkeletonCircle nativeID={`${idPrefix}-row-${i}-avatar`} size={36} testID={`${idPrefix}-row-${i}-avatar`} />
                <View className="flex-1 gap-2" nativeID={`${idPrefix}-row-${i}-text`} testID={`${idPrefix}-row-${i}-text`}>
                  <SkeletonBlock height={14} nativeID={`${idPrefix}-row-${i}-name`} testID={`${idPrefix}-row-${i}-name`} width="52%" />
                  <SkeletonBlock height={12} nativeID={`${idPrefix}-row-${i}-meta`} testID={`${idPrefix}-row-${i}-meta`} width="34%" />
                </View>
              </View>
            ))}
          </View>
        </SkeletonPulse>
      </ScreenCard>
    </ScrollView>
  );
}

export function TeamGroupsSkeleton({ idPrefix = 'team-groups-skeleton' }) {
  return (
    <SkeletonPulse nativeID={`${idPrefix}-pulse`} testID={`${idPrefix}-pulse`}>
      <View className="gap-4" nativeID={`${idPrefix}-rows`} testID={`${idPrefix}-rows`}>
        {[0, 1].map((i) => (
          <View className="gap-4 rounded-2xl border border-line-light p-4 dark:border-slate-800" key={i} nativeID={`${idPrefix}-row-${i}`} testID={`${idPrefix}-row-${i}`}>
            <SkeletonBlock height={20} nativeID={`${idPrefix}-row-${i}-name`} testID={`${idPrefix}-row-${i}-name`} width="40%" />
            <SkeletonBlock height={44} nativeID={`${idPrefix}-row-${i}-figures`} testID={`${idPrefix}-row-${i}-figures`} width="100%" />
            <SkeletonBlock height={32} nativeID={`${idPrefix}-row-${i}-members`} testID={`${idPrefix}-row-${i}-members`} width="70%" />
          </View>
        ))}
      </View>
    </SkeletonPulse>
  );
}
