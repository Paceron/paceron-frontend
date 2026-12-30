import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

// Variantes de toast con la identidad de Paceron: verde marca para success,
// rojo para error, celeste para info. Cada una usa el ícono en círculo tintado
// (mismo patrón que los forms) + barra de acento a la izquierda.
const VARIANTS = {
  success: { icon: 'check-circle', accent: '#8cc63e', tint: 'bg-primary-tint dark:bg-primary/15' },
  error: { icon: 'alert-circle', accent: '#ef4444', tint: 'bg-red-500/15' },
  info: { icon: 'information', accent: '#38bdf8', tint: 'bg-sky-500/15' },
  warning: { icon: 'alert', accent: '#f59e0b', tint: 'bg-amber-500/15' },
};

function ToastCard({ type, text1, text2, onPress }) {
  const variant = VARIANTS[type] ?? VARIANTS.info;

  return (
    // z-toast vive acá y no en el contenedor de react-native-toast-message
    // porque la librería no expone style para el AnimatedContainer (su style
    // es [styles.base, styles[position], animationStyles], sin slot para el
    // caller). El contenedor es `position: absolute` sin z-index, o sea que NO
    // crea stacking context — el z-index de esta card compite directamente
    // contra el Modal de react-native-web, que va con 9999 fijo.
    <View className="z-toast w-full items-center px-4" nativeID="paceron-toast" testID="paceron-toast">
      <Pressable
        accessibilityRole="button"
        className="w-full max-w-md flex-row items-center gap-3 rounded-2xl border border-line-light bg-surface-light p-4 shadow-lg dark:border-slate-700 dark:bg-surface"
        nativeID="paceron-toast-card"
        // onPress del toast (ej. notificación en foreground, ver
        // use-push-notifications.js) llega acá vía la librería — antes se
        // ignoraba y solo se ocultaba el toast, tocar un aviso de
        // notificación no navegaba a nada. Los Toast.show(...) existentes
        // sin onPress siguen igual (no-op por el `?.`).
        onPress={() => { onPress?.(); Toast.hide(); }}
        style={{ borderLeftWidth: 4, borderLeftColor: variant.accent }}
        testID="paceron-toast-card"
      >
        <View className={`h-10 w-10 items-center justify-center rounded-xl ${variant.tint}`} nativeID="paceron-toast-icon-wrapper" testID="paceron-toast-icon-wrapper">
          <MaterialCommunityIcons color={variant.accent} name={variant.icon} size={22} />
        </View>
        <View className="flex-1" nativeID="paceron-toast-text-wrapper" testID="paceron-toast-text-wrapper">
          {text1 ? (
            <Text className="text-sm font-bold text-on-light dark:text-white" nativeID="paceron-toast-title" testID="paceron-toast-title">{text1}</Text>
          ) : null}
          {text2 ? (
            <Text className="mt-0.5 text-xs leading-4 text-muted-light dark:text-slate-400" nativeID="paceron-toast-subtitle" testID="paceron-toast-subtitle">{text2}</Text>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

// Config para react-native-toast-message. Los Toast.show({ type: 'error' | 'success' | 'info' })
// existentes mapean a estos renderers branded.
export const toastConfig = {
  success: ({ text1, text2, onPress }) => <ToastCard type="success" text1={text1} text2={text2} onPress={onPress} />,
  error: ({ text1, text2, onPress }) => <ToastCard type="error" text1={text1} text2={text2} onPress={onPress} />,
  info: ({ text1, text2, onPress }) => <ToastCard type="info" text1={text1} text2={text2} onPress={onPress} />,
  warning: ({ text1, text2, onPress }) => <ToastCard type="warning" text1={text1} text2={text2} onPress={onPress} />,
};
