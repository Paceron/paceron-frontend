import { ScrollView, View } from 'react-native';
import { ScreenCard } from './screen-card.jsx';
import { SkeletonBlock, SkeletonPulse } from './skeleton.jsx';
import { ErrorState } from './error-state.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ScreenBackButton } from './screen-back-button.jsx';
import { ScreenHeader } from './screen-header.jsx';

// Mismo alto y ubicación que ScreenHeader, para que no salte al cargar.
function FormScreenHeader({ idPrefix, onBack, title }) {
  const wide = useContentIsWide();
  if (title) return <ScreenHeader idPrefix={idPrefix} onBack={onBack} title={title} />;
  return (
    <View className={wide ? 'mb-5' : 'mb-3.5 flex-row items-center gap-1'} nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
      {onBack ? <ScreenBackButton className={wide ? 'mb-1.5' : ''} iconOnly={!wide} idPrefix={`${idPrefix}-back`} onPress={onBack} /> : null}
      <View className="min-h-[44px] justify-center" nativeID={`${idPrefix}-header-row`} testID={`${idPrefix}-header-row`}>
        <SkeletonBlock height={24} nativeID={`${idPrefix}-title-skeleton`} testID={`${idPrefix}-title-skeleton`} width={150} />
      </View>
    </View>
  );
}

export function FormScreenSkeleton({ idPrefix = 'form-screen', onBack, title }) {
  return (
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID={`${idPrefix}-skeleton-scroll`}
      showsVerticalScrollIndicator={false}
      testID={`${idPrefix}-skeleton-scroll`}
    >
      <ScreenCard nativeID={`${idPrefix}-skeleton-card`} testID={`${idPrefix}-skeleton-card`}>
        <SkeletonPulse nativeID={`${idPrefix}-skeleton`} testID={`${idPrefix}-skeleton`}>
          <FormScreenHeader idPrefix={`${idPrefix}-skeleton`} onBack={onBack} title={title} />
          {[0, 1].map((section) => (
            <View
              className="mb-5 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface"
              key={section}
              nativeID={`${idPrefix}-skeleton-section-${section}`}
              testID={`${idPrefix}-skeleton-section-${section}`}
            >
              <SkeletonBlock height={18} nativeID={`${idPrefix}-skeleton-section-${section}-title`} testID={`${idPrefix}-skeleton-section-${section}-title`} width={120} />
              <View
                className="mt-4 gap-3"
                nativeID={`${idPrefix}-skeleton-section-${section}-fields`}
                testID={`${idPrefix}-skeleton-section-${section}-fields`}
              >
                <SkeletonBlock height={48} nativeID={`${idPrefix}-skeleton-section-${section}-field-0`} testID={`${idPrefix}-skeleton-section-${section}-field-0`} width="100%" />
                <SkeletonBlock height={48} nativeID={`${idPrefix}-skeleton-section-${section}-field-1`} testID={`${idPrefix}-skeleton-section-${section}-field-1`} width="100%" />
              </View>
            </View>
          ))}
        </SkeletonPulse>
      </ScreenCard>
    </ScrollView>
  );
}

export function FormScreenError({ idPrefix = 'form-screen', message, onBack, onRetry, retrying = false, title }) {
  return (
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID={`${idPrefix}-error-scroll`}
      showsVerticalScrollIndicator={false}
      testID={`${idPrefix}-error-scroll`}
    >
      <ScreenCard nativeID={`${idPrefix}-error-card`} testID={`${idPrefix}-error-card`}>
        <FormScreenHeader idPrefix={`${idPrefix}-error`} onBack={onBack} title={title} />
        <ErrorState idPrefix={`${idPrefix}-error-state`} message={message} onRetry={onRetry} retrying={retrying} />
      </ScreenCard>
    </ScrollView>
  );
}
