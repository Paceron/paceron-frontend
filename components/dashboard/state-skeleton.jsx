import { View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { SkeletonBlock } from '../shared/skeleton.jsx';

// La forma de Rendimiento mientras llega: resumen, y los gráficos de a dos. Con
// `filters`, también la barra de arriba, que aparece cuando se sabe qué ofrecer.
export function StateSkeleton({ id = 'dashboard-state-skeleton', filters = false }) {
  const wide = useContentIsWide();
  const block = (name, height, flex) => (
    <View nativeID={`${id}-${name}-slot`} style={wide && flex ? { flex } : { width: '100%' }} testID={`${id}-${name}-slot`}>
      <SkeletonBlock height={height} nativeID={`${id}-${name}`} rounded="rounded-2xl" testID={`${id}-${name}`} width="100%" />
    </View>
  );
  const row = (name, children) => <View className={wide ? 'flex-row gap-5' : 'gap-4'} nativeID={`${id}-${name}-row`} testID={`${id}-${name}-row`}>{children}</View>;
  return (
    <View accessibilityLabel="Cargando el rendimiento" accessible className="gap-5" nativeID={id} testID={id}>
      {filters ? block('filters', 48) : null}
      {block('summary', wide ? 200 : 380)}
      {row('first', <>{block('chart-1', 250, 3)}{block('chart-2', 250, 2)}</>)}
      {row('second', <>{block('chart-3', 250, 1)}{block('chart-4', 250, 1)}</>)}
    </View>
  );
}
