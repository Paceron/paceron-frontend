import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';

// Una foto que aparece ENCIMA de lo que ya hay (iniciales, ícono o la foto
// anterior): mientras baja no queda un hueco, y si falla se sigue viendo lo de
// abajo. Queda guardada en disco, así que la segunda vez es inmediata.
export function PhotoLayer({ uri, idPrefix, radius = 0, fit = 'cover', accessibilityLabel, onStatus }) {
  const reducedMotion = useReducedMotion();
  const [failedUri, setFailedUri] = useState(null);
  useEffect(() => setFailedUri(null), [uri]);
  if (!uri || failedUri === uri) return null;
  return (
    <Image
      accessibilityLabel={accessibilityLabel}
      cachePolicy="memory-disk"
      contentFit={fit}
      nativeID={idPrefix}
      onError={() => {
        setFailedUri(uri);
        onStatus?.('failed');
      }}
      onLoad={() => onStatus?.('loaded')}
      source={{ uri }}
      style={{ borderRadius: radius, bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }}
      testID={idPrefix}
      transition={reducedMotion ? 0 : 220}
    />
  );
}
