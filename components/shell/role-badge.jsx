import { Text, View } from 'react-native';

const STYLE_BY_ROLE = {
  runner: { bg: 'bg-primary-tint dark:bg-primary/15', text: 'text-on-primary-tint dark:text-primary', label: 'Corredor' },
  trainer: { bg: 'bg-surface-light-3 dark:bg-surface-3', text: 'text-on-light dark:text-slate-200', label: 'Entrenador' },
};

const SIZE = {
  sm: { pad: 'px-2 py-0.5', text: 'text-xs' },
  md: { pad: 'px-3 py-1', text: 'text-sm' },
};

export function RoleBadge({ role, active = true, size = 'sm' }) {
  const config = STYLE_BY_ROLE[role] ?? STYLE_BY_ROLE.runner;
  const bg = active ? config.bg : 'bg-surface-light-3 dark:bg-slate-700';
  const text = active ? config.text : 'text-muted-light dark:text-slate-400';
  const { pad, text: textSize } = SIZE[size] ?? SIZE.sm;

  // Sin `hover:animate-pulse`: queda pegado en touch sin `mouseleave`
  // (mismo bug ya encontrado y sacado en role-switch-toggle.jsx#Segment y
  // en las celdas de calendario, 2026-11-10) -- acá además sin ningún
  // `onPress` propio, así que un tap en la fila que lo contiene (ej.
  // web-narrow-drawer-profile-row) lo dejaba pulsando solo.
  return (
    <View className={`rounded-full ${pad} ${bg}`} nativeID="role-badge" testID="role-badge">
      <Text className={`${textSize} font-semibold ${text}`} nativeID="role-badge-label" testID="role-badge-label">{config.label}</Text>
    </View>
  );
}
