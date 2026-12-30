import { useThemeMode } from '../../../providers/theme-provider.jsx';

// Tono de las cuatro bandas de cumplimiento, en un solo lugar. Sin rojo: el
// rendimiento de una persona no es un error. Las cuatro se distinguen por
// luminosidad (no solo por tono), en claro y en oscuro.
export const BAND_COLORS = {
  light: { met: '#3c6b12', near: '#fbbf24', missed: '#451a03', unknown: '#a3a99c' },
  dark: { met: '#8cc63e', near: '#fde68a', missed: '#b45309', unknown: '#475569' },
};

// Mismos tonos como clase, para los puntos de la leyenda (son `View`, no SVG).
export const BAND_DOT_CLASSES = {
  met: 'bg-accent-deep dark:bg-primary',
  near: 'bg-amber-400 dark:bg-amber-200',
  missed: 'bg-amber-950 dark:bg-amber-700',
  unknown: 'bg-faint-light dark:bg-slate-600',
};

export function useBandColors() {
  const { colorScheme } = useThemeMode();
  return BAND_COLORS[colorScheme === 'dark' ? 'dark' : 'light'];
}
