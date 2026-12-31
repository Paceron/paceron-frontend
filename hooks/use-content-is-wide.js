import { useWindowDimensions } from 'react-native';
import { BREAKPOINTS } from '../theme/tokens.js';

// ¿Entran dos columnas en el contenido? Desde 1024 px de ventana quedan al
// menos 948 libres de barra lateral. A diferencia de useIsNarrowWeb, vale
// también para una tablet nativa.
export function useContentIsWide() {
  return useWindowDimensions().width >= BREAKPOINTS.lg;
}
