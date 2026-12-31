import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';

// Renglón de una lista dentro de una tarjeta: quién o qué, un detalle, y lo que
// se puede hacer. En angosto las acciones bajan a su propio renglón. `line` es
// el color del separador, para cuando la tarjeta es ámbar.
export function ListRow({ idPrefix, title, detail = null, extra = null, leading = null, actions = null, onPress, accessibilityLabel, first = false, line = 'border-line-light dark:border-slate-800' }) {
  const wide = useContentIsWide();
  const colors = useThemeColors();
  const Main = onPress ? Pressable : View;
  const press = onPress ? { accessibilityLabel: accessibilityLabel ?? title, accessibilityRole: 'button', onPress } : {};
  return (
    <View className={`min-h-[60px] gap-2.5 py-3 ${wide || !actions ? 'flex-row items-center' : ''} ${first ? '' : `border-t ${line}`}`} nativeID={idPrefix} testID={idPrefix}>
      <Main className={`min-w-0 flex-row items-center gap-3 ${wide || !actions ? 'flex-1' : ''} ${onPress ? 'hover:opacity-80 active:opacity-70' : ''}`} nativeID={`${idPrefix}-main`} testID={`${idPrefix}-main`} {...press}>
        {leading}
        <View className="min-w-0 flex-1" nativeID={`${idPrefix}-text`} testID={`${idPrefix}-text`}>
          <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{title}</Text>
          {detail ? <Text className="mt-0.5 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-detail`} testID={`${idPrefix}-detail`}>{detail}</Text> : null}
          {extra}
        </View>
        {onPress && !actions ? <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} /> : null}
      </Main>
      {actions ? <View className="flex-row gap-2" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>{actions}</View> : null}
    </View>
  );
}
