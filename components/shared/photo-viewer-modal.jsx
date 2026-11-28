// components/shared/photo-viewer-modal.jsx
import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

// Lightbox presentacional puro: muestra `uri` en grande, con una fila de
// acciones opcional cuando `editable`. No tiene estado de negocio propio —
// quien lo monta (AvatarPicker, Task 3) decide qué significa "cambiar" o
// "quitar" la foto. Mismo patrón de backdrop-close que discard-changes-modal.jsx
// (backdrop Pressable con onPress=onClose, card Pressable no-op) y mismo
// guard de reduced-motion que skeleton.jsx (useReducedMotion de reanimated).
export function PhotoViewerModal({ visible, onClose, uri, editable = false, onChange, onRemove, title, idPrefix, accessibilityLabel }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [uri]);

  const showImage = Boolean(uri) && !imageFailed;
  const showRemove = editable && Boolean(onRemove) && Boolean(uri);

  const handleChange = () => {
    onClose?.();
    onChange?.();
  };

  return (
    <Modal
      animationType={reducedMotion ? 'none' : 'fade'}
      nativeID={idPrefix}
      onRequestClose={onClose}
      testID={idPrefix}
      transparent
      visible={visible}
    >
      <Pressable
        accessibilityLabel="Cerrar visor de foto"
        className="absolute inset-0 bg-black/70"
        nativeID={`${idPrefix}-backdrop`}
        onPress={onClose}
        testID={`${idPrefix}-backdrop`}
      />

      <View className="flex-1 items-center justify-center px-4" nativeID={`${idPrefix}-container`} pointerEvents="box-none" testID={`${idPrefix}-container`}>
        <Pressable
          className="w-full max-w-md overflow-hidden rounded-2xl bg-white dark:bg-surface"
          nativeID={`${idPrefix}-card`}
          onPress={() => {}}
          testID={`${idPrefix}-card`}
        >
          {Boolean(title) && (
            <View className="border-b border-slate-200 px-4 py-3 dark:border-slate-700" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
              <Text className="text-base font-semibold text-slate-900 dark:text-white" nativeID={`${idPrefix}-title`} numberOfLines={1} testID={`${idPrefix}-title`}>
                {title}
              </Text>
            </View>
          )}

          <View className="aspect-square w-full items-center justify-center bg-slate-100 dark:bg-slate-800" nativeID={`${idPrefix}-image-wrapper`} testID={`${idPrefix}-image-wrapper`}>
            {showImage ? (
              <Image
                accessibilityLabel={accessibilityLabel}
                className="h-full w-full"
                contentFit="contain"
                nativeID={`${idPrefix}-image`}
                onError={() => setImageFailed(true)}
                source={{ uri }}
                testID={`${idPrefix}-image`}
              />
            ) : (
              <View className="items-center justify-center" nativeID={`${idPrefix}-placeholder`} testID={`${idPrefix}-placeholder`}>
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name="image-off" size={48} />
              </View>
            )}
          </View>

          <View className="flex-row items-center justify-end gap-3 px-4 py-3" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
            {editable && (
              <Pressable
                accessibilityLabel="Cambiar foto"
                className="h-10 items-center justify-center rounded-full px-4 hover:bg-primary-tint active:opacity-70 dark:hover:bg-primary/15"
                nativeID={`${idPrefix}-change-button`}
                onPress={handleChange}
                testID={`${idPrefix}-change-button`}
              >
                <Text className="text-sm font-semibold text-primary" nativeID={`${idPrefix}-change-label`} testID={`${idPrefix}-change-label`}>
                  Cambiar foto
                </Text>
              </Pressable>
            )}

            {showRemove && (
              <Pressable
                accessibilityLabel="Quitar foto"
                className="h-10 items-center justify-center rounded-full px-4 hover:bg-red-50 active:opacity-70 dark:hover:bg-red-950/30"
                nativeID={`${idPrefix}-remove-button`}
                onPress={onRemove}
                testID={`${idPrefix}-remove-button`}
              >
                <Text className="text-sm font-semibold text-red-600 dark:text-red-400" nativeID={`${idPrefix}-remove-label`} testID={`${idPrefix}-remove-label`}>
                  Quitar
                </Text>
              </Pressable>
            )}

            <Pressable
              accessibilityLabel="Cerrar"
              className="h-10 items-center justify-center rounded-full border border-slate-200 px-4 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
              nativeID={`${idPrefix}-close-button`}
              onPress={onClose}
              testID={`${idPrefix}-close-button`}
            >
              <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID={`${idPrefix}-close-label`} testID={`${idPrefix}-close-label`}>
                Cerrar
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </View>
    </Modal>
  );
}
