import { useEffect, useState } from 'react';
import { useThemeMode } from '../../providers/theme-provider.jsx';
import { afterNextPaint } from '../../utils/after-next-paint.js';
import { SegmentedControl } from '../shared/segmented-control.jsx';

const OPTIONS = [
  { id: 'light', label: 'Claro', icon: 'white-balance-sunny' },
  { id: 'dark', label: 'Oscuro', icon: 'weather-night' },
];

// Tema claro u oscuro. Se ven las dos opciones y cuál está puesta. Cambiar de tema
// vuelve a dibujar toda la app: el control responde primero y el tema cambia en el
// cuadro siguiente, para que el toque no se sienta trabado.
export function ThemeToggle({ idPrefix = 'theme-toggle', ...control }) {
  const { themeMode, setThemeMode } = useThemeMode();
  const [picked, setPicked] = useState(themeMode);
  useEffect(() => setPicked(themeMode), [themeMode]);

  const change = (mode) => {
    if (mode === picked) return;
    setPicked(mode);
    afterNextPaint(() => setThemeMode(mode));
  };

  return <SegmentedControl iconOnly idPrefix={idPrefix} onChange={change} options={OPTIONS} value={picked} {...control} />;
}
