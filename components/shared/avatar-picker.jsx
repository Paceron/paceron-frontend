// components/shared/avatar-picker.jsx
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { TeamPlaceholderArt } from './team-placeholder-art.jsx';
import { resolveAvatarTap } from '../../utils/avatar-tap.js';
import { PhotoViewerModal } from './photo-viewer-modal.jsx';

// Avatar circular con foto real (si hay `uri`), iniciales (si hay `initials`
// y no hay foto) o ícono default — compartido entre foto de perfil
// (fallbackIcon="account", con iniciales) e ícono de equipo
// (fallbackIcon="account-group", sin iniciales — un equipo no tiene
// "nombre y apellido"). Sin `onPick`, queda de solo lectura: sin lápiz,
// no tocable salvo que `viewable` habilite el visor — mismo componente
// sirve para "mi perfil" (siempre editable) y "detalle de equipo"
// (editable solo para el dueño, viewable para el resto). `onError` de la
// imagen cubre el 404/400 conocido del bucket de Supabase mientras no
// estuvo configurado como público (ver
// docs/superpowers/specs/2026-09-03-profile-team-photo-upload-design.md)
// cayendo a iniciales/ícono en vez de mostrar una imagen rota. El tap
// abre el visor (`PhotoViewerModal`) siempre que sea editable o viewable;
// el picker vive dentro del visor, no en el tap del avatar.
// `resolveAvatarTap` (utils/avatar-tap.js) decide la acción exacta.
export function AvatarPicker({ uri, onPick, onRemove, loading = false, size = 64, fallbackIcon, initials, placeholder, idPrefix, accessibilityLabel, viewable = false }) {
  const colors = useThemeColors();
  const [imageFailed, setImageFailed] = useState(false);
  const [viewerVisible, setViewerVisible] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [uri]);

  const editable = Boolean(onPick);
  const showImage = Boolean(uri) && !imageFailed;
  const showInitials = !showImage && Boolean(initials);
  const hasPhoto = showImage;
  const tapAction = resolveAvatarTap({ editable, viewable, hasPhoto });
  const canTap = tapAction !== 'none';

  const handlePress = () => {
    switch (tapAction) {
      case 'view-editable':
      case 'view-readonly':
        setViewerVisible(true);
        break;
      default:
        break;
    }
  };

  return (
    <View className="relative border border-line-light dark:border-slate-700 rounded-full" nativeID={`${idPrefix}-wrapper`} testID={`${idPrefix}-wrapper`}>
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole={canTap ? 'button' : 'image'}
        accessibilityState={canTap ? { disabled: loading } : undefined}
        className={`items-center justify-center overflow-hidden rounded-full hover:opacity-80 active:opacity-70 ${showInitials ? 'bg-primary-tint dark:bg-primary/15' : 'bg-surface-light-2 dark:bg-slate-800'}`}
        disabled={loading || !canTap}
        nativeID={`${idPrefix}-button`}
        onPress={(event) => {
          event?.stopPropagation?.();
          handlePress();
        }}
        style={{ height: size, width: size }}
        testID={`${idPrefix}-button`}
      >
        {showImage ? (
          <Image
            accessibilityLabel={accessibilityLabel}
            className="rounded-full"
            nativeID={`${idPrefix}-image`}
            onError={() => setImageFailed(true)}
            source={{ uri }}
            style={{ height: size, width: size }}
            testID={`${idPrefix}-image`}
          />
        ) : showInitials ? (
          <Text
            className="font-bold text-on-primary-tint dark:text-primary"
            nativeID={`${idPrefix}-initials`}
            style={{ fontSize: size * 0.35 }}
            testID={`${idPrefix}-initials`}
          >
            {initials}
          </Text>
        ) : placeholder === 'team' ? (
          <TeamPlaceholderArt idPrefix={`${idPrefix}-placeholder`} size={size} />
        ) : (
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name={fallbackIcon} size={size * 0.5} />
        )}
        {loading && (
          <View className="absolute inset-0 items-center justify-center bg-black/40" nativeID={`${idPrefix}-loading`} testID={`${idPrefix}-loading`}>
            <ActivityIndicator color="#fff" size="small" />
          </View>
        )}
      </Pressable>

      {editable && !loading && (
        <View
          className="absolute -bottom-0.5 -right-0.5 h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-primary dark:border-surface"
          nativeID={`${idPrefix}-edit-badge`}
          style={{ pointerEvents: 'none' }}
          testID={`${idPrefix}-edit-badge`}
        >
          <MaterialCommunityIcons color={colors.onPrimary} name="pencil" size={11} />
        </View>
      )}

      {(editable || viewable) && (
        <PhotoViewerModal
          accessibilityLabel={accessibilityLabel}
          editable={editable}
          idPrefix={`${idPrefix}-viewer`}
          loading={loading}
          onChange={onPick}
          onClose={() => setViewerVisible(false)}
          onRemove={onRemove}
          uri={uri}
          visible={viewerVisible}
        />
      )}
    </View>
  );
}
