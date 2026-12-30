// components/shared/photo-viewer-modal.jsx
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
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
export function PhotoViewerModal({ visible, onClose, uri, editable = false, onChange, onRemove, loading = false, title, idPrefix, accessibilityLabel }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const [imageFailed, setImageFailed] = useState(false);
  // Qué acción disparó la query en curso, para poner el spinner en SU botón
  // (el call-site expone un único `loading` para subir y para quitar). Se
  // limpia cuando `loading` vuelve a false.
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    setImageFailed(false);
  }, [uri]);

  useEffect(() => {
    if (!loading) setPendingAction(null);
  }, [loading]);

  const showImage = Boolean(uri) && !imageFailed;
  const showRemove = editable && Boolean(onRemove) && Boolean(uri);

  // No cierra el visor: queda abierto para mostrar el loading en el botón y,
  // al subir la nueva foto, mostrarla en grande (el `uri` llega por prop).
  const handleChange = () => {
    setPendingAction('change');
    onChange?.();
  };

  const handleRemove = () => {
    setPendingAction('remove');
    onRemove?.();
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

      <View accessibilityViewIsModal className="flex-1 items-center justify-center px-4" nativeID={`${idPrefix}-container`} pointerEvents="box-none" testID={`${idPrefix}-container`}>
        <Pressable
          className="w-full max-w-md overflow-hidden rounded-2xl bg-surface-light dark:bg-surface"
          nativeID={`${idPrefix}-card`}
          onPress={() => {}}
          testID={`${idPrefix}-card`}
        >
          {Boolean(title) && (
            <View className="border-b border-line-light px-4 py-3 dark:border-slate-700" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
              <Text className="text-base font-semibold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} numberOfLines={1} testID={`${idPrefix}-title`}>
                {title}
              </Text>
            </View>
          )}

          <View className="aspect-square w-full items-center justify-center bg-surface-light-2 dark:bg-slate-800" nativeID={`${idPrefix}-image-wrapper`} testID={`${idPrefix}-image-wrapper`}>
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

          <View className="flex-row flex-wrap items-center justify-end gap-2 px-4 py-3" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
            {editable && (
              <Pressable
                accessibilityLabel="Cambiar foto"
                className={`h-11 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 hover:bg-primary-hover active:bg-primary-press ${loading ? 'opacity-60' : ''}`}
                disabled={loading}
                nativeID={`${idPrefix}-change-button`}
                onPress={handleChange}
                testID={`${idPrefix}-change-button`}
              >
                {loading && pendingAction === 'change' ? (
                  <ActivityIndicator color={colors.onPrimary} size="small" />
                ) : (
                  <>
                    <MaterialCommunityIcons color={colors.onPrimary} name="camera" size={18} />
                    <Text className="text-sm font-semibold text-on-primary" nativeID={`${idPrefix}-change-label`} testID={`${idPrefix}-change-label`}>
                      Cambiar foto
                    </Text>
                  </>
                )}
              </Pressable>
            )}

            {showRemove && (
              <Pressable
                accessibilityLabel="Quitar foto"
                className={`h-11 flex-row items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 hover:bg-rose-100 active:opacity-80 dark:border-rose-900 dark:bg-rose-900/20 dark:hover:bg-rose-900/30 ${loading ? 'opacity-60' : ''}`}
                disabled={loading}
                nativeID={`${idPrefix}-remove-button`}
                onPress={handleRemove}
                testID={`${idPrefix}-remove-button`}
              >
                {loading && pendingAction === 'remove' ? (
                  <ActivityIndicator color="#ef4444" size="small" />
                ) : (
                  <>
                    <MaterialCommunityIcons color="#ef4444" name="trash-can-outline" size={18} />
                    <Text className="text-sm font-semibold text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-remove-label`} testID={`${idPrefix}-remove-label`}>
                      Quitar
                    </Text>
                  </>
                )}
              </Pressable>
            )}

            <Pressable
              accessibilityLabel="Cerrar"
              className="h-11 flex-row items-center justify-center gap-2 rounded-xl bg-surface-light-2 px-4 hover:bg-surface-light-3 active:opacity-80 dark:bg-slate-800 dark:hover:bg-slate-700"
              nativeID={`${idPrefix}-close-button`}
              onPress={onClose}
              testID={`${idPrefix}-close-button`}
            >
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close" size={18} />
              <Text className="text-sm font-semibold text-on-light dark:text-slate-200" nativeID={`${idPrefix}-close-label`} testID={`${idPrefix}-close-label`}>
                Cerrar
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </View>
    </Modal>
  );
}
