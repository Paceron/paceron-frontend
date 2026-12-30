import { StyleSheet, View } from 'react-native';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { isWeb } from '../../utils/platform.js';

// Cubre el Home mientras carga, con la misma grilla que cada rol: las tarjetas
// reales siguen montadas debajo para que sus consultas arranquen.
//
// El color va por `style`: no se puede depender de que NativeWind aplique clases
// sobre el Animated.View del shimmer.
export function HomeLayoutSkeleton({ visible, role = 'runner', idPrefix = 'home-loading' }) {
  const colors = useThemeColors();
  const wide = useContentIsWide();

  if (!visible) return null;

  const blockStyle = { backgroundColor: colors.surfaceContainerHigh, borderRadius: 16 };
  const block = (id, height) => (
    <SkeletonBlock height={height} nativeID={`${idPrefix}-skeleton-${id}`} rounded="rounded-2xl" style={blockStyle} testID={`${idPrefix}-skeleton-${id}`} width="100%" />
  );
  // Dos tercios y un tercio; en angosto, una debajo de la otra.
  const columns = (main, side) => (
    <View className={wide ? 'flex-row gap-4' : 'gap-4'} nativeID={`${idPrefix}-skeleton-columns`} testID={`${idPrefix}-skeleton-columns`}>
      <View className="min-w-0 gap-4" nativeID={`${idPrefix}-skeleton-column-main`} style={wide ? { flex: 2 } : undefined} testID={`${idPrefix}-skeleton-column-main`}>{main}</View>
      <View className="min-w-0 gap-4" nativeID={`${idPrefix}-skeleton-column-side`} style={wide ? { flex: 1 } : undefined} testID={`${idPrefix}-skeleton-column-side`}>{side}</View>
    </View>
  );

  return (
    <View
      accessibilityLabel="Cargando inicio"
      accessibilityViewIsModal
      nativeID={`${idPrefix}-skeleton`}
      pointerEvents="auto"
      style={styles.overlay}
      testID={`${idPrefix}-skeleton`}
    >
      <View className="absolute inset-0 bg-paper dark:bg-ink" nativeID={`${idPrefix}-skeleton-background`} testID={`${idPrefix}-skeleton-background`} />
      <View
        className={`w-full self-center px-4 py-6 ${isWeb ? 'max-w-[1280px]' : ''}`}
        nativeID={`${idPrefix}-skeleton-content`}
        testID={`${idPrefix}-skeleton-content`}
      >
        <SkeletonPulse className="gap-4" nativeID={`${idPrefix}-skeleton-pulse`} testID={`${idPrefix}-skeleton-pulse`}>
          <SkeletonBlock height={32} nativeID={`${idPrefix}-skeleton-greeting`} rounded="rounded-lg" style={{ ...blockStyle, borderRadius: 8 }} testID={`${idPrefix}-skeleton-greeting`} width="52%" />
          {block('banner', 150)}
          {role === 'trainer' ? (
            <>
              {columns(block('week', 180), block('after', 180))}
              {block('kpis', 260)}
            </>
          ) : columns(
            <>{block('kpis', 260)}{block('week', 140)}{block('list', 220)}</>,
            <>{block('streak', 130)}{block('achievement', 130)}{block('competitions', 180)}</>,
          )}
        </SkeletonPulse>
      </View>
    </View>
  );
}

const styles = {
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 40,
  },
};
