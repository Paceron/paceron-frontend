import { lazy, Suspense } from 'react';
import { View } from 'react-native';
import { loadMaplibre } from '../../utils/maplibre.js';
import { SkeletonBlock } from './skeleton.jsx';

export function lazyMap(load, id) {
  const Map = lazy(() => loadMaplibre().then(load));
  return function LazyMap(props) {
    return (
      <Suspense
        fallback={(
          <View accessibilityLabel="Cargando el mapa" className="min-h-[180px] flex-1" nativeID={`${id}-map-loading`} testID={`${id}-map-loading`}>
            <SkeletonBlock height="100%" nativeID={`${id}-map-loading-block`} rounded="rounded-2xl" style={{ minHeight: 180 }} testID={`${id}-map-loading-block`} width="100%" />
          </View>
        )}
      >
        <Map {...props} />
      </Suspense>
    );
  };
}
