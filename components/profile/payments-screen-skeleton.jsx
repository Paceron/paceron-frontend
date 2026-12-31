import { ScrollView, View } from 'react-native';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';

export function PaymentsScreenSkeleton({ idPrefix = 'payments-screen-skeleton', onBack = null, tabs = false }) {
  return (
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID={`${idPrefix}-scroll`}
      showsVerticalScrollIndicator={false}
      testID={`${idPrefix}-scroll`}
    >
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID={`${idPrefix}-container`} testID={`${idPrefix}-container`}>
        <ScreenHeader backLabel="Mi perfil" idPrefix={idPrefix} onBack={onBack ?? undefined} title="Finanzas" />

        <SkeletonPulse nativeID={`${idPrefix}-pulse`} testID={`${idPrefix}-pulse`}>
          {tabs ? <View className="mb-5 flex-row gap-2" nativeID={`${idPrefix}-tabs`} testID={`${idPrefix}-tabs`}>
            <SkeletonBlock height={40} nativeID={`${idPrefix}-tab-1`} rounded="rounded-xl" testID={`${idPrefix}-tab-1`} width={110} />
            <SkeletonBlock height={40} nativeID={`${idPrefix}-tab-2`} rounded="rounded-xl" testID={`${idPrefix}-tab-2`} width={110} />
          </View> : null}

          <SkeletonBlock height={150} nativeID={`${idPrefix}-chart`} rounded="rounded-2xl" testID={`${idPrefix}-chart`} width="100%" />

          <View className="mt-4" nativeID={`${idPrefix}-rows`} testID={`${idPrefix}-rows`}>
            {['one', 'two', 'three', 'four'].map((slot) => (
              <View className="mb-3" key={slot} nativeID={`${idPrefix}-row-${slot}`} testID={`${idPrefix}-row-${slot}`}>
                <SkeletonBlock height={58} nativeID={`${idPrefix}-row-${slot}-block`} rounded="rounded-xl" testID={`${idPrefix}-row-${slot}-block`} width="100%" />
              </View>
            ))}
          </View>
        </SkeletonPulse>
      </ScreenCard>
    </ScrollView>
  );
}
