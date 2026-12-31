import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

// Alto del teclado mientras está abierto, 0 si no. Dentro de un Modal, Android no
// achica la ventana y el teclado tapa lo que haya debajo: hay que sumarlo como margen.
// Con los eventos y no con KeyboardAvoidingView, que al cerrarse el teclado no volvía
// al alto completo (comprobado en dispositivo).
export function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const [show, hide] = Platform.OS === 'ios' ? ['keyboardWillShow', 'keyboardWillHide'] : ['keyboardDidShow', 'keyboardDidHide'];
    const opened = Keyboard.addListener(show, (event) => setHeight(event.endCoordinates?.height ?? 0));
    const closed = Keyboard.addListener(hide, () => setHeight(0));
    return () => {
      opened.remove();
      closed.remove();
    };
  }, []);
  return height;
}
