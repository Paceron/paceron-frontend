import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

// El scroll de una pantalla con campos: sube el que se está escribiendo por encima
// del teclado, y un toque en un botón no se gasta en cerrarlo.
export function FormScroll(props) {
  return <KeyboardAwareScrollView enableOnAndroid extraScrollHeight={24} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} {...props} />;
}
