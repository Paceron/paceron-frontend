import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useThemeColors } from '../../theme/colors.js';

// Campo de login/registro: label + input en una sola tarjeta, sin placeholder
// (sería redundante con el label de arriba) y con el error adentro de la
// misma tarjeta en vez de en una fila reservada aparte — a diferencia de
// InputField (forms/fields.jsx), que SIEMPRE reserva un renglón de error para
// no mover nada debajo. Acá el error expande la tarjeta y empuja lo de abajo,
// animado con el `layout` de reanimated — decisión explícita para las
// pantallas de auth, no un cambio a la convención general.
export function AuthField({
  idPrefix,
  label,
  value,
  onChangeText,
  onBlur,
  error,
  success,
  trailing,
  className,
  inputRef,
  ...textInputProps
}) {
  const colors = useThemeColors();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? 'border-rose-400 bg-rose-50 dark:border-rose-800 dark:bg-slate-900'
    : focused || success
    ? 'border-accent-deep dark:border-primary bg-surface-light dark:bg-slate-900'
    : 'border-line-strong-light bg-surface-light dark:border-slate-700 dark:bg-slate-900';

  return (
    // El margen va en el View interno, no en el Animated.View de afuera:
    // Animated.View (reanimated) no aplica NINGÚN className de NativeWind en
    // este proyecto (mismo bug ya documentado en theme-toggle.jsx y
    // session-drag-and-drop.jsx — confirmado con getComputedStyle, el
    // className genera un valor en el DOM sin efecto visual real). El
    // Animated.View de acá solo existe para el `layout` de la animación.
    <Animated.View layout={LinearTransition.duration(200)} nativeID={`${idPrefix}-group`} testID={`${idPrefix}-group`}>
      <View className={`${className ?? 'mb-4'} `} nativeID={`${idPrefix}-box`} testID={`${idPrefix}-box`}>
        <Text className="mb-1.5 text-sm font-semibold text-on-light dark:text-slate-200" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
          {label}
        </Text>
        <View
          className={`h-12 flex-row items-center rounded-xl border ${borderColor}`}
          nativeID={`${idPrefix}-field-wrapper`}
          // El anillo rodea la caja, no el texto de adentro, y no mueve nada.
          style={focused ? { boxShadow: `0 0 0 2px ${error ? colors.error : colors.accent}40` } : undefined}
          testID={`${idPrefix}-field-wrapper`}
        >
          <TextInput
            accessibilityLabel={label}
            aria-invalid={error ? true : undefined}
            className="h-full flex-1 px-4 text-[15px] text-on-light outline-none dark:text-white"
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            onFocus={() => setFocused(true)}
            onChangeText={onChangeText}
            placeholderTextColor={colors.onSurfaceVariant}
            ref={inputRef}
            value={value}
            nativeID={`${idPrefix}-input`}
            testID={`${idPrefix}-input`}
            {...textInputProps}
          />
          {trailing}
        </View>
        {error && (
          <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} nativeID={`${idPrefix}-error-row`} testID={`${idPrefix}-error-row`}>
            <Text accessibilityLiveRegion="polite" className="pt-1.5 text-[13px] text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-error`} testID={`${idPrefix}-error`}>
              {error}
            </Text>
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}
