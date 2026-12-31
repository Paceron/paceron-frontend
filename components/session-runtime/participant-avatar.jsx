import { Text, View } from 'react-native';
import { getUserInitials } from '../../utils/user-initials.js';
import { PhotoLayer } from '../shared/photo-layer.jsx';

// Avatar de un corredor en la sesión en vivo y en su resumen, con el borde del
// color que lo identifica en el mapa (utils/participant-color.js).
export function ParticipantAvatar({ name, photoUrl, color, size, idPrefix }) {
  return (
    <View className="items-center justify-center overflow-hidden bg-surface-light-3 dark:bg-surface-3" nativeID={`${idPrefix}-avatar-initials`} style={{ borderColor: color, borderRadius: size / 2, borderWidth: 2.5, height: size, width: size }} testID={`${idPrefix}-avatar-initials`}>
      <Text className="font-bold text-on-light dark:text-slate-200" nativeID={`${idPrefix}-avatar-initials-label`} style={{ fontSize: Math.max(11, Math.round(size * 0.34)) }} testID={`${idPrefix}-avatar-initials-label`}>
        {getUserInitials(name ?? '') || '?'}
      </Text>
      <PhotoLayer idPrefix={`${idPrefix}-avatar-photo`} radius={size / 2} uri={photoUrl} />
    </View>
  );
}
