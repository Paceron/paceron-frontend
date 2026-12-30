import { StyleSheet, View } from 'react-native';
import { SkeletonBlock, SkeletonPulse } from '../shared/skeleton.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { isWeb } from '../../utils/platform.js';

// Skeleton de layout que cubre los primeros ~200 ms del Home (ver
// docs/superpowers/specs/2026-11-20-home-loading-and-entry-reveal-design.md).
// Reemplazó al spinner a pantalla completa del mismo archivo: con el gate
// crítico reducido a perfil + calendario + KPI, lo que tarda es la forma del
// Home, no un número suelto -- y las cards reales siguen montadas debajo
// (invisibles por `HomeReveal` en fase `hidden`) para que sus queries arranquen.
//
// El color va por `style` (no solo por className): es la pantalla que tapa
// todo el Home, así que no se puede depender de que NativeWind aplique clases
// sobre el Animated.View del shimmer (ver CLAUDE.md, "Quirks conocidos").
const SKELETON_CARDS = [
  { height: 84, id: 'banner' },
  { height: 128, id: 'kpis' },
];

export function HomeLayoutSkeleton({ visible, idPrefix = 'home-loading' }) {
  const colors = useThemeColors();

  if (!visible) return null;

  const blockStyle = { backgroundColor: colors.surfaceContainerHigh, borderRadius: 16 };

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
        <SkeletonPulse idPrefix={`${idPrefix}-skeleton-pulse`} nativeID={`${idPrefix}-skeleton-pulse`} testID={`${idPrefix}-skeleton-pulse`}>
          <SkeletonBlock height={26} nativeID={`${idPrefix}-skeleton-greeting`} rounded="rounded-lg" style={{ ...blockStyle, borderRadius: 8 }} testID={`${idPrefix}-skeleton-greeting`} width="52%" />
          <View className="mt-4 gap-3" nativeID={`${idPrefix}-skeleton-cards`} testID={`${idPrefix}-skeleton-cards`}>
            {SKELETON_CARDS.map((card) => (
              <SkeletonBlock
                height={card.height}
                key={card.id}
                nativeID={`${idPrefix}-skeleton-${card.id}`}
                rounded="rounded-2xl"
                style={blockStyle}
                testID={`${idPrefix}-skeleton-${card.id}`}
                width="100%"
              />
            ))}
            <View className="flex-row gap-3" nativeID={`${idPrefix}-skeleton-pair`} testID={`${idPrefix}-skeleton-pair`}>
              <View className="flex-1" nativeID={`${idPrefix}-skeleton-streak`} testID={`${idPrefix}-skeleton-streak`}>
                <SkeletonBlock height={96} nativeID={`${idPrefix}-skeleton-streak-block`} rounded="rounded-2xl" style={blockStyle} testID={`${idPrefix}-skeleton-streak-block`} width="100%" />
              </View>
              <View className="flex-1" nativeID={`${idPrefix}-skeleton-achievement`} testID={`${idPrefix}-skeleton-achievement`}>
                <SkeletonBlock height={96} nativeID={`${idPrefix}-skeleton-achievement-block`} rounded="rounded-2xl" style={blockStyle} testID={`${idPrefix}-skeleton-achievement-block`} width="100%" />
              </View>
            </View>
            <SkeletonBlock height={112} nativeID={`${idPrefix}-skeleton-list`} rounded="rounded-2xl" style={blockStyle} testID={`${idPrefix}-skeleton-list`} width="100%" />
          </View>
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
