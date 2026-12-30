import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { fieldBoxClass } from '../forms/field-parts.jsx';
import { IconTooltip } from './icon-tooltip.jsx';

// Buscador de una lista. Con `clearId` suma el botón para vaciarlo.
export function SearchField({ boxId, inputId, clearId, clearTooltipId, clearLabel = 'Limpiar el filtro', value, onChangeText, editable = true, className = '', ...inputProps }) {
  const colors = useThemeColors();
  const [focused, setFocused] = useState(false);
  return (
    <View className={`h-12 flex-row items-center gap-2 rounded-xl border px-3 ${fieldBoxClass({ disabled: !editable, focused })} ${className}`} nativeID={boxId} testID={boxId}>
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={18} />
      <TextInput
        className="h-full min-w-0 flex-1 text-sm text-on-light outline-none dark:text-white"
        editable={editable}
        nativeID={inputId}
        onBlur={() => setFocused(false)}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        placeholderTextColor={colors.onSurfaceVariant}
        testID={inputId}
        value={value}
        {...inputProps}
      />
      {clearId && value ? (
        <IconTooltip idPrefix={clearTooltipId} label={clearLabel}>
          <Pressable accessibilityLabel={clearLabel} hitSlop={14} nativeID={clearId} onPress={() => onChangeText('')} testID={clearId}>
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close-circle" size={16} />
          </Pressable>
        </IconTooltip>
      ) : null}
    </View>
  );
}
