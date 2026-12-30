import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { Button } from '../shared/button.jsx';

// Cáscara común de los estados de la pantalla: ícono + título + explicación +
// acciones, con la misma tarjeta que `ErrorState`. Solo el error lleva color;
// el significado nunca viaja solo por él.
export function DashboardState({ id, icon = 'information-outline', title, message, tone = 'neutral', children }) {
  const colors = useThemeColors();
  const iconColor = tone === 'danger' ? colors.error : tone === 'info' ? colors.accent : colors.onSurfaceVariant;

  return (
    <View
      accessibilityLabel={`${title}. ${message ?? ''}`}
      className="items-center rounded-2xl border border-line-light bg-surface-light px-4 py-7 dark:border-slate-800 dark:bg-surface"
      nativeID={id}
      testID={id}
    >
      <View className="mb-2" nativeID={`${id}-icon-slot`} testID={`${id}-icon-slot`}>
        <MaterialCommunityIcons color={iconColor} name={icon} size={24} />
      </View>
      <Text className="mb-1 text-center text-base font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>
        {title}
      </Text>
      {message ? (
        <Text className="mb-4 text-center text-sm leading-5 text-muted-light dark:text-slate-400" nativeID={`${id}-message`} testID={`${id}-message`}>
          {message}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function StateAction({ id, label, icon, onPress, primary = false, disabled = false, loading = false }) {
  return (
    <Button disabled={disabled} icon={icon} idPrefix={id} label={label} level={primary ? 'primary' : 'outline'} loading={loading} onPress={onPress} />
  );
}
