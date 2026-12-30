import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { GROUP_COLORS } from '../../utils/group-color.js';
import { getUserInitials } from '../../utils/user-initials.js';

// Foto o iniciales de una persona. Con `colorIndex` toma el tinte de su grupo.
// Decorativo: el nombre siempre va escrito al lado.
export function PersonAvatar({ name, uri, colorIndex = null, size = 36, idPrefix }) {
  const [failed, setFailed] = useState(false);
  const { colorScheme } = useThemeMode();
  const dark = colorScheme === 'dark';
  const group = GROUP_COLORS[colorIndex];
  const shape = { borderRadius: size / 2, height: size, width: size };

  if (uri && !failed) {
    return <Image accessibilityElementsHidden importantForAccessibility="no" nativeID={`${idPrefix}-photo`} onError={() => setFailed(true)} resizeMode="cover" source={{ uri }} style={shape} testID={`${idPrefix}-photo`} />;
  }
  return (
    <View
      accessibilityElementsHidden
      aria-hidden
      className="items-center justify-center bg-surface-light-3 dark:bg-surface-3"
      importantForAccessibility="no-hide-descendants"
      nativeID={idPrefix}
      style={[shape, group ? { backgroundColor: dark ? group.tintDark : group.tintLight } : null]}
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
    </View>
  );
}
