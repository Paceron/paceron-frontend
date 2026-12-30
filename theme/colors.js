import { useThemeMode } from '../providers/theme-provider.jsx';

// Espejo de los tokens de tailwind.config.js para lo que no acepta clases:
// íconos, SVG, spinners y estilos en línea. `primary` es solo relleno; para
// íconos y trazos va `accent`, porque la lima sobre claro da 2,05:1.
export const lightColors = {
  background: '#eaece6',
  onBackground: '#1d211b',
  surface: '#fdfdfb',
  onSurface: '#1d211b',
  onSurfaceVariant: '#565d50',
  outlineVariant: '#c5c9c0',
  surfaceContainerHigh: '#f0f2ed',
  primary: '#8cc63e',
  onPrimary: '#111518',
  accent: '#3c6b12',
  error: '#be123c',
  warn: '#b45309',
  ok: '#047857',
};

export const darkColors = {
  background: '#020617',
  onBackground: '#f8fafc',
  surface: '#0f172a',
  onSurface: '#f8fafc',
  onSurfaceVariant: '#94a3b8',
  outlineVariant: '#334155',
  surfaceContainerHigh: '#1e293b',
  primary: '#8cc63e',
  onPrimary: '#111518',
  accent: '#8cc63e',
  error: '#fb7185',
  warn: '#fbbf24',
  ok: '#34d399',
};

export function useThemeColors() {
  const { colorScheme } = useThemeMode();

  return colorScheme === 'dark' ? darkColors : lightColors;
}
