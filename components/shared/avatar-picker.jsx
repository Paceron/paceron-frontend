import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { TeamPlaceholderArt } from './team-placeholder-art.jsx';
import { resolveAvatarTap } from '../../utils/avatar-tap.js';
import { PhotoLayer } from './photo-layer.jsx';
import { PhotoViewerModal } from './photo-viewer-modal.jsx';

// Foto circular de una persona o un equipo. Abajo van siempre las iniciales o el
// ícono y la foto aparece encima, así nunca hay un hueco mientras baja ni una
// imagen rota si falla. Con `onPick` se puede cambiar; con `viewable`, ver en
// grande. El selector vive dentro del visor, no en el toque (utils/avatar-tap.js).
// `previewUri` es la foto recién elegida, mientras se sube.
export function AvatarPicker({ uri, previewUri = null, onPick, onRemove, loading = false, error = null, size = 64, fallbackIcon, initials, placeholder, idPrefix, accessibilityLabel, viewable = false }) {
  const colors = useThemeColors();
  const [failedUri, setFailedUri] = useState(null);
  const [viewerVisible, setViewerVisible] = useState(false);

  const editable = Boolean(onPick);
  const hasPhoto = Boolean(uri) && failedUri !== uri;
  const canTap = resolveAvatarTap({ editable, viewable, hasPhoto }) !== 'none';
  const badge = size >= 72 ? 28 : 20;

  return (
    <View className="relative rounded-full border border-line-light dark:border-slate-700" nativeID={`${idPrefix}-wrapper`} testID={`${idPrefix}-wrapper`}>
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole={canTap ? 'button' : 'image'}
        accessibilityState={canTap ? { busy: loading } : undefined}
        className={`items-center justify-center overflow-hidden rounded-full hover:opacity-90 active:opacity-70 ${initials ? 'bg-primary-tint dark:bg-primary/15' : 'bg-surface-light-2 dark:bg-slate-800'}`}
        disabled={!canTap}
        nativeID={`${idPrefix}-button`}
        onPress={(event) => {
          event?.stopPropagation?.();
          setViewerVisible(true);
        }}
        style={{ height: size, width: size }}
        testID={`${idPrefix}-button`}
      >
        {initials ? (
          <Text className="font-bold text-on-primary-tint dark:text-primary" nativeID={`${idPrefix}-initials`} style={{ fontSize: size * 0.35 }} testID={`${idPrefix}-initials`}>{initials}</Text>
        ) : placeholder === 'team' ? (
          <TeamPlaceholderArt idPrefix={`${idPrefix}-placeholder`} size={size} />
        ) : (
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name={fallbackIcon} size={size * 0.5} />
        )}
        <PhotoLayer accessibilityLabel={accessibilityLabel} idPrefix={`${idPrefix}-image`} onStatus={(status) => setFailedUri(status === 'failed' ? uri : null)} radius={size / 2} uri={uri} />
        <PhotoLayer idPrefix={`${idPrefix}-preview`} radius={size / 2} uri={previewUri} />
        {loading ? (
          <View className="absolute inset-0 items-center justify-center bg-black/45" nativeID={`${idPrefix}-loading`} testID={`${idPrefix}-loading`}>
            <ActivityIndicator color="#ffffff" size={size >= 72 ? 'large' : 'small'} />
          </View>
        ) : null}
      </Pressable>

      {editable && !loading ? (
        <View className="absolute -bottom-0.5 -right-0.5 items-center justify-center rounded-full border-2 border-surface-light bg-primary dark:border-surface" nativeID={`${idPrefix}-edit-badge`} style={{ height: badge, pointerEvents: 'none', width: badge }} testID={`${idPrefix}-edit-badge`}>
          <MaterialCommunityIcons color={colors.onPrimary} name="camera" size={badge * 0.52} />
        </View>
      ) : null}

      {editable || viewable ? (
        <PhotoViewerModal
          accessibilityLabel={accessibilityLabel}
          editable={editable}
          error={error}
          idPrefix={`${idPrefix}-viewer`}
          loading={loading}
          onChange={onPick}
          onClose={() => setViewerVisible(false)}
          onRemove={hasPhoto ? onRemove : undefined}
          uri={previewUri ?? (hasPhoto ? uri : null)}
          visible={viewerVisible}
        />
      ) : null}
    </View>
  );
}
