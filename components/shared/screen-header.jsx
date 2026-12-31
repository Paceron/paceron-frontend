import { Text, View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ScreenBackButton } from './screen-back-button.jsx';

// Encabezado de una pantalla: a dónde volver (solo si no está en el menú), el
// título y sus acciones. La acción principal va última, a la derecha. En el
// teléfono, volver es una flecha al lado del título: con su nombre arriba
// gastaba un renglón entero en cada pantalla.
export function ScreenHeader({ idPrefix, title, subtitle = null, onBack, backLabel, actions = null, className = null }) {
  const wide = useContentIsWide();
  const inlineBack = Boolean(onBack) && !wide;
  const subtitleText = subtitle ? <Text className="mt-0.5 text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-subtitle`} testID={`${idPrefix}-subtitle`}>{subtitle}</Text> : null;
  return (
    <View className={className ?? (wide ? 'mb-5' : 'mb-3.5')} nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
      {onBack && wide ? <ScreenBackButton className="mb-1.5" idPrefix={`${idPrefix}-back`} label={backLabel} onPress={onBack} /> : null}
      <View className={`flex-row flex-wrap items-center justify-between gap-x-3 gap-y-2.5 ${wide || actions || inlineBack ? 'min-h-[44px]' : ''}`} nativeID={`${idPrefix}-header-row`} testID={`${idPrefix}-header-row`}>
        <View className="min-w-0 shrink flex-row items-center gap-1" nativeID={`${idPrefix}-header-lead`} testID={`${idPrefix}-header-lead`}>
          {inlineBack ? <ScreenBackButton iconOnly idPrefix={`${idPrefix}-back`} label={backLabel} onPress={onBack} /> : null}
          <View className="min-w-0 shrink" nativeID={`${idPrefix}-header-text`} testID={`${idPrefix}-header-text`}>
            <Text accessibilityRole="header" className={`${wide ? 'text-2xl' : 'text-[22px] leading-7'} text-on-light dark:text-white`} nativeID={`${idPrefix}-title`} style={{ fontFamily: 'Orbitron_700Bold' }} testID={`${idPrefix}-title`}>{title}</Text>
            {wide || !actions ? subtitleText : null}
          </View>
        </View>
        {actions ? <View className="flex-row flex-wrap items-center gap-2" nativeID={`${idPrefix}-header-actions`} testID={`${idPrefix}-header-actions`}>{actions}</View> : null}
      </View>
      {/* Debajo de los dos: un subtítulo largo mandaba las acciones a otro renglón. */}
      {!wide && actions ? subtitleText : null}
    </View>
  );
}
