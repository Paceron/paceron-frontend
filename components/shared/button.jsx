import { forwardRef } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeMode } from '../../providers/theme-provider.jsx';

// Botón único de la app, con los siete niveles de DESIGN.md ("Buttons"). El
// relleno dice cuánto pesa la acción:
//   primary      la acción de la pantalla; uno solo por vista
//   tonal        importante pero no principal: agregar, abrir, aceptar
//   outline      alternativa junto a otra acción
//   quiet        salida o utilidad: cancelar, exportar, ver más
//   onHero       secundario dentro del bloque verde
//   warn         pagar o decidir, solo dentro de un aviso ámbar
//   dangerQuiet  abre la confirmación de algo destructivo
//   danger       confirma lo destructivo; nombra la acción
//
// `hover:`/`active:` están en todos los niveles y cambian el tono del fondo, no
// la opacidad. Deshabilitado es gris en todos, también en los rojos. Cargando
// conserva el color y no responde.
const LEVEL = {
  primary: { box: 'bg-primary hover:bg-primary-hover active:bg-primary-press', text: 'text-on-primary', icon: ['#111518', '#111518'] },
  tonal: {
    box: 'bg-tonal hover:bg-tonal-hover active:bg-tonal-press dark:bg-tonal-dark dark:hover:bg-tonal-dark-hover dark:active:bg-tonal-dark-press',
    text: 'text-on-tonal dark:text-on-tonal-dark',
    icon: ['#28480b', '#d3eeae'],
  },
  outline: {
    box: 'border border-line-strong-light bg-surface-light hover:bg-surface-light-2 active:bg-surface-light-3 dark:border-slate-600 dark:bg-surface dark:hover:bg-surface-2 dark:active:bg-surface-3',
    text: 'text-on-light dark:text-slate-100',
    icon: ['#1d211b', '#f1f5f9'],
  },
  quiet: {
    box: 'bg-[rgba(40,48,36,0.08)] hover:bg-[rgba(40,48,36,0.14)] active:bg-[rgba(40,48,36,0.2)] dark:bg-[rgba(203,213,225,0.12)] dark:hover:bg-[rgba(203,213,225,0.19)] dark:active:bg-[rgba(203,213,225,0.26)]',
    text: 'text-on-light dark:text-slate-100',
    icon: ['#1d211b', '#f1f5f9'],
  },
  // Secundario dentro del bloque verde, igual en los dos temas.
  onHero: { box: 'bg-[rgba(243,250,245,0.13)] hover:bg-[rgba(243,250,245,0.2)] active:bg-[rgba(243,250,245,0.28)]', text: 'text-on-hero', icon: ['#f3faf5', '#f3faf5'] },
  warn: { box: 'bg-amber-800 hover:bg-amber-900 active:bg-amber-950 dark:bg-amber-400 dark:hover:bg-amber-300 dark:active:bg-amber-200', text: 'text-white dark:text-amber-950', icon: ['#ffffff', '#451a03'] },
  dangerQuiet: {
    box: 'bg-[rgba(40,48,36,0.08)] hover:bg-rose-100 active:bg-rose-200 dark:bg-[rgba(203,213,225,0.12)] dark:hover:bg-rose-950 dark:active:bg-rose-900',
    text: 'text-rose-700 dark:text-rose-400',
    icon: ['#be123c', '#fb7185'],
  },
  danger: { box: 'bg-red-600 hover:bg-red-700 active:bg-red-800', text: 'text-white', icon: ['#ffffff', '#ffffff'] },
};
const DISABLED = { box: 'bg-surface-light-3 dark:bg-surface-2', text: 'text-muted-light dark:text-slate-400', icon: ['#565d50', '#94a3b8'] };

const SIZE = {
  sm: { box: 'min-h-[36px]', pad: 'px-3.5', square: 'w-9', text: 'text-[13px]', icon: 16 },
  md: { box: 'min-h-[44px]', pad: 'px-4', square: 'w-11', text: 'text-sm', icon: 18 },
  lg: { box: 'min-h-[48px]', pad: 'px-5', square: 'w-12', text: 'text-[15px]', icon: 19 },
};

export const Button = forwardRef(function Button(
  {
    label,
    onPress,
    idPrefix,
    level = 'quiet',
    size = 'md',
    icon,
    iconRight,
    loading = false,
    disabled = false,
    className = '',
    accessibilityLabel,
    accessibilityState,
    hitSlop,
    ...rest
  },
  ref,
) {
  const { colorScheme } = useThemeMode();
  const off = disabled && !loading;
  const style = off ? DISABLED : (LEVEL[level] ?? LEVEL.quiet);
  const dims = SIZE[size] ?? SIZE.md;
  const iconColor = style.icon[colorScheme === 'dark' ? 1 : 0];

  return (
    <Pressable
      {...rest}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: disabled || loading, ...accessibilityState }}
      className={`flex-row items-center justify-center gap-2 rounded-xl ${dims.box} ${label ? dims.pad : dims.square} ${style.box} ${className}`}
      disabled={disabled || loading}
      // El botón chico mide 36 px: el área de toque llega igual a 44.
      hitSlop={hitSlop ?? (size === 'sm' ? 4 : undefined)}
      nativeID={idPrefix}
      onPress={onPress}
      ref={ref}
      testID={idPrefix}
    >
      {loading ? <ActivityIndicator color={iconColor} size="small" /> : icon ? <MaterialCommunityIcons color={iconColor} name={icon} size={dims.icon} /> : null}
      {label ? (
        <Text className={`font-bold ${dims.text} ${style.text}`} nativeID={`${idPrefix}-label`} numberOfLines={1} testID={`${idPrefix}-label`}>
          {label}
        </Text>
      ) : null}
      {iconRight && !loading ? <MaterialCommunityIcons color={iconColor} name={iconRight} size={dims.icon} /> : null}
    </Pressable>
  );
});
