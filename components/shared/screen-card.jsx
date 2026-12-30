import { View } from 'react-native';
import { isWeb } from '../../utils/platform.js';

// Columna de contenido de una pantalla. Desde el rediseño Paceron no dibuja una
// tarjeta: el fondo es la página y las secciones de adentro son las tarjetas.
// Solo fija el ancho. `maxWidthClassName` depende de lo que hay adentro:
//   max-w-3xl (default)  formularios y pantallas de una columna
//   max-w-[1280px]       listas, tablas, tableros y lista con detalle
export function ScreenCard({ children, padded = true, nativeID, testID, style, maxWidthClassName = 'max-w-3xl' }) {
  return (
    <View
      className={`w-full self-center ${padded ? 'px-4 pb-10 pt-4' : ''} ${isWeb ? maxWidthClassName : ''}`}
      nativeID={nativeID}
      style={style}
      testID={testID}
    >
      {children}
    </View>
  );
}
