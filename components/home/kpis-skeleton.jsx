import { View } from 'react-native';
import { SkeletonBlock } from '../shared/skeleton.jsx';

// Carga de las tarjetas de cifras del Inicio, con la misma grilla que el contenido.
export function KpisSkeleton({ id, count, cellClass }) {
  return (
    <View className="-mx-3 flex-row flex-wrap" nativeID={id} testID={id}>
      {Array.from({ length: count }).map((_, index) => (
        <View className={`${cellClass} p-3`} key={index} nativeID={`${id}-cell-${index}`} testID={`${id}-cell-${index}`}>
          <SkeletonBlock height={64} nativeID={`${id}-block-${index}`} rounded="rounded-xl" testID={`${id}-block-${index}`} width="100%" />
        </View>
      ))}
    </View>
  );
}
