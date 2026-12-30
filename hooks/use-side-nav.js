import { useCallback, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { BREAKPOINTS } from '../theme/tokens.js';

const STORAGE_KEY = 'paceron.sideNav';

// Lectura sincrónica a propósito (es solo web): con el storage asincrónico la
// barra aparecería ancha y se contraería un instante después de cargar.
function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'compact' ? 'compact' : 'wide';
  } catch {
    return 'wide';
  }
}

// `wide` es lo que se ve; `canToggle`, si hay lugar para elegir. Por debajo de
// BREAKPOINTS.sideWide la barra es siempre compacta y se conserva la preferencia.
export function useSideNav() {
  const { width } = useWindowDimensions();
  const [preference, setPreference] = useState(readPreference);
  const canToggle = width >= BREAKPOINTS.sideWide;

  const toggle = useCallback(() => {
    setPreference((current) => {
      const next = current === 'wide' ? 'compact' : 'wide';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Sin storage la elección dura lo que la página.
      }
      return next;
    });
  }, []);

  return { canToggle, toggle, wide: canToggle && preference === 'wide' };
}
