import { Text, View } from 'react-native';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { GROUP_COLORS } from '../../utils/group-color.js';
import { getUserInitials } from '../../utils/user-initials.js';
import { PhotoLayer } from './photo-layer.jsx';

// Iniciales de una persona con su foto encima, si tiene. Con `colorIndex` toma el
// tinte de su grupo. Decorativo: el nombre siempre va escrito al lado.
export function PersonAvatar({ name, uri, colorIndex = null, size = 36, idPrefix }) {
  const { colorScheme } = useThemeMode();
  const dark = colorScheme === 'dark';
  const group = GROUP_COLORS[colorIndex];
  return (
    <View
      accessibilityElementsHidden
      aria-hidden
      className="items-center justify-center overflow-hidden bg-surface-light-3 dark:bg-surface-3"
      importantForAccessibility="no-hide-descendants"
      nativeID={idPrefix}
      style={[{ borderRadius: size / 2, height: size, width: size }, group ? { backgroundColor: dark ? group.tintDark : group.tintLight } : null]}
      testID={idPrefix}
    >
      <Text
        className="font-bold text-on-light dark:text-slate-200"
        nativeID={`${idPrefix}-initials`}
        style={[{ fontSize: Math.max(11, Math.round(size * 0.34)) }, group ? { color: dark ? group.textDark : group.textLight } : null]}
        testID={`${idPrefix}-initials`}
      >
        {getUserInitials(name) || '?'}
      </Text>
      <PhotoLayer idPrefix={`${idPrefix}-photo`} radius={size / 2} uri={uri} />
    </View>
  );
}
