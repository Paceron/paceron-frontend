import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from './button.jsx';
import { PhotoLayer } from './photo-layer.jsx';

// La foto en grande sobre fondo oscuro, sin tarjeta alrededor: lo que se vino a
// ver es la foto. Tocar afuera cierra. Con `editable` suma cambiarla o quitarla,
// y queda abierto mientras se sube para ver el resultado ahí mismo.
export function PhotoViewerModal({ visible, onClose, uri, editable = false, onChange, onRemove, loading = false, error = null, title, idPrefix, accessibilityLabel }) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(null);
  const grow = useSharedValue(1);

  useEffect(() => {
    if (!visible) return;
    grow.value = reducedMotion ? 1 : 0;
    grow.value = withTiming(1, { duration: reducedMotion ? 0 : 260, easing: Easing.out(Easing.cubic) });
  }, [grow, reducedMotion, visible]);
  const frame = useAnimatedStyle(() => ({ transform: [{ scale: 0.86 + grow.value * 0.14 }] }));
  const side = Math.max(220, Math.min(width - 32, height - 220, 560));

  return (
    <Modal animationType={reducedMotion ? 'none' : 'fade'} nativeID={idPrefix} onRequestClose={onClose} statusBarTranslucent testID={idPrefix} transparent visible={visible}>
      <Pressable accessibilityLabel="Cerrar la foto" accessibilityRole="button" className="absolute inset-0 bg-[rgba(4,10,7,0.9)]" nativeID={`${idPrefix}-backdrop`} onPress={onClose} testID={`${idPrefix}-backdrop`} />
      <View accessibilityViewIsModal className="flex-1 items-center justify-center gap-5 px-4" nativeID={`${idPrefix}-container`} pointerEvents="box-none" testID={`${idPrefix}-container`}>
        {title ? <Text className="text-center text-lg font-bold text-white" nativeID={`${idPrefix}-title`} numberOfLines={2} testID={`${idPrefix}-title`}>{title}</Text> : null}
        <Animated.View nativeID={`${idPrefix}-frame`} style={[{ alignItems: 'center', backgroundColor: '#0d2117', borderRadius: 24, height: side, justifyContent: 'center', overflow: 'hidden', width: side }, frame]} testID={`${idPrefix}-frame`}>
          {uri ? (ready === uri ? null : <ActivityIndicator color="#f3faf5" size="large" />) : (
            <View className="items-center gap-3" nativeID={`${idPrefix}-placeholder`} testID={`${idPrefix}-placeholder`}>
              <MaterialCommunityIcons color="#cfe3d6" name="image-plus" size={52} />
              <Text className="text-sm text-muted-hero" nativeID={`${idPrefix}-placeholder-label`} testID={`${idPrefix}-placeholder-label`}>{editable ? 'Todavía no hay una foto.' : 'No pudimos mostrar la foto.'}</Text>
            </View>
          )}
          <PhotoLayer accessibilityLabel={accessibilityLabel} idPrefix={`${idPrefix}-image`} onStatus={() => setReady(uri)} radius={24} uri={uri} />
          {loading ? (
            <View className="absolute inset-0 items-center justify-center gap-3 bg-black/50" nativeID={`${idPrefix}-uploading`} testID={`${idPrefix}-uploading`}>
              <ActivityIndicator color="#ffffff" size="large" />
              <Text accessibilityLiveRegion="polite" className="text-sm font-semibold text-white" nativeID={`${idPrefix}-uploading-label`} testID={`${idPrefix}-uploading-label`}>Guardando…</Text>
            </View>
          ) : null}
        </Animated.View>
        {error ? <Text accessibilityLiveRegion="assertive" className="max-w-md text-center text-sm font-semibold text-rose-300" nativeID={`${idPrefix}-error`} testID={`${idPrefix}-error`}>{error}</Text> : null}
        <View className="flex-row flex-wrap items-center justify-center gap-2" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
          {editable ? <Button disabled={loading} icon="camera-outline" idPrefix={`${idPrefix}-change-button`} label={uri ? 'Cambiar foto' : 'Elegir foto'} level="primary" onPress={onChange} /> : null}
          {editable && onRemove && uri ? <Button disabled={loading} icon="trash-can-outline" idPrefix={`${idPrefix}-remove-button`} label="Quitar" level="onHero" onPress={onRemove} /> : null}
          <Button icon="close" idPrefix={`${idPrefix}-close-button`} label="Cerrar" level="onHero" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
