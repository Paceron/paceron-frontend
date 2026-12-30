import { Text, View } from 'react-native';
import { ScreenBackButton } from './screen-back-button.jsx';

// Encabezado de una pantalla: a dónde volver (solo si no está en el menú), el
// título y sus acciones. La acción principal va última, a la derecha.
export function ScreenHeader({ idPrefix, title, subtitle = null, onBack, backLabel, actions = null, className = 'mb-5' }) {
  return (
    <View className={className} nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
      {onBack ? <ScreenBackButton className="mb-1.5" idPrefix={`${idPrefix}-back`} label={backLabel} onPress={onBack} /> : null}
      <View className="min-h-[44px] flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2.5" nativeID={`${idPrefix}-header-row`} testID={`${idPrefix}-header-row`}>
        <View className="min-w-0 shrink" nativeID={`${idPrefix}-header-text`} testID={`${idPrefix}-header-text`}>
          <Text accessibilityRole="header" className="text-2xl text-on-light dark:text-white" nativeID={`${idPrefix}-title`} style={{ fontFamily: 'Orbitron_700Bold' }} testID={`${idPrefix}-title`}>{title}</Text>
          {subtitle ? <Text className="mt-1 text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-subtitle`} testID={`${idPrefix}-subtitle`}>{subtitle}</Text> : null}
        </View>
        {actions ? <View className="flex-row flex-wrap items-center gap-2" nativeID={`${idPrefix}-header-actions`} testID={`${idPrefix}-header-actions`}>{actions}</View> : null}
      </View>
    </View>
  );
}
