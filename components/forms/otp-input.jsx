import { Text, View } from 'react-native';
import { isWeb } from '../../utils/platform.js';
import {
  CodeField,
  Cursor,
  useBlurOnFulfill,
  useClearByFocusCell,
} from 'react-native-confirmation-code-field';

const CELL_COUNT = 6;

// Input de código OTP de 6 dígitos, un casillero por dígito — usa
// react-native-confirmation-code-field (RN + RN Web, cero deps) con
// renderCell para dibujar cada casillero nosotros mismos, así el theming
// (claro/oscuro) sale de las mismas clases NativeWind que el resto de los
// campos del formulario, no de props de estilo de la librería.
// Centrado dentro del ancho del form (no pegado al borde izquierdo como
// un InputField común) — label, casilleros y error comparten la misma
// columna angosta centrada.
export function OtpInput({ value, onChange, error, label }) {
  const ref = useBlurOnFulfill({ value, cellCount: CELL_COUNT });
  const [fieldProps, getCellOnLayoutHandler] = useClearByFocusCell({
    value,
    setValue: onChange,
  });

  return (
    <View className="mb-5 items-center" nativeID="otp-input" testID="otp-input">
      <View className="w-full max-w-[420px]" nativeID="otp-input-inner" testID="otp-input-inner">
        {label && (
          <Text className="mb-1.5 text-sm font-semibold text-on-light dark:text-slate-200" nativeID="otp-input-label" testID="otp-input-label">
            {label}
          </Text>
        )}
        <CodeField
          ref={ref}
          {...fieldProps}
          accessibilityLabel={label ?? 'Código de verificación'}
          cellCount={CELL_COUNT}
          keyboardType="number-pad"
          nativeID="otp-input-field"
          onChangeText={onChange}
          renderCell={({ index, symbol, isFocused }) => (
            <View
              key={index}
              className={`h-14 flex-1 items-center justify-center rounded-xl border ${
                error
                  ? 'border-rose-400 bg-rose-50 dark:border-rose-800 dark:bg-slate-900'
                  : isFocused
                  ? `border-accent-deep dark:border-primary bg-surface-light dark:bg-slate-900 ${isWeb ? 'ring-2 ring-accent-deep dark:ring-primary' : ''}`
                  : 'border-line-strong-light bg-surface-light dark:border-slate-700 dark:bg-slate-900'
              }`}
              nativeID={`otp-input-cell-${index}`}
              onLayout={getCellOnLayoutHandler(index)}
              testID={`otp-input-cell-${index}`}
            >
              <Text className="text-xl font-semibold text-on-light dark:text-white" nativeID={`otp-input-cell-${index}-text`} testID={`otp-input-cell-${index}-text`}>
                {symbol || (isFocused ? <Cursor /> : null)}
              </Text>
            </View>
          )}
          rootStyle={{ flexDirection: 'row', gap: 8 }}
          testID="otp-input-field"
          textContentType="oneTimeCode"
          value={value}
        />
      </View>
      <View className="h-5 w-full max-w-[420px]" nativeID="otp-input-error-row" testID="otp-input-error-row">
        {error && <Text accessibilityLiveRegion="polite" className="text-xs text-rose-700 dark:text-rose-400" nativeID="otp-input-error" testID="otp-input-error">{error}</Text>}
      </View>
    </View>
  );
}
