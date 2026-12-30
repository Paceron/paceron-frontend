import { forwardRef } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

const SOFT = 'bg-[rgba(40,48,36,0.08)] hover:bg-[rgba(40,48,36,0.14)] active:bg-[rgba(40,48,36,0.2)] dark:bg-[rgba(203,213,225,0.12)] dark:hover:bg-[rgba(203,213,225,0.19)] dark:active:bg-[rgba(203,213,225,0.26)]';
const VARIANTS = {
  ghost: { bg: 'bg-transparent hover:bg-[rgba(40,48,36,0.08)] active:bg-[rgba(40,48,36,0.14)] dark:hover:bg-[rgba(203,213,225,0.12)] dark:active:bg-[rgba(203,213,225,0.19)]', color: 'onSurfaceVariant' },
  neutral: { bg: SOFT, color: 'onSurface' },
  primary: { bg: 'bg-primary hover:bg-primary-hover active:bg-primary-press', color: 'onPrimary' },
  danger: { bg: SOFT, color: 'error' },
  success: { bg: 'bg-tonal hover:bg-tonal-hover active:bg-tonal-press dark:bg-tonal-dark dark:hover:bg-tonal-dark-hover dark:active:bg-tonal-dark-press', color: 'accent' },
  warning: { bg: 'bg-amber-100 hover:bg-amber-200 active:bg-amber-200 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 dark:active:bg-amber-900/50', color: 'warn' },
};

// El default de `size` (36) queda por debajo del mínimo táctil recomendado
// (44-48). En vez de agrandar la caja -- rompería alineaciones en toolbars y
// headers que ya están calibradas -- se amplía el área de toque sin mover
// nada visible. Un caller que necesite otro valor lo pisa con `hitSlop`.
const DEFAULT_HIT_SLOP = 6;

export const IconButton = forwardRef(function IconButton(
  {
    icon,
    label,
    onPress,
    variant = 'neutral',
    size = 36,
    iconSize,
    disabled = false,
    loading = false,
    idPrefix,
    testID,
    accessibilityHint,
    accessibilityState,
    hitSlop,
    className = '',
    children,
    ...rest
  },
  ref,
) {
  const colors = useThemeColors();
  const style = VARIANTS[variant] ?? VARIANTS.neutral;
  const iconColor = colors[style.color];

  return (
    <Pressable
      {...rest}
      ref={ref}
      accessibilityHint={accessibilityHint}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, ...accessibilityState }}
      className={`${style.bg} items-center justify-center rounded-xl ${disabled || loading ? 'opacity-50' : ''} ${className}`}
      disabled={disabled || loading}
      hitSlop={hitSlop ?? DEFAULT_HIT_SLOP}
      nativeID={idPrefix}
      onPress={onPress}
      style={{ height: size, width: size }}
      testID={testID ?? idPrefix}
    >
      {loading ? (
        <ActivityIndicator color={iconColor} size="small" />
      ) : (
        <MaterialCommunityIcons color={iconColor} name={icon} size={iconSize ?? Math.round(size * 0.5)} />
      )}
      {children}
    </Pressable>
  );
});
